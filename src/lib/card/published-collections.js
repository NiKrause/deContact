/**
 * The design collections we published (#240, design-collection.js), kept on our own card so
 * that the relays keep them too.
 *
 * A collection is in our blockstore, and our devices hand it out while they are online. To be
 * there while none is, a relay has to pin it. orbitdb-relay pins the CIDs it finds in a
 * record's `mediaIds` (encryption/cards.js), and a collection is one JSON block whose designs
 * are named by their CIDs as text, not as links: a relay that pins the collection's CID holds
 * that block alone. So the card names the collection and each of its designs, and `mediaIds`
 * carries them all.
 *
 * - On our card, sealed like the rest of it: `collections: [{ cid, designs: [cid…], at, name? }]`,
 *   the latest first, each collection once, at most MAX_PUBLISHED_COLLECTIONS. The form of our
 *   card keeps fields it does not show (OnBoarding.svelte cardWith), and the time a card was
 *   changed does not count them (updated.js).
 * - Only CIDs a collection may name (collection-cid.js designCidOf), each at most
 *   MAX_COLLECTION_DESIGNS designs: a card of another app says what it likes.
 * - The collection's name, for our list of them (DesignCollection.svelte): cut to
 *   MAX_COLLECTION_NAME_LENGTH, shown as text; none on a collection published before.
 * - Nothing is taken back: a collection left out is still pinned where it was, until the
 *   relays can release a pin (orbitdb-relay, storage plan S6/S7).
 *
 * Pure functions (published-collections.spec.js).
 */
import { MAX_COLLECTION_DESIGNS, MAX_COLLECTION_NAME_LENGTH, designCidOf } from './collection-cid.js'
import { cut } from './text.js'

/** the most collections our card names */
export const MAX_PUBLISHED_COLLECTIONS = 10

const isRecord = (value) => value !== null && typeof value === 'object' && !Array.isArray(value)

/**
 * The collections a card names, checked. Never throws.
 *
 * @param {unknown} value a card's `collections`
 * @returns {{ cid: string, designs: string[], at: number, name?: string }[]}
 */
export function publishedOf(value) {
    const out = []
    for (const entry of Array.isArray(value) ? value : []) {
        if (out.length === MAX_PUBLISHED_COLLECTIONS) break
        if (!isRecord(entry)) continue
        const cid = designCidOf(entry.cid)?.toString()
        if (!cid || out.some((it) => it.cid === cid)) continue
        const designs = []
        for (const design of Array.isArray(entry.designs) ? entry.designs : []) {
            if (designs.length === MAX_COLLECTION_DESIGNS) break
            const checked = designCidOf(design)?.toString()
            if (checked && !designs.includes(checked)) designs.push(checked)
        }
        const at = Number.isSafeInteger(entry.at) && entry.at > 0 ? entry.at : 0
        const name = cut(entry.name, MAX_COLLECTION_NAME_LENGTH)
        out.push({ cid, designs, at, ...(name ? { name } : {}) })
    }
    return out
}

/**
 * Our card with a collection we just published, first; one named before moves to the front,
 * the oldest beyond MAX_PUBLISHED_COLLECTIONS goes.
 *
 * @param {object} card our card
 * @param {{ cid: string, designs: string[], name?: string }} collection
 * @param {number} [now]
 */
export function withPublished(card, { cid, designs, name }, now = Date.now()) {
    const [entry] = publishedOf([{ cid, designs, at: now, name }])
    if (!entry) throw new TypeError('Not the CID of a collection')
    const others = publishedOf(/** @type {any} */ (card)?.collections).filter((it) => it.cid !== entry.cid)
    return { ...card, collections: [entry, ...others].slice(0, MAX_PUBLISHED_COLLECTIONS) }
}

/**
 * Every CID of the collections a card names, for the relays to pin: each collection's and
 * each of its designs', each once.
 *
 * @param {any} card
 * @returns {string[]}
 */
export const publishedCids = (card) => [...new Set(publishedOf(card?.collections).flatMap((it) => [it.cid, ...it.designs]))]
