/**
 * A card's fonts cut again for what it shows now (docs/business-card-templates.md, Fonts),
 * as the owner saves it: each template's fonts (card/template.js) whose whole font is on this
 * device (store.js) are cut to the characters of the whole card (characters.js), all its
 * business cards and languages included, and embedded. A font whose whole is not here (added
 * on another device) keeps its last cut: characters it lacks show in the reader's system font.
 */
import { codePointsOf } from './characters.js'
import { fontById } from './store.js'
import { subsetInWorker } from './subset.js'
import { MAX_FONT_BYTES } from '../card/template.js'

export class FontTooLarge extends Error {
    constructor(family) {
        super(`the font ${family} is too large for the card, even cut`)
        this.name = 'FontTooLarge'
        this.family = family
    }
}

/** bytes as base64, in chunks: a font is too long for one call of String.fromCharCode */
export function base64Of(bytes) {
    let binary = ''
    for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
    return btoa(binary)
}

/**
 * One template's fonts, cut for `codePoints`.
 *
 * @param {any} template
 * @param {number[]} codePoints
 */
export async function templateWithFonts(template, codePoints, { find = fontById, cut = subsetInWorker } = {}) {
    if (!Array.isArray(template?.fonts) || template.fonts.length === 0) return template
    const fonts = []
    let bytes = 0
    for (const font of template.fonts) {
        const whole = typeof font?.source === 'string' ? await find(font.source).catch(() => undefined) : undefined
        if (!whole) {
            if (typeof font?.data === 'string') fonts.push(font)
            continue
        }
        const subset = await cut(whole.bytes, codePoints)
        bytes += subset.length
        if (bytes > MAX_FONT_BYTES) throw new FontTooLarge(font.family)
        fonts.push({ family: font.family, source: font.source, data: `data:font/${whole.kind};base64,${base64Of(subset)}` })
    }
    return { ...template, fonts }
}

const range = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => from + i)
/**
 * What a design's fonts are cut to when it is handed to somebody else (card/design-set.js):
 * not the letters of our card, whose name is not theirs. Latin with its extensions, digits,
 * punctuation and a few signs; then less, where a font is too large with all of that.
 */
export const SET_RANGES = Object.freeze([
    // Basic Latin, Latin-1, Latin Extended-A and B, Latin Extended Additional, punctuation, currency, ™
    [...range(0x20, 0x7e), ...range(0xa0, 0x24f), ...range(0x1e00, 0x1eff), ...range(0x2010, 0x2027), ...range(0x2030, 0x203a), ...range(0x20a0, 0x20bf), 0x2122],
    // Basic Latin, Latin-1, Latin Extended-A, the dashes and quotes, the ellipsis, the euro
    [...range(0x20, 0x7e), ...range(0xa0, 0x17f), ...range(0x2010, 0x2026), 0x20ac]
])

/**
 * A design's fonts for a set: cut to the widest of SET_RANGES that fits the card's limit.
 * Where none fits, or the whole font is not on this device, the cut our own card has goes
 * along: letters it lacks show in the reader's system font.
 *
 * @param {any} template
 * @returns {Promise<{ template: any, wide: boolean }>} wide: whether every font is cut to a range
 */
export async function templateForSet(template, options = {}) {
    if (!Array.isArray(template?.fonts) || template.fonts.length === 0) return { template, wide: true }
    const { find = fontById } = options
    const here = await Promise.all(template.fonts.map((font) => (typeof font?.source === 'string' ? find(font.source).catch(() => undefined) : undefined)))
    if (here.every(Boolean)) {
        for (const codePoints of SET_RANGES) {
            try {
                return { template: await templateWithFonts(template, codePoints, options), wide: true }
            } catch (error) {
                if (!(error instanceof FontTooLarge)) throw error
            }
        }
    }
    return { template, wide: false }
}

/**
 * The card with every template's fonts cut for it: its own and each business card's.
 *
 * @param {any} card the form's card
 */
export async function cardWithFonts(card, options) {
    const codePoints = codePointsOf(card)
    const next = { ...card }
    if (card.template) next.template = await templateWithFonts(card.template, codePoints, options)
    if (Array.isArray(card.businessCards)) {
        next.businessCards = []
        for (const businessCard of card.businessCards) {
            next.businessCards.push(businessCard?.template ? { ...businessCard, template: await templateWithFonts(businessCard.template, codePoints, options) } : businessCard)
        }
    }
    return next
}
