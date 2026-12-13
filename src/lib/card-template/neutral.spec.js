import { describe, expect, it } from 'vitest'
import { NO_PHOTO, templateWithoutValues, withoutValues } from './neutral.js'
import { bindByValue, importDesign } from './import.js'
import { renderCard } from './render.js'
import { cardForContact } from '../card/business-cards.js'
import { DEFAULT_CIRCLES, fieldsOf } from '../card/circles.js'
import { designsOfCard } from '../card/design-set.js'

const alice = {
    firstName: 'Alice',
    lastName: 'Wolkenfabrik',
    title: 'Geschäftsführerin',
    phones: [{ label: 'mobile', value: '+49 170 1234567' }],
    emails: [{ label: 'private', value: 'alice@private.example' }],
    addresses: [{ label: 'home', street: 'Hidden Lane 7', postalCode: '12345', city: 'Musterstadt', countryRegion: 'Germany' }]
}
const PHOTO = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='

/** a design as a design tool exports it, drawn with her own details */
const drawn = `<svg xmlns="http://www.w3.org/2000/svg" width="850" height="550" viewBox="0 0 850 550">
<image id="dc-photo" x="700" y="40" width="100" height="100" href="${PHOTO}"/>
<text font-size="40"><tspan x="40" y="80">Alice Wolkenfabrik</tspan></text>
<text font-size="16"><tspan x="40" y="400">+49 (170) 123-4567</tspan></text>
<text font-size="16"><tspan x="40" y="430">ALICE@private.example</tspan></text>
<text font-size="16"><tspan x="40" y="460">Hidden Lane 7, 12345 Musterstadt, Germany</tspan></text>
<g id="dc-if-title"><text id="dc-title" x="40" y="120">Geschäftsführerin</text></g>
<text font-size="12"><tspan x="600" y="520">Since 2019</tspan></text>
</svg>`
const design = bindByValue(importDesign(drawn).svg, alice).svg
const HERS = ['Alice', 'Wolkenfabrik', '170', 'private.example', 'Hidden Lane', 'Musterstadt', 'Geschäftsführerin', PHOTO]

describe('a design as it leaves its owner', () => {
    it('is kept as it was drawn on her own devices: her values are in it', () => {
        for (const hers of HERS) expect(design, hers).toContain(hers)
    })

    it('says the name of each field instead of what it was drawn with, and keeps its fixed text', () => {
        const out = withoutValues(design)
        for (const hers of HERS) expect(out, hers).not.toContain(hers)
        expect(out).toContain('<tspan x="40" y="80">fn</tspan>')
        expect(out).toContain('>tel-mobile<')
        expect(out).toContain('>email-private<')
        expect(out).toContain('>adr-home<')
        expect(out).toContain('<g id="dc-if-title"><text id="dc-title" x="40" y="120">title</text></g>')
        expect(out).toContain(`href="${NO_PHOTO}"`)
        expect(out).toContain('Since 2019')
        // done once: what has no value in it stays the very text it is
        expect(withoutValues(out)).toBe(out)
        expect(withoutValues('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1" width="1" height="1"><text x="0" y="1">Hello</text></svg>')).toBe(
            '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1" width="1" height="1"><text x="0" y="1">Hello</text></svg>'
        )
        // what is no design stays what it is: whoever renders it says so
        expect(withoutValues('<p>no design</p>')).toBe('<p>no design</p>')
        expect(withoutValues(undefined)).toBeUndefined()
    })

    it('shows the same card: every placeholder takes the reader\'s copy, or goes', () => {
        const reader = { firstName: 'Alice', lastName: 'Wolkenfabrik' }
        expect(renderCard([withoutValues(design)], reader).svg).toBe(renderCard([design], reader).svg)
        expect(renderCard([withoutValues(design)], { ...alice, photo: PHOTO }).svg).toBe(renderCard([design], { ...alice, photo: PHOTO }).svg)
        expect(renderCard([withoutValues(design)], reader).svg).not.toMatch(/>fn<|tel-mobile|title</)
    })

    it('goes to a contact without them, whatever their circle shows', () => {
        const own = { ...alice, template: { v: 1, variants: [design] } }
        // a circle that shows none of her entries: the name only
        const fields = fieldsOf({ ...DEFAULT_CIRCLES, circles: [{ id: 'name-only', name: 'Name only', fields: [] }] }, 'name-only')
        for (const options of [{ fields }, {}]) {
            const theirs = JSON.stringify(cardForContact(own, options).template)
            for (const hers of HERS) expect(theirs, hers).not.toContain(hers)
            expect(theirs).toContain('Since 2019')
        }
        // her own card is not touched
        expect(own.template.variants[0]).toBe(design)
        // one of the app's own designs, and no design at all, stay what they are
        const builtin = { v: 1, builtin: 'classic' }
        expect(templateWithoutValues(builtin)).toBe(builtin)
        expect(templateWithoutValues(undefined)).toBeUndefined()
        const neutral = { v: 1, variants: [withoutValues(design)] }
        expect(templateWithoutValues(neutral)).toBe(neutral)
    })

    it('goes into a set of designs without them', () => {
        const own = { ...alice, businessCards: [{ id: 'studio', name: 'Studio', template: { v: 1, variants: [design] } }] }
        const [inSet] = designsOfCard(own)
        const text = JSON.stringify(inSet)
        for (const hers of HERS) expect(text, hers).not.toContain(hers)
        expect(text).toContain('Since 2019')
    })
})
