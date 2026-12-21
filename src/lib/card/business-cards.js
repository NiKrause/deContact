/**
 * Business cards (docs/business-card-templates.md, decisions 2 and 3): one person, several working
 * lives. Alice works for Le Space and for a second company; each is a business card with its own
 * organisation, title, photo, work entries and, later, its own business card design.
 *
 * - The card as Alice saves it is her default business card, as before: her name, photo,
 *   organisation, title and entries. `businessCards` holds the others:
 *   `[{ id, name, organization, title, photo?, template?, phones, emails, addresses, social, alt? }]`.
 *   `name` ("Le Space") is for Alice only, to choose a business card.
 * - A contact never sees `businessCards`. The copy written into their book (cardForContact) is a
 *   plain card: the default one, or the one a business card makes of it (cardWithBusinessCard). So a
 *   contact's app, of any version, reads it as it reads every card.
 * - A business card replaces the organisation, the title (and their other languages), the photo if
 *   it has one, and the work entries: the phones, emails and addresses labelled Work, and
 *   the social profiles of the networks it names. The personal entries stay, for the circle
 *   to choose from.
 * - Circles (circles.js) apply after the business card: which of what is left a contact sees.
 *
 * A card comes from any app: businessCardsOf checks what it reads. What is saved is cleaned, not
 * cut: problemsOfCard says what is over the limits.
 */
import { CARD_ALT_FIELDS, MAX_ENTRIES, MAX_LENGTH, editable, entriesOf, problemsOf, withEntries } from './entries.js'
import { altOf, withAlt } from './languages.js'
import { clean, cut, lengthOf } from './text.js'
import { cardForCircle } from './circles.js'
import { isPhoto } from '../photo/photo.js'
import { templateOf, withTemplate, withoutDesignId } from './template.js'
import { DEFAULT_TEMPLATE } from '../card-template/builtins.js'
import { templateWithoutValues } from '../card-template/neutral.js'
import { withoutAnyOpened } from './opened-collections.js'

/** the most business cards a card holds besides the default one */
export const MAX_BUSINESS_CARDS = 5
/** the longest a business card's name may be, in characters */
export const MAX_BUSINESS_CARD_NAME = 40
/** the fields of a business card that may be kept in other languages */
export const BUSINESS_CARD_ALT_FIELDS = Object.freeze(['organization', 'title'])

const ID = /^[a-z0-9-]{1,40}$/
const isRecord = (value) => value !== null && typeof value === 'object' && !Array.isArray(value)
const records = (value) => (Array.isArray(value) ? value.filter(isRecord) : [])
const withSome = (key, value) => (Object.keys(value).length > 0 ? { [key]: value } : {})

/**
 * The business cards of a card, as read: an id of its form, each id once, at most MAX_BUSINESS_CARDS;
 * text cut to its length, entries as entriesOf reads them, a photo only if it may be shown.
 * Never throws.
 *
 * @param {any} card
 * @returns {{ id: string, name: string, organization: string, title: string, photo?: string,
 *   phones: object[], emails: object[], addresses: object[], social: object[],
 *   alt?: Record<string, Record<string, string>> }[]}
 */
export function businessCardsOf(card) {
    const lang = entriesOf(card).lang
    const businessCards = []
    for (const businessCard of records(isRecord(card) ? card.businessCards : undefined)) {
        if (businessCards.length === MAX_BUSINESS_CARDS) break
        if (typeof businessCard.id !== 'string' || !ID.test(businessCard.id) || businessCards.some((it) => it.id === businessCard.id)) continue
        const { organization, title, phones, emails, addresses, social } = entriesOf({ ...businessCard, lang })
        businessCards.push({
            id: businessCard.id,
            name: cut(businessCard.name, MAX_BUSINESS_CARD_NAME),
            organization,
            title,
            ...(isPhoto(businessCard.photo) ? { photo: businessCard.photo } : {}),
            ...(templateOf(businessCard.template) ? { template: templateOf(businessCard.template) } : {}),
            phones,
            emails,
            addresses,
            social,
            ...withSome('alt', altOf(businessCard.alt, BUSINESS_CARD_ALT_FIELDS, MAX_LENGTH, lang))
        })
    }
    return businessCards
}

/** the business card of a card with this id, or undefined */
export const businessCardOf = (card, id) => (id ? businessCardsOf(card).find((businessCard) => businessCard.id === id) : undefined)

/**
 * A new, empty business card with an id none of `businessCards` has: from the name in letters and
 * digits, else `businessCard`, with a number when taken.
 *
 * @param {{ id: string }[]} business cards
 * @param {string} name
 */
export function newBusinessCard(businessCards, name = '') {
    const base = clean(name).toLowerCase().normalize('NFKD').replace(/\p{M}/gu, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 30) || 'business-card'
    const taken = new Set(businessCards.map((businessCard) => businessCard.id))
    let id = base
    for (let n = 2; taken.has(id); n++) id = `${base}-${n}`
    return { id, name: clean(name), organization: '', title: '', phones: [], emails: [], addresses: [], social: [] }
}

/**
 * A card for the form: a copy (entries.js editable) with copies of its business cards, so the form
 * never changes the card the book holds.
 */
export const editableCard = (card) => ({ ...editable(card), businessCards: businessCardsOf(card).map((businessCard) => structuredClone(businessCard)) })

/** a business card as it is saved: its entries as withEntries saves them, cleaned, nothing cut */
function businessCardToSave(businessCard, lang) {
    const saved = withEntries({ ...businessCard, lang })
    return {
        id: businessCard.id,
        name: clean(businessCard.name),
        organization: saved.organization,
        title: saved.title,
        ...(typeof businessCard.photo === 'string' && businessCard.photo ? { photo: businessCard.photo } : {}),
        ...(templateOf(businessCard.template) ? { template: templateOf(businessCard.template) } : {}),
        phones: saved.phones,
        emails: saved.emails,
        addresses: saved.addresses,
        social: saved.social,
        ...withSome('alt', withAlt(businessCard.alt, BUSINESS_CARD_ALT_FIELDS, lang))
    }
}

/**
 * A card as it is saved: withEntries, and its business cards saved alike (those with an id of the
 * right form, each once). Without business cards the card has no `businessCards` at all.
 *
 * @param {any} card the form's card
 */
export function cardToStore(card) {
    // eslint-disable-next-line no-unused-vars
    const { businessCards: _profiles, ...rest } = withTemplate(withEntries(card))
    const seen = new Set()
    const businessCards = records(card.businessCards)
        .filter((businessCard) => typeof businessCard.id === 'string' && ID.test(businessCard.id) && !seen.has(businessCard.id) && seen.add(businessCard.id))
        .map((businessCard) => businessCardToSave(businessCard, rest.lang ?? ''))
    return businessCards.length > 0 ? { ...rest, businessCards } : rest
}

/**
 * What keeps a card from being saved: problemsOf, then more than MAX_BUSINESS_CARDS (`businessCards`)
 * and each business card's problems (`businessCards.<i>.<path>`, `businessCards.<i>.name`).
 *
 * @param {any} card as cardToStore returns it
 * @returns {string[]}
 */
export function problemsOfCard(card) {
    const problems = problemsOf(card)
    const businessCards = records(card.businessCards)
    if (businessCards.length > MAX_BUSINESS_CARDS) problems.push('businessCards')
    businessCards.forEach((businessCard, i) => {
        if (lengthOf(businessCard.name) > MAX_BUSINESS_CARD_NAME) problems.push(`businessCards.${i}.name`)
        for (const problem of problemsOf({ ...businessCard, alt: undefined })) problems.push(`businessCards.${i}.${problem}`)
        if (isRecord(businessCard.alt)) {
            for (const problem of problemsOf({ alt: businessCard.alt })) problems.push(`businessCards.${i}.${problem}`)
        }
    })
    return problems
}

/**
 * The card as a business card makes it: the default card with the business card's organisation, title
 * (and their other languages), photo if it has one, and work entries in place of the
 * default's (see above). The business card's entries come first; each kind at most MAX_ENTRIES.
 *
 * @param {object} card our card, as saved
 * @param {ReturnType<typeof businessCardsOf>[number]} business card
 */
export function cardWithBusinessCard(card, businessCard) {
    const { phones, emails, addresses, social, alt } = entriesOf(card)
    const personal = (entry) => entry.label !== 'work'
    const networks = new Set(businessCard.social.map((it) => it.network))
    const languages = new Set([...Object.keys(alt), ...Object.keys(businessCard.alt ?? {})])
    const nextAlt = {}
    for (const language of languages) {
        const values = {}
        for (const field of CARD_ALT_FIELDS) {
            // the name in another language is the person's; organisation and title the business card's
            const value = field === 'firstName' || field === 'lastName' ? alt[language]?.[field] : businessCard.alt?.[language]?.[field]
            if (value) values[field] = value
        }
        if (Object.keys(values).length > 0) nextAlt[language] = values
    }
    // eslint-disable-next-line no-unused-vars
    const { businessCards: _profiles, alt: _alt, ...rest } = card
    return withEntries({
        ...rest,
        ...withSome('alt', nextAlt),
        organization: businessCard.organization,
        title: businessCard.title,
        ...(businessCard.photo ? { photo: businessCard.photo } : {}),
        // its own design, else the default card's
        ...(businessCard.template ? { template: businessCard.template } : {}),
        phones: [...businessCard.phones, ...phones.filter(personal)].slice(0, MAX_ENTRIES),
        emails: [...businessCard.emails, ...emails.filter(personal)].slice(0, MAX_ENTRIES),
        addresses: [...businessCard.addresses, ...addresses.filter(personal)].slice(0, MAX_ENTRIES),
        social: [...businessCard.social, ...social.filter((it) => !networks.has(it.network))].slice(0, MAX_ENTRIES)
    })
}

/**
 * Our card as a contact gets it: the business card chosen for them (none, or one that is gone:
 * the default card), then what their circle shows. Never with our business cards, nor with the
 * design collections we opened (opened-collections.js).
 *
 * The card they get changes when another business card is chosen for them, though ours does
 * not: `chosenAt`, when that was, is its `updatedAt` (updated.js) where it is later than our
 * card's. Their page then says "Changed on" with that time.
 *
 * @param {object} card our card, as saved
 * @param {{ fields?: string[], businessCard?: string, chosenAt?: number }} [options] fields: the
 *   circle's (circles.js fieldsOf), undefined for the whole card; businessCard: the id chosen
 *   for this contact; chosenAt: when the business card they get was last chosen (about.js
 *   businessCardAt)
 */
export function cardForContact(card, { fields, businessCard, chosenAt } = {}) {
    const chosen = businessCardOf(card, businessCard)
    // the collections we opened are ours alone (opened-collections.js)
    // eslint-disable-next-line no-unused-vars
    const { businessCards: _profiles, ...base } = withoutAnyOpened(card)
    const next = cardForCircle(chosen ? cardWithBusinessCard(base, chosen) : base, fields)
    // eslint-disable-next-line no-unused-vars
    const { businessCards: _left, ...out } = next
    // a font's cut goes to them; where its whole lies on our devices does not
    if (Array.isArray(out.template?.fonts)) {
        // eslint-disable-next-line no-unused-vars
        out.template = { ...out.template, fonts: out.template.fonts.map(({ source: _source, ...font }) => font) }
    }
    // a design made from a file says our own values where the fields go: they get what
    // their circle shows, not what the design was drawn with (card-template/neutral.js)
    if (out.template) out.template = templateWithoutValues(out.template)
    // which entry of "Meine Designs" it came from is ours alone (my-designs.js)
    if (out.template) out.template = withoutDesignId(out.template)
    if (Number.isSafeInteger(chosenAt) && chosenAt > (typeof out.updatedAt === 'number' ? out.updatedAt : 0)) out.updatedAt = chosenAt
    return out
}

/**
 * Our card with the business card `id` as its default one, and the default card as it was kept
 * as another business card ("Make it the main business card", MyCard.svelte): who gets our
 * default card gets the chosen one from now on. The two swap what a business card holds: the
 * organisation and title (in every language), the photo and the design when the chosen one has
 * its own, the work entries, and the social profiles of the networks it names. The name, the
 * personal entries and everything else of the card stay.
 *
 * @param {object} card our card, as saved
 * @param {string} id the business card to make the default
 * @param {{ name?: string }} [options] name: what the default card is called among the others
 *   (for us only); its organisation when none is given
 * @returns {{ card: object, previous: string } | undefined} the new card and the id the former
 *   default card has now; undefined when there is no such business card
 */
export function withMainBusinessCard(card, id, { name = '' } = {}) {
    const chosen = businessCardOf(card, id)
    if (!chosen) return undefined
    const all = businessCardsOf(card)
    const { organization, title, phones, emails, addresses, social, alt, lang } = entriesOf(card)
    const work = (entry) => entry.label === 'work'
    const networks = new Set(chosen.social.map((it) => it.network))
    const previousAlt = {}
    for (const [language, values] of Object.entries(alt)) {
        const kept = Object.fromEntries(BUSINESS_CARD_ALT_FIELDS.filter((field) => values?.[field]).map((field) => [field, values[field]]))
        if (Object.keys(kept).length > 0) previousAlt[language] = kept
    }
    const previous = {
        ...newBusinessCard(all.filter((it) => it.id !== id), clean(name) || organization),
        organization,
        title,
        // the photo and the design go with it only when the chosen card brings its own; a main
        // card in the app's default design keeps it by name, or it would show the chosen one's
        ...(chosen.photo && isPhoto(card.photo) ? { photo: card.photo } : {}),
        ...(chosen.template ? { template: templateOf(card.template) ?? { v: 1, builtin: DEFAULT_TEMPLATE } } : {}),
        phones: phones.filter(work),
        emails: emails.filter(work),
        addresses: addresses.filter(work),
        social: social.filter((it) => networks.has(it.network)),
        ...withSome('alt', previousAlt)
    }
    const main = cardWithBusinessCard(card, chosen)
    const businessCards = all.map((it) => (it.id === id ? previous : it)).map((it) => businessCardToSave(it, lang))
    return { card: { ...main, businessCards }, previous: previous.id }
}
