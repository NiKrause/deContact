import { describe, expect, it } from 'vitest'
import { rootPayload } from '@le-space/orbitdb-identity-provider-webauthn-did/vault'
import { contactKey, createInvitation, mayWrite } from '@le-space/orbitdb-access-controller-decontact'
import { encryptionKeysOf, signerOf } from '../identity/vault.js'
import { createPairwise } from '../identity/pairwise.js'
import { isSealedCard, mediaIdsOf, openCard, sealCard } from './cards.js'

async function person(fill) {
    const opened = { payload: rootPayload(new Uint8Array(32).fill(fill)) }
    const signer = await signerOf(opened)
    return { did: signer.did, signer, keys: await encryptionKeysOf(opened, signer.did) }
}

const alice = await person(11)
const bob = await person(12)
const carol = await person(13)

const bobsCard = async () => ({
    _id: contactKey(bob.did),
    owner: bob.did,
    firstName: 'Bob',
    lastName: 'Stromwerk',
    city: 'Example City',
    sharedAddress: '/orbitdb/zdpuBobsBook',
    invitation: await createInvitation(alice.signer, alice.did, bob.did)
})

/** the operation OrbitDB's documents database appends for `put(doc)` */
const putOf = (doc) => ({ op: 'PUT', key: doc._id, value: doc })

describe('a card Bob writes into Alice\'s book', () => {
    it('keeps in the clear only what the access controller checks', async () => {
        const stored = await sealCard(await bobsCard(), { bookOwner: alice.did, writer: bob.did })
        expect(Object.keys(stored).sort()).toEqual(['_id', 'invitation', 'owner', 'sealed'])
        expect(isSealedCard(stored)).toBe(true)
        const text = JSON.stringify(stored)
        for (const plain of ['Stromwerk', 'Example City', 'zdpuBobsBook']) expect(text).not.toContain(plain)
    })

    it('is still accepted by the access controller, and a forged one still refused', async () => {
        const stored = await sealCard(await bobsCard(), { bookOwner: alice.did, writer: bob.did })
        expect(await mayWrite({ owner: alice.did, writer: bob.did, payload: putOf(stored) })).toBe(true)
        // Carol cannot use Bob's invitation, nor write under Bob's key
        const forged = await sealCard({ ...(await bobsCard()), _id: contactKey(carol.did), owner: carol.did }, { bookOwner: alice.did, writer: carol.did })
        expect(await mayWrite({ owner: alice.did, writer: carol.did, payload: putOf(forged) })).toBe(false)
        expect(await mayWrite({ owner: alice.did, writer: carol.did, payload: putOf(stored) })).toBe(false)
    })

    it('opens for Alice only', async () => {
        const stored = await sealCard(await bobsCard(), { bookOwner: alice.did, writer: bob.did })
        const opened = await openCard(stored, { bookOwner: alice.did, keys: alice.keys })
        expect(opened).toMatchObject({ firstName: 'Bob', lastName: 'Stromwerk', sharedAddress: '/orbitdb/zdpuBobsBook', owner: bob.did })
        expect(opened.sealed).toBeUndefined()
        // Bob, or a relay, sees the clear fields only
        expect(await openCard(stored, { bookOwner: alice.did })).toEqual({
            _id: stored._id,
            owner: bob.did,
            invitation: stored.invitation,
            sealed: true
        })
        expect(await openCard(stored, { bookOwner: alice.did, keys: bob.keys })).toMatchObject({ sealed: true, unreadable: true })
    })

    it('does not open when copied under another key or into another book', async () => {
        const stored = await sealCard(await bobsCard(), { bookOwner: alice.did, writer: bob.did })
        const copied = { ...stored, _id: contactKey(carol.did), owner: carol.did }
        expect(await openCard(copied, { bookOwner: alice.did, keys: alice.keys })).toMatchObject({ unreadable: true })
        // sealed to Alice: Carol's book cannot read it, even under the same key
        expect(await openCard(stored, { bookOwner: carol.did, keys: carol.keys })).toMatchObject({ unreadable: true })
    })

    it('cannot pass for Alice\'s own card', async () => {
        const stored = await sealCard({ ...(await bobsCard()), own: true }, { bookOwner: alice.did, writer: bob.did })
        expect((await openCard(stored, { bookOwner: alice.did, keys: alice.keys })).own).toBeUndefined()
    })

    it('cannot change the checked fields from inside the seal', async () => {
        const card = await bobsCard()
        const stored = await sealCard(card, { bookOwner: alice.did, writer: bob.did })
        // what the controller checked wins over whatever sits in the sealed part
        const opened = await openCard({ ...stored, owner: bob.did }, { bookOwner: alice.did, keys: alice.keys })
        expect(opened.owner).toBe(bob.did)
        expect(opened.invitation).toEqual(card.invitation)
    })
})

describe('what Alice writes into her own book', () => {
    it('keeps only the _id in the clear: her card, placeholders, the books she was invited into', async () => {
        const own = { _id: 'a1b2', owner: alice.did, own: true, firstName: 'Alice', sharedAddress: '/orbitdb/zdpuAlicesBook' }
        const placeholder = { _id: contactKey(bob.did), owner: bob.did, firstName: 'invited', lastName: bob.did }
        for (const doc of [own, placeholder]) {
            const stored = await sealCard(doc, { bookOwner: alice.did, writer: alice.did })
            expect(Object.keys(stored).sort()).toEqual(['_id', 'sealed'])
            // the owner is sealed (a placeholder's _id names the invitee anyway: contact:<DID>)
            expect(stored.owner).toBeUndefined()
            expect(JSON.stringify(stored.sealed)).not.toContain(doc.firstName)
            expect(await openCard(stored, { bookOwner: alice.did, keys: alice.keys })).toEqual(doc)
        }
    })
})

describe('documents from before #59', () => {
    it('keep the invitation of a contact\'s card in the clear when the owner seals them again', async () => {
        const plain = await bobsCard()
        const stored = await sealCard(plain, { bookOwner: alice.did, writer: alice.did })
        // Bob's app finds its invitation here to update his card
        expect(stored).toMatchObject({ _id: plain._id, owner: bob.did, invitation: plain.invitation })
        expect(JSON.stringify(stored)).not.toContain('Stromwerk')
        expect(await openCard(stored, { bookOwner: alice.did, keys: alice.keys })).toMatchObject({ firstName: 'Bob', owner: bob.did })
    })

    it('are read as they are', async () => {
        const plain = { _id: 'old', owner: alice.did, own: true, firstName: 'Alice' }
        expect(await openCard(plain, { bookOwner: alice.did, keys: alice.keys })).toEqual(plain)
        const bobsOld = { _id: contactKey(bob.did), owner: bob.did, own: true, firstName: 'Bob' }
        expect((await openCard(bobsOld, { bookOwner: alice.did, keys: alice.keys })).own).toBeUndefined()
    })

    it('need a DID to seal to', async () => {
        await expect(sealCard({ _id: 'x' }, { bookOwner: 'did:web:example.com', writer: alice.did })).rejects.toThrow()
        await expect(sealCard({}, { bookOwner: alice.did, writer: alice.did })).rejects.toThrow()
    })
})

describe('mediaIds: the CIDs of a card\'s sound and film, in the clear for the relays (#236)', () => {
    const sound = { cid: 'bafkreicqs7t5lbzvf5ijobrk4z47g662labnt6dvvoquzdfu2gqyrlnbpe', type: 'audio/mpeg', size: 1000, role: 'sound' }
    const film = { cid: 'bafybeiclfqyayesyoqg6covezmjzwre7c26dhyjhqpzdj5lmqkl63vewry', type: 'video/mp4', size: 3145745, role: 'film' }
    const withMedia = async () => ({ ...(await bobsCard()), template: { v: 1, builtin: 'classic', media: [sound, film] } })

    it('a card with a sound and a film names their CIDs beside the seal, and nothing else of them', async () => {
        const stored = await sealCard(await withMedia(), { bookOwner: alice.did, writer: bob.did })
        expect(Object.keys(stored).sort()).toEqual(['_id', 'invitation', 'mediaIds', 'owner', 'sealed'])
        expect(stored.mediaIds).toEqual([sound.cid, film.cid])
        const text = JSON.stringify(stored)
        for (const plain of ['audio/mpeg', 'video/mp4', 'classic', 'Stromwerk']) expect(text).not.toContain(plain)
    })

    it('is still accepted by the access controller', async () => {
        const stored = await sealCard(await withMedia(), { bookOwner: alice.did, writer: bob.did })
        expect(await mayWrite({ owner: alice.did, writer: bob.did, payload: putOf(stored) })).toBe(true)
    })

    it('the owner\'s own card: the media of every business card, each once', async () => {
        const own = {
            _id: 'own',
            owner: alice.did,
            own: true,
            template: { v: 1, builtin: 'classic', media: [sound] },
            businessCards: [{ id: 'b1', template: { v: 1, builtin: 'bold', media: [sound, film] } }, { id: 'b2' }]
        }
        expect(mediaIdsOf(own)).toEqual([sound.cid, film.cid])
        const stored = await sealCard(own, { bookOwner: alice.did, writer: alice.did })
        expect(Object.keys(stored).sort()).toEqual(['_id', 'mediaIds', 'sealed'])
    })

    it('only what card/media.js takes; a card without media has no mediaIds', async () => {
        expect(mediaIdsOf({ template: { v: 1, builtin: 'classic', media: [{ ...sound, cid: 'https://example.com/a.mp3' }] } })).toEqual([])
        expect(Object.keys(await sealCard(await bobsCard(), { bookOwner: alice.did, writer: bob.did }))).not.toContain('mediaIds')
        // a mediaIds the caller hands in is not taken over
        expect(Object.keys(await sealCard({ ...(await bobsCard()), mediaIds: [sound.cid] }, { bookOwner: alice.did, writer: bob.did }))).not.toContain('mediaIds')
    })

    it('opening reads the sealed template, never the clear mediaIds', async () => {
        const stored = await sealCard(await withMedia(), { bookOwner: alice.did, writer: bob.did })
        const opened = await openCard({ ...stored, mediaIds: ['bafkreisomethingelse'] }, { bookOwner: alice.did, keys: alice.keys })
        expect(opened.mediaIds).toBeUndefined()
        expect(opened.template.media).toEqual([sound, film])
        expect(await openCard(stored, { bookOwner: alice.did })).not.toHaveProperty('mediaIds')
    })
})

describe('mediaIds: the design collections a card names, each collection and its designs (#240)', () => {
    const collection = 'bagaaieraiwissas3o7yi6uqwfk7x5ehflnzfy4p4xhvfkja5pcyglc7xuduq'
    const design = 'bagaaierawczakze5wlhgfv4yondbuqtclwflusihofg7e367tteyf3s3rumq'
    const sound = { cid: 'bafkreicqs7t5lbzvf5ijobrk4z47g662labnt6dvvoquzdfu2gqyrlnbpe', type: 'audio/mpeg', size: 1000, role: 'sound' }

    it('our own card names the collection and every design in it, after its sound and film', async () => {
        const own = { _id: 'own', owner: alice.did, own: true, template: { v: 1, builtin: 'classic', media: [sound] }, collections: [{ cid: collection, designs: [design], at: 1 }] }
        expect(mediaIdsOf(own)).toEqual([sound.cid, collection, design])
        const stored = await sealCard(own, { bookOwner: alice.did, writer: alice.did })
        expect(Object.keys(stored).sort()).toEqual(['_id', 'mediaIds', 'sealed'])
        expect(stored.mediaIds).toEqual([sound.cid, collection, design])
        expect(await mayWrite({ owner: alice.did, writer: alice.did, payload: putOf(stored) })).toBe(true)
        // which collections they are, by name, stays sealed
        const opened = await openCard(stored, { bookOwner: alice.did, keys: alice.keys })
        expect(opened.collections).toEqual(own.collections)
    })

    it('only CIDs a collection may name', () => {
        expect(mediaIdsOf({ collections: [{ cid: 'https://example.com/c.json', designs: [design] }, { cid: collection, designs: ['ipfs://x', sound.cid] }] })).toEqual([collection, sound.cid])
    })
})

describe('a card Bob writes under his DID for Alice\'s book (#273)', () => {
    const hers = createPairwise({ me: alice.did, keys: alice.keys })
    const his = createPairwise({ me: bob.did, keys: bob.keys })
    const didOf = (person) => hers.didInOurBook(person)

    async function cardAs(writer, fields = {}) {
        const did = await writer.ourDidIn(alice.did)
        return {
            _id: contactKey(did),
            owner: did,
            person: bob.did,
            firstName: 'Bob',
            lastName: 'Stromwerk',
            invitation: await createInvitation(alice.signer, alice.did, did),
            ...fields
        }
    }

    it('shows neither Bob\'s DID nor Alice\'s contact in the clear, and passes the access controller', async () => {
        const card = await cardAs(his)
        const stored = await sealCard(card, { bookOwner: alice.did, writer: card.owner })
        expect(Object.keys(stored).sort()).toEqual(['_id', 'invitation', 'owner', 'sealed'])
        expect(JSON.stringify(stored)).not.toContain(bob.did)
        expect(await mayWrite({ owner: alice.did, writer: card.owner, payload: putOf(stored) })).toBe(true)
        expect(await mayWrite({ owner: alice.did, writer: bob.did, payload: putOf(stored) })).toBe(false)
    })

    it('opens for Alice as Bob\'s card, with the DID it was written with', async () => {
        const card = await cardAs(his)
        const stored = await sealCard(card, { bookOwner: alice.did, writer: card.owner })
        const opened = await openCard(stored, { bookOwner: alice.did, keys: alice.keys, didOf })
        expect(opened).toMatchObject({ _id: card._id, owner: bob.did, as: card.owner, firstName: 'Bob', lastName: 'Stromwerk' })
        expect(opened.person).toBeUndefined()
    })

    it('does not open as somebody else\'s: Carol, invited herself, names Bob as the person', async () => {
        const hersOfCarol = createPairwise({ me: carol.did, keys: carol.keys })
        const card = await cardAs(hersOfCarol, { firstName: 'Bob', lastName: 'Not Really' })
        const stored = await sealCard(card, { bookOwner: alice.did, writer: card.owner })
        // the access controller takes it: Carol is invited under her DID for this book
        expect(await mayWrite({ owner: alice.did, writer: card.owner, payload: putOf(stored) })).toBe(true)
        const opened = await openCard(stored, { bookOwner: alice.did, keys: alice.keys, didOf })
        expect(opened).toEqual({ _id: card._id, owner: card.owner, invitation: card.invitation, sealed: true, unreadable: true })
    })

    it('does not open where nobody says which DID a person has here, nor for the owner as the person', async () => {
        const card = await cardAs(his)
        const stored = await sealCard(card, { bookOwner: alice.did, writer: card.owner })
        expect((await openCard(stored, { bookOwner: alice.did, keys: alice.keys })).unreadable).toBe(true)
        const asAlice = await sealCard({ ...card, person: alice.did, own: true }, { bookOwner: alice.did, writer: card.owner })
        const opened = await openCard(asAlice, { bookOwner: alice.did, keys: alice.keys, didOf })
        expect(opened.unreadable).toBe(true)
        expect(opened.own).toBeUndefined()
    })

    it('takes neither `as` nor `person` from a card written under one\'s own DID', async () => {
        const stored = await sealCard({ ...(await bobsCard()), as: carol.did, person: bob.did }, { bookOwner: alice.did, writer: bob.did })
        const opened = await openCard(stored, { bookOwner: alice.did, keys: alice.keys, didOf })
        expect(opened.owner).toBe(bob.did)
        expect(opened.as).toBeUndefined()
        expect(opened.person).toBeUndefined()
    })
})
