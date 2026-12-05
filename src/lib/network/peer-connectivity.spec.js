import { describe, expect, it } from 'vitest';
import { multiaddr } from '@multiformats/multiaddr';
import { MAX_RELAY_RESERVATIONS, isBrowserDialable, isTaggedRelay, relaysToReserve, reserveBackoffMs, reservedRelays } from './peer-connectivity.js';

const relay = '12D3KooWQmMRcN42peG5wDCpEp4DyDfygxaArF3fN7CgzCra9sHf';
const peer = '12D3KooWAekFAw4rmF3vpu6gXvdtF76JVoqba84xJAXGNXqoXi6V';

describe('isBrowserDialable', () => {
	it('takes circuits through a WebSocket relay address', () => {
		expect(isBrowserDialable(multiaddr(`/ip4/127.0.0.1/tcp/9092/ws/p2p/${relay}/p2p-circuit/webrtc/p2p/${peer}`))).toBe(true);
		expect(isBrowserDialable(multiaddr(`/dns4/relay.example.com/tcp/443/tls/ws/p2p/${relay}/p2p-circuit/p2p/${peer}`))).toBe(true);
	});

	it('drops circuits through a relay address a browser cannot open', () => {
		expect(isBrowserDialable(multiaddr(`/ip4/127.0.0.1/tcp/9091/p2p/${relay}/p2p-circuit/webrtc/p2p/${peer}`))).toBe(false);
	});

	it('drops a bare /webrtc address (needs a relay for signalling)', () => {
		expect(isBrowserDialable(multiaddr(`/webrtc/p2p/${peer}`))).toBe(false);
	});
});

describe('isTaggedRelay', () => {
	const store = (tags) => ({ get: async () => ({ tags: new Map(tags.map((tag) => [tag, { value: 50 }])) }) });
	const relayTags = ['bootstrap', 'aleph-bootstrap'];

	it('knows a relay by the tag its discovery gave it', async () => {
		expect(await isTaggedRelay(store(['aleph-bootstrap']), relay, relayTags)).toBe(true);
		expect(await isTaggedRelay(store(['bootstrap']), relay, relayTags)).toBe(true);
	});

	it('takes an untagged peer for a browser to dial', async () => {
		expect(await isTaggedRelay(store([]), peer, relayTags)).toBe(false);
		expect(await isTaggedRelay(store(['keep-alive']), peer, relayTags)).toBe(false);
	});

	it('takes a peer the store does not know for a browser', async () => {
		const empty = { get: async () => { throw new Error('Not Found'); } };
		expect(await isTaggedRelay(empty, peer, relayTags)).toBe(false);
	});

	it('checks nothing without relay tags', async () => {
		expect(await isTaggedRelay(store(['bootstrap']), relay, [])).toBe(false);
	});
});

describe('reservedRelays', () => {
	const other = '12D3KooWPHqmGqmyWpkvNrheZJwr3zMftnQTYmViLRk3FLAmoCAU';

	it('names the relay of every circuit address once', () => {
		const ours = [
			multiaddr(`/ip4/127.0.0.1/tcp/9092/ws/p2p/${relay}/p2p-circuit/p2p/${peer}`),
			multiaddr(`/ip4/127.0.0.1/tcp/9092/ws/p2p/${relay}/p2p-circuit/webrtc/p2p/${peer}`),
			multiaddr(`/dns4/relay.example.com/tcp/443/tls/ws/p2p/${other}/p2p-circuit/p2p/${peer}`)
		];
		expect([...reservedRelays(ours)].sort()).toEqual([relay, other].sort());
	});

	it('finds none without a circuit address', () => {
		expect(reservedRelays([multiaddr(`/webrtc/p2p/${peer}`)]).size).toBe(0);
		expect(reservedRelays([]).size).toBe(0);
	});
});

describe('relaysToReserve', () => {
	const state = (overrides) => ({ reserved: new Set(), connected: [], pending: new Set(), retryAt: new Map(), now: 1000, ...overrides });

	it('asks two relays at first, in the order given', () => {
		expect(relaysToReserve(state({ connected: ['a', 'b', 'c'] }))).toEqual(['a', 'b']);
	});

	it('asks for the second reservation while the first one is held', () => {
		expect(relaysToReserve(state({ reserved: new Set(['a']), connected: ['a', 'b', 'c'] }))).toEqual(['b']);
	});

	it('asks nobody with two reservations, or with a request open for the missing one', () => {
		expect(relaysToReserve(state({ reserved: new Set(['a', 'b']), connected: ['a', 'b', 'c'] }))).toEqual([]);
		expect(relaysToReserve(state({ reserved: new Set(['a']), pending: new Set(['b']), connected: ['a', 'b', 'c'] }))).toEqual([]);
	});

	it('waits out a relay that refused, and asks another meanwhile', () => {
		const retryAt = new Map([['a', 5000]]);
		expect(relaysToReserve(state({ connected: ['a', 'b'], retryAt }))).toEqual(['b']);
		expect(relaysToReserve(state({ connected: ['a', 'b'], retryAt, now: 5000 }))).toEqual(['a', 'b']);
	});

	it('takes a peer connected twice once', () => {
		expect(relaysToReserve(state({ connected: ['a', 'a', 'b'] }))).toEqual(['a', 'b']);
	});

	it('keeps to the maximum', () => {
		expect(MAX_RELAY_RESERVATIONS).toBe(2);
		expect(relaysToReserve(state({ connected: ['a', 'b', 'c'], max: 1 }))).toEqual(['a']);
	});

	it("asks a relay of the person's own first, and beside the two others", () => {
		const always = new Set(['own']);
		expect(relaysToReserve(state({ connected: ['a', 'b', 'own', 'c'], always }))).toEqual(['own', 'a', 'b']);
		// the two others are held: the own one is still asked, and no third of the others
		expect(relaysToReserve(state({ reserved: new Set(['a', 'b']), connected: ['a', 'b', 'c', 'own'], always }))).toEqual(['own']);
		// held or asked, it takes none of the others' two places
		expect(relaysToReserve(state({ reserved: new Set(['own']), connected: ['own', 'a', 'b', 'c'], always }))).toEqual(['a', 'b']);
		expect(relaysToReserve(state({ pending: new Set(['own']), connected: ['own', 'a', 'b', 'c'], always }))).toEqual(['a', 'b']);
	});

	it("asks no relay of a contact, and counts none: the two others' places stay", () => {
		const never = new Set(['theirs']);
		expect(relaysToReserve(state({ connected: ['theirs', 'a', 'b', 'c'], never }))).toEqual(['a', 'b']);
		// libp2p took a reservation there by itself: it takes none of the two places
		expect(relaysToReserve(state({ reserved: new Set(['theirs']), connected: ['theirs', 'a', 'b'], never }))).toEqual(['a', 'b']);
		expect(relaysToReserve(state({ reserved: new Set(['theirs', 'a', 'b']), connected: ['theirs', 'a', 'b', 'c'], never }))).toEqual([]);
		expect(relaysToReserve(state({ connected: ['theirs'], never }))).toEqual([]);
	});

	it("waits out a relay of the person's own that refused, as any other", () => {
		const always = new Set(['own']);
		const retryAt = new Map([['own', 5000]]);
		expect(relaysToReserve(state({ connected: ['own', 'a'], retryAt, always }))).toEqual(['a']);
		expect(relaysToReserve(state({ connected: ['own', 'a'], retryAt, always, now: 5000 }))).toEqual(['own', 'a']);
	});
});

describe('reserveBackoffMs', () => {
	it('waits 10 s after the first failure, doubling, at most 5 minutes', () => {
		expect([1, 2, 3, 4].map(reserveBackoffMs)).toEqual([10_000, 20_000, 40_000, 80_000]);
		expect(reserveBackoffMs(20)).toBe(300_000);
	});
});
