import { describe, expect, it } from 'vitest'
import { rootPayload } from '@le-space/orbitdb-identity-provider-webauthn-did/vault'
import { contactKey, createInvitation } from '@le-space/orbitdb-access-controller-decontact'
import { encryptionKeysOf, signerOf } from '../identity/vault.js'
import { createPairwise } from '../identity/pairwise.js'
import { contactsBefore, createMovesOffered, moveStep, offersIn, withoutMoved } from './moves.js'

async function person(fill) {
    const opened = { payload: rootPayload(new Uint8Array(32).fill(fill)) }
    const signer = await signerOf(opened)
    const keys = await encryptionKeysOf(opened, signer.did)
    return { did: signer.did, signer, pairwise: createPairwise({ me: signer.did, keys }) }
}
const [alice, bob, carol] = await Promise.all([51, 52, 53].map(person))

/** a record of Alice's book, opened: a contact's card under their own DID, or under the one they have in her book */
const before = (did, more = {}) => ({ key: contactKey(did), value: { _id: contactKey(did), owner: did, firstName: 'Bob', invitation: {}, ...more } })
const moved = (did, there, more = {}) => ({ key: contactKey(there), value: { _id: contactKey(there), owner: did, as: there, firstName: 'Bob', invitation: {}, ...more } })
const place = (did, key = contactKey(did)) => ({ key, value: { _id: key, owner: did, firstName: 'invited', lastName: did } })

describe('contacts from before #273', () => {
    it('are the ones whose own card lies under their own DID', () => {
        const records = [
            before(bob.did),
            moved(carol.did, 'did:key:z6MkCarolThere'),
            place('did:key:z6MkInvited'),
            { key: contactKey('did:key:z6MkMailed'), value: { owner: 'did:key:z6MkMailed', snapshot: true } },
            { key: 'own', value: { _id: 'own', owner: alice.did, own: true } },
            { key: 'about:1', value: { about: bob.did } }
        ]
        expect([...contactsBefore(records, alice.did)]).toEqual([bob.did])
    })

    it('count once while their card lies under both DIDs: the one for our book', () => {
        const there = 'did:key:z6MkBobThere'
        const records = [before(bob.did, { lastName: 'Old' }), moved(bob.did, there, { lastName: 'New' }), before(carol.did)]
        expect(withoutMoved(records)).toEqual({ visible: [records[1], records[2]], left: [contactKey(bob.did)] })
        expect([...contactsBefore(withoutMoved(records).visible, alice.did)]).toEqual([carol.did])
        // the place we made for a card is no card that moved
        const waiting = [before(bob.did), place(bob.did, contactKey(there))]
        expect(withoutMoved(waiting)).toEqual({ visible: waiting, left: [] })
    })
})

describe("the offer a contact's card carries", () => {
    const ourDidIn = (owner) => alice.pairwise.ourDidIn(owner)

    it('is their invitation for the DID we have in their book', async () => {
        const there = await alice.pairwise.ourDidIn(bob.did)
        const invites = await createInvitation(bob.signer, bob.did, there)
        const offers = await offersIn([before(bob.did, { invites }), before(carol.did)], { me: alice.did, ourDidIn })
        expect([...offers]).toEqual([[bob.did, invites]])
        // read again, the signature is not checked again: what was found is remembered
        const checked = new Map()
        await offersIn([before(bob.did, { invites })], { me: alice.did, ourDidIn, checked })
        expect([...checked.values()]).toEqual([true])
        checked.set([...checked.keys()][0], false)
        expect((await offersIn([before(bob.did, { invites })], { me: alice.did, ourDidIn, checked })).size).toBe(0)
    })

    it('is none when somebody else signed it, or it is for another DID', async () => {
        const there = await alice.pairwise.ourDidIn(bob.did)
        const records = [
            // Carol's invitation in a card that says it is Bob's
            before(bob.did, { invites: await createInvitation(carol.signer, carol.did, there) }),
            // Bob's invitation for our own DID: the one we have from before
            before(carol.did, { invites: await createInvitation(carol.signer, carol.did, alice.did) }),
            before('did:key:z6MkNobody', { invites: 'yes' }),
            // on the place we made for a card nothing counts
            { ...place(bob.did), value: { ...place(bob.did).value, invites: await createInvitation(bob.signer, bob.did, there) } }
        ]
        expect((await offersIn(records, { me: alice.did, ourDidIn })).size).toBe(0)
        // without a DID of ours in their book there is nothing to take
        const invites = await createInvitation(bob.signer, bob.did, there)
        expect((await offersIn([before(bob.did, { invites })], { me: alice.did, ourDidIn: async () => undefined })).size).toBe(0)
    })
})

describe('our card in the book of a contact who offered the move', () => {
    it('is written under the new DID, and the old one taken out', () => {
        expect(moveStep({ before: true, moved: false })).toBe('move')
        // the page was closed in between: only the old one is left
        expect(moveStep({ before: true, moved: true })).toBe('clear')
        expect(moveStep({ before: false, moved: true })).toBe('done')
    })

    it('stays as it is where it is not to go, or is not there', () => {
        expect(moveStep({ before: false, moved: false })).toBe('leave')
        expect(moveStep({ before: true, moved: false, removed: true })).toBe('leave')
        expect(moveStep({ before: true, moved: false, withheld: true })).toBe('leave')
        // what is left of a move goes all the same
        expect(moveStep({ before: true, moved: true, withheld: true })).toBe('clear')
    })
})

describe('whom this device offered the move', () => {
    const storage = () => {
        const kept = new Map()
        return { getItem: (key) => kept.get(key) ?? null, setItem: (key, value) => kept.set(key, value), kept }
    }

    it('is remembered', () => {
        const device = storage()
        const offered = createMovesOffered(device)
        expect(offered.has(bob.did)).toBe(false)
        offered.add(bob.did)
        offered.add(carol.did)
        expect(createMovesOffered(device).has(bob.did)).toBe(true)
        expect(createMovesOffered(device).has(carol.did)).toBe(true)
        // nothing of a card or a name: DIDs only
        expect(JSON.parse(device.kept.get('decontact.moves-offered.v1'))).toEqual([bob.did, carol.did])
    })

    it('holds for the page where storage takes nothing, and reads past what somebody broke', () => {
        const full = { getItem: () => null, setItem: () => { throw new Error('full') } }
        const offered = createMovesOffered(full)
        offered.add(bob.did)
        expect(offered.has(bob.did)).toBe(true)
        const broken = { getItem: () => '{"not":"a list"}', setItem: () => {} }
        expect(createMovesOffered(broken).has(bob.did)).toBe(false)
    })
})
