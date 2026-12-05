import { describe, expect, it } from 'vitest';
import {
	MAX_ADDRESSES,
	MAX_OWN_RELAYS,
	OWN_RELAYS_KEY,
	addressesOf,
	hasRoomFor,
	ownRelays,
	relayAddress,
	relayIn,
	saveOwnRelays,
	withRelay,
	withoutOwn,
	withoutRelay
} from './own-relays.js';

const a = '12D3KooWQmMRcN42peG5wDCpEp4DyDfygxaArF3fN7CgzCra9sHf';
const b = '12D3KooWAekFAw4rmF3vpu6gXvdtF76JVoqba84xJAXGNXqoXi6V';
const c = '12D3KooWGMYMmN1RGUYjWaSV6P3XtnBjwnosnJGNMnttfVCRnd6g';
const d = '12D3KooWRBhwfeP2Y4TCx1SM6s9rUoHhR5STiGwxBhgFRcw3UERE';
const secure = (id, host = 'relay.example.org') => `/dns4/${host}/tcp/443/tls/ws/p2p/${id}`;
const plain = (id) => `/ip4/192.0.2.7/tcp/9092/ws/p2p/${id}`;
/** as a relay with a certificate of its own prints it (AutoTLS: a name under libp2p.direct, by SNI) */
const withCertificate = (id) => `/ip4/203.0.113.50/tcp/12345/tls/sni/203-0-113-50.k51qzi5uqu5dh5lkbjeyns4wgmrtf495z131oudamo1z1vkiuej2kid2ncgoph.libp2p.direct/ws/p2p/${id}`;

const storageOf = (value) => {
	const kept = new Map(value === undefined ? [] : [[OWN_RELAYS_KEY, value]]);
	return {
		getItem: (key) => kept.get(key) ?? null,
		setItem: (key, text) => void kept.set(key, text),
		removeItem: (key) => void kept.delete(key)
	};
};

describe('relayAddress', () => {
	it('takes a secure WebSocket address that names the relay', () => {
		expect(relayAddress(secure(a), 'https:')).toEqual({ id: a, address: secure(a) });
		expect(relayAddress(`  /dns4/relay.example.org/tcp/443/wss/p2p/${a}\n`, 'https:')).toEqual({ id: a, address: `/dns4/relay.example.org/tcp/443/wss/p2p/${a}` });
	});

	it('takes the address of a relay with a certificate of its own, also out of all the relay prints', () => {
		expect(relayAddress(withCertificate(a), 'https:')).toEqual({ id: a, address: withCertificate(a) });
		const printed = JSON.stringify({ all: [`/ip4/203.0.113.50/tcp/9091/p2p/${a}`, `/ip4/203.0.113.50/tcp/12345/ws/p2p/${a}`, withCertificate(a)] });
		expect(relayIn(printed, 'https:')).toEqual({ relay: { id: a, addresses: [withCertificate(a)] } });
	});

	it('says what an address lacks', () => {
		expect(relayAddress('', 'https:')).toEqual({ error: 'empty' });
		expect(relayAddress('wss://relay.example.org', 'https:')).toEqual({ error: 'notAddress' });
		expect(relayAddress('/not/an/address', 'https:')).toEqual({ error: 'notAddress' });
		expect(relayAddress('/dns4/relay.example.org/tcp/443/tls/ws', 'https:')).toEqual({ error: 'noPeerId' });
		expect(relayAddress('/dns4/relay.example.org/tcp/443/tls/ws/p2p/nobody', 'https:')).toEqual({ error: 'noPeerId' });
		expect(relayAddress(`/ip4/192.0.2.7/tcp/9091/p2p/${a}`, 'https:')).toEqual({ error: 'notWebSocket' });
		expect(relayAddress(`/ip4/192.0.2.7/udp/9093/quic-v1/p2p/${a}`, 'https:')).toEqual({ error: 'notWebSocket' });
	});

	it('refuses a plain WebSocket from an https page, and takes it from an http page', () => {
		expect(relayAddress(plain(a), 'https:')).toEqual({ error: 'insecure' });
		expect(relayAddress(plain(a), 'http:')).toEqual({ id: a, address: plain(a) });
	});

	it('refuses an address through another relay', () => {
		expect(relayAddress(`${secure(a)}/p2p-circuit/p2p/${b}`, 'https:')).toEqual({ error: 'notAddress' });
	});
});

describe('relayIn', () => {
	it('finds the relay in the JSON a relay answers with, and leaves out what a browser cannot dial', () => {
		const pasted = JSON.stringify({
			peerId: a,
			all: [`/ip4/192.0.2.7/tcp/9091/p2p/${a}`, plain(a), `/ip4/192.0.2.7/udp/9093/quic-v1/p2p/${a}`, secure(a, '192-0-2-7.k51q.libp2p.direct')]
		});
		expect(relayIn(pasted, 'https:')).toEqual({ relay: { id: a, addresses: [secure(a, '192-0-2-7.k51q.libp2p.direct')] } });
	});

	it('takes several addresses of one relay, the secure ones first, and none of another relay', () => {
		const pasted = [plain(a), secure(b), secure(a, 'v6.example.org'), secure(a)].join('\n');
		expect(relayIn(pasted, 'http:')).toEqual({ relay: { id: a, addresses: [secure(a, 'v6.example.org'), secure(a), plain(a)] } });
	});

	it('takes an address once and keeps to the maximum', () => {
		const many = Array.from({ length: MAX_ADDRESSES + 2 }, (_, n) => secure(a, `r${n}.example.org`));
		const result = relayIn([...many, many[0]].join(' '), 'https:');
		expect('relay' in result && result.relay.addresses).toEqual(many.slice(0, MAX_ADDRESSES));
	});

	it('names the most telling reason when no address will do', () => {
		expect(relayIn('', 'https:')).toEqual({ error: 'empty' });
		expect(relayIn('relay.example.org', 'https:')).toEqual({ error: 'notAddress' });
		expect(relayIn([`/ip4/192.0.2.7/tcp/9091/p2p/${a}`, plain(a)].join('\n'), 'https:')).toEqual({ error: 'insecure' });
		expect(relayIn(`/ip4/192.0.2.7/tcp/9091/p2p/${a}`, 'https:')).toEqual({ error: 'notWebSocket' });
		expect(relayIn('/dns4/relay.example.org/tcp/443/tls/ws', 'https:')).toEqual({ error: 'noPeerId' });
	});
});

describe('ownRelays and saveOwnRelays', () => {
	it('reads back what was saved', () => {
		const storage = storageOf();
		const relays = [{ id: a, addresses: [secure(a)] }, { id: b, addresses: [secure(b)] }];
		saveOwnRelays(relays, storage);
		expect(ownRelays(storage, 'https:')).toEqual(relays);
	});

	it('is empty without a list, and with one that cannot be read', () => {
		expect(ownRelays(storageOf(), 'https:')).toEqual([]);
		expect(ownRelays(storageOf('not json'), 'https:')).toEqual([]);
		expect(ownRelays(storageOf('{"id":"x"}'), 'https:')).toEqual([]);
		expect(ownRelays(undefined, 'https:')).toEqual([]);
	});

	it('leaves out what a browser may not dial, whoever wrote it into the storage', () => {
		const kept = JSON.stringify([
			{ id: a, addresses: [plain(a)] },
			{ id: b, addresses: [secure(a)] },
			{ id: c, addresses: 'no list' },
			null,
			{ id: d, addresses: [secure(d), `/ip4/192.0.2.7/tcp/9091/p2p/${d}`] },
			{ id: d, addresses: [secure(d, 'again.example.org')] }
		]);
		expect(ownRelays(storageOf(kept), 'https:')).toEqual([{ id: d, addresses: [secure(d)] }]);
	});

	it('keeps to the maximum', () => {
		const ids = [a, b, c, d];
		expect(ids.length).toBeGreaterThan(MAX_OWN_RELAYS);
		const kept = JSON.stringify(ids.map((id) => ({ id, addresses: [secure(id)] })));
		expect(ownRelays(storageOf(kept), 'https:').map((relay) => relay.id)).toEqual(ids.slice(0, MAX_OWN_RELAYS));
	});

	it('removes the key with the last relay', () => {
		const storage = storageOf();
		saveOwnRelays([{ id: a, addresses: [secure(a)] }], storage);
		expect(storage.getItem(OWN_RELAYS_KEY)).not.toBeNull();
		saveOwnRelays([], storage);
		expect(storage.getItem(OWN_RELAYS_KEY)).toBeNull();
	});
});

describe('the list', () => {
	const first = { id: a, addresses: [secure(a)] };
	const second = { id: b, addresses: [secure(b)] };

	it('takes a new relay at the end, and new addresses of a relay in its place', () => {
		expect(withRelay([first], second)).toEqual([first, second]);
		const moved = { id: a, addresses: [secure(a, 'new.example.org')] };
		expect(withRelay([first, second], moved)).toEqual([moved, second]);
	});

	it('gives up a relay by its id', () => {
		expect(withoutRelay([first, second], a)).toEqual([second]);
		expect(withoutRelay([first], b)).toEqual([first]);
	});

	it('has room until the maximum, and always for a relay it holds', () => {
		const full = [a, b, c].map((id) => ({ id, addresses: [secure(id)] }));
		expect(full.length).toBe(MAX_OWN_RELAYS);
		expect(hasRoomFor([first], b)).toBe(true);
		expect(hasRoomFor(full, d)).toBe(false);
		expect(hasRoomFor(full, a)).toBe(true);
	});

	it('gives all addresses, and the configured relays without one entered as our own', () => {
		expect(addressesOf([first, { id: b, addresses: [secure(b), plain(b)] }])).toEqual([secure(a), secure(b), plain(b)]);
		expect(withoutOwn([plain(a), secure(c)], [first])).toEqual([secure(c)]);
		expect(withoutOwn([plain(a)], [])).toEqual([plain(a)]);
	});
});
