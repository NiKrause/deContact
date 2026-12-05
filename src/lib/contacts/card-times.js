/**
 * When a contact's card arrived on this device, or last changed here (ContactPage.svelte:
 * "Arrived here on …"). OrbitDB orders entries, it does not date them, so this device notes
 * the time itself, each time it looks at its book (p2p-operations.js, after every reload of
 * the list). It is what this device saw: another of our devices may have got the card earlier.
 *
 * - The first look on a device only learns the cards that are there: when they came is not
 *   known, and nothing is made up.
 * - After that, a card that is new, or differs from the one noted, arrived now.
 * - What the owner's app keeps on the card by itself, their devices (devices.js) and their
 *   relays (network/card-relays.js), is no change.
 *   Nor are designs they offer us (card/design-offer.js).
 * - Our own card, a contact kept by hand, a placeholder and a "request canceled" are no
 *   contact's card.
 *
 * Kept in deviceStorage (held-storage.js), per identity, as a short fingerprint and the time.
 */
import { isCardOf } from '../network/link-outcomes.js'

export const CARD_TIMES_KEY = 'decontact.card-times.v1'

/** a short fingerprint of a text: enough to tell a changed card from the one before (cyrb53) */
function fingerprintOf(text) {
    let a = 0xdeadbeef
    let b = 0x41c6ce57
    for (let i = 0; i < text.length; i++) {
        const code = text.charCodeAt(i)
        a = Math.imul(a ^ code, 2654435761)
        b = Math.imul(b ^ code, 1597334677)
    }
    a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909)
    b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909)
    return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36)
}

/**
 * The card as far as its owner made it: without the devices and relays their app lists by itself, and
 * without designs they offer us (card/design-offer.js), which are for us and no change of
 * their card.
 */
function printOf(card) {
    // eslint-disable-next-line no-unused-vars
    const { devices: _devices, relays: _relays, designs: _designs, ...content } = card
    return fingerprintOf(JSON.stringify(content))
}

const isRecord = (value) => value !== null && typeof value === 'object' && !Array.isArray(value)

/**
 * @param {Pick<Storage, 'getItem' | 'setItem'>} storage
 * @param {string} [key]
 */
export function createCardTimes(storage, key = CARD_TIMES_KEY) {
    const readAll = () => {
        try {
            const all = JSON.parse(storage.getItem(key) ?? '{}')
            return isRecord(all) ? all : {}
        } catch {
            return {}
        }
    }
    return {
        /**
         * Looks at our book: notes what is new or changed, and answers when each contact's card
         * arrived here, as far as this device knows.
         *
         * @param {any[]} cards the documents of our book
         * @param {{ me?: string, now?: number }} options me: our DID
         * @returns {Map<string, number>} the contact's DID → milliseconds
         */
        look(cards, { me, now = Date.now() } = {}) {
            if (!me) return new Map()
            const all = readAll()
            const first = !isRecord(all[me])
            const noted = first ? {} : all[me]
            let changed = first
            for (const card of cards ?? []) {
                const did = card?.owner
                if (typeof did !== 'string' || did === me || !isCardOf(card, did)) continue
                const print = printOf(card)
                const before = noted[did]
                if (isRecord(before) && before.print === print) continue
                noted[did] = first ? { print } : { print, at: now }
                changed = true
            }
            if (changed) {
                try {
                    storage.setItem(key, JSON.stringify({ ...all, [me]: noted }))
                } catch {
                    // not kept: the times hold until the page closes at best
                }
            }
            const times = new Map()
            for (const [did, note] of Object.entries(noted)) {
                if (isRecord(note) && typeof note.at === 'number' && Number.isFinite(note.at)) times.set(did, note.at)
            }
            return times
        }
    }
}
