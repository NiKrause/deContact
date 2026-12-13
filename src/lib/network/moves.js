/**
 * Contacts from before #273 move: their card, which lies in our book under their own DID,
 * goes under the DID they have in our book alone (identity/pairwise.js), and ours in theirs.
 *
 * Nothing new is sent for it. Our card in a contact's book is sealed to them and written
 * by us: it carries, as `invites`, our invitation for the DID they have in our book. Their
 * app reads it there, writes their card into our book as that DID and takes the old one out.
 * Their new card carries their invitation for us, and our app does the same in their book.
 *
 * - Only somebody whose card lies in our book already gets the offer: it gives them nothing
 *   they do not have, a place for their own card in our book.
 * - An app from before #273 does not know the field and leaves it alone. The move happens
 *   once both apps know it, in whatever order they were updated.
 * - The entries written before stay in the book's history, as every entry does (#85): the
 *   move is about what is written from then on.
 *
 * What is here decides; lib/network/p2p-operations.js writes.
 */
import { contactKey, verifyInvitation } from '@le-space/orbitdb-access-controller-decontact'

const CONTACT = contactKey('')
const isContactCard = ({ key, value }) => typeof key === 'string' && key.startsWith(CONTACT) && typeof value?.owner === 'string'
/** what we wrote ourselves under a contact's key: the place for their card, or a copy from a link's mailbox */
const isOurPlace = (value) => (value?.firstName === 'invited' && value?.lastName === value?.owner) || value?.snapshot === true
/** a card its contact wrote under their own DID, as before #273 */
const isBefore = (record) => isContactCard(record) && record.key === contactKey(record.value.owner) && !isOurPlace(record.value)
/** a card its contact wrote under the DID they have in our book alone: sealed-book.js says so with `as` */
const isMoved = (record) => isContactCard(record) && typeof record.value.as === 'string' && !isOurPlace(record.value)

/**
 * Our book without the cards that moved: while a contact's card lies under both DIDs, the
 * one under the DID for our book counts, and the other is on its way out.
 *
 * @param {{ key: string, value: any }[]} records as our book lists them, opened
 * @returns {{ visible: { key: string, value: any }[], left: string[] }} left: the keys left out
 */
export function withoutMoved(records) {
    const moved = new Set(records.filter(isMoved).map((record) => record.value.owner))
    const left = []
    const visible = records.filter((record) => {
        if (!isBefore(record) || !moved.has(record.value.owner)) return true
        left.push(record.key)
        return false
    })
    return { visible, left }
}

/**
 * The contacts whose card still lies under their own DID in our book.
 *
 * @param {{ key: string, value: any }[]} records our book, opened, without revoked and moved cards
 * @param {string} me our DID
 * @returns {Set<string>}
 */
export function contactsBefore(records, me) {
    return new Set(records.filter((record) => isBefore(record) && record.value.owner !== me).map((record) => record.value.owner))
}

/**
 * The offers our contacts' cards carry: for each, their invitation for the DID we have in
 * their book alone. One that is not theirs, or for another DID, is none.
 *
 * @param {{ key: string, value: any }[]} records our book, opened
 * @param {{ me: string, ourDidIn: (owner: string) => Promise<string | undefined>, checked?: Map<string, boolean> }} options
 *   checked: what was found before, by contact and signature: our book is read often, and a
 *   signature need not be checked each time
 * @returns {Promise<Map<string, object>>} contact's DID → their invitation
 */
export async function offersIn(records, { me, ourDidIn, checked = new Map() }) {
    const offers = new Map()
    for (const record of records) {
        if (!isContactCard(record) || isOurPlace(record.value)) continue
        const { owner, invites } = record.value
        if (owner === me || invites === null || typeof invites !== 'object') continue
        const there = await ourDidIn(owner)
        if (!there) continue
        const which = `${owner}\n${there}\n${invites.sig}`
        if (!checked.has(which)) checked.set(which, await verifyInvitation(invites, { owner, invitee: there }))
        if (checked.get(which)) offers.set(owner, invites)
    }
    return offers
}

/**
 * What to do with our card in a contact's book, once they offered the move.
 *
 * @param {{ before: boolean, moved: boolean, removed?: boolean, withheld?: boolean }} state
 *   before: our card lies there under our own DID; moved: it lies there under the DID we have
 *   in that book; removed: its owner removed us; withheld: we stopped sharing with them
 * @returns {'move' | 'clear' | 'done' | 'leave'} move: write it under the new DID, then take
 *   the old one out; clear: only the old one is left to take out; done: nothing is left to do;
 *   leave: not now - our card is not there, or is not to go there
 */
export function moveStep({ before, moved, removed = false, withheld = false }) {
    if (moved) return before ? 'clear' : 'done'
    if (!before || removed || withheld) return 'leave'
    return 'move'
}

/**
 * The contacts this device offered the move: once each, so that our card is not written
 * into the book of somebody with an older app again and again.
 *
 * @param {{ getItem: (key: string) => string | null, setItem: (key: string, value: string) => void }} storage e.g. localStorage
 */
export function createMovesOffered(storage, key = 'decontact.moves-offered.v1') {
    let unsaved
    const load = () => {
        if (unsaved) return unsaved
        try {
            const kept = JSON.parse(storage.getItem(key) ?? '[]')
            return new Set(Array.isArray(kept) ? kept.filter((did) => typeof did === 'string') : [])
        } catch {
            return new Set()
        }
    }
    return {
        has: (did) => load().has(did),
        add(did) {
            const offered = load()
            offered.add(did)
            try {
                storage.setItem(key, JSON.stringify([...offered]))
                unsaved = undefined
            } catch {
                // a storage that takes nothing: remembered for this page's life
                unsaved = offered
            }
        }
    }
}
