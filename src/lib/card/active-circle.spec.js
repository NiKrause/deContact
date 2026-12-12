import { describe, expect, it } from 'vitest'
import { get } from 'svelte/store'
import { ACTIVE_CIRCLE_KEY, activeCircleChanged, activeCircleOf, circleForCode, keepActiveCircle } from './active-circle.js'
import { DEFAULT_CIRCLES } from './circles.js'

function memory(initial = {}) {
    const map = new Map(Object.entries(initial))
    return {
        getItem: (key) => (map.has(key) ? map.get(key) : null),
        setItem: (key, value) => map.set(key, String(value)),
        map
    }
}

describe("the circle this device's codes are for", () => {
    it('is none until one is chosen: the default from Settings stands', () => {
        expect(activeCircleOf(memory(), 'did:key:alice')).toBeUndefined()
        expect(activeCircleOf(memory(), undefined)).toBeUndefined()
        expect(circleForCode(memory(), 'did:key:alice', DEFAULT_CIRCLES)).toBe('')
        expect(circleForCode(memory(), 'did:key:alice', { ...DEFAULT_CIRCLES, defaultCircle: 'business' })).toBe('business')
        expect(circleForCode(memory(), 'did:key:alice', undefined)).toBe('')
    })

    it('is the one chosen last, per identity, before the default from Settings', () => {
        const storage = memory()
        keepActiveCircle(storage, 'did:key:alice', 'friends')
        keepActiveCircle(storage, 'did:key:bob', 'family')
        expect(activeCircleOf(storage, 'did:key:alice')).toBe('friends')
        expect(activeCircleOf(storage, 'did:key:bob')).toBe('family')
        expect(circleForCode(storage, 'did:key:alice', { ...DEFAULT_CIRCLES, defaultCircle: 'business' })).toBe('friends')
        expect(JSON.parse(storage.getItem(ACTIVE_CIRCLE_KEY))).toEqual({ 'did:key:alice': 'friends', 'did:key:bob': 'family' })
    })

    it('keeps the whole card as a choice of its own', () => {
        const storage = memory()
        keepActiveCircle(storage, 'did:key:alice', '')
        expect(activeCircleOf(storage, 'did:key:alice')).toBe('')
        expect(circleForCode(storage, 'did:key:alice', { ...DEFAULT_CIRCLES, defaultCircle: 'business' })).toBe('')
    })

    it('forgets a circle that is gone', () => {
        const storage = memory()
        keepActiveCircle(storage, 'did:key:alice', 'circle-5')
        expect(activeCircleOf(storage, 'did:key:alice', DEFAULT_CIRCLES)).toBeUndefined()
        expect(circleForCode(storage, 'did:key:alice', { ...DEFAULT_CIRCLES, defaultCircle: 'business' })).toBe('business')
    })

    it('tells its readers of a change, and only of a change', () => {
        const storage = memory()
        const before = get(activeCircleChanged)
        keepActiveCircle(storage, 'did:key:alice', 'friends')
        expect(get(activeCircleChanged)).toBe(before + 1)
        keepActiveCircle(storage, 'did:key:alice', 'friends')
        keepActiveCircle(storage, undefined, 'family')
        expect(get(activeCircleChanged)).toBe(before + 1)
    })

    it('reads nothing from what is not its record', () => {
        expect(activeCircleOf(memory({ [ACTIVE_CIRCLE_KEY]: 'not json' }), 'did:key:alice')).toBeUndefined()
        expect(activeCircleOf(memory({ [ACTIVE_CIRCLE_KEY]: '[]' }), 'did:key:alice')).toBeUndefined()
        expect(activeCircleOf(memory({ [ACTIVE_CIRCLE_KEY]: '{"did:key:alice":7}' }), 'did:key:alice')).toBeUndefined()
    })
})
