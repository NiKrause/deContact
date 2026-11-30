/**
 * Text people type, in any script (docs/business-card-templates.md, phase 0).
 *
 * A limit "in characters" means what a reader sees as one character: a grapheme cluster.
 * JavaScript's `length` and `slice` count UTF-16 units instead, so cutting there can split
 * a character that takes two units (many CJK characters, emoji) or a cluster of several
 * code points (a Devanagari conjunct such as क्षि, a letter with its accents, a flag), and
 * leave half a character at the end of a name.
 *
 * - Text is normalised to NFC: the same name typed on two devices is the same string.
 * - It is counted and cut in grapheme clusters, never inside one.
 * - One grapheme cluster may hold any number of combining marks, so a limit in clusters
 *   bounds nothing in bytes. Text is also cut to `max * MAX_UNITS_PER_CHARACTER` UTF-16
 *   units, at a cluster boundary: far above any script's real clusters, far below abuse.
 */

/** the most UTF-16 units one character may take on average before text is cut anyway */
export const MAX_UNITS_PER_CHARACTER = 8

const segmenter = typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function'
    ? new Intl.Segmenter(undefined, { granularity: 'grapheme' })
    : undefined

/**
 * The grapheme clusters of `value`. Without Intl.Segmenter (Firefox before 125), a code
 * point and the combining marks after it, which keeps accents, Devanagari and Thai marks
 * with their letter.
 *
 * @param {string} value
 * @param {{ by?: Intl.Segmenter | null }} [options] by: the segmenter, null for none (tests)
 * @returns {string[]}
 */
export function graphemesOf(value, { by = segmenter } = {}) {
    if (by) return Array.from(by.segment(value), (it) => it.segment)
    return value.match(/\P{M}\p{M}*|\p{M}+/gu) ?? []
}

/** `value` trimmed and in NFC; anything but a string is '' */
export const clean = (value) => (typeof value === 'string' ? value.normalize('NFC').trim() : '')

/** how many characters `value` has, as a reader counts them */
export const lengthOf = (value) => graphemesOf(clean(value)).length

/**
 * `value` cleaned and cut to at most `max` characters and `units` UTF-16 units, at a
 * character boundary.
 *
 * @param {unknown} value
 * @param {number} max
 * @param {{ units?: number }} [options] units: defaults to max * MAX_UNITS_PER_CHARACTER
 */
export function cut(value, max, { units = max * MAX_UNITS_PER_CHARACTER } = {}) {
    const text = clean(value)
    if (text.length <= max) return text
    let result = ''
    let count = 0
    for (const grapheme of graphemesOf(text)) {
        if (count === max || result.length + grapheme.length > units) break
        result += grapheme
        count++
    }
    return result.trim()
}
