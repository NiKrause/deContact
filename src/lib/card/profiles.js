/**
 * Profiles (docs/business-card-templates.md, decisions 2 and 3): one person, several working
 * lives. Alice works for Le Space and for a second company; each is a profile with its own
 * organisation, title, photo, work entries and, later, its own business card design.
 *
 * - The card as Alice saves it is her default business card, as before: her name, photo,
 *   organisation, title and entries. `profiles` holds the others:
 *   `[{ id, name, organization, title, photo?, template?, phones, emails, addresses, social, alt? }]`.
 *   `name` ("Le Space") is for Alice only, to choose a profile.
 * - A contact never sees `profiles`. The copy written into their book (cardForContact) is a
 *   plain card: the default one, or the one a profile makes of it (cardWithProfile). So a
 *   contact's app, of any version, reads it as it reads every card.
 * - A profile replaces the organisation, the title (and their other languages), the photo if
 *   it has one, and the work entries: the phones, emails and addresses labelled Work, and
 *   the social profiles of the networks it names. The personal entries stay, for the circle
 *   to choose from.
 * - Circles (circles.js) apply after the profile: which of what is left a contact sees.
 *
 * A card comes from any app: profilesOf checks what it reads. What is saved is cleaned, not
 * cut: problemsOfCard says what is over the limits.
 */
import { CARD_ALT_FIELDS, MAX_ENTRIES, MAX_LENGTH, editable, entriesOf, problemsOf, withEntries } from './entries.js'
import { altOf, withAlt } from './languages.js'
import { clean, cut, lengthOf } from './text.js'
import { cardForCircle } from './circles.js'
import { isPhoto } from '../photo/photo.js'
import { templateOf, withTemplate } from './template.js'

/** the most profiles a card holds besides the default one */
export const MAX_PROFILES = 5
/** the longest a profile's name may be, in characters */
export const MAX_PROFILE_NAME = 40
/** the fields of a profile that may be kept in other languages */
export const PROFILE_ALT_FIELDS = Object.freeze(['organization', 'title'])

const ID = /^[a-z0-9-]{1,40}$/
const isRecord = (value) => value !== null && typeof value === 'object' && !Array.isArray(value)
const records = (value) => (Array.isArray(value) ? value.filter(isRecord) : [])
const withSome = (key, value) => (Object.keys(value).length > 0 ? { [key]: value } : {})

/**
 * The profiles of a card, as read: an id of its form, each id once, at most MAX_PROFILES;
 * text cut to its length, entries as entriesOf reads them, a photo only if it may be shown.
 * Never throws.
 *
 * @param {any} card
 * @returns {{ id: string, name: string, organization: string, title: string, photo?: string,
 *   phones: object[], emails: object[], addresses: object[], social: object[],
 *   alt?: Record<string, Record<string, string>> }[]}
 */
export function profilesOf(card) {
    const lang = entriesOf(card).lang
    const profiles = []
    for (const profile of records(isRecord(card) ? card.profiles : undefined)) {
        if (profiles.length === MAX_PROFILES) break
        if (typeof profile.id !== 'string' || !ID.test(profile.id) || profiles.some((it) => it.id === profile.id)) continue
        const { organization, title, phones, emails, addresses, social } = entriesOf({ ...profile, lang })
        profiles.push({
            id: profile.id,
            name: cut(profile.name, MAX_PROFILE_NAME),
            organization,
            title,
            ...(isPhoto(profile.photo) ? { photo: profile.photo } : {}),
            ...(templateOf(profile.template) ? { template: templateOf(profile.template) } : {}),
            phones,
            emails,
            addresses,
            social,
            ...withSome('alt', altOf(profile.alt, PROFILE_ALT_FIELDS, MAX_LENGTH, lang))
        })
    }
    return profiles
}

/** the profile of a card with this id, or undefined */
export const profileOf = (card, id) => (id ? profilesOf(card).find((profile) => profile.id === id) : undefined)

/**
 * A new, empty profile with an id none of `profiles` has: from the name in letters and
 * digits, else `profile`, with a number when taken.
 *
 * @param {{ id: string }[]} profiles
 * @param {string} name
 */
export function newProfile(profiles, name = '') {
    const base = clean(name).toLowerCase().normalize('NFKD').replace(/\p{M}/gu, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 30) || 'profile'
    const taken = new Set(profiles.map((profile) => profile.id))
    let id = base
    for (let n = 2; taken.has(id); n++) id = `${base}-${n}`
    return { id, name: clean(name), organization: '', title: '', phones: [], emails: [], addresses: [], social: [] }
}

/**
 * A card for the form: a copy (entries.js editable) with copies of its profiles, so the form
 * never changes the card the book holds.
 */
export const editableCard = (card) => ({ ...editable(card), profiles: profilesOf(card).map((profile) => structuredClone(profile)) })

/** a profile as it is saved: its entries as withEntries saves them, cleaned, nothing cut */
function profileToSave(profile, lang) {
    const saved = withEntries({ ...profile, lang })
    return {
        id: profile.id,
        name: clean(profile.name),
        organization: saved.organization,
        title: saved.title,
        ...(typeof profile.photo === 'string' && profile.photo ? { photo: profile.photo } : {}),
        ...(templateOf(profile.template) ? { template: templateOf(profile.template) } : {}),
        phones: saved.phones,
        emails: saved.emails,
        addresses: saved.addresses,
        social: saved.social,
        ...withSome('alt', withAlt(profile.alt, PROFILE_ALT_FIELDS, lang))
    }
}

/**
 * A card as it is saved: withEntries, and its profiles saved alike (those with an id of the
 * right form, each once). Without profiles the card has no `profiles` at all.
 *
 * @param {any} card the form's card
 */
export function cardToStore(card) {
    // eslint-disable-next-line no-unused-vars
    const { profiles: _profiles, ...rest } = withTemplate(withEntries(card))
    const seen = new Set()
    const profiles = records(card.profiles)
        .filter((profile) => typeof profile.id === 'string' && ID.test(profile.id) && !seen.has(profile.id) && seen.add(profile.id))
        .map((profile) => profileToSave(profile, rest.lang ?? ''))
    return profiles.length > 0 ? { ...rest, profiles } : rest
}

/**
 * What keeps a card from being saved: problemsOf, then more than MAX_PROFILES (`profiles`)
 * and each profile's problems (`profiles.<i>.<path>`, `profiles.<i>.name`).
 *
 * @param {any} card as cardToStore returns it
 * @returns {string[]}
 */
export function problemsOfCard(card) {
    const problems = problemsOf(card)
    const profiles = records(card.profiles)
    if (profiles.length > MAX_PROFILES) problems.push('profiles')
    profiles.forEach((profile, i) => {
        if (lengthOf(profile.name) > MAX_PROFILE_NAME) problems.push(`profiles.${i}.name`)
        for (const problem of problemsOf({ ...profile, alt: undefined })) problems.push(`profiles.${i}.${problem}`)
        if (isRecord(profile.alt)) {
            for (const problem of problemsOf({ alt: profile.alt })) problems.push(`profiles.${i}.${problem}`)
        }
    })
    return problems
}

/**
 * The card as a profile makes it: the default card with the profile's organisation, title
 * (and their other languages), photo if it has one, and work entries in place of the
 * default's (see above). The profile's entries come first; each kind at most MAX_ENTRIES.
 *
 * @param {object} card our card, as saved
 * @param {ReturnType<typeof profilesOf>[number]} profile
 */
export function cardWithProfile(card, profile) {
    const { phones, emails, addresses, social, alt } = entriesOf(card)
    const personal = (entry) => entry.label !== 'work'
    const networks = new Set(profile.social.map((it) => it.network))
    const languages = new Set([...Object.keys(alt), ...Object.keys(profile.alt ?? {})])
    const nextAlt = {}
    for (const language of languages) {
        const values = {}
        for (const field of CARD_ALT_FIELDS) {
            // the name in another language is the person's; organisation and title the profile's
            const value = field === 'firstName' || field === 'lastName' ? alt[language]?.[field] : profile.alt?.[language]?.[field]
            if (value) values[field] = value
        }
        if (Object.keys(values).length > 0) nextAlt[language] = values
    }
    // eslint-disable-next-line no-unused-vars
    const { profiles: _profiles, alt: _alt, ...rest } = card
    return withEntries({
        ...rest,
        ...withSome('alt', nextAlt),
        organization: profile.organization,
        title: profile.title,
        ...(profile.photo ? { photo: profile.photo } : {}),
        // its own design, else the default card's
        ...(profile.template ? { template: profile.template } : {}),
        phones: [...profile.phones, ...phones.filter(personal)].slice(0, MAX_ENTRIES),
        emails: [...profile.emails, ...emails.filter(personal)].slice(0, MAX_ENTRIES),
        addresses: [...profile.addresses, ...addresses.filter(personal)].slice(0, MAX_ENTRIES),
        social: [...profile.social, ...social.filter((it) => !networks.has(it.network))].slice(0, MAX_ENTRIES)
    })
}

/**
 * Our card as a contact gets it: the profile chosen for them (none, or one that is gone:
 * the default card), then what their circle shows. Never with our profiles.
 *
 * @param {object} card our card, as saved
 * @param {{ fields?: string[], profile?: string }} [options] fields: the circle's (circles.js
 *   fieldsOf), undefined for the whole card; profile: the id chosen for this contact
 */
export function cardForContact(card, { fields, profile } = {}) {
    const chosen = profileOf(card, profile)
    // eslint-disable-next-line no-unused-vars
    const { profiles: _profiles, ...base } = card
    const next = cardForCircle(chosen ? cardWithProfile(base, chosen) : base, fields)
    // eslint-disable-next-line no-unused-vars
    const { profiles: _left, ...out } = next
    return out
}
