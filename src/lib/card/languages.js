/**
 * A card in more than one language (docs/business-card-templates.md, decision 4): a
 * bilingual business card, Arabic and English, Chinese and English, Hebrew and English.
 *
 * - Every field has its default value, in the card's `lang` (optional: '' when the owner
 *   did not say). The default is what every app version shows, so a card always has one.
 * - `alt` holds the same fields in other languages, as vCard 4 does with ALTID and
 *   LANGUAGE: `{ ar: { firstName, lastName, organization, title } }` on the card or a
 *   profile, `{ ar: { street, postalCode, city, countryRegion } }` on an address. A field
 *   missing in a language falls back to the default.
 * - Languages are BCP 47 tags as people use them on cards (`ar`, `zh-hant`, `sr-latn`),
 *   at most MAX_LANGUAGES besides the default.
 *
 * A card comes from any app: what is read is checked (known tags, known fields, text cut to
 * its length, MAX_LANGUAGES). What is saved is cleaned, not cut: entries.js problemsOf says
 * what is over the limits.
 */
import { clean, cut } from './text.js'

/** the most languages a card holds besides its default */
export const MAX_LANGUAGES = 3

/** a language tag: a language of two or three letters, then up to three subtags (script, region, variant) */
const TAG = /^[a-z]{2,3}(?:-[a-z0-9]{2,8}){0,3}$/i

const isRecord = (value) => value !== null && typeof value === 'object' && !Array.isArray(value)

/** a language tag in lower case, or '' for anything else */
export function languageOf(value) {
    const tag = typeof value === 'string' ? value.trim() : ''
    return TAG.test(tag) ? tag.toLowerCase() : ''
}

/**
 * The other languages of a record, as read: known tags, the default's left out, only
 * `fields`, each text cut to `maxLength[field]`, a language without any value left out, at
 * most MAX_LANGUAGES. Never throws.
 *
 * @param {unknown} value the record's `alt`
 * @param {readonly string[]} fields
 * @param {Readonly<Record<string, number>>} maxLength
 * @param {string} [defaultLanguage] the card's `lang`
 * @returns {Record<string, Record<string, string>>}
 */
export function altOf(value, fields, maxLength, defaultLanguage = '') {
    const alt = {}
    if (!isRecord(value)) return alt
    for (const [tag, values] of Object.entries(value)) {
        if (Object.keys(alt).length === MAX_LANGUAGES) break
        const language = languageOf(tag)
        if (!language || language === defaultLanguage || Object.hasOwn(alt, language) || !isRecord(values)) continue
        const entry = {}
        for (const field of fields) {
            const text = cut(values[field], maxLength[field])
            if (text) entry[field] = text
        }
        if (Object.keys(entry).length > 0) alt[language] = entry
    }
    return alt
}

/**
 * The other languages of a record as they are saved: known tags, only `fields`, trimmed and
 * in NFC, empty values and languages left out. Nothing is cut and no language is dropped for
 * being one too many: problemsOf says so.
 *
 * @param {unknown} value
 * @param {readonly string[]} fields
 * @param {string} [defaultLanguage]
 * @returns {Record<string, Record<string, string>>}
 */
export function withAlt(value, fields, defaultLanguage = '') {
    const alt = {}
    if (!isRecord(value)) return alt
    for (const [tag, values] of Object.entries(value)) {
        const language = languageOf(tag)
        if (!language || language === defaultLanguage || Object.hasOwn(alt, language) || !isRecord(values)) continue
        const entry = {}
        for (const field of fields) {
            const text = clean(values[field])
            if (text) entry[field] = text
        }
        if (Object.keys(entry).length > 0) alt[language] = entry
    }
    return alt
}

/**
 * A record in `language`: its fields in that language where it has them, the default
 * elsewhere. `language` '' or the default: the record as it is.
 *
 * @template {{ alt?: Record<string, Record<string, string>> }} T
 * @param {T} record
 * @param {string} language
 * @returns {T}
 */
export function inLanguage(record, language) {
    const values = language && isRecord(record?.alt) && isRecord(record.alt[language]) ? record.alt[language] : undefined
    return values ? { ...record, ...values } : record
}

/** the languages a record's `alt` holds, in their order */
export const languagesIn = (alt) => (isRecord(alt) ? Object.keys(alt) : [])

/**
 * The languages the form offers for a card, by their tags: the most spoken ones and those of
 * the scripts business cards are printed in. A card may hold any other tag; it shows by its
 * name too.
 */
export const LANGUAGE_CHOICES = Object.freeze([
    'ar', 'bn', 'de', 'el', 'en', 'es', 'fa', 'fr', 'he', 'hi', 'hy', 'id', 'it', 'ja', 'ka', 'km', 'ko',
    'mr', 'ms', 'nl', 'pa', 'pl', 'pt', 'ru', 'sv', 'sw', 'ta', 'te', 'th', 'tr', 'uk', 'ur', 'vi', 'zh-hans', 'zh-hant'
])

/**
 * A language's name in `locale` (the language on screen): "Arabic", "Arabisch"; its tag
 * where the browser does not know it.
 *
 * @param {string} tag
 * @param {string} locale
 */
export function languageName(tag, locale) {
    try {
        return new Intl.DisplayNames([locale], { type: 'language' }).of(tag) || tag
    } catch {
        return tag
    }
}
