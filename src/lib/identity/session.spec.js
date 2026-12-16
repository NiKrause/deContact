import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { get } from 'svelte/store'
import { deriveAesKey, deriveSubkey, openVault, rootOf } from '@le-space/orbitdb-identity-provider-webauthn-did/vault'
import { IDENTITY_INFO, LAST_SLOT_KEY, SLOT_INFO, VAULTS_KEY, WORDS_SLOT_ID, kidOf, lookupIdOf, wordsSecret } from './vault.js'
import { seedFromWords } from './recovery-words.js'
import { createHeldStorage } from './held-storage.js'
import { createTabHandover } from './tab-handover.js'

// The switch from a temporary identity to a vault (#97), through session.js as the app
// uses it. The passkey prompts and the network are stand-ins: a passkey is a credential id
// and a PRF output, and publishing the record is recorded.

const passkeys = vi.hoisted(() => ({ made: [], cancel: false, refuse: false, domains: new Map() }))
vi.mock('./passkeys.js', () => ({
    createPasskey: vi.fn(async () => {
        if (passkeys.cancel) throw Object.assign(new Error('The operation either timed out or was not allowed.'), { name: 'NotAllowedError' })
        if (passkeys.refuse) throw Object.assign(new Error('The .well-known/webauthn resource had the wrong content-type.'), { name: 'SecurityError' })
        const credential = { rawCredentialId: crypto.getRandomValues(new Uint8Array(16)), prfOutput: crypto.getRandomValues(new Uint8Array(32)) }
        passkeys.made.push(credential)
        return { rawCredentialId: credential.rawCredentialId }
    }),
    readPasskeyPrf: vi.fn(async ({ rawCredentialId }) => {
        const same = (a, b) => a.length === b.length && a.every((byte, i) => byte === b[i])
        return passkeys.made.find((credential) => same(credential.rawCredentialId, rawCredentialId)).prfOutput
    }),
    discoverPasskeyPrf: vi.fn(async () => passkeys.made[0]),
    // the passkey domain new passkeys are made for, and the domain each passkey belongs to (passkey-domains.js)
    newPasskeyDomain: vi.fn(() => 'here.example'),
    domainOfPasskey: vi.fn((rawCredentialId) => passkeys.domains.get(hex(rawCredentialId)) ?? 'here.example')
}))
const directory = vi.hoisted(() => ({ published: [] }))
vi.mock('./vault-directory.js', () => ({
    lookUpRecords: vi.fn(async () => []),
    publishRecord: vi.fn(async (orbitdb, lookupIds, record, logs) => {
        directory.published.push({ lookupIds: [...lookupIds], record })
        return logs
    })
}))

function memoryStorage() {
    const items = new Map()
    return {
        getItem: (key) => (items.has(key) ? items.get(key) : null),
        setItem: (key, value) => items.set(key, String(value)),
        removeItem: (key) => items.delete(key),
        keys: () => [...items.keys()],
        text: () => [...items].map(([key, value]) => `${key}\n${value}`).join('\n')
    }
}

const hex = (bytes) => Buffer.from(bytes).toString('hex')

/**
 * session.js as a page loads it: its own module state, the given browser storage. `tabs`:
 * the other tabs it can reach (tab-handover.js); none unless given, as the pages of other
 * tests are no tabs of this one's browser.
 */
async function loadPage(storage, { tabs = createTabHandover({ channel: null }), helia } = {}) {
    vi.resetModules()
    const session = await import('./session.js')
    const held = createHeldStorage(storage)
    session.initVault({ storage, helia: Promise.resolve(helia), held, tabs })
    return { session, held }
}

/** the BroadcastChannels of one browser: what one tab posts, the others get */
function browserTabs() {
    const channels = new Set()
    return () => {
        const listeners = []
        const channel = {
            postMessage(message) {
                const copy = structuredClone(message)
                for (const other of channels) if (other !== channel) setTimeout(() => other.listeners.forEach((listener) => listener({ data: copy })))
            },
            addEventListener: (type, listener) => type === 'message' && listeners.push(listener),
            listeners
        }
        channels.add(channel)
        return createTabHandover({ channel, locks: undefined, answerMs: 50 })
    }
}

/** the root the vault in `storage` holds, opened with the PRF output of the passkey made first */
async function rootIn(storage) {
    const [record] = JSON.parse(storage.getItem(VAULTS_KEY))
    const [{ rawCredentialId, prfOutput }] = passkeys.made
    const { payload } = await openVault(record.vault, { slotKey: await deriveAesKey(prfOutput, SLOT_INFO), rawCredentialId })
    return rootOf(payload)
}

beforeEach(() => {
    passkeys.made.length = 0
    passkeys.cancel = false
    passkeys.refuse = false
    passkeys.domains.clear()
    directory.published.length = 0
})
afterEach(() => vi.restoreAllMocks())

describe('a temporary identity (#97)', () => {
    it('starts without a prompt and keeps nothing', async () => {
        const storage = memoryStorage()
        const { session, held } = await loadPage(storage)
        session.expectTemporary()
        expect(get(session.temporaryAhead)).toBe(true)
        expect(get(session.session)).toBeUndefined()
        // the app writes its exchanges meanwhile: held in memory
        held.setItem('decontact.exchanges.v1', '{"did:key:z6MkAlice":{}}')

        const signer = await session.startTemporary()
        expect(signer.did).toMatch(/^did:key:z6Mk/)
        expect(await session.ready).toBe(signer)
        expect(get(session.session)).toEqual({ did: signer.did, slots: [], temporary: true })
        expect(get(session.temporaryAhead)).toBe(false)
        expect(session.isTemporary()).toBe(true)
        expect(await session.startTemporary()).toBe(signer) // once
        expect(session.currentSigner()).toBe(signer)
        expect(session.currentEncryptionKeys().publicKey).toHaveLength(32)
        expect(passkeys.made).toEqual([])
        expect(storage.keys()).toEqual([])
    })

    it('a second tab of the browser takes it over, with what was held; the first steps back', async () => {
        const tab = browserTabs()
        const first = await loadPage(memoryStorage(), { tabs: tab() })
        first.session.expectTemporary()
        first.held.setItem('decontact.exchanges.v1', '{"did:key:z6MkAlice":{}}')
        const signer = await first.session.startTemporary()

        const storage = memoryStorage()
        const second = await loadPage(storage, { tabs: tab() })
        second.session.expectTemporary()
        const taken = await second.session.startTemporary()
        expect(taken.did).toBe(signer.did)
        expect(get(second.session.session)).toEqual({ did: signer.did, slots: [], temporary: true })
        expect(second.held.getItem('decontact.exchanges.v1')).toBe('{"did:key:z6MkAlice":{}}')
        expect(get(second.session.movedToOtherTab)).toBe(false)
        // nothing written on the way
        expect(storage.keys()).toEqual([])
        // the first tab holds the root no more, and says where the invitation goes on
        expect(get(first.session.movedToOtherTab)).toBe(true)
        expect(first.session.isTemporary()).toBe(false)
    })

    it('a passkey secures it: same DID, same keys, a vault with the temporary root, published', async () => {
        const storage = memoryStorage()
        const { session, held } = await loadPage(storage)
        session.expectTemporary()
        held.setItem('decontact.exchanges.v1', '{"did:key:z6MkAlice":{"choice":"share"}}')
        const signer = await session.startTemporary()
        const keys = session.currentEncryptionKeys()
        await session.attachOrbitDB({ stand: 'in' })
        expect(directory.published).toEqual([]) // nothing to publish while temporary

        expect(await session.secureWithPasskey({ label: 'Bob phone' })).toBe(signer)
        expect(passkeys.made).toHaveLength(1)
        expect(session.isTemporary()).toBe(false)
        const now = get(session.session)
        expect(now).toMatchObject({ did: signer.did })
        expect(now.temporary).toBeUndefined()
        expect(now.slots.map((slot) => [slot.label, slot.current])).toEqual([['Bob phone', true]])
        expect(get(session.securedNow)).toBe(true)
        // the books keep running under the same identity: nothing is opened again
        expect(session.currentSigner()).toBe(signer)
        expect(session.currentEncryptionKeys()).toBe(keys)

        // the vault holds a random root, from which the same DID comes
        const root = await rootIn(storage)
        expect(hex(root)).not.toBe(hex(passkeys.made[0].prfOutput))
        const { createSecretSigner } = await import('@le-space/orbitdb-identity-provider-webauthn-did')
        expect((await createSecretSigner(root, { info: IDENTITY_INFO })).did).toBe(signer.did)
        expect(storage.getItem(LAST_SLOT_KEY)).toBe(now.slots[0].kid)
        // what was held is kept now
        expect(storage.getItem('decontact.exchanges.v1')).toBe('{"did:key:z6MkAlice":{"choice":"share"}}')
        expect(held.holding).toBe(false)
        // published where an empty device with this passkey looks
        expect(directory.published).toHaveLength(1)
        expect(directory.published[0].record.vault).toEqual(JSON.parse(storage.getItem(VAULTS_KEY))[0].vault)
        // and stored in the clear: neither the root nor the identity's key
        const seed = await deriveSubkey(root, IDENTITY_INFO)
        for (const secret of [hex(root), hex(seed)]) expect(storage.text()).not.toContain(secret)
    })

    it('an empty browser finds nothing until the vault record is in the network; looking again then opens the same DID (#181)', async () => {
        const first = await loadPage(memoryStorage())
        first.session.expectTemporary()
        const { did } = await first.session.startTemporary()
        await first.session.attachOrbitDB({ stand: 'in' })
        await first.session.secureWithPasskey()
        const [{ record }] = directory.published

        // as the app installed on an iPhone: its own storage, empty; the network is there
        const empty = await loadPage(memoryStorage(), { helia: { stand: 'in' } })
        const { lookUpRecords } = await import('./vault-directory.js')
        expect(empty.session.vaultKeptHere()).toBe(false)
        await expect(empty.session.unlockWithPasskey({ any: true })).rejects.toMatchObject({ code: 'VAULT_NO_SLOT' })
        // the record has not arrived yet: the same passkey, no second prompt, nothing again
        await expect(empty.session.lookAgainForPasskey()).rejects.toMatchObject({ code: 'VAULT_NO_SLOT' })
        expect(get(empty.session.session)).toBeUndefined()
        // now it has
        lookUpRecords.mockResolvedValueOnce([record])
        const signer = await empty.session.lookAgainForPasskey()
        expect(signer.did).toBe(did)
        expect(get(empty.session.session).temporary).toBeUndefined()
        await expect(empty.session.lookAgainForPasskey()).rejects.toThrow('No passkey is waiting')
    })

    it('after a reload the passkey unlocks the same DID', async () => {
        const storage = memoryStorage()
        const first = await loadPage(storage)
        first.session.expectTemporary()
        const { did } = await first.session.startTemporary()
        await first.session.secureWithPasskey()

        const reloaded = await loadPage(storage)
        expect(reloaded.session.vaultKeptHere()).toBe(true)
        const signer = await reloaded.session.unlockWithPasskey()
        expect(signer.did).toBe(did)
        expect(get(reloaded.session.session).temporary).toBeUndefined()
    })

    it('opened with a passkey of a former passkey domain, offers a passkey of the current one, which opens it from then on', async () => {
        const storage = memoryStorage()
        const first = await loadPage(storage)
        first.session.expectTemporary()
        const { did } = await first.session.startTemporary()
        await first.session.secureWithPasskey()
        passkeys.domains.set(hex(passkeys.made[0].rawCredentialId), 'old.example')

        const reloaded = await loadPage(storage)
        await reloaded.session.unlockWithPasskey()
        expect(get(reloaded.session.passkeyMove)).toBe('old.example')

        await reloaded.session.movePasskey({ label: 'moved' })
        expect(get(reloaded.session.passkeyMove)).toBeUndefined()
        expect(get(reloaded.session.session).slots.map((slot) => slot.label)).toContain('moved')
        const moved = passkeys.made.at(-1)
        const last = storage.getItem(LAST_SLOT_KEY)
        expect(get(reloaded.session.session).slots.find((slot) => slot.kid === last).label).toBe('moved')

        // the next start asks the new passkey, and offers nothing
        const again = await loadPage(storage)
        const signer = await again.session.unlockWithPasskey()
        expect(signer.did).toBe(did)
        expect(get(again.session.passkeyMove)).toBeUndefined()
        expect(get(again.session.session).kid).toBe(last)
        expect(passkeys.made.at(-1)).toBe(moved)
    })

    it('a move the browser turns down adds no passkey, and is not offered again in this session', async () => {
        const storage = memoryStorage()
        const first = await loadPage(storage)
        first.session.expectTemporary()
        await first.session.startTemporary()
        await first.session.secureWithPasskey()
        passkeys.domains.set(hex(passkeys.made[0].rawCredentialId), 'old.example')

        const reloaded = await loadPage(storage)
        await reloaded.session.unlockWithPasskey()
        const slots = get(reloaded.session.session).slots.length
        passkeys.refuse = true
        await expect(reloaded.session.movePasskey()).rejects.toMatchObject({ name: 'SecurityError' })
        expect(get(reloaded.session.passkeyMove)).toBeUndefined()
        expect(get(reloaded.session.session).slots.length).toBe(slots)
    })

    it('a cancelled prompt leaves it temporary and writes nothing', async () => {
        const storage = memoryStorage()
        const { session, held } = await loadPage(storage)
        session.expectTemporary()
        held.setItem('decontact.exchanges.v1', '{}')
        const { did } = await session.startTemporary()
        passkeys.cancel = true
        await expect(session.secureWithPasskey()).rejects.toMatchObject({ name: 'NotAllowedError' })
        expect(session.isTemporary()).toBe(true)
        expect(get(session.session)).toEqual({ did, slots: [], temporary: true })
        expect(storage.keys()).toEqual([])

        // offered again, it works
        passkeys.cancel = false
        expect((await session.secureWithPasskey()).did).toBe(did)
        expect(storage.getItem(VAULTS_KEY)).not.toBeNull()
    })

    it('asked twice at once, it makes one passkey', async () => {
        const storage = memoryStorage()
        const { session } = await loadPage(storage)
        session.expectTemporary()
        await session.startTemporary()
        const [a, b] = await Promise.all([session.secureWithPasskey(), session.secureWithPasskey()])
        expect(a).toBe(b)
        expect(passkeys.made).toHaveLength(1)
        expect(JSON.parse(storage.getItem(VAULTS_KEY))).toHaveLength(1)
    })

    it('a vault opened on the passkey screen first: no temporary identity, what was held is kept', async () => {
        const storage = memoryStorage()
        const { session, held } = await loadPage(storage)
        session.expectTemporary()
        held.setItem('decontact.exchanges.v1', '{"did:key:z6MkAlice":{}}')
        const signer = await session.createAddressBook({ label: 'Bob laptop' })
        expect(get(session.temporaryAhead)).toBe(false)
        expect(storage.getItem('decontact.exchanges.v1')).toBe('{"did:key:z6MkAlice":{}}')
        expect(await session.startTemporary()).toBe(signer)
        expect(session.isTemporary()).toBe(false)
        await expect(session.secureWithPasskey()).rejects.toThrow(/no temporary identity/)
    })
})

describe('where the vault record is published', () => {
    const wordsLookup = async (words) => lookupIdOf(await wordsSecret(await seedFromWords(words)))
    const lastPublished = () => directory.published.at(-1)

    it('under the words too in every later session, so that they find it after a relay change', async () => {
        const storage = memoryStorage()
        const first = await loadPage(storage)
        await first.session.attachOrbitDB({ stand: 'in' })
        const { did } = await first.session.createAddressBook({ label: 'Laptop' })
        const words = first.session.draftRecoveryWords()
        await first.session.keepRecoveryWords(words)
        const both = lastPublished().lookupIds
        expect(both).toHaveLength(2)
        expect(both).toContain(await wordsLookup(words))

        // a reload: opened with the passkey, which alone does not know the words' lookup id
        directory.published.length = 0
        const reloaded = await loadPage(storage)
        await reloaded.session.unlockWithPasskey()
        await reloaded.session.attachOrbitDB({ stand: 'in' })
        expect([...lastPublished().lookupIds].sort()).toEqual([...both].sort())
        const { record } = lastPublished()

        // the relay that took the first record is gone; the one now holds what the reload published
        const empty = await loadPage(memoryStorage(), { helia: { stand: 'in' } })
        const { lookUpRecords } = await import('./vault-directory.js')
        const wordsId = await wordsLookup(words)
        lookUpRecords.mockImplementation(async (helia, lookupId) => (lookupId === wordsId ? [record] : []))
        const signer = await empty.session.unlockWithWords(words.join('\n'))
        expect(signer.did).toBe(did)
        lookUpRecords.mockReset()
        lookUpRecords.mockResolvedValue([])
    })

    it('words that find nothing say so, and ask nothing about a passkey', async () => {
        const empty = await loadPage(memoryStorage(), { helia: { stand: 'in' } })
        const words = empty.session.draftRecoveryWords()
        await expect(empty.session.unlockWithWords(words.join(' '))).rejects.toMatchObject({ code: 'WORDS_NO_VAULT' })
        expect(empty.session.passkeyPending()).toBe(false)
        await expect(empty.session.lookAgainForPasskey()).rejects.toThrow('No passkey is waiting')
    })

    it('a slot removed is published under no more', async () => {
        const storage = memoryStorage()
        const page = await loadPage(storage)
        await page.session.attachOrbitDB({ stand: 'in' })
        await page.session.createAddressBook({ label: 'Laptop' })
        const words = page.session.draftRecoveryWords()
        await page.session.keepRecoveryWords(words)
        await page.session.removeVaultSlot(await kidOf(WORDS_SLOT_ID))
        expect(lastPublished().lookupIds).toHaveLength(1)
        expect(lastPublished().lookupIds).not.toContain(await wordsLookup(words))
    })
})
