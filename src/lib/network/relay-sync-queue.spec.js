import { afterEach, describe, expect, it, vi } from 'vitest';
import { setupOrbitdbReplicationHandlers } from '../../../node_modules/orbitdb-relay/dist/services/orbitdb-replication-service.js';

// A relay syncs the databases it hears of two at a time. One whose announcer went away
// before the relay had its manifest cannot be fetched from anybody, and OrbitDB asks for it
// for 30 s all the same: a few people who only looked in kept everybody else's address book
// waiting. deContact's patch of orbitdb-relay skips such a database when its turn comes, and
// ends a sync whose announcer leaves meanwhile (patches/orbitdb-relay@0.12.3.patch). The file
// under test is the patched package's: this spec fails when the patch is lost. Made-up
// databases and peers.

const book = (name) => `/orbitdb/zdpuAwolkenfabrikExample${name}`;
const GONE = ['One', 'Two', 'Three', 'Four'].map((name) => book(`Gone${name}`));
const NEW = book('NewBook');

describe("the relay's queue of databases to sync", () => {
	let handlers;
	afterEach(async () => {
		vi.useRealTimers();
		await handlers?.cleanup?.();
	});

	/** a relay whose peers and stored manifests the test names; a sync takes `syncMs` */
	function relayWith({ held = [], syncMs = (topic) => (topic === NEW ? 10 : 35_000) } = {}) {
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
			holdsOnDisk: async (topic) => held.includes(topic),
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

	it('a database the relay has the manifest of is synced, also when nobody is subscribed any more', async () => {
		vi.useFakeTimers();
		const relay = relayWith({ held: [GONE[0]], syncMs: () => 10 });
		relay.subscribe('visitor', GONE[0]);
		relay.leaves('visitor');
		await vi.advanceTimersByTimeAsync(1000);
		expect(relay.synced).toEqual([GONE[0]]);
	});
});
