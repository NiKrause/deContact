/**
 * The design collections we opened lately (#240, DesignCollection.svelte), kept on our own
 * card, so that a CID typed in once is there again later, on each of our devices.
 *
 * - On our card, sealed like the rest of it: `openedCollections: [{ cid, name, at }]`, the
 *   latest first, each collection once, at most MAX_OPENED_COLLECTIONS. Only CIDs a
 *   collection may name (collection-cid.js designCidOf); the name is the collection's own,
 *   cut to MAX_COLLECTION_NAME_LENGTH, and shown as text.
 * - For us alone: what we looked at is nobody else's business. It never goes into the card a
 *   contact gets (business-cards.js cardForContact), it is not what the card says
 *   (updated.js NOT_BY_THE_PERSON), and saving it writes our own book only
 *   (p2p-operations.js rememberOpenedCollection). Unlike our published collections
 *   (published-collections.js), the relays pin nothing for it.
 * - The app's own collections are not kept: every app lists them anyway.
 *
 * Pure functions (opened-collections.spec.js).
 */
import { MAX_COLLECTION_NAME_LENGTH, designCidOf } from './collection-cid.js'
import { cut } from './text.js'

/** the most collections we keep as opened */
export const MAX_OPENED_COLLECTIONS = 10

/** the field on our card */
export const OPENED_FIELD = 'openedCollections'

const isRecord = (value) => value !== null && typeof value === 'object' && !Array.isArray(value)

/**
 * The collections a card keeps as opened, checked. Never throws.
 *
 * @param {unknown} value a card's `openedCollections`
 * @returns {{ cid: string, name: string, at: number }[]}
 */
export function openedOf(value) {
    const out = []
    for (const entry of Array.isArray(value) ? value : []) {
        if (out.length === MAX_OPENED_COLLECTIONS) break
        if (!isRecord(entry)) continue
        const cid = designCidOf(entry.cid)?.toString()
        if (!cid || out.some((it) => it.cid === cid)) continue
        const name = cut(entry.name, MAX_COLLECTION_NAME_LENGTH)
        const at = Number.isSafeInteger(entry.at) && entry.at > 0 ? entry.at : 0
        out.push({ cid, name, at })
    }
    return out
}

/**
 * Our card with a collection we just opened, first; one opened before moves to the front with
 * the name it has now, the oldest beyond MAX_OPENED_COLLECTIONS goes. Undefined when the card
 * would not change but for the time: a collection opened again right away is not written again.
 *
 * @param {object} card our card
 * @param {{ cid: string, name?: string }} collection
 * @param {{ now?: number, again?: number }} [options] again: how long, in milliseconds, the
 *   first entry is left as it is when the same collection is opened again with the same name
 * @returns {object | undefined}
 */
export function withOpened(card, { cid, name }, { now = Date.now(), again = 60 * 60 * 1000 } = {}) {
    const [entry] = openedOf([{ cid, name, at: now }])
    if (!entry) throw new TypeError('Not the CID of a collection')
    const before = openedOf(/** @type {any} */ (card)?.[OPENED_FIELD])
    const first = before[0]
    if (first && first.cid === entry.cid && first.name === entry.name && now - first.at < again) return undefined
    const others = before.filter((it) => it.cid !== entry.cid)
    return { ...card, [OPENED_FIELD]: [entry, ...others].slice(0, MAX_OPENED_COLLECTIONS) }
}

/**
 * Our card without a collection we opened; undefined when it does not keep it.
 *
 * @param {object} card our card
 * @param {string} cid
 * @returns {object | undefined}
 */
export function withoutOpened(card, cid) {
    const before = openedOf(/** @type {any} */ (card)?.[OPENED_FIELD])
    const left = before.filter((it) => it.cid !== cid)
    if (left.length === before.length) return undefined
    if (left.length > 0) return { ...card, [OPENED_FIELD]: left }
    // eslint-disable-next-line no-unused-vars
    const { [OPENED_FIELD]: _gone, ...rest } = card
    return rest
}

/**
 * A card without the collections we opened: what a contact gets of ours (cardForContact).
 *
 * @template {object} T
 * @param {T} card
 * @returns {T}
 */
export function withoutAnyOpened(card) {
    if (!isRecord(card) || !(OPENED_FIELD in card)) return card
    // eslint-disable-next-line no-unused-vars
    const { [OPENED_FIELD]: _gone, ...rest } = /** @type {any} */ (card)
    return rest
}
