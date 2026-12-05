import { describe, expect, it } from 'vitest'
import { CARD_TIMES_KEY, createCardTimes } from './card-times.js'

const memory = () => {
    const map = new Map()
    return { getItem: (key) => map.get(key) ?? null, setItem: (key, value) => map.set(key, String(value)), map }
}
const me = 'did:me'
const mine = { owner: me, own: true, firstName: 'Me' }
const bob = { owner: 'did:bob', firstName: 'Bob', city: 'Musterstadt', devices: [{ peer: 'p1' }] }
const carol = { owner: 'did:carol', firstName: 'Carol' }

describe('when a contact\'s card arrived on this device', () => {
    it('is not known for the cards the first look finds', () => {
        const times = createCardTimes(memory())
        expect(times.look([mine, bob], { me, now: 100 })).toEqual(new Map())
        expect(times.look([mine, bob], { me, now: 200 })).toEqual(new Map())
    })

    it('is now for a card that is new after that, and for one that changed', () => {
        const times = createCardTimes(memory())
        times.look([mine, bob], { me, now: 100 })
        expect(times.look([mine, bob, carol], { me, now: 200 })).toEqual(new Map([['did:carol', 200]]))
        expect(times.look([mine, { ...bob, city: 'Neustadt' }, carol], { me, now: 300 })).toEqual(new Map([['did:carol', 200], ['did:bob', 300]]))
        // as it is: the times stay
        expect(times.look([mine, { ...bob, city: 'Neustadt' }, carol], { me, now: 400 })).toEqual(new Map([['did:carol', 200], ['did:bob', 300]]))
    })

    it('is not moved by a device their app adds to the card', () => {
        const times = createCardTimes(memory())
        times.look([bob], { me, now: 100 })
        expect(times.look([{ ...bob, devices: [{ peer: 'p1' }, { peer: 'p2' }] }], { me, now: 200 })).toEqual(new Map())
    })

    it('is not moved by a relay their app names on the card, or no longer names (card-relays.js)', () => {
        const times = createCardTimes(memory())
        times.look([bob], { me, now: 100 })
        const relays = [{ id: 'r1', addresses: ['/dns4/relay.example.org/tcp/443/tls/ws/p2p/r1'] }]
        expect(times.look([{ ...bob, relays }], { me, now: 200 })).toEqual(new Map())
        expect(times.look([{ ...bob, relays: [] }], { me, now: 300 })).toEqual(new Map())
    })

    it('is not moved by designs they offer us, or take back (card/design-offer.js)', () => {
        const times = createCardTimes(memory())
        times.look([bob], { me, now: 100 })
        const offering = { ...bob, designs: { k: 'k'.repeat(22), name: 'Harp cards', count: 1, at: 150 } }
        expect(times.look([offering], { me, now: 200 })).toEqual(new Map())
        expect(times.look([bob], { me, now: 300 })).toEqual(new Map())
    })

    it('outlives a reload, per identity', () => {
        const storage = memory()
        createCardTimes(storage).look([], { me, now: 100 })
        createCardTimes(storage).look([bob], { me, now: 200 })
        expect(createCardTimes(storage).look([bob], { me, now: 300 })).toEqual(new Map([['did:bob', 200]]))
        // another identity on this device starts with its own first look
        expect(createCardTimes(storage).look([bob], { me: 'did:other', now: 400 })).toEqual(new Map())
    })

    it('leaves out our own card, a contact by hand, a placeholder and a request canceled; reads anything broken as nothing', () => {
        const storage = memory()
        const times = createCardTimes(storage)
        times.look([], { me, now: 100 })
        const others = [
            mine,
            { owner: me, firstName: 'By hand' },
            { owner: 'did:dave', firstName: 'invited', lastName: 'did:dave' },
            { owner: 'did:erin', firstName: 'request canceled', lastName: 'did:erin' }
        ]
        expect(times.look(others, { me, now: 200 })).toEqual(new Map())
        storage.setItem(CARD_TIMES_KEY, 'not json')
        expect(createCardTimes(storage).look([bob], { me, now: 300 })).toEqual(new Map())
        expect(createCardTimes(storage).look([bob], {})).toEqual(new Map())
    })
})
