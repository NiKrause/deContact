/**
 * The app's own business card templates (docs/business-card-templates.md, Making a
 * template): SVG files as a designer would export them, with `dc-…` placeholders and sample
 * text. A card names one by its id (card/template.js); a card without a template, or with
 * an id this app does not know, is shown with DEFAULT_TEMPLATE.
 *
 * The fonts are the system's (`system-ui` and its relatives): an SVG shown as an image loads
 * no font of the page. Fonts of their own come with phase 5.
 */
import classic from './builtin/classic.svg?raw'
import boldLandscape from './builtin/bold-landscape.svg?raw'
import boldPortrait from './builtin/bold-portrait.svg?raw'
import minimal from './builtin/minimal.svg?raw'
import { templateOf } from '../card/template.js'

/** the templates by their ids, each with one or two variants */
export const BUILTINS = Object.freeze({
    classic: Object.freeze([classic]),
    bold: Object.freeze([boldLandscape, boldPortrait]),
    minimal: Object.freeze([minimal])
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
