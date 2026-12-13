import { afterEach, describe, expect, it } from 'vitest'
import { createLibp2p } from 'libp2p'
import { webSockets } from '@libp2p/websockets'
import { noise } from '@chainsafe/libp2p-noise'
import { yamux } from '@chainsafe/libp2p-yamux'
import { rootPayload } from '@le-space/orbitdb-identity-provider-webauthn-did/vault'
import { signerOf } from '../identity/vault.js'
import { CIRCLE_PROTOCOL, MAX_AHEAD_MS, MAX_CONTACTS, answerLists, contactsFor, listProblem, signList, tellList } from './circle-list.js'

const signer = (fill) => signerOf({ payload: rootPayload(new Uint8Array(32).fill(fill)) })
const [alice, bob, carol] = await Promise.all([41, 42, 43].map(signer))
const relay = '12D3KooWQmMRcN42peG5wDCpEp4DyDfygxaArF3fN7CgzCra9sHf'
const other = '12D3KooWPHqmGqmyWpkvNrheZJwr3zMftnQTYmViLRk3FLAmoCAU'

describe("the list of a person's contacts for their relay (#273)", () => {
    it('names each contact once, in one order, and not the person', async () => {
        expect(contactsFor(alice.did, [carol.did, bob.did, alice.did, bob.did])).toEqual([bob.did, carol.did].sort())
        const list = await signList(alice, { relay, contacts: [carol.did, bob.did, bob.did], at: 1000 })
        expect(list).toMatchObject({ v: 1, did: alice.did, relay, at: 1000, contacts: [bob.did, carol.did].sort() })
        expect(await listProblem(list, { relay, now: 2000 })).toBeUndefined()
        expect(await listProblem(await signList(alice, { relay, contacts: [] }), { relay })).toBeUndefined()
    })

    it('holds for the relay it was made for alone', async () => {
        const list = await signList(alice, { relay, contacts: [bob.did], at: 1000 })
        expect(await listProblem(list, { relay: other, now: 2000 })).toBe('for another relay')
        expect(await listProblem({ ...list, relay: other }, { relay: other, now: 2000 })).toBe('bad signature')
    })

    it('is the person\'s own: nobody adds a contact, takes one out, or signs for somebody else', async () => {
        const list = await signList(alice, { relay, contacts: [bob.did], at: 1000 })
        const at = { relay, now: 2000 }
        expect(await listProblem({ ...list, contacts: [bob.did, carol.did].sort() }, at)).toBe('bad signature')
        expect(await listProblem({ ...list, contacts: [] }, at)).toBe('bad signature')
        expect(await listProblem({ ...list, at: 1500 }, at)).toBe('bad signature')
        expect(await listProblem({ ...list, did: bob.did, contacts: [carol.did] }, at)).toBe('bad signature')
        expect(await listProblem({ ...list, sig: undefined }, at)).toBe('bad signature')
        expect(await listProblem({ ...list, sig: 'not base64url' }, at)).toBe('bad signature')
    })

    it('has one form only, and a time the relay can go by', async () => {
        const at = { relay, now: 2000 }
        const list = await signList(alice, { relay, contacts: [bob.did, carol.did], at: 1000 })
        expect(await listProblem({ ...list, v: 2 }, at)).toBe('unknown version')
        expect(await listProblem({ ...list, did: 'did:web:example.org' }, at)).toBe('bad did')
        expect(await listProblem({ ...list, contacts: [...list.contacts].reverse() }, at)).toBe('bad contacts')
        expect(await listProblem({ ...list, contacts: [bob.did, bob.did] }, at)).toBe('bad contacts')
        expect(await listProblem({ ...list, contacts: [alice.did] }, at)).toBe('bad contacts')
        expect(await listProblem({ ...list, contacts: ['bob'] }, at)).toBe('bad contacts')
        expect(await listProblem({ ...list, contacts: 'bob' }, at)).toBe('bad contacts')
        expect(await listProblem({ ...list, contacts: Array.from({ length: MAX_CONTACTS + 1 }, () => bob.did) }, at)).toBe('bad contacts')
        for (const bad of [0, -1, 1.5, '1000', 2000 + MAX_AHEAD_MS + 1]) {
            expect(await listProblem({ ...list, at: bad }, at), String(bad)).toBe('bad time')
        }
        expect(await listProblem(null, at)).toBe('unknown version')
        await expect(signList(alice, { relay, contacts: Array.from({ length: MAX_CONTACTS + 1 }, (_, n) => `did:key:${n}`) })).rejects.toThrow(/at most/)
    })
})

describe('telling the relay', () => {
    const nodes = []
    afterEach(async () => {
        await Promise.all(nodes.splice(0).map((node) => node.stop()))
    })

    /** a node on localhost, as the relay or as an app */
    async function node() {
        const libp2p = await createLibp2p({
            addresses: { listen: ['/ip4/127.0.0.1/tcp/0/ws'] },
            transports: [webSockets()],
            connectionEncrypters: [noise()],
            streamMuxers: [yamux()],
            connectionGater: { denyDialMultiaddr: () => false }
        })
        nodes.push(libp2p)
        return libp2p
    }

    it('hands the relay a list it can go by, and says what became of it', async () => {
        const [relayNode, app] = await Promise.all([node(), node()])
        const here = relayNode.peerId.toString()
        await app.dial(relayNode.getMultiaddrs()[0])
        const list = await signList(alice, { relay: here, contacts: [bob.did] })

        // a relay that keeps every book does not speak the protocol: nothing is written to it
        const before = await tellList(app, relayNode.peerId, list)
        expect(before.told).toBe(false)

        const taken = []
        const answers = ['kept', 'far', 'outside']
        const stop = await answerLists(relayNode, (list) => {
            taken.push(list)
            return answers[taken.length - 1]
        })
        expect(await tellList(app, relayNode.peerId, list)).toEqual({ told: true, list: 'kept' })
        expect(taken).toEqual([list])
        expect(await tellList(app, relayNode.peerId, list)).toEqual({ told: true, list: 'far' })
        expect(await tellList(app, relayNode.peerId, list)).toEqual({ told: true, list: 'outside' })

        // one made for another relay, or by somebody else, does not reach the circle
        expect(await tellList(app, relayNode.peerId, await signList(alice, { relay: other, contacts: [bob.did] }))).toEqual({ told: true, error: 'for another relay' })
        expect(await tellList(app, relayNode.peerId, { ...list, contacts: [carol.did] })).toEqual({ told: true, error: 'bad signature' })
        expect(await tellList(app, relayNode.peerId, 'no list')).toEqual({ told: true, error: 'unknown version' })
        expect(taken).toHaveLength(3)

        await stop()
        expect((await tellList(app, relayNode.peerId, list)).told).toBe(false)
    })
})
