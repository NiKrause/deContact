/**
 * A design as it leaves its owner's devices: without what its maker wrote into its
 * placeholders.
 *
 * A design made from a file (import.js) says its maker's own name, numbers and address
 * where the card's fields go: that is how its texts were found (bindByValue), and the file
 * stays as it was drawn. Filled, none of it shows: every placeholder takes the reader's
 * copy of the card, or goes. But the text is still in the design, and the design travels
 * with the card to every contact, whatever their circle shows, into a set of designs and
 * into a public collection. So before it goes anywhere, each placeholder says its field's
 * name instead ("fn", "tel-mobile"), and a photo placeholder shows one clear pixel.
 *
 * Fixed text, what no field is bound to, stays: the maker meant it for everybody.
 */
import { attributeOf, serializeXml, withAttribute } from './xml.js'
import { cleanSvg } from './clean.js'
import { placeholderOf } from './fields.js'

/** one clear pixel (PNG): what a photo placeholder shows in a design that carries nobody's photo */
export const NO_PHOTO = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=='

const isElement = (node) => node?.type === 'element'

/** the element with every text in it saying `text`: its tspans stay where they are */
function saying(node, text) {
    if (node.type === 'text') return node.value.trim() ? { ...node, value: text } : node
    return isElement(node) ? { ...node, children: node.children.map((child) => saying(child, text)) } : node
}

function neutral(node) {
    if (!isElement(node)) return node
    const placeholder = placeholderOf(attributeOf(node, 'id'))
    // "if-…" only decides whether what is in it shows: its own texts are looked at below
    if (placeholder && !placeholder.field.startsWith('if-')) {
        if (placeholder.field === 'photo') return attributeOf(node, 'href') === undefined ? node : withAttribute(node, 'href', NO_PHOTO)
        if (node.name === 'text' || node.name === 'tspan') return saying(node, placeholder.field)
    }
    return { ...node, children: node.children.map(neutral) }
}

/** the last designs made neutral, by their text: a card is written for every contact with the same design */
const done = new Map()

/**
 * @param {string} svg a design (a variant of a template of one's own)
 * @returns {string} the design without its maker's values; as it is when it cannot be read
 */
export function withoutValues(svg) {
    if (typeof svg !== 'string') return svg
    const known = done.get(svg)
    if (known !== undefined) return known
    let out = svg
    try {
        const tree = cleanSvg(svg)
        const next = neutral(tree)
        // a design without a value in it stays the very text it was: nothing changes for who has it
        if (serializeXml(next) !== serializeXml(tree)) out = serializeXml(next)
    } catch {
        // no design: whoever renders it says so (render.js)
    }
    if (done.size >= 16) done.delete(done.keys().next().value)
    done.set(svg, out)
    return out
}

/**
 * A template as it goes to somebody else: each variant of one's own without its maker's
 * values. One of the app's own designs, and a card without a template, stay as they are.
 *
 * @template T
 * @param {T} template
 * @returns {T}
 */
export function templateWithoutValues(template) {
    const variants = /** @type {any} */ (template)?.variants
    if (!Array.isArray(variants)) return template
    const next = variants.map(withoutValues)
    return next.every((variant, i) => variant === variants[i]) ? template : { ...template, variants: next }
}
