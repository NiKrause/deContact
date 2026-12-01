import { describe, expect, it } from 'vitest'
import { neighbourOf, swipeOf } from './browse.js'

describe('a swipe on a contact', () => {
    it('to the left is the next contact, to the right the one before', () => {
        expect(swipeOf({ dx: -120, dy: 10, ms: 200 })).toBe(1)
        expect(swipeOf({ dx: 120, dy: -10, ms: 200 })).toBe(-1)
    })

    it('is not a short move, a scroll, or a slow drag', () => {
        expect(swipeOf({ dx: -40, dy: 0, ms: 100 })).toBe(0)
        expect(swipeOf({ dx: -100, dy: 90, ms: 200 })).toBe(0)
        expect(swipeOf({ dx: -200, dy: 0, ms: 2000 })).toBe(0)
        expect(swipeOf({ dx: NaN, dy: 0, ms: 100 })).toBe(0)
    })
})

describe('the contact next to one', () => {
    const order = ['anna', 'bob', 'carol']

    it('is the one beside it in the order the list shows', () => {
        expect(neighbourOf(order, 'bob', 1)).toBe('carol')
        expect(neighbourOf(order, 'bob', -1)).toBe('anna')
    })

    it('is none past either end, or for one not on the list', () => {
        expect(neighbourOf(order, 'carol', 1)).toBeUndefined()
        expect(neighbourOf(order, 'anna', -1)).toBeUndefined()
        expect(neighbourOf(order, 'dave', 1)).toBeUndefined()
        expect(neighbourOf(order, undefined, 1)).toBeUndefined()
    })
})
