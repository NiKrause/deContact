/**
 * A card's fonts in the page too, for measuring (card-template/fill.js): the canvas measures
 * with the fonts the document knows, and a card's own font is only in its SVG. Each font is
 * added once, from its embedded bytes (a FontFace from data: nothing is fetched).
 *
 * The card says what its font is called, and the page must not take its word: a font added
 * as "IBM Plex Sans" would draw the app's own text from then on, phone numbers and DIDs
 * with whatever glyphs it brings. So the page knows a card's font under a name of its own
 * (pageFamily) that no card can give and that nothing of the app is set in, and the
 * measure asks for that name (familiesForMeasuring).
 */
const added = new Set()

/** the families added so far, in lower case: a family is compared without regard to case */
const families = new Set()

/** a short key of a font: its family and the end of its data, which differs between cuts */
const keyOf = ({ family, data }) => `${family}\n${data.length}\n${data.slice(-48)}`

/**
 * The page's name of a card's font. A colon is no part of a family a card may name
 * (card/template.js FAMILY), so no card's font is called like another card's page name.
 */
export const pageFamily = (family) => `deContact card font: ${family}`

/** a family as it is named in a list: without its quotes */
const unquoted = (name) => (/^".*"$|^'.*'$/.test(name) ? name.slice(1, -1) : name)

/**
 * A `font-family` list as the measure asks for it: ahead of each family a card's font was
 * added for, that font's name in the page. The list itself stays, for what the card's
 * font has no glyph of.
 *
 * @param {string} list e.g. `"Brand", sans-serif`
 * @returns {string}
 */
export function familiesForMeasuring(list) {
    if (families.size === 0 || typeof list !== 'string') return list
    return list
        .split(',')
        .map((part) => part.trim())
        .map((part) => (families.has(unquoted(part).toLowerCase()) ? `"${pageFamily(unquoted(part))}", ${part}` : part))
        .join(', ')
}

/**
 * @param {{ family: string, data: string }[]} fonts
 * @returns {Promise<boolean>} whether a font was added: measure again
 */
export async function addDocumentFonts(fonts) {
    if (typeof FontFace !== 'function' || typeof document === 'undefined') return false
    let changed = false
    for (const font of fonts ?? []) {
        // a name that would end the quotes it is written in is no family (card/template.js lets none through)
        if (typeof font?.family !== 'string' || /["\\]/.test(font.family)) continue
        const key = keyOf(font)
        if (added.has(key)) continue
        added.add(key)
        try {
            const binary = atob(font.data.slice(font.data.indexOf(',') + 1))
            const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0))
            const face = new FontFace(pageFamily(font.family), bytes)
            await face.load()
            document.fonts.add(face)
            families.add(font.family.toLowerCase())
            changed = true
        } catch (error) {
            console.log(`could not add the font ${font.family} for measuring:`, error?.message)
        }
    }
    return changed
}
