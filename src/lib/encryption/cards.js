/**
 * Documents in an address book, sealed to the book's owner (#59).
 *
 * Only the owner of a book reads it: Bob writes his card into Alice's book, but he reads
 * Alice's card in his own book, where she wrote it. So every document is sealed to the
 * owner's key (sealing.js), whoever writes it, and nobody else - not the contacts who
 * write into the book, not the relay, not the followers who keep a backup - can read it.
 *
 * What stays in the clear is what the access controller checks
 * (@le-space/orbitdb-access-controller-decontact `mayWrite`), so the relays keep checking
 * every entry without a key and the controller does not change:
 * - always `_id`;
 * - on a contact's card - written by a contact into somebody else's book, or carrying an
 *   invitation (the owner sealing a card again that was in the clear) - also `owner`
 *   (their DID) and `invitation` (the owner's signature for them). The contact's app
 *   reads its invitation there to update its card.
 * The owner's own documents (own card, placeholders, the books they were invited into)
 * keep only `_id` in the clear.
 *
 * A contact who writes under a DID made for this one book (#273, identity/pairwise.js) has
 * that DID in the clear, as `_id`, `owner` and in the invitation, and says inside who they
 * are: `person`, their own DID. `openCard` gives the card that person as `owner` and the
 * DID it was written with as `as`, if that DID is the one the person has in this book, and
 * does not open it otherwise.
 *
 * And one field for the relays, not for the access controller: `mediaIds`, the CIDs of the
 * card's sound and film (card/media.js, #236), of its design and of each business card's,
 * and of the design collections the card names, each collection and each of its designs
 * (card/published-collections.js, #240).
 * orbitdb-relay pins the CIDs it finds in a record's `mediaIds` and serves them over bitswap,
 * so a contact can play them while no device of the owner is online. The files are public in
 * effect anyway (whoever has a CID can fetch it); what the clear field adds is that whoever
 * keeps the book, a relay or a backup, sees which files belong to this card. Nothing else of
 * the card. `openCard` never reads it: the app plays what the sealed template names.
 * Everything else goes into `sealed`. Not OrbitDB's `encryption.data`: it seals the whole
 * payload, and a relay would see no key, owner or invitation and refuse every card.
 *
 * The seal's context names the book's owner and the document's `_id`, so a sealed card
 * copied under another key or into another book does not open there.
 */
import { encryptionKeyOfDid, isSeal, openJson, sealJson } from './sealing.js'
import { mediaOf } from '../card/media.js'
import { publishedCids } from '../card/published-collections.js'

const CARD_CONTEXT = 'decontact/card/v1'
/** what the access controller reads of a contact's card */
const CHECKED = ['_id', 'owner', 'invitation']

const cardContext = (bookOwner, id) => `${CARD_CONTEXT}\n${bookOwner}\n${id}`

/**
 * The CIDs for the relays to pin: a card's sound and film, of its design and of each of its
 * business cards' designs, only what card/media.js takes; then the collections it names and
 * their designs (card/published-collections.js). Each CID once.
 *
 * @param {any} doc
 * @returns {string[]}
 */
export function mediaIdsOf(doc) {
    const templates = [doc?.template, ...(Array.isArray(doc?.businessCards) ? doc.businessCards.map((it) => it?.template) : [])]
    return [...new Set([...templates.flatMap((template) => mediaOf(template?.media).map((medium) => medium.cid)), ...publishedCids(doc)])]
}

/**
 * A document as it is written into `bookOwner`'s book.
 *
 * @param {object} doc with `_id`
 * @param {{ bookOwner: string, writer: string }} options writer: our DID
 */
export async function sealCard(doc, { bookOwner, writer }) {
    const recipient = encryptionKeyOfDid(bookOwner)
    if (!recipient) throw new Error(`${bookOwner} has no key to seal to`)
    if (typeof doc?._id !== 'string') throw new TypeError('A document needs an _id')
    const clear = { _id: doc._id }
    if (writer !== bookOwner || doc.invitation !== undefined) {
        if (doc.owner !== undefined) clear.owner = doc.owner
        if (doc.invitation !== undefined) clear.invitation = doc.invitation
    }
    // eslint-disable-next-line no-unused-vars
    const { _id, mediaIds: _mediaIds, ...rest } = doc
    for (const field of Object.keys(clear)) delete rest[field]
    const mediaIds = mediaIdsOf(doc)
    return { ...clear, sealed: await sealJson(recipient, rest, { context: cardContext(bookOwner, doc._id) }), ...(mediaIds.length > 0 ? { mediaIds } : {}) }
}

/** whether a stored document is sealed */
export const isSealedCard = (value) => isSeal(value?.sealed)

/**
 * A stored document as the app reads it. Never throws.
 *
 * - Sealed and ours to open: the clear fields and the opened ones together; the clear
 *   ones are what the access controller checked, so they win.
 * - Sealed and not ours (somebody else's book), or not opening: the clear fields, with
 *   `sealed: true`, and `unreadable: true` where we should have been able to read it.
 * - Written before #59, in the clear: as it is.
 * - `own` counts only on a card whose owner is the book's owner: a contact's card cannot
 *   pass for ours.
 *
 * - A contact's card that names a `person` other than the DID it was written with (#273):
 *   that person's, if `didOf` gives this very DID for them; not opened otherwise.
 *
 * @param {object} value as stored
 * @param {{ bookOwner: string, keys?: { publicKey: Uint8Array, privateKey: CryptoKey }, didOf?: (person: string) => Promise<string> }} options
 *   keys: our pair, when the book is ours; didOf: the DID a contact has in our book
 *   (identity/pairwise.js `didInOurBook`)
 */
export async function openCard(value, { bookOwner, keys, didOf }) {
    if (value === null || typeof value !== 'object') return value
    let card
    if (!isSealedCard(value)) {
        card = { ...value }
        delete card.as
    } else {
        const clear = {}
        for (const field of CHECKED) if (value[field] !== undefined) clear[field] = value[field]
        if (!keys) return { ...clear, sealed: true }
        const unreadable = { ...clear, sealed: true, unreadable: true }
        let opened
        try {
            opened = await openJson(keys, value.sealed, { context: cardContext(bookOwner, value._id) })
            if (opened === null || typeof opened !== 'object' || Array.isArray(opened)) throw new Error('not a document')
        } catch {
            return unreadable
        }
        card = { ...opened, ...clear }
        // which DID a card was written with is read off the card, never taken from inside it
        delete card.as
        // written under a DID for this book alone: the person's, if it is theirs
        if (typeof clear.owner === 'string' && typeof opened.person === 'string' && opened.person !== clear.owner) {
            const theirs = didOf ? await didOf(opened.person).catch(() => undefined) : undefined
            if (theirs !== clear.owner) return unreadable
            card.owner = opened.person
            card.as = clear.owner
        }
    }
    // only a sealed card of a contact says who it is of
    delete card.person
    if (card.owner !== bookOwner) delete card.own
    return card
}
