/**
 * The design of a business card as the card carries it (docs/business-card-templates.md,
 * decisions 9 and 10): `template` on the card and on each of its other business cards
 * (business-cards.js), inside the sealed part like every field.
 *
 * - `{ v: 1, builtin: 'classic' }`: one of the app's own templates (card-template/builtins.js),
 *   by its id; a few bytes. An app that does not know the id shows its default.
 * - `{ v: 1, variants: ['<svg …>', '<svg …>'] }`: a template of the owner's own, one or two
 *   variants (landscape and portrait), each cleaned again whenever it is rendered.
 *
 * - `fonts: [{ family, data, source? }]`: up to MAX_FONTS fonts of the owner's own, each cut to
 *   the characters the card shows (fonts/harfbuzz.js) and embedded as a `data:` URL, at most
 *   MAX_FONT_BYTES together. `source` names the whole font on the owner's devices
 *   (fonts/store.js), to cut it again when the card changes. On one of the app's own templates
 *   the first font replaces the system's.
 *
 * - `media: [{ cid, type, size, role }]` (card/media.js, #236): a sound and a film of the owner's
 *   own, each named by its CID beside the SVG, never by a web address, and never inside it.
 *   The app fetches one with its own Helia only after a tap and plays it, nothing else.
 *
 * - `design: 'design:<key>'` (#321, card/my-designs.js): on our own card only, which entry of
 *   "Meine Designs" a design of our own came from, so that the form shows it chosen and a change
 *   made on the card reaches that entry. A contact never gets it (business-cards.js
 *   cardForContact), nor does a set or a collection (design-set.js).
 *
 * A template carries no personal data: it is filled on the reader's device with what the
 * card shows them. So it goes with the card to every contact, whatever their circle.
 */
import { mediaOf } from './media.js'

/** the most variants of a template: one landscape, one portrait */
export const MAX_VARIANTS = 2
/** the longest a variant may be, in UTF-16 units (fonts and images embedded) */
export const MAX_VARIANT_LENGTH = 128 * 1024

/** the most fonts of a template */
export const MAX_FONTS = 2
/** the most bytes the cut fonts of a template may have together, before base64 */
export const MAX_FONT_BYTES = 96 * 1024

const ID = /^[a-z0-9-]{1,40}$/
/** a font's family: letters, digits, spaces, dashes and underscores, nothing CSS would read otherwise */
const FAMILY = /^[\p{L}\p{N}][\p{L}\p{N} _-]{0,39}$/u
const FONT_DATA = /^data:font\/(?:ttf|otf);base64,[A-Za-z0-9+/]+={0,2}$/
const SOURCE = /^[0-9a-f]{64}$/
/** the key of an entry of "Meine Designs" (my-designs.js), as a template names it */
export const DESIGN_ID = /^design:[A-Za-z0-9_-]{1,64}$/
const bytesOf = (data) => Math.floor(((data.length - data.indexOf(',') - 1) * 3) / 4)
const isRecord = (value) => value !== null && typeof value === 'object' && !Array.isArray(value)

/**
 * The fonts of a template, checked: a family of the allowed form, an embedded TTF or OTF,
 * each family once, at most MAX_FONTS and MAX_FONT_BYTES together. A font without its cut
 * (chosen in the form, not cut yet) is no font here.
 *
 * @param {unknown} value a template's `fonts`
 * @returns {{ family: string, data: string, source?: string }[]}
 */
export function fontsOf(value) {
    const fonts = []
    let bytes = 0
    for (const font of Array.isArray(value) ? value : []) {
        if (fonts.length === MAX_FONTS) break
        if (!isRecord(font) || typeof font.family !== 'string' || !FAMILY.test(font.family) || typeof font.data !== 'string' || !FONT_DATA.test(font.data)) continue
        if (fonts.some((it) => it.family === font.family)) continue
        bytes += bytesOf(font.data)
        if (bytes > MAX_FONT_BYTES) break
        fonts.push({ family: font.family, data: font.data, ...(typeof font.source === 'string' && SOURCE.test(font.source) ? { source: font.source } : {}) })
    }
    return fonts
}

/** whether a family may name a font of a template */
export const isFamily = (family) => typeof family === 'string' && FAMILY.test(family)

/**
 * A card's template, checked; undefined when it has none or none of a known form.
 *
 * @param {unknown} value the card's or a business card's `template`
 * @returns {({ v: 1, builtin: string } | { v: 1, variants: string[], design?: string }) & { fonts?: { family: string, data: string, source?: string }[], media?: ReturnType<typeof mediaOf> } | undefined}
 */
export function templateOf(value) {
    if (!isRecord(value) || value.v !== 1) return undefined
    const fonts = fontsOf(value.fonts)
    const media = mediaOf(value.media)
    const withFonts = (template) => ({ ...template, ...(fonts.length > 0 ? { fonts } : {}), ...(media.length > 0 ? { media } : {}) })
    if (typeof value.builtin === 'string' && ID.test(value.builtin)) return withFonts({ v: 1, builtin: value.builtin })
    if (!Array.isArray(value.variants)) return undefined
    const variants = value.variants.filter((it) => typeof it === 'string' && it.length > 0 && it.length <= MAX_VARIANT_LENGTH)
    if (variants.length === 0 || variants.length > MAX_VARIANTS || variants.length !== value.variants.length) return undefined
    const design = typeof value.design === 'string' && DESIGN_ID.test(value.design) ? { design: value.design } : {}
    return withFonts({ v: 1, variants, ...design })
}

/** a template without the entry of "Meine Designs" it came from: what leaves our own card */
export function withoutDesignId(template) {
    if (!isRecord(template) || !('design' in template)) return template
    // eslint-disable-next-line no-unused-vars
    const { design: _design, ...rest } = template
    return rest
}

/** a record with its template checked: kept when it has one, the key gone otherwise */
export function withTemplate(record) {
    // eslint-disable-next-line no-unused-vars
    const { template: _template, ...rest } = record
    const template = templateOf(record.template)
    return template ? { ...rest, template } : rest
}
