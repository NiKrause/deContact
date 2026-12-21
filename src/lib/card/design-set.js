/**
 * A design set (#215): business card designs somebody made for somebody else, a friend or a
 * designer for a client. The maker has them on business cards of his own; a link hands them
 * over (network/link-mail.js, a mail per design in the link's mailbox); the receiver sees each
 * filled with her own card and takes what she likes.
 *
 * - Nobody writes into somebody else's card: a set is offered. Nothing is on the receiver's
 *   card until she takes a design.
 * - A design carries no personal data (template.js): it is filled on the reader's device. What
 *   goes into a set is the template alone, never the maker's card. Of its fonts the cut goes
 *   along, not where the whole font lies on the maker's devices.
 * - Designs of one's own go into a set, and the app's own designs, recommended: those go by
 *   their id alone (`{ v: 1, builtin }`), as every app has them. An app that does not know the
 *   id (an older one) leaves that design out.
 * - A design taken is an ordinary business card of hers (business-cards.js), or the design of
 *   one she has.
 *
 * A set comes from anybody who has the link: everything is checked as it is read, each
 * variant cleaned again (card-template/import.js). Pure functions (design-set.spec.js).
 */
import { BUSINESS_CARD_ALT_FIELDS, MAX_BUSINESS_CARDS, MAX_BUSINESS_CARD_NAME, businessCardsOf, newBusinessCard } from './business-cards.js'
import { entriesOf } from './entries.js'
import { clean, cut } from './text.js'
import { templateOf } from './template.js'
import { importDesign } from '../card-template/import.js'
import { withoutValues } from '../card-template/neutral.js'
import { BUILTIN_IDS } from '../card-template/builtins.js'

/** the most designs of a set: as many as a card has business cards, the main one counted */
export const MAX_SET_DESIGNS = MAX_BUSINESS_CARDS + 1
/** the longest a design's name may be, in characters: it becomes a business card's name */
export const MAX_DESIGN_NAME = MAX_BUSINESS_CARD_NAME
/** the longest a set's name may be, in characters */
export const MAX_SET_NAME = 60

const isRecord = (value) => value !== null && typeof value === 'object' && !Array.isArray(value)

/**
 * A template of one's own as a set carries it: checked, without where its fonts lie and
 * without the values its maker drew it with (card-template/neutral.js); undefined for
 * anything else.
 */
function ownTemplateForSet(value) {
    const template = templateOf(value)
    if (!template || !('variants' in template)) return undefined
    // eslint-disable-next-line no-unused-vars
    const fonts = (template.fonts ?? []).map(({ source: _source, ...font }) => font)
    return { v: 1, variants: template.variants.map(withoutValues), ...(fonts.length > 0 ? { fonts } : {}) }
}

/** one of the app's own designs as a set carries it: by its id, without fonts; undefined for an id this app does not know */
function builtinForSet(value) {
    const template = templateOf(value)
    if (!template || !('builtin' in template) || !BUILTIN_IDS.includes(template.builtin)) return undefined
    return { v: 1, builtin: template.builtin }
}

/** a template as a set carries it: a design of one's own, or one of the app's */
const templateForSet = (value) => ownTemplateForSet(value) ?? builtinForSet(value)

/**
 * The app's own designs, to recommend in a set: each by its id, the Christmas ones first (what
 * one recommends in December), then the others in the app's order. Their names are the app's,
 * in the reader's language (form.design.templates).
 *
 * @returns {{ of: string, id: string, template: { v: 1, builtin: string } }[]} of: a key of its own, apart from a business card's id
 */
export const builtinDesigns = () =>
    [...BUILTIN_IDS.filter((id) => id.startsWith('christmas-')), ...BUILTIN_IDS.filter((id) => !id.startsWith('christmas-'))].map((id) => ({
        of: `app:${id}`,
        id,
        template: { v: 1, builtin: id }
    }))

/**
 * A design as it came from outside: its name cut, its template checked, every variant cleaned
 * again. Never throws.
 *
 * @param {unknown} value `{ name, template }`
 * @returns {{ name: string, template: { v: 1, variants: string[], fonts?: { family: string, data: string }[] } | { v: 1, builtin: string } } | undefined}
 */
export function designOf(value) {
    if (!isRecord(value)) return undefined
    const template = templateForSet(value.template)
    if (!template) return undefined
    if ('builtin' in template) return { name: cut(value.name, MAX_DESIGN_NAME), template }
    try {
        return { name: cut(value.name, MAX_DESIGN_NAME), template: { ...template, variants: template.variants.map((variant) => importDesign(variant).svg) } }
    } catch {
        return undefined
    }
}

/**
 * The designs of our own that our card has, to choose from for a set: the main card's and
 * each business card's, where it is a design of our own. Each design once.
 *
 * @param {any} card our card, as saved
 * @returns {{ of: string, name: string, template: object }[]} of: '' for the main card, else
 *   the business card's id; name: what we call that business card
 */
export function designsOfCard(card) {
    const designs = []
    const add = (of, name, value) => {
        const template = ownTemplateForSet(value)
        if (!template || designs.length === MAX_SET_DESIGNS) return
        const same = JSON.stringify(template.variants)
        if (designs.some((it) => JSON.stringify(it.template.variants) === same)) return
        designs.push({ of, name: cut(name, MAX_DESIGN_NAME), template })
    }
    if (!isRecord(card)) return designs
    add('', entriesOf(card).organization, card.template)
    for (const businessCard of businessCardsOf(card)) add(businessCard.id, businessCard.name || businessCard.organization, businessCard.template)
    return designs
}

/**
 * The designs of "Meine Designs" (#321, my-designs.js) to choose from for a set, as a set
 * carries them; then those of our card that are not among them (a design removed from "Meine
 * Designs" that a business card still uses). Each drawing once.
 *
 * @param {{ _id: string, name: string, template: object }[]} mine the entries
 * @param {any} card our card, as saved
 * @returns {{ of: string, name: string, template: object }[]} of: the entry's key, or as
 *   designsOfCard says
 */
export function designsToShare(mine, card) {
    const designs = []
    for (const entry of Array.isArray(mine) ? mine : []) {
        const template = ownTemplateForSet(entry?.template)
        if (!template) continue
        const same = JSON.stringify(template.variants)
        if (designs.some((it) => JSON.stringify(it.template.variants) === same)) continue
        designs.push({ of: entry._id, name: cut(entry.name, MAX_DESIGN_NAME), template })
    }
    for (const design of designsOfCard(card)) {
        const same = JSON.stringify(design.template.variants)
        if (!designs.some((it) => JSON.stringify(it.template.variants) === same)) designs.push(design)
    }
    return designs
}

/**
 * What one mail of a set says (link-mail.js sealDesign): the set's name, how many designs it
 * has, which of them this is, and the design.
 *
 * @param {{ set: string, of: number, n: number, design: { name: string, template: object } }} part
 */
export function setPart({ set, of, n, design }) {
    return { set: clean(set), of, n, name: clean(design.name), template: templateForSet(design.template) }
}

/**
 * A set, from the mails of its link's mailbox, oldest first. Whoever left the first design
 * there is its maker: what anybody else wrote into the mailbox is no part of it. Never throws.
 *
 * @param {{ sender: string, body: any }[]} mails the opened `design` mails
 * @returns {{ maker: string, name: string, of: number, designs: { n: number, name: string, template: object }[] } | undefined}
 *   of: how many designs the maker said the set has; designs: those that arrived, in the
 *   maker's order
 */
export function setOf(mails) {
    let set
    for (const mail of Array.isArray(mails) ? mails : []) {
        if (!isRecord(mail) || typeof mail.sender !== 'string' || !isRecord(mail.body)) continue
        if (set && mail.sender !== set.maker) continue
        const { of, n } = mail.body
        if (!Number.isInteger(of) || of < 1 || of > MAX_SET_DESIGNS || !Number.isInteger(n) || n < 0 || n >= of) continue
        const design = designOf(mail.body)
        if (!design) continue
        set ??= { maker: mail.sender, name: cut(mail.body.set, MAX_SET_NAME), of, designs: [] }
        // the set is as its first mail says; each of its designs once
        if (of !== set.of || set.designs.some((it) => it.n === n)) continue
        set.designs.push({ n, ...design })
    }
    set?.designs.sort((a, b) => a.n - b.n)
    return set
}

/** how many more business cards our card has room for */
export const roomFor = (card) => MAX_BUSINESS_CARDS - businessCardsOf(card).length

/**
 * Our card with a design taken as a new business card: like the main card (a business card
 * replaces the organisation, the title and the work entries, so they are copied), in this
 * design. Undefined when the card has no room left, or the design is none.
 *
 * @param {object} card our card, as saved
 * @param {{ name?: string, template: object }} design
 * @returns {{ card: object, id: string } | undefined} the card to save, and the new business card's id
 */
export function withDesignAsBusinessCard(card, design) {
    const template = templateForSet(design?.template)
    if (!isRecord(card) || !template || roomFor(card) < 1) return undefined
    const all = businessCardsOf(card)
    const { organization, title, phones, emails, addresses, alt } = entriesOf(card)
    const work = (entry) => entry.label === 'work'
    const ownAlt = {}
    for (const [language, values] of Object.entries(alt)) {
        const kept = Object.fromEntries(BUSINESS_CARD_ALT_FIELDS.filter((field) => values?.[field]).map((field) => [field, values[field]]))
        if (Object.keys(kept).length > 0) ownAlt[language] = kept
    }
    const added = {
        ...newBusinessCard(all, cut(design.name, MAX_DESIGN_NAME)),
        organization,
        title,
        template,
        phones: phones.filter(work),
        emails: emails.filter(work),
        addresses: addresses.filter(work),
        ...(Object.keys(ownAlt).length > 0 ? { alt: ownAlt } : {})
    }
    return { card: { ...card, businessCards: [...all, added] }, id: added.id }
}

/**
 * Our card with a design in place of the one a business card of ours has.
 *
 * @param {object} card our card, as saved
 * @param {string} id the business card, '' for the main one
 * @param {{ template: object }} design
 * @returns {object | undefined} the card to save; undefined when there is no such business card, or no design
 */
export function withDesignFor(card, id, design) {
    const template = templateForSet(design?.template)
    if (!isRecord(card) || !template) return undefined
    if (id === '') return { ...card, template }
    const all = businessCardsOf(card)
    if (!all.some((it) => it.id === id)) return undefined
    return { ...card, businessCards: all.map((it) => (it.id === id ? { ...it, template } : it)) }
}
