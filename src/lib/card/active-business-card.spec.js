import { describe, expect, it } from 'vitest'
import { get } from 'svelte/store'
import { ACTIVE_BUSINESS_CARD_KEY, activeBusinessCardChanged, activeBusinessCardOf, keepActiveBusinessCard } from './active-business-card.js'

function memory(initial = {}) {
    const map = new Map(Object.entries(initial))
    return {
        getItem: (key) => (map.has(key) ? map.get(key) : null),
        setItem: (key, value) => map.set(key, String(value)),
        map
    }
}

describe('the business card this device shows', () => {
    it('is the default card until one is chosen', () => {
        expect(activeBusinessCardOf(memory(), 'did:key:alice')).toBe('')
        expect(activeBusinessCardOf(memory(), undefined)).toBe('')
    })

    it('is kept per identity', () => {
        const storage = memory()
        keepActiveBusinessCard(storage, 'did:key:alice', 'le-space')
        keepActiveBusinessCard(storage, 'did:key:bob', 'shop')
        expect(activeBusinessCardOf(storage, 'did:key:alice')).toBe('le-space')
        expect(activeBusinessCardOf(storage, 'did:key:bob')).toBe('shop')
        keepActiveBusinessCard(storage, 'did:key:alice', '')
        expect(activeBusinessCardOf(storage, 'did:key:alice')).toBe('')
        expect(JSON.parse(storage.getItem(ACTIVE_BUSINESS_CARD_KEY))).toEqual({ 'did:key:bob': 'shop' })
    })

    it('is the default again when that business card is gone', () => {
        const storage = memory()
        keepActiveBusinessCard(storage, 'did:key:alice', 'le-space')
        expect(activeBusinessCardOf(storage, 'did:key:alice', [{ id: 'le-space' }])).toBe('le-space')
        expect(activeBusinessCardOf(storage, 'did:key:alice', [{ id: 'other' }])).toBe('')
    })

    it('reads anything broken as nothing chosen', () => {
        for (const stored of ['not json', '[]', 'null', '{"did:key:alice": 5}']) {
            expect(activeBusinessCardOf(memory({ [ACTIVE_BUSINESS_CARD_KEY]: stored }), 'did:key:alice')).toBe('')
        }
    })

    it('tells the views of a change, and only of a change', () => {
        const storage = memory()
        const before = get(activeBusinessCardChanged)
        keepActiveBusinessCard(storage, 'did:key:alice', 'le-space')
        keepActiveBusinessCard(storage, 'did:key:alice', 'le-space')
        expect(get(activeBusinessCardChanged)).toBe(before + 1)
    })
})
