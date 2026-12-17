/**
 * A card in more than one language (docs/business-card-templates.md, decision 4): a
 * bilingual business card, Arabic and English, Chinese and English, Hebrew and English.
 *
 * - Every field has its default value, in the card's `lang` (optional: '' when the owner
 *   did not say). The default is what every app version shows, so a card always has one.
 * - `alt` holds the same fields in other languages, as vCard 4 does with ALTID and
 *   LANGUAGE: `{ ar: { firstName, lastName, organization, title } }` on the card or a
 *   profile, `{ ar: { street, postalCode, city } }` on an address. A field missing in a
 *   language falls back to the default. The country is a code (countries.js), which names
 *   it in every language; only a country kept as text, from before, may have its
 *   `countryRegion` in another language too.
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

/** a tag's language without script and region: 'zh' of 'zh-hant' */
const primaryOf = (tag) => tag.split('-')[0]

/**
 * How a tag is written, where a language has two ways: its script subtag (`sr-latn`), and
 * for Chinese without one the region's (`zh-tw` is written as `zh-hant`).
 */
function scriptOf(tag) {
    const [language, ...rest] = tag.split('-')
    const script = rest.find((part) => /^[a-z]{4}$/.test(part))
    if (script) return script
    if (language !== 'zh') return ''
    return rest.some((part) => ['tw', 'hk', 'mo'].includes(part)) ? 'hant' : 'hans'
}

/** the one of `tags` a reader of `wanted` reads: the same tag, else the same language, in their script where two are */
function matchOf(wanted, tags) {
    if (tags.includes(wanted)) return wanted
    const same = tags.filter((tag) => primaryOf(tag) === primaryOf(wanted))
    return same.find((tag) => scriptOf(tag) === scriptOf(wanted)) ?? same[0]
}

/**
 * The language a reader gets a card in first: '' its default, or one of its other languages.
 * The reader's languages are walked in their order (i18n readerLanguages: the app's, the
 * browser's); the first the card has decides. Nothing of theirs on the card: its default.
 *
 * A card whose owner did not say which language the default is in: any of the reader's
 * languages may be that one, so only their first language chooses another.
 *
 * @param {{ lang?: string, alt?: Record<string, Record<string, string>> }} card
 * @param {readonly string[]} readers BCP 47 tags, the dearest first (`de-AT`, `en`)
 * @returns {string}
 */
export function languageFor(card, readers) {
    const others = languagesIn(card?.alt).map(languageOf).filter(Boolean)
    if (others.length === 0) return ''
    const own = languageOf(card?.lang)
    const wanted = (Array.isArray(readers) ? readers : []).map(languageOf).filter(Boolean)
    for (const tag of own ? wanted : wanted.slice(0, 1)) {
        const found = matchOf(tag, own ? [own, ...others] : others)
        if (found !== undefined) return found === own ? '' : found
    }
    return ''
}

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
