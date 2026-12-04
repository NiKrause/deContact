/**
 * Designs offered to a contact, without a link passed on by hand (#215, design-set.js).
 *
 * The designs lie where a set's link puts them: in the mailbox of a link, sealed to its key
 * (network/link-mail.js). What reaches the contact is that key, with our card: the copy of
 * our card we write into their book carries `designs: { k, name, count, at }`
 * (p2p-operations.js cardFor). Their book is sealed to them, the relays keep it, and all
 * their devices replicate it. So the offer arrives while either of us is offline, on every
 * device of theirs, and a relay reads neither the offer nor the designs.
 *
 * - Nothing new for an app to understand: an app from before this reads our card and leaves
 *   the field alone. It shows no offer, and nothing breaks.
 * - What we offered whom is in our document about them (about.js withOffer), so every later
 *   write of our card into their book carries it again, from any of our devices.
 * - Which of their offers we looked at is in that document too (about.js withOfferSeen): the
 *   line on My business card goes once the designs were opened, on all our devices.
 * - An offer is what a contact's card says, so it comes from outside: offerOf checks it.
 *
 * Pure functions (design-offer.spec.js).
 */
import { MAX_SET_DESIGNS, MAX_SET_NAME } from './design-set.js'
import { cut } from './text.js'
import { isLinkKey } from '../network/link-mail.js'

const isRecord = (value) => value !== null && typeof value === 'object' && !Array.isArray(value)
const text = (value) => (typeof value === 'string' ? value.trim() : '')

/**
 * An offer as a card carries it, checked: the key of the set's link, the set's name, how
 * many designs it has and when it was made. Undefined for anything else. Never throws.
 *
 * @param {unknown} value
 * @returns {{ k: string, name: string, count: number, at: number } | undefined}
 */
export function offerOf(value) {
    if (!isRecord(value) || !isLinkKey(value.k)) return undefined
    const count = Number.isInteger(value.count) && value.count >= 1 && value.count <= MAX_SET_DESIGNS ? value.count : 1
    const at = Number.isSafeInteger(value.at) && value.at > 0 ? value.at : 0
    return { k: value.k, name: cut(value.name, MAX_SET_NAME), count, at }
}

/**
 * A new offer, for a set we just left in the mailbox of its link.
 *
 * @param {{ key: string, name?: string, count: number }} set key: the link's
 * @param {number} [now]
 */
export function newOffer({ key, name, count }, now = Date.now()) {
    const offer = offerOf({ k: key, name: typeof name === 'string' ? name : '', count, at: now })
    if (!offer) throw new TypeError('Not the key of a link')
    return offer
}

/**
 * Whom we may offer designs: the contacts our card goes to. Not ourselves, not a contact
 * added by hand or a placeholder of a request (they have no book of ours to read), not
 * somebody we stopped sharing with.
 *
 * @param {any[]} rows the cards of our book
 * @param {Map<string, any> | undefined} about our documents about contacts (about.js)
 * @param {string | undefined} me our DID
 * @returns {{ did: string, name: string }[]} by name
 */
export function contactsToOffer(rows, about, me) {
    const contacts = []
    for (const row of Array.isArray(rows) ? rows : []) {
        const did = text(row?.owner)
        if (!did || did === me || row.own === true || text(row.lastName) === did) continue
        if (about?.get(did)?.withheld === true || contacts.some((it) => it.did === did)) continue
        const name = [text(row.firstName), text(row.lastName)].filter(Boolean).join(' ')
        if (name) contacts.push({ did, name })
    }
    return contacts.sort((a, b) => a.name.localeCompare(b.name))
}

/**
 * The designs our contacts offer us: what each contact's card says, the latest first.
 *
 * @param {any[]} rows the cards of our book
 * @param {Map<string, any> | undefined} about our documents about contacts
 * @param {string | undefined} me our DID
 * @returns {{ did: string, name: string, offer: NonNullable<ReturnType<typeof offerOf>>, seen: boolean }[]}
 *   name: the contact's, '' without one; seen: we opened these designs before
 */
export function offersFor(rows, about, me) {
    const offers = []
    for (const row of Array.isArray(rows) ? rows : []) {
        const did = text(row?.owner)
        if (!did || did === me || row.own === true) continue
        const offer = offerOf(row.designs)
        if (!offer || offers.some((it) => it.offer.k === offer.k)) continue
        const name = text(row.lastName) === did ? '' : [text(row.firstName), text(row.lastName)].filter(Boolean).join(' ')
        offers.push({ did, name, offer, seen: about?.get(did)?.seenDesigns === offer.k })
    }
    return offers.sort((a, b) => b.offer.at - a.offer.at)
}
