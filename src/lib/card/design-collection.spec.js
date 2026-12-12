import { describe, expect, it } from 'vitest';
import { CID } from 'multiformats/cid';
import * as json from 'multiformats/codecs/json';
import * as raw from 'multiformats/codecs/raw';
import * as dagCbor from '@ipld/dag-cbor';
import { sha256 } from 'multiformats/hashes/sha2';

import {
	CollectionError,
	MAX_COLLECTION_DESIGNS,
	MAX_DESCRIPTION,
	MAX_DESIGN_BYTES,
	blockOf,
	cidIn,
	collectionBlocks,
	collectionDesignOf,
	collectionOf,
	designCidOf,
	designFile,
	readBlock,
	templateOfDesign
} from './design-collection.js';
import { collectionLink, collectionCidOf, COLLECTION_PLACE } from './design-link.js';
import { MAX_DESIGN_NAME, designOf, withDesignAsBusinessCard } from './design-set.js';
import { businessCardsOf } from './business-cards.js';
import { MAX_VARIANT_LENGTH } from './template.js';
import { CHRISTMAS_COLLECTION, christmasCollection } from '../card-template/collections.js';
import { BUILTINS, EXTRAS } from '../card-template/builtins.js';
import { withoutValues } from '../card-template/neutral.js';
import { fetchBlock, putBlocks, readCollection } from '../network/design-blocks.js';

const svg = (colour, more = '') =>
	`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 340 200"><rect width="340" height="200" fill="${colour}"/><text x="20" y="40" id="dc-fn">Name</text>${more}</svg>`;
const reason = async (promise) => {
	try {
		await promise;
	} catch (error) {
		return error instanceof CollectionError ? error.reason : error;
	}
	return 'no error';
};
const reasonOf = (fn) => reason(Promise.resolve().then(fn));

/** a blockstore in memory, as Helia's: `get` gives the bytes in chunks */
function memoryHelia(blocks = new Map()) {
	const gets = [];
	return {
		gets,
		blockstore: {
			put: async (cid, bytes) => void blocks.set(cid.toString(), bytes),
			async *get(cid, { signal } = {}) {
				gets.push(cid.toString());
				const bytes = blocks.get(cid.toString());
				if (!bytes) {
					// as bitswap: waits until the try is given up
					await new Promise((resolve, reject) =>
						signal?.addEventListener('abort', () => reject(signal.reason))
					);
				}
				yield bytes.subarray(0, 10);
				yield bytes.subarray(10);
			}
		}
	};
}

describe('the CID of a collection or a design', () => {
	it('is a CIDv1 with the json or raw codec and SHA-256', async () => {
		const digest = await sha256.digest(new TextEncoder().encode('{}'));
		expect(designCidOf(CID.createV1(json.code, digest).toString())?.code).toBe(json.code);
		expect(designCidOf(CID.createV1(raw.code, digest))?.code).toBe(raw.code);
		expect(designCidOf(CID.createV1(dagCbor.code, digest))).toBeUndefined();
		expect(designCidOf(CID.createV0(digest).toString())).toBeUndefined();
		expect(designCidOf('not a cid')).toBeUndefined();
		expect(designCidOf(undefined)).toBeUndefined();
	});

	it('is found in what one types or opens, never as a host to fetch from', async () => {
		const { cid } = await blockOf({ v: 1 });
		const text = cid.toString();
		expect(cidIn(` ${text} `)?.toString()).toBe(text);
		expect(cidIn(`https://app.example/#${COLLECTION_PLACE}?cid=${text}`)?.toString()).toBe(text);
		expect(cidIn(`ipfs://${text}`)?.toString()).toBe(text);
		expect(cidIn(`https://gateway.example/ipfs/${text}`)?.toString()).toBe(text);
		expect(cidIn('https://example.com/')).toBeUndefined();
		expect(cidIn(42)).toBeUndefined();
	});

	it('goes into a link of the app, in the fragment', async () => {
		const { cid } = await blockOf({ v: 1 });
		const link = collectionLink('https://app.example/', cid.toString());
		expect(link).toBe(`https://app.example/#${COLLECTION_PLACE}?cid=${cid}`);
		expect(collectionCidOf(`cid=${cid}`)).toBe(cid.toString());
		expect(collectionCidOf('cid=nonsense')).toBeUndefined();
		expect(collectionCidOf(undefined)).toBeUndefined();
	});
});

describe('a block of a collection', () => {
	it('is read when its bytes are those of its CID', async () => {
		const { cid, bytes } = await blockOf({ v: 1, kind: 'design' });
		expect(await readBlock(cid, bytes, 100)).toEqual({ v: 1, kind: 'design' });
	});

	it('is refused when its bytes are not, when it is too large, or no JSON', async () => {
		const { cid, bytes } = await blockOf({ v: 1, kind: 'design' });
		const changed = bytes.slice();
		changed[3] ^= 1;
		expect(await reason(readBlock(cid, changed, 100))).toBe('cid');
		expect(await reason(readBlock(cid, bytes, 5))).toBe('too-large');
		const text = new TextEncoder().encode('<svg/>');
		const notJson = CID.createV1(raw.code, await sha256.digest(text));
		expect(await reason(readBlock(notJson, text, 100))).toBe('not-json');
	});
});

describe('a design of a collection', () => {
	it('is shown with every SVG cleaned as an import is', () => {
		const design = collectionDesignOf(
			designFile({
				name: 'Red',
				description: 'A red card',
				variants: [svg('red', '<script>alert(1)</script><foreignObject/>')]
			})
		);
		expect(design.name).toBe('Red');
		expect(design.description).toBe('A red card');
		expect(design.variants[0]).not.toMatch(/script|foreignObject/);
		expect(design.variants[0]).toContain('dc-fn');
	});

	it('keeps a cover of as many formats and a melody that is one', () => {
		const design = collectionDesignOf(
			designFile({
				variants: [svg('red')],
				cover: [svg('blue')],
				melody: { bpm: 90, notes: 'C4:1 D4:1' }
			})
		);
		expect(design.cover).toHaveLength(1);
		expect(design.melody).toEqual({ v: 1, bpm: 90, notes: 'C4:1 D4:1', transpose: 0 });
		expect(() =>
			collectionDesignOf(designFile({ variants: [svg('red')], cover: [svg('blue'), svg('green')] }))
		).toThrow(CollectionError);
		expect(() =>
			collectionDesignOf(
				designFile({ variants: [svg('red')], melody: { bpm: 90, notes: 'alert(1)' } })
			)
		).toThrow('no melody');
	});

	it('is refused when it is too large, or no design', async () => {
		const large = svg('red', `<path d="${'M1 1 '.repeat(MAX_VARIANT_LENGTH / 4)}"/>`);
		expect(await reasonOf(() => collectionDesignOf(designFile({ variants: [large] })))).toBe(
			'too-large'
		);
		expect(
			await reasonOf(() => collectionDesignOf({ v: 1, kind: 'collection', designs: [] }))
		).toBe('not-a-design');
		expect(
			await reasonOf(() =>
				collectionDesignOf({ v: 1, kind: 'design', variants: ['<html><script>1</script></html>'] })
			)
		).toBe('not-a-design');
		expect(await reasonOf(() => collectionDesignOf({ v: 1, kind: 'design', variants: [] }))).toBe(
			'not-a-design'
		);
		expect(
			await reasonOf(() =>
				collectionDesignOf({ v: 1, kind: 'design', variants: [svg('a'), svg('b'), svg('c')] })
			)
		).toBe('not-a-design');
		expect(await reasonOf(() => collectionDesignOf('design'))).toBe('not-a-design');
	});

	it('cuts names and descriptions, and keeps nothing it does not know', () => {
		const design = collectionDesignOf({
			...designFile({ variants: [svg('red')] }),
			name: 'n'.repeat(500),
			description: 'd'.repeat(5000),
			script: 'alert(1)'
		});
		expect(design.name).toHaveLength(MAX_DESIGN_NAME);
		expect(design.description).toHaveLength(MAX_DESCRIPTION);
		expect(design).not.toHaveProperty('script');
	});

	it('is taken as a design of one’s own, without its cover and melody', () => {
		const design = collectionDesignOf(
			designFile({
				name: 'Red',
				variants: [svg('red')],
				cover: [svg('blue')],
				melody: { bpm: 90, notes: 'C4:1' }
			})
		);
		const template = templateOfDesign(design);
		expect(template).toEqual({ v: 1, variants: design.variants });
		// kept without what its maker wrote into its placeholders (card-template/neutral.js)
		const kept = { ...template, variants: template.variants.map(withoutValues) };
		expect(kept.variants.join()).not.toContain('Name');
		expect(designOf({ name: design.name, template })?.template).toEqual(kept);
		const card = { firstName: 'Bob', lastName: 'Smith', organization: 'Bob & Co' };
		const added = withDesignAsBusinessCard(card, { name: design.name, template });
		expect(businessCardsOf(added.card)[0].template).toEqual(kept);
	});
});

describe('a collection', () => {
	it('names its designs by CID, each once, at most MAX_COLLECTION_DESIGNS', async () => {
		const blocks = await Promise.all(
			Array.from({ length: MAX_COLLECTION_DESIGNS + 2 }, (_, i) =>
				blockOf(designFile({ name: `d${i}`, variants: [svg(`#${i}`)] }))
			)
		);
		const entries = blocks.map(({ cid }, i) => ({ cid: cid.toString(), name: `d${i}`, size: 100 }));
		const collection = collectionOf({
			v: 1,
			kind: 'collection',
			name: 'Mine',
			designs: [entries[0], entries[0], { cid: 'nonsense' }, 'x', ...entries.slice(1)]
		});
		expect(collection.designs).toHaveLength(MAX_COLLECTION_DESIGNS);
		expect(collection.designs[0]).toEqual({
			cid: entries[0].cid,
			name: 'd0',
			description: '',
			size: 100
		});
		expect(collection.designs[1].name).toBe('d1');
	});

	it('is refused when it is none', async () => {
		expect(await reasonOf(() => collectionOf({ v: 1, kind: 'design', variants: [] }))).toBe(
			'not-a-collection'
		);
		expect(await reasonOf(() => collectionOf({ v: 2, kind: 'collection', designs: [] }))).toBe(
			'not-a-collection'
		);
		expect(await reasonOf(() => collectionOf(null))).toBe('not-a-collection');
	});

	it('is made with its designs, each a block with its size', async () => {
		const made = await collectionBlocks({
			name: 'Mine',
			description: 'Two',
			designs: [
				{ name: 'Red', variants: [svg('red')] },
				{ name: 'Blue', variants: [svg('blue')] }
			]
		});
		const read = collectionOf(
			await readBlock(made.collection.cid, made.collection.bytes, 64 * 1024)
		);
		expect(read.name).toBe('Mine');
		expect(read.designs.map((it) => it.cid)).toEqual(made.designs.map((it) => it.cid.toString()));
		expect(read.designs.map((it) => it.size)).toEqual(
			made.designs.map((it) => it.bytes.byteLength)
		);
		expect(await reasonOf(() => collectionBlocks({ designs: [] }))).toBe('not-a-collection');
		expect(
			await reasonOf(() => collectionBlocks({ designs: [{ variants: ['<p>no svg</p>'] }] }))
		).toBe('not-a-design');
	});
});

describe('the Christmas collection', () => {
	it('is made from the designs built into the app, and still has its CID', async () => {
		const made = await christmasCollection();
		expect(made.collection.cid.toString()).toBe(CHRISTMAS_COLLECTION);
		const collection = collectionOf(
			await readBlock(made.collection.cid, made.collection.bytes, 64 * 1024)
		);
		expect(collection.name).toBe('Christmas');
		expect(collection.designs.map((it) => it.name)).toEqual([
			'Christmas pyramid',
			'Christmas nativity scene',
			'Christmas robin',
			'Christmas pipers',
			'Christmas santons',
			'Three Kings',
			'Koliada'
		]);
	});

	it('has every design with its cover and melody, each read as a design', async () => {
		const made = await christmasCollection();
		const ids = [
			'christmas-pyramid',
			'christmas-nativity',
			'christmas-robin',
			'christmas-pipers',
			'christmas-santons',
			'christmas-kings',
			'christmas-koliada'
		];
		for (const [i, block] of made.designs.entries()) {
			expect(block.bytes.byteLength).toBeLessThan(MAX_DESIGN_BYTES);
			const design = collectionDesignOf(await readBlock(block.cid, block.bytes, MAX_DESIGN_BYTES));
			expect(design.variants).toHaveLength(BUILTINS[ids[i]].length);
			expect(design.cover).toHaveLength(1);
			expect(design.melody.notes).toBe(EXTRAS[ids[i]].melody.notes);
		}
	});
});

describe('reading a collection through the blockstore', () => {
	it('shows a design the cleaner changes and refuses one too large and one that is no design', async () => {
		const helia = memoryHelia();
		const cleaned = await blockOf(
			designFile({ name: 'Cleaned', variants: [svg('red', '<script>alert(1)</script>')] })
		);
		const large = await blockOf(
			designFile({
				name: 'Large',
				variants: [svg('red', `<path d="${'M1 1 '.repeat(MAX_VARIANT_LENGTH / 4)}"/>`)]
			})
		);
		const none = await blockOf({ v: 1, kind: 'design', name: 'None', variants: ['<html/>'] });
		const sayLarge = await blockOf(designFile({ name: 'Said large', variants: [svg('blue')] }));
		const collection = await blockOf({
			v: 1,
			kind: 'collection',
			name: 'Test',
			designs: [
				{ cid: cleaned.cid.toString(), name: 'Cleaned' },
				{ cid: large.cid.toString(), name: 'Large' },
				{ cid: none.cid.toString(), name: 'None' },
				{ cid: sayLarge.cid.toString(), name: 'Said large', size: MAX_DESIGN_BYTES + 1 }
			]
		});
		await putBlocks(helia, [collection, cleaned, large, none, sayLarge]);
		const updates = [];
		await readCollection(helia, collection.cid.toString(), (state) => updates.push(state));
		const last = updates.at(-1);
		expect(last.looking).toBe(false);
		expect(last.collection.name).toBe('Test');
		expect(Object.keys(last.designs)).toEqual([cleaned.cid.toString()]);
		expect(last.designs[cleaned.cid.toString()].variants[0]).not.toContain('script');
		expect(last.refused).toEqual({
			[large.cid.toString()]: 'too-large',
			[none.cid.toString()]: 'not-a-design',
			[sayLarge.cid.toString()]: 'too-large'
		});
		// a design said to be too large is not even asked for
		expect(helia.gets).not.toContain(sayLarge.cid.toString());
	});

	it('says when the collection is not found, or is none', async () => {
		const helia = memoryHelia();
		const missing = await blockOf({ v: 1, kind: 'collection', designs: [] });
		const updates = [];
		await readCollection(helia, missing.cid, (state) => updates.push(state), {
			tries: 2,
			tryMs: 10
		});
		expect(updates.at(-1)).toMatchObject({ problem: 'not-found', looking: false });
		expect(helia.gets.filter((it) => it === missing.cid.toString())).toHaveLength(2);
		const design = await blockOf(designFile({ variants: [svg('red')] }));
		await putBlocks(helia, [design]);
		await readCollection(helia, design.cid, (state) => updates.push(state));
		expect(updates.at(-1)).toMatchObject({ problem: 'not-a-collection', looking: false });
		await readCollection(helia, 'nonsense', (state) => updates.push(state));
		expect(updates.at(-1)).toMatchObject({ problem: 'cid' });
	});

	it('asks again for a block that did not come in time, a new want each try', async () => {
		const blocks = new Map();
		const helia = memoryHelia(blocks);
		const late = await blockOf(designFile({ variants: [svg('red')] }));
		setTimeout(() => blocks.set(late.cid.toString(), late.bytes), 25);
		const bytes = await fetchBlock(helia, late.cid, { tries: 10, tryMs: 10 });
		expect(bytes).toEqual(late.bytes);
		expect(helia.gets.length).toBeGreaterThan(1);
	});
});
