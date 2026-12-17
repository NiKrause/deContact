/**
 * What a template's placeholders show (docs/business-card-templates.md, Template format):
 * an element's id names a field of the card, `dc-fn`, `dc-tel-work`, `dc-adr-work-city`, and
 * the field's value in one of the card's languages with `@ar` (or `_ar`, as design tools
 * write a space in a layer's name).
 *
 * | Id | Value |
 * |---|---|
 * | `dc-fn` | the full name, in the order of its language |
 * | `dc-n-given`, `dc-n-family` | first name, last name |
 * | `dc-org`, `dc-title` | organisation, job title |
 * | `dc-tel`, `dc-tel-<label>`, `dc-tel-<n>` | the first phone, the first with that label, the nth |
 * | `dc-email…` | the same for emails |
 * | `dc-adr…`, `dc-adr…-<part>` | an address in one line, or one part of it |
 * | `dc-social-<network>` | the profile of that network; a website without its https:// |
 * | `dc-photo` | the photo (fill.js); `dc-if-photo` a group shown only with one |
 *
 * Values come from the card as its reader's book holds it: what the owner's circle for them
 * shows, nothing else.
 */
import { ADDRESS_FIELDS, ADDRESS_LABELS, EMAIL_LABELS, NETWORKS, PHONE_LABELS, addressLines, entriesOf } from '../card/entries.js'
import { inLanguage, languageOf } from '../card/languages.js'
import { countryText } from '../card/countries.js'
import { isPhoto } from '../photo/photo.js'

/** a placeholder id: `dc-` and the field, then optionally `@` or `_` and a language */
const PLACEHOLDER = /^dc-([a-z0-9-]+?)(?:[@_]([a-z]{2,3}(?:-[a-z0-9]{2,8}){0,3}))?$/i

/**
 * The field and the language an id names, or undefined for an id that is no placeholder.
 *
 * @param {string | undefined} id
 * @returns {{ field: string, language: string } | undefined}
 */
export function placeholderOf(id) {
    const match = typeof id === 'string' ? PLACEHOLDER.exec(id) : null
    if (!match) return undefined
    return { field: match[1].toLowerCase(), language: languageOf(match[2] ?? '') }
}

/** scripts written family name first, without a space between the names */
const FAMILY_FIRST_SCRIPTS = /^[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\s]+$/u
/** languages written family name first */
const FAMILY_FIRST_LANGUAGES = ['zh', 'ja', 'ko', 'hu', 'vi']

/**
 * A full name in the order of its language: first name and last name; the family name first
 * in Chinese, Japanese, Korean, Hungarian and Vietnamese, and without a space between names
 * in Chinese, Japanese and Korean script.
 *
 * @param {{ firstName: string, lastName: string }} name
 * @param {string} [language] the language of the values, '' when unknown
 */
export function fullNameOf({ firstName, lastName }, language = '') {
    const names = [firstName, lastName].filter(Boolean)
    if (names.length < 2) return names.join('')
    const cjk = FAMILY_FIRST_SCRIPTS.test(`${firstName}${lastName}`)
    const familyFirst = cjk || FAMILY_FIRST_LANGUAGES.includes(language.split('-')[0])
    const ordered = familyFirst ? [lastName, firstName] : [firstName, lastName]
    return ordered.join(cjk ? '' : ' ')
}

/** an entry by `dc-tel`, `dc-tel-work`, `dc-tel-2` */
function entryBy(entries, labels, which) {
    if (!which) return entries[0]
    if (/^[1-9]$/.test(which)) return entries[Number(which) - 1]
    return labels.includes(which) ? entries.find((entry) => entry.label === which) : undefined
}

/** an address in one line, in the order addressLines writes it; the country by its name in `locale` */
export const addressLine = (address, locale = 'en') => addressLines(address, locale).join(', ')

/** a profile as a card shows it: a website without its scheme and its last slash */
function profileText({ network, handle }) {
    if (network !== 'website') return handle
    return handle.replace(/^https?:\/\//i, '').replace(/\/$/, '')
}

/**
 * The text a placeholder shows, or '' when the card has nothing for it.
 *
 * A country shows by its name (card/countries.js) in the language of the values: `language`,
 * else the card's, else `locale`, the language on screen.
 *
 * @param {string} field e.g. `fn`, `tel-work`, `adr-home-city`, `social-github`
 * @param {any} card the card as its reader has it
 * @param {string} [language] '' for the card's default values
 * @param {string} [locale] the language on screen
 * @returns {string}
 */
export function valueOf(field, card, language = '', locale = 'en') {
    const read = entriesOf(card)
    const entries = inLanguage(read, language)
    const valuesLanguage = language || read.lang
    switch (field) {
        case 'fn': return fullNameOf(entries, valuesLanguage)
        case 'n-given': return entries.firstName
        case 'n-family': return entries.lastName
        case 'org': return entries.organization
        case 'title': return entries.title
        // for dc-if-photo: a ring around the photo goes with it
        case 'photo': return isPhoto(card?.photo) ? 'photo' : ''
    }
    const [kind, ...rest] = field.split('-')
    if (kind === 'tel') return rest.length <= 1 ? entryBy(read.phones, PHONE_LABELS, rest[0])?.value ?? '' : ''
    if (kind === 'email') return rest.length <= 1 ? entryBy(read.emails, EMAIL_LABELS, rest[0])?.value ?? '' : ''
    if (kind === 'social') return rest.length === 1 && NETWORKS.includes(rest[0]) ? profileText(read.social.find((it) => it.network === rest[0]) ?? { network: '', handle: '' }) : ''
    if (kind === 'adr') {
        // dc-adr, dc-adr-work, dc-adr-city, dc-adr-work-city, dc-adr-2-city
        const which = rest[0] && (ADDRESS_LABELS.includes(rest[0]) || /^[1-9]$/.test(rest[0])) ? rest.shift() : undefined
        const part = rest.length === 1 ? PARTS[rest[0]] : undefined
        if (rest.length > 1 || (rest.length === 1 && !part)) return ''
        const address = entryBy(read.addresses, ADDRESS_LABELS, which)
        if (!address) return ''
        const shown = inLanguage(address, language)
        const names = valuesLanguage || locale
        if (part === 'countryRegion') return countryText(shown.countryRegion, names)
        return part ? shown[part] ?? '' : addressLine(shown, names)
    }
    return ''
}

/** the parts of an address by their names in a placeholder */
const PARTS = Object.freeze({
    street: 'street',
    postalcode: 'postalCode',
    zip: 'postalCode',
    city: 'city',
    country: 'countryRegion',
    countryregion: 'countryRegion'
})

// every field of an address has a part name
for (const field of ADDRESS_FIELDS) if (!Object.values(PARTS).includes(field)) throw new Error(`no part name for ${field}`)
