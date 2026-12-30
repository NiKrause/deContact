import { afterEach, describe, expect, it, vi } from 'vitest';
import { persistentPeerStore } from '@libp2p/peer-store';
import { MemoryDatastore } from 'datastore-core';
import { generateKeyPair } from '@libp2p/crypto/keys';
import { peerIdFromPrivateKey } from '@libp2p/peer-id';
import { multiaddr } from '@multiformats/multiaddr';
import { PEER_STORE, createRelayBook, forgetPeersOfEarlierStarts, relaysOf, tagsToKeep, tellRelay, tellRelays } from './relay-book.js';

// libp2p's peer store, the real one, as deContact keeps it across starts: an address counts for
// an hour after it was first seen, and entering it again does not make it new. Made-up relays.

const HOUR = 60 * 60 * 1000;
const quiet = () => Object.assign(() => {}, { error: () => {}, trace: () => {}, enabled: false });
const events = { safeDispatchEvent: () => true, dispatchEvent: () => true };

async function peer() {
	return peerIdFromPrivateKey(await generateKeyPair('Ed25519'));
}

/** a peer store on `datastore`, as libp2p makes one at each start; `init`: its settings */
async function startOn(datastore, init = {}) {
	return persistentPeerStore({ peerId: await peer(), datastore, events, logger: { forComponent: quiet } }, init);
}

afterEach(() => vi.useRealTimers());

describe("libp2p's peer store, as deContact met it", () => {
	it('an address seen more than an hour ago is gone, and entering it again does not bring it back', async () => {
		vi.useFakeTimers({ toFake: ['Date'] });
		const datastore = new MemoryDatastore();
		const relay = await peer();
		const address = multiaddr(`/dns4/relay.example.com/tcp/443/wss/p2p/${relay}`);
		await (await startOn(datastore)).merge(relay, { multiaddrs: [address] });
		vi.setSystemTime(Date.now() + 2 * HOUR);
		const later = await startOn(datastore);
		await later.merge(relay, { multiaddrs: [address], tags: { 'aleph-bootstrap': { value: 50 } } });
		expect((await later.get(relay)).addresses).toEqual([]);
	});

	it('a record not changed for more than six hours is gone, and with it the tag that said it is a relay', async () => {
		vi.useFakeTimers({ toFake: ['Date'] });
		const relay = await peer();
		const peerStore = await startOn(new MemoryDatastore());
		await peerStore.merge(relay, { multiaddrs: [multiaddr(`/dns4/relay.example.com/tcp/443/wss/p2p/${relay}`)], tags: { 'aleph-bootstrap': { value: 50 } } });
		vi.setSystemTime(Date.now() + 5 * HOUR);
		expect((await peerStore.all()).map(({ tags }) => [...tags.keys()])).toEqual([['aleph-bootstrap']]);
		// the app stayed open: the same peer store, seven hours after the record was written
		vi.setSystemTime(Date.now() + 2 * HOUR);
		expect(await peerStore.all()).toEqual([]);
		await expect(peerStore.get(relay)).rejects.toThrow();
	});

	it('with the age deContact gives it, the record stays, tag and all, and the relay book brings its addresses back', async () => {
		vi.useFakeTimers({ toFake: ['Date'] });
		const relay = await peer();
		const address = `/dns4/relay.example.com/tcp/443/wss/p2p/${relay}`;
		const peerStore = await startOn(new MemoryDatastore(), PEER_STORE);
		await peerStore.merge(relay, { multiaddrs: [multiaddr(address)], tags: { 'aleph-bootstrap': { value: 50 } } });
		vi.setSystemTime(Date.now() + 7 * HOUR);
		const [kept] = await peerStore.all();
		expect(kept.id.toString()).toBe(relay.toString());
		expect([...kept.tags.keys()]).toEqual(['aleph-bootstrap']);
		// its address is older than an hour, as after any hour: the relay book enters it again
		expect(kept.addresses).toEqual([]);
		const book = new Map();
		tellRelay(relay.toString(), [address], book);
		expect(await createRelayBook({ peerStore }, { book }).keepDialable(relay.toString())).toBe(true);
		const renewed = await peerStore.get(relay);
		expect(renewed.addresses.map(({ multiaddr: ma }) => ma.toString())).toEqual(['/dns4/relay.example.com/tcp/443/wss']);
		expect([...renewed.tags.keys()]).toEqual(['aleph-bootstrap']);
	});
});

describe('the relay book', () => {
	it('makes a relay record whose addresses the peer store no longer gives new, with its tags', async () => {
		vi.useFakeTimers({ toFake: ['Date'] });
		const datastore = new MemoryDatastore();
		const relay = await peer();
		const address = `/dns4/relay.example.com/tcp/443/wss/p2p/${relay}`;
		await (await startOn(datastore)).merge(relay, { multiaddrs: [multiaddr(address)] });
		vi.setSystemTime(Date.now() + 2 * HOUR);
		const peerStore = await startOn(datastore);
		await peerStore.merge(relay, { multiaddrs: [multiaddr(address)], tags: { 'aleph-bootstrap': { value: 50 }, bootstrap: { value: 50, ttl: 60_000 } } });

		const book = new Map();
		tellRelay(relay.toString(), [address], book);
		const relays = createRelayBook({ peerStore }, { book });
		expect(await relays.keepDialable(relay.toString())).toBe(true);
		const renewed = await peerStore.get(relay);
		// the peer store keeps an address without its /p2p/<id>
		expect(renewed.addresses.map(({ multiaddr: ma }) => ma.toString())).toEqual(['/dns4/relay.example.com/tcp/443/wss']);
		expect([...renewed.tags.keys()].sort()).toEqual(['aleph-bootstrap', 'bootstrap']);
		// a record that gives all addresses is left alone
		expect(await relays.keepDialable(relay.toString())).toBe(false);
	});

	it('a relay it was not told of is left as it is', async () => {
		const peerStore = await startOn(new MemoryDatastore());
		expect(await createRelayBook({ peerStore }, { book: new Map() }).keepDialable((await peer()).toString())).toBe(false);
	});

	it("the addresses of the package's records: the browser ones, else all, public and secure", () => {
		const book = new Map();
		const a = '12D3KooWRelayExampleOrgAaaaaaaaaaaaaaaaaaaaaaaaR1ay';
		const b = '12D3KooWRelayExampleOrgBbbbbbbbbbbbbbbbbbbbbbbbR2ay';
		tellRelays(
			[
				{
					content: {
						peerId: a,
						multiaddrs: [`/ip4/203.0.113.7/tcp/4001/p2p/${a}`],
						browserMultiaddrs: [`/dns4/relay.example.com/tcp/443/wss/p2p/${a}`, `/ip4/10.0.0.1/tcp/443/wss/p2p/${a}`]
					}
				},
				{
					content: {
						peerId: b,
						multiaddrs: [`/dns4/other.example.com/tcp/443/tls/ws/p2p/${b}`, `/dns4/other.example.com/tcp/80/ws/p2p/${b}`]
					}
				},
				{ content: {} }
			],
			book
		);
		expect(book).toEqual(
			new Map([
				[a, [`/dns4/relay.example.com/tcp/443/wss/p2p/${a}`]],
				[b, [`/dns4/other.example.com/tcp/443/tls/ws/p2p/${b}`]]
			])
		);
	});
});

describe('relaysOf', () => {
	it('groups a list of addresses by relay, leaving out the ones without a peer id', () => {
		expect(relaysOf(['/ip4/127.0.0.1/tcp/1/ws/p2p/A', '/ip4/127.0.0.1/tcp/2/ws/p2p/A', '/ip4/127.0.0.1/tcp/3/ws/p2p/B', '/ip4/127.0.0.1/tcp/4/ws'])).toEqual(
			new Map([
				['A', ['/ip4/127.0.0.1/tcp/1/ws/p2p/A', '/ip4/127.0.0.1/tcp/2/ws/p2p/A']],
				['B', ['/ip4/127.0.0.1/tcp/3/ws/p2p/B']]
			])
		);
	});
});

describe('tagsToKeep', () => {
	it('keeps each tag with what is left of its time to live, and drops the ones run out', () => {
		const now = 1_000_000;
		expect(
			tagsToKeep(
				new Map([
					['aleph-bootstrap', { value: 50 }],
					['bootstrap', { value: 50, expiry: BigInt(now + 30_000) }],
					['old', { value: 1, expiry: BigInt(now - 1) }]
				]),
				now
			)
		).toEqual({ 'aleph-bootstrap': { value: 50 }, bootstrap: { value: 50, ttl: 30_000 } });
	});
});

describe('forgetPeersOfEarlierStarts', () => {
	it('deletes the peer records and nothing else', async () => {
		const datastore = new MemoryDatastore();
		const peerStore = await startOn(datastore);
		await peerStore.merge(await peer(), { multiaddrs: [multiaddr('/dns4/relay.example.com/tcp/443/wss')] });
		await peerStore.merge(await peer(), { multiaddrs: [multiaddr('/dns4/other.example.com/tcp/443/wss')] });
		// another key of libp2p's datastore (MemoryDatastore reads a key by its toString)
		const other = { toString: () => '/pkcs8/self' };
		await datastore.put(/** @type {any} */ (other), new Uint8Array([1]));
		expect(await forgetPeersOfEarlierStarts(datastore)).toBe(2);
		expect(await peerStore.all()).toEqual([]);
		expect(await datastore.has(/** @type {any} */ (other))).toBe(true);
	});
});
