import { describe, expect, it } from 'vitest';

import { MAX_BUSINESS_CARDS, withMainBusinessCard, cardForContact, cardToStore, cardWithBusinessCard, editableCard, newBusinessCard, problemsOfCard, businessCardOf, businessCardsOf } from './business-cards.js';
import { DEFAULT_CIRCLES, fieldsOf } from './circles.js';
import { MAX_LENGTH, entriesOf } from './entries.js';

const PORTRAIT = 'data:image/webp;base64,AAAA';
const COMPANY_PORTRAIT = 'data:image/webp;base64,BBBB';

/** Alice: her default card is Wolkenfabrik; she also works for Le Space */
const alice = cardToStore({
	_id: 'abc',
	own: true,
	owner: 'did:key:z6MkAlice',
	sharedAddress: '/orbitdb/zdpuAlice',
	devices: [{ peer: '12D3KooWAlice' }],
	lang: 'de',
	firstName: 'Alice',
	lastName: 'Wolkenfabrik',
	organization: 'Wolkenfabrik GmbH',
	title: 'Geschäftsführerin',
	alt: { en: { title: 'Managing director', organization: 'Cloud factory Ltd' }, ar: { firstName: 'أليس' } },
	photo: PORTRAIT,
	phones: [
		{ label: 'mobile', value: '+49 30 1' },
		{ label: 'work', value: '+49 30 9' }
	],
	emails: [
		{ label: 'private', value: 'alice@home.example' },
		{ label: 'work', value: 'alice@wolkenfabrik.example' }
	],
	addresses: [
		{ label: 'home', street: 'Wolkenweg 1', postalCode: '12345', city: 'Musterstadt', countryRegion: '' },
		{ label: 'work', street: 'Fabrikstraße 2', postalCode: '12345', city: 'Musterstadt', countryRegion: '' }
	],
	social: [
		{ network: 'github', handle: 'alice' },
		{ network: 'website', handle: 'https://wolkenfabrik.example' }
	],
	businessCards: [
		{
			id: 'le-space',
			name: 'Le Space (side job)',
			organization: 'Le Space UG',
			title: 'CTO',
			alt: { en: { title: 'Chief technology officer' } },
			photo: COMPANY_PORTRAIT,
			phones: [{ label: 'work', value: '+49 341 7' }],
			emails: [{ label: 'work', value: 'alice@le-space.example' }],
			addresses: [{ label: 'work', street: 'Raumweg 3', postalCode: '04109', city: 'Leipzig', countryRegion: 'Deutschland', alt: { en: { countryRegion: 'Germany' } } }],
			social: [{ network: 'website', handle: 'https://le-space.example' }]
		}
	]
});

const leSpace = businessCardOf(alice, 'le-space');

describe('businessCards: one person, several working lives', () => {
	it('are saved with the card, each with its own organisation, title, photo and work entries', () => {
		expect(alice.businessCards).toHaveLength(1);
		expect(leSpace).toMatchObject({ id: 'le-space', name: 'Le Space (side job)', organization: 'Le Space UG', title: 'CTO', photo: COMPANY_PORTRAIT });
		// a country written as text before is read as its code, which names it in English too
		expect(leSpace.addresses[0]).toMatchObject({ city: 'Leipzig', countryRegion: 'DE' });
		expect(leSpace.addresses[0]).not.toHaveProperty('alt');
		// the default card is as it was: an older app version reads it as before
		expect(entriesOf(alice)).toMatchObject({ organization: 'Wolkenfabrik GmbH', title: 'Geschäftsführerin', lang: 'de' });
		expect(alice).toMatchObject({ email: 'alice@home.example', street: 'Wolkenweg 1' });
	});

	it('a card without businessCards has none, and saves without the key', () => {
		expect(businessCardsOf({ firstName: 'Bob' })).toEqual([]);
		expect(cardToStore({ firstName: 'Bob', businessCards: [] })).not.toHaveProperty('businessCards');
	});

	it('are read checked, whatever app wrote them', () => {
		const card = {
			lang: 'de',
			businessCards: [
				{ id: 'ok', organization: 'A'.repeat(MAX_LENGTH.organization + 5), photo: 'https://tracker.example/pixel.png' },
				{ id: 'ok', organization: 'twice' },
				{ id: 'Not An Id', organization: 'x' },
				{ organization: 'no id' },
				'not a record',
				...Array.from({ length: MAX_BUSINESS_CARDS + 2 }, (_, i) => ({ id: `p${i}` }))
			]
		};
		const businessCards = businessCardsOf(card);
		expect(businessCards).toHaveLength(MAX_BUSINESS_CARDS);
		expect(businessCards[0].organization).toHaveLength(MAX_LENGTH.organization);
		expect(businessCards[0]).not.toHaveProperty('photo');
		expect(businessCards.map((it) => it.id)).toEqual(['ok', 'p0', 'p1', 'p2', 'p3']);
		for (const value of [null, 1, 'x', { businessCards: 'x' }, { businessCards: [null] }]) expect(() => businessCardsOf(value)).not.toThrow();
	});

	it('a new businessCard gets an id none has', () => {
		expect(newBusinessCard([], 'Le Space').id).toBe('le-space');
		expect(newBusinessCard([{ id: 'le-space' }], 'Le Space!').id).toBe('le-space-2');
		expect(newBusinessCard([], 'Café Müller').id).toBe('cafe-muller');
		expect(newBusinessCard([], '王小明').id).toBe('business-card');
		expect(newBusinessCard([], '')).toMatchObject({ id: 'business-card', phones: [], title: '' });
	});

	it('the form edits a copy of them', () => {
		const form = editableCard(alice);
		form.businessCards[0].title = 'changed';
		form.businessCards[0].phones.push({ label: 'work', value: '1' });
		expect(businessCardOf(alice, 'le-space').title).toBe('CTO');
		expect(alice.businessCards[0].phones).toHaveLength(1);
	});

	it('problemsOfCard says what is over the limits, in a businessCard too', () => {
		const card = cardToStore({
			...alice,
			businessCards: [
				...alice.businessCards,
				{ id: 'long', name: 'N'.repeat(41), title: 'T'.repeat(MAX_LENGTH.title + 1), alt: { en: { organization: 'O'.repeat(MAX_LENGTH.organization + 1) } } }
			]
		});
		expect(problemsOfCard(card)).toEqual(['businessCards.1.name', 'businessCards.1.title', 'businessCards.1.alt.en.organization']);
		expect(problemsOfCard(alice)).toEqual([]);
		const many = cardToStore({ businessCards: Array.from({ length: MAX_BUSINESS_CARDS + 1 }, (_, i) => ({ id: `p${i}` })) });
		expect(problemsOfCard(many)).toEqual(['businessCards']);
	});
});

describe('the card a businessCard makes', () => {
	const card = cardWithBusinessCard(alice, leSpace);

	it('has the businessCard organisation, title, photo and work entries, the person and personal entries stay', () => {
		expect(card).toMatchObject({ firstName: 'Alice', lastName: 'Wolkenfabrik', organization: 'Le Space UG', title: 'CTO', photo: COMPANY_PORTRAIT });
		expect(card.phones).toEqual([
			{ label: 'work', value: '+49 341 7' },
			{ label: 'mobile', value: '+49 30 1' }
		]);
		expect(card.emails.map((it) => it.value)).toEqual(['alice@le-space.example', 'alice@home.example']);
		expect(card.addresses.map((it) => it.city)).toEqual(['Leipzig', 'Musterstadt']);
		expect(card.addresses[1].street).toBe('Wolkenweg 1');
		// the business card's website replaces the default one; GitHub is the person's
		expect(card.social).toEqual([
			{ network: 'website', handle: 'https://le-space.example' },
			{ network: 'github', handle: 'alice' }
		]);
	});

	it('names nothing of the default working life', () => {
		const text = JSON.stringify(card);
		for (const secret of ['Wolkenfabrik GmbH', 'Geschäftsführerin', 'Managing director', 'Cloud factory', '+49 30 9', 'alice@wolkenfabrik.example', 'Fabrikstraße', 'wolkenfabrik.example', PORTRAIT]) {
			expect(text).not.toContain(secret);
		}
	});

	it('keeps the name in other languages, and takes organisation and title in them from the businessCard', () => {
		expect(card.alt).toEqual({ ar: { firstName: 'أليس' }, en: { title: 'Chief technology officer' } });
	});

	it('without a photo of its own shows the person photo', () => {
		const plain = cardWithBusinessCard(alice, { ...leSpace, photo: undefined });
		expect(plain.photo).toBe(PORTRAIT);
	});
});

describe('our card as a contact gets it', () => {
	it('never carries our businessCards or their names', () => {
		for (const options of [{}, { businessCard: 'le-space' }, { fields: fieldsOf(DEFAULT_CIRCLES, 'business') }, { businessCard: 'le-space', fields: fieldsOf(DEFAULT_CIRCLES, 'family') }]) {
			const card = cardForContact(alice, options);
			expect(card).not.toHaveProperty('businessCards');
			expect(JSON.stringify(card)).not.toContain('side job');
		}
	});

	it('without a businessCard, or with one that is gone, is the default card', () => {
		expect(cardForContact(alice, {})).toMatchObject({ organization: 'Wolkenfabrik GmbH', title: 'Geschäftsführerin' });
		expect(cardForContact(alice, { businessCard: 'gone' })).toMatchObject({ organization: 'Wolkenfabrik GmbH' });
	});

	it('the businessCard first, then the circle: Business sees Le Space at work, nothing private', () => {
		const card = cardForContact(alice, { businessCard: 'le-space', fields: fieldsOf(DEFAULT_CIRCLES, 'business') });
		expect(card).toMatchObject({ organization: 'Le Space UG', title: 'CTO', photo: COMPANY_PORTRAIT });
		expect(card.emails.map((it) => it.value)).toEqual(['alice@le-space.example']);
		expect(card.addresses.map((it) => it.city)).toEqual(['Leipzig']);
		expect(card.phones.map((it) => it.value)).toEqual(['+49 341 7', '+49 30 1']);
	});

	it('a circle without the organisation hides the title too, in every language', () => {
		const card = cardForContact(alice, { fields: fieldsOf(DEFAULT_CIRCLES, 'acquaintances') });
		expect(card).toMatchObject({ organization: '', title: '' });
		expect(card.alt).toEqual({ ar: { firstName: 'أليس' } });
		expect(JSON.stringify(card)).not.toContain('Managing director');
	});

	it('says it changed when another business card was chosen for them, though our card did not', () => {
		const ours = { ...alice, updatedAt: Date.UTC(2026, 0, 1) };
		const later = Date.UTC(2026, 5, 1);
		expect(cardForContact(ours, { businessCard: 'le-space', chosenAt: later }).updatedAt).toBe(later);
		// back to the main card is a change for them too
		expect(cardForContact(ours, { businessCard: '', chosenAt: later }).updatedAt).toBe(later);
		// our card changed after the choice: that time
		expect(cardForContact(ours, { businessCard: 'le-space', chosenAt: Date.UTC(2025, 0, 1) }).updatedAt).toBe(ours.updatedAt);
		expect(cardForContact(ours, { businessCard: 'le-space' }).updatedAt).toBe(ours.updatedAt);
		expect(cardForContact(ours, { businessCard: 'le-space', chosenAt: 'soon' }).updatedAt).toBe(ours.updatedAt);
	});

	it('keeps what the app needs to work', () => {
		expect(cardForContact(alice, { businessCard: 'le-space' })).toMatchObject({ sharedAddress: alice.sharedAddress, devices: alice.devices, owner: alice.owner });
	});
});

describe('the design a card carries (card/template.js)', () => {
	const designed = cardToStore({
		...alice,
		template: { v: 1, builtin: 'classic' },
		businessCards: [{ ...alice.businessCards[0], template: { v: 1, builtin: 'bold' } }, { id: 'plain', name: 'Plain', organization: 'Plain Ltd' }]
	});

	it('is saved checked, on the card and on each business card', () => {
		expect(designed.template).toEqual({ v: 1, builtin: 'classic' });
		expect(businessCardOf(designed, 'le-space').template).toEqual({ v: 1, builtin: 'bold' });
		expect(businessCardOf(designed, 'plain')).not.toHaveProperty('template');
		expect(cardToStore({ ...alice, template: { v: 1, builtin: 'Not An Id' } })).not.toHaveProperty('template');
	});

	it('goes with the card to every contact, whatever their circle; a business card brings its own', () => {
		expect(cardForContact(designed, { fields: fieldsOf(DEFAULT_CIRCLES, 'acquaintances') }).template).toEqual({ v: 1, builtin: 'classic' });
		expect(cardForContact(designed, { businessCard: 'le-space' }).template).toEqual({ v: 1, builtin: 'bold' });
		// a business card without a design of its own: the default card's
		expect(cardForContact(designed, { businessCard: 'plain' }).template).toEqual({ v: 1, builtin: 'classic' });
	});
});

describe('the id of a new business card', () => {
	it('is always one that business cards are read with', () => {
		for (const name of ['', '王小明', 'Le Space', '!!!', 'x'.repeat(80)]) {
			const card = cardToStore({ businessCards: [newBusinessCard([], name)] });
			expect(businessCardsOf(card), name).toHaveLength(1);
		}
	});
});

describe('the fonts of a card as a contact gets it', () => {
	it('carry their cut, not where the whole font lies on our devices', () => {
		const data = 'data:font/otf;base64,T1RUTwAA';
		const card = cardToStore({ firstName: 'Alice', template: { v: 1, builtin: 'classic', fonts: [{ family: 'Inter', data, source: 'a'.repeat(64) }] } });
		expect(card.template.fonts[0].source).toBe('a'.repeat(64));
		expect(cardForContact(card).template.fonts).toEqual([{ family: 'Inter', data }]);
	});
});

describe('another business card made the main one', () => {
	const { card, previous } = withMainBusinessCard(alice, 'le-space', { name: 'Wolkenfabrik' });

	it('is the default card now: whoever gets the default gets Le Space, the person and personal entries stay', () => {
		expect(cardForContact(card)).toEqual(cardForContact(alice, { businessCard: 'le-space' }));
		expect(card).toMatchObject({ firstName: 'Alice', organization: 'Le Space UG', title: 'CTO', photo: COMPANY_PORTRAIT, own: true, _id: 'abc' });
	});

	it('keeps the former default card as another business card, which makes the card as it was', () => {
		expect(previous).toBe('wolkenfabrik');
		expect(businessCardsOf(card).map((it) => [it.id, it.name])).toEqual([['wolkenfabrik', 'Wolkenfabrik']]);
		const before = cardForContact(alice);
		const after = cardForContact(card, { businessCard: previous });
		for (const field of ['organization', 'title', 'photo', 'alt']) expect(after[field]).toEqual(before[field]);
		for (const kind of ['phones', 'emails', 'addresses', 'social']) {
			expect(new Set(after[kind].map((it) => JSON.stringify(it)))).toEqual(new Set(before[kind].map((it) => JSON.stringify(it))));
		}
	});

	it('is named after the former organisation without a name, and answers undefined for a business card it does not have', () => {
		expect(businessCardsOf(withMainBusinessCard(alice, 'le-space').card)[0].name).toBe('Wolkenfabrik GmbH');
		expect(withMainBusinessCard(alice, 'gone')).toBeUndefined();
	});

	it('leaves the photo with the main card when the chosen business card has none', () => {
		const plain = cardToStore({ ...alice, businessCards: [{ ...alice.businessCards[0], photo: undefined }] });
		const swapped = withMainBusinessCard(plain, 'le-space');
		expect(swapped.card.photo).toBe(PORTRAIT);
		expect(businessCardsOf(swapped.card)[0].photo).toBeUndefined();
	});
});
