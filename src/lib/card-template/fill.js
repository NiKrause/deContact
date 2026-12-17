/**
 * A template filled with a card (docs/business-card-templates.md, Rendering): every
 * placeholder (fields.js) gets its value, on the reader's device, from the card as the
 * reader's book holds it.
 *
 * - A text placeholder (`text` or `tspan`) shows the value; when it has `tspan`s, as design
 *   tools export text, the first one keeps its position and holds the value, the others go.
 * - `dc-photo` on an `image`: the card's photo, if it may be shown (photo.js isPhoto).
 * - A placeholder without a value goes, and so does a group `dc-if-<field>` whose field has
 *   none: a template cannot show more than the card holds, and shows no sample text.
 * - An element with an id `dc-…` that names no field goes too.
 * - Fitting: a text wider than its box gets a smaller font, down to half its size, then is
 *   cut with "…". The box is `data-dc-width`, else what lies between its anchor and the
 *   template's edges. Widths come from `measure`, which the browser does on a canvas
 *   (render.js) and the tests with a fake.
 * - A value in a right-to-left script (Arabic, Hebrew, …) is set right to left, at the right
 *   edge of its box.
 * - In a group `data-dc-stack`, the texts that are left take the lines of the group in their
 *   order: no gap where a field is empty.
 *
 * Nothing here parses or trusts the template: it gets the cleaned tree (clean.js) and gives
 * back a new one.
 */
import { attributeOf, withAttribute } from './xml.js'
import { placeholderOf, valueOf } from './fields.js'
import { viewBoxOf } from './clean.js'
import { graphemesOf } from '../card/text.js'
import { isPhoto } from '../photo/photo.js'

/** the smallest a text is made to fit, as a share of its size */
export const MIN_FIT = 0.5
/** the margin assumed at a template's edge when a text has no box of its own, as a share of its width */
const EDGE = 0.06

/** a value's first strong character is right to left */
const RTL = /^[^\p{L}]*[\p{Script=Arabic}\p{Script=Hebrew}\p{Script=Syriac}\p{Script=Thaana}\p{Script=Nko}\p{Script=Adlam}]/u

/**
 * @typedef {(text: string, font: { family: string, size: number, weight: string, style: string }) => number} Measure
 *   the width of `text` in that font, in the template's user units
 */

const isElement = (node) => node.type === 'element'

/** a presentation value of an element: its attribute, else its style attribute's property */
function presentationOf(element, name) {
    const attribute = attributeOf(element, name)
    if (attribute !== undefined) return attribute
    const style = attributeOf(element, 'style')
    const match = style && new RegExp(`(?:^|;)\\s*${name}\\s*:\\s*([^;]+)`, 'i').exec(style)
    return match ? match[1].trim() : undefined
}

/** the font of an element: its own, else inherited from the elements around it */
function fontOf(path) {
    const inherited = (name, fallback) => {
        for (let i = path.length - 1; i >= 0; i--) {
            const value = presentationOf(path[i], name)
            if (value !== undefined && value !== 'inherit') return value
        }
        return fallback
    }
    const size = Number.parseFloat(inherited('font-size', '16'))
    return {
        family: inherited('font-family', 'sans-serif'),
        size: Number.isFinite(size) && size > 0 ? size : 16,
        weight: inherited('font-weight', 'normal'),
        style: inherited('font-style', 'normal'),
        anchor: inherited('text-anchor', 'start')
    }
}

/** the box a text fits into: data-dc-width, else from its anchor to the template's edges */
function boxOf(element, font, box) {
    const own = Number.parseFloat(presentationOf(element, 'data-dc-width') ?? '')
    const x = Number.parseFloat(attributeOf(element, 'x') ?? attributeOf(element.children.find(isElement) ?? element, 'x') ?? '0') || 0
    const margin = box.width * EDGE
    const left = box.x + margin
    const right = box.x + box.width - margin
    let width
    if (Number.isFinite(own) && own > 0) width = own
    else if (font.anchor === 'middle') width = 2 * Math.max(0, Math.min(x - left, right - x))
    else if (font.anchor === 'end') width = Math.max(0, x - left)
    else width = Math.max(0, right - x)
    return { x, width }
}

/** the value cut with "…" to fit `width` at `size` */
function cutToFit(value, width, font, size, measure) {
    const graphemes = graphemesOf(value)
    while (graphemes.length > 1 && measure(`${graphemes.join('')}…`, { ...font, size }) > width) graphemes.pop()
    return `${graphemes.join('').trimEnd()}…`
}

/**
 * A text element with `value` in it, fitted into its box.
 *
 * @param {any} element a `text` or `tspan`
 * @param {any[]} path the elements around it, outermost first
 */
function textWith(element, value, path, box, measure) {
    const font = fontOf([...path, element])
    const fit = boxOf(element, font, box)
    let size = font.size
    let shown = value
    if (measure && fit.width > 0) {
        const width = measure(value, font)
        if (width > fit.width) {
            size = Math.max(font.size * MIN_FIT, Math.floor((font.size * fit.width) / width * 100) / 100)
            if (measure(value, { ...font, size }) > fit.width) shown = cutToFit(value, fit.width, font, size, measure)
        }
    }
    const first = element.children.find((child) => isElement(child) && child.name === 'tspan')
    let next = first
        ? { ...element, children: [{ ...first, children: [{ type: 'text', value: shown }] }] }
        : { ...element, children: [{ type: 'text', value: shown }] }
    if (size !== font.size) next = withAttribute(next, 'font-size', String(size))
    next = withAttribute(next, 'data-dc-width', undefined)
    if (RTL.test(shown)) {
        // right to left, at the right edge of its box: with direction rtl, an SVG text's
        // start is its right end. A centred text stays centred.
        next = withAttribute(next, 'direction', 'rtl')
        if (font.anchor !== 'middle') {
            const right = font.anchor === 'end' ? fit.x : fit.x + fit.width
            const x = String(Math.round(right * 100) / 100)
            next = withAttribute(withAttribute(next, 'text-anchor', 'start'), 'x', x)
            if (first) next = { ...next, children: [withAttribute(next.children[0], 'x', x)] }
        }
    }
    return next
}

/**
 * The template filled with the card.
 *
 * @param {any} svg the cleaned template (clean.js cleanSvg)
 * @param {any} card the card as its reader has it
 * @param {{ language?: string, locale?: string, measure?: Measure }} [options] language: one of the card's
 *   other languages for the placeholders without one; locale: the language on screen, for the
 *   name of a country where the card does not say its language; measure: widths for fitting,
 *   none: no fitting
 */
export function fillTemplate(svg, card, { language = '', locale = 'en', measure } = {}) {
    const box = viewBoxOf(svg)
    const fill = (node, path) => {
        if (!isElement(node)) return node
        const placeholder = placeholderOf(attributeOf(node, 'id'))
        if (placeholder) {
            const { field } = placeholder
            const shownLanguage = placeholder.language || language
            if (field.startsWith('if-')) {
                if (!valueOf(field.slice(3), card, shownLanguage, locale)) return undefined
            } else if (field === 'photo') {
                if (node.name !== 'image' || !isPhoto(card?.photo)) return undefined
                return withAttribute(node, 'href', card.photo)
            } else {
                const value = valueOf(field, card, shownLanguage, locale)
                if (!value || (node.name !== 'text' && node.name !== 'tspan')) return undefined
                return textWith(node, value, path, box, measure)
            }
        }
        const children = node.children.map((child) => fill(child, [...path, node])).filter(Boolean)
        if (attributeOf(node, 'data-dc-stack') === undefined) return { ...node, children }
        return withAttribute({ ...node, children: stacked(node.children, children) }, 'data-dc-stack', undefined)
    }
    return fill(svg, [])
}

/** the line of a text: its own y, else that of its first tspan */
const lineOf = (element) => attributeOf(element, 'y') ?? attributeOf(element.children.find(isElement) ?? element, 'y')

/** a text moved to the line `y`, its first tspan with it */
function onLine(element, y) {
    const moved = attributeOf(element, 'y') === undefined ? element : withAttribute(element, 'y', y)
    const index = moved.children.findIndex(isElement)
    if (index < 0 || attributeOf(moved.children[index], 'y') === undefined) return moved
    const children = [...moved.children]
    children[index] = withAttribute(children[index], 'y', y)
    return { ...moved, children }
}

/**
 * The texts of a group `data-dc-stack` after filling: the lines its texts had, in their
 * order, taken by the texts that are left, so that a card without a phone has no gap where
 * the phone would be.
 */
function stacked(before, after) {
    const lines = before.filter((node) => isElement(node) && node.name === 'text').map(lineOf).filter((y) => y !== undefined)
    let line = 0
    return after.map((node) => (isElement(node) && node.name === 'text' && line < lines.length ? onLine(node, lines[line++]) : node))
}
