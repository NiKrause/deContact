import { describe, expect, it } from 'vitest'
import { MAX_UNITS_PER_CHARACTER, clean, cut, graphemesOf, lengthOf } from './text.js'

describe('text in any script', () => {
    it('counts what a reader sees as one character', () => {
        expect(lengthOf('Müller')).toBe(6)
        // a decomposed ü (u + combining diaeresis) is one character too
        expect(lengthOf('Müller')).toBe(6)
        // a Devanagari conjunct with its vowel sign
        expect(lengthOf('क्षि')).toBe(1)
        // a CJK character outside the BMP: two UTF-16 units, one character
        expect('𠮷'.length).toBe(2)
        expect(lengthOf('𠮷野家')).toBe(3)
        expect(lengthOf('👨‍👩‍👧')).toBe(1)
        expect(lengthOf('🇩🇪')).toBe(1)
        expect(lengthOf(undefined)).toBe(0)
    })

    it('normalises to NFC and trims', () => {
        expect(clean('  Müller ')).toBe('Müller')
        expect(clean('Müller')).toBe(clean('Müller'))
        expect(clean(42)).toBe('')
    })

    it('cuts at a character boundary, never inside one', () => {
        expect(cut('𠮷野家', 1)).toBe('𠮷')
        expect(cut('क्षत्रिय', 1)).toBe('क्ष')
        expect(cut('👨‍👩‍👧👨‍👩‍👧', 1)).toBe('👨‍👩‍👧')
        expect(cut('Müller', 3)).toBe('Mül')
        // short text stays as it is
        expect(cut(' Anna ', 100)).toBe('Anna')
    })

    it('trims what the cut leaves at the end', () => {
        expect(cut('Anna Maria', 5)).toBe('Anna')
    })

    it('bounds the units of a character with endless combining marks', () => {
        const zalgo = 'a' + '́'.repeat(1000)
        expect(lengthOf(zalgo)).toBe(1)
        expect(cut(zalgo, 1)).toBe('')
        expect(cut(`b${zalgo}`, 2)).toBe('b')
        const fair = 'क्षि'.repeat(10)
        expect(cut(fair, 10)).toBe(fair)
        expect(cut(fair, 10).length).toBeLessThanOrEqual(10 * MAX_UNITS_PER_CHARACTER)
    })

    it('cuts to a number of units when asked, for limits other apps check in units', () => {
        const text = '𠮷'.repeat(10)
        expect(cut(text, 10, { units: 5 })).toBe('𠮷𠮷')
    })

    it('finds the clusters without Intl.Segmenter as well', () => {
        const without = (value) => graphemesOf(value, { by: null })
        expect(without('ab')).toEqual(['a', 'b'])
        expect(without('Mu\u0308ller')).toHaveLength(6)
        expect(without('สุขุมวิท')).toEqual(['สุ', 'ขุ', 'ม', 'วิ', 'ท'])
        expect(without('\u0301a')).toEqual(['\u0301', 'a'])
    })
})
