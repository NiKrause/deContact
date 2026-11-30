import { describe, expect, it } from 'vitest';

import { MAX_PROFILES, cardForContact, cardToStore, cardWithProfile, editableCard, newProfile, problemsOfCard, profileOf, profilesOf } from './profiles.js';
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
	profiles: [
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

const leSpace = profileOf(alice, 'le-space');

describe('profiles: one person, several working lives', () => {
	it('are saved with the card, each with its own organisation, title, photo and work entries', () => {
		expect(alice.profiles).toHaveLength(1);
		expect(leSpace).toMatchObject({ id: 'le-space', name: 'Le Space (side job)', organization: 'Le Space UG', title: 'CTO', photo: COMPANY_PORTRAIT });
		expect(leSpace.addresses[0]).toMatchObject({ city: 'Leipzig', alt: { en: { countryRegion: 'Germany' } } });
		// the default card is as it was: an older app version reads it as before
		expect(entriesOf(alice)).toMatchObject({ organization: 'Wolkenfabrik GmbH', title: 'Geschäftsführerin', lang: 'de' });
		expect(alice).toMatchObject({ email: 'alice@home.example', street: 'Wolkenweg 1' });
	});

	it('a card without profiles has none, and saves without the key', () => {
		expect(profilesOf({ firstName: 'Bob' })).toEqual([]);
		expect(cardToStore({ firstName: 'Bob', profiles: [] })).not.toHaveProperty('profiles');
	});

	it('are read checked, whatever app wrote them', () => {
		const card = {
			lang: 'de',
			profiles: [
				{ id: 'ok', organization: 'A'.repeat(MAX_LENGTH.organization + 5), photo: 'https://tracker.example/pixel.png' },
				{ id: 'ok', organization: 'twice' },
				{ id: 'Not An Id', organization: 'x' },
				{ organization: 'no id' },
				'not a record',
				...Array.from({ length: MAX_PROFILES + 2 }, (_, i) => ({ id: `p${i}` }))
			]
		};
		const profiles = profilesOf(card);
		expect(profiles).toHaveLength(MAX_PROFILES);
		expect(profiles[0].organization).toHaveLength(MAX_LENGTH.organization);
		expect(profiles[0]).not.toHaveProperty('photo');
		expect(profiles.map((it) => it.id)).toEqual(['ok', 'p0', 'p1', 'p2', 'p3']);
		for (const value of [null, 1, 'x', { profiles: 'x' }, { profiles: [null] }]) expect(() => profilesOf(value)).not.toThrow();
	});

	it('a new profile gets an id none has', () => {
		expect(newProfile([], 'Le Space').id).toBe('le-space');
		expect(newProfile([{ id: 'le-space' }], 'Le Space!').id).toBe('le-space-2');
		expect(newProfile([], 'Café Müller').id).toBe('cafe-muller');
		expect(newProfile([], '王小明').id).toBe('profile');
		expect(newProfile([], '')).toMatchObject({ id: 'profile', phones: [], title: '' });
	});

	it('the form edits a copy of them', () => {
		const form = editableCard(alice);
		form.profiles[0].title = 'changed';
		form.profiles[0].phones.push({ label: 'work', value: '1' });
		expect(profileOf(alice, 'le-space').title).toBe('CTO');
		expect(alice.profiles[0].phones).toHaveLength(1);
	});

	it('problemsOfCard says what is over the limits, in a profile too', () => {
		const card = cardToStore({
			...alice,
			profiles: [
				...alice.profiles,
				{ id: 'long', name: 'N'.repeat(41), title: 'T'.repeat(MAX_LENGTH.title + 1), alt: { en: { organization: 'O'.repeat(MAX_LENGTH.organization + 1) } } }
			]
		});
		expect(problemsOfCard(card)).toEqual(['profiles.1.name', 'profiles.1.title', 'profiles.1.alt.en.organization']);
		expect(problemsOfCard(alice)).toEqual([]);
		const many = cardToStore({ profiles: Array.from({ length: MAX_PROFILES + 1 }, (_, i) => ({ id: `p${i}` })) });
		expect(problemsOfCard(many)).toEqual(['profiles']);
	});
});

describe('the card a profile makes', () => {
	const card = cardWithProfile(alice, leSpace);

	it('has the profile organisation, title, photo and work entries, the person and personal entries stay', () => {
		expect(card).toMatchObject({ firstName: 'Alice', lastName: 'Wolkenfabrik', organization: 'Le Space UG', title: 'CTO', photo: COMPANY_PORTRAIT });
		expect(card.phones).toEqual([
			{ label: 'work', value: '+49 341 7' },
			{ label: 'mobile', value: '+49 30 1' }
		]);
		expect(card.emails.map((it) => it.value)).toEqual(['alice@le-space.example', 'alice@home.example']);
		expect(card.addresses.map((it) => it.city)).toEqual(['Leipzig', 'Musterstadt']);
		expect(card.addresses[1].street).toBe('Wolkenweg 1');
		// the profile's website replaces the default one; GitHub is the person's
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

	it('keeps the name in other languages, and takes organisation and title in them from the profile', () => {
		expect(card.alt).toEqual({ ar: { firstName: 'أليس' }, en: { title: 'Chief technology officer' } });
	});

	it('without a photo of its own shows the person photo', () => {
		const plain = cardWithProfile(alice, { ...leSpace, photo: undefined });
		expect(plain.photo).toBe(PORTRAIT);
	});
});

describe('our card as a contact gets it', () => {
	it('never carries our profiles or their names', () => {
		for (const options of [{}, { profile: 'le-space' }, { fields: fieldsOf(DEFAULT_CIRCLES, 'business') }, { profile: 'le-space', fields: fieldsOf(DEFAULT_CIRCLES, 'family') }]) {
			const card = cardForContact(alice, options);
			expect(card).not.toHaveProperty('profiles');
			expect(JSON.stringify(card)).not.toContain('side job');
		}
	});

	it('without a profile, or with one that is gone, is the default card', () => {
		expect(cardForContact(alice, {})).toMatchObject({ organization: 'Wolkenfabrik GmbH', title: 'Geschäftsführerin' });
		expect(cardForContact(alice, { profile: 'gone' })).toMatchObject({ organization: 'Wolkenfabrik GmbH' });
	});

	it('the profile first, then the circle: Business sees Le Space at work, nothing private', () => {
		const card = cardForContact(alice, { profile: 'le-space', fields: fieldsOf(DEFAULT_CIRCLES, 'business') });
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

	it('keeps what the app needs to work', () => {
		expect(cardForContact(alice, { profile: 'le-space' })).toMatchObject({ sharedAddress: alice.sharedAddress, devices: alice.devices, owner: alice.owner });
	});
});

describe('the design a card carries (card/template.js)', () => {
	const designed = cardToStore({
		...alice,
		template: { v: 1, builtin: 'classic' },
		profiles: [{ ...alice.profiles[0], template: { v: 1, builtin: 'bold' } }, { id: 'plain', name: 'Plain', organization: 'Plain Ltd' }]
	});

	it('is saved checked, on the card and on each business card', () => {
		expect(designed.template).toEqual({ v: 1, builtin: 'classic' });
		expect(profileOf(designed, 'le-space').template).toEqual({ v: 1, builtin: 'bold' });
		expect(profileOf(designed, 'plain')).not.toHaveProperty('template');
		expect(cardToStore({ ...alice, template: { v: 1, builtin: 'Not An Id' } })).not.toHaveProperty('template');
	});

	it('goes with the card to every contact, whatever their circle; a business card brings its own', () => {
		expect(cardForContact(designed, { fields: fieldsOf(DEFAULT_CIRCLES, 'acquaintances') }).template).toEqual({ v: 1, builtin: 'classic' });
		expect(cardForContact(designed, { profile: 'le-space' }).template).toEqual({ v: 1, builtin: 'bold' });
		// a business card without a design of its own: the default card's
		expect(cardForContact(designed, { profile: 'plain' }).template).toEqual({ v: 1, builtin: 'classic' });
	});
});
