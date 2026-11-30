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
 * A template carries no personal data: it is filled on the reader's device with what the
 * card shows them. So it goes with the card to every contact, whatever their circle.
 */

/** the most variants of a template: one landscape, one portrait */
export const MAX_VARIANTS = 2
/** the longest a variant may be, in UTF-16 units (fonts and images embedded) */
export const MAX_VARIANT_LENGTH = 128 * 1024

const ID = /^[a-z0-9-]{1,40}$/
const isRecord = (value) => value !== null && typeof value === 'object' && !Array.isArray(value)

/**
 * A card's template, checked; undefined when it has none or none of a known form.
 *
 * @param {unknown} value the card's or a business card's `template`
 * @returns {{ v: 1, builtin: string } | { v: 1, variants: string[] } | undefined}
 */
export function templateOf(value) {
    if (!isRecord(value) || value.v !== 1) return undefined
    if (typeof value.builtin === 'string' && ID.test(value.builtin)) return { v: 1, builtin: value.builtin }
    if (!Array.isArray(value.variants)) return undefined
    const variants = value.variants.filter((it) => typeof it === 'string' && it.length > 0 && it.length <= MAX_VARIANT_LENGTH)
    if (variants.length === 0 || variants.length > MAX_VARIANTS || variants.length !== value.variants.length) return undefined
    return { v: 1, variants }
}

/** a record with its template checked: kept when it has one, the key gone otherwise */
export function withTemplate(record) {
    // eslint-disable-next-line no-unused-vars
    const { template: _template, ...rest } = record
    const template = templateOf(record.template)
    return template ? { ...rest, template } : rest
}
