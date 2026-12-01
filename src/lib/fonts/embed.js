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
