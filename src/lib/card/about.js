/**
 * What we keep about a contact for ourselves (#109): our notes on them ("met at the stand,
 * interested in X"). Never shared.
 *
 * A contact's card is written by the contact, so a note cannot live in it: their next update
 * would overwrite it, and it would travel back to them. It is a document of its own in our
 * own book, sealed to us like every document there (cards.js): `{ _id, about, note,
 * circle, businessCard, businessCardAt, designs, seenDesigns, changedAt }`, `about` being their DID. Our other devices replicate our book, so it reaches
 * them; a contact cannot write it, the access controller lets them write only
 * `contact:<their DID>`.
 *
 * Its key is random, `about:<16 random bytes>`, not their DID: whoever replicates our book
 * sees the keys in the clear, and every contact keeps a backup of it. They see that such
 * documents exist and how big they are, not whom they are about.
 */
import { base64url } from 'multiformats/bases/base64'
import { cut } from './text.js'

const ABOUT = 'about:'
/** the longest a note may be, in characters */
export const MAX_NOTE_LENGTH = 2000

/** a new key for a document about a contact: nothing in it says whom */
export const newAboutKey = () => `${ABOUT}${base64url.baseEncode(crypto.getRandomValues(new Uint8Array(16)))}`

/** whether a document of our book is one about a contact */
export const isAbout = (value) =>
    typeof value?._id === 'string' && value._id.startsWith(ABOUT) && typeof value.about === 'string' && value.about !== ''

/**
 * Our documents about contacts: their DID → the latest one. Two devices may each have
 * written one about the same contact before they synced: the later counts.
 *
 * @param {Array<{ value: any }>} records the documents of our book
 * @returns {Map<string, { _id: string, about: string, note?: string, changedAt?: number }>}
 */
export function aboutContacts(records) {
    const latest = new Map()
    for (const { value } of records) {
        if (!isAbout(value)) continue
        const known = latest.get(value.about)
        if (!known || (Number(value.changedAt) || 0) > (Number(known.changedAt) || 0)) latest.set(value.about, value)
    }
    return latest
}

/**
 * The document about `did` with their circle (#100) in it; undefined: no circle, the whole
 * card.
 */
export function withCircle(about, did, circle, { now = Date.now(), key = newAboutKey } = {}) {
    if (typeof did !== 'string' || did === '') throw new TypeError('A circle is for a DID')
    const next = { ...about, _id: about?._id ?? key(), about: did, changedAt: now }
    if (circle) next.circle = circle
    else delete next.circle
    return next
}

/**
 * The document about `did` with the business card of our card they get (business-cards.js): an
 * id, or '' for our main business card, chosen for them; undefined: none chosen, they get the one
 * of their circle, else the main one (circles.js businessCardOfContact).
 *
 * `businessCardAt` is when the choice last changed: the card they get changed then, though our
 * card did not (business-cards.js cardForContact chosenAt), so their app says so.
 */
export function withBusinessCard(about, did, businessCard, { now = Date.now(), key = newAboutKey } = {}) {
    if (typeof did !== 'string' || did === '') throw new TypeError('A businessCard is for a DID')
    const next = { ...about, _id: about?._id ?? key(), about: did, changedAt: now }
    const chosen = typeof businessCard === 'string' ? businessCard : undefined
    if (chosen !== undefined) next.businessCard = chosen
    else delete next.businessCard
    const before = typeof about?.businessCard === 'string' ? about.businessCard : undefined
    if (chosen !== before) next.businessCardAt = now
    return next
}

/** our note about a contact, as the page shows it */
export const noteOf = (about) => (typeof about?.note === 'string' ? about.note : '')

/**
 * The document about `did` with `note` in it: the one we have, or a new one.
 *
 * @param {object | undefined} about the document we have about them
 * @param {string} did
 * @param {string} note
 * @param {{ now?: number, key?: () => string }} options
 */
export function withNote(about, did, note, { now = Date.now(), key = newAboutKey } = {}) {
    if (typeof did !== 'string' || did === '') throw new TypeError('A note is about a DID')
    return { ...about, _id: about?._id ?? key(), about: did, note: cut(String(note ?? ''), MAX_NOTE_LENGTH), changedAt: now }
}

/** whether our card is withheld from them: we stopped sharing it (p2p-operations.js stopSharing) */
export const isWithheld = (about) => about?.withheld === true

/**
 * The document about `did` saying whether our card is withheld from them. A contact we keep
 * while no longer sharing our card with them: their page says so, and an update of our card
 * does not go to them. Sharing again (answering a request of theirs) takes the mark off.
 *
 * @param {object | undefined} about the document we have about them
 * @param {string} did
 * @param {boolean} withheld
 * @param {{ now?: number, key?: () => string }} options
 */
export function withWithheld(about, did, withheld, { now = Date.now(), key = newAboutKey } = {}) {
    if (typeof did !== 'string' || did === '') throw new TypeError('A card is withheld from a DID')
    const next = { ...about, _id: about?._id ?? key(), about: did, changedAt: now }
    if (withheld) next.withheld = true
    else delete next.withheld
    return next
}

/**
 * The document about `did` with the designs we offer them (design-offer.js): the key of the
 * set's link, its name and size. Our card carries it into their book, at every write.
 * Undefined: nothing offered (any more).
 *
 * @param {object | undefined} about the document we have about them
 * @param {string} did
 * @param {{ k: string, name: string, count: number, at: number } | undefined} offer
 * @param {{ now?: number, key?: () => string }} options
 */
export function withOffer(about, did, offer, { now = Date.now(), key = newAboutKey } = {}) {
    if (typeof did !== 'string' || did === '') throw new TypeError('Designs are offered to a DID')
    const next = { ...about, _id: about?._id ?? key(), about: did, changedAt: now }
    if (offer) next.designs = offer
    else delete next.designs
    return next
}

/**
 * The document about `did` saying which designs of theirs we looked at: the key of that set's
 * link. Their next offer has another key, and counts as new.
 *
 * @param {object | undefined} about the document we have about them
 * @param {string} did
 * @param {string} k the key of the link of the set we opened
 * @param {{ now?: number, key?: () => string }} options
 */
export function withOfferSeen(about, did, k, { now = Date.now(), key = newAboutKey } = {}) {
    if (typeof did !== 'string' || did === '') throw new TypeError('Designs are offered by a DID')
    return { ...about, _id: about?._id ?? key(), about: did, seenDesigns: k, changedAt: now }
}

/**
 * What stays of the document about a contact we removed while they keep our card: their
 * circle and the business card they get (business-cards.js), which say what of our card still goes
 * to them. The note goes with the contact. Undefined when they are in no circle and get the
 * default card: nothing to keep.
 *
 * @param {object | undefined} about
 * @param {{ now?: number }} options
 */
export function circleOnly(about, { now = Date.now() } = {}) {
    const circle = typeof about?.circle === 'string' && about.circle !== '' ? about.circle : undefined
    // '' too: the main business card, chosen for them
    const businessCard = typeof about?.businessCard === 'string' ? about.businessCard : undefined
    if (!circle && businessCard === undefined) return undefined
    const businessCardAt = businessCard !== undefined && Number.isSafeInteger(about.businessCardAt) ? about.businessCardAt : undefined
    return {
        _id: about._id,
        about: about.about,
        ...(circle ? { circle } : {}),
        ...(businessCard !== undefined ? { businessCard } : {}),
        ...(businessCardAt !== undefined ? { businessCardAt } : {}),
        changedAt: now
    }
}
