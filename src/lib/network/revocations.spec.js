import { describe, expect, it } from 'vitest'
import { rootPayload } from '@le-space/orbitdb-identity-provider-webauthn-did/vault'
import AddressBookAccessController, { contactKey, createInvitation, mayWrite } from '@le-space/orbitdb-access-controller-decontact'
import { encryptionKeysOf, signerOf } from '../identity/vault.js'
import { sealedBook } from '../encryption/sealed-book.js'
import { isRevocation, liftRevocation, removedUs, revocationKey, revocationKeyByDid, revocationOf, revoke, revokedDids, withoutRevoked } from './revocations.js'

async function person(fill) {
    const opened = { payload: rootPayload(new Uint8Array(32).fill(fill)) }
    const signer = await signerOf(opened)
    return { did: signer.did, signer, keys: await encryptionKeysOf(opened, signer.did) }
}

const alice = await person(21)
const bob = await person(22)
const carol = await person(23)

/**
 * Alice's book as OrbitDB's documents database keeps it: one store, written through the
 * real rule of the access controller (`mayWrite`). `as(person)` is that person's copy,
 * wrapped as the app wraps it: Alice opens everything, the others only the clear fields.
 */
function alicesBook() {
    const docs = new Map()
    let entries = 0
    const copyOf = (writer) => ({
        address: '/orbitdb/zdpuAlicesBook',
        access: { type: AddressBookAccessController.type, owner: alice.did },
        async put(doc) {
            if (!(await mayWrite({ owner: alice.did, writer, payload: { op: 'PUT', key: doc._id, value: doc } }))) {
                throw new Error(`${writer} is not allowed to write ${doc._id}`)
            }
            const hash = `entry${++entries}`
            docs.set(doc._id, { key: doc._id, value: doc, hash })
            return hash
        },
        async del(key) {
            if (!(await mayWrite({ owner: alice.did, writer, payload: { op: 'DEL', key, value: null } }))) {
                throw new Error(`${writer} is not allowed to delete ${key}`)
            }
            docs.delete(key)
            return `entry${++entries}`
        },
        get: async (key) => docs.get(key),
        all: async () => [...docs.values()]
    })
    return {
        docs,
        as: (who) => sealedBook(copyOf(who.did), { me: who.did, keys: who === alice ? who.keys : undefined })
    }
}

const cardOf = async (who, extra = {}) => ({
    _id: contactKey(who.did),
    owner: who.did,
    firstName: who === bob ? 'Bob' : 'Carol',
    lastName: who === bob ? 'Stromwerk' : 'Beispiel',
    sharedAddress: `/orbitdb/zdpu${who === bob ? 'Bobs' : 'Carols'}Book`,
    invitation: await createInvitation(alice.signer, alice.did, who.did),
    ...extra
})

/** the key of Alice's revocation of `who`, as Alice works it out */
const keyFor = (who) => revocationKey({ owner: alice.did, contact: who.did, keys: alice.keys })
const asAlice = { owner: alice.did, keys: alice.keys }

describe('the key of a revocation (#273)', () => {
    it('is the same for the owner and the contact, each with their own keys', async () => {
        const hers = await keyFor(bob)
        expect(await revocationKey({ owner: alice.did, contact: bob.did, keys: bob.keys })).toBe(hers)
        expect(hers).toMatch(/^revoked:[A-Za-z0-9_-]{22}$/)
    })

    it('says nothing of the two: neither DID is in it, and nobody else gets it', async () => {
        const hers = await keyFor(bob)
        expect(hers).not.toContain(bob.did)
        expect(hers).not.toContain(alice.did)
        // Carol knows both DIDs, as a relay and every other contact of Alice does
        expect(await revocationKey({ owner: alice.did, contact: bob.did, keys: carol.keys })).not.toBe(hers)
    })

    it('differs for another contact, and for the same two in the other book', async () => {
        const hers = await keyFor(bob)
        expect(await keyFor(carol)).not.toBe(hers)
        // Bob removing Alice from his book is another matter
        expect(await revocationKey({ owner: bob.did, contact: alice.did, keys: bob.keys })).not.toBe(hers)
        expect(await revocationKey({ owner: bob.did, contact: alice.did, keys: alice.keys }))
            .toBe(await revocationKey({ owner: bob.did, contact: alice.did, keys: bob.keys }))
    })
})

describe('the revocation document (#82)', () => {
    it('holds whom it means, our DID and the time, and only its key stays in the clear', async () => {
        const book = alicesBook()
        await revoke(book.as(alice), bob.did, { ...asAlice, now: 1_800_000_000_000 })

        const key = await keyFor(bob)
        const stored = book.docs.get(key).value
        expect(Object.keys(stored).sort()).toEqual(['_id', 'sealed'])
        expect(stored._id).toBe(key)
        // nothing of it names either of them
        expect(JSON.stringify(stored)).not.toContain(alice.did)
        expect(JSON.stringify(stored)).not.toContain(bob.did)
        expect([...book.docs.keys()]).toEqual([key])

        expect((await book.as(alice).get(key)).value)
            .toEqual(revocationOf(bob.did, { owner: alice.did, key, now: 1_800_000_000_000 }))
        // Bob's copy of the book shows the key, and nothing of what is sealed to Alice
        expect((await book.as(bob).get(key)).value).toEqual({ _id: key, sealed: true })
    })

    it('tells the contact that the owner removed them, and nobody else', async () => {
        const book = alicesBook()
        await revoke(book.as(alice), bob.did, asAlice)
        expect(await removedUs(book.as(bob), bob.did, { owner: alice.did, keys: bob.keys })).toBe(true)
        expect(await removedUs(book.as(carol), carol.did, { owner: alice.did, keys: carol.keys })).toBe(false)
        // without his keys Bob cannot tell
        expect(await removedUs(book.as(bob), bob.did)).toBe(false)
    })

    it('can be written and deleted by the owner only', async () => {
        const book = alicesBook()
        const key = await keyFor(bob)
        await expect(book.as(bob).put(revocationOf(carol.did, { owner: bob.did, key: await keyFor(carol) }))).rejects.toThrow(/not allowed/)
        await revoke(book.as(alice), bob.did, asAlice)
        await expect(book.as(bob).del(key)).rejects.toThrow(/not allowed/)
        await expect(book.as(carol).del(key)).rejects.toThrow(/not allowed/)
        expect(await removedUs(book.as(bob), bob.did, { owner: alice.did, keys: bob.keys })).toBe(true)
    })
})

describe('a revocation written before #273, under the contact\'s DID', () => {
    const earlier = (who) => ({ _id: revocationKeyByDid(who.did), owner: alice.did, revokedAt: 1 })

    it('still counts, for the owner and for the contact', async () => {
        const book = alicesBook()
        await book.as(alice).put(earlier(bob))
        await book.as(bob).put(await cardOf(bob))
        const { visible, ignored } = withoutRevoked(await book.as(alice).all())
        expect(visible).toEqual([])
        expect(ignored).toEqual([bob.did])
        expect(await removedUs(book.as(bob), bob.did, { owner: alice.did, keys: bob.keys })).toBe(true)
        // an app that has no keys at hand sees this one too
        expect(await removedUs(book.as(bob), bob.did)).toBe(true)
    })

    it('is lifted with the new one, and none is written so any more', async () => {
        const book = alicesBook()
        await book.as(alice).put(earlier(bob))
        // removed again by this version: both are there
        await revoke(book.as(alice), bob.did, asAlice)
        expect([...book.docs.keys()].sort()).toEqual([revocationKeyByDid(bob.did), await keyFor(bob)].sort())
        expect(revokedDids(await book.as(alice).all())).toEqual(new Set([bob.did]))

        expect(await liftRevocation(book.as(alice), bob.did, asAlice)).toBe(true)
        expect([...book.docs.keys()]).toEqual([])
        expect(await removedUs(book.as(bob), bob.did, { owner: alice.did, keys: bob.keys })).toBe(false)
    })
})

describe('what our address book shows of a removed contact (#82)', () => {
    it('ignores their card, however often they write it with their old invitation', async () => {
        const book = alicesBook()
        await book.as(bob).put(await cardOf(bob))
        await book.as(carol).put(await cardOf(carol))
        await revoke(book.as(alice), bob.did, asAlice)

        // the access controller still takes Bob's card: his invitation is signed by Alice
        for (const city of ['Beispielort', 'Musterstadt']) await book.as(bob).put(await cardOf(bob, { city }))
        expect(book.docs.has(contactKey(bob.did))).toBe(true)

        const { visible, ignored } = withoutRevoked(await book.as(alice).all())
        expect(visible.map((record) => record.key)).toEqual([contactKey(carol.did)])
        expect(ignored).toEqual([bob.did])
    })

    it('shows no revocation and keeps everything else', async () => {
        const key = await keyFor(bob)
        const records = [
            { key, value: { _id: key, owner: alice.did, revokes: bob.did, revokedAt: 1 } },
            { key: 'a1b2c3', value: { _id: 'a1b2c3', owner: alice.did, own: true, firstName: 'Alice' } },
            // Alice's own record of Bob's book: only a card under Bob's key counts as his
            { key: 'd4e5f6', value: { _id: 'd4e5f6', owner: bob.did, sharedAddress: '/orbitdb/zdpuBobsBook', subscriber: true } },
            { key: contactKey(carol.did), value: { _id: contactKey(carol.did), owner: carol.did } }
        ]
        expect(revokedDids(records)).toEqual(new Set([bob.did]))
        expect(records.filter(isRevocation)).toHaveLength(1)
        expect(withoutRevoked(records)).toEqual({ visible: records.slice(1), ignored: [], ignoredKeys: [] })
    })

    it('ignores their card under the DID they have in our book alone (#273)', async () => {
        const key = await keyFor(bob)
        const records = [
            { key, value: { _id: key, owner: alice.did, revokes: bob.did, revokedAt: 1 } },
            // as our book opens it (sealed-book.js): the person as owner, the DID it lies under as `as`
            { key: 'contact:did:key:z6MkBobInAlicesBook', value: { _id: 'contact:did:key:z6MkBobInAlicesBook', owner: bob.did, as: 'did:key:z6MkBobInAlicesBook', firstName: 'Bob' } },
            // not his card: our record of his book names him as owner too
            { key: 'd4e5f6', value: { _id: 'd4e5f6', owner: bob.did, sharedAddress: '/orbitdb/zdpuBobsBook', subscriber: true } }
        ]
        expect(withoutRevoked(records)).toEqual({ visible: [records[2]], ignored: [bob.did], ignoredKeys: ['contact:did:key:z6MkBobInAlicesBook'] })
    })

    it('ignores what they write under that DID without saying who they are', async () => {
        const key = await keyFor(bob)
        const there = 'did:key:z6MkBobInAlicesBook'
        const records = [
            { key, value: { _id: key, owner: alice.did, revokes: bob.did, revokedAt: 1 } },
            // a card in the clear, or one that names nobody: its owner is the DID it lies under
            { key: contactKey(there), value: { _id: contactKey(there), owner: there, firstName: 'Bob', lastName: 'Unwanted' } },
            { key: contactKey(carol.did), value: { _id: contactKey(carol.did), owner: carol.did } }
        ]
        // without knowing which DID he has here, it would pass for somebody new
        expect(withoutRevoked(records).visible).toEqual(records.slice(1))
        expect(withoutRevoked(records, { didOf: new Map([[bob.did, there]]) }))
            .toEqual({ visible: [records[2]], ignored: [bob.did], ignoredKeys: [contactKey(there)] })
    })

    it('names nobody for a revocation it cannot read', async () => {
        const key = await keyFor(bob)
        // a copy that does not open: the key alone says nothing
        expect(revokedDids([{ key, value: { _id: key, sealed: true } }])).toEqual(new Set())
    })

    it('shows their card again once we invite them again', async () => {
        const book = alicesBook()
        await revoke(book.as(alice), bob.did, asAlice)
        await book.as(bob).put(await cardOf(bob))
        expect(withoutRevoked(await book.as(alice).all()).visible).toEqual([])

        expect(await liftRevocation(book.as(alice), bob.did, asAlice)).toBe(true)
        expect(await removedUs(book.as(bob), bob.did, { owner: alice.did, keys: bob.keys })).toBe(false)
        const { visible, ignored } = withoutRevoked(await book.as(alice).all())
        expect(visible.map((record) => record.value.lastName)).toEqual(['Stromwerk'])
        expect(ignored).toEqual([])
        // nothing to lift for somebody we never removed
        expect(await liftRevocation(book.as(alice), carol.did, asAlice)).toBe(false)
    })
})
