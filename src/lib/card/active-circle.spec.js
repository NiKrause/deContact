import { describe, expect, it } from 'vitest'
import { get } from 'svelte/store'
import {
    ACTIVE_CIRCLE_KEY,
    CARD_CIRCLES_KEY,
    activeCircleChanged,
    activeCircleOf,
    adoptActiveCircle,
    cardBecameMain,
    choseHere,
    circleForCode,
    circleGiving,
    circleOfCard,
    followCard,
    forgetCirclesOfCardsGone,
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
    const kept = (storage) => JSON.parse(storage.getItem(CARD_CIRCLES_KEY) ?? '{}')

    it('is none until one is chosen while the card is shown', () => {
        expect(circleOfCard(memory(), alice, '')).toBeUndefined()
        expect(circleOfCard(memory(), alice, 'work')).toBeUndefined()
        expect(circleOfCard(memory(), undefined, '')).toBeUndefined()
        expect(choseHere(memory(), alice)).toBe(false)
    })

    it('is kept per card and per identity, the main card among them, and is the circle chosen last', () => {
        const storage = memory()
        keepCircleOfCard(storage, alice, '', 'family')
        keepCircleOfCard(storage, alice, 'work', 'business')
        keepCircleOfCard(storage, 'did:key:bob', '', 'friends')
        expect(circleOfCard(storage, alice, '')).toBe('family')
        expect(circleOfCard(storage, alice, 'work')).toBe('business')
        expect(circleOfCard(storage, alice, 'club')).toBeUndefined()
        expect(circleOfCard(storage, 'did:key:bob', '')).toBe('friends')
        expect(kept(storage)).toEqual({ [alice]: { '': 'family', work: 'business' }, 'did:key:bob': { '': 'friends' } })
        expect(activeCircleOf(storage, alice)).toBe('business')
        expect(choseHere(storage, alice)).toBe(true)
    })

    it('a code is for the circle chosen for the card shown, the whole card too', () => {
        const storage = memory()
        keepCircleOfCard(storage, alice, 'work', '')
        keepCircleOfCard(storage, alice, '', 'family')
        expect(circleForCode(storage, alice, circles, 'work')).toBe('')
        expect(circleForCode(storage, alice, { ...circles, defaultCircle: 'friends' }, '')).toBe('family')
        expect(circleForCode(storage, alice, { ...circles, defaultCircle: 'friends' })).toBe('family')
    })

    it('a card without a choice comes with the circle that gives it, else with the default for a new code', () => {
        const storage = memory()
        keepCircleOfCard(storage, alice, '', 'family')
        expect(circleForCode(storage, alice, circles, 'work')).toBe('business')
        expect(circleForCode(storage, alice, { ...circles, defaultCircle: 'friends' }, 'work')).toBe('business')
        expect(circleForCode(storage, alice, circles, 'club')).toBe('')
        expect(circleForCode(storage, alice, { ...circles, defaultCircle: 'friends' }, 'club')).toBe('friends')
        expect(circleForCode(storage, alice, undefined, 'club')).toBe('')
    })

    it('of the circles that give a card, the default for a new code comes first', () => {
        const both = { ...circles, circles: circles.circles.map((circle) => (circle.id === 'friends' ? { ...circle, businessCard: 'work' } : circle)) }
        const first = both.circles.find((circle) => circle.businessCard === 'work').id
        expect(circleGiving('work', both)).toBe(first)
        expect(circleGiving('work', { ...both, defaultCircle: 'business' })).toBe('business')
        expect(circleGiving('work', { ...both, defaultCircle: 'friends' })).toBe('friends')
        expect(circleGiving('work', { ...both, defaultCircle: 'family' })).toBe(first)
        // the main card is given by no circle
        expect(circleGiving('', both)).toBeUndefined()
        expect(circleGiving('club', both)).toBeUndefined()
        expect(circleGiving('work', undefined)).toBeUndefined()
    })

    it('forgets a circle that is gone, and keeps it for when the circles can be read again', () => {
        const storage = memory()
        keepCircleOfCard(storage, alice, 'work', 'circle-5')
        expect(circleOfCard(storage, alice, 'work', circles)).toBeUndefined()
        expect(circleForCode(storage, alice, circles, 'work')).toBe('business')
        const withIt = { ...circles, circles: [...circles.circles, { id: 'circle-5', fields: [] }] }
        expect(circleForCode(storage, alice, withIt, 'work')).toBe('circle-5')
    })

    it('a circle kept before each card had its own is the one of the card shown', () => {
        const storage = memory()
        keepActiveCircle(storage, alice, 'family')
        // read: it counts for the card shown, whichever that is
        expect(circleForCode(storage, alice, circles, '')).toBe('family')
        expect(choseHere(storage, alice)).toBe(true)
        // another card is about to be shown: it becomes the circle of the one shown till now
        adoptActiveCircle(storage, alice, '')
        expect(kept(storage)).toEqual({ [alice]: { '': 'family' } })
        expect(circleForCode(storage, alice, circles, '')).toBe('family')
        expect(circleForCode(storage, alice, circles, 'work')).toBe('business')
        // once, and not again
        keepActiveCircle(storage, alice, 'friends')
        adoptActiveCircle(storage, alice, 'work')
        expect(kept(storage)).toEqual({ [alice]: { '': 'family' } })
    })

    it('a device that kept no circle keeps an empty record from the first card shown', () => {
        const storage = memory()
        adoptActiveCircle(storage, alice, '')
        expect(kept(storage)).toEqual({ [alice]: {} })
        expect(choseHere(storage, alice)).toBe(true)
        expect(circleForCode(storage, alice, { ...circles, defaultCircle: 'friends' }, '')).toBe('friends')
    })

    it('the circle chosen last follows the card shown: its own, or none', () => {
        const storage = memory()
        keepCircleOfCard(storage, alice, '', 'family')
        keepCircleOfCard(storage, alice, 'work', 'friends')
        followCard(storage, alice, '')
        expect(activeCircleOf(storage, alice)).toBe('family')
        followCard(storage, alice, 'club')
        expect(activeCircleOf(storage, alice)).toBeUndefined()
        expect(JSON.parse(storage.getItem(ACTIVE_CIRCLE_KEY))).toEqual({})
        // looking at a card chooses nothing: the default for a new code still stands for it
        expect(circleForCode(storage, alice, { ...circles, defaultCircle: 'friends' }, 'club')).toBe('friends')
        expect(circleForCode(storage, alice, { ...circles, defaultCircle: 'business' }, 'club')).toBe('business')
    })

    it('a card made the main one takes its circle along, and so does the former main card', () => {
        const storage = memory()
        keepCircleOfCard(storage, alice, '', 'family')
        keepCircleOfCard(storage, alice, 'work', '')
        keepCircleOfCard(storage, alice, 'club', 'friends')
        cardBecameMain(storage, alice, 'work', 'private')
        expect(kept(storage)).toEqual({ [alice]: { '': '', private: 'family', club: 'friends' } })
        // a card without a choice leaves the main card without one
        cardBecameMain(storage, alice, 'band', 'work-2')
        expect(kept(storage)).toEqual({ [alice]: { 'work-2': '', private: 'family', club: 'friends' } })
        expect(circleOfCard(storage, alice, '')).toBeUndefined()
    })

    it('a card that is gone takes its circle with it', () => {
        const storage = memory()
        keepCircleOfCard(storage, alice, '', 'family')
        keepCircleOfCard(storage, alice, 'work', 'business')
        keepCircleOfCard(storage, alice, 'club', 'friends')
        const before = get(activeCircleChanged)
        forgetCirclesOfCardsGone(storage, alice, [{ id: 'work' }, { id: 'club' }])
        expect(get(activeCircleChanged)).toBe(before)
        forgetCirclesOfCardsGone(storage, alice, [{ id: 'club' }])
        expect(kept(storage)).toEqual({ [alice]: { '': 'family', club: 'friends' } })
        // a card made later under the same name starts without one
        expect(circleForCode(storage, alice, circles, 'work')).toBe('business')
        forgetCirclesOfCardsGone(memory(), alice, [])
    })

    it('tells its readers of a change', () => {
        const storage = memory()
        const before = get(activeCircleChanged)
        keepCircleOfCard(storage, alice, 'work', 'friends')
        expect(get(activeCircleChanged)).toBeGreaterThan(before)
        const after = get(activeCircleChanged)
        keepCircleOfCard(storage, alice, 'work', 'friends')
        expect(get(activeCircleChanged)).toBe(after)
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
