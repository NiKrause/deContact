import { describe, expect, it } from 'vitest';
import {
	MAX_OPENED_COLLECTIONS,
	OPENED_FIELD,
	openedOf,
	withOpened,
	withoutAnyOpened,
	withoutOpened
} from './opened-collections.js';
import { MAX_COLLECTION_NAME_LENGTH } from './collection-cid.js';
import { MAX_COLLECTION_NAME } from './design-collection.js';
import { cardForContact } from './business-cards.js';
import { stamped } from './updated.js';
import { mergeOwnCard } from './merge-own-card.js';
import { CID } from 'multiformats/cid';
import * as json from 'multiformats/codecs/json';
import * as dagCbor from '@ipld/dag-cbor';
import { sha256 } from 'multiformats/hashes/sha2';

const cidOf = async (value, codec = json) =>
	CID.createV1(codec.code, await sha256.digest(codec.encode(value))).toString();
const one = await cidOf({ c: 1 });
const two = await cidOf({ c: 2 });
const HOUR = 60 * 60 * 1000;

describe('the design collections we opened, on our card (#240)', () => {
	it('a collection opened goes first, with its name and the time', () => {
		const card = withOpened({ _id: 'own', firstName: 'Alice' }, { cid: one, name: 'Harps' }, { now: 1000 });
		expect(card).toEqual({
			_id: 'own',
			firstName: 'Alice',
			[OPENED_FIELD]: [{ cid: one, name: 'Harps', at: 1000 }]
		});
		const next = withOpened(card, { cid: two, name: 'Pianos' }, { now: 2000 });
		expect(next[OPENED_FIELD].map((it) => it.cid)).toEqual([two, one]);
	});

	it('one opened again moves to the front, once, with the name it has now', () => {
		let card = withOpened({}, { cid: one, name: 'Old' }, { now: 1 });
		card = withOpened(card, { cid: two }, { now: 2 });
		card = withOpened(card, { cid: one, name: 'New' }, { now: 3 });
		expect(card[OPENED_FIELD]).toEqual([
			{ cid: one, name: 'New', at: 3 },
			{ cid: two, name: '', at: 2 }
		]);
	});

	it('the same collection opened again soon is not written again', () => {
		const card = withOpened({}, { cid: one, name: 'Harps' }, { now: 1000 });
		expect(withOpened(card, { cid: one, name: 'Harps' }, { now: 1000 + HOUR - 1 })).toBeUndefined();
		expect(withOpened(card, { cid: one, name: 'Harps' }, { now: 1000 + HOUR })[OPENED_FIELD][0].at).toBe(1000 + HOUR);
		// a new name is written at once
		expect(withOpened(card, { cid: one, name: 'Harfen' }, { now: 1001 })[OPENED_FIELD][0].name).toBe('Harfen');
	});

	it('at most MAX_OPENED_COLLECTIONS: the oldest goes', async () => {
		let card = {};
		const cids = [];
		for (let i = 0; i <= MAX_OPENED_COLLECTIONS; i++) {
			cids.push(await cidOf({ n: i }));
			card = withOpened(card, { cid: cids[i] }, { now: i + 1 });
		}
		expect(card[OPENED_FIELD]).toHaveLength(MAX_OPENED_COLLECTIONS);
		expect(card[OPENED_FIELD].map((it) => it.cid)).not.toContain(cids[0]);
	});

	it('what a card says is checked: only CIDs a collection may name, each once, names cut', async () => {
		const cbor = await cidOf({ c: 3 }, dagCbor);
		const long = 'x'.repeat(MAX_COLLECTION_NAME_LENGTH + 20);
		expect(
			openedOf([
				{ cid: one, name: long, at: 5 },
				{ cid: one, name: 'again', at: 6 },
				{ cid: cbor, name: 'cbor' },
				{ cid: 'not a cid' },
				'text',
				null,
				{ cid: two, name: 42, at: -1 }
			])
		).toEqual([
			{ cid: one, name: 'x'.repeat(MAX_COLLECTION_NAME_LENGTH), at: 5 },
			{ cid: two, name: '', at: 0 }
		]);
		expect(openedOf('nonsense')).toEqual([]);
		expect(() => withOpened({}, { cid: 'nope' })).toThrow(TypeError);
	});

	it('the longest name is the one a collection may have', () => {
		expect(MAX_COLLECTION_NAME_LENGTH).toBe(MAX_COLLECTION_NAME);
	});

	it('a collection taken off the list; the field goes with the last one', () => {
		let card = withOpened(withOpened({ _id: 'own' }, { cid: one }, { now: 1 }), { cid: two }, { now: 2 });
		card = withoutOpened(card, two);
		expect(card[OPENED_FIELD].map((it) => it.cid)).toEqual([one]);
		expect(withoutOpened(card, two)).toBeUndefined();
		expect(withoutOpened(card, one)).toEqual({ _id: 'own' });
	});

	it('no contact gets the list: not in the card they get, whatever their circle', () => {
		const card = withOpened({ _id: 'own', firstName: 'Alice', own: true }, { cid: one, name: 'Harps' }, { now: 1 });
		expect(cardForContact(card)).not.toHaveProperty(OPENED_FIELD);
		expect(cardForContact(card, { fields: ['photo'] })).not.toHaveProperty(OPENED_FIELD);
		expect(withoutAnyOpened(card)).not.toHaveProperty(OPENED_FIELD);
		const plain = { firstName: 'Bob' };
		expect(withoutAnyOpened(plain)).toBe(plain);
	});

	it('opening a collection is no change of the card', () => {
		const card = { _id: 'own', firstName: 'Alice', updatedAt: 100 };
		const next = withOpened(card, { cid: one }, { now: 5000 });
		expect(stamped(next, card, 9000).updatedAt).toBe(100);
	});

	it('saving the form keeps a collection opened meanwhile on another device', () => {
		const base = { _id: 'own', firstName: 'Alice' };
		const now = withOpened(base, { cid: one }, { now: 1 });
		const ours = { ...base, firstName: 'Alicia' };
		const { card, kept } = mergeOwnCard(base, ours, now);
		expect(card.firstName).toBe('Alicia');
		expect(card[OPENED_FIELD]).toEqual(now[OPENED_FIELD]);
		// and does not tell the person about it: it is nothing they see on the card
		expect(kept).not.toContain(OPENED_FIELD);
	});
});
