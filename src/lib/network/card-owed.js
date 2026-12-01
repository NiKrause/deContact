/**
 * The books we still owe our card: a change of our own card that is not in a contact's book
 * yet. A small store and one rule, without app state (card-owed.spec.js); p2p-operations.js
 * writes (writeMyCardIntoFollowedBooks) and tries again (retryOwedCard).
 *
 * A change of our card is written once into the book of every contact. That did not always
 * work at that moment: our copy of their book did not hold our card yet, with the invitation
 * that lets us write there, and no relay answered (a device that started with nothing); the
 * book could not be opened; the write failed; the app was closed before it came to that
 * book. Nothing remembered it, and the contact kept the old card until we changed ours again.
 *
 * Whether a book holds our card as it is now cannot be read from the book. Our card there is
 * sealed to the book's owner, with a fresh key each time (lib/encryption/cards.js): we can
 * neither open it nor compare it with what we would write. So the device that makes the
 * change remembers which books it still owes it:
 *
 * - `owe`: every book the change is to go into, before the first try.
 * - `settle`: the card is in our copy of the book, from where it reaches its owner as every
 *   entry does; or it is not to go there (`owedStep`).
 * - Each change has a number, and a try settles only the change it saw: a card written while
 *   a later change came leaves the book owed.
 *
 * Kept in localStorage (in memory while the identity is temporary, held-storage.js): the
 * addresses of contacts' books, which the names of this browser's IndexedDB databases say
 * too, and nothing of the card. It is this device's memory: another device of ours does not
 * know what this one owes.
 */

const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value)
const isNumber = (value) => Number.isSafeInteger(value) && value > 0

/** the longest an address may be: an OrbitDB address has 58 characters */
const MAX_ADDRESS_LENGTH = 128
/** a contact's card names their book, in their words: only what can be an address is kept */
const isAddress = (address) => typeof address === 'string' && address.startsWith('/orbitdb/') && address.length <= MAX_ADDRESS_LENGTH

/**
 * What to do about our card in a book we owe it, from what our copy of the book shows.
 *
 * @param {{ removed?: boolean, withheld?: boolean, invitation?: unknown, relayAnswered?: boolean }} state
 *   removed: its owner removed us (revocations.js); withheld: we stopped sharing with them
 *   (about.js); invitation: the one our card there carries; relayAnswered: a relay told what
 *   it holds of the book (relay-heads.js catchUp)
 * @returns {'write' | 'leave' | 'wait'} write: now; leave: our card is not to go there, and
 *   nothing is owed; wait: it cannot be written yet, and stays owed
 */
export function owedStep({ removed = false, withheld = false, invitation, relayAnswered = false }) {
    // both are left alone, whatever we changed: sharing again writes the card as it is then
    if (removed || withheld) return 'leave'
    if (invitation) return 'write'
    // a relay holds the book, and our card is not in it: we were never invited
    return relayAnswered ? 'leave' : 'wait'
}

/**
 * The books this device still owes our card, by address.
 *
 * @param {{ getItem: (key: string) => string | null, setItem: (key: string, value: string) => void }} storage e.g. localStorage
 */
export function createOwedCards(storage, key = 'decontact.card-owed.v1') {
    /** what `storage` did not take (full, or refused): held for this page's life */
    let unsaved
    const load = () => {
        if (unsaved) return unsaved
        try {
            const kept = JSON.parse(storage.getItem(key) ?? '{}')
            const books = new Map(Object.entries(isObject(kept?.books) ? kept.books : {}).filter(([address, change]) => isAddress(address) && isNumber(change)))
            // never below a change a book is owed: a later change must get a number of its own
            return { changes: Math.max(isNumber(kept?.changes) ? kept.changes : 0, ...books.values()), books }
        } catch {
            return { changes: 0, books: new Map() }
        }
    }
    const save = (state) => {
        try {
            storage.setItem(key, JSON.stringify({ changes: state.changes, books: Object.fromEntries(state.books) }))
            unsaved = undefined
        } catch {
            // a change of the card must not fail on this: it is remembered while the page lives
            unsaved = state
        }
    }
    return {
        /**
         * A change of our card is to go into these books: remembered before the first try.
         *
         * @param {unknown[]} addresses
         * @returns {number} the number of this change: what `settle` is told
         */
        owe(addresses) {
            const state = load()
            const owed = [...new Set(addresses)].filter(isAddress)
            if (owed.length === 0) return state.changes
            state.changes += 1
            for (const address of owed) state.books.set(address, state.changes)
            save(state)
            return state.changes
        },
        /** the number of the latest change `address` is owed; undefined: nothing */
        of(address) {
            return load().books.get(address)
        },
        /**
         * Nothing more is owed to `address`: our card is in our copy of it, or is not to go
         * there. Only for the change the try saw.
         *
         * @param {string} address
         * @param {number | undefined} seen what `owe` or `of` said before the card was read
         * @returns {boolean} whether it was owed that change, and is owed nothing now
         */
        settle(address, seen) {
            const state = load()
            if (seen === undefined || state.books.get(address) !== seen) return false
            state.books.delete(address)
            save(state)
            return true
        },
        /** only these books are followed still: no other is owed anything */
        keep(addresses) {
            const state = load()
            const followed = new Set(addresses)
            const gone = [...state.books.keys()].filter((address) => !followed.has(address))
            if (gone.length === 0) return
            for (const address of gone) state.books.delete(address)
            save(state)
        },
        /** the books owed a change */
        all() {
            return [...load().books.keys()]
        }
    }
}
