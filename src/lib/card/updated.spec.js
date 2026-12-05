import { describe, expect, it } from 'vitest'
import { stamped, updatedAtOf } from './updated.js'

const NOW = Date.UTC(2026, 11, 2, 17, 42)
const card = { _id: 'abc', own: true, firstName: 'Alice', phones: [{ label: 'mobile', value: '+49 30 1' }], devices: [{ peer: 'p1' }] }

describe('when our card was changed', () => {
    it('is written as the card is saved with something changed, and as a new card is saved', () => {
        expect(stamped({ ...card, firstName: 'Alicia' }, { ...card, updatedAt: 5 }, NOW).updatedAt).toBe(NOW)
        expect(stamped(card, undefined, NOW).updatedAt).toBe(NOW)
    })

    it('stays as it was when the card is saved as it was, also in another order of its fields', () => {
        const before = { ...card, updatedAt: NOW - 1000 }
        expect(stamped({ phones: card.phones, firstName: 'Alice', own: true, _id: 'abc', devices: card.devices }, before, NOW).updatedAt).toBe(NOW - 1000)
        // a card from before this, saved as it was, gets none
        expect(stamped({ ...card }, card, NOW)).not.toHaveProperty('updatedAt')
    })

    it('is not moved by what the app keeps on the card by itself: our devices', () => {
        const before = { ...card, updatedAt: NOW - 1000 }
        expect(stamped({ ...card, devices: [{ peer: 'p1' }, { peer: 'p2' }] }, before, NOW).updatedAt).toBe(NOW - 1000)
    })

    it('is not moved by the relays the app names on the card', () => {
        const before = { ...card, updatedAt: NOW - 1000 }
        const relays = [{ id: 'r1', addresses: ['/dns4/relay.example.org/tcp/443/tls/ws/p2p/r1'] }]
        expect(stamped({ ...card, relays }, before, NOW).updatedAt).toBe(NOW - 1000)
        expect(stamped({ ...card }, { ...before, relays }, NOW).updatedAt).toBe(NOW - 1000)
    })

    it('takes no time typed into the card', () => {
        expect(stamped({ ...card, updatedAt: 1 }, { ...card, updatedAt: NOW - 1000 }, NOW).updatedAt).toBe(NOW - 1000)
    })
})

describe('when a card says it was changed', () => {
    it('is believed in a plausible range only', () => {
        expect(updatedAtOf({ updatedAt: NOW - 5000 }, NOW)).toBe(NOW - 5000)
        // an owner's clock a few hours ahead
        expect(updatedAtOf({ updatedAt: NOW + 3 * 3600_000 }, NOW)).toBe(NOW + 3 * 3600_000)
        for (const updatedAt of [NOW + 3 * 24 * 3600_000, 0, -1, 1.5e9, 'yesterday', null, undefined, NaN, Infinity]) {
            expect(updatedAtOf({ updatedAt }, NOW), String(updatedAt)).toBeUndefined()
        }
        expect(updatedAtOf(undefined, NOW)).toBeUndefined()
    })
})
