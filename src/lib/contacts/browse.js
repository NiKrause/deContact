/**
 * Leafing through the address book on a contact's page: a swipe to the left goes to the next
 * contact, one to the right to the one before, in the order the list shows (its search
 * included). The arrow keys do the same. Pure functions (browse.spec.js); +page.svelte
 * listens.
 */

/** how far a finger has to go sideways, in CSS pixels, for a swipe */
export const SWIPE_MIN_PX = 60
/** how much more sideways than up or down: a scroll stays a scroll */
export const SWIPE_SLOPE = 1.5
/** how quickly: a slow drag is someone reading, or selecting text */
export const SWIPE_MAX_MS = 800

/**
 * What a movement of a finger was.
 *
 * @param {{ dx: number, dy: number, ms: number }} move from where it touched to where it let go
 * @returns {1 | -1 | 0} 1: to the next contact (the finger went left), -1: to the one before, 0: no swipe
 */
export function swipeOf({ dx, dy, ms }) {
    if (!Number.isFinite(dx) || !Number.isFinite(dy) || !(ms <= SWIPE_MAX_MS)) return 0
    if (Math.abs(dx) < SWIPE_MIN_PX || Math.abs(dx) < SWIPE_SLOPE * Math.abs(dy)) return 0
    return dx < 0 ? 1 : -1
}

/**
 * The contact `step` places from `id` in `order`; none past either end.
 *
 * @param {string[]} order the ids as the list shows them
 * @param {string | undefined} id the contact open now
 * @param {1 | -1} step
 * @returns {string | undefined}
 */
export function neighbourOf(order, id, step) {
    const at = order.indexOf(id)
    if (at === -1) return undefined
    return order[at + step]
}
