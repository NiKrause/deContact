/**
 * One person under two DIDs, and how the two become one (duplicates.spec.js).
 *
 * An invitation link opened twice, in two tabs or two browsers, before a passkey secured the
 * first identity, gave the inviter two contacts with the same name and email: two
 * identities, two books. Each card is written by its own DID and only there; we cannot
 * merge the cards themselves, the next update of either would undo it. What is ours we can
 * merge: our note and our circle (about.js) go to the DID we keep, and the other is removed
 * as any contact is (p2p-operations.js removeContact). What only the other card says comes
 * into our note, so that nothing is lost unseen.
 */
import { entriesOf, addressLines } from './entries.js'
import { cut } from './text.js'
import { MAX_NOTE_LENGTH, newAboutKey } from './about.js'
import { isContactCard } from '#lib/identity/temporary.js'
import { devicesOf } from '#lib/network/devices.js'

const normal = (value) => (typeof value === 'string' ? value.trim().replace(/\s+/g, ' ').toLowerCase() : '')

/** the full name, for comparing: both parts, or nothing */
function fullName(card) {
    const { firstName, lastName } = entriesOf(card)
    const first = normal(firstName)
    const last = normal(lastName)
    return first && last ? `${first} ${last}` : ''
}

const emailsOf = (card) => new Set(entriesOf(card).emails.map((email) => normal(email.value)).filter(Boolean))

/** whether two cards are likely one person's: an email in common, or the same full name */
export function samePerson(a, b) {
    const emails = emailsOf(a)
    if ([...emailsOf(b)].some((email) => emails.has(email))) return true
    const name = fullName(a)
    return name !== '' && name === fullName(b)
}

/**
 * A link of ours came back from a second DID. Whether that is likely the person who used it
 * first, in another browser or tab: unless both carry a name, and the names differ. A request
 * that comes as the link opens carries no name yet, and the first DID may have sent no card;
 * then it is taken for the same person, as before. A link may be used by several people
 * (#163): somebody under another name is not merged unless we say so.
 *
 * @param {string | undefined} earlierName the name on the card of the DID that came first
 * @param {{ firstName?: string, lastName?: string } | undefined} from the name the new request carries
 */
export function likelyCameBefore(earlierName, from) {
    const earlier = normal(earlierName)
    const name = normal([from?.firstName, from?.lastName].filter((part) => typeof part === 'string' && part.trim()).join(' '))
    return !earlier || !name || earlier === name
}

/**
 * The other contacts that are likely the person whose DID is `did`.
 *
 * @param {Array<Record<string, any>>} cards the cards our book shows
 * @param {string} did
 * @param {string | undefined} me our DID
 * @returns {Array<Record<string, any>>}
 */
export function duplicatesOf(cards, did, me) {
    const contacts = (cards ?? []).filter((card) => isContactCard(card, me))
    const card = contacts.find((it) => it.owner === did)
    if (!card) return []
    return contacts.filter((other) => other.owner !== did && samePerson(card, other))
}

/** when a card's owner was last seen on one of its devices (devices.js), or 0 */
export function lastSeen(card, now = Date.now()) {
    return devicesOf(card, now)[0]?.seenAt ?? 0
}

/** of two cards, the one to keep by default: the one seen last */
export const toKeep = (a, b, now = Date.now()) => (lastSeen(b, now) > lastSeen(a, now) ? b : a)

/**
 * What `card` says that `other` does not: its entries, as lines of text, a country by its
 * name in `locale` (the language on screen).
 *
 * @param {any} card
 * @param {any} other
 * @param {string} [locale]
 * @returns {string[]}
 */
export function onlyOn(card, other, locale = 'en') {
    const a = entriesOf(card)
    const b = entriesOf(other)
    const digits = (value) => value.replace(/[^\d+]/g, '')
    const phones = new Set(b.phones.map((phone) => digits(phone.value)))
    const emails = new Set(b.emails.map((email) => normal(email.value)))
    const addressText = (address) => addressLines(address, locale).join(', ')
    const addresses = new Set(b.addresses.map((address) => normal(addressText(address))))
    const profiles = new Set(b.social.map((profile) => `${profile.network} ${normal(profile.handle)}`))
    return [
        ...(a.organization && normal(a.organization) !== normal(b.organization) ? [a.organization] : []),
        ...a.phones.filter((phone) => !phones.has(digits(phone.value))).map((phone) => phone.value),
        ...a.emails.filter((email) => !emails.has(normal(email.value))).map((email) => email.value),
        ...a.addresses.filter((address) => !addresses.has(normal(addressText(address)))).map(addressText),
        ...a.social.filter((profile) => !profiles.has(`${profile.network} ${normal(profile.handle)}`)).map((profile) => profile.handle)
    ]
}

/**
 * Our document about the DID we keep, with what was ours about the other: their circle if
 * the kept one has none, and both notes, the kept one's first, then `carried` (what only
 * the other card said). Undefined when there is nothing to keep.
 *
 * @param {Record<string, any> | undefined} kept our document about the DID we keep (about.js)
 * @param {Record<string, any> | undefined} other our document about the one that goes
 * @param {string} did the DID we keep
 * @param {{ carried?: string, now?: number, key?: () => string }} options
 */
export function mergedAbout(kept, other, did, { carried = '', now = Date.now(), key = newAboutKey } = {}) {
    const notes = [kept?.note, other?.note, carried].map((note) => (typeof note === 'string' ? note.trim() : '')).filter(Boolean)
    const circle = kept?.circle ?? other?.circle
    // the business card they get (business-cards.js) goes along like the circle
    const businessCard = kept?.businessCard ?? other?.businessCard
    if (notes.length === 0 && circle === undefined && businessCard === undefined) return undefined
    const next = { ...kept, _id: kept?._id ?? key(), about: did, changedAt: now }
    if (notes.length > 0) next.note = cut(notes.join('\n\n'), MAX_NOTE_LENGTH)
    if (circle !== undefined) next.circle = circle
    if (businessCard !== undefined) next.businessCard = businessCard
    return next
}
