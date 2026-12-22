import { describe, expect, it } from 'vitest'
import { inSeason, offeredBuiltins, seasonOf } from './seasons.js'
import { BUILTIN_IDS } from './builtins.js'

const day = (text) => new Date(`${text}T12:00:00`)
const christmas = BUILTIN_IDS.filter((id) => id.startsWith('christmas-'))

describe('seasonal designs (#324 step 3)', () => {
    it('knows the season of a template, and none for one of all year', () => {
        expect(seasonOf('christmas-robin')).toBe('christmas')
        expect(seasonOf('classic')).toBeUndefined()
    })

    it('Christmas is from the 1st to the 26th of December, every year', () => {
        expect(inSeason('christmas', day('2026-11-30'))).toBe(false)
        expect(inSeason('christmas', day('2026-12-01'))).toBe(true)
        expect(inSeason('christmas', day('2026-12-26'))).toBe(true)
        expect(inSeason('christmas', day('2026-12-27'))).toBe(false)
        expect(inSeason('christmas', day('2027-07-01'))).toBe(false)
        expect(inSeason('christmas', day('2027-12-24'))).toBe(true)
    })

    it('offers the Christmas tiles in their season, else only the one the card has', () => {
        expect(offeredBuiltins([], day('2026-12-21'))).toEqual(BUILTIN_IDS)
        const after = offeredBuiltins(['classic'], day('2026-12-27'))
        expect(after).toEqual(['classic', 'bold', 'minimal'])
        expect(offeredBuiltins(['classic', 'christmas-kings'], day('2027-01-06'))).toEqual(['classic', 'bold', 'minimal', 'christmas-kings'])
        expect(christmas).toHaveLength(7)
    })
})
