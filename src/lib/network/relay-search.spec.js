import { describe, expect, it } from 'vitest';
import { createAlephRelayCache, memoryRelayCacheStorage, relayCacheKey } from '@le-space/aleph-bootstrap';
import { MAX_RELAYS, NOTHING_YET, funnelOf, messageOf, observeAleph, reservedVia, searchAfter, watchRelaySearch } from './relay-search.js';

// What the search for relays did, for the header's toggletip: Aleph's answer step by step, and
// what became of each relay. Made-up relays and registrations.

const PROFILE = 'orbitdb-relay';
const REGISTRATION = 'relay:orbitdb-relay:orbitdb-relay';
const RELAY_A = '12D3KooWRelayExampleOrgAaaaaaaaaaaaaaaaaaaaaaaaR1ay';
const RELAY_B = '12D3KooWRelayExampleOrgBbbbbbbbbbbbbbbbbbbbbbbbR2ay';
const HOST = 'api.aleph.im';
const SECOND_HOST = 'api2.aleph.im';
const NOW = Date.UTC(2026, 10, 29, 18, 0, 0);
const HOUR = 60 * 60 * 1000;

/** one entry of Aleph's posts.json: a relay's registration, signed by the poster's wallet only */
const post = (peerId, { hoursOld = 1, profile = PROFILE, registrationId = REGISTRATION } = {}) => ({
	item_hash: `hash-${peerId}-${registrationId}-${hoursOld}`,
	type: 'relay-bootstrap-v2',
	address: '0x0000000000000000000000000000000000000001',
	time: (NOW - hoursOld * HOUR) / 1000,
	content: {
		peerId,
		updatedAt: NOW - hoursOld * HOUR,
		profile,
		registrationId,
		multiaddrs: [`/dns4/relay.example.com/tcp/443/wss/p2p/${peerId}`]
	}
});
const answer = (...posts) => JSON.stringify({ posts });

describe('messageOf', () => {
	it("names the error and keeps libp2p's reasons inside", () => {
		expect(messageOf(new TypeError('Failed to fetch'))).toBe('TypeError: Failed to fetch');
		expect(messageOf(new Error('no answer within 30 s'))).toBe('no answer within 30 s');
		const all = new AggregateError([new Error('WebSocket closed'), Object.assign(new Error('timed out'), { name: 'TimeoutError' })], 'All multiaddr dials failed');
		expect(messageOf(all)).toBe('AggregateError: All multiaddr dials failed (WebSocket closed; TimeoutError: timed out)');
		expect(messageOf('x'.repeat(400))).toHaveLength(300);
		// a WebSocket that fails gives an event, not an error
		class WebSocket extends EventTarget {}
		const socket = new WebSocket();
		let failed;
		socket.addEventListener('error', (event) => (failed = event));
		socket.dispatchEvent(new Event('error'));
		expect(messageOf(failed)).toBe('WebSocket: error event');
		expect(messageOf(new AggregateError([failed], 'All multiaddr dials failed'))).toBe(
			'AggregateError: All multiaddr dials failed (WebSocket: error event)'
		);
	});
});

describe('searchAfter', () => {
	it('remembers what was remembered, and one lookup on Aleph across its pages', () => {
		let state = searchAfter(NOTHING_YET, { kind: 'remembered', count: 2 });
		state = searchAfter(state, { kind: 'aleph-asking', at: 1, host: HOST, page: 1 });
		expect(state.aleph).toEqual({ state: 'asking', at: 1, host: HOST });
		const funnel = { posts: 50, current: 3, ours: 0, trusted: 0, newestAt: 5 };
		state = searchAfter(state, { kind: 'aleph-answered', at: 2, host: HOST, page: 1, funnel });
		state = searchAfter(state, { kind: 'aleph-asking', at: 3, host: HOST, page: 2 });
		state = searchAfter(state, { kind: 'aleph-answered', at: 4, host: HOST, page: 2, funnel: { posts: 4, current: 2, ours: 2, trusted: 2, newestAt: 9 } });
		state = searchAfter(state, { kind: 'aleph-found', count: 2 });
		expect(state).toEqual({
			remembered: 2,
			relays: {},
			aleph: { state: 'answered', at: 4, host: HOST, funnel: { posts: 54, current: 5, ours: 2, trusted: 2, newestAt: 9 }, found: 2 }
		});
		// a new lookup starts afresh
		state = searchAfter(state, { kind: 'aleph-asking', at: 5, host: HOST, page: 1 });
		expect(state.aleph).toEqual({ state: 'asking', at: 5, host: HOST });
	});

	it('one lookup across the hosts: those that did not answer are kept, and the next lookup starts afresh', () => {
		const first = { host: HOST, error: 'TypeError: Load failed' };
		const second = { host: SECOND_HOST, status: 503 };
		let state = searchAfter(NOTHING_YET, { kind: 'aleph-asking', at: 1, host: HOST, page: 1 });
		state = searchAfter(state, { kind: 'aleph-failed', at: 2, ...first });
		expect(state.aleph).toEqual({ state: 'failed', at: 2, host: HOST, failures: [first] });
		state = searchAfter(state, { kind: 'aleph-asking', at: 3, host: SECOND_HOST, page: 1 });
		expect(state.aleph).toEqual({ state: 'asking', at: 3, host: SECOND_HOST, failures: [first] });

		const funnel = { posts: 1, current: 1, ours: 1, trusted: 1 };
		const answered = searchAfter(state, { kind: 'aleph-answered', at: 4, host: SECOND_HOST, page: 1, funnel });
		expect(answered.aleph).toEqual({ state: 'answered', at: 4, host: SECOND_HOST, failures: [first], funnel });

		state = searchAfter(state, { kind: 'aleph-failed', at: 4, ...second });
		expect(state.aleph).toEqual({ state: 'failed', at: 4, host: SECOND_HOST, failures: [first, second] });
		// asked again later, from the first host on
		state = searchAfter(state, { kind: 'aleph-asking', at: 5, host: HOST, page: 1 });
		expect(state.aleph).toEqual({ state: 'asking', at: 5, host: HOST });
	});

	it('keeps the last word on each relay, the newest first, and no more than MAX_RELAYS', () => {
		let state = searchAfter(NOTHING_YET, { kind: 'relay', peer: RELAY_A, state: 'unreachable', at: 1, error: 'WebSocket closed' });
		state = searchAfter(state, { kind: 'relay', peer: RELAY_B, state: 'connected', at: 2 });
		state = searchAfter(state, { kind: 'relay', peer: RELAY_B, state: 'reserved', at: 3 });
		// one more connection to a relay that holds our slot changes nothing
		state = searchAfter(state, { kind: 'relay', peer: RELAY_B, state: 'connected', at: 4 });
		expect(state.relays).toEqual({ [RELAY_B]: { state: 'reserved', at: 3 }, [RELAY_A]: { state: 'unreachable', at: 1, error: 'WebSocket closed' } });
		expect(Object.keys(state.relays)).toEqual([RELAY_B, RELAY_A]);
		for (let i = 0; i < MAX_RELAYS + 3; i++) state = searchAfter(state, { kind: 'relay', peer: `relay-${i}`, state: 'closed', at: 10 + i });
		expect(Object.keys(state.relays)).toHaveLength(MAX_RELAYS);
		expect(Object.keys(state.relays)[0]).toBe(`relay-${MAX_RELAYS + 2}`);
	});
});

describe("funnelOf: Aleph's answer, step by step", () => {
	it('all registrations, the current ones, deContact\'s own, the ones that pass the check', async () => {
		const body = answer(
			post(RELAY_A),
			post(RELAY_B, { hoursOld: 30 }),
			post(RELAY_B, { registrationId: 'relay:orbitdb-relay:smoke-1' }),
			post(RELAY_A, { profile: 'another-relay', registrationId: 'relay:another-relay:x' })
		);
		expect(await funnelOf(body, { profile: PROFILE, registrationId: REGISTRATION, now: NOW })).toEqual({
			posts: 4,
			current: 3,
			ours: 1,
			trusted: 1,
			newestAt: NOW - HOUR
		});
	});

	it("a registration with the relay's proof whose signatures do not hold: not taken, and why", async () => {
		const forged = post(RELAY_A);
		forged.content.publisherAddress = '0x0000000000000000000000000000000000000002';
		forged.content.authorization = {
			scheme: 'personal_sign',
			signature: '0xdeadbeef',
			payload: { ownerAddress: '0x0000000000000000000000000000000000000003', publisherAddress: '0x0000000000000000000000000000000000000002', peerId: RELAY_A, issuedAt: NOW - 2 * HOUR }
		};
		forged.content.relayProof = { scheme: 'libp2p', signature: 'bm90IGEgc2lnbmF0dXJl', payload: { peerId: RELAY_A, updatedAt: NOW - HOUR } };
		const funnel = await funnelOf(answer(forged), { profile: PROFILE, registrationId: REGISTRATION, now: NOW });
		expect(funnel).toMatchObject({ posts: 1, current: 1, ours: 1, trusted: 0 });
		expect(funnel.checkError).toEqual(expect.any(String));
		expect(funnel.checkError.length).toBeGreaterThan(0);
	});

	it('only old registrations: none current, and the newest says how old', async () => {
		const funnel = await funnelOf(answer(post(RELAY_A, { hoursOld: 30 }), post(RELAY_B, { hoursOld: 40 })), {
			profile: PROFILE,
			registrationId: REGISTRATION,
			now: NOW
		});
		expect(funnel).toEqual({ posts: 2, current: 0, ours: 0, trusted: 0, newestAt: NOW - 30 * HOUR });
	});
});

describe('observeAleph', () => {
	const URL_PAGE_1 = 'https://api.aleph.im/api/v0/posts.json?channels=simple-todo&page=1';

	function observed(fetch) {
		const events = [];
		const cache = createAlephRelayCache({ storage: memoryRelayCacheStorage(), key: 'test' });
		let clock = NOW;
		const hooks = observeAleph({ profile: PROFILE, registrationId: REGISTRATION, fetch, cache, now: () => clock++, record: (e) => events.push(e) });
		return { events, hooks };
	}

	it('Aleph not reachable: says so with the browser\'s error, and the package gets the error too', async () => {
		const { events, hooks } = observed(async () => {
			throw new TypeError('Failed to fetch');
		});
		await expect(hooks.fetch(URL_PAGE_1)).rejects.toThrow('Failed to fetch');
		expect(events).toEqual([
			{ kind: 'aleph-asking', at: NOW, host: HOST, page: 1 },
			{ kind: 'aleph-failed', at: NOW + 1, host: HOST, error: 'TypeError: Failed to fetch' }
		]);
	});

	it('Aleph answers with an error: its status', async () => {
		const { events, hooks } = observed(async () => new Response('busy', { status: 503 }));
		expect((await hooks.fetch(URL_PAGE_1)).status).toBe(503);
		expect(events.at(-1)).toEqual({ kind: 'aleph-failed', at: NOW + 1, host: HOST, status: 503 });
	});

	it('a request ended because another host answered first is no failure; one that took too long is', async () => {
		const hanging = (_, init) => new Promise((_, reject) => init.signal.addEventListener('abort', () => reject(init.signal.reason)));
		const { events, hooks } = observed(hanging);
		const superseded = new AbortController();
		const asked = hooks.fetch(URL_PAGE_1, { signal: superseded.signal });
		superseded.abort();
		await expect(asked).rejects.toThrow();
		expect(events.map(({ kind }) => kind)).toEqual(['aleph-asking']);

		const slow = new AbortController();
		const late = hooks.fetch(URL_PAGE_1, { signal: slow.signal });
		slow.abort(new Error('no answer within 30 s'));
		await expect(late).rejects.toThrow('no answer within 30 s');
		expect(events.at(-1)).toMatchObject({ kind: 'aleph-failed', host: HOST, error: 'no answer within 30 s' });
	});

	it('Aleph answers: the package reads the answer unchanged, and the funnel comes from a copy', async () => {
		const body = answer(post(RELAY_A));
		const { events, hooks } = observed(async () => new Response(body, { status: 200 }));
		const response = await hooks.fetch(URL_PAGE_1);
		expect(await response.text()).toBe(body);
		await expect.poll(() => events.at(-1)?.kind).toBe('aleph-answered');
		expect(events.at(-1).funnel).toMatchObject({ posts: 1, ours: 1, trusted: 1 });
	});

	it('the cache tells how many relays were remembered and how many Aleph gave', async () => {
		const { events, hooks } = observed(async () => new Response(answer(), { status: 200 }));
		expect(await hooks.cache.load()).toEqual([]);
		await hooks.cache.save([post(RELAY_A), post(RELAY_B)]);
		expect(events).toEqual([
			{ kind: 'remembered', count: 0 },
			{ kind: 'aleph-found', count: 2 }
		]);
	});

	it("keeps the key the package would use, so the relays remembered before stay", () => {
		const hooks = observeAleph({ profile: PROFILE, registrationId: REGISTRATION, record: () => {} });
		expect(hooks.cache.key).toBe(relayCacheKey({ profile: PROFILE, registrationId: REGISTRATION }));
	});
});

describe('reservedVia', () => {
	it('the relays our own addresses go through', () => {
		expect(
			reservedVia([
				`/dns4/relay.example.com/tcp/443/wss/p2p/${RELAY_A}/p2p-circuit/p2p/12D3KooWSelf`,
				`/dns4/relay.example.com/tcp/443/wss/p2p/${RELAY_A}/p2p-circuit`,
				`/ip4/203.0.113.7/tcp/4002/ws/p2p/${RELAY_B}/p2p-circuit/webrtc/p2p/12D3KooWSelf`,
				'/webrtc/p2p/12D3KooWSelf'
			])
		).toEqual(new Set([RELAY_A, RELAY_B]));
	});
});

describe('watchRelaySearch', () => {
	const id = (text) => ({ toString: () => text });
	const connection = (peer, remoteAddr) => ({ remotePeer: id(peer), remoteAddr: id(remoteAddr) });

	function fakeLibp2p() {
		const target = new EventTarget();
		let connections = [];
		let addresses = [];
		return Object.assign(target, {
			setConnections: (list) => (connections = list),
			setAddresses: (list) => (addresses = list),
			getConnections: (peer) => connections.filter((c) => c.remotePeer.toString() === peer.toString()),
			getMultiaddrs: () => addresses.map(id),
			peerStore: {
				get: async (peer) => ({ tags: new Map(peer.toString() === RELAY_A ? [['aleph-bootstrap', {}]] : []) })
			}
		});
	}
	const fire = (libp2p, type, detail) => libp2p.dispatchEvent(Object.assign(new Event(type), { detail }));
	const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

	it('a relay that connects, holds our slot and goes; other peers and circuits are not relays', async () => {
		const libp2p = fakeLibp2p();
		const events = [];
		let clock = NOW;
		const stop = watchRelaySearch(libp2p, { relayTags: ['aleph-bootstrap'], now: () => clock++, record: (e) => events.push(e) });

		const relay = connection(RELAY_A, '/dns4/relay.example.com/tcp/443/wss');
		fire(libp2p, 'connection:open', relay);
		fire(libp2p, 'connection:open', connection(RELAY_B, '/dns4/other.example.com/tcp/443/wss'));
		fire(libp2p, 'connection:open', connection(RELAY_A, `/dns4/relay.example.com/tcp/443/wss/p2p/${RELAY_A}/p2p-circuit`));
		await settle();
		libp2p.setAddresses([`/dns4/relay.example.com/tcp/443/wss/p2p/${RELAY_A}/p2p-circuit`]);
		fire(libp2p, 'self:peer:update', {});
		fire(libp2p, 'self:peer:update', {});
		// closing one of two connections leaves the relay there
		libp2p.setConnections([relay]);
		fire(libp2p, 'connection:close', connection(RELAY_A, '/ip4/203.0.113.7/tcp/4002/ws'));
		await settle();
		libp2p.setConnections([]);
		fire(libp2p, 'connection:close', relay);
		await settle();
		stop();
		fire(libp2p, 'connection:open', relay);
		await settle();

		expect(events.map(({ peer, state }) => [peer, state])).toEqual([
			[RELAY_A, 'connected'],
			[RELAY_A, 'reserved'],
			[RELAY_A, 'closed']
		]);
	});

	it('a slot that went without a word about our addresses, and is held again: noted again', async () => {
		const libp2p = fakeLibp2p();
		const events = [];
		let clock = NOW;
		const stop = watchRelaySearch(libp2p, { relayTags: ['aleph-bootstrap'], now: () => clock++, record: (e) => events.push(e) });
		const relay = connection(RELAY_A, '/dns4/relay.example.com/tcp/443/wss');
		const through = `/dns4/relay.example.com/tcp/443/wss/p2p/${RELAY_A}/p2p-circuit`;

		libp2p.setConnections([relay]);
		fire(libp2p, 'connection:open', relay);
		await settle();
		libp2p.setAddresses([through]);
		fire(libp2p, 'self:peer:update', {});
		// the device slept: the slot is gone, and only the transport says so
		libp2p.setAddresses([]);
		fire(libp2p, 'transport:listening', {});
		libp2p.setConnections([]);
		fire(libp2p, 'connection:close', relay);
		await settle();
		// back: connected, and a slot again, which the transport says first
		libp2p.setConnections([relay]);
		fire(libp2p, 'connection:open', relay);
		await settle();
		libp2p.setAddresses([through]);
		fire(libp2p, 'transport:listening', {});
		fire(libp2p, 'self:peer:update', {});
		stop();
		libp2p.setAddresses([]);
		fire(libp2p, 'transport:close', {});
		libp2p.setAddresses([through]);
		fire(libp2p, 'transport:listening', {});

		expect(events.map(({ peer, state }) => [peer, state])).toEqual([
			[RELAY_A, 'connected'],
			[RELAY_A, 'reserved'],
			[RELAY_A, 'closed'],
			[RELAY_A, 'connected'],
			[RELAY_A, 'reserved']
		]);
	});
});
