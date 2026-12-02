/**
 * The circles above the contact list (#100, ContactList.svelte): All, each circle that has
 * contacts, and No circle, each with how many it holds. Choosing one shows its contacts only;
 * the search and the swipe on a contact's page keep to it (contactOrder). Pure functions
 * (circle-filter.spec.js).
 *
 * A contact's circle is in what we keep about them (about.js), by their DID. A contact we keep
 * by hand has none, and is under No circle; so is one in a circle we no longer have.
 */

/** all contacts */
export const ALL = 'all'
/** the contacts in no circle */
export const NONE = ''

/**
 * The circle of a row of the list, '' for none.
 *
 * @param {{ owner?: string }} row
 * @param {Map<string, { circle?: string }>} abouts about.js aboutContacts, by DID
 * @param {{ circles: { id: string }[] }} circles
 */
export function circleOfRow(row, abouts, circles) {
    const circle = typeof row?.owner === 'string' ? abouts?.get(row.owner)?.circle : undefined
    return circle && (circles?.circles ?? []).some((it) => it.id === circle) ? circle : NONE
}

/**
 * What the row of chips shows: All, the circles with contacts in their order, No circle when it
 * has any. Nothing when no contact is in a circle: then there is nothing to choose.
 *
 * @returns {{ id: string, count: number, circle?: { id: string, name?: string } }[]}
 */
export function circleChips(rows, abouts, circles) {
    const counts = new Map()
    for (const row of rows ?? []) {
        const circle = circleOfRow(row, abouts, circles)
        counts.set(circle, (counts.get(circle) ?? 0) + 1)
    }
    const inCircles = (circles?.circles ?? []).filter((circle) => counts.get(circle.id) > 0)
    if (inCircles.length === 0) return []
    return [
        { id: ALL, count: rows.length },
        ...inCircles.map((circle) => ({ id: circle.id, count: counts.get(circle.id), circle })),
        ...(counts.get(NONE) > 0 ? [{ id: NONE, count: counts.get(NONE) }] : [])
    ]
}

/**
 * The rows the chosen chip shows. A choice that is no chip any more (its circle emptied or
 * removed) shows all of them.
 *
 * @param {any[]} rows
 * @param {string} chosen ALL, NONE or a circle's id
 */
export function rowsInCircle(rows, chosen, abouts, circles) {
    const chips = circleChips(rows, abouts, circles)
    if (chosen === ALL || !chips.some((chip) => chip.id === chosen)) return rows
    return rows.filter((row) => circleOfRow(row, abouts, circles) === chosen)
}

/** the chip shown as chosen: the choice, or All when it is no chip any more */
export function chosenChip(chips, chosen) {
    return chips.some((chip) => chip.id === chosen) ? chosen : ALL
}
