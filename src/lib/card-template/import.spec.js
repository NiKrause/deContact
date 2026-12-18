import { describe, expect, it } from 'vitest'
import { BINDABLE_FIELDS, bindByValue, bindText, fieldOfValue, importDesign, textsOf } from './import.js'
import { renderCard } from './render.js'
import { TemplateError } from './xml.js'

// node:fs is polyfilled away under Vite: the real one, as scripts/carbon-fonts.spec.js reads it
const { readFileSync } = globalThis.process.getBuiltinModule('node:fs')
const leSpace = readFileSync(new URL('../../../docs/templates/le-space-business-card.svg', import.meta.url), 'utf8')

const alice = {
    lang: 'de',
    firstName: 'Alice',
    lastName: 'Wolkenfabrik',
    organization: 'Wolkenfabrik GmbH',
    title: 'Geschäftsführerin',
    alt: { en: { title: 'Managing director' } },
    phones: [
        { label: 'mobile', value: '+49 170 1234567' },
        { label: 'work', value: '030 999 12' }
    ],
    emails: [{ label: 'work', value: 'alice@wolkenfabrik.example' }],
    addresses: [{ label: 'work', street: 'Fabrikstraße 2', postalCode: '12345', city: 'Musterstadt', countryRegion: 'Germany' }],
    social: [{ network: 'website', handle: 'https://wolkenfabrik.example' }]
}

/** a design as a design tool exports it: texts in tspans, layer names as ids, nothing bound */
const figma = `<svg xmlns="http://www.w3.org/2000/svg" width="850" height="550" viewBox="0 0 850 550" fill="none">
<rect width="850" height="550" fill="#123"/>
<text id="Name" fill="white" xml:space="preserve" font-size="40"><tspan x="40" y="80">Alice Wolkenfabrik</tspan></text>
<text id="Role" fill="white" font-size="20"><tspan x="40" y="120">GESCHÄFTSFÜHRERIN</tspan></text>
<text fill="white" font-size="16"><tspan x="40" y="400">+49 (170) 123 45 67</tspan></text>
<text fill="white" font-size="16"><tspan x="40" y="430">ALICE@wolkenfabrik.example</tspan></text>
<text fill="white" font-size="16"><tspan x="40" y="460">www.wolkenfabrik.example</tspan></text>
<text fill="white" font-size="16"><tspan x="40" y="490">Musterstadt</tspan></text>
<text fill="white" font-size="12"><tspan x="600" y="520">Since 2019</tspan></text>
<script>alert(1)</script>
</svg>`

describe('a design of one\'s own, imported', () => {
    it('is cleaned and kept as it renders, with its orientation', () => {
        const { svg, orientation } = importDesign(figma)
        expect(orientation).toBe('landscape')
        expect(svg).not.toContain('<script')
        expect(svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 850 550"')).toBe(true)
        expect(() => importDesign('<html><body>no</body></html>')).toThrow(TemplateError)
        expect(() => importDesign('')).toThrow(TemplateError)
    })

    it('lists its texts, and what each is bound to', () => {
        const texts = textsOf(importDesign(figma).svg)
        expect(texts.map((it) => it.text)).toEqual(['Alice Wolkenfabrik', 'GESCHÄFTSFÜHRERIN', '+49 (170) 123 45 67', 'ALICE@wolkenfabrik.example', 'www.wolkenfabrik.example', 'Musterstadt', 'Since 2019'])
        expect(texts.every((it) => it.field === '')).toBe(true)
        expect(textsOf(importDesign(leSpace).svg).filter((it) => it.field).map((it) => it.field)).toEqual(['fn', 'title', 'tel', 'email', 'social-website', 'adr-country'])
    })

    it('binds by value the texts that say what her card says, written however', () => {
        const { svg, bound } = bindByValue(importDesign(figma).svg, alice)
        expect(bound).toEqual(['fn', 'title', 'tel-mobile', 'email-work', 'social-website', 'adr-city'])
        expect(textsOf(svg).map((it) => it.field)).toEqual(['fn', 'title', 'tel-mobile', 'email-work', 'social-website', 'adr-city', ''])
        // the fixed text stays fixed, and the design shows the card
        const shown = renderCard([svg], { ...alice, firstName: 'Alicia' }).svg
        expect(shown).toContain('Alicia Wolkenfabrik')
        expect(shown).toContain('Since 2019')
        expect(fieldOfValue('Wolkenfabrik, Alice', alice)).toBe('fn')
        expect(fieldOfValue('03099912', alice)).toBe('tel-work')
        expect(fieldOfValue('Hello', alice)).toBeUndefined()
        // her country however it is written: its name in her card's language, in English, its code
        for (const text of ['Deutschland', 'Germany', 'DE']) expect(fieldOfValue(text, alice), text).toBe('adr-country')
        expect(fieldOfValue('Österreich', alice)).toBeUndefined()
    })

    it('binds by choice, and makes a bound text fixed again', () => {
        let svg = importDesign(figma).svg
        svg = bindText(svg, 6, 'org')
        expect(textsOf(svg)[6].field).toBe('org')
        expect(renderCard([svg], alice).svg).toContain('Wolkenfabrik GmbH')
        svg = bindText(svg, 6, '')
        expect(textsOf(svg)[6].field).toBe('')
        expect(renderCard([svg], alice).svg).toContain('Since 2019')
        expect(() => bindText(svg, 6, 'not-a-field')).toThrow(TemplateError)
        expect(() => bindText(svg, 99, 'fn')).toThrow(TemplateError)
        expect(BINDABLE_FIELDS).toContain('social-website')
        expect(BINDABLE_FIELDS).not.toContain('social-other')
    })

    it("the Le-Space card shows Nico's in German and in English", () => {
        const nico = {
            lang: 'de',
            firstName: 'Nico',
            lastName: 'Krause',
            title: 'Geschäftsführer',
            alt: { en: { title: 'CEO' } },
            phones: [{ label: 'mobile', value: '+49 174 9 89 19 49' }],
            emails: [{ label: 'work', value: 'nico.krause@le-space.de' }],
            addresses: [{ label: 'work', countryRegion: 'Germany' }],
            social: [{ network: 'website', handle: 'https://le-space.de' }]
        }
        const { svg } = importDesign(leSpace)
        const german = renderCard([svg], nico).svg
        expect(german).toContain('>Geschäftsführer<')
        // the country by its name in the card's language
        for (const value of ['Nico Krause', '+49 174 9 89 19 49', 'nico.krause@le-space.de', '>le-space.de<', '>Deutschland<', '#0B0E15', '#FF6B5B']) expect(german).toContain(value)
        const english = renderCard([svg], nico, { language: 'en' }).svg
        expect(english).toContain('>CEO<')
        expect(english).toContain('>Germany<')
        // without a website, its line goes, label and all
        const plainCard = renderCard([svg], { ...nico, social: [] }).svg
        expect(plainCard).not.toContain('>web<')
        expect(plainCard).toContain('>mail<')
    })
})
