/**
 * The card in the form, compared with the card it started from: whether there is something
 * to save. Both are taken as they would be saved (business-cards.js cardToStore), so an
 * empty row, a field emptied again or spaces at an end are no change.
 */
import { cardToStore } from './business-cards.js'

/** a value as text, an object's keys in order: the order they were set in says nothing */
const ordered = (value) =>
    Array.isArray(value)
        ? value.map(ordered)
        : value !== null && typeof value === 'object'
          ? Object.fromEntries(
                Object.keys(value)
                    .sort()
                    .map((key) => [key, ordered(value[key])])
            )
          : value

/**
 * What a form's card comes to when saved, as one text: two cards with the same text save
 * the same. Never throws: a card that cannot be read is its own text.
 *
 * @param {unknown} card the form's card
 * @returns {string}
 */
export function draftKey(card) {
    try {
        return JSON.stringify(ordered(cardToStore(card ?? {})))
    } catch {
        return `unreadable:${JSON.stringify(card) ?? ''}`
    }
}

/** what names the card a form holds: its `_id`, or what stands for a new one, our own or a contact's */
export const formIdOf = (card) => card?._id || (card?.own ? 'new-own' : 'new')

/**
 * Whether the form's card differs from the one it started from.
 *
 * @param {unknown} card the form's card now
 * @param {string | undefined} baseline draftKey of the card the form started from
 */
export const isChanged = (card, baseline) => baseline !== undefined && draftKey(card) !== baseline

/**
 * What a form starts from (stores.js formBaseline): what names its card, its draftKey, and
 * for our own card the card itself as it is saved. Saving puts what the form changed on top
 * of our card as it is then (merge-own-card.js): it may have changed elsewhere meanwhile.
 *
 * @param {any} card the form's card as the form starts on it
 * @returns {{ id: string, key: string, card?: Record<string, any> }}
 */
export function baselineOf(card) {
    const baseline = { id: formIdOf(card), key: draftKey(card) }
    if (!card?.own || !card._id) return baseline
    try {
        return { ...baseline, card: cardToStore(card) }
    } catch {
        return baseline
    }
}

/**
 * Where in the form of our own card a problem shows (business-cards.js problemsOfCard): the
 * part behind its tab, and for one of the other business cards its place among them. The
 * form brings it on screen when saving finds it: a marked field behind another tab is not
 * seen.
 *
 * @param {string} path as problemsOfCard names it: `title`, `phones.1.value`, `alt.ar.firstName`, `businessCards.0.name`
 * @returns {{ tab: 'details' | 'languages' | 'cards', index?: number }}
 */
export function placeOfProblem(path) {
    const [first, second] = String(path).split('.')
    if (first === 'businessCards') return /^\d+$/.test(second ?? '') ? { tab: 'cards', index: Number(second) } : { tab: 'cards' }
    if (first === 'alt') return { tab: 'languages' }
    return { tab: 'details' }
}
