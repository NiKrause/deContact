import { describe, expect, it } from 'vitest';
import {
	MAX_PUBLISHED_COLLECTIONS,
	publishedCids,
	publishedOf,
	withPublished
} from './published-collections.js';
import { MAX_COLLECTION_DESIGNS } from './design-collection.js';
import { stamped } from './updated.js';
import { CID } from 'multiformats/cid';
import * as json from 'multiformats/codecs/json';
import * as dagCbor from '@ipld/dag-cbor';
import { sha256 } from 'multiformats/hashes/sha2';

const cidOf = async (value, codec = json) =>
	CID.createV1(codec.code, await sha256.digest(codec.encode(value))).toString();
const collection = await cidOf({ c: 1 });
const other = await cidOf({ c: 2 });
const designs = [await cidOf({ d: 1 }), await cidOf({ d: 2 })];

describe('the design collections we published, on our card (#240)', () => {
	it('a collection published goes first, with its designs and the time', () => {
		const card = withPublished(
			{ _id: 'own', firstName: 'Alice' },
			{ cid: collection, designs },
			1000
		);
		expect(card).toEqual({
			_id: 'own',
			firstName: 'Alice',
			collections: [{ cid: collection, designs, at: 1000 }]
		});
		const next = withPublished(card, { cid: other, designs: [designs[0]] }, 2000);
		expect(next.collections.map((it) => it.cid)).toEqual([other, collection]);
	});

	it('with its name, cut, for our list; none on one published before', () => {
		const card = withPublished({}, { cid: collection, designs, name: '  Harps and pianos  ' }, 1);
		expect(card.collections[0]).toEqual({ cid: collection, designs, at: 1, name: 'Harps and pianos' });
		expect(publishedOf([{ cid: other, designs: [], at: 2, name: 'x'.repeat(100) }])[0].name).toHaveLength(60);
		expect(publishedOf([{ cid: other, designs: [], at: 2, name: 7 }])[0]).not.toHaveProperty('name');
	});

	it('one published again moves to the front, once', () => {
		const card = withPublished(
			withPublished(withPublished({}, { cid: collection, designs }, 1), { cid: other, designs }, 2),
			{ cid: collection, designs },
			3
		);
		expect(card.collections.map((it) => [it.cid, it.at])).toEqual([
			[collection, 3],
			[other, 2]
		]);
	});

	it('at most MAX_PUBLISHED_COLLECTIONS: the oldest goes', async () => {
		let card = {};
		const cids = [];
		for (let i = 0; i <= MAX_PUBLISHED_COLLECTIONS; i++) {
			cids.push(await cidOf({ n: i }));
			card = withPublished(card, { cid: cids[i], designs: [] }, i + 1);
		}
		expect(card.collections).toHaveLength(MAX_PUBLISHED_COLLECTIONS);
		expect(card.collections.map((it) => it.cid)).not.toContain(cids[0]);
	});

	it('what a card says is checked: only CIDs a collection may name, each once, within the limits', async () => {
		const cbor = await cidOf({ x: 1 }, dagCbor);
		const many = await Promise.all(
			Array.from({ length: MAX_COLLECTION_DESIGNS + 3 }, (_, i) => cidOf({ m: i }))
		);
		expect(publishedOf('no')).toEqual([]);
		expect(
			publishedOf([
				null,
				{ cid: 'https://example.com/c.json', designs },
				{ cid: cbor, designs },
				{ cid: collection, designs: [designs[0], designs[0], 'ipfs://x', cbor, 7], at: -1 },
				{ cid: collection, designs: [designs[1]] },
				{ cid: other, designs: many, at: 5 }
			])
		).toEqual([
			{ cid: collection, designs: [designs[0]], at: 0 },
			{ cid: other, designs: many.slice(0, MAX_COLLECTION_DESIGNS), at: 5 }
		]);
		expect(() => withPublished({}, { cid: 'not a cid', designs })).toThrow(TypeError);
	});

	it('every CID for the relays: each collection and its designs, each once', () => {
		const card = withPublished(
			withPublished({}, { cid: collection, designs }, 1),
			{ cid: other, designs: [designs[1]] },
			2
		);
		expect(publishedCids(card)).toEqual([other, designs[1], collection, designs[0]]);
		expect(publishedCids({})).toEqual([]);
		expect(publishedCids(undefined)).toEqual([]);
	});

	it('publishing does not change when the card says it was changed', () => {
		const before = { _id: 'own', firstName: 'Alice', updatedAt: 1700000000000 };
		expect(stamped(withPublished(before, { cid: collection, designs }), before).updatedAt).toBe(
			1700000000000
		);
	});
});
