/**
 * A card's fonts in the page too, for measuring (card-template/fill.js): the canvas measures
 * with the fonts the document knows, and a card's own font is only in its SVG. Each font is
 * added once, from its embedded bytes (a FontFace from data: nothing is fetched).
 */
const added = new Set()

/** a short key of a font: its family and the end of its data, which differs between cuts */
const keyOf = ({ family, data }) => `${family}\n${data.length}\n${data.slice(-48)}`

/**
 * @param {{ family: string, data: string }[]} fonts
 * @returns {Promise<boolean>} whether a font was added: measure again
 */
export async function addDocumentFonts(fonts) {
    if (typeof FontFace !== 'function' || typeof document === 'undefined') return false
    let changed = false
    for (const font of fonts ?? []) {
        const key = keyOf(font)
        if (added.has(key)) continue
        added.add(key)
        try {
            const binary = atob(font.data.slice(font.data.indexOf(',') + 1))
            const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0))
            const face = new FontFace(font.family, bytes)
            await face.load()
            document.fonts.add(face)
            changed = true
        } catch (error) {
            console.log(`could not add the font ${font.family} for measuring:`, error?.message)
        }
    }
    return changed
}
