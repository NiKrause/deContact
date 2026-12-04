import { describe, expect, it } from 'vitest';

import { contactsToOffer, newOffer, offerOf, offersFor } from './design-offer.js';
import { MAX_SET_DESIGNS, MAX_SET_NAME } from './design-set.js';
import { newLinkKey } from '../network/link-mail.js';

const me = 'did:key:z6MkMe';
const bob = 'did:key:z6MkBob';
const carol = 'did:key:z6MkCarol';
const dave = 'did:key:z6MkDave';

describe('designs offered to a contact (#215)', () => {
	it('a new offer names the link, the set and its size', () => {
		const key = newLinkKey();
		expect(newOffer({ key, name: '  Harp cards ', count: 2 }, 7)).toEqual({ k: key, name: 'Harp cards', count: 2, at: 7 });
		expect(newOffer({ key, count: 1 }, 7)).toEqual({ k: key, name: '', count: 1, at: 7 });
		expect(() => newOffer({ key: 'not a key', name: 'x', count: 1 })).toThrow(TypeError);
	});

	it('an offer on a card comes from outside: checked, never thrown at', () => {
		const k = newLinkKey();
		expect(offerOf({ k, name: 'Harp cards', count: 3, at: 5 })).toEqual({ k, name: 'Harp cards', count: 3, at: 5 });
		// what does not fit is put right, more fields are left behind
		expect(offerOf({ k, name: 'x'.repeat(MAX_SET_NAME + 20), count: MAX_SET_DESIGNS + 1, at: -1, more: '<script>' })).toEqual({
			k,
			name: 'x'.repeat(MAX_SET_NAME),
			count: 1,
			at: 0
		});
		expect(offerOf({ k, name: 7, count: '2', at: 'now' })).toEqual({ k, name: '', count: 1, at: 0 });
		for (const not of [undefined, null, '', k, 7, [], [k], {}, { k: 'short' }, { k: `${k}/../x` }, { k: 7 }]) expect(offerOf(not)).toBeUndefined();
	});
});

describe('whom we may offer designs', () => {
	const rows = [
		{ _id: 'contact:me', owner: me, own: true, firstName: 'Me' },
		{ _id: 'contact:carol', owner: carol, firstName: 'Carol', lastName: 'Zimmer' },
		{ _id: 'contact:bob', owner: bob, firstName: ' Bob ', lastName: 'Ahorn' },
		// a request not answered yet: no card, the DID stands for the name
		{ _id: 'contact:dave', owner: dave, lastName: dave },
		// added by hand, or without a name: nobody whose book we write into
		{ _id: 'hand', firstName: 'Erna' },
		{ _id: 'contact:nameless', owner: 'did:key:z6MkNameless' }
	];

	it('the contacts our card goes to, by name', () => {
		expect(contactsToOffer(rows, new Map(), me)).toEqual([
			{ did: bob, name: 'Bob Ahorn' },
			{ did: carol, name: 'Carol Zimmer' }
		]);
	});

	it('not somebody we stopped sharing our card with; each contact once', () => {
		const about = new Map([[bob, { _id: 'about:b', about: bob, withheld: true }]]);
		expect(contactsToOffer([...rows, rows[1]], about, me)).toEqual([{ did: carol, name: 'Carol Zimmer' }]);
	});

	it('nothing from nothing', () => {
		expect(contactsToOffer(undefined, undefined, undefined)).toEqual([]);
		expect(contactsToOffer([null, 7, {}], undefined, me)).toEqual([]);
	});
});

describe('the designs our contacts offer us', () => {
	const first = newLinkKey();
	const second = newLinkKey();
	const rows = [
		{ _id: 'contact:me', owner: me, own: true, firstName: 'Me', designs: { k: newLinkKey(), name: 'mine', count: 1, at: 99 } },
		{ _id: 'contact:bob', owner: bob, firstName: 'Bob', lastName: 'Ahorn', designs: { k: first, name: 'Harp cards', count: 2, at: 10 } },
		{ _id: 'contact:carol', owner: carol, firstName: 'Carol', designs: { k: second, name: '', count: 1, at: 20 } },
		{ _id: 'contact:dave', owner: dave, lastName: dave, designs: { k: 'not a key' } }
	];

	it('what each card says, the latest first; not our own card, not a broken offer', () => {
		expect(offersFor(rows, new Map(), me)).toEqual([
			{ did: carol, name: 'Carol', offer: { k: second, name: '', count: 1, at: 20 }, seen: false },
			{ did: bob, name: 'Bob Ahorn', offer: { k: first, name: 'Harp cards', count: 2, at: 10 }, seen: false }
		]);
	});

	it('looked at: the key of the set we opened; their next set counts as new', () => {
		const about = new Map([
			[bob, { _id: 'about:b', about: bob, seenDesigns: first }],
			[carol, { _id: 'about:c', about: carol, seenDesigns: first }]
		]);
		const offers = offersFor(rows, about, me);
		expect(offers.find((it) => it.did === bob)?.seen).toBe(true);
		expect(offers.find((it) => it.did === carol)?.seen).toBe(false);
	});

	it('the same set on two cards shows once', () => {
		const twice = [rows[1], { ...rows[2], designs: rows[1].designs }];
		expect(offersFor(twice, undefined, me)).toHaveLength(1);
		expect(offersFor(undefined, undefined, me)).toEqual([]);
	});
});
