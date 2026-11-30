import { describe, expect, it } from 'vitest';
import { Entry, Identities, KeyStore, MemoryStorage } from '@orbitdb/core';
import { catchUp, entryHash, headsOf, headsProtocol, holdsAll, relayHolding } from './relay-heads.js';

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
				yield { subarray: () => theirs.bytes };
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

	it('without a relay that answers, nothing is joined', async () => {
		const db = copy([], []);
		const none = { getConnections: () => [{ remotePeer: peer('browser-c') }] };
		expect(await catchUp(db, { libp2p: none, relays, exchange: async () => [] })).toBeUndefined();
		expect(db.joined).toEqual([]);
	});
});
