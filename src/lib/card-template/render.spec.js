import { describe, expect, it } from 'vitest'
import { fullNameOf, placeholderOf, valueOf } from './fields.js'
import { MIN_FIT, fillTemplate } from './fill.js'
import { orientationOf, renderCard, svgUrl, variantFor } from './render.js'
import { cleanSvg } from './clean.js'
import { serializeXml } from './xml.js'
import { BUILTINS, BUILTIN_IDS, DEFAULT_TEMPLATE, EXTRAS, builtinOf, coverOf, melodyOf, renderBusinessCard as renderWithTemplate, renderCover, variantsOf } from './builtins.js'
import { viewBoxOf } from './clean.js'
import { templateOf } from '../card/template.js'
import { graphemesOf } from '../card/text.js'

const PHOTO = 'data:image/webp;base64,UklGRg=='

const alice = {
	lang: 'en',
	firstName: 'Alice',
	lastName: 'Wolkenfabrik',
	organization: 'Cloud factory Ltd',
	title: 'Managing director',
	alt: { ar: { firstName: 'أليس', title: 'المديرة العامة' } },
	photo: PHOTO,
	phones: [
		{ label: 'mobile', value: '+49 170 1' },
		{ label: 'work', value: '+49 30 2' }
	],
	emails: [{ label: 'work', value: 'alice@example.com' }],
	addresses: [{ label: 'work', street: 'Fabrikstraße 2', postalCode: '12345', city: 'Musterstadt', countryRegion: '', alt: { ar: { city: 'مدينة' } } }],
	social: [
		{ network: 'website', handle: 'https://wolkenfabrik.example/' },
		{ network: 'github', handle: 'alice' }
	]
}

/** a fake measure: every character 0.6 of the font size wide */
const measure = (text, font) => graphemesOf(text).length * font.size * 0.6

const template = (body, box = '0 0 850 550') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}" font-size="20">${body}</svg>`
const filled = (body, card = alice, options = {}) => serializeXml(fillTemplate(cleanSvg(template(body)), card, options))

describe('the placeholders of a template', () => {
	it('name a field and, optionally, a language', () => {
		expect(placeholderOf('dc-fn')).toEqual({ field: 'fn', language: '' })
		expect(placeholderOf('dc-adr-work-city')).toEqual({ field: 'adr-work-city', language: '' })
		expect(placeholderOf('dc-fn@ar')).toEqual({ field: 'fn', language: 'ar' })
		// a design tool writes a space in a layer's name as _
		expect(placeholderOf('dc-title_zh-Hant')).toEqual({ field: 'title', language: 'zh-hant' })
		for (const id of [undefined, '', 'name', 'dc-', 'dc-fn@', 'x-dc-fn']) expect(placeholderOf(id)).toBeUndefined()
	})

	it('show the fields of the card', () => {
		const values = Object.fromEntries(['fn', 'n-given', 'n-family', 'org', 'title', 'tel', 'tel-work', 'tel-2', 'tel-home', 'email', 'adr', 'adr-work-city', 'adr-postalcode', 'adr-1-street', 'social-website', 'social-github', 'social-x', 'nothing', 'tel-work-extra', 'adr-work-moon'].map((field) => [field, valueOf(field, alice)]))
		expect(values).toEqual({
			fn: 'Alice Wolkenfabrik',
			'n-given': 'Alice',
			'n-family': 'Wolkenfabrik',
			org: 'Cloud factory Ltd',
			title: 'Managing director',
			tel: '+49 170 1',
			'tel-work': '+49 30 2',
			'tel-2': '+49 30 2',
			'tel-home': '',
			email: 'alice@example.com',
			adr: 'Fabrikstraße 2, 12345 Musterstadt',
			'adr-work-city': 'Musterstadt',
			'adr-postalcode': '12345',
			'adr-1-street': 'Fabrikstraße 2',
			'social-website': 'wolkenfabrik.example',
			'social-github': 'alice',
			'social-x': '',
			nothing: '',
			'tel-work-extra': '',
			'adr-work-moon': ''
		})
	})

	it('show a field in another language, the default where that language has none', () => {
		expect(valueOf('fn', alice, 'ar')).toBe('أليس Wolkenfabrik')
		expect(valueOf('title', alice, 'ar')).toBe('المديرة العامة')
		expect(valueOf('org', alice, 'ar')).toBe('Cloud factory Ltd')
		expect(valueOf('adr-city', alice, 'ar')).toBe('مدينة')
	})

	it('name the country in the language of the values: the one shown, the card\'s, else the one on screen', () => {
		/** @param {any} card @param {string} countryRegion */
		const at = (card, countryRegion) => ({ ...card, addresses: [{ ...card.addresses[0], countryRegion }] })
		const withCountry = at(alice, 'DE')
		expect(valueOf('adr-country', withCountry)).toBe('Germany')
		expect(valueOf('adr-country', withCountry, 'ar')).toBe('ألمانيا')
		expect(valueOf('adr', withCountry, '', 'de')).toBe('Fabrikstraße 2, 12345 Musterstadt, Germany')
		// a card that does not say its language: the one on screen
		const unsaid = { ...withCountry, lang: undefined }
		expect(valueOf('adr-countryregion', unsaid, '', 'de')).toBe('Deutschland')
		expect(valueOf('adr', unsaid, '', 'de')).toBe('Fabrikstraße 2, 12345 Musterstadt, Deutschland')
		expect(valueOf('adr-country', unsaid)).toBe('Germany')
		// written as text before: as it was written; mapped where it names one country
		expect(valueOf('adr-country', at(alice, 'Musterland'), 'ar')).toBe('Musterland')
		expect(valueOf('adr-country', at(unsaid, 'Deutschland'), '', 'en')).toBe('Germany')
		expect(renderCard(['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><text id="dc-adr-country">x</text></svg>'], unsaid, { locale: 'de' }).svg).toContain('>Deutschland<')
	})

	it('put a name in the order of its language', () => {
		expect(fullNameOf({ firstName: 'Anna', lastName: 'Kovács' })).toBe('Anna Kovács')
		expect(fullNameOf({ firstName: 'Anna', lastName: 'Kovács' }, 'hu')).toBe('Kovács Anna')
		expect(fullNameOf({ firstName: '小明', lastName: '王' })).toBe('王小明')
		expect(fullNameOf({ firstName: '민준', lastName: '김' })).toBe('김민준')
		expect(fullNameOf({ firstName: 'Xiaoming', lastName: 'Wang' }, 'zh')).toBe('Wang Xiaoming')
		expect(fullNameOf({ firstName: '', lastName: 'Wang' })).toBe('Wang')
	})
})

describe('a template filled with a card', () => {
	it('shows the values, in the first tspan as design tools export text', () => {
		const out = filled('<text id="dc-fn" x="10" y="40"><tspan x="10" y="40">Max</tspan><tspan x="10" y="60">Mustermann</tspan></text><text id="dc-title" x="10" y="80">Sample</text>')
		expect(out).toContain('<text id="dc-fn" x="10" y="40"><tspan x="10" y="40">Alice Wolkenfabrik</tspan></text>')
		expect(out).toContain('<text id="dc-title" x="10" y="80">Managing director</text>')
		expect(out).not.toMatch(/Max|Mustermann|Sample/)
	})

	it('leaves out a placeholder without a value, a group whose field is empty, and ids that name no field', () => {
		const card = { firstName: 'Bob' }
		const out = filled('<text id="dc-fn" x="1" y="1">x</text><text id="dc-org" x="1" y="1">Example Ltd</text><g id="dc-if-org"><text x="1" y="1">at</text></g><g id="dc-if-fn"><rect width="1"/></g><text id="dc-qr" x="1" y="1">qr</text><rect id="dc-org" width="2"/>', card)
		expect(out).toBe('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 850 550" width="850" height="550" font-size="20"><text id="dc-fn" x="1" y="1">Bob</text><g id="dc-if-fn"><rect width="1"/></g></svg>')
	})

	it('shows the photo only on an image, and only one that may be shown', () => {
		const body = '<image id="dc-photo" width="10" height="10" href="data:image/png;base64,iVBORw0KGgo="/>'
		expect(filled(body)).toContain(`<image id="dc-photo" width="10" height="10" href="${PHOTO}"/>`)
		expect(filled(body, { ...alice, photo: undefined })).not.toContain('<image')
		expect(filled(body, { ...alice, photo: 'https://tracker.example/me.png' })).not.toContain('<image')
	})

	it('a language for every placeholder, or one placeholder in its own', () => {
		expect(filled('<text id="dc-title" x="1" y="1">x</text>', alice, { language: 'ar' })).toContain('المديرة العامة')
		expect(filled('<text id="dc-title@ar" x="1" y="1">x</text><text id="dc-title" x="1" y="1">x</text>')).toMatch(/المديرة العامة.*Managing director/)
	})

	it('fits a text into its box: a smaller font, down to half its size, then cut with …', () => {
		// "Alice Wolkenfabrik": 18 characters, 18 × 20 × 0.6 = 216 wide at size 20
		const fits = filled('<text id="dc-fn" x="10" y="40" data-dc-width="300">x</text>', alice, { measure })
		expect(fits).toContain('<text id="dc-fn" x="10" y="40">Alice Wolkenfabrik</text>')
		const smaller = filled('<text id="dc-fn" x="10" y="40" data-dc-width="162">x</text>', alice, { measure })
		expect(smaller).toContain('font-size="15"')
		expect(smaller).toContain('>Alice Wolkenfabrik<')
		const cut = filled('<text id="dc-fn" x="10" y="40" data-dc-width="60">x</text>', alice, { measure })
		expect(cut).toContain(`font-size="${20 * MIN_FIT}"`)
		// 10 characters of 6 fit into 60: nine and …
		expect(cut).toContain('>Alice Wol…<')
		// without a box of its own: from its anchor to the template's edge
		expect(filled('<text id="dc-fn" x="790" y="40">x</text>', alice, { measure })).toMatch(/font-size="(\d+(\.\d+)?)"/)
	})

	it('sets a value in a right-to-left script from the other end of its box', () => {
		const out = filled('<text id="dc-title" x="10" y="40" data-dc-width="300"><tspan x="10" y="40">x</tspan></text>', alice, { language: 'ar', measure })
		// with direction rtl an SVG text's start is its right end: at the right edge of the box
		expect(out).toContain('<text id="dc-title" x="310" y="40" direction="rtl" text-anchor="start"><tspan x="310" y="40">')
		// a text anchored at its end stays at that edge
		expect(filled('<text id="dc-title" x="500" y="40" text-anchor="end">x</text>', alice, { language: 'ar' })).toContain('x="500" y="40" text-anchor="start" direction="rtl"')
		// a centred text stays centred
		expect(filled('<text id="dc-title" x="400" y="40" text-anchor="middle">x</text>', alice, { language: 'ar' })).toContain('<text id="dc-title" x="400" y="40" text-anchor="middle" direction="rtl">')
	})
})

describe('a card rendered', () => {
	it('chooses the variant of the orientation asked for, else the first', () => {
		const landscape = template('', '0 0 850 550')
		const portrait = template('', '0 0 550 850')
		expect(variantFor([landscape, portrait], 'portrait').orientation).toBe('portrait')
		expect(variantFor([landscape, portrait], 'landscape').orientation).toBe('landscape')
		expect(variantFor([portrait], 'landscape').orientation).toBe('portrait')
		expect(orientationOf({ width: 5, height: 5 })).toBe('square')
	})

	it('is a data URL of the filled SVG, with its size', () => {
		const card = renderCard(BUILTINS.classic, alice, { measure })
		expect(card).toMatchObject({ orientation: 'landscape', width: 850, height: 550 })
		expect(card.url).toBe(svgUrl(card.svg))
		expect(decodeURIComponent(card.url.slice('data:image/svg+xml;charset=utf-8,'.length))).toBe(card.svg)
		expect(card.svg).toContain('Alice Wolkenfabrik')
		expect(card.svg).not.toContain('Mustermann')
	})
})

describe("the app's own templates", () => {
	it('each renders a card, in every orientation it has, with nothing left of the sample', () => {
		for (const id of BUILTIN_IDS) {
			for (const orientation of ['landscape', 'portrait']) {
				const { svg } = renderCard(BUILTINS[id], alice, { orientation, measure })
				expect(svg, id).toContain('Alice Wolkenfabrik')
				expect(svg, id).toContain('+49 170 1')
				expect(svg, id).toContain(PHOTO)
				for (const sample of ['Mustermann', 'Example Ltd', 'max@example.com', '>example.com<', 'iVBORw0KGgo']) expect(svg, `${id}: ${sample}`).not.toContain(sample)
			}
		}
		// Bold follows the device; Classic and Minimal keep their format
		expect(renderCard(BUILTINS.bold, alice, { orientation: 'portrait' }).orientation).toBe('portrait')
		expect(renderCard(BUILTINS.classic, alice, { orientation: 'portrait' }).orientation).toBe('landscape')
		expect(renderCard(BUILTINS.minimal, alice, { orientation: 'landscape' }).orientation).toBe('portrait')
	})

	it('a card names one by its id; without one, or with one unknown, the default', () => {
		expect(variantsOf({ v: 1, builtin: 'bold' })).toBe(BUILTINS.bold)
		expect(variantsOf({ v: 1, builtin: 'from-a-newer-app' })).toBe(BUILTINS[DEFAULT_TEMPLATE])
		expect(variantsOf(undefined)).toBe(BUILTINS[DEFAULT_TEMPLATE])
		const own = { v: 1, variants: [template('')] }
		expect(variantsOf(own)).toEqual(own.variants)
		expect(builtinOf({ v: 1, builtin: 'minimal' })).toBe('minimal')
		expect(builtinOf(undefined)).toBe(DEFAULT_TEMPLATE)
		expect(builtinOf(own)).toBeUndefined()
	})
})

describe('the template a card carries', () => {
	it('is checked: a built-in id, or one or two variants of a size', () => {
		expect(templateOf({ v: 1, builtin: 'bold' })).toEqual({ v: 1, builtin: 'bold' })
		expect(templateOf({ v: 1, variants: ['<svg/>'], extra: 'gone' })).toEqual({ v: 1, variants: ['<svg/>'] })
		for (const value of [undefined, null, 'x', { v: 2, builtin: 'bold' }, { v: 1, builtin: 'Bad Id' }, { v: 1, variants: [] }, { v: 1, variants: ['a', 'b', 'c'] }, { v: 1, variants: [42] }, { v: 1, variants: ['x'.repeat(128 * 1024 + 1)] }]) {
			expect(templateOf(value)).toBeUndefined()
		}
	})
})

describe('the lines of a group data-dc-stack', () => {
	it('are taken in their order by the texts that are left: no gap where a field is empty', () => {
		const body = '<g data-dc-stack=""><text id="dc-tel" x="1" y="100">t</text><text id="dc-email" x="1" y="150"><tspan x="1" y="150">e</tspan></text><text id="dc-adr" x="1" y="200">a</text></g>'
		const out = filled(body, { firstName: 'Bob', addresses: [{ label: 'home', city: 'Berlin' }] })
		expect(out).toContain('<g><text id="dc-adr" x="1" y="100">Berlin</text></g>')
		const two = filled(body, { emails: [{ label: 'work', value: 'bob@example.com' }], addresses: [{ label: 'home', city: 'Berlin' }] })
		expect(two).toContain('<text id="dc-email" x="1" y="100"><tspan x="1" y="100">bob@example.com</tspan></text><text id="dc-adr" x="1" y="150">Berlin</text>')
	})
})

describe('a card on the whole screen (decision 8)', async () => {
	const { formatsOf, renderBusinessCard, viewOf } = await import('./builtins.js')

	it('is shown in its template format; turned when the device is held the other way, unless the screen could be locked', () => {
		expect(viewOf(['landscape'], 'landscape')).toEqual({ shown: 'landscape', turned: false })
		expect(viewOf(['landscape'], 'portrait')).toEqual({ shown: 'landscape', turned: true })
		expect(viewOf(['landscape'], 'portrait', { locked: true })).toEqual({ shown: 'landscape', turned: false })
		expect(viewOf(['portrait'], 'landscape')).toEqual({ shown: 'portrait', turned: true })
		expect(viewOf(['square'], 'portrait')).toEqual({ shown: 'square', turned: false })
	})

	it('a template with both formats follows the device', () => {
		expect(viewOf(['landscape', 'portrait'], 'portrait')).toEqual({ shown: 'portrait', turned: false })
		expect(viewOf(['landscape', 'portrait'], 'landscape')).toEqual({ shown: 'landscape', turned: false })
	})

	it("knows the formats of a card's template, and renders the default when its own cannot be", () => {
		expect(formatsOf({ template: { v: 1, builtin: 'bold' } })).toEqual(['landscape', 'portrait'])
		expect(formatsOf({ template: { v: 1, builtin: 'minimal' } })).toEqual(['portrait'])
		expect(formatsOf({ template: { v: 1, variants: ['<html/>'] } })).toEqual(['landscape'])
		const broken = renderBusinessCard({ ...alice, template: { v: 1, variants: ['<svg><script>'] } })
		expect(broken).toMatchObject({ orientation: 'landscape', width: 850 })
		expect(broken.svg).toContain('Alice Wolkenfabrik')
	})
})

describe('a template that moves, with two sides and a melody', () => {
	const pyramid = { v: 1, builtin: 'christmas-pyramid' }

	it('moves as it is drawn, and stands still when asked: for a list, a picture to share, less motion', () => {
		const moving = renderCard(BUILTINS['christmas-pyramid'], alice, { measure })
		expect(moving.svg).toContain('@keyframes turn')
		expect(moving.svg).not.toContain('animation:none')
		const still = renderCard(BUILTINS['christmas-pyramid'], alice, { measure, still: true })
		expect(still.svg).toContain('<style>*{animation:none!important;transition:none!important}</style></svg>')
		// a template that does not move is the same picture either way, but for that rule
		expect(renderCard(BUILTINS.classic, alice, { still: true }).svg).toContain('animation:none!important')
		expect(renderWithTemplate({ ...alice, template: pyramid }, { still: true }).svg).toContain('animation:none!important')
	})

	it('has a cover, filled with the card like its other side, in the same format', () => {
		const cover = renderCover({ ...alice, template: pyramid }, { measure })
		expect(cover).toMatchObject({ orientation: 'portrait', width: 550, height: 850 })
		expect(cover.svg).toContain('Frohe Weihnachten')
		expect(cover.svg).toContain('Alice Wolkenfabrik')
		for (const sample of ['Mustermann', 'Example Ltd']) expect(cover.svg).not.toContain(sample)
		// the cover says who sends it, and nothing else of the card
		expect(cover.svg).not.toContain('+49 170 1')
		expect(renderCover({ ...alice, template: pyramid }, { still: true }).svg).toContain('animation:none!important')
		for (const [id, extras] of Object.entries(EXTRAS)) {
			const sizes = (variants) => variants.map((text) => viewBoxOf(cleanSvg(text))).map(({ width, height }) => `${width}x${height}`)
			if (extras.cover) expect(sizes(extras.cover), id).toEqual(sizes(BUILTINS[id]))
		}
	})

	it('every design with two sides: a card and a cover that are whole pictures, filled, moving and still', () => {
		const greetings = { 'christmas-pyramid': 'Frohe Weihnachten', 'christmas-nativity': 'Gesegnete Weihnachten', 'christmas-robin': 'Merry Christmas', 'christmas-pipers': 'Buon Natale', 'christmas-santons': 'Joyeux Noël', 'christmas-kings': '¡Feliz Navidad', 'christmas-koliada': 'С Рождеством Христовым!' }
		expect(Object.keys(EXTRAS)).toEqual(Object.keys(greetings))
		for (const [id, greeting] of Object.entries(greetings)) {
			const card = { ...alice, template: { v: 1, builtin: id } }
			const side = renderWithTemplate(card, { measure })
			expect(side, id).toMatchObject({ orientation: 'portrait', width: 550, height: 850 })
			expect(side.svg, id).toContain('@keyframes')
			expect(side.svg, id).not.toContain('animation:none')
			for (const value of ['Alice Wolkenfabrik', '+49 170 1', 'alice@example.com']) expect(side.svg, id).toContain(value)
			const cover = renderCover(card, { measure })
			expect(cover.svg, id).toContain(greeting)
			expect(cover.svg, id).toContain('Alice Wolkenfabrik')
			expect(cover.svg, id).not.toContain('+49 170 1')
			for (const svg of [side.svg, cover.svg]) {
				for (const sample of ['Mustermann', 'Example Ltd', 'Example street']) expect(svg, id).not.toContain(sample)
				// nothing but CSS moves it, and nothing comes from outside
				expect(svg, id).not.toMatch(/<script|<animate|<set\b|<foreignObject|https?:\/\/(?!www\.w3\.org)/)
			}
			// a part that moves stands in the picture without motion: none is hidden until its animation shows it,
			// but for the figures of the pyramid on their way round behind the shaft
			const hidden = (side.svg.match(/ opacity="0"/g) ?? []).length
			expect(hidden, id).toBe(id === 'christmas-pyramid' ? 7 : 0)
			for (const still of [renderWithTemplate(card, { still: true }), renderCover(card, { still: true })]) expect(still.svg, id).toContain('animation:none!important')
			expect(melodyOf(card.template), id).toBe(EXTRAS[id].melody)
		}
	})

	it('only the app\'s own templates have a cover or a melody: by their id, never from a card', () => {
		expect(coverOf(pyramid)).toBe(EXTRAS['christmas-pyramid'].cover)
		expect(melodyOf(pyramid)).toBe(EXTRAS['christmas-pyramid'].melody)
		for (const template of [undefined, { v: 1, builtin: 'classic' }, { v: 1, builtin: 'from-a-newer-app' }, { v: 1, variants: [BUILTINS.classic[0]], cover: ['<svg/>'], melody: { v: 1, bpm: 100, notes: 'C4:1' } }]) {
			expect(coverOf(template)).toBeUndefined()
			expect(melodyOf(template)).toBeUndefined()
			expect(renderCover({ ...alice, template })).toBeUndefined()
		}
	})
})
