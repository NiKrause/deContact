/**
 * The circle this device's codes are for: the one chosen last on the start screen, per
 * identity, so that at a conference it is chosen once and not for every code. '' is the
 * whole card. Until one was chosen, the default for a new code from Settings stands
 * (circles.js `defaultCircle`). Kept in deviceStorage (held-storage.js): while the identity
 * is temporary, in memory only.
 *
 * Each business card keeps its own (CARD_CIRCLES_KEY): the circle chosen while that card was
 * on the start screen. Showing another card there makes its circle the one the codes are
 * for (circleForCard), so a card for work and a private one each come with their circle.
 */
import { writable } from 'svelte/store'

export const ACTIVE_CIRCLE_KEY = 'decontact.active-circle.v1'
/** per identity, the circle chosen for each business card: { [did]: { [card id, '' the main one]: circle id } } */
export const CARD_CIRCLES_KEY = 'decontact.card-circles.v1'

/** goes up with each change, for views that read the choice (Exchange.svelte, QRCodeModal.svelte) */
export const activeCircleChanged = writable(0)

const isRecord = (value) => value !== null && typeof value === 'object' && !Array.isArray(value)

/**
 * @param {Pick<Storage, 'getItem'>} storage
 * @param {string} [key]
 */
function allOf(storage, key = ACTIVE_CIRCLE_KEY) {
    try {
        const all = JSON.parse(storage.getItem(key) ?? '{}')
        return isRecord(all) ? all : {}
    } catch {
        return {}
    }
}

/** a circle's id if `circles` still has it ('' is the whole card, always there), else undefined */
const stillThere = (id, circles) =>
    typeof id !== 'string' || (id !== '' && circles && !circles.circles?.some((circle) => circle?.id === id)) ? undefined : id

/**
 * The circle `did` chose last on this device.
 *
 * @param {Pick<Storage, 'getItem'>} storage
 * @param {string | undefined} did
 * @param {{ circles: { id: string }[] } | undefined} [circles] the identity's circles now: a
 *   choice of one that is gone counts as none
 * @returns {string | undefined} its id, '' for the whole card, undefined when none was chosen
 */
export function activeCircleOf(storage, did, circles) {
    if (!did) return undefined
    return stillThere(allOf(storage)[did], circles)
}

/**
 * The circle a new code is for: the one chosen last here, else the default from Settings.
 *
 * @param {Pick<Storage, 'getItem'>} storage
 * @param {string | undefined} did
 * @param {{ circles: { id: string }[], defaultCircle: string } | undefined} circles
 * @returns {string} a circle's id, or '' for the whole card
 */
export const circleForCode = (storage, did, circles) => activeCircleOf(storage, did, circles) ?? circles?.defaultCircle ?? ''

/**
 * Remembers `id` ('' the whole card) as the circle `did`'s codes are for on this device.
 *
 * @param {Pick<Storage, 'getItem' | 'setItem'>} storage
 * @param {string | undefined} did
 * @param {string} id
 */
export function keepActiveCircle(storage, did, id) {
    if (!did || typeof id !== 'string') return
    const all = allOf(storage)
    if (all[did] === id) return
    all[did] = id
    storage.setItem(ACTIVE_CIRCLE_KEY, JSON.stringify(all))
    activeCircleChanged.update((n) => n + 1)
}

/**
 * The circle `did` chose while the business card `card` was on the start screen.
 *
 * @param {Pick<Storage, 'getItem'>} storage
 * @param {string | undefined} did
 * @param {string} card the business card's id, '' for the main one
 * @param {{ circles: { id: string }[] } | undefined} [circles] the identity's circles now: a
 *   choice of one that is gone counts as none
 * @returns {string | undefined} its id, '' for the whole card, undefined when none was chosen
 */
export function circleOfCard(storage, did, card, circles) {
    if (!did || typeof card !== 'string') return undefined
    const ofCards = allOf(storage, CARD_CIRCLES_KEY)[did]
    return isRecord(ofCards) && Object.hasOwn(ofCards, card) ? stillThere(ofCards[card], circles) : undefined
}

/**
 * The circle the codes are for once `card` is shown: the one chosen for it here; else the
 * circle that gives this card to its members (circles.js `businessCard`), the first of
 * them; else the default for a new code from Settings.
 *
 * @param {Pick<Storage, 'getItem'>} storage
 * @param {string | undefined} did
 * @param {string} card the business card's id, '' for the main one
 * @param {{ circles: { id: string, businessCard?: string }[], defaultCircle: string } | undefined} circles
 * @returns {string} a circle's id, or '' for the whole card
 */
export function circleForCard(storage, did, card, circles) {
    const chosen = circleOfCard(storage, did, card, circles)
    if (chosen !== undefined) return chosen
    const giving = card ? circles?.circles?.find((circle) => circle?.businessCard === card) : undefined
    return giving?.id ?? circles?.defaultCircle ?? ''
}

/**
 * Remembers `id` ('' the whole card) as the circle `did` chose for the business card `card`.
 *
 * @param {Pick<Storage, 'getItem' | 'setItem'>} storage
 * @param {string | undefined} did
 * @param {string} card the business card's id, '' for the main one
 * @param {string} id
 */
export function keepCircleOfCard(storage, did, card, id) {
    if (!did || typeof card !== 'string' || typeof id !== 'string') return
    const all = allOf(storage, CARD_CIRCLES_KEY)
    const ofCards = isRecord(all[did]) ? all[did] : {}
    if (Object.hasOwn(ofCards, card) && ofCards[card] === id) return
    all[did] = { ...ofCards, [card]: id }
    storage.setItem(CARD_CIRCLES_KEY, JSON.stringify(all))
}
