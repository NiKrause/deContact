import { describe, expect, it } from 'vitest';
import {
	LIMITS,
	codePoints,
	contactsCardOf,
	fit,
	formLinkArgsOf,
	getArgsOf,
	isAnswered,
	refKeyOf,
	refOf,
	search,
	searchArgsOf
} from './contacts-cards.js';

const ME = 'did:key:z6MkMe';
/** a contact's card as the address book shows it; made-up people */
const card = (id, fields) => ({ _id: id, id, owner: `did:key:z6Mk${id}`, ...fields });

const erika = card('erika', {
	firstName: 'Erika',
	lastName: 'Mustermann',
	organization: 'Beispiel GmbH',
	title: 'Buyer',
	lang: 'de',
	addresses: [
		{
			label: 'work',
			street: 'Musterstraße 1',
			postalCode: '12345',
			city: 'Musterstadt',
			countryRegion: 'DE'
		},
		{ label: 'home', street: '', postalCode: '', city: '', countryRegion: '' }
	],
	emails: [
		{ label: 'work', value: 'erika.mustermann@example.org' },
		{ label: 'private', value: 'erika@example.org' }
	],
	phones: [{ label: 'mobile', value: '+49 123 456789' }]
});
const muller = card('mueller', {
	firstName: 'Jürgen',
	lastName: 'Müller',
	addresses: [{ label: 'home', city: 'Beispielhausen' }]
});
const company = card('company', {
	organization: 'Muster & Co. KG',
	addresses: [{ label: 'work', city: 'Beispielhausen' }]
});
const inMusterstadt = card('anna', {
	firstName: 'Anna',
	lastName: 'Beispiel',
	addresses: [
		{ label: 'home', city: 'Nebenort' },
		{ label: 'work', city: 'Musterstadt' }
	]
});

describe('which cards another app sees', () => {
	it('a contact with a name or an organisation', () => {
		expect(isAnswered(erika, ME)).toBe(true);
		expect(isAnswered(company, ME)).toBe(true);
	});
	it('not our own card, not a placeholder, not a card without a name or an organisation', () => {
		expect(isAnswered({ ...erika, owner: ME, own: true }, ME)).toBe(false);
		expect(isAnswered(card('x', { firstName: 'invited', lastName: 'did:key:z6Mkx' }), ME)).toBe(
			false
		);
		expect(isAnswered(card('y', { emails: [{ label: 'work', value: 'y@example.org' }] }), ME)).toBe(
			false
		);
	});
});

describe('a card in the form of contacts 0.1.0', () => {
	it('takes the name, the entries and their labels', () => {
		expect(contactsCardOf(erika, 'r1')).toEqual({
			ref: 'r1',
			name: 'Erika Mustermann',
			givenName: 'Erika',
			familyName: 'Mustermann',
			organization: 'Beispiel GmbH',
			title: 'Buyer',
			// the empty address is left out
			addresses: [
				{
					label: 'work',
					street: 'Musterstraße 1',
					postalCode: '12345',
					city: 'Musterstadt',
					country: 'DE'
				}
			],
			// deContact's private e-mail is the spec's home
			emails: [
				{ label: 'work', value: 'erika.mustermann@example.org' },
				{ label: 'home', value: 'erika@example.org' }
			],
			phones: [{ label: 'mobile', value: '+49 123 456789' }],
			extras: []
		});
	});
	it('names no country it cannot map', () => {
		const out = contactsCardOf(
			card('z', {
				firstName: 'Zoe',
				addresses: [{ label: 'home', city: 'Musterstadt', countryRegion: 'somewhere' }]
			}),
			'r2'
		);
		expect(out.addresses).toEqual([{ label: 'home', city: 'Musterstadt' }]);
		expect(out).not.toHaveProperty('truncated');
	});
	it('an organisation alone is a card; a name alone too', () => {
		expect(contactsCardOf(company, 'r3')).toMatchObject({ organization: 'Muster & Co. KG' });
		expect(contactsCardOf(company, 'r3')).not.toHaveProperty('name');
	});
	it('keeps to the limits in code points, between characters, and says so', () => {
		// 99 letters and a flag of two code points: the flag does not fit the 100 of a given name
		const long = card('long', { firstName: `${'a'.repeat(99)}🇩🇪`, lastName: 'B' });
		const out = contactsCardOf(long, 'r4');
		expect(out.givenName).toBe('a'.repeat(99));
		expect(out.truncated).toBe(true);
	});
	it('a card a form made: the region of its address, and its extra fields', () => {
		const out = contactsCardOf(
			card('form', {
				firstName: 'Erika',
				lastName: 'Mustermann',
				addresses: [
					{ label: 'work', city: 'Musterstadt', region: 'Musterland', countryRegion: 'DE' }
				],
				extras: [
					{ key: 'branch-code', label: 'Branch code', value: '0042' },
					{ key: 'vat-id', value: 'DE123456789' }
				]
			}),
			'r5'
		);
		expect(out.addresses).toEqual([
			{ label: 'work', city: 'Musterstadt', region: 'Musterland', country: 'DE' }
		]);
		expect(out.extras).toEqual([
			{ key: 'branch-code', label: 'Branch code', value: '0042' },
			{ key: 'vat-id', value: 'DE123456789' }
		]);
	});
	it('takes no control characters', () => {
		expect(fit('Erika\u0007 Muster\u2028mann', 100)).toEqual({
			text: 'Erika  Muster mann',
			shortened: false
		});
	});
});

describe('the arguments', () => {
	it('search: a query of 2 to 100 characters, a limit of 1 to 10', () => {
		expect(searchArgsOf({ query: 'mu' })).toEqual({ ok: true, query: 'mu', limit: 10 });
		expect(searchArgsOf({ query: ' muster ', limit: 3 })).toEqual({
			ok: true,
			query: 'muster',
			limit: 3
		});
		expect(searchArgsOf({ query: 'm' })).toEqual({ ok: false, field: 'query' });
		expect(searchArgsOf({ query: 'm'.repeat(101) })).toEqual({ ok: false, field: 'query' });
		expect(searchArgsOf({ query: 'muster', limit: 11 })).toEqual({ ok: false, field: 'limit' });
		expect(searchArgsOf({ query: 'muster', limit: 2.5 })).toEqual({ ok: false, field: 'limit' });
		expect(searchArgsOf({ query: 'muster', all: true })).toEqual({ ok: false, field: 'all' });
		expect(searchArgsOf({ query: 'mu\u0000ster' })).toEqual({ ok: false, field: 'query' });
		expect(searchArgsOf(null)).toEqual({ ok: false, field: 'query' });
	});
	it('get: a ref of the ref alphabet', () => {
		expect(getArgsOf({ ref: 'k2v8d3f1q9' })).toEqual({ ok: true, ref: 'k2v8d3f1q9' });
		expect(getArgsOf({ ref: 'a/b' })).toEqual({ ok: false, field: 'ref' });
		expect(getArgsOf({ ref: 'a'.repeat(LIMITS.ref + 1) })).toEqual({ ok: false, field: 'ref' });
		expect(getArgsOf({ ref: 'r1', more: 1 })).toEqual({ ok: false, field: 'more' });
	});
	it('form-link: a template CID in base32, a label of at most 60 characters', () => {
		const cid = 'bagaaierasords4njcts6vs7qvdjfcvgnume4hqohf65zsfguprqphs3icwea';
		expect(formLinkArgsOf({ template: cid })).toEqual({ ok: true, template: cid, label: '' });
		expect(formLinkArgsOf({ template: cid, label: ' Beispiel GmbH ' })).toEqual({
			ok: true,
			template: cid,
			label: 'Beispiel GmbH'
		});
		expect(formLinkArgsOf({ template: cid, label: 'x'.repeat(61) })).toEqual({
			ok: false,
			field: 'label'
		});
		expect(formLinkArgsOf({ template: cid, label: 'a\u0007b' })).toEqual({
			ok: false,
			field: 'label'
		});
		// base58, upper case, none: not a CID as form-link takes it
		expect(formLinkArgsOf({ template: 'QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG' })).toEqual({
			ok: false,
			field: 'template'
		});
		expect(formLinkArgsOf({ template: cid.toUpperCase() })).toEqual({
			ok: false,
			field: 'template'
		});
		expect(formLinkArgsOf({})).toEqual({ ok: false, field: 'template' });
		expect(formLinkArgsOf({ template: cid, more: 1 })).toEqual({ ok: false, field: 'more' });
	});
});

describe('search', () => {
	const cards = [erika, muller, company, inMusterstadt].map((it) => ({ card: it, ref: it._id }));
	const refs = (query, limit = 10) => search(cards, query, limit).cards.map((it) => it.ref);

	it('every word begins a word of the name, the organisation or a city', () => {
		expect(refs('erika')).toEqual(['erika']);
		expect(refs('erika muster')).toEqual(['erika']);
		expect(refs('erika beispielhausen')).toEqual([]);
		expect(refs('rika')).toEqual([]);
	});
	it('ignores case and diacritics, both ways', () => {
		expect(refs('müller')).toEqual(['mueller']);
		expect(refs('MULLER')).toEqual(['mueller']);
		expect(refs('jurgen')).toEqual(['mueller']);
	});
	it('words are split at punctuation too', () => {
		expect(refs('co')).toEqual(['company']);
	});
	it('matches in the name first, then the organisation, then a city; then alphabetical', () => {
		// Mustermann (name) before Muster & Co. (organisation) before Anna in Musterstadt (city)
		expect(refs('muster')).toEqual(['erika', 'company', 'anna']);
	});
	it('answers the city that matched, else the first; nothing else of a card', () => {
		const { cards: found } = search(cards, 'musterstadt', 10);
		expect(found).toEqual([
			{ ref: 'anna', name: 'Anna Beispiel', city: 'Musterstadt' },
			{ ref: 'erika', name: 'Erika Mustermann', organization: 'Beispiel GmbH', city: 'Musterstadt' }
		]);
		expect(search(cards, 'anna', 10).cards[0].city).toBe('Nebenort');
	});
	it('says when more cards match than it returned', () => {
		expect(search(cards, 'muster', 2)).toMatchObject({ more: true });
		expect(search(cards, 'muster', 3)).toMatchObject({ more: false });
	});
});

describe('ref', () => {
	const signer = {
		sign: async (data) => new Uint8Array(await crypto.subtle.digest('SHA-256', data))
	};

	it('is opaque, 22 characters of the ref alphabet, and the same each time', async () => {
		const key = await refKeyOf(signer);
		const one = await refOf(key, 'contact:did:key:z6MkErika');
		expect(one).toMatch(/^[A-Za-z0-9_-]{22}$/);
		expect(await refOf(await refKeyOf(signer), 'contact:did:key:z6MkErika')).toBe(one);
		expect(await refOf(key, 'contact:did:key:z6MkBob')).not.toBe(one);
		expect(one).not.toContain('Erika');
	});
	it('another identity makes other refs', async () => {
		const other = {
			sign: async (data) =>
				new Uint8Array(await crypto.subtle.digest('SHA-256', new Uint8Array([...data, 1])))
		};
		const id = 'contact:did:key:z6MkErika';
		expect(await refOf(await refKeyOf(other), id)).not.toBe(
			await refOf(await refKeyOf(signer), id)
		);
	});
});

it('counts code points, not UTF-16 units', () => {
	expect(codePoints('🇩🇪')).toBe(2);
	expect('🇩🇪'.length).toBe(4);
});
