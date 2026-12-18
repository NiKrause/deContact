import { describe, expect, it } from 'vitest';
import { addArgsOf, entriesOfAdded } from './contacts-cards.js';
import { entriesOf } from '#lib/card/entries.js';
import { fullNameOf } from '#lib/card-template/fields.js';

// The spec's test vectors for `add`, as Le-Space/ucep-spec test-vectors/contacts-add-v1.json
// has them (byte for byte; extensions/contacts.md, "add"). Each refused card names the JSON
// Pointer the error's `field` gives; the sequences are the provider's (contacts-provider.spec.js).
// A JSON import would need a JSON plugin in vitest; as text it needs none.
import vectorsText from './contacts-add-v1.json?raw';

const vectors = JSON.parse(vectorsText);

describe('add: the cards of the spec vectors', () => {
	for (const vector of vectors.cards) {
		it(`${vector.name}: ${vector.description}`, () => {
			const got = addArgsOf(vector.args);
			if (vector.expected === 'accepted') {
				expect(got).toMatchObject({ ok: true, id: vector.args.id });
			} else {
				expect(got).toEqual({
					ok: false,
					field: vector.at,
					...(vector.reason ? { reason: vector.reason } : {})
				});
			}
		});
	}
	it('the name a card gets from its parts is the one deContact shows', () => {
		const named = vectors.cards.filter((it) => it.expected === 'accepted' && it.cardName);
		expect(named.length).toBeGreaterThan(0);
		for (const vector of named) {
			const got = addArgsOf(vector.args);
			if (!got.ok) throw new Error(vector.name);
			const entries = entriesOf(entriesOfAdded(got.card));
			expect(fullNameOf(entries, entries.lang)).toBe(vector.cardName);
		}
	});
});

describe('add: the card deContact keeps', () => {
	it('the entries of a card, home e-mail as private, the country as its code', () => {
		const got = addArgsOf(vectors.cards.find((it) => it.name === 'full').args);
		if (!got.ok) throw new Error('refused');
		expect(entriesOfAdded(got.card)).toEqual({
			firstName: 'Max',
			lastName: 'Mustermann',
			organization: 'Muster & Co. KG',
			title: 'Buyer',
			addresses: [
				{
					label: 'work',
					street: 'Beispielweg 7',
					postalCode: '54321',
					city: 'Beispielhausen',
					countryRegion: 'DE',
					region: 'Musterland'
				},
				{ label: 'home', street: '', postalCode: '', city: 'Musterstadt', countryRegion: '' }
			],
			emails: [{ label: 'work', value: 'max.mustermann@example.org' }],
			phones: [{ label: 'mobile', value: '+49 170 0000000' }],
			social: [],
			extras: [
				{ key: 'customer-number', label: 'Customer number', value: '10042' },
				{ key: 'department', value: 'Purchasing' }
			]
		});
		const home = addArgsOf({
			id: 'h',
			card: { name: 'Erika', emails: [{ label: 'home', value: 'erika@example.org' }] }
		});
		if (!home.ok) throw new Error('refused');
		expect(entriesOfAdded(home.card).emails).toEqual([
			{ label: 'private', value: 'erika@example.org' }
		]);
	});
	it('a name its parts do not make up stays whole, as the family name', () => {
		const got = addArgsOf({
			id: 'n',
			card: { name: 'Dr. Erika Mustermann', givenName: 'Erika', familyName: 'Mustermann' }
		});
		if (!got.ok) throw new Error('refused');
		expect(entriesOfAdded(got.card)).toMatchObject({
			firstName: '',
			lastName: 'Dr. Erika Mustermann'
		});
	});
	it('values are kept trimmed and in NFC', () => {
		const got = addArgsOf({ id: 'u', card: { organization: '  Müller KG ' } });
		if (!got.ok) throw new Error('refused');
		expect(entriesOfAdded(got.card).organization).toBe('Müller KG');
	});
});
