import { describe, expect, it } from 'vitest';

import {
	MAX_BUSINESS_CARDS,
	businessCardsOf,
	cardForContact,
	cardToStore,
	cardWithBusinessCard
} from './business-cards.js';
import {
	MAX_DESIGN_NAME,
	MAX_SET_DESIGNS,
	MAX_SET_NAME,
	builtinDesigns,
	designOf,
	designsOfCard,
	roomFor,
	setOf,
	setPart,
	withDesignAsBusinessCard,
	withDesignFor
} from './design-set.js';
import { DESIGNS_PLACE, designKeyOf, designLink } from './design-link.js';
import { entriesOf } from './entries.js';
import { withBusinessCard } from './about.js';
import { businessCardOfContact } from './circles.js';
import { withMainBusinessCard } from './business-cards.js';
import { BUILTIN_IDS } from '../card-template/builtins.js';
import { withoutValues } from '../card-template/neutral.js';
import { newLinkKey } from '../network/link-mail.js';

const svg = (colour, more = '') =>
	`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 340 200"><rect width="340" height="200" fill="${colour}"/><text x="20" y="40" id="dc-fn">Name</text>${more}</svg>`;
const upright =
	'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 340"><text x="20" y="40" id="dc-fn">Name</text></svg>';
const FONT = { family: 'Harp Sans', data: 'data:font/otf;base64,AAAA', source: 'a'.repeat(64) };
const harp = { v: 1, variants: [svg('#102030'), upright], fonts: [FONT] };
const concert = { v: 1, variants: [svg('#400010')] };

/** the maker: his main card in the app's own template, two business cards with designs of his own */
const maker = cardToStore({
	_id: 'maker',
	own: true,
	owner: 'did:key:z6MkMaker',
	firstName: 'Nico',
	lastName: 'Macher',
	organization: 'Werkstatt',
	template: { v: 1, builtin: 'bold' },
	businessCards: [
		{
			id: 'harp',
			name: 'Harp',
			organization: 'x',
			title: '',
			template: harp,
			phones: [],
			emails: [],
			addresses: [],
			social: []
		},
		{
			id: 'concert',
			name: '',
			organization: 'Concert hall',
			title: '',
			template: concert,
			phones: [],
			emails: [],
			addresses: [],
			social: []
		},
		{
			id: 'again',
			name: 'The same again',
			organization: '',
			title: '',
			template: concert,
			phones: [],
			emails: [],
			addresses: [],
			social: []
		},
		{
			id: 'plain',
			name: 'Plain',
			organization: '',
			title: '',
			phones: [],
			emails: [],
			addresses: [],
			social: []
		}
	]
});

/** the receiver: a main card with work and private entries, in two languages */
const anna = cardToStore({
	_id: 'anna',
	own: true,
	owner: 'did:key:z6MkAnna',
	lang: 'de',
	firstName: 'Anna',
	lastName: 'Saite',
	organization: 'Harfenstudio',
	title: 'Harfenistin',
	alt: { en: { title: 'Harpist', firstName: 'Ann' } },
	photo: 'data:image/webp;base64,AAAA',
	phones: [
		{ label: 'mobile', value: '+49 170 1' },
		{ label: 'work', value: '+49 30 9' }
	],
	emails: [{ label: 'work', value: 'anna@harfe.example' }],
	addresses: [
		{ label: 'home', street: 'Weg 1', postalCode: '12345', city: 'Musterstadt', countryRegion: '' }
	],
	social: [{ network: 'website', handle: 'https://harfe.example' }]
});

describe('the designs of our own that go into a set', () => {
	it("are those of our business cards, each once, never the app's own templates", () => {
		const designs = designsOfCard(maker);
		expect(designs.map((it) => [it.of, it.name])).toEqual([
			['harp', 'Harp'],
			['concert', 'Concert hall']
		]);
		expect(designs[0].template.variants).toHaveLength(2);
		expect(designsOfCard({ ...maker, template: concert }).map((it) => it.of)).toEqual(['', 'harp']);
		expect(designsOfCard(undefined)).toEqual([]);
		expect(designsOfCard(anna)).toEqual([]);
	});

	it('carry no personal data, and not where a font lies on our devices', () => {
		const [design] = designsOfCard(maker);
		const text = JSON.stringify(design);
		for (const mine of ['Nico', 'Macher', 'Werkstatt', 'did:key', FONT.source])
			expect(text).not.toContain(mine);
		expect(design.template.fonts).toEqual([{ family: 'Harp Sans', data: FONT.data }]);
		expect(
			JSON.stringify(
				setPart({ set: ' Harps ', of: 2, n: 0, design: { name: ' Harp ', template: harp } })
			)
		).not.toContain(FONT.source);
		expect(
			setPart({ set: ' Harps ', of: 2, n: 0, design: { name: ' Harp ', template: harp } })
		).toMatchObject({ set: 'Harps', of: 2, n: 0, name: 'Harp' });
	});
});

describe('a design that came from outside', () => {
	it('is checked: a template of its own form, each variant cleaned again, its name cut', () => {
		const dirty = svg(
			'#102030',
			'<script>alert(1)</script><image href="https://example.org/a.png"/>'
		);
		const design = designOf({
			name: 'x'.repeat(100),
			template: { v: 1, variants: [dirty] },
			card: { firstName: 'Nico' }
		});
		expect(design.name).toHaveLength(MAX_DESIGN_NAME);
		expect(design.template.variants[0]).not.toContain('script');
		expect(design.template.variants[0]).not.toContain('example.org');
		expect(design.template.variants[0]).toContain('id="dc-fn"');
		expect(design).not.toHaveProperty('card');
		expect(designOf({ name: 'Harp', template: harp }).template.fonts).toEqual([
			{ family: 'Harp Sans', data: FONT.data }
		]);
	});

	it("is one of the app's own designs, recommended: by its id alone, without fonts", () => {
		expect(designOf({ name: 'Robin', template: { v: 1, builtin: 'christmas-robin', fonts: [FONT] } })).toEqual({
			name: 'Robin',
			template: { v: 1, builtin: 'christmas-robin' }
		});
	});

	it('is none when it is no design: not its maker\'s own, and none of the app\'s this app knows', () => {
		for (const no of [
			undefined,
			'text',
			{},
			{ name: 'A' },
			{ name: 'A', template: { v: 1, builtin: 'from-a-newer-app' } },
			{ name: 'A', template: { v: 1, variants: ['<html>no</html>'] } },
			{ name: 'A', template: { v: 2, variants: [svg('#000')] } }
		]) {
			expect(designOf(no)).toBeUndefined();
		}
	});
});

describe('a set, from the mails of its mailbox', () => {
	const part = (n, of, name, template = concert, set = 'Harps') =>
		setPart({ set, of, n, design: { name, template } });
	const from = (sender, body) => ({ sender, at: 1, body });

	it('is what its maker left: every design once, in his order, with its name', () => {
		const set = setOf([
			from('did:maker', part(1, 2, 'Concert')),
			from('did:maker', part(0, 2, 'Harp', harp)),
			from('did:maker', part(1, 2, 'Concert again'))
		]);
		expect(set).toMatchObject({ maker: 'did:maker', name: 'Harps', of: 2 });
		expect(set.designs.map((it) => [it.n, it.name])).toEqual([
			[0, 'Harp'],
			[1, 'Concert']
		]);
	});

	it('is of whoever left the first design: what others wrote into the mailbox is no part of it', () => {
		const set = setOf([
			from('did:maker', part(0, 2, 'Harp')),
			from('did:other', part(1, 2, 'Not his')),
			from('did:other', part(0, 1, 'Another set'))
		]);
		expect(set.maker).toBe('did:maker');
		expect(set.designs.map((it) => it.name)).toEqual(['Harp']);
		expect(set.of).toBe(2);
	});

	it('says how many designs are still missing, and is none without a design', () => {
		expect(setOf([from('did:maker', part(2, 3, 'Third'))])).toMatchObject({
			of: 3,
			designs: [{ n: 2 }]
		});
		expect(setOf([])).toBeUndefined();
		expect(setOf(undefined)).toBeUndefined();
		expect(
			setOf([from('did:maker', { set: 'Harps', of: 1, n: 0, name: 'No template' })])
		).toBeUndefined();
	});

	it('drops what does not fit: a number outside the set, more designs than a set has, another count', () => {
		expect(setOf([from('did:maker', part(2, 2, 'Outside'))])).toBeUndefined();
		expect(setOf([from('did:maker', part(0, MAX_SET_DESIGNS + 1, 'Too many'))])).toBeUndefined();
		expect(setOf([from('did:maker', part(0.5, 2, 'Half'))])).toBeUndefined();
		const set = setOf([
			from('did:maker', part(0, 2, 'Harp')),
			from('did:maker', part(1, 3, 'Of another count'))
		]);
		expect(set.designs).toHaveLength(1);
		expect(
			setOf([from('did:maker', part(0, 1, 'Harp', concert, 'x'.repeat(200)))]).name
		).toHaveLength(MAX_SET_NAME);
	});
});

describe('a design taken', () => {
	// as a set carries it and a taker keeps it: no placeholder says what its maker wrote there (card-template/neutral.js)
	const taken = harp.variants.map(withoutValues);
	it('keeps nothing its maker wrote into a placeholder', () => {
		expect(harp.variants.join()).toContain('>Name</text>');
		expect(taken.join()).not.toContain('Name');
		expect(taken.join()).toContain('id="dc-fn">fn</text>');
		expect(designOf({ name: 'Harp', template: harp }).template.variants).toEqual(taken);
	});

	it('as a new business card: like the main card, in this design', () => {
		const { card, id } = withDesignAsBusinessCard(anna, { name: 'Harp, concert', template: harp });
		expect(id).toBe('harp-concert');
		const [added] = businessCardsOf(card);
		expect(added).toMatchObject({
			id,
			name: 'Harp, concert',
			organization: 'Harfenstudio',
			title: 'Harfenistin',
			alt: { en: { title: 'Harpist' } }
		});
		expect(added.phones).toEqual([{ label: 'work', value: '+49 30 9' }]);
		expect(added.emails).toEqual([{ label: 'work', value: 'anna@harfe.example' }]);
		expect(added.addresses).toEqual([]);
		expect(added.template.variants).toEqual(taken);
		// the main card is as it was
		expect({ ...card, businessCards: undefined }).toEqual({ ...anna, businessCards: undefined });
		// what a contact gets with it: everything the main card shows, the work entries first, in the new design
		const shown = cardWithBusinessCard(card, added);
		expect(entriesOf(shown)).toEqual({
			...entriesOf(anna),
			phones: [...entriesOf(anna).phones].reverse()
		});
		expect(shown.photo).toBe(anna.photo);
		expect(shown.template.variants).toEqual(taken);
		expect(cardForContact(card, { businessCard: id }).template.fonts).toEqual([
			{ family: 'Harp Sans', data: FONT.data }
		]);
	});

	it('from a contact, chosen for that contact only: they get it, everybody else the main card', () => {
		const contact = 'did:key:z6MkNico';
		const saved = { ...anna, updatedAt: Date.UTC(2026, 0, 1) };
		const { card, id } = withDesignAsBusinessCard(saved, { name: 'Strings', template: harp });
		const chosenAt = Date.UTC(2026, 11, 9);
		const about = withBusinessCard(undefined, contact, id, { now: chosenAt, key: () => 'about:nico' });
		// as p2p-operations.js cardFor writes it into their book
		const theirs = cardForContact(card, { businessCard: businessCardOfContact(about, undefined), chosenAt: about.businessCardAt });
		expect(theirs.template.variants).toEqual(taken);
		expect(theirs.updatedAt).toBe(chosenAt);
		expect(theirs).not.toHaveProperty('businessCards');
		// nobody else got anything new
		const others = cardForContact(card, { businessCard: businessCardOfContact(undefined, undefined) });
		expect(others.template).toBeUndefined();
		expect(others.updatedAt).toBe(saved.updatedAt);
	});

	it('made the main card at once: everybody without another chosen gets it', () => {
		const { card, id } = withDesignAsBusinessCard(anna, { name: 'Strings', template: harp });
		const { card: main, previous } = withMainBusinessCard(card, id, { name: 'Harfenstudio' });
		expect(main.template.variants).toEqual(taken);
		expect(cardForContact(main, {}).template.variants).toEqual(taken);
		// the former main card stays as another business card, in the app's design it had:
		// who had it chosen keeps what they saw
		expect(businessCardsOf(main).map((it) => it.id)).toEqual([previous]);
		expect(cardForContact(main, { businessCard: previous }).template).toEqual({ v: 1, builtin: 'classic' });
	});

	it('gets a name of its own beside one of the same name, and needs room', () => {
		let card = anna;
		const ids = [];
		for (let i = 0; i < MAX_BUSINESS_CARDS; i++) {
			expect(roomFor(card)).toBe(MAX_BUSINESS_CARDS - i);
			const next = withDesignAsBusinessCard(card, { name: 'Harp', template: concert });
			ids.push(next.id);
			card = next.card;
		}
		expect(ids.slice(0, 3)).toEqual(['harp', 'harp-2', 'harp-3']);
		expect(roomFor(card)).toBe(0);
		expect(withDesignAsBusinessCard(card, { name: 'Harp', template: concert })).toBeUndefined();
		expect(
			withDesignAsBusinessCard(anna, { name: 'Harp', template: { v: 1, builtin: 'from-a-newer-app' } })
		).toBeUndefined();
		expect(
			withDesignAsBusinessCard(undefined, { name: 'Harp', template: concert })
		).toBeUndefined();
	});

	it('as the design of a business card we have, or of the main one', () => {
		const { card, id } = withDesignAsBusinessCard(anna, { name: 'Harp', template: concert });
		const changed = withDesignFor(card, id, { template: harp });
		expect(businessCardsOf(changed)[0].template.variants).toEqual(taken);
		expect(businessCardsOf(changed)[0].name).toBe('Harp');
		expect(changed.template).toBeUndefined();
		const main = withDesignFor(card, '', { template: harp });
		expect(main.template.variants).toEqual(taken);
		expect(businessCardsOf(main)[0].template.variants).toEqual(concert.variants.map(withoutValues));
		expect(withDesignFor(card, 'gone', { template: harp })).toBeUndefined();
		expect(withDesignFor(card, id, { template: { v: 1, builtin: 'from-a-newer-app' } })).toBeUndefined();
	});

	it("one of the app's own designs, recommended: for a new business card or the main one", () => {
		const robin = { name: 'Christmas robin', template: { v: 1, builtin: 'christmas-robin' } };
		const { card, id } = withDesignAsBusinessCard(anna, robin);
		expect(businessCardsOf(card)[0]).toMatchObject({ id, name: 'Christmas robin', template: robin.template });
		expect(withDesignFor(anna, '', robin).template).toEqual(robin.template);
	});
});

describe("the app's own designs, to recommend", () => {
	it('are every one of them, the Christmas ones first, each by its id, apart from the business cards', () => {
		const designs = builtinDesigns();
		expect(designs).toHaveLength(BUILTIN_IDS.length);
		const christmas = designs.findIndex((it) => !it.id.startsWith('christmas-'));
		expect(christmas).toBeGreaterThan(0);
		expect(designs.slice(0, christmas).every((it) => it.id.startsWith('christmas-'))).toBe(true);
		expect(designs.slice(christmas).some((it) => it.id.startsWith('christmas-'))).toBe(false);
		expect(designs.map((it) => it.id)).toContain('christmas-robin');
		expect(designs.map((it) => it.id)).toContain('classic');
		for (const design of designs) {
			expect(design.template).toEqual({ v: 1, builtin: design.id });
			expect(design.of).toBe(`app:${design.id}`);
		}
	});

	it('travel in a set by their id, beside designs of one\'s own; one the reader\'s app does not know is left out', () => {
		const mails = [
			{ sender: 'did:key:z6MkMaker', at: 1, body: setPart({ set: 'Christmas', of: 3, n: 0, design: { name: 'Robin', template: { v: 1, builtin: 'christmas-robin' } } }) },
			{ sender: 'did:key:z6MkMaker', at: 2, body: setPart({ set: 'Christmas', of: 3, n: 1, design: { name: 'Harp', template: concert } }) },
			{ sender: 'did:key:z6MkMaker', at: 3, body: { set: 'Christmas', of: 3, n: 2, name: 'New', template: { v: 1, builtin: 'from-a-newer-app' } } }
		];
		expect(mails[0].body.template).toEqual({ v: 1, builtin: 'christmas-robin' });
		const set = setOf(mails);
		expect(set.of).toBe(3);
		expect(set.designs.map((it) => it.name)).toEqual(['Robin', 'Harp']);
		expect(set.designs[0].template).toEqual({ v: 1, builtin: 'christmas-robin' });
	});

	it("are no design of one's own: a card in one of them has nothing to share of its own", () => {
		expect(designsOfCard({ own: true, firstName: 'A', template: { v: 1, builtin: 'christmas-robin' } })).toEqual([]);
	});
});

describe("a set's link", () => {
	it('has the key in the fragment, and nothing of an invitation', () => {
		const key = newLinkKey();
		const link = designLink('https://app.example/', key);
		expect(link).toBe(`https://app.example/#${DESIGNS_PLACE}?k=${key}`);
		expect(new URL(link).search).toBe('');
		expect(designKeyOf(link.split('?')[1])).toBe(key);
		expect(link).not.toMatch(/did:key|onBoardingToken|peer=/);
	});

	it('gives no key when it is not complete', () => {
		for (const no of [undefined, '', 'k=short', 'x=1', `k=${newLinkKey()}x`])
			expect(designKeyOf(no)).toBeUndefined();
	});
});
