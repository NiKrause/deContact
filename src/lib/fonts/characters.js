/**
 * The characters a business card shows, for cutting its fonts (harfbuzz.js): every text of the
 * card, of its other business cards and of their other languages, as its readers see them, and
 * the few the renderer adds ("…" when a text is cut). A card shown with a later change needs
 * the font cut again: the owner's app does that whenever the card is saved.
 */

/** what the renderer itself may write: the ellipsis of a cut text, a space, a comma */
const ALWAYS = ' ,…'

/** every string in a value, however deep */
function stringsIn(value, out) {
    if (typeof value === 'string') out.push(value)
    else if (Array.isArray(value)) for (const item of value) stringsIn(item, out)
    else if (value && typeof value === 'object') for (const item of Object.values(value)) stringsIn(item, out)
    return out
}

/**
 * the fields of a card whose text is shown; the rest (ids, keys, devices, photos, templates,
 * a business card's name, which is for its owner only) is not
 */
const SHOWN = ['firstName', 'lastName', 'organization', 'title', 'phones', 'emails', 'addresses', 'social', 'alt']

/**
 * @param {any} card the card as it is saved, with its other business cards
 * @param {string} [extra] text the template itself shows (its fixed words)
 * @returns {number[]} code points, each once, in order
 */
export function codePointsOf(card, extra = '') {
    const texts = [ALWAYS, extra]
    const records = [card, ...(Array.isArray(card?.businessCards) ? card.businessCards : [])]
    for (const record of records) {
        if (!record || typeof record !== 'object') continue
        for (const field of SHOWN) stringsIn(record[field], texts)
    }
    const points = new Set()
    for (const text of texts) for (const char of text.normalize('NFC')) points.add(char.codePointAt(0))
    return [...points].sort((a, b) => a - b)
}
