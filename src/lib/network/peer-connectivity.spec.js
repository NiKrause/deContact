import { afterEach, describe, expect, it, vi } from 'vitest';
import { multiaddr } from '@multiformats/multiaddr';
import { ALIVE_TIMEOUT_MS, MAX_RELAY_RESERVATIONS, isBrowserDialable, isTaggedRelay, relaysToReserve, relayDialTimeoutMs, reserveBackoffMs, reservedRelays, startPeerConnectivity } from './peer-connectivity.js';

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

// The live side: a made-up libp2p with one direct connection to a peer that has no relay
// service. Every direct connection is looked at for it, a browser's too.
describe('startPeerConnectivity: a connected peer without the relay service', () => {
	afterEach(() => vi.useRealTimers());

	const id = (text) => ({ toString: () => text });

	function fakeLibp2p(remote, remoteAddr, tags = []) {
		const connection = { remotePeer: id(remote), remoteAddr: id(remoteAddr) };
		const entry = { tags: new Map(tags.map((tag) => [tag, { value: 50 }])), protocols: [] };
		return Object.assign(new EventTarget(), {
			peerId: id('12D3KooWOurselves'),
			getConnections: () => [connection],
			getMultiaddrs: () => [],
			peerStore: { get: async () => entry, all: async () => [] }
		});
	}

	/** what the search for relays is told, after the wait for the relay service has run out */
	async function notesOf(libp2p, options = {}) {
		vi.useFakeTimers();
		const notes = [];
		const stop = startPeerConnectivity(libp2p, { relayTags: ['bootstrap', 'aleph-bootstrap'], onRelay: (event) => notes.push(event), ...options });
		await vi.advanceTimersByTimeAsync(8_000);
		stop();
		return notes.map(({ peer: of, state }) => ({ peer: of, state }));
	}

	it('says nothing of another browser reached over WebRTC: it never was a relay', async () => {
		// as the browser that was dialled sees the other: an address without /p2p-circuit
		const libp2p = fakeLibp2p(peer, '/ip4/203.0.113.7/udp/50123/webrtc');
		expect(await notesOf(libp2p)).toEqual([]);
	});

	it('says so of a relay that bootstrap or Aleph named', async () => {
		const libp2p = fakeLibp2p(relay, `/dns4/relay.example.org/tcp/443/tls/ws/p2p/${relay}`, ['aleph-bootstrap']);
		expect(await notesOf(libp2p)).toEqual([{ peer: relay, state: 'no-hop' }]);
	});

	it('says so of a relay the person entered', async () => {
		const libp2p = fakeLibp2p(relay, `/dns4/relay.example.org/tcp/443/tls/ws/p2p/${relay}`);
		expect(await notesOf(libp2p, { ownRelays: () => new Set([relay]) })).toEqual([{ peer: relay, state: 'no-hop' }]);
	});
});

describe('startPeerConnectivity: the app is back', () => {
	afterEach(() => vi.useRealTimers());

	const id = (text) => ({ toString: () => text });
	const relayAddress = `/dns4/relay.example.org/tcp/443/tls/ws/p2p/${relay}`;

	/** a browser that knows one relay, by the tag its discovery gave it */
	function fakeLibp2p({ connections = [], dial = async () => {}, ping } = {}) {
		const known = { id: id(relay), tags: new Map([['aleph-bootstrap', { value: 50 }]]), addresses: [], protocols: [] };
		return Object.assign(new EventTarget(), {
			peerId: id('12D3KooWOurselves'),
			getConnections: (of) => (of ? connections.filter((connection) => connection.remotePeer.toString() === of.toString()) : connections),
			getMultiaddrs: () => [],
			peerStore: { get: async () => known, all: async () => [known] },
			dial,
			...(ping ? { services: { ping: { ping } } } : {})
		});
	}

	it('a relay that waits out a failed dial is dialled at once', async () => {
		vi.useFakeTimers();
		const dial = vi.fn(async () => {
			throw new Error('no network');
		});
		const connectivity = startPeerConnectivity(fakeLibp2p({ dial }), { relayTags: ['aleph-bootstrap'] });
		// the first dial failed: the next one would come after ten seconds
		await vi.advanceTimersByTimeAsync(6_000);
		expect(dial).toHaveBeenCalledTimes(1);
		await connectivity.reconnect();
		await vi.advanceTimersByTimeAsync(0);
		expect(dial).toHaveBeenCalledTimes(2);
		connectivity();
	});

	it('a connection that no longer answers is ended, one that answers stays', async () => {
		vi.useFakeTimers();
		const other = '12D3KooWAnotherBrowser';
		const gone = { remotePeer: id(relay), remoteAddr: id(relayAddress), abort: vi.fn() };
		const there = { remotePeer: id(peer), remoteAddr: id('/ip4/203.0.113.7/udp/50123/webrtc'), abort: vi.fn() };
		// a peer that answers that it does not ping has answered
		const mute = { remotePeer: id(other), remoteAddr: id('/ip4/203.0.113.8/udp/50124/webrtc'), abort: vi.fn() };
		// a circuit through the relay is not asked: it goes with the relay's connection
		const relayed = { remotePeer: id(peer), remoteAddr: id(`${relayAddress}/p2p-circuit/p2p/${peer}`), limits: {}, abort: vi.fn() };
		const ping = vi.fn((of, { signal }) => {
			// silence, until the one who asked gives up
			if (of.toString() === relay) return new Promise((_, reject) => signal.addEventListener('abort', () => reject(signal.reason)));
			if (of.toString() === other) return Promise.reject(Object.assign(new Error('protocol not supported'), { name: 'UnsupportedProtocolError' }));
			return Promise.resolve(12);
		});
		const connectivity = startPeerConnectivity(fakeLibp2p({ connections: [gone, there, mute, relayed], ping }), { relayTags: ['aleph-bootstrap'] });
		const back = connectivity.reconnect();
		await vi.advanceTimersByTimeAsync(ALIVE_TIMEOUT_MS - 1);
		expect(gone.abort).not.toHaveBeenCalled();
		await vi.advanceTimersByTimeAsync(1);
		await back;
		expect(ping.mock.calls.map(([of]) => of.toString()).sort()).toEqual([other, peer, relay].sort());
		expect(gone.abort).toHaveBeenCalledTimes(1);
		expect(there.abort).not.toHaveBeenCalled();
		expect(mute.abort).not.toHaveBeenCalled();
		expect(relayed.abort).not.toHaveBeenCalled();
		connectivity();
	});

	it('stopped, it does nothing more', async () => {
		vi.useFakeTimers();
		const dial = vi.fn(async () => {
			throw new Error('no network');
		});
		const connectivity = startPeerConnectivity(fakeLibp2p({ dial }), { relayTags: ['aleph-bootstrap'] });
		await vi.advanceTimersByTimeAsync(100);
		connectivity();
		await connectivity.reconnect();
		await vi.advanceTimersByTimeAsync(60_000);
		expect(dial).toHaveBeenCalledTimes(1);
	});
});

describe('startPeerConnectivity: a relay we let go of', () => {
	afterEach(() => vi.useRealTimers());

	const address = multiaddr(`/dns4/relay.example.org/tcp/443/tls/ws/p2p/${relay}`);

	/** a browser whose only connection, to a relay without a tag, just ended */
	function afterLettingGo(options) {
		const dial = vi.fn(async () => {
			throw new Error('not in this test');
		});
		const libp2p = Object.assign(new EventTarget(), {
			peerId: { toString: () => '12D3KooWOurselves' },
			getConnections: () => [],
			getMultiaddrs: () => [],
			peerStore: {
				get: async () => {
					throw new Error('Not Found');
				},
				all: async () => []
			},
			dial
		});
		const stop = startPeerConnectivity(libp2p, options);
		const announce = () =>
			libp2p.dispatchEvent(
				Object.assign(new Event('peer:discovery'), { detail: { id: { toString: () => relay }, multiaddrs: [address] } })
			);
		return { announce, dial, stop };
	}

	it('is not dialled again, neither for what it announced before nor for what it announces now', async () => {
		vi.useFakeTimers();
		const gone = new Set();
		const { announce, dial, stop } = afterLettingGo({ letGo: () => gone });
		announce();
		await vi.advanceTimersByTimeAsync(100);
		// heard of, and dialled as any browser is
		expect(dial).toHaveBeenCalledTimes(1);
		gone.add(relay);
		await vi.advanceTimersByTimeAsync(20_000);
		announce();
		await vi.advanceTimersByTimeAsync(20_000);
		await stop.reconnect();
		expect(dial).toHaveBeenCalledTimes(1);
		stop();
	});

	it('any other peer is dialled again while it is announced', async () => {
		vi.useFakeTimers();
		const { announce, dial, stop } = afterLettingGo({ letGo: () => new Set([peer]) });
		announce();
		await vi.advanceTimersByTimeAsync(20_000);
		expect(dial.mock.calls.length).toBeGreaterThan(1);
		stop();
	});
});

describe('relayDialTimeoutMs', () => {
	const ma = (text) => ({ toString: () => text });

	it('gives a relay time for each address a browser can dial, and never less than 10 s', () => {
		const wss = ma('/dns4/relay.example.com/tcp/443/tls/ws');
		const wss6 = ma('/ip6/2001:db8::7/tcp/9092/tls/sni/relay.example.com/ws');
		const tcp = ma('/ip4/203.0.113.7/tcp/9091');
		expect(relayDialTimeoutMs([])).toBe(10_000);
		expect(relayDialTimeoutMs([wss, tcp])).toBe(10_000);
		expect(relayDialTimeoutMs([wss, wss, wss, wss6, tcp])).toBe(28_000);
	});
});
