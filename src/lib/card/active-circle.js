/**
 * The circle this device's codes are for, per identity and per business card: the one chosen
 * on the start screen while that card was shown, so that at a conference it is chosen once
 * and not for every code, and a card for work and a private one each come with their circle.
 * '' is the whole card. Kept in deviceStorage (held-storage.js): while the identity is
 * temporary, in memory only.
 *
 * Two records:
 * - CARD_CIRCLES_KEY: per identity, the circle chosen for each business card. It is what is
 *   read (circleForCode). A card without a choice comes with the circle that gives this card
 *   to its members (circles.js `businessCard`), else with the default for a new code from
 *   Settings (`defaultCircle`).
 * - ACTIVE_CIRCLE_KEY: per identity, the circle chosen last. Before each card kept its own,
 *   it was the only record: until this device wrote a record per card it is read as the
 *   circle of the card shown, and then becomes that card's (adoptActiveCircle). After that
 *   it only follows what is chosen.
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
 * The circle `did` chose last on this device (ACTIVE_CIRCLE_KEY).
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

/** what `did` chose per business card, or undefined while this device keeps no such record */
function cardCirclesOf(storage, did) {
    const ofCards = did ? allOf(storage, CARD_CIRCLES_KEY)[did] : undefined
    return isRecord(ofCards) ? ofCards : undefined
}

/** writes what `did` chose per business card, and tells the readers */
function keepCardCircles(storage, did, ofCards) {
    const all = allOf(storage, CARD_CIRCLES_KEY)
    all[did] = ofCards
    storage.setItem(CARD_CIRCLES_KEY, JSON.stringify(all))
    activeCircleChanged.update((n) => n + 1)
}

/** whether `did` chose a card or a circle on this device before: a record per card is kept */
export const choseHere = (storage, did) => cardCirclesOf(storage, did) !== undefined || activeCircleOf(storage, did) !== undefined

/**
 * The circle `did` chose while the business card `card` was on the start screen. Until this
 * device keeps a record per card, the one circle chosen last counts for whichever card is
 * asked for: it was chosen with the card then shown, which is the one the callers ask for.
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
    const ofCards = cardCirclesOf(storage, did)
    if (!ofCards) return activeCircleOf(storage, did, circles)
    return Object.hasOwn(ofCards, card) ? stillThere(ofCards[card], circles) : undefined
}

/**
 * The circle that gives the business card `card` to its members (circles.js `businessCard`):
 * the default for a new code if it does, else the first of them. The main card is given by
 * none.
 *
 * @param {string} card
 * @param {{ circles: { id: string, businessCard?: string }[], defaultCircle?: string } | undefined} circles
 * @returns {string | undefined}
 */
export function circleGiving(card, circles) {
    if (!card) return undefined
    const giving = (circles?.circles ?? []).filter((circle) => circle?.businessCard === card)
    return (giving.find((circle) => circle.id === circles?.defaultCircle) ?? giving[0])?.id
}

/**
 * The circle a new code is for while the business card `card` is the one shown: the one
 * chosen for it here; else the circle that gives this card; else the default from Settings.
 *
 * @param {Pick<Storage, 'getItem'>} storage
 * @param {string | undefined} did
 * @param {{ circles: { id: string, businessCard?: string }[], defaultCircle: string } | undefined} circles
 * @param {string} [card] the business card's id, '' for the main one
 * @returns {string} a circle's id, or '' for the whole card
 */
export const circleForCode = (storage, did, circles, card = '') =>
    circleOfCard(storage, did, card, circles) ?? circleGiving(card, circles) ?? circles?.defaultCircle ?? ''

/**
 * Before this device kept a circle per card, it kept one: that one becomes the circle of
 * `card`, the business card shown then. From here on the device keeps a record per card,
 * also when it is empty. To call before the card shown or a card's id changes.
 *
 * @param {Pick<Storage, 'getItem' | 'setItem'>} storage
 * @param {string | undefined} did
 * @param {string} card the business card shown now, '' for the main one
 */
export function adoptActiveCircle(storage, did, card) {
    if (!did || typeof card !== 'string' || cardCirclesOf(storage, did)) return
    const chosen = activeCircleOf(storage, did)
    keepCardCircles(storage, did, chosen === undefined ? {} : { [card]: chosen })
}

/**
 * Remembers `id` ('' the whole card) as the circle `did` chose for the business card `card`,
 * which is the one shown: the circle chosen last is this one too.
 *
 * @param {Pick<Storage, 'getItem' | 'setItem'>} storage
 * @param {string | undefined} did
 * @param {string} card the business card's id, '' for the main one
 * @param {string} id
 */
export function keepCircleOfCard(storage, did, card, id) {
    if (!did || typeof card !== 'string' || typeof id !== 'string') return
    // a circle kept before there was one per card was this card's: the new choice replaces it
    const before = cardCirclesOf(storage, did)
    if (!before || before[card] !== id) keepCardCircles(storage, did, { ...before, [card]: id })
    keepActiveCircle(storage, did, id)
}

/**
 * Another business card is shown: the circle chosen last follows it. It is the one chosen
 * for `card`, or none, so that the circle giving this card or the default stands.
 *
 * @param {Pick<Storage, 'getItem' | 'setItem'>} storage
 * @param {string | undefined} did
 * @param {string} card the business card shown now, '' for the main one
 */
export function followCard(storage, did, card) {
    if (!did || typeof card !== 'string') return
    const chosen = cardCirclesOf(storage, did)?.[card]
    if (typeof chosen === 'string') return keepActiveCircle(storage, did, chosen)
    const all = allOf(storage)
    if (!Object.hasOwn(all, did)) return
    delete all[did]
    storage.setItem(ACTIVE_CIRCLE_KEY, JSON.stringify(all))
    activeCircleChanged.update((n) => n + 1)
}

/**
 * The business card `id` became the main one ('') and the former main card got the id
 * `previous` (business-cards.js withMainBusinessCard): their circles go with them.
 *
 * @param {Pick<Storage, 'getItem' | 'setItem'>} storage
 * @param {string | undefined} did
 * @param {string} id
 * @param {string} previous
 */
export function cardBecameMain(storage, did, id, previous) {
    const ofCards = cardCirclesOf(storage, did)
    if (!ofCards || !id || typeof previous !== 'string') return
    const { [id]: ofNewMain, '': ofFormerMain, ...others } = ofCards
    keepCardCircles(storage, did, {
        ...others,
        ...(ofNewMain === undefined ? {} : { '': ofNewMain }),
        ...(ofFormerMain === undefined || !previous ? {} : { [previous]: ofFormerMain })
    })
}

/**
 * Forgets the circles of business cards `did` no longer has: a card made later under the
 * same name starts without one.
 *
 * @param {Pick<Storage, 'getItem' | 'setItem'>} storage
 * @param {string | undefined} did
 * @param {{ id: string }[]} businessCards the identity's business cards now, without the main one
 */
export function forgetCirclesOfCardsGone(storage, did, businessCards) {
    const ofCards = cardCirclesOf(storage, did)
    if (!ofCards) return
    const there = new Set(['', ...businessCards.map((card) => card?.id)])
    const kept = Object.fromEntries(Object.entries(ofCards).filter(([card]) => there.has(card)))
    if (Object.keys(kept).length !== Object.keys(ofCards).length) keepCardCircles(storage, did, kept)
}

/**
 * Remembers `id` ('' the whole card) as the circle `did` chose last on this device.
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
