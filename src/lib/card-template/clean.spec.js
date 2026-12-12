import { describe, expect, it } from 'vitest'
import { MAX_DEPTH, MAX_ELEMENTS, MAX_XML_LENGTH, TemplateError, parseXml, serializeXml } from './xml.js'
import { cleanCss, cleanSvg, viewBoxOf } from './clean.js'

const svg = (body, attributes = 'viewBox="0 0 850 550"') => `<svg xmlns="http://www.w3.org/2000/svg" ${attributes}>${body}</svg>`
const cleaned = (body, attributes) => serializeXml(cleanSvg(svg(body, attributes)))

describe('the XML of a template', () => {
    it('reads elements, attributes in either quotes, text, CDATA; skips comments and the declaration', () => {
        const root = parseXml(`<?xml version="1.0" encoding="UTF-8"?>\n<!-- made by hand --><svg a="1" b='2'><text>Max &amp; Moritz &#x263A; &#65;</text><style><![CDATA[.a{fill:red}]]></style><g/></svg>`)
        expect(root.name).toBe('svg')
        expect(root.attributes).toEqual([['a', '1'], ['b', '2']])
        expect(root.children[0].children[0].value).toBe('Max & Moritz ☺ A')
        expect(root.children[1].children[0].value).toBe('.a{fill:red}')
        expect(root.children[2]).toEqual({ type: 'element', name: 'g', attributes: [], children: [] })
    })

    it('writes back what it read, escaped', () => {
        const text = '<svg a="x &amp; &quot;y&quot;"><text>1 &lt; 2 &amp;&amp; 3 &gt; 2</text></svg>'
        expect(serializeXml(parseXml(text))).toBe(text)
    })

    it('refuses a DOCTYPE, unknown entities and a bare &: no entity expansion', () => {
        const billionLaughs = '<?xml version="1.0"?><!DOCTYPE lolz [<!ENTITY lol "lol"><!ENTITY lol2 "&lol;&lol;">]><svg><text>&lol2;</text></svg>'
        expect(() => parseXml(billionLaughs)).toThrow(TemplateError)
        expect(() => parseXml('<svg><text>&nbsp;</text></svg>')).toThrow(/unknown entity/)
        expect(() => parseXml('<svg><text>a & b</text></svg>')).toThrow(/bare &/)
        expect(() => parseXml('<svg><text>&#0;</text></svg>')).toThrow(TemplateError)
        expect(() => parseXml('<svg><text>&#xD800;</text></svg>')).toThrow(TemplateError)
    })

    it('refuses what is not well-formed', () => {
        for (const text of ['', 'svg', '<svg>', '<svg></g>', '<svg><g></svg>', '<svg a=1/>', '<svg a="1" a="2"/>', '<svg/><svg/>', 'x<svg/>', '<svg a="<"/>', '<svg><!-- open', '<svgb="1"/>', 42]) {
            expect(() => parseXml(/** @type {any} */ (text)), String(text)).toThrow(TemplateError)
        }
    })

    it('refuses what is too large, has too many elements or is nested too deep', () => {
        expect(() => parseXml(`<svg>${' '.repeat(MAX_XML_LENGTH)}</svg>`)).toThrow(/too large/)
        expect(() => parseXml(`<svg>${'<g/>'.repeat(MAX_ELEMENTS)}</svg>`)).toThrow(/too many/)
        expect(() => parseXml(`${'<g>'.repeat(MAX_DEPTH + 1)}${'</g>'.repeat(MAX_DEPTH + 1)}`)).toThrow(/too deep/)
    })
})

describe('a template, cleaned', () => {
    it('keeps shapes, text, gradients and its own data-dc attributes', () => {
        const body = '<defs><linearGradient id="g"><stop offset="0" stop-color="#fff"/></linearGradient></defs><rect width="850" height="550" fill="url(#g)"/><text id="dc-fn" x="40" y="80" font-size="40" data-dc-width="500"><tspan x="40" y="80">Max</tspan></text>'
        expect(cleaned(body)).toBe(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 850 550" width="850" height="550">${body}</svg>`)
    })

    it('drops scripts, foreign objects, links, animation and every event handler', () => {
        const out = cleaned('<script>alert(1)</script><foreignObject><div xmlns="http://www.w3.org/1999/xhtml">x</div></foreignObject><a href="https://evil.example"><text>click</text></a><rect onclick="alert(1)" onload="x" width="1"><animate attributeName="x" to="javascript:alert(1)"/><set attributeName="href" to="https://evil.example"/></rect><iframe src="https://evil.example"/>')
        expect(out).not.toMatch(/script|foreignObject|alert|evil|onclick|onload|animate|<set|iframe|click/)
        expect(out).toContain('<rect width="1"/>')
    })

    it('lets a template move by CSS alone: keyframes in its style stay, animation elements go', () => {
        const out = cleaned('<style>@keyframes turn{to{transform:rotate(360deg)}} .wheel{animation:turn 16s linear infinite}</style><g class="wheel"><rect width="1"/></g><circle r="1"><animate attributeName="r" values="1;9;1" dur="1s" repeatCount="indefinite"/><animateTransform attributeName="transform" type="rotate" to="360"/></circle>')
        expect(out).toContain('@keyframes turn{to{transform:rotate(360deg)}}')
        expect(out).toContain('<g class="wheel">')
        expect(out).not.toMatch(/<animate|attributeName/)
        // and CSS still loads nothing: a keyframe cannot reach outside either
        expect(cleaned('<style>@keyframes x{to{fill:url(https://evil.example/a.svg#b)}}</style>')).not.toContain('evil')
    })

    it('drops every reference to anywhere but the template itself', () => {
        const out = cleaned('<image href="https://tracker.example/pixel.png" width="1"/><image xlink:href="file:///etc/passwd"/><use href="https://evil.example/sprite.svg#x"/><use href="#logo"/><rect fill="url(https://evil.example/p.svg#x)" stroke="url(#ok)" filter="url( \'//evil.example\' )"/><image href="data:image/svg+xml;base64,PHN2Zy8+"/>')
        expect(out).not.toMatch(/tracker|passwd|evil|svg\+xml/)
        expect(out).toContain('<use href="#logo"/>')
        expect(out).toContain('<rect stroke="url(#ok)"/>')
    })

    it('keeps an embedded raster image, under its SVG 2 name', () => {
        const png = 'data:image/png;base64,iVBORw0KGgo='
        expect(cleaned(`<image xlink:href="${png}" width="10" height="10"/>`)).toContain(`<image href="${png}" width="10" height="10"/>`)
    })

    it('drops editors\' own elements and attributes', () => {
        const out = cleaned('<sodipodi:namedview id="x"/><g inkscape:label="Layer" sodipodi:role="line" data-name="x" id="layer"><rect width="1"/></g>')
        expect(out).toContain('<g id="layer"><rect width="1"/></g>')
        expect(out).not.toMatch(/sodipodi|inkscape|data-name/)
    })

    it('reads url() in one pass: an unclosed one costs no time and does not stay', () => {
        // a pattern with a lazy middle took seconds for 2,000 spaces here, eight times more for twice as many
        const spaces = ' '.repeat(100_000)
        const started = Date.now()
        expect(cleaned(`<rect fill="url(${spaces}" width="1"/>`)).toContain('<rect width="1"/>')
        expect(cleaned(`<rect style="fill:url(${spaces}" width="1"/>`)).toContain('<rect width="1"/>')
        expect(cleaned(`<style>.a{fill:url(${spaces}}</style><rect width="1"/>`)).not.toContain('<style')
        expect(cleanCss('url('.repeat(30_000))).toBeUndefined()
        expect(cleanCss(`.a{fill:${'url('.repeat(30_000)}#g)}`)).toBeUndefined()
        expect(Date.now() - started).toBeLessThan(2000)
        // CSS reads an unclosed url( to the end of the value: it names somewhere outside
        expect(cleaned('<rect fill="url(https://evil.example/p.svg#x" width="1"/>')).not.toContain('evil')
        expect(cleaned('<rect fill="url(\'#g\' x)" width="1"/>')).toContain('<rect width="1"/>')
        // what was read before is read as before, quoted or not, in either case
        for (const fill of ['url(#g)', 'url( #g )', 'url("#g")', "url( '#g' )", 'URL(#g)']) {
            expect(cleaned(`<rect fill="${fill.replaceAll('"', '&quot;')}" width="1"/>`), fill).toContain('fill=')
        }
        expect(cleanCss('.a{fill:url("#a");stroke:url( #b )}')).toBeDefined()
    })

    it('keeps CSS only without anything that loads or runs', () => {
        expect(cleanCss('.a { fill: url(#g); font-size: 12px }')).toBeDefined()
        for (const css of ['@import url(https://evil.example/x.css);', '.a{background:url(https://evil.example)}', '.a{x:expression(alert(1))}', '.a{background:url(javascript:alert(1))}', '.a{fill:u\\rl(x)}', '.a{fill:url(#a}', '</style><script>']) {
            expect(cleanCss(css), css).toBeUndefined()
        }
        const font = 'data:font/woff2;base64,d09GMgABAAA='
        expect(cleanCss(`@font-face{font-family:A;src:url(${font}) format("woff2")}`, { fonts: true })).toBeDefined()
        expect(cleanCss(`@font-face{font-family:A;src:url(${font})}`)).toBeUndefined()
        expect(cleanCss('@font-face{font-family:A;src:url(https://fonts.example/a.woff2)}', { fonts: true })).toBeUndefined()
        expect(cleaned('<style>@import url(https://evil.example/x.css);</style><rect style="fill:url(https://evil.example)" width="1"/>')).toBe('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 850 550" width="850" height="550"><rect width="1"/></svg>')
    })

    it('needs a size, from its viewBox or its width and height', () => {
        expect(viewBoxOf(cleanSvg(svg('', 'width="85mm" height="55mm"')))).toEqual({ x: 0, y: 0, width: 85, height: 55 })
        expect(() => cleanSvg(svg('', ''))).toThrow(/no size/)
        expect(() => cleanSvg(svg('', 'viewBox="0 0 -1 5"'))).toThrow(/no size/)
        expect(() => cleanSvg('<html/>')).toThrow(/no svg/)
    })
})
