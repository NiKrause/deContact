/**
 * A design of one's own, imported (docs/business-card-templates.md, Making a template): an SVG
 * as Figma, Framer, Inkscape, Illustrator, Affinity or Canva export it.
 *
 * - It is cleaned (clean.js) and kept as the cleaned text: what is stored is what renders.
 * - Its texts are bound to fields of the card in three ways:
 *   1. by id: a layer named `dc-fn`, `dc-title`, … is bound as it is (fields.js);
 *   2. by value: a text that says what the owner's card says (her name, an email, a phone
 *      number, written however) becomes that field's placeholder (bindByValue);
 *   3. by choice: every other text can be given a field in the form, or stay fixed text
 *      (bindText).
 */
import { TemplateError, attributeOf, serializeXml, withAttribute } from './xml.js'
import { cleanSvg, viewBoxOf } from './clean.js'
import { placeholderOf, valueOf } from './fields.js'
import { orientationOf } from './render.js'
import { ADDRESS_LABELS, EMAIL_LABELS, NETWORKS, PHONE_LABELS, entriesOf } from '../card/entries.js'
import { countryCodeOf } from '../card/countries.js'
import { MAX_VARIANT_LENGTH } from '../card/template.js'

/** the fields a text of an imported design may be bound to, in the order the form offers them */
export const BINDABLE_FIELDS = Object.freeze([
    'fn', 'n-given', 'n-family', 'title', 'org',
    'tel', ...PHONE_LABELS.map((label) => `tel-${label}`),
    'email', ...EMAIL_LABELS.map((label) => `email-${label}`),
    'adr', 'adr-street', 'adr-postalcode', 'adr-city', 'adr-country', ...ADDRESS_LABELS.map((label) => `adr-${label}`),
    ...NETWORKS.filter((network) => network !== 'other').map((network) => `social-${network}`)
])

const isElement = (node) => node?.type === 'element'
/** the text an element shows, its tspans' included */
const textOf = (node) => (node.type === 'text' ? node.value : node.children.map(textOf).join(''))

/** the `text` elements of a tree, in document order, each with the path of indexes to it */
function textElements(node, path = [], out = []) {
    node.children.forEach((child, i) => {
        if (!isElement(child)) return
        if (child.name === 'text') out.push({ element: child, path: [...path, i] })
        else textElements(child, [...path, i], out)
    })
    return out
}

/** the tree with the element at `path` replaced */
function replaceAt(node, path, replace) {
    if (path.length === 0) return replace(node)
    const [i, ...rest] = path
    const children = [...node.children]
    children[i] = replaceAt(children[i], rest, replace)
    return { ...node, children }
}

/**
 * The texts of a design, as the form lists them: what each says and the field it is bound
 * to ('' for fixed text). A text with a placeholder id on a tspan counts as bound to it.
 *
 * @param {string} svg a cleaned design (importDesign)
 * @returns {{ index: number, text: string, field: string }[]}
 */
export function textsOf(svg) {
    return textElements(cleanSvg(svg)).map(({ element }, index) => {
        const ids = [attributeOf(element, 'id'), ...element.children.filter(isElement).map((child) => attributeOf(child, 'id'))]
        const placeholder = ids.map(placeholderOf).find(Boolean)
        return { index, text: textOf(element).replace(/\s+/g, ' ').trim(), field: placeholder ? placeholder.field : '' }
    })
}

/**
 * The design with its `index`th text bound to `field`, or made fixed text ('').
 *
 * @param {string} svg
 * @param {number} index
 * @param {string} field one of BINDABLE_FIELDS, or ''
 * @returns {string}
 */
export function bindText(svg, index, field) {
    if (field && !BINDABLE_FIELDS.includes(field)) throw new TemplateError(`no field ${field}`)
    const tree = cleanSvg(svg)
    const target = textElements(tree)[index]
    if (!target) throw new TemplateError(`no text ${index}`)
    const next = replaceAt(tree, target.path, (element) => {
        // the placeholder goes on the text; a tspan keeps no id of its own that would bind it again
        const children = element.children.map((child) => (isElement(child) && placeholderOf(attributeOf(child, 'id')) ? withAttribute(child, 'id', undefined) : child))
        return withAttribute({ ...element, children }, 'id', field ? `dc-${field}` : undefined)
    })
    return serializeXml(next)
}

/** a text as it is compared: NFC, lower case, single spaces */
const plain = (text) => text.normalize('NFC').toLowerCase().replace(/\s+/g, ' ').trim()
/** a phone number as it is compared: its digits and a leading + */
const digits = (text) => text.replace(/(?!^\+)[^\d]/g, '')
/** a web address as it is compared: without its scheme, www. and last slash */
const site = (text) => plain(text).replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/$/, '')

/**
 * The field a text says, by the owner's own values; undefined for none.
 *
 * @param {string} text what the text element shows
 * @param {any} card the owner's card
 */
export function fieldOfValue(text, card) {
    const said = plain(text)
    if (!said) return undefined
    const entries = entriesOf(card)
    // first the most specific fields, then the wider ones
    const candidates = [
        'fn', 'n-given', 'n-family', 'title', 'org',
        ...entries.emails.map((email) => (entries.emails.filter((it) => it.label === email.label)[0] === email ? `email-${email.label}` : undefined)),
        ...entries.addresses.map((address) => (entries.addresses.filter((it) => it.label === address.label)[0] === address ? `adr-${address.label}` : undefined)),
        'adr-street', 'adr-city', 'adr-country', 'adr-postalcode',
        ...entries.social.filter((it) => it.network !== 'other').map((it) => `social-${it.network}`)
    ].filter(Boolean)
    // a country however it is written: "Germany", "Deutschland", "DE" (card/countries.js)
    const country = countryCodeOf(entries.addresses[0]?.countryRegion)
    for (const field of candidates) {
        const value = valueOf(field, card)
        if (!value) continue
        if (field === 'adr-country' && country && countryCodeOf(text) === country) return field
        if (field.startsWith('social-website') ? site(value) === site(text) : plain(value) === said) return field
    }
    // a name the other way round: "Krause, Nico", "Krause Nico"
    const { firstName, lastName } = entries
    if (firstName && lastName && [`${lastName}, ${firstName}`, `${lastName} ${firstName}`].some((it) => plain(it) === said)) return 'fn'
    // a phone number, however it is written
    const number = digits(text)
    if (number.replace('+', '').length >= 5) {
        const phone = entries.phones.find((it) => digits(it.value) === number)
        if (phone) return entries.phones.find((it) => it.label === phone.label) === phone ? `tel-${phone.label}` : 'tel'
    }
    return undefined
}

/**
 * The design with every text that says one of the owner's values bound to its field. Texts
 * with a placeholder already stay as they are.
 *
 * @param {string} svg a cleaned design
 * @param {any} card the owner's card
 * @returns {{ svg: string, bound: string[] }} bound: the fields it found
 */
export function bindByValue(svg, card) {
    let next = svg
    const bound = []
    for (const { index, text, field } of textsOf(svg)) {
        if (field) continue
        const found = fieldOfValue(text, card)
        if (!found) continue
        next = bindText(next, index, found)
        bound.push(found)
    }
    return { svg: next, bound }
}

/**
 * A design file as the card keeps it: cleaned, within its size, with its orientation.
 * Throws a TemplateError for anything that is no SVG design the app can show.
 *
 * @param {string} text the file's text
 * @returns {{ svg: string, orientation: import('./render.js').Orientation }}
 */
export function importDesign(text) {
    if (typeof text !== 'string' || text.length === 0) throw new TemplateError('no design')
    const tree = cleanSvg(text)
    const svg = serializeXml(tree)
    if (svg.length > MAX_VARIANT_LENGTH) throw new TemplateError('too large')
    return { svg, orientation: orientationOf(viewBoxOf(tree)) }
}
