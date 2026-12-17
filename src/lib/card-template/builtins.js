/**
 * The app's own business card templates (docs/business-card-templates.md, Making a
 * template): SVG files as a designer would export them, with `dc-…` placeholders and sample
 * text. A card names one by its id (card/template.js); a card without a template, or with
 * an id this app does not know, is shown with DEFAULT_TEMPLATE.
 *
 * The fonts are the system's (`system-ui` and its relatives): an SVG shown as an image loads
 * no font of the page. Fonts of their own come with phase 5.
 *
 * A template may have more than its card (EXTRAS): a cover, the other side of the card, which
 * the whole screen shows first and turns over (CardViewer.svelte), and a melody, which a music
 * box plays when asked (music-box.js). Both belong to the app's own templates only: a card
 * names the template by its id, and an app that does not know the id shows its default,
 * without a cover and without a melody.
 */
import classic from './builtin/classic.svg?raw'
import boldLandscape from './builtin/bold-landscape.svg?raw'
import boldPortrait from './builtin/bold-portrait.svg?raw'
import minimal from './builtin/minimal.svg?raw'
import christmasPyramid from './builtin/christmas-pyramid.svg?raw'
import christmasPyramidCover from './builtin/christmas-pyramid-cover.svg?raw'
import christmasNativity from './builtin/christmas-nativity.svg?raw'
import christmasNativityCover from './builtin/christmas-nativity-cover.svg?raw'
import christmasRobin from './builtin/christmas-robin.svg?raw'
import christmasRobinCover from './builtin/christmas-robin-cover.svg?raw'
import christmasPipers from './builtin/christmas-pipers.svg?raw'
import christmasPipersCover from './builtin/christmas-pipers-cover.svg?raw'
import christmasSantons from './builtin/christmas-santons.svg?raw'
import christmasSantonsCover from './builtin/christmas-santons-cover.svg?raw'
import christmasKings from './builtin/christmas-kings.svg?raw'
import christmasKingsCover from './builtin/christmas-kings-cover.svg?raw'
import christmasKoliada from './builtin/christmas-koliada.svg?raw'
import christmasKoliadaCover from './builtin/christmas-koliada-cover.svg?raw'
import {
    DANCE_OF_THE_SUGAR_PLUM_FAIRY,
    EL_CANT_DELS_OCELLS,
    IHR_KINDERLEIN_KOMMET,
    LES_ANGES_DANS_NOS_CAMPAGNES,
    O_DU_FROEHLICHE,
    THE_FIRST_NOWELL,
    TU_SCENDI_DALLE_STELLE
} from './builtin/melodies.js'
import { templateOf } from '../card/template.js'
import { renderCard, variantFor } from './render.js'

/** the templates by their ids, each with one or two variants */
export const BUILTINS = Object.freeze({
    classic: Object.freeze([classic]),
    bold: Object.freeze([boldLandscape, boldPortrait]),
    minimal: Object.freeze([minimal]),
    'christmas-pyramid': Object.freeze([christmasPyramid]),
    'christmas-nativity': Object.freeze([christmasNativity]),
    'christmas-robin': Object.freeze([christmasRobin]),
    'christmas-pipers': Object.freeze([christmasPipers]),
    'christmas-santons': Object.freeze([christmasSantons]),
    'christmas-kings': Object.freeze([christmasKings]),
    'christmas-koliada': Object.freeze([christmasKoliada])
})

/**
 * What a template has beside its card: `cover`, the variants of its other side, in the
 * formats of the card's; `melody` (music-box.js).
 *
 * @type {Readonly<Record<string, { cover?: readonly string[], melody?: import('./music-box.js').Melody }>>}
 */
export const EXTRAS = Object.freeze({
    'christmas-pyramid': Object.freeze({ cover: Object.freeze([christmasPyramidCover]), melody: O_DU_FROEHLICHE }),
    'christmas-nativity': Object.freeze({ cover: Object.freeze([christmasNativityCover]), melody: IHR_KINDERLEIN_KOMMET }),
    'christmas-robin': Object.freeze({ cover: Object.freeze([christmasRobinCover]), melody: THE_FIRST_NOWELL }),
    'christmas-pipers': Object.freeze({ cover: Object.freeze([christmasPipersCover]), melody: TU_SCENDI_DALLE_STELLE }),
    'christmas-santons': Object.freeze({ cover: Object.freeze([christmasSantonsCover]), melody: LES_ANGES_DANS_NOS_CAMPAGNES }),
    'christmas-kings': Object.freeze({ cover: Object.freeze([christmasKingsCover]), melody: EL_CANT_DELS_OCELLS }),
    'christmas-koliada': Object.freeze({ cover: Object.freeze([christmasKoliadaCover]), melody: DANCE_OF_THE_SUGAR_PLUM_FAIRY })
})

/** the template of a card without one */
export const DEFAULT_TEMPLATE = 'classic'

/** the ids, in the order the form offers them */
export const BUILTIN_IDS = Object.freeze(Object.keys(BUILTINS))

/**
 * The SVG texts to render a card's template with: the variants of its own template, those of
 * the built-in one it names, or the default's.
 *
 * @param {unknown} template a card's or a profile's `template`
 * @returns {readonly string[]}
 */
export function variantsOf(template) {
    const checked = templateOf(template)
    if (checked && 'variants' in checked) return checked.variants
    if (checked && Object.hasOwn(BUILTINS, checked.builtin)) return BUILTINS[checked.builtin]
    return BUILTINS[DEFAULT_TEMPLATE]
}

/**
 * The id of the built-in template a card is shown with: the one it names, the default for
 * none or an unknown one; undefined for a template of the owner's own.
 */
export function builtinOf(template) {
    const checked = templateOf(template)
    if (checked && 'variants' in checked) return undefined
    return checked && Object.hasOwn(BUILTINS, checked.builtin) ? checked.builtin : DEFAULT_TEMPLATE
}

/** what the card's template has beside its card (EXTRAS); nothing for a template of the owner's own */
function extrasOf(template) {
    const checked = templateOf(template)
    if (!checked || 'variants' in checked || !Object.hasOwn(EXTRAS, checked.builtin)) return {}
    return EXTRAS[checked.builtin]
}

/** the variants of the cover of a card's template, the side shown first; undefined without one */
export const coverOf = (template) => extrasOf(template).cover

/** the melody of a card's template; undefined without one */
export const melodyOf = (template) => extrasOf(template).melody

/**
 * The cover of a card's template, filled with the card like the card's own side
 * (renderBusinessCard); undefined when the template has none, or it cannot be rendered.
 *
 * @param {any} card
 * @param {{ orientation?: import('./render.js').Orientation, language?: string, locale?: string, measure?: import('./fill.js').Measure, still?: boolean }} [options]
 */
export function renderCover(card, options = {}) {
    const cover = coverOf(card?.template)
    if (!cover) return undefined
    try {
        return renderCard(cover, card ?? {}, { ...options, fonts: templateOf(card?.template)?.fonts ?? [], primaryFont: true })
    } catch (error) {
        console.log('could not render the cover of the business card:', error?.message)
        return undefined
    }
}

/**
 * A card rendered with its template (render.js renderCard), or with the default one when
 * its own cannot be rendered (from a newer app, broken): a card always shows.
 *
 * @param {any} card
 * @param {{ variants?: readonly string[], orientation?: import('./render.js').Orientation, language?: string, locale?: string, measure?: import('./fill.js').Measure, still?: boolean }} [options]
 *   variants: a template other than the card's (the form's preview of a design); locale:
 *   the language on screen (fill.js); still: nothing moves (render.js withoutMotion)
 */
export function renderBusinessCard(card, { variants, ...options } = {}) {
    const template = templateOf(card?.template)
    const fonts = template?.fonts ?? []
    // the card's own font leads on the app's own templates; one of its own names its fonts itself
    const ownDesign = !variants && Boolean(template && 'variants' in template)
    try {
        return renderCard(variants ?? variantsOf(card?.template), card ?? {}, { ...options, fonts, primaryFont: !ownDesign })
    } catch (error) {
        console.log('could not render the business card, showing the default:', error?.message)
        return renderCard(BUILTINS[DEFAULT_TEMPLATE], card ?? {}, { ...options, fonts, primaryFont: true })
    }
}

/** the orientations a card's template is shown in: one, or two when it turns with the device */
export function formatsOf(card, variants = variantsOf(card?.template)) {
    try {
        return variants.map((text) => variantFor([text]).orientation)
    } catch {
        return BUILTINS[DEFAULT_TEMPLATE].map((text) => variantFor([text]).orientation)
    }
}

/**
 * How a card fills the screen (decision 8): in its template's format; with a variant for
 * each, in the device's. When the format is not the device's, the view is turned 90°, unless
 * the browser could lock the screen to the format (`locked`).
 *
 * @param {import('./render.js').Orientation[]} formats the template's (formatsOf)
 * @param {'landscape' | 'portrait'} device
 * @param {{ locked?: boolean }} [options]
 * @returns {{ shown: import('./render.js').Orientation, turned: boolean }}
 */
export function viewOf(formats, device, { locked = false } = {}) {
    if (formats.includes(device) || formats.includes('square')) return { shown: formats.includes(device) ? device : 'square', turned: false }
    const shown = formats[0] ?? 'landscape'
    return { shown, turned: !locked && shown !== device }
}
