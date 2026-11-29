/**
 * Contacts whose card arrived in our book (#99): the person learns it at once, whatever
 * brought the card. Without app state (arrivals.spec.js): p2p-operations.js looks after
 * every reload of the list, the notices listen (ExchangeNotices.svelte).
 *
 * - The first look only learns who is there: opening the book tells nobody anything.
 * - A card is news once: a contact who changes their card is no arrival, one removed and
 *   back again is.
 * - Our own card, a placeholder of ours and an answer of "request canceled" are no contact.
 * - A card the code we showed waits for is left to link-outcomes.js, whose 'complete'
 *   says the same: no second notice for one card.
 */
import { isCardOf, nameOf } from './link-outcomes.js'

/** @typedef {{ kind: 'arrived', did: string, name?: string, id?: string }} ArrivalEvent */

export function createArrivals() {
    /** the contacts whose card our book held at the last look; null before the first */
    let known = null
    /** @type {Set<(event: ArrivalEvent) => void>} */
    const listeners = new Set()

    const emit = (event) => {
        for (const listener of listeners) {
            try {
                listener(event)
            } catch (error) {
                console.log(`a listener of ${event.kind} failed:`, error?.message)
            }
        }
        return event
    }

    return {
        /** @param {(event: ArrivalEvent) => void} listener @returns {() => void} unsubscribes */
        subscribe(listener) {
            listeners.add(listener)
            return () => listeners.delete(listener)
        },
        /**
         * Our book as it is now (its cards with their `id`): 'arrived' for each contact whose
         * card was not there at the last look.
         *
         * @param {Array<any>} cards
         * @param {{ me?: string, toldElsewhere?: (did: string) => boolean }} options
         *   me: our DID; toldElsewhere: whether another notice says it (a code we showed)
         * @returns {ArrivalEvent[]}
         */
        look(cards, { me, toldElsewhere = () => false } = {}) {
            const contacts = new Map()
            for (const card of cards ?? []) {
                const did = card?.owner
                if (typeof did !== 'string' || did === me || contacts.has(did) || !isCardOf(card, did)) continue
                contacts.set(did, card)
            }
            const before = known
            known = new Set(contacts.keys())
            if (before === null) return []
            const events = []
            for (const [did, card] of contacts) {
                if (before.has(did) || toldElsewhere(did)) continue
                events.push({ kind: 'arrived', did, name: nameOf(card) || undefined, id: card.id ?? card._id })
            }
            return events.map(emit)
        },
        /** another book: its first look learns who is there again */
        forget() {
            known = null
        }
    }
}
