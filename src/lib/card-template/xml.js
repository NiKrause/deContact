/**
 * A small, strict XML parser and serializer for business card templates
 * (docs/business-card-templates.md, Rendering).
 *
 * The browser's DOMParser is a Trusted Types sink and would need a policy of its own; this
 * parser needs none and runs the same in the tests. It reads what design tools export as SVG
 * and refuses the rest:
 *
 * - elements, attributes in single or double quotes, text, CDATA (as text);
 * - comments and processing instructions (`<?xml …?>`) are skipped;
 * - a DOCTYPE is refused: no internal subset, no entity of its own, so no entity expansion;
 * - entities: the five of XML and numeric character references; any other is refused;
 * - limits on size, elements and depth (MAX_*), so a template cannot make the app parse for
 *   long.
 *
 * The tree is plain data: `{ type: 'element', name, attributes: [[name, value]], children }`
 * and `{ type: 'text', value }`. serialize writes it back, escaping every text and value, so
 * whatever comes out is well-formed and says only what the tree holds.
 */

/** the longest template text parsed, in UTF-16 units */
export const MAX_XML_LENGTH = 256 * 1024
/** the most elements in one template */
export const MAX_ELEMENTS = 4000
/** the deepest nesting of elements */
export const MAX_DEPTH = 48

export class TemplateError extends Error {
    /** @param {string} reason */
    constructor(reason) {
        super(reason)
        this.name = 'TemplateError'
    }
}

const NAME = /[A-Za-z_:][A-Za-z0-9_:.-]*/y
const SPACE = /[ \t\r\n]*/y
const ENTITIES = { lt: '<', gt: '>', amp: '&', quot: '"', apos: "'" }

/** text with its entities replaced; an unknown entity or a bare & is refused */
function decode(text) {
    if (!text.includes('&')) return text
    return text.replace(/&([^;\s&]{0,32});|&/g, (match, entity) => {
        if (entity === undefined) throw new TemplateError('a bare & in the text')
        if (Object.hasOwn(ENTITIES, entity)) return ENTITIES[entity]
        const number = /^#x([0-9a-f]{1,6})$/i.exec(entity) ?? /^#([0-9]{1,7})$/.exec(entity)
        if (!number) throw new TemplateError(`an unknown entity: &${entity};`)
        const code = Number.parseInt(number[1], entity[1] === 'x' || entity[1] === 'X' ? 16 : 10)
        if (code === 0 || code > 0x10ffff || (code >= 0xd800 && code <= 0xdfff)) throw new TemplateError('a character reference to no character')
        return String.fromCodePoint(code)
    })
}

/**
 * The document element of `text`, as a tree. Throws a TemplateError for anything that is not
 * well-formed or not allowed (see above).
 *
 * @param {string} text
 * @returns {{ type: 'element', name: string, attributes: [string, string][], children: any[] }}
 */
export function parseXml(text) {
    if (typeof text !== 'string') throw new TemplateError('not text')
    if (text.length > MAX_XML_LENGTH) throw new TemplateError('too large')
    let at = text.charCodeAt(0) === 0xfeff ? 1 : 0
    let elements = 0
    /** @type {any[]} */
    const stack = []
    let root

    const fail = (reason) => {
        throw new TemplateError(`${reason} at ${at}`)
    }
    const skipSpace = () => {
        SPACE.lastIndex = at
        SPACE.exec(text)
        at = SPACE.lastIndex
    }
    const name = () => {
        NAME.lastIndex = at
        const match = NAME.exec(text)
        if (!match) fail('a name expected')
        at = NAME.lastIndex
        return match[0]
    }

    while (at < text.length) {
        if (text.startsWith('<!--', at)) {
            const end = text.indexOf('-->', at + 4)
            if (end < 0) fail('a comment without end')
            at = end + 3
        } else if (text.startsWith('<?', at)) {
            const end = text.indexOf('?>', at + 2)
            if (end < 0) fail('a processing instruction without end')
            at = end + 2
        } else if (text.startsWith('<!DOCTYPE', at) || text.startsWith('<!doctype', at)) {
            fail('a DOCTYPE')
        } else if (text.startsWith('<![CDATA[', at)) {
            const end = text.indexOf(']]>', at + 9)
            if (end < 0 || stack.length === 0) fail('CDATA outside an element')
            stack.at(-1).children.push({ type: 'text', value: text.slice(at + 9, end) })
            at = end + 3
        } else if (text.startsWith('</', at)) {
            at += 2
            const closing = name()
            skipSpace()
            if (text[at] !== '>') fail('> expected')
            at++
            const open = stack.pop()
            if (!open || open.name !== closing) fail(`</${closing}> without its start`)
            if (stack.length === 0) root = open
        } else if (text[at] === '<') {
            if (root) fail('a second document element')
            at++
            const element = { type: 'element', name: name(), attributes: [], children: [] }
            if (++elements > MAX_ELEMENTS) fail('too many elements')
            if (stack.length >= MAX_DEPTH) fail('nested too deep')
            for (;;) {
                const before = at
                skipSpace()
                if (text[at] === '>' || text.startsWith('/>', at)) break
                if (at === before) fail('a space before the attribute expected')
                const attribute = name()
                skipSpace()
                if (text[at] !== '=') fail('= expected')
                at++
                skipSpace()
                const quote = text[at]
                if (quote !== '"' && quote !== "'") fail('a quoted value expected')
                const end = text.indexOf(quote, at + 1)
                if (end < 0) fail('a value without end')
                const raw = text.slice(at + 1, end)
                if (raw.includes('<')) fail('< in a value')
                if (element.attributes.some(([existing]) => existing === attribute)) fail(`${attribute} twice`)
                element.attributes.push([attribute, decode(raw)])
                at = end + 1
            }
            if (text.startsWith('/>', at)) {
                at += 2
                if (stack.length === 0) root = element
                else stack.at(-1).children.push(element)
            } else {
                at++
                if (stack.length > 0) stack.at(-1).children.push(element)
                stack.push(element)
            }
        } else {
            const end = text.indexOf('<', at)
            const raw = text.slice(at, end < 0 ? text.length : end)
            if (stack.length === 0) {
                if (raw.trim() !== '') fail('text outside the document element')
            } else {
                stack.at(-1).children.push({ type: 'text', value: decode(raw) })
            }
            at = end < 0 ? text.length : end
        }
    }
    if (stack.length > 0) throw new TemplateError(`<${stack.at(-1).name}> without its end`)
    if (!root) throw new TemplateError('no document element')
    return root
}

const escapeText = (value) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const escapeValue = (value) => escapeText(value).replace(/"/g, '&quot;')

/**
 * A tree as XML text: every text and value escaped, an element without children closed at
 * once.
 *
 * @param {any} node
 * @returns {string}
 */
export function serializeXml(node) {
    if (node.type === 'text') return escapeText(node.value)
    const attributes = node.attributes.map(([name, value]) => ` ${name}="${escapeValue(value)}"`).join('')
    if (node.children.length === 0) return `<${node.name}${attributes}/>`
    return `<${node.name}${attributes}>${node.children.map(serializeXml).join('')}</${node.name}>`
}

/** the value of an attribute of an element, or undefined */
export const attributeOf = (element, name) => element.attributes.find(([key]) => key === name)?.[1]

/**
 * An element with an attribute set where it was, or added at the end; undefined removes it.
 * A new element: the old one stays as it was.
 */
export function withAttribute(element, name, value) {
    if (value === undefined) return { ...element, attributes: element.attributes.filter(([key]) => key !== name) }
    const known = element.attributes.some(([key]) => key === name)
    const attributes = known ? element.attributes.map(([key, old]) => [key, key === name ? value : old]) : [...element.attributes, [name, value]]
    return { ...element, attributes }
}
