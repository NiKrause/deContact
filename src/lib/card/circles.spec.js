import { describe, expect, it } from 'vitest';

import { CIRCLE_FIELDS, DEFAULT_CIRCLES, businessCardOfContact, MAX_CIRCLES, NAME_ONLY, cardForCircle, changesOf, circleName, circlesOf, fieldName, fieldsOf, hasCircle, hiddenFieldsOf, membersOf, movedMembers, newCircle, showsLess } from './circles.js';
import { FROM_FIELDS } from '../network/contact-messages.js';
import { entriesOf, withEntries } from './entries.js';

const alice = withEntries({
	_id: 'abc',
	own: true,
	owner: 'did:key:z6MkAlice',
	sharedAddress: '/orbitdb/zdpuAlice',
	devices: [{ peer: '12D3KooWAlice' }],
	firstName: 'Alice',
	lastName: 'Wolkenfabrik',
	organization: 'Wolkenfabrik GmbH',
	photo: 'data:image/webp;base64,AAAA',
	phones: [
		{ label: 'mobile', value: '+49 30 1' },
		{ label: 'home', value: '030 2' }
	],
	emails: [
		{ label: 'private', value: 'alice@home.example' },
		{ label: 'work', value: 'alice@example.com' }
	],
	addresses: [
		{ label: 'home', street: 'Wolkenweg 1', postalCode: '12345', city: 'Musterstadt', countryRegion: '' },
		{ label: 'work', street: 'Fabrikstraße 2', postalCode: '12345', city: 'Musterstadt', countryRegion: '' }
	],
	social: [
		{ network: 'github', handle: 'alice' },
		{ network: 'instagram', handle: 'alice.private' }
	]
});
const business = fieldsOf(DEFAULT_CIRCLES, 'business');
const family = fieldsOf(DEFAULT_CIRCLES, 'family');

describe('circles (#100)', () => {
	it('a new address book has four; a new code gives the whole card; Family sees every field', () => {
		expect(DEFAULT_CIRCLES.circles.map((circle) => circle.id)).toEqual(['family', 'friends', 'acquaintances', 'business']);
		expect(DEFAULT_CIRCLES.defaultCircle).toBe('');
		expect(family).toEqual(CIRCLE_FIELDS);
		expect(Object.isFrozen(business)).toBe(true);
	});

	it('Business gets the name, photo, organisation, the mobile, the work email and address and GitHub', () => {
		const card = cardForCircle(alice, business);
		expect(card).toMatchObject({ firstName: 'Alice', lastName: 'Wolkenfabrik', organization: 'Wolkenfabrik GmbH', photo: alice.photo });
		expect(card.phones).toEqual([{ label: 'mobile', value: '+49 30 1' }]);
		expect(card.emails).toEqual([{ label: 'work', value: 'alice@example.com' }]);
		expect(card.addresses.map((it) => it.label)).toEqual(['work']);
		expect(card.social).toEqual([{ network: 'github', handle: 'alice' }]);
		// older app versions read the flat fields: only what the circle shows is there
		expect(card).toMatchObject({ email: 'alice@example.com', street: 'Fabrikstraße 2' });
		expect(JSON.stringify(card)).not.toContain('alice@home.example');
		expect(JSON.stringify(card)).not.toContain('Wolkenweg');
		expect(JSON.stringify(card)).not.toContain('alice.private');
		// what the app needs to work stays
		expect(card).toMatchObject({ sharedAddress: alice.sharedAddress, devices: alice.devices, owner: alice.owner });
	});

	it('Family, and no circle, get the whole card', () => {
		expect(entriesOf(cardForCircle(alice, family))).toEqual(entriesOf(alice));
		expect(cardForCircle(alice, family).photo).toBe(alice.photo);
		expect(cardForCircle(alice, undefined)).toBe(alice);
	});

	it('without the photo or the organisation they are not on the card', () => {
		const card = cardForCircle(alice, ['phones.mobile']);
		expect(card).not.toHaveProperty('photo');
		expect(card.organization).toBe('');
		expect(card.emails).toEqual([]);
		expect(card.email).toBe('');
	});

	it('an own card from before #109 is filtered by its entries too', () => {
		const old = { firstName: 'Alice', email: 'alice@example.com', street: 'Wolkenweg 1', city: 'Musterstadt', category: 'private' };
		const card = cardForCircle(old, business);
		// private: Home and Private, which Business does not see
		expect(card.email).toBe('');
		expect(card.city).toBe('');
		expect(card).not.toHaveProperty('category');
	});

	it('our document of circles is checked: unknown fields out, 3 to 6 circles, a default among them or the whole card', () => {
		const doc = {
			circles: [
				{ id: 'family', name: '  Familie Wolkenfabrik  ', fields: ['photo', 'emails.private', 'secret.field'] },
				{ id: 'friends', fields: [] },
				{ id: 'friends', fields: ['photo'] },
				{ id: 'Bad Id', fields: [] },
				{ id: 'business', fields: ['emails.work'] }
			],
			defaultCircle: 'gone'
		};
		expect(circlesOf(doc)).toEqual({
			circles: [
				{ id: 'family', name: 'Familie Wolkenfabrik', fields: ['photo', 'emails.private'] },
				{ id: 'friends', fields: [] },
				{ id: 'business', fields: ['emails.work'] }
			],
			defaultCircle: ''
		});
		expect(circlesOf({ ...doc, defaultCircle: 'business' }).defaultCircle).toBe('business');
		expect(circlesOf(undefined)).toEqual(DEFAULT_CIRCLES);
		// saved and read back, the defaults are the same, their fields in the same order
		expect(JSON.stringify(circlesOf(JSON.parse(JSON.stringify(DEFAULT_CIRCLES))))).toBe(JSON.stringify(DEFAULT_CIRCLES));
		expect(circlesOf({ circles: [{ id: 'a', fields: [] }] })).toEqual(DEFAULT_CIRCLES);
		const many = { circles: Array.from({ length: MAX_CIRCLES + 1 }, (_, i) => ({ id: `c${i}`, fields: [] })) };
		expect(circlesOf(many)).toEqual(DEFAULT_CIRCLES);
		// a copy of the defaults: changing it changes nothing for the next
		circlesOf(undefined).circles[0].fields.length = 0;
		expect(fieldsOf(circlesOf(undefined), 'family')).toEqual(CIRCLE_FIELDS);
	});

	it('moving to a circle that shows less is said: what they received stays with them', () => {
		expect(showsLess(undefined, business)).toBe(true);
		expect(showsLess(undefined, family)).toBe(false);
		expect(showsLess(business, family)).toBe(false);
		expect(showsLess(family, business)).toBe(true);
		expect(showsLess(business, undefined)).toBe(false);
	});

	it('names: the given one, else the default in the language on screen; fields in words', () => {
		const tr = (key, values) => `${key}${values ? JSON.stringify(values) : ''}`;
		expect(circleName(tr, { id: 'business' })).toBe('circles.defaults.business');
		expect(circleName(tr, { id: 'business', name: 'Kunden' })).toBe('Kunden');
		expect(circleName(tr, { id: 'circle-5' })).toBe('circle-5');
		expect(fieldName(tr, 'photo')).toBe('circles.photo');
		expect(fieldName(tr, 'social.github')).toBe('card.networks.github');
		expect(fieldName(tr, 'phones.work')).toBe('card.entryLabel{"kind":"card.kinds.phone","label":"card.labels.work"}');
		expect(fieldName(tr, 'social.other')).toBe('card.entryLabel{"kind":"card.kinds.social","label":"card.labels.other"}');
		expect(newCircle([{ id: 'family' }, { id: 'circle-2' }], 'Kreis')).toEqual({ id: 'circle-3', name: 'Kreis', fields: ['photo'] });
	});
});

describe('in doubt, less (#100)', () => {
	const custom = circlesOf({ circles: [...DEFAULT_CIRCLES.circles, { id: 'circle-5', name: 'Club', fields: ['photo', 'emails.private'] }], defaultCircle: '' });
	/** what a request carries of a card: its name and city (contact-messages.js FROM_FIELDS) */
	const fromOf = (card) => Object.fromEntries(FROM_FIELDS.filter((field) => card[field]).map((field) => [field, card[field]]));

	it('no circle is the whole card; a circle we do not have is the name only', () => {
		expect(fieldsOf(DEFAULT_CIRCLES, undefined)).toBeUndefined();
		expect(fieldsOf(DEFAULT_CIRCLES, '')).toBeUndefined();
		expect(fieldsOf(DEFAULT_CIRCLES, 'circle-9')).toBe(NAME_ONLY);
		// circles not read yet, or not readable
		expect(fieldsOf(undefined, 'business')).toBe(NAME_ONLY);
		expect(hasCircle(DEFAULT_CIRCLES, 'business')).toBe(true);
		expect(hasCircle(DEFAULT_CIRCLES, 'circle-9')).toBe(false);
		expect(hasCircle(DEFAULT_CIRCLES, '')).toBe(false);
	});

	it('the name only: no entry, photo, organisation or city, also not in the flat fields', () => {
		const card = cardForCircle(alice, NAME_ONLY);
		expect(card).toMatchObject({ firstName: 'Alice', lastName: 'Wolkenfabrik', organization: '', email: '', street: '', city: '' });
		expect(card.photo).toBeUndefined();
		const { phones, emails, addresses, social } = entriesOf(card);
		expect([phones, emails, addresses, social].flat()).toEqual([]);
		// what the app needs to work stays
		expect(card).toMatchObject({ sharedAddress: alice.sharedAddress, devices: alice.devices, owner: alice.owner });
	});

	it('a custom circle whose circles cannot be read any more gives the name only, not the whole card', () => {
		expect(fieldsOf(custom, 'circle-5')).toEqual(['photo', 'emails.private']);
		// another device saved what this version cannot read: the defaults stand in, the custom circle is gone
		const unreadable = circlesOf({ circles: custom.circles.slice(0, 2), defaultCircle: '' });
		expect(fieldsOf(unreadable, 'circle-5')).toBe(NAME_ONLY);
	});

	it('a request carries only the name and city its circle shows, and the photo only where it is shown', () => {
		expect(fromOf(cardForCircle(alice, undefined))).toEqual({ firstName: 'Alice', lastName: 'Wolkenfabrik', city: 'Musterstadt' });
		// Business sees the work address: its city comes along
		expect(fromOf(cardForCircle(alice, business))).toEqual({ firstName: 'Alice', lastName: 'Wolkenfabrik', city: 'Musterstadt' });
		// Club sees no address: no city
		const club = cardForCircle(alice, fieldsOf(custom, 'circle-5'));
		expect(fromOf(club)).toEqual({ firstName: 'Alice', lastName: 'Wolkenfabrik' });
		expect(club.photo).toBe(alice.photo);
		const nameOnly = cardForCircle(alice, NAME_ONLY);
		expect(fromOf(nameOnly)).toEqual({ firstName: 'Alice', lastName: 'Wolkenfabrik' });
		expect(nameOnly.photo).toBeUndefined();
	});

	it('the members of a removed circle go where the person chose, also through a circle removed after them', () => {
		const abouts = new Map([
			['did:key:z6MkBob', { _id: 'about:1', about: 'did:key:z6MkBob', circle: 'business' }],
			['did:key:z6MkCarol', { _id: 'about:2', about: 'did:key:z6MkCarol', circle: 'circle-5', note: 'met at the stand' }],
			['did:key:z6MkDave', { _id: 'about:3', about: 'did:key:z6MkDave', circle: 'family' }],
			['did:key:z6MkErin', { _id: 'about:4', about: 'did:key:z6MkErin', note: 'no circle' }]
		]);
		expect(membersOf(abouts, 'business')).toBe(1);
		expect(membersOf(abouts, 'friends')).toBe(0);
		const moved = movedMembers(abouts, { 'circle-5': 'business', business: 'acquaintances' });
		expect(moved.map(({ did, circle }) => [did, circle])).toEqual([
			['did:key:z6MkBob', 'acquaintances'],
			['did:key:z6MkCarol', 'acquaintances']
		]);
		// their document keeps the rest (the note)
		expect(moved[1].about.note).toBe('met at the stand');
		// '' is no circle: the whole card, as chosen
		expect(movedMembers(abouts, { family: '' })).toEqual([{ did: 'did:key:z6MkDave', about: abouts.get('did:key:z6MkDave'), circle: undefined }]);
		// a loop ends
		expect(movedMembers(abouts, { business: 'circle-5', 'circle-5': 'business' })).toHaveLength(2);
	});
});

describe('changes not saved yet (#110)', () => {
	const saved = circlesOf(DEFAULT_CIRCLES);
	const edit = (change) => {
		const draft = structuredClone(saved);
		change(draft);
		return circlesOf(draft);
	};

	it('nothing changed: none', () => {
		expect(changesOf(saved, circlesOf(structuredClone(saved)))).toBe(0);
	});

	it('counts each field shown or no longer shown, each name, and the circle for a new code', () => {
		const business = (draft) => draft.circles.find((circle) => circle.id === 'business');
		expect(changesOf(saved, edit((draft) => business(draft).fields.push('addresses.home')))).toBe(1);
		expect(
			changesOf(
				saved,
				edit((draft) => {
					business(draft).fields = business(draft).fields.filter((field) => field !== 'photo');
					business(draft).fields.push('addresses.home');
					business(draft).name = 'Stromwerk';
					draft.defaultCircle = 'business';
				})
			)
		).toBe(4);
	});

	it('counts a circle added or removed once, whatever it shows', () => {
		expect(changesOf(saved, edit((draft) => draft.circles.push(newCircle(draft.circles, 'Circle 5'))))).toBe(1);
		expect(changesOf(saved, edit((draft) => draft.circles.splice(3, 1)))).toBe(1);
	});
});

describe('the business card of a circle', () => {
	const circles = circlesOf({
		circles: [
			{ id: 'family', fields: [] },
			{ id: 'friends', fields: [] },
			{ id: 'business', fields: [], businessCard: 'le-space' },
			{ id: 'odd', fields: [], businessCard: 'Not An Id' }
		]
	});

	it('is kept with the circle, and only as an id', () => {
		expect(circles.circles.find((it) => it.id === 'business')).toEqual({ id: 'business', fields: [], businessCard: 'le-space' });
		expect(circles.circles.find((it) => it.id === 'odd')).not.toHaveProperty('businessCard');
	});

	it("is what a member gets, unless one was chosen for them; '' is the main card chosen", () => {
		expect(businessCardOfContact({ circle: 'business' }, circles)).toBe('le-space');
		expect(businessCardOfContact({ circle: 'business', businessCard: '' }, circles)).toBe('');
		expect(businessCardOfContact({ circle: 'business', businessCard: 'other' }, circles)).toBe('other');
		expect(businessCardOfContact({ circle: 'family' }, circles)).toBe('');
		expect(businessCardOfContact(undefined, circles)).toBe('');
		expect(businessCardOfContact({ circle: 'gone' }, circles)).toBe('');
	});

	it('counts as a change in Settings', () => {
		const draft = structuredClone(circles);
		draft.circles[0].businessCard = 'le-space';
		expect(changesOf(circles, draft)).toBe(1);
	});
});

describe('what a circle leaves out of a card', () => {
	it('is nothing for the whole card, and for a circle that shows everything', () => {
		expect(hiddenFieldsOf(alice, undefined)).toEqual([]);
		expect(hiddenFieldsOf(alice, family)).toEqual([]);
	});

	it('names the fields the card has and the circle does not show, in the order of the card', () => {
		expect(hiddenFieldsOf(alice, business)).toEqual(['phones.home', 'emails.private', 'addresses.home', 'social.instagram']);
		expect(hiddenFieldsOf(alice, NAME_ONLY)).toEqual([
			'photo',
			'organization',
			'phones.mobile',
			'phones.home',
			'emails.private',
			'emails.work',
			'addresses.home',
			'addresses.work',
			'social.github',
			'social.instagram'
		]);
	});

	it('names nothing the card does not have', () => {
		expect(hiddenFieldsOf({ firstName: 'Bob' }, NAME_ONLY)).toEqual([]);
		expect(hiddenFieldsOf(undefined, NAME_ONLY)).toEqual([]);
	});
});
