/**
 * When a card was last changed by its owner: `updatedAt` (milliseconds), written into our own
 * card as it is saved with something changed (operations.js, p2p-operations.js saveOwnCard).
 * It travels with the card, so a contact's page can say "Changed on …" (ContactPage.svelte).
 *
 * - Only what the person changed counts: the lists of our devices and of our relays, which
 *   the app keeps by itself (devices.js, card-relays.js), do not, nor the design collections
 *   we published (published-collections.js) or opened (opened-collections.js), which are not
 *   what the card says.
 * - A card saved as it was keeps its time.
 * - The time is the owner's clock. A card from another app says what it likes: updatedAtOf
 *   takes a number in a plausible range, and nothing else.
 * - When our card reached a contact's device is that device's business (card-times.js).
 */

/** what the app keeps on a card by itself */
export const NOT_BY_THE_PERSON = ['updatedAt', 'devices', 'relays', 'collections', 'openedCollections']
/** before deContact had cards: no card was changed then */
const EARLIEST = Date.UTC(2023, 0, 1)
/** how far ahead of ours an owner's clock may be */
const CLOCK_SLACK_MS = 24 * 60 * 60 * 1000

const contentOf = (card) =>
    JSON.stringify(
        Object.entries(card ?? {})
            .filter(([field, value]) => !NOT_BY_THE_PERSON.includes(field) && value !== undefined)
            .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    )

/**
 * Our card as it is saved: with the time of this change, or, saved as it was, with the time
 * it had (none for a card from before this).
 *
 * @param {object} next the card to save
 * @param {object | undefined} previous our card as the book holds it
 * @param {number} [now]
 */
export function stamped(next, previous, now = Date.now()) {
    // eslint-disable-next-line no-unused-vars
    const { updatedAt: _typed, ...card } = next
    if (previous && contentOf(card) === contentOf(previous)) {
        return previous.updatedAt === undefined ? card : { ...card, updatedAt: previous.updatedAt }
    }
    return { ...card, updatedAt: now }
}

/**
 * When a card says it was changed, if it says so plausibly.
 *
 * @param {any} card
 * @param {number} [now]
 * @returns {number | undefined} milliseconds
 */
export function updatedAtOf(card, now = Date.now()) {
    const at = card?.updatedAt
    if (typeof at !== 'number' || !Number.isFinite(at)) return undefined
    return at >= EARLIEST && at <= now + CLOCK_SLACK_MS ? at : undefined
}
