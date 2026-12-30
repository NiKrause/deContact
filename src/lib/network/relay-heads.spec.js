import { describe, expect, it } from 'vitest';
import { Entry, Identities, KeyStore, MemoryStorage } from '@orbitdb/core';
import { CID } from 'multiformats/cid';
import { base58btc } from 'multiformats/bases/base58';
import { Uint8ArrayList } from 'uint8arraylist';
import { catchUp, entryHash, exchangeHeads, fetchHistory, headsOf, headsProtocol, holdsAll, leaveWith, relayHolding } from './relay-heads.js';

// What a relay holds of a book, through OrbitDB's head exchange. Made-up books, relays and
// peers; the entries are OrbitDB's own.

const BOOK = '/orbitdb/zdpuAwolkenfabrikExampleBookAaaaaaaaaaaaaaaaaaaaaaa';
const MANIFEST = BOOK.split('/').pop();

async function entries(count) {
	const keystore = await KeyStore({ storage: await MemoryStorage() });
	const identities = await Identities({ keystore, storage: await MemoryStorage() });
	const identity = await identities.createIdentity({ id: 'example' });
	const made = [];
	for (let i = 0; i < count; i++) {
		// as the log stores it: with its hash and bytes (oplog/log.js append)
		made.push(await Entry.encode(await Entry.create(identity, BOOK, { op: 'PUT', key: `card-${i}`, value: { i } })));
	}
	return made;
}

const peer = (id) => ({ toString: () => id });

describe('the hash of a head', () => {
	it("is the one OrbitDB gives the entry, so a relay's heads compare with ours", async () => {
		for (const entry of await entries(2)) expect(await entryHash(entry.bytes)).toBe(entry.hash);
	});

	it("names the book in OrbitDB's head exchange", () => {
		expect(headsProtocol(BOOK)).toBe(`/orbitdb/heads/orbitdb/${MANIFEST}`);
	});
});

describe('headsOf', () => {
	it("sends our heads, then reads the peer's", async () => {
		const [ours, theirs] = await entries(2);
		const sent = [];
		let closed = false;
		const stream = {
			send: (bytes) => sent.push(bytes),
			close: async () => (closed = true),
			async *[Symbol.asyncIterator]() {
				yield theirs.bytes;
			}
		};
		const dialled = [];
		const libp2p = { dialProtocol: async (to, protocol) => (dialled.push([String(to), protocol]), stream) };
		expect(await headsOf(libp2p, peer('relay-a'), BOOK, [ours.bytes])).toEqual([theirs.hash]);
		expect(dialled).toEqual([['relay-a', headsProtocol(BOOK)]]);
		expect(sent).toEqual([ours.bytes]);
		expect(closed).toBe(true);
	});
});

describe('exchangeHeads', () => {
	// The exchange puts nothing between two heads, and a stream hands its reader whatever it
	// has buffered (orbitdb/orbitdb#1261): what is read is split where each head ends.
	/** a relay whose stream yields `chunks` */
	const relayThatSends = (chunks) => ({
		dialProtocol: async () => ({
			send: () => {},
			close: async () => {},
			async *[Symbol.asyncIterator]() {
				yield* chunks;
			}
		})
	});
	const joined = (...parts) => new Uint8ArrayList(...parts).subarray();
	const hashes = (heads) => Promise.all(heads.map((bytes) => entryHash(bytes)));

	it('reads every head of a chunk that holds several: a book with more than one head', async () => {
		const theirs = await entries(3);
		const heads = await exchangeHeads(relayThatSends([joined(...theirs.map((entry) => entry.bytes))]), peer('relay-a'), BOOK, []);
		// one piece of bytes per head, each OrbitDB's own entry again
		expect(await hashes(heads)).toEqual(theirs.map((entry) => entry.hash));
	});

	it('reads a head that comes in several chunks, and heads cut anywhere', async () => {
		const theirs = await entries(2);
		const all = joined(...theirs.map((entry) => entry.bytes));
		const chunks = [];
		for (let at = 0; at < all.byteLength; at += 50) chunks.push(all.subarray(at, at + 50));
		expect(chunks.length).toBeGreaterThan(4);
		expect(await hashes(await exchangeHeads(relayThatSends(chunks), peer('relay-a'), BOOK, []))).toEqual(theirs.map((entry) => entry.hash));
		// a chunk as libp2p may hand it over: a list of buffers
		const asList = [new Uint8ArrayList(all.subarray(0, 70), all.subarray(70))];
		expect(await hashes(await exchangeHeads(relayThatSends(asList), peer('relay-a'), BOOK, []))).toEqual(theirs.map((entry) => entry.hash));
	});

	it('fails when the stream ends in the middle of a head: nothing half is taken for a head', async () => {
		const [whole, cut] = await entries(2);
		const chunks = [whole.bytes, cut.bytes.subarray(0, cut.bytes.byteLength - 1)];
		await expect(exchangeHeads(relayThatSends(chunks), peer('relay-a'), BOOK, [])).rejects.toThrow('ended in the middle of a head');
	});
});

describe('relayHolding', () => {
	/** a book whose heads are `heads`, as OrbitDB's log gives them */
	const book = (heads) => ({
		address: BOOK,
		log: { heads: async () => heads, storage: { get: async (hash) => heads.find((head) => head.hash === hash)?.bytes } }
	});
	const libp2p = { getConnections: () => [{ remotePeer: peer('relay-a') }, { remotePeer: peer('browser-b') }, { remotePeer: peer('relay-a') }] };
	const relays = async () => new Set(['relay-a']);

	it('asks the relays we are connected to, again while one still fetches our heads', async () => {
		const [ours] = await entries(1);
		const asked = [];
		const answers = [[], [ours.hash]];
		const exchange = async (_, to, address, bytes) => {
			asked.push([String(to), address, bytes]);
			return answers.shift();
		};
		const slept = [];
		const relay = await relayHolding(book([ours]), { libp2p, relays, exchange, every: 5, sleep: async (ms) => slept.push(ms) });
		expect(relay).toBe('relay-a');
		// a browser is not asked, and a relay with two connections once each time
		expect(asked).toEqual([
			['relay-a', BOOK, [ours.bytes]],
			['relay-a', BOOK, [ours.bytes]]
		]);
		expect(slept).toEqual([5]);
	});

	it('a relay with newer heads than ours holds ours only once we have them: until then, nothing', async () => {
		const [ours, newer] = await entries(2);
		const exchange = async () => {
			throw Object.assign(new Error('protocol selection failed'), { name: 'UnsupportedProtocolError' });
		};
		expect(await relayHolding(book([ours]), { libp2p, relays, exchange, tries: 2, sleep: async () => {} })).toBeUndefined();
		expect(await relayHolding(book([ours]), { libp2p, relays, exchange: async () => [newer.hash], tries: 2, sleep: async () => {} })).toBeUndefined();
	});

	it('without a relay, nothing holds it', async () => {
		const [ours] = await entries(1);
		const none = { getConnections: () => [{ remotePeer: peer('browser-b') }] };
		expect(await relayHolding(book([ours]), { libp2p: none, relays, exchange: async () => [ours.hash], tries: 1 })).toBeUndefined();
	});
});

describe('leaveWith', () => {
	const book = (address, heads) => ({
		address,
		log: { heads: async () => heads, storage: { get: async (hash) => heads.find((head) => head.hash === hash)?.bytes } }
	});
	const libp2p = { getConnections: () => [{ remotePeer: peer('relay-a') }, { remotePeer: peer('relay-b') }] };
	const relay = 'relay-a';

	it('waits until the relay we leave holds what we wrote last, in each of the books', async () => {
		const [ours, theirs] = await entries(2);
		const asked = [];
		// the second book is not there yet when the relay is asked first
		const exchange = async (_, to, address) => {
			asked.push(`${to} ${address}`);
			if (address === 'ours') return [ours.hash];
			return asked.filter((one) => one.endsWith('theirs')).length > 1 ? [theirs.hash] : [];
		};
		expect(await leaveWith([book('ours', [ours]), book('theirs', [theirs])], { libp2p, relay, exchange, every: 1 })).toBe(true);
		expect(asked).toEqual(['relay-a ours', 'relay-a theirs', 'relay-a theirs']);
	});

	it('asks for all books, also when the relay does not keep the first ones', async () => {
		const [entry] = await entries(1);
		const books = Array.from({ length: 20 }, (_, i) => book(`book-${i}`, [entry]));
		const held = [];
		const exchange = async (_, to, address) => {
			if (address === 'book-0') throw new Error('protocol selection failed');
			held.push(address);
			return [entry.hash];
		};
		expect(await leaveWith(books, { libp2p, relay, exchange, tries: 2, every: 1 })).toBe(false);
		expect(held).toHaveLength(19);
	});

	it('does not wait for a relay that no longer answers, nor for one that is gone', async () => {
		const [entry] = await entries(1);
		const silent = () => new Promise(() => {});
		expect(await leaveWith([book('ours', [entry])], { libp2p, relay, exchange: silent, within: 20 })).toBe(false);
		let asked = 0;
		const exchange = async () => (asked++, []);
		expect(await leaveWith([book('ours', [entry])], { libp2p, relay: 'relay-c', exchange })).toBe(false);
		expect(asked).toBe(0);
	});
});

describe('holdsAll', () => {
	it('every one of ours among theirs', () => {
		expect(holdsAll(['a', 'b'], ['b'])).toBe(true);
		expect(holdsAll(['a'], ['a', 'b'])).toBe(false);
		expect(holdsAll([], [])).toBe(true);
	});
});

describe('catchUp', () => {
	const relays = async () => new Set(['relay-a', 'relay-b']);
	const libp2p = { getConnections: () => [{ remotePeer: peer('browser-c') }, { remotePeer: peer('relay-a') }, { remotePeer: peer('relay-b') }] };

	/** our copy: `held` entries, `heads` the ones the log names as heads */
	function copy(held, heads) {
		const joined = [];
		return {
			joined,
			address: BOOK,
			log: {
				heads: async () => heads,
				storage: { get: async (hash) => held.find((entry) => entry.hash === hash)?.bytes },
				has: async (hash) => held.some((entry) => entry.hash === hash) || joined.includes(hash),
				joinEntry: async (entry) => joined.push(entry.hash)
			}
		};
	}

	it("joins the relay's heads our copy lacks, with ours sent, and the first relay that answers counts", async () => {
		const [ours, newer, known] = await entries(3);
		const db = copy([ours, known], [ours]);
		const asked = [];
		const exchange = async (_, to, address, bytes) => {
			asked.push([String(to), address, bytes]);
			if (String(to) === 'relay-a') throw Object.assign(new Error('protocol selection failed'), { name: 'UnsupportedProtocolError' });
			return [newer.bytes, known.bytes];
		};
		expect(await catchUp(db, { libp2p, relays, exchange })).toBe('relay-b');
		expect(asked).toEqual([
			['relay-a', BOOK, [ours.bytes]],
			['relay-b', BOOK, [ours.bytes]]
		]);
		// what the copy has already is not joined again
		expect(db.joined).toEqual([newer.hash]);
	});

	it('a copy opened anew, with nothing: it takes all of the relay\'s heads', async () => {
		const [a, b] = await entries(2);
		const db = copy([], []);
		expect(await catchUp(db, { libp2p, relays, exchange: async () => [a.bytes, b.bytes] })).toBe('relay-a');
		expect(db.joined).toEqual([a.hash, b.hash]);
	});

	it("fetches the history of the relay's heads before OrbitDB joins them", async () => {
		const [a] = await entries(1);
		const db = copy([], []);
		const steps = [];
		db.log.joinEntry = async (entry) => steps.push(`join ${entry.hash}`);
		const helia = { name: 'helia' };
		const fetch = async (node, heads) => steps.push(`fetch ${node.name} ${heads.length}`);
		expect(await catchUp(db, { libp2p, helia, relays, exchange: async () => [a.bytes], fetch })).toBe('relay-a');
		expect(steps).toEqual(['fetch helia 1', `join ${a.hash}`]);
	});

	it('without a relay that answers, nothing is joined', async () => {
		const db = copy([], []);
		const none = { getConnections: () => [{ remotePeer: peer('browser-c') }] };
		expect(await catchUp(db, { libp2p: none, relays, exchange: async () => [] })).toBeUndefined();
		expect(db.joined).toEqual([]);
	});
});

describe('fetchHistory', () => {
	/** three entries in a row: the third names the second, and the first further back */
	async function chain() {
		const keystore = await KeyStore({ storage: await MemoryStorage() });
		const identities = await Identities({ keystore, storage: await MemoryStorage() });
		const identity = await identities.createIdentity({ id: 'example' });
		const make = async (key, next = [], refs = []) => Entry.encode(await Entry.create(identity, BOOK, { op: 'PUT', key, value: {} }, null, null, next, refs));
		const first = await make('card-1');
		const second = await make('card-2', [first.hash]);
		const third = await make('card-3', [second.hash], [first.hash]);
		return [first, second, third];
	}

	/**
	 * A blockstore as Helia's: `held` is here; the others come from the network as `answers`
	 * says for each try of a hash: bytes, or 'never', which waits until the try is given up.
	 */
	function node(held, answers = {}) {
		const here = new Map(held.map((entry) => [entry.hash, entry.bytes]));
		const wants = [];
		return {
			wants,
			here,
			blockstore: {
				has: async (cid) => here.has(cid.toString(base58btc)),
				async *get(cid, { signal }) {
					const hash = cid.toString(base58btc);
					if (here.has(hash)) return yield here.get(hash);
					wants.push(hash);
					const answer = (answers[hash] ?? []).shift() ?? 'never';
					if (answer === 'never') {
						await new Promise((_, reject) => signal.addEventListener('abort', () => reject(signal.reason), { once: true }));
					}
					here.set(hash, answer);
					yield answer;
				}
			}
		};
	}

	it('fetches what the heads lead to; a block that does not come is wanted anew, and comes', async () => {
		const [first, second, third] = await chain();
		// the peer does not answer the first want of the second entry: it sent that block before
		const helia = node([], { [second.hash]: ['never', second.bytes], [first.hash]: [first.bytes] });
		expect(await fetchHistory(helia, [third.bytes], { tries: 3, tryMs: 20 })).toEqual({ fetched: 2, missing: [] });
		// each entry once, however many name it, and the one that did not come twice
		expect(helia.wants.sort()).toEqual([first.hash, second.hash, second.hash].sort());
		expect([...helia.here.keys()].sort()).toEqual([first.hash, second.hash].sort());
		expect(() => CID.parse(first.hash, base58btc)).not.toThrow();
	});

	it('what is here is read here, and nothing is wanted', async () => {
		const [first, second, third] = await chain();
		const helia = node([first, second]);
		expect(await fetchHistory(helia, [third.bytes], { tries: 2, tryMs: 20 })).toEqual({ fetched: 0, missing: [] });
		expect(helia.wants).toEqual([]);
	});

	it('a block no try brings is left, and named', async () => {
		const [first, second, third] = await chain();
		const helia = node([]);
		const result = await fetchHistory(helia, [third.bytes], { tries: 2, tryMs: 10 });
		expect(result.fetched).toBe(0);
		// the third names both: neither comes
		expect(result.missing.sort()).toEqual([first.hash, second.hash].sort());
	});

	it('heads without a history: nothing to fetch', async () => {
		const [first] = await chain();
		expect(await fetchHistory(node([]), [first.bytes])).toEqual({ fetched: 0, missing: [] });
	});
});
