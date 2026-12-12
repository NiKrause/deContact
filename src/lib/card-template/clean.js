/**
 * A business card template, cleaned (docs/business-card-templates.md, Security): a template
 * comes from any app and any design tool, and its owner's contacts render it. Only what an
 * allowlist names stays; everything else goes, whatever it is.
 *
 * - Elements: shapes, paths, text, groups, gradients, clip paths, masks, patterns, a few
 *   filter primitives (shadows, blur), `image` and `use`. Out go `script`, `foreignObject`,
 *   `iframe`, animation, `a`, editors' own elements (`sodipodi:*`, `inkscape:*`), and
 *   everything else.
 * - Attributes: geometry and presentation, `id`, and the template's own `data-dc-*`. Out go
 *   event handlers (`on*`), editors' attributes, and everything else.
 * - References: `href` only to a fragment (`#logo`) or, on `image`, to an embedded PNG,
 *   JPEG, WebP or GIF (`data:image/…;base64,…`); `url(…)` in a value only to a fragment.
 *   An image with another `href` goes with it.
 * - CSS (`style` elements and attributes): no `@import`, no `url(…)` but a fragment or, in an
 *   `@font-face`, an embedded font; no `expression(`, no `javascript:`, no `<`.
 *
 * The template is shown as an image (`<img src="data:image/svg+xml,…">`), where a browser
 * runs no script and loads nothing anyway; the cleaning makes that hold for any other place
 * the template may go to, and keeps it small.
 */
import { TemplateError, attributeOf, parseXml } from './xml.js'

const ELEMENTS = new Set([
    'svg', 'g', 'defs', 'symbol', 'use', 'title', 'desc',
    'rect', 'circle', 'ellipse', 'line', 'polyline', 'polygon', 'path',
    'text', 'tspan', 'image', 'style',
    'linearGradient', 'radialGradient', 'stop', 'clipPath', 'mask', 'pattern',
    'filter', 'feGaussianBlur', 'feOffset', 'feBlend', 'feFlood', 'feComposite', 'feMerge', 'feMergeNode', 'feColorMatrix', 'feDropShadow'
])

const ATTRIBUTES = new Set([
    'id', 'class', 'lang', 'xml:space', 'xmlns', 'xmlns:xlink', 'version',
    'x', 'y', 'x1', 'y1', 'x2', 'y2', 'cx', 'cy', 'r', 'rx', 'ry', 'fx', 'fy', 'fr', 'dx', 'dy', 'width', 'height', 'd', 'points',
    'transform', 'viewBox', 'preserveAspectRatio', 'href', 'xlink:href',
    'fill', 'fill-opacity', 'fill-rule', 'stroke', 'stroke-width', 'stroke-opacity', 'stroke-linecap', 'stroke-linejoin',
    'stroke-dasharray', 'stroke-dashoffset', 'stroke-miterlimit', 'opacity', 'color', 'display', 'visibility', 'overflow',
    'paint-order', 'vector-effect', 'mix-blend-mode', 'isolation', 'shape-rendering', 'text-rendering', 'image-rendering',
    'font-family', 'font-size', 'font-weight', 'font-style', 'font-stretch', 'font-variant', 'letter-spacing', 'word-spacing',
    'text-anchor', 'dominant-baseline', 'alignment-baseline', 'baseline-shift', 'direction', 'unicode-bidi', 'writing-mode',
    'text-decoration', 'textLength', 'lengthAdjust', 'rotate',
    'offset', 'stop-color', 'stop-opacity', 'gradientUnits', 'gradientTransform', 'spreadMethod',
    'clip-path', 'clip-rule', 'clipPathUnits', 'mask', 'maskUnits', 'maskContentUnits',
    'patternUnits', 'patternContentUnits', 'patternTransform',
    'filter', 'filterUnits', 'primitiveUnits', 'stdDeviation', 'in', 'in2', 'result', 'mode', 'operator', 'values', 'type',
    'k1', 'k2', 'k3', 'k4', 'flood-color', 'flood-opacity', 'style', 'media'
])

/** the template's own attributes (fill.js): a box for a text to fit into, and the like */
const DC_ATTRIBUTE = /^data-dc-[a-z-]{1,30}$/

/** an embedded image an `image` may show */
const IMAGE = /^data:image\/(?:png|jpeg|webp|gif);base64,[A-Za-z0-9+/]+={0,2}$/
/** an embedded font an `@font-face` may load */
const FONT = /^data:(?:font\/(?:woff2|woff|ttf|otf)|application\/(?:font-woff2?|x-font-(?:ttf|otf)|octet-stream));base64,[A-Za-z0-9+/]+={0,2}$/

const SPACE = /\s/

/**
 * Every `url(…)` of a value, with what it points to (quotes and spaces taken off);
 * undefined when one of them cannot be read: no closing parenthesis, or a quote that does
 * not end before it. Read in one pass over the value: a pattern with a lazy middle took
 * time with the cube of the spaces after an unclosed `url(`, and a design of a few
 * thousand of them kept the app from answering.
 *
 * @param {string} value
 * @returns {string[] | undefined}
 */
function urlsIn(value) {
    const urls = []
    const open = /url\(/gi
    for (let found = open.exec(value); found; found = open.exec(value)) {
        let at = open.lastIndex
        while (at < value.length && SPACE.test(value[at])) at++
        const quote = value[at] === '"' || value[at] === "'" ? value[at] : ''
        let close
        if (quote) {
            const end = value.indexOf(quote, at + 1)
            if (end < 0) return undefined
            close = end + 1
            while (close < value.length && SPACE.test(value[close])) close++
            if (value[close] !== ')') return undefined
            urls.push(value.slice(at + 1, end))
        } else {
            close = value.indexOf(')', at)
            if (close < 0) return undefined
            urls.push(value.slice(at, close).trimEnd())
        }
        open.lastIndex = close + 1
    }
    return urls
}

/** a value without references but to fragments: url(#id) */
const localOnly = (value) => urlsIn(value)?.every((url) => url.startsWith('#')) ?? false

/**
 * CSS as it may stay: undefined when it holds anything that could load or run something.
 * In `@font-face`, `src` may name an embedded font (`fonts`: true); everywhere else only
 * fragments.
 */
export function cleanCss(css, { fonts = false } = {}) {
    if (/[<\\]|@import|expression\s*\(|javascript:|behavior\s*:|-moz-binding/i.test(css)) return undefined
    const urls = urlsIn(css)
    if (!urls) return undefined
    for (const url of urls) {
        if (url.startsWith('#')) continue
        if (fonts && FONT.test(url.replace(/\s+/g, ''))) continue
        return undefined
    }
    // a url( inside another one's parentheses: no
    const opened = (css.match(/url\(/gi) ?? []).length
    if (opened !== urls.length) return undefined
    return css
}

/** an `href` as it may stay on this element, or undefined */
function cleanHref(element, value) {
    const href = value.trim()
    if (href.startsWith('#') && /^#[A-Za-z_][\w.:-]*$/.test(href)) return href
    if (element === 'image' && IMAGE.test(href.replace(/\s+/g, ''))) return href.replace(/\s+/g, '')
    return undefined
}

/** an element of the template, cleaned; undefined when it goes */
function cleanElement(node) {
    if (node.type === 'text') return node
    if (!ELEMENTS.has(node.name)) return undefined
    const attributes = []
    for (const [name, value] of node.attributes) {
        if (!ATTRIBUTES.has(name) && !DC_ATTRIBUTE.test(name)) continue
        if (name === 'href' || name === 'xlink:href') {
            const href = cleanHref(node.name, value)
            if (href) attributes.push(['href', href])
            continue
        }
        if (name === 'style') {
            const css = cleanCss(value)
            if (css !== undefined) attributes.push([name, css])
            continue
        }
        if (!localOnly(value)) continue
        attributes.push([name, value])
    }
    // an image that shows nothing embedded, a use that points nowhere: gone
    if ((node.name === 'image' || node.name === 'use') && !attributes.some(([name]) => name === 'href')) return undefined
    let children
    if (node.name === 'style') {
        const css = cleanCss(node.children.map((child) => (child.type === 'text' ? child.value : '')).join(''), { fonts: true })
        if (css === undefined) return undefined
        children = [{ type: 'text', value: css }]
    } else if (node.name === 'title' || node.name === 'desc') {
        children = []
    } else {
        children = node.children.map(cleanElement).filter(Boolean)
    }
    return { type: 'element', name: node.name, attributes, children }
}

/**
 * The size of a template: from its `viewBox`, else its `width` and `height` in user units.
 * Throws when it has none, or none that makes sense.
 *
 * @returns {{ x: number, y: number, width: number, height: number }}
 */
export function viewBoxOf(svg) {
    const box = attributeOf(svg, 'viewBox')
    let numbers
    if (box) numbers = box.trim().split(/[\s,]+/).map(Number)
    else numbers = [0, 0, Number.parseFloat(attributeOf(svg, 'width') ?? ''), Number.parseFloat(attributeOf(svg, 'height') ?? '')]
    const [x, y, width, height] = numbers
    if (numbers.length !== 4 || !numbers.every(Number.isFinite) || width <= 0 || height <= 0 || width > 100000 || height > 100000) {
        throw new TemplateError('no size: a viewBox, or a width and a height, expected')
    }
    return { x, y, width, height }
}

/**
 * A template's SVG, parsed and cleaned. Throws a TemplateError when it is no SVG, has no
 * size, or is not well-formed.
 *
 * @param {string} text
 */
export function cleanSvg(text) {
    const root = parseXml(text)
    if (root.name !== 'svg') throw new TemplateError('no svg element')
    const svg = cleanElement(root)
    const box = viewBoxOf(svg)
    // the namespace the browser needs, the size it shows at, and nothing but what we set
    const attributes = svg.attributes.filter(([name]) => !['xmlns', 'xmlns:xlink', 'version', 'viewBox', 'width', 'height'].includes(name))
    return {
        ...svg,
        attributes: [['xmlns', 'http://www.w3.org/2000/svg'], ['viewBox', `${box.x} ${box.y} ${box.width} ${box.height}`], ['width', String(box.width)], ['height', String(box.height)], ...attributes]
    }
}
