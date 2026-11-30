import { describe, expect, it } from 'vitest'
import { fontKindOf, subsetFont } from './harfbuzz.js'
import { codePointsOf } from './characters.js'
import { MAX_FONT_BYTES, fontsOf, templateOf } from '../card/template.js'
import { renderBusinessCard } from '../card-template/builtins.js'

// Inter (OFL-1.1), cut to Latin, Greek and Cyrillic for the tests: tests/fixtures/fonts
// node:fs is polyfilled away under Vite: the real one, as scripts/carbon-fonts.spec.js reads it
const { readFileSync } = globalThis.process.getBuiltinModule('node:fs')
const inter = new Uint8Array(readFileSync(new URL('../../../tests/fixtures/fonts/Inter-sample.otf', import.meta.url)))
const harfbuzz = (await WebAssembly.instantiate(readFileSync(new URL('../../../node_modules/harfbuzzjs/dist/harfbuzz-subset.wasm', import.meta.url)), {})).instance.exports
const base64 = (bytes) => Buffer.from(bytes).toString('base64')

const card = {
    firstName: 'Alice',
    lastName: 'Wolkenfabrik',
    title: 'Managing director',
    phones: [{ label: 'mobile', value: '+49 170 1' }],
    alt: { el: { firstName: 'Αλίκη' } },
    businessCards: [{ id: 'le-space', name: 'Secret name', organization: 'Ле Спейс' }],
    devices: [{ peer: '12D3KooWxyz' }],
    photo: 'data:image/webp;base64,QUJD'
}

describe('the characters a card shows', () => {
    it('are those of every text of the card, its other languages and business cards, and the ellipsis', () => {
        const text = String.fromCodePoint(...codePointsOf(card))
        for (const char of 'AliceWolkenfabrikMngd+4917Αλίκη ЛеСпйс…,') expect(text, char).toContain(char)
        // a business card's name is for its owner only, and ids, devices and photos are no text
        for (const char of ['S', 'q', 'K', 'Q', 'B', 'z']) expect(text, char).not.toContain(char)
    })

    it('are each once, in order, in NFC', () => {
        const points = codePointsOf({ firstName: 'Müller Müller' })
        expect(new Set(points).size).toBe(points.length)
        expect(points).toEqual([...points].sort((a, b) => a - b))
        expect(points).toContain('ü'.codePointAt(0))
        expect(points).not.toContain(0x308)
    })
})

describe('a font cut with HarfBuzz', () => {
    it('knows TTF and OTF, and refuses WOFF and what is no font', () => {
        expect(fontKindOf(inter)).toBe('otf')
        expect(fontKindOf(new Uint8Array([0, 1, 0, 0, ...new Array(20).fill(0)]))).toBe('ttf')
        expect(fontKindOf(new Uint8Array([0x77, 0x4f, 0x46, 0x32, ...new Array(20).fill(0)]))).toBe('woff')
        expect(fontKindOf(new TextEncoder().encode('<html>not a font</html>'))).toBeUndefined()
        expect(() => subsetFont(harfbuzz, new Uint8Array([0x77, 0x4f, 0x46, 0x32, ...new Array(20).fill(0)]), [65])).toThrow(/WOFF/)
        expect(() => subsetFont(harfbuzz, new TextEncoder().encode('<html>not a font</html>'), [65])).toThrow(/no font/)
    })

    it('keeps only what the card shows: much smaller, still an OTF', () => {
        const cut = subsetFont(harfbuzz, inter, codePointsOf(card))
        expect(fontKindOf(cut)).toBe('otf')
        expect(cut.length).toBeLessThan(inter.length / 3)
        expect(cut.length).toBeLessThan(MAX_FONT_BYTES)
        // the same cut twice is the same bytes: a card saved again writes nothing new
        expect(base64(subsetFont(harfbuzz, inter, codePointsOf(card)))).toBe(base64(cut))
    })
})

describe("a card's fonts", () => {
    const data = `data:font/otf;base64,${base64(subsetFont(harfbuzz, inter, codePointsOf(card)))}`

    it('are checked: a family of letters, digits, spaces and dashes, an embedded TTF or OTF, at most two and their size', () => {
        expect(fontsOf([{ family: 'Inter', data, source: 'a'.repeat(64) }])).toEqual([{ family: 'Inter', data, source: 'a'.repeat(64) }])
        expect(fontsOf([{ family: 'Inter', data, source: 'not a hash' }])).toEqual([{ family: 'Inter', data }])
        for (const font of [{ family: 'In"ter', data }, { family: 'x;}body{', data }, { family: 'Inter', data: 'https://fonts.example/a.ttf' }, { family: 'Inter', data: 'data:font/woff2;base64,AAAA' }, { family: 'Inter' }]) {
            expect(fontsOf([font]), JSON.stringify(font).slice(0, 40)).toEqual([])
        }
        expect(fontsOf([{ family: 'A', data }, { family: 'A', data }, { family: 'B', data }, { family: 'C', data }]).map((it) => it.family)).toEqual(['A', 'B'])
        const big = `data:font/ttf;base64,${'A'.repeat(Math.ceil((MAX_FONT_BYTES + 10) * 4 / 3))}`
        expect(fontsOf([{ family: 'Big', data: big }])).toEqual([])
        expect(templateOf({ v: 1, builtin: 'classic', fonts: [{ family: 'Inter', data }] })).toEqual({ v: 1, builtin: 'classic', fonts: [{ family: 'Inter', data }] })
    })

    it("are embedded in the rendered card; on the app's own templates the first leads", () => {
        const { svg } = renderBusinessCard({ ...card, template: { v: 1, builtin: 'classic', fonts: [{ family: 'Inter', data }] } })
        expect(svg).toContain(`<style>@font-face{font-family:"Inter";src:url(${data}) format("opentype")}</style>`)
        expect(svg).toMatch(/<svg [^>]*font-family="&quot;Inter&quot;, system-ui/)
        expect(svg).toContain('Alice Wolkenfabrik')
    })
})
