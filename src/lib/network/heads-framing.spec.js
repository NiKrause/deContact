import { describe, expect, it } from 'vitest';
import * as dagCbor from '@ipld/dag-cbor';
import { CID } from 'multiformats/cid';
import { Uint8ArrayList } from 'uint8arraylist';
import { Entry, Identities, KeyStore, MemoryStorage } from '@orbitdb/core';
import Sync from '@orbitdb/core/src/sync.js';
import cborItemLength, { CborItemSplitter } from '@orbitdb/core/src/utils/cbor-item-length.js';

// OrbitDB's head exchange sends heads one after another with nothing between them, and a
// libp2p stream hands its reader whatever it has buffered: several heads in one chunk, or a
// large head in several (orbitdb/orbitdb#1261). deContact's patch of @orbitdb/core splits
// what it reads where each CBOR item ends (patches/@orbitdb__core@4.0.4.patch). Both files
// under test here are the patched package's: this spec fails when the patch is lost.
// Made-up books and people; the entries are OrbitDB's own.

const BOOK = '/orbitdb/zdpuAwolkenfabrikExampleBookAaaaaaaaaaaaaaaaaaaaaaa';
const MAX = 4 * 1024 * 1024;
const list = (...parts) => new Uint8ArrayList(...parts.map((part) => Uint8Array.from(part)));
const cid = CID.parse('zdpuAsxVFKAoY6z8LnLsUtTKkGB4deEcXmhyAEbwkefaLsXR6');

/** values of every shape an entry is made of, the last one an entry's own */
const values = [
	0,
	23,
	24,
	255,
	65536,
	Number.MAX_SAFE_INTEGER,
	-1,
	-1000,
	1.5,
	true,
	false,
	null,
	'',
	'a text',
	'x'.repeat(300 * 1024),
	new Uint8Array(0),
	new Uint8Array(70000),
	[],
	[1, [2, [3, []]]],
	{},
	{ a: 1, b: { c: [cid, cid], d: 'e' } },
	{
		id: 'log',
		payload: { op: 'PUT', key: null, value: 'from A' },
		next: [cid],
		refs: [cid, cid, cid],
		clock: { id: 'abc', time: 3 },
		v: 2,
		key: 'key',
		identity: 'identity',
		sig: 'sig'
	}
];

describe('where the first CBOR item in a list of bytes ends', () => {
	it('is the length of a whole item', () => {
		for (const value of values) {
			const bytes = dagCbor.encode(value);
			expect(cborItemLength(new Uint8ArrayList(bytes), MAX)).toBe(bytes.byteLength);
		}
	});

	it('is not known while any part of the item is missing', () => {
		for (const value of values) {
			const bytes = dagCbor.encode(value);
			const step = Math.max(1, Math.floor(bytes.byteLength / 50));
			for (let length = 0; length < bytes.byteLength; length += step) {
				expect(cborItemLength(new Uint8ArrayList(bytes.subarray(0, length)), MAX)).toBeUndefined();
			}
			expect(cborItemLength(new Uint8ArrayList(bytes.subarray(0, bytes.byteLength - 1)), MAX)).toBeUndefined();
		}
	});

	it('is the length of the first of several items, also spread over many buffers', () => {
		const first = dagCbor.encode(values.at(-1));
		const second = dagCbor.encode({ a: 1 });
		expect(cborItemLength(new Uint8ArrayList(first, second, first), MAX)).toBe(first.byteLength);
		const pieces = new Uint8ArrayList();
		for (let i = 0; i < first.byteLength; i += 7) pieces.append(first.subarray(i, i + 7));
		expect(cborItemLength(pieces, MAX)).toBe(first.byteLength);
	});

	it('reads arguments of 1, 2, 4 and 8 bytes', () => {
		expect(cborItemLength(list([0x18, 0xff]), MAX)).toBe(2);
		expect(cborItemLength(list([0x19, 0xff, 0xff]), MAX)).toBe(3);
		expect(cborItemLength(list([0x1a, 0xff, 0xff, 0xff, 0xff]), MAX)).toBe(5);
		expect(cborItemLength(list([0x1b, 0, 0, 0, 0, 0, 0, 0, 1]), MAX)).toBe(9);
		expect(cborItemLength(list([0xf9, 0x3c, 0x00]), MAX)).toBe(3);
		expect(cborItemLength(list([0xfb, 0x3f, 0xf8, 0, 0, 0, 0, 0, 0]), MAX)).toBe(9);
	});

	it('refuses an item of indefinite length, and a reserved value', () => {
		expect(() => cborItemLength(list([0x9f, 0x01, 0xff]), MAX)).toThrow(/indefinite/);
		expect(() => cborItemLength(list([0x5f, 0x41, 0x00, 0xff]), MAX)).toThrow(/indefinite/);
		expect(() => cborItemLength(list([0x82, 0x01, 0xbf]), MAX)).toThrow(/indefinite/);
		expect(() => cborItemLength(list([0x1c]), MAX)).toThrow(/reserved/);
	});

	it('refuses an item longer than the limit as soon as its header says so', () => {
		// a byte string of 1 MiB, of which only the header has arrived
		expect(() => cborItemLength(list([0x5a, 0x00, 0x10, 0x00, 0x00]), 1024)).toThrow(/longer than 1024 bytes/);
		// a map that announces more pairs than the limit can hold
		expect(() => cborItemLength(list([0xbb, 0, 0, 0, 1, 0, 0, 0, 0]), 1024)).toThrow(/longer than 1024 bytes/);
		const bytes = dagCbor.encode('x'.repeat(1000));
		expect(cborItemLength(new Uint8ArrayList(bytes), bytes.byteLength)).toBe(bytes.byteLength);
		expect(() => cborItemLength(new Uint8ArrayList(bytes), bytes.byteLength - 1)).toThrow(/longer than/);
	});
});

describe('splitting bytes that arrive in chunks into CBOR items', () => {
	const items = values.map((value) => dagCbor.encode(value));
	const all = new Uint8ArrayList(...items).subarray();

	it('hands out every item whole and in order, however the bytes are cut', () => {
		for (const size of [1, 7, 1000, 65536, all.byteLength]) {
			const splitter = CborItemSplitter(MAX);
			const out = [];
			for (let i = 0; i < all.byteLength; i += size) out.push(...splitter.push(all.subarray(i, i + size)));
			expect(out).toEqual(items);
			expect(splitter.pending()).toBe(0);
		}
	});

	it('keeps what is left of an item that has not ended', () => {
		const splitter = CborItemSplitter(MAX);
		expect(splitter.push(all.subarray(0, all.byteLength - 1))).toEqual(items.slice(0, -1));
		expect(splitter.pending()).toBe(items.at(-1).byteLength - 1);
	});

	it('reads each byte once: a head of 4 MiB with millions of parts, in chunks of 1 KiB, takes well under a second', () => {
		// an array of 4 Mi minus 5 zeros: the most parts a head of 4 MiB can hold. Read again
		// from its start for every chunk, as before, it took minutes of the event loop.
		const count = MAX - 5;
		const head = new Uint8Array(MAX);
		head.set([0x9a, (count >>> 24) & 255, (count >>> 16) & 255, (count >>> 8) & 255, count & 255]);
		const splitter = CborItemSplitter(MAX);
		const started = performance.now();
		const out = [];
		for (let i = 0; i < head.byteLength; i += 1024) out.push(...splitter.push(head.subarray(i, i + 1024)));
		expect(performance.now() - started).toBeLessThan(1000);
		expect(out).toHaveLength(1);
		expect(out[0].byteLength).toBe(MAX);
	});

	it('takes thousands of heads from one chunk without copying the rest for each', () => {
		const head = dagCbor.encode({ text: 'y'.repeat(50) });
		const many = new Uint8Array(head.byteLength * 20000);
		for (let i = 0; i < 20000; i++) many.set(head, i * head.byteLength);
		const started = performance.now();
		expect(CborItemSplitter(MAX).push(many)).toHaveLength(20000);
		expect(performance.now() - started).toBeLessThan(1000);
	});
});

/** `count` entries of one book, as a log stores them: with hash and bytes; `size`: bytes of text in each */
async function entries(count, size = 0) {
	const keystore = await KeyStore({ storage: await MemoryStorage() });
	const identities = await Identities({ keystore, storage: await MemoryStorage() });
	const identity = await identities.createIdentity({ id: 'example' });
	const made = [];
	for (let i = 0; i < count; i++) {
		made.push(await Entry.encode(await Entry.create(identity, BOOK, { op: 'PUT', key: `card-${i}`, value: { i, text: 'x'.repeat(size) } })));
	}
	return made;
}

/**
 * OrbitDB's Sync for a book with no heads of its own, on a node that is not there: the
 * handler it registers for the head exchange is called with a stream that yields `chunks`,
 * as a peer's dial would.
 *
 * @param {Uint8Array[]} chunks what the stream hands its reader, piece by piece
 * @returns {Promise<{ synced: string[], errors: string[] }>} the hashes handed to onSynced, and what Sync reported
 */
async function received(chunks) {
	let handler;
	const nothing = () => {};
	const pubsub = {
		addEventListener: nothing,
		removeEventListener: nothing,
		subscribe: async () => {},
		unsubscribe: async () => {},
		getSubscribers: () => [],
		publish: async () => {}
	};
	const libp2p = {
		// @orbitdb/core 4.0.4 starts Sync only on a running libp2p.
		status: 'started',
		services: { pubsub },
		handle: async (protocol, registered) => (handler = registered),
		unhandle: async () => {},
		addEventListener: nothing,
		removeEventListener: nothing,
		dialProtocol: async () => {
			throw new Error('nobody to dial');
		}
	};
	const log = { id: BOOK, heads: async () => [], has: async () => false, storage: { get: async () => undefined }, encryption: {} };
	const synced = [];
	const errors = [];
	const sync = await Sync({ ipfs: { libp2p }, log, onSynced: async (entry) => synced.push(entry.hash) });
	sync.events.on('error', (error) => errors.push(error.message));
	const stream = {
		send: nothing,
		close: async () => {},
		async *[Symbol.asyncIterator]() {
			yield* chunks;
		}
	};
	await handler(stream, { remotePeer: { toString: () => 'peer-a' } });
	await sync.stop();
	return { synced, errors };
}

const joined = (...parts) => new Uint8ArrayList(...parts).subarray();

describe("OrbitDB's head exchange, as deContact patches it", () => {
	it('takes one head from one chunk, as before', async () => {
		const [head] = await entries(1);
		expect(await received([head.bytes])).toEqual({ synced: [head.hash], errors: [] });
	});

	it('takes every head of a chunk that holds several: a book two people wrote into before they heard of each other', async () => {
		const heads = await entries(4);
		// unpatched: "CBOR decode error: too many terminals, data makes no sense", and none is taken
		expect(await received([joined(...heads.map((head) => head.bytes))])).toEqual({ synced: heads.map((head) => head.hash), errors: [] });
	});

	it('takes a head that arrives in several chunks: a card with a photo', async () => {
		const [large] = await entries(1, 300 * 1024);
		const chunks = [];
		for (let at = 0; at < large.bytes.byteLength; at += 64 * 1024) chunks.push(large.bytes.subarray(at, at + 64 * 1024));
		expect(chunks.length).toBeGreaterThan(4);
		// unpatched: "CBOR decode error: not enough data for type" for each chunk
		expect(await received(chunks)).toEqual({ synced: [large.hash], errors: [] });
	});

	it('takes heads however the chunks cut them: the end of one and the start of the next in one chunk', async () => {
		const heads = await entries(3);
		const all = joined(...heads.map((head) => head.bytes));
		const first = heads[0].bytes.byteLength;
		const chunks = [all.subarray(0, first - 5), all.subarray(first - 5, first + 9), all.subarray(first + 9)];
		expect(await received(chunks)).toEqual({ synced: heads.map((head) => head.hash), errors: [] });
	});

	it('reports a stream that ends in the middle of a head, and keeps what came whole before it', async () => {
		const [whole, cut] = await entries(2);
		const result = await received([whole.bytes, cut.bytes.subarray(0, cut.bytes.byteLength - 1)]);
		expect(result.synced).toEqual([whole.hash]);
		expect(result.errors).toEqual([`Heads exchange ended in the middle of a head (${cut.bytes.byteLength - 1} bytes left)`]);
	});
});
