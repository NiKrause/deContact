/**
 * "Meine Designs" (#321): the designs of our own, kept apart from the business cards that use
 * them. Before, a card had room for one design of its own: a second import replaced the first,
 * and choosing one of the app's designs and saving lost it for good.
 *
 * - Each design is a document of its own in our own book, sealed to us like every document
 *   there (encryption/cards.js): `{ _id: 'design:<16 random bytes>', name, template, addedAt,
 *   changedAt? }`. Our other devices replicate our book, so a design imported on one reaches
 *   the others. The key says nothing of the design; whoever keeps our book sees that such
 *   documents exist and how big they are. The relays pin a design's sound and film, as they do
 *   a card's (encryption/cards.js mediaIds reads `template`).
 * - `template` is a design of our own as a card carries it (template.js): one or two variants,
 *   its fonts, its sound and film. Never one of the app's designs, which are there anyway.
 * - A card uses a design by carrying a copy of it (a contact gets the copy), with `design`
 *   naming the entry it came from (template.js). A change made on the card in the form (a
 *   text given a field, a font) reaches that entry when the card is saved (designChangedOn).
 * - At most MAX_MY_DESIGNS. The same drawing twice is one design: two devices that took over
 *   the same card's design before they synced each made an entry; the earlier counts.
 * - Imported, taken from a set or a collection, or found on a card from before (takeOverOf):
 *   every way ends here.
 *
 * Pure functions (my-designs.spec.js).
 */
import { base64url } from 'multiformats/bases/base64'
import { DESIGN_ID, templateOf, withoutDesignId } from './template.js'
import { businessCardsOf } from './business-cards.js'
import { entriesOf } from './entries.js'
import { cut } from './text.js'

/** the most designs "Meine Designs" holds */
export const MAX_MY_DESIGNS = 50
/** the longest a design's name may be, in characters: as a business card's (design-set.js) */
export const MAX_MY_DESIGN_NAME = 40

const PREFIX = 'design:'
const isRecord = (value) => value !== null && typeof value === 'object' && !Array.isArray(value)
const at = (value) => (Number.isSafeInteger(value) && value > 0 ? value : 0)

/** a new key for a design: nothing in it says which */
export const newDesignKey = () => `${PREFIX}${base64url.baseEncode(crypto.getRandomValues(new Uint8Array(16)))}`

/** whether a document of our book is one of "Meine Designs" */
export const isMyDesign = (value) => isRecord(value) && typeof value._id === 'string' && value._id.startsWith(PREFIX)

/**
 * A design of our own as an entry keeps it: checked, one or two variants, without the entry
 * it came from; undefined for one of the app's designs or anything else.
 */
export function designTemplateOf(value) {
    const template = templateOf(value)
    return template && 'variants' in template ? withoutDesignId(template) : undefined
}

/** whether two templates are the same drawing: the same variants, whatever font or sound */
export const sameDrawing = (a, b) => JSON.stringify(a?.variants ?? null) === JSON.stringify(b?.variants ?? null)

/**
 * The entries of "Meine Designs", in the order they were added, each drawing once, at most
 * MAX_MY_DESIGNS. Never throws.
 *
 * @param {Array<{ value: any } | any>} documents our book's documents, or its records
 * @returns {{ _id: string, name: string, template: object, addedAt: number, changedAt?: number }[]}
 */
export function myDesignsOf(documents) {
    const found = []
    for (const document of Array.isArray(documents) ? documents : []) {
        const value = isRecord(document) && 'value' in document && !('_id' in document) ? document.value : document
        if (!isMyDesign(value) || !DESIGN_ID.test(value._id)) continue
        const template = designTemplateOf(value.template)
        if (!template) continue
        const changedAt = at(value.changedAt)
        found.push({ _id: value._id, name: cut(value.name, MAX_MY_DESIGN_NAME), template, addedAt: at(value.addedAt), ...(changedAt ? { changedAt } : {}) })
    }
    found.sort((a, b) => a.addedAt - b.addedAt || (a._id < b._id ? -1 : a._id > b._id ? 1 : 0))
    const out = []
    for (const design of found) {
        if (out.length === MAX_MY_DESIGNS) break
        if (out.some((it) => it._id === design._id || sameDrawing(it.template, design.template))) continue
        out.push(design)
    }
    return out
}

/**
 * A new entry for a design.
 *
 * @param {{ name?: string, template: object }} design
 * @param {{ now?: number, key?: () => string }} [options]
 * @returns {{ _id: string, name: string, template: object, addedAt: number } | undefined}
 *   undefined for one of the app's designs or anything that is no design
 */
export function designDocument({ name, template }, { now = Date.now(), key = newDesignKey } = {}) {
    const checked = designTemplateOf(template)
    if (!checked) return undefined
    return { _id: key(), name: cut(name, MAX_MY_DESIGN_NAME), template: checked, addedAt: now }
}

/**
 * What adding designs does: a new entry for each drawing not there yet, as long as there is
 * room; the entry that has it for a drawing that is.
 *
 * @param {ReturnType<typeof myDesignsOf>} designs the entries there are
 * @param {{ name?: string, template: object }[]} incoming
 * @param {{ now?: number, key?: () => string }} [options] now: when the first is added, the next a millisecond later
 * @returns {{ added: object[], entries: string[], full: number }} added: the new entries, to
 *   write; entries: for each incoming design the key of its entry, '' where there was no room
 *   or it was no design; full: how many found no room
 */
export function designsToAdd(designs, incoming, { now = Date.now(), key = newDesignKey } = {}) {
    const all = [...designs]
    const added = []
    const entries = []
    let full = 0
    for (const design of Array.isArray(incoming) ? incoming : []) {
        const template = designTemplateOf(design?.template)
        if (!template) {
            entries.push('')
            continue
        }
        const there = all.find((it) => sameDrawing(it.template, template))
        if (there) {
            entries.push(there._id)
            continue
        }
        if (all.length >= MAX_MY_DESIGNS) {
            full += 1
            entries.push('')
            continue
        }
        // one after another, in the order they came: several imported at once keep it
        const document = designDocument({ name: design.name, template }, { now: now + added.length, key })
        all.push(document)
        added.push(document)
        entries.push(document._id)
    }
    return { added, entries, full }
}

/** where a card has a design: '' the main card, else a business card's id */
const slotsOf = (card) => [
    { of: '', name: entriesOf(card).organization, template: card?.template },
    ...businessCardsOf(card).map((businessCard) => ({ of: businessCard.id, name: businessCard.name || businessCard.organization, template: businessCard.template }))
]

/**
 * The designs of our own on a card that came from no entry: a card from before "Meine
 * Designs", or a design taken onto a card elsewhere. Each becomes an entry, named after its
 * business card.
 *
 * @param {any} card our card, as saved
 * @param {ReturnType<typeof myDesignsOf>} designs
 * @returns {{ of: string, name: string, template: object }[]}
 */
export function takeOverOf(card, designs) {
    if (!isRecord(card)) return []
    const known = new Set(designs.map((it) => it._id))
    return slotsOf(card).filter(({ template }) => {
        const checked = templateOf(template)
        if (!checked || !('variants' in checked)) return false
        return !(checked.design && known.has(checked.design))
    }).map(({ of, name, template }) => ({ of, name: cut(name, MAX_MY_DESIGN_NAME), template: designTemplateOf(template) }))
}

/**
 * The card with each of its designs of our own naming its entry: `entries` maps a place on
 * the card ('' the main card, a business card's id) to the key of the entry.
 *
 * @param {any} card
 * @param {Map<string, string>} entries
 */
export function withDesignEntries(card, entries) {
    const named = (template, of) => {
        const key = entries.get(of)
        return key && templateOf(template) && 'variants' in templateOf(template) ? { ...template, design: key } : template
    }
    const next = { ...card }
    if (entries.has('') && card.template) next.template = named(card.template, '')
    if (Array.isArray(card.businessCards)) {
        next.businessCards = card.businessCards.map((businessCard) =>
            isRecord(businessCard) && entries.has(businessCard.id) && businessCard.template ? { ...businessCard, template: named(businessCard.template, businessCard.id) } : businessCard
        )
    }
    return next
}

/**
 * The entries a save of our card changed: a design that names its entry, changed in this save
 * (a text given a field, the other format, a font), takes the entry with it. Only what this
 * save changed: two business cards that use one design differently do not hand it back and
 * forth, the one changed last counts.
 *
 * @param {any} card our card, as saved now
 * @param {any} previous our card as it was before this save (undefined: none)
 * @param {ReturnType<typeof myDesignsOf>} designs
 * @param {number} [now]
 * @returns {object[]} the entries to write
 */
export function designChangedOn(card, previous, designs, now = Date.now()) {
    const before = new Map(isRecord(previous) ? slotsOf(previous).map(({ of, template }) => [of, JSON.stringify(template ?? null)]) : [])
    const changed = new Map()
    for (const { of, template } of slotsOf(card)) {
        if (before.get(of) === JSON.stringify(template ?? null)) continue
        const checked = templateOf(template)
        if (!checked || !('variants' in checked) || !checked.design) continue
        const entry = designs.find((it) => it._id === checked.design)
        const next = designTemplateOf(checked)
        if (!entry || !next || changed.has(entry._id) || JSON.stringify(entry.template) === JSON.stringify(next)) continue
        changed.set(entry._id, { ...entry, template: next, changedAt: now })
    }
    return [...changed.values()]
}

/**
 * The places on a card that use an entry: '' the main card, else a business card's id.
 *
 * @param {any} card
 * @param {string} key
 * @returns {string[]}
 */
export function placesUsing(card, key) {
    if (!isRecord(card)) return []
    return slotsOf(card).filter(({ template }) => templateOf(template)?.design === key).map(({ of }) => of)
}
