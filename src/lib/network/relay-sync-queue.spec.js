import * as dagCbor from '@ipld/dag-cbor';
import { base58btc } from 'multiformats/bases/base58';
import * as Block from 'multiformats/block';
import { sha256 } from 'multiformats/hashes/sha2';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DatabaseService } from '../../../node_modules/orbitdb-relay/dist/services/database.js';
import { setupOrbitdbReplicationHandlers } from '../../../node_modules/orbitdb-relay/dist/services/orbitdb-replication-service.js';

// A relay syncs the databases it hears of two at a time. One whose announcer went away
// before the relay had it cannot be fetched from anybody, and OrbitDB asks for its manifest
// or its access rules for 30 s all the same: a few people who only looked in kept everybody
// else's address book waiting.
// deContact's patch of orbitdb-relay skips such a database when its turn comes, ends a sync
// whose announcer leaves meanwhile, and fetches the access rules of an address book together
// with its manifest, ahead of the queue (patches/orbitdb-relay@0.12.3.patch). The files under
// test are the patched package's: this spec fails when the patch is lost. Made-up databases
// and peers.

const book = (name) => `/orbitdb/zdpuAwolkenfabrikExample${name}`;
const GONE = ['One', 'Two', 'Three', 'Four'].map((name) => book(`Gone${name}`));
const NEW = book('NewBook');

describe("the relay's queue of databases to sync", () => {
	let handlers;
	afterEach(async () => {
		vi.useRealTimers();
		await handlers?.cleanup?.();
	});

	/**
	 * a relay whose peers the test names, and the databases of which it has the manifest
	 * (`manifests`) or a copy (`copies`); a sync takes `syncMs`
	 */
	function relayWith({ manifests = [], copies = [], syncMs = (topic) => (topic === NEW ? 10 : 35_000) } = {}) {
		/** @type {Map<string, Set<string>>} */
		const subscribers = new Map();
		const pubsub = Object.assign(new EventTarget(), {
			subscribe: () => {},
			getTopics: () => [],
			getPeers: () => [],
			getSubscribers: (topic) => [...(subscribers.get(topic) ?? [])]
		});
		const synced = [];
		const databases = {
			pinnedOpenDatabases: new Map(),
			isHeldOpen: () => false,
			holdsOnDisk: async (topic) => manifests.includes(topic) || copies.includes(topic),
			hasCopy: (topic) => copies.includes(topic),
			getCachedDbName: () => undefined,
			rememberDatabasePeer: () => {},
			prefetchManifestForLogging: async () => {},
			fetchManifestChain: async () => ({ held: false, blocks: [] }),
			syncAllOrbitDBRecords: async (topic) => {
				await new Promise((resolve) => setTimeout(resolve, syncMs(topic)));
				synced.push(topic);
			}
		};
		handlers = setupOrbitdbReplicationHandlers({ services: { pubsub }, peerId: { toString: () => 'relay' } }, databases);
		return {
			synced,
			subscribe(peer, topic) {
				subscribers.set(topic, new Set([...(subscribers.get(topic) ?? []), peer]));
				pubsub.dispatchEvent(new CustomEvent('subscription-change', { detail: { peerId: { toString: () => peer }, subscriptions: [{ topic, subscribe: true }] } }));
			},
			leaves(peer) {
				for (const peers of subscribers.values()) peers.delete(peer);
			}
		};
	}

	it('a new book does not wait for the databases of somebody who left', async () => {
		vi.useFakeTimers();
		const relay = relayWith();
		// two of them take the places at once, the others wait behind them
		for (const topic of GONE) relay.subscribe('visitor', topic);
		await vi.advanceTimersByTimeAsync(500);
		relay.leaves('visitor');
		relay.subscribe('alice', NEW);
		await vi.advanceTimersByTimeAsync(2000);
		expect(relay.synced).toEqual([NEW]);
		expect(handlers.getQueueStats()).toMatchObject({ waiting: 0, active: 0, cooldownTopics: 0 });
	});

	it('the database of somebody who stays is given its time', async () => {
		vi.useFakeTimers();
		const relay = relayWith();
		relay.subscribe('visitor', GONE[0]);
		await vi.advanceTimersByTimeAsync(34_000);
		expect(handlers.getQueueStats()).toMatchObject({ active: 1 });
		await vi.advanceTimersByTimeAsync(2000);
		expect(relay.synced).toEqual([GONE[0]]);
	});

	it('a database that is announced again after it was skipped is synced at once', async () => {
		vi.useFakeTimers();
		const relay = relayWith({ syncMs: (topic) => (topic === GONE[2] ? 10 : 35_000) });
		for (const topic of GONE) relay.subscribe('visitor', topic);
		await vi.advanceTimersByTimeAsync(500);
		relay.leaves('visitor');
		await vi.advanceTimersByTimeAsync(2000);
		expect(relay.synced).toEqual([]);
		relay.subscribe('visitor', GONE[2]);
		await vi.advanceTimersByTimeAsync(100);
		expect(relay.synced).toEqual([GONE[2]]);
	});

	// The manifest is there within a moment of the announcement, ahead of the queue; that alone
	// does not open an address book
	it('a new book does not wait for books of which the relay has the manifest alone', async () => {
		vi.useFakeTimers();
		const relay = relayWith({ manifests: GONE });
		for (const topic of GONE) relay.subscribe('visitor', topic);
		await vi.advanceTimersByTimeAsync(500);
		relay.leaves('visitor');
		relay.subscribe('alice', NEW);
		await vi.advanceTimersByTimeAsync(2000);
		expect(relay.synced).toEqual([NEW]);
		expect(handlers.getQueueStats()).toMatchObject({ waiting: 0, active: 0, cooldownTopics: 0 });
	});

	// each visitor stays 10 s, long enough for the relay to take their book when their turn is near
	it('visitors who come and go one after another each have their book taken', async () => {
		vi.useFakeTimers();
		const books = Array.from({ length: 30 }, (_, index) => book(`Visitor${index}`));
		const opened = [];
		const present = new Set();
		const relay = relayWith({
			manifests: [...GONE, ...books],
			// whoever is there gives the relay all it needs; OrbitDB asks 30 s for what nobody has
			syncMs: (topic) => {
				if (!present.has(topic)) return 30_000;
				opened.push(topic);
				return 1000;
			}
		});
		// two who are gone before the relay could ask them for more than the manifest
		for (const topic of GONE.slice(0, 2)) relay.subscribe('hasty', topic);
		await vi.advanceTimersByTimeAsync(50);
		relay.leaves('hasty');
		for (const [index, topic] of books.entries()) {
			present.add(topic);
			relay.subscribe(`visitor ${index}`, topic);
			setTimeout(() => {
				present.delete(topic);
				relay.leaves(`visitor ${index}`);
			}, 10_000);
			await vi.advanceTimersByTimeAsync(4000);
		}
		expect(opened).toEqual(books);
	});

	it('a database the relay has a copy of is synced, also when nobody is subscribed any more', async () => {
		vi.useFakeTimers();
		const relay = relayWith({ copies: [GONE[0]], syncMs: () => 10 });
		relay.subscribe('visitor', GONE[0]);
		relay.leaves('visitor');
		await vi.advanceTimersByTimeAsync(1000);
		expect(relay.synced).toEqual([GONE[0]]);
	});
});

describe('what the relay fetches of a new database ahead of the queue', () => {
	/** the blocks of a database whose access rules are of `type`, as a connected app serves them */
	async function announced(type) {
		const encode = (value) => Block.encode({ value, codec: dagCbor, hasher: sha256 });
		const rules = await encode({ type, owner: 'did:key:z6MkWolkenfabrikExample' });
		const manifest = await encode({ name: '/myAddressBook/example', type: 'documents', accessController: `/${type}/${rules.cid.toString(base58btc)}` });
		const blocks = new Map([rules, manifest].map(({ cid, bytes }) => [cid.toString(), bytes]));
		const databases = new DatabaseService();
		databases.ipfs = {
			blockstore: {
				async *get(cid) {
					const bytes = blocks.get(cid.toString());
					if (!bytes) throw new Error('not found');
					yield bytes;
				}
			}
		};
		return { databases, address: `/orbitdb/${manifest.cid.toString(base58btc)}`, blocks: [manifest, rules].map(({ cid }) => cid.toString()) };
	}

	it.each(['decontact-address-book', 'ipfs'])('the manifest and the access rules (%s)', async (type) => {
		const { databases, address, blocks } = await announced(type);
		expect(await databases.fetchManifestChain(address)).toEqual({ held: true, blocks, dbName: '/myAddressBook/example' });
	});

	it('a manifest alone is no copy; what the relay has synced is', async () => {
		const { databases, address } = await announced('decontact-address-book');
		databases.localBlockstore = { has: async () => true };
		expect(await databases.holdsOnDisk(address)).toBe(true);
		expect(databases.hasCopy(address)).toBe(false);
		databases.recordSyncProof(address, { entryCount: 1, lastRecord: null, source: 'test' });
		expect(databases.hasCopy(address)).toBe(true);
	});
});
