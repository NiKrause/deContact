import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { addDocumentFonts, familiesForMeasuring, pageFamily } from './document-fonts.js'
import { isFamily } from '../card/template.js'

describe("a card's fonts in the page", () => {
    /** what the page was given: the family of each FontFace added to document.fonts */
    const inPage = []
    const before = { FontFace: globalThis.FontFace, document: globalThis.document }
    beforeAll(() => {
        globalThis.FontFace = class {
            constructor(family, bytes) {
                Object.assign(this, { family, bytes })
            }
            async load() {
                if (this.bytes.length === 0) throw new Error('no font')
            }
        }
        globalThis.document = { fonts: { add: (face) => inPage.push(face.family) } }
    })
    afterAll(() => {
        globalThis.FontFace = before.FontFace
        globalThis.document = before.document
    })

    const data = (text) => `data:font/ttf;base64,${btoa(text)}`

    it('are added under a name of the page, never under the one the card gives', async () => {
        expect(familiesForMeasuring('"IBM Plex Sans", sans-serif')).toBe('"IBM Plex Sans", sans-serif')
        // a card that calls its font like the app's own
        expect(await addDocumentFonts([{ family: 'IBM Plex Sans', data: data('glyphs of somebody else') }, { family: 'Brand', data: data('brand') }])).toBe(true)
        expect(inPage).toEqual([pageFamily('IBM Plex Sans'), pageFamily('Brand')])
        expect(inPage).not.toContain('IBM Plex Sans')
        // once per font
        expect(await addDocumentFonts([{ family: 'Brand', data: data('brand') }])).toBe(false)
        expect(inPage).toHaveLength(2)
    })

    it('have a page name no card can give its font', () => {
        expect(isFamily('IBM Plex Sans')).toBe(true)
        expect(isFamily(pageFamily('IBM Plex Sans'))).toBe(false)
        expect(isFamily(pageFamily('Brand'))).toBe(false)
    })

    it('are what the measure asks for first, the list after it', () => {
        expect(familiesForMeasuring('"Brand", sans-serif')).toBe(`"${pageFamily('Brand')}", "Brand", sans-serif`)
        expect(familiesForMeasuring("'brand',serif")).toBe(`"${pageFamily('brand')}", 'brand', serif`)
        expect(familiesForMeasuring('Brand')).toBe(`"${pageFamily('Brand')}", Brand`)
        expect(familiesForMeasuring('Georgia, serif')).toBe('Georgia, serif')
        expect(familiesForMeasuring(undefined)).toBeUndefined()
    })

    it('are left out when they cannot be read or their name would end its quotes', async () => {
        expect(await addDocumentFonts([{ family: 'Broken', data: 'data:font/ttf;base64,' }, { family: 'A" , "IBM Plex Sans', data: data('x') }, {}])).toBe(false)
        expect(familiesForMeasuring('Broken, serif')).toBe('Broken, serif')
        expect(inPage).toHaveLength(2)
    })
})
