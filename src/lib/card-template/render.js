/**
 * A card as a picture (docs/business-card-templates.md, Rendering): its template cleaned
 * (clean.js), filled with the card (fill.js) and written as a `data:image/svg+xml` URL for an
 * `<img>`. The page's policy allows `img-src data:`, and an SVG shown as an image runs no
 * script and loads nothing.
 *
 * Orientation (decision 8): a variant is landscape when its viewBox is wider than high,
 * portrait when higher than wide, either when square. A template with one variant is shown
 * in its own format; one with two follows the device.
 */
import { TemplateError, attributeOf, serializeXml, withAttribute } from './xml.js'
import { cleanSvg, viewBoxOf } from './clean.js'
import { fillTemplate } from './fill.js'
import { familiesForMeasuring } from '../fonts/document-fonts.js'

/** @typedef {'landscape' | 'portrait' | 'square'} Orientation */

/** the orientation of a size */
export function orientationOf({ width, height }) {
    if (width > height) return 'landscape'
    if (height > width) return 'portrait'
    return 'square'
}

/** cleaned templates by their text: a card is rendered again on every change, its template rarely */
const cleanedCache = new Map()
const CACHE_SIZE = 16

/** a template's text, cleaned, from the cache when it was cleaned before */
function cleaned(text) {
    let svg = cleanedCache.get(text)
    if (!svg) {
        svg = cleanSvg(text)
        if (cleanedCache.size >= CACHE_SIZE) cleanedCache.delete(cleanedCache.keys().next().value)
        cleanedCache.set(text, svg)
    }
    return svg
}

/**
 * The variant of a template for an orientation: the one of that orientation, else the
 * first. Throws a TemplateError when no variant can be cleaned.
 *
 * @param {string[]} variants the SVG texts, one or two
 * @param {Orientation} [wanted] the device's; undefined: the first variant
 */
export function variantFor(variants, wanted) {
    const parsed = variants.map((text) => {
        const svg = cleaned(text)
        return { svg, orientation: orientationOf(viewBoxOf(svg)) }
    })
    if (parsed.length === 0) throw new TemplateError('no variant')
    return parsed.find((variant) => variant.orientation === wanted) ?? parsed[0]
}

/**
 * The browser's measure of a text (fill.js Measure), on a canvas. undefined where there is
 * no canvas (the tests): the template is filled without fitting.
 */
export function canvasMeasure() {
    const canvas = typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(1, 1) : globalThis.document?.createElement('canvas')
    const context = canvas?.getContext('2d')
    if (!context) return undefined
    return (text, { family, size, weight, style }) => {
        // a card's own font is in the page under another name than the card gives it (document-fonts.js)
        context.font = `${style} ${weight} ${size}px ${familiesForMeasuring(family)}`
        return context.measureText(text).width
    }
}

/**
 * A template with fonts of the card's own (card/template.js fontsOf): an `@font-face` for each,
 * written here from checked values only (a family of letters, digits, spaces and dashes, an
 * embedded TTF or OTF), never from the template. `primary`: the first font becomes the
 * template's own, ahead of the system's (on the app's own templates).
 *
 * @param {any} svg a cleaned template
 * @param {{ family: string, data: string }[]} fonts
 */
export function withFonts(svg, fonts, { primary = false } = {}) {
    if (fonts.length === 0) return svg
    const css = fonts.map(({ family, data }) => `@font-face{font-family:"${family}";src:url(${data}) format("${data.startsWith('data:font/otf') ? 'opentype' : 'truetype'}")}`).join('')
    const style = { type: 'element', name: 'style', attributes: [], children: [{ type: 'text', value: css }] }
    let next = { ...svg, children: [style, ...svg.children] }
    if (primary) next = withAttribute(next, 'font-family', `"${fonts[0].family}", ${attributeOf(svg, 'font-family') ?? 'sans-serif'}`)
    return next
}

/**
 * A template that stands still: no CSS animation runs. For a small picture in a list, the
 * picture to share, and a reader whose system asks for less motion: that setting does not
 * reach an SVG shown as an image, so the app says it here.
 *
 * @param {any} svg a cleaned template
 */
export function withoutMotion(svg) {
    const style = { type: 'element', name: 'style', attributes: [], children: [{ type: 'text', value: '*{animation:none!important;transition:none!important}' }] }
    return { ...svg, children: [...svg.children, style] }
}

/** whether the reader's system asks for less motion */
export const lessMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

/** an SVG text as a data URL for an `<img>` */
export const svgUrl = (text) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(text)}`

/**
 * A card, rendered with a template.
 *
 * @param {string[]} variants the template's SVG texts (templates.js variantsOf)
 * @param {any} card the card as its reader has it
 * @param {{ orientation?: Orientation, language?: string, locale?: string, measure?: import('./fill.js').Measure,
 *   fonts?: { family: string, data: string }[], primaryFont?: boolean, still?: boolean }} [options]
 *   locale: the language on screen (fill.js); fonts: the card's own (withFonts); primaryFont:
 *   the first replaces the template's; still: nothing moves (withoutMotion)
 * @returns {{ url: string, svg: string, orientation: Orientation, width: number, height: number }}
 */
export function renderCard(variants, card, { orientation, language = '', locale = 'en', measure, fonts = [], primaryFont = false, still = false } = {}) {
    const variant = variantFor(variants, orientation)
    const filled = fillTemplate(withFonts(variant.svg, fonts, { primary: primaryFont }), card, { language, locale, measure })
    const svg = serializeXml(still ? withoutMotion(filled) : filled)
    const { width, height } = viewBoxOf(variant.svg)
    return { url: svgUrl(svg), svg, orientation: variant.orientation, width, height }
}
