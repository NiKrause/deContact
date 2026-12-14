/**
 * Business cards an earlier version of our own card had and the card has no more.
 *
 * Our card is one document: a save from a form that held an older copy, or from another
 * device, replaces every business card in it. The book's log keeps every version, so what
 * was replaced can be brought back. A business card removed on purpose is offered too: the
 * person decides.
 */
import { businessCardsOf } from './business-cards.js'
import { updatedAtOf } from './updated.js'

/**
 * @param {Array<Record<string, any>>} versions our own card as it was saved, newest first
 * @param {Record<string, any> | undefined} current our card now, or the form's copy of it
 * @returns {{ businessCard: ReturnType<typeof businessCardsOf>[number], at: number | undefined }[]}
 *   each business card once, as its newest version had it, newest first; `at` is when that
 *   version was saved (updatedAt), if it says
 */
export function earlierBusinessCards(versions, current) {
    const have = new Set(businessCardsOf(current).map((businessCard) => businessCard.id))
    const seen = new Set()
    const earlier = []
    for (const version of Array.isArray(versions) ? versions : []) {
        for (const businessCard of businessCardsOf(version)) {
            if (have.has(businessCard.id) || seen.has(businessCard.id)) continue
            seen.add(businessCard.id)
            earlier.push({ businessCard, at: updatedAtOf(version) })
        }
    }
    return earlier
}
