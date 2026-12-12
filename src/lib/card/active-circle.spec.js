import { describe, expect, it } from 'vitest'
import { get } from 'svelte/store'
import {
    ACTIVE_CIRCLE_KEY,
    CARD_CIRCLES_KEY,
    activeCircleChanged,
    activeCircleOf,
    circleForCard,
    circleForCode,
    circleOfCard,
    keepActiveCircle,
    keepCircleOfCard
} from './active-circle.js'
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

describe('the circle of each business card', () => {
    const alice = 'did:key:alice'
    /** Business gives the card "work" to its members */
    const circles = {
        ...DEFAULT_CIRCLES,
        circles: DEFAULT_CIRCLES.circles.map((circle) => (circle.id === 'business' ? { ...circle, businessCard: 'work' } : circle))
    }

    it('is none until one is chosen while the card is shown', () => {
        expect(circleOfCard(memory(), alice, '')).toBeUndefined()
        expect(circleOfCard(memory(), alice, 'work')).toBeUndefined()
        expect(circleOfCard(memory(), undefined, '')).toBeUndefined()
    })

    it('is kept per card and per identity, the main card among them', () => {
        const storage = memory()
        keepCircleOfCard(storage, alice, '', 'family')
        keepCircleOfCard(storage, alice, 'work', 'business')
        keepCircleOfCard(storage, 'did:key:bob', '', 'friends')
        expect(circleOfCard(storage, alice, '')).toBe('family')
        expect(circleOfCard(storage, alice, 'work')).toBe('business')
        expect(circleOfCard(storage, alice, 'club')).toBeUndefined()
        expect(circleOfCard(storage, 'did:key:bob', '')).toBe('friends')
        expect(JSON.parse(storage.getItem(CARD_CIRCLES_KEY))).toEqual({
            [alice]: { '': 'family', work: 'business' },
            'did:key:bob': { '': 'friends' }
        })
        // the circle the codes are for is another record, and stays as it is
        expect(storage.getItem(ACTIVE_CIRCLE_KEY)).toBeNull()
    })

    it('a card shown comes with the circle chosen for it, the whole card too', () => {
        const storage = memory()
        keepCircleOfCard(storage, alice, 'work', '')
        keepCircleOfCard(storage, alice, '', 'family')
        expect(circleForCard(storage, alice, 'work', circles)).toBe('')
        expect(circleForCard(storage, alice, '', { ...circles, defaultCircle: 'friends' })).toBe('family')
    })

    it('a card without a choice comes with the circle that gives it, else with the default for a new code', () => {
        const storage = memory()
        expect(circleForCard(storage, alice, 'work', circles)).toBe('business')
        expect(circleForCard(storage, alice, 'work', { ...circles, defaultCircle: 'friends' })).toBe('business')
        expect(circleForCard(storage, alice, 'club', circles)).toBe('')
        expect(circleForCard(storage, alice, 'club', { ...circles, defaultCircle: 'friends' })).toBe('friends')
        // the main card is given by no circle: the default
        expect(circleForCard(storage, alice, '', { ...circles, defaultCircle: 'friends' })).toBe('friends')
        expect(circleForCard(storage, alice, '', undefined)).toBe('')
    })

    it('forgets a circle that is gone', () => {
        const storage = memory()
        keepCircleOfCard(storage, alice, 'work', 'circle-5')
        expect(circleOfCard(storage, alice, 'work', circles)).toBeUndefined()
        expect(circleForCard(storage, alice, 'work', circles)).toBe('business')
    })

    it('reads nothing from what is not its record, and writes over it', () => {
        expect(circleOfCard(memory({ [CARD_CIRCLES_KEY]: 'not json' }), alice, '')).toBeUndefined()
        expect(circleOfCard(memory({ [CARD_CIRCLES_KEY]: JSON.stringify({ [alice]: 'family' }) }), alice, '')).toBeUndefined()
        expect(circleOfCard(memory({ [CARD_CIRCLES_KEY]: JSON.stringify({ [alice]: { '': 7 } }) }), alice, '')).toBeUndefined()
        const storage = memory({ [CARD_CIRCLES_KEY]: JSON.stringify({ [alice]: 'family' }) })
        keepCircleOfCard(storage, alice, '', 'friends')
        expect(circleOfCard(storage, alice, '')).toBe('friends')
    })
})
