import { describe, expect, it } from 'vitest'
import { rootPayload } from '@le-space/orbitdb-identity-provider-webauthn-did/vault'
import { contactKey, createInvitation, mayWrite, publicKeyFromDid } from '@le-space/orbitdb-access-controller-decontact'
import { encryptionKeysOf, signerOf } from './vault.js'
import { createPairwise, pairwiseSigner } from './pairwise.js'

async function person(fill) {
    const opened = { payload: rootPayload(new Uint8Array(32).fill(fill)) }
    const signer = await signerOf(opened)
    return { did: signer.did, signer, keys: await encryptionKeysOf(opened, signer.did) }
}

const alice = await person(31)
const bob = await person(32)
const carol = await person(33)

describe('the identity Bob has in Alice\'s book (#273)', () => {
    const inHers = { bookOwner: alice.did, writer: bob.did }

    it('is the same for the two of them, and a did:key that is neither of theirs', async () => {
        const his = await pairwiseSigner(bob.keys, inHers)
        const hers = await pairwiseSigner(alice.keys, inHers)
        expect(hers.did).toBe(his.did)
        expect(his.did).toMatch(/^did:key:z6Mk/)
        expect([alice.did, bob.did]).not.toContain(his.did)
        // either of them signs with it
        const data = new TextEncoder().encode('an entry')
        const key = publicKeyFromDid(his.did)
        expect(await key.verify(data, await his.sign(data))).toBe(true)
        expect(await key.verify(data, await hers.sign(data))).toBe(true)
    })

    it('is nobody else\'s: Carol, who knows both DIDs, gets another', async () => {
        const his = await pairwiseSigner(bob.keys, inHers)
        expect((await pairwiseSigner(carol.keys, inHers)).did).not.toBe(his.did)
    })

    it('is another one in every book, and for every writer', async () => {
        const his = await pairwiseSigner(bob.keys, inHers)
        // Alice in Bob's book
        expect((await pairwiseSigner(bob.keys, { bookOwner: bob.did, writer: alice.did })).did).not.toBe(his.did)
        // Bob in Carol's book, Carol in Alice's
        expect((await pairwiseSigner(bob.keys, { bookOwner: carol.did, writer: bob.did })).did).not.toBe(his.did)
        expect((await pairwiseSigner(alice.keys, { bookOwner: alice.did, writer: carol.did })).did).not.toBe(his.did)
    })

    it('is none in one\'s own book, and none for a DID without a key', async () => {
        await expect(pairwiseSigner(alice.keys, { bookOwner: alice.did, writer: alice.did })).rejects.toThrow('as themselves')
        await expect(pairwiseSigner(alice.keys, { bookOwner: alice.did, writer: 'did:web:example.org' })).rejects.toThrow('no key to agree with')
    })

    it('is invited and writes as any contact does: the access controller sees an invited DID', async () => {
        const his = await pairwiseSigner(bob.keys, inHers)
        const invitation = await createInvitation(alice.signer, alice.did, his.did)
        const card = { _id: contactKey(his.did), owner: his.did, invitation, sealed: {} }
        expect(await mayWrite({ owner: alice.did, writer: his.did, payload: { op: 'PUT', key: card._id, value: card } })).toBe(true)
        // Bob's own DID does not write under it, and the invitation is none for him
        expect(await mayWrite({ owner: alice.did, writer: bob.did, payload: { op: 'PUT', key: card._id, value: card } })).toBe(false)
        const own = { ...card, _id: contactKey(bob.did), owner: bob.did }
        expect(await mayWrite({ owner: alice.did, writer: bob.did, payload: { op: 'PUT', key: own._id, value: own } })).toBe(false)
    })
})

describe('the identities of one person\'s relationships', () => {
    it('gives our DID in their book and theirs in ours, each worked out once', async () => {
        const hers = createPairwise({ me: alice.did, keys: alice.keys })
        const his = createPairwise({ me: bob.did, keys: bob.keys })
        expect(await hers.didInOurBook(bob.did)).toBe(await his.ourDidIn(alice.did))
        expect(await his.didInOurBook(alice.did)).toBe(await hers.ourDidIn(bob.did))
        expect(await hers.ourDidIn(bob.did)).not.toBe(await his.ourDidIn(alice.did))
        expect((await his.ourSignerIn(alice.did)).did).toBe(await his.ourDidIn(alice.did))
        expect(await his.ourSignerIn(alice.did)).toBe(await his.ourSignerIn(alice.did))
    })

    it('asks again for somebody it found no key for', async () => {
        const hers = createPairwise({ me: alice.did, keys: alice.keys })
        await expect(hers.didInOurBook('did:web:example.org')).rejects.toThrow()
        await expect(hers.didInOurBook('did:web:example.org')).rejects.toThrow()
        expect(await hers.didInOurBook(bob.did)).toMatch(/^did:key:/)
    })
})
