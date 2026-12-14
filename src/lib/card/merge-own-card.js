/**
 * Our own card is one document: every save replaces all of it. The form edits a copy of the
 * card as it was when the form opened; meanwhile the card can change elsewhere: on another
 * device of ours, or by the app itself (devices.js, card-relays.js, a design taken). Saved
 * as it is, the form's copy would put the older card back over the newer one, and business
 * cards added elsewhere would be gone (earlier-business-cards.js brings such cards back).
 *
 * Saving the form therefore puts what the form changed on top of the card as it is now
 * (operations.js updateContact):
 *
 * - A field the form changed is the form's; one it left as it was is taken as it is now.
 * - Business cards go by their id: one the form changed is the form's, one it left as it
 *   was is taken as it is now (or stays away, if it was removed elsewhere). One the form
 *   added stays, one the form removed stays away, one added elsewhere is kept, after the
 *   form's.
 *
 * All three cards are taken as they are saved (business-cards.js cardToStore).
 */

import { NOT_BY_THE_PERSON } from './updated.js'

const isRecord = (value) => value !== null && typeof value === 'object' && !Array.isArray(value)
const records = (value) => (Array.isArray(value) ? value.filter(isRecord) : [])

/** a value as text, an object's keys in order: the order they were set in says nothing */
const ordered = (value) =>
    Array.isArray(value)
        ? value.map(ordered)
        : isRecord(value)
          ? Object.fromEntries(
                Object.keys(value)
                    .filter((key) => value[key] !== undefined)
                    .sort()
                    .map((key) => [key, ordered(value[key])])
            )
          : value

const same = (a, b) => JSON.stringify(ordered(a)) === JSON.stringify(ordered(b))

const byId = (card) => new Map(records(card?.businessCards).map((businessCard) => [businessCard.id, businessCard]))

/**
 * The form's changes on top of the card as it is now.
 *
 * @param {Record<string, any>} base the card the form started from
 * @param {Record<string, any>} ours the form's card
 * @param {Record<string, any>} now the card as the book holds it now
 * @returns {{ card: Record<string, any>, kept: string[] }} the card to save, and what of the
 *   changes made elsewhere it keeps that the person would see: field names, and
 *   `businessCards.<id>` for business cards. The lists the app keeps by itself (updated.js)
 *   are not named.
 */
export function mergeOwnCard(base, ours, now) {
    const card = {}
    const kept = []
    const fields = new Set([...Object.keys(base ?? {}), ...Object.keys(ours ?? {}), ...Object.keys(now ?? {})])
    fields.delete('businessCards')
    for (const field of fields) {
        const changedHere = !same(ours?.[field], base?.[field])
        const value = changedHere ? ours?.[field] : now?.[field]
        if (value !== undefined) card[field] = value
        if (!changedHere && !same(now?.[field], base?.[field]) && !NOT_BY_THE_PERSON.includes(field)) kept.push(field)
    }

    const before = byId(base)
    const there = byId(now)
    const here = byId(ours)
    const businessCards = []
    for (const [id, businessCard] of here) {
        const was = before.get(id)
        if (!was || !same(businessCard, was)) {
            // added or changed in the form
            businessCards.push(businessCard)
        } else if (there.has(id)) {
            const is = there.get(id)
            businessCards.push(is)
            if (!same(is, was)) kept.push(`businessCards.${id}`)
        } else {
            // removed elsewhere, left as it was in the form
            kept.push(`businessCards.${id}`)
        }
    }
    for (const [id, businessCard] of there) {
        if (before.has(id) || here.has(id)) continue
        businessCards.push(businessCard)
        kept.push(`businessCards.${id}`)
    }
    if (businessCards.length > 0) card.businessCards = businessCards
    return { card, kept }
}
