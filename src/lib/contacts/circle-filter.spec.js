import { describe, expect, it } from 'vitest'
import { ALL, NONE, chosenChip, circleChips, circleOfRow, rowsInCircle } from './circle-filter.js'

const circles = { circles: [{ id: 'family' }, { id: 'friends' }, { id: 'business', name: 'Work' }] }
const abouts = new Map([
    ['did:bob', { circle: 'business' }],
    ['did:carol', { circle: 'family' }],
    ['did:dave', { circle: 'gone' }]
])
const rows = [
    { id: 'bob', owner: 'did:bob' },
    { id: 'carol', owner: 'did:carol' },
    { id: 'dave', owner: 'did:dave' },
    { id: 'erin', owner: 'did:erin' },
    { id: 'by-hand', owner: 'did:me' }
]

describe('the circles above the contact list', () => {
    it('know the circle of each row; none for one by hand or in a circle that is gone', () => {
        expect(circleOfRow(rows[0], abouts, circles)).toBe('business')
        expect(circleOfRow(rows[2], abouts, circles)).toBe(NONE)
        expect(circleOfRow(rows[3], abouts, circles)).toBe(NONE)
        expect(circleOfRow({}, abouts, circles)).toBe(NONE)
    })

    it('show All, the circles with contacts in their order, and No circle, with counts', () => {
        expect(circleChips(rows, abouts, circles).map(({ id, count }) => [id, count])).toEqual([
            [ALL, 5],
            ['family', 1],
            ['business', 1],
            [NONE, 3]
        ])
    })

    it('show nothing when no contact is in a circle', () => {
        expect(circleChips(rows, new Map(), circles)).toEqual([])
        expect(circleChips([], abouts, circles)).toEqual([])
    })

    it('leave No circle out when every contact is in one', () => {
        expect(circleChips(rows.slice(0, 2), abouts, circles).map((chip) => chip.id)).toEqual([ALL, 'family', 'business'])
    })

    it('show the contacts of the circle chosen', () => {
        expect(rowsInCircle(rows, 'business', abouts, circles).map((row) => row.id)).toEqual(['bob'])
        expect(rowsInCircle(rows, NONE, abouts, circles).map((row) => row.id)).toEqual(['dave', 'erin', 'by-hand'])
        expect(rowsInCircle(rows, ALL, abouts, circles)).toEqual(rows)
    })

    it('show all again when the circle chosen is no chip any more', () => {
        expect(rowsInCircle(rows, 'friends', abouts, circles)).toEqual(rows)
        expect(chosenChip(circleChips(rows, abouts, circles), 'friends')).toBe(ALL)
        expect(chosenChip(circleChips(rows, abouts, circles), 'family')).toBe('family')
    })
})
