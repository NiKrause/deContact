import { multiaddr } from '@multiformats/multiaddr';
import { peerIdFromString } from '@libp2p/peer-id';
import { filterPublicMultiaddrs } from '@le-space/aleph-bootstrap';

/**
 * The relays whose addresses we were told, and libp2p's record of them kept dialable.
 *
 * libp2p keeps its peer store in the datastore, which is IndexedDB here. An address in it counts
 * for an hour after it was first seen (@libp2p/peer-store's MAX_ADDRESS_AGE), and entering the
 * same address again keeps that first time, so it never counts again. A record is dropped only
 * after six hours without a change (MAX_PEER_AGE), and every start changes it. So a relay seen
 * more than an hour ago, in an app opened again within six hours, had no address left: every dial
 * by its peer id failed with "NoValidAddressesError", ours, @libp2p/bootstrap's and
 * @le-space/aleph-bootstrap's, although Aleph or the configured list named the relay at every
 * start. In an app that stays open, the same happens an hour after a relay was first seen, once
 * it has to be dialled again.
 *
 * - forgetPeersOfEarlierStarts: before libp2p starts, the peer records of earlier starts go.
 *   Relays come from Aleph (and the package's own list of them in localStorage) and the
 *   configured list at every start, other browsers from pubsub discovery and the cards' devices;
 *   what the peer store kept from before only hid addresses.
 * - tellRelays / tellRelay: the relays' addresses, as @le-space/aleph-bootstrap remembered or
 *   found them (relay-search.js observeAleph hands its records over), as it announced them, and
 *   from the configured list. In memory.
 * - createRelayBook: for peer-connectivity.js. Before it dials a relay it lost (by its peer id,
 *   as bootstrap and Aleph discovery do: with a dial by address beside theirs, the relay did
 *   not take a new address book in tests/Passkeys.spec.js), the relay's record is made new when the peer store does not give all its
 *   addresses: deleted and entered again, with the tags it had. An announcement from Aleph does
 *   the same at once.
 * - PEER_STORE: the peer store's settings (config.js). After the six hours the record went, at
 *   its next read, and with it the tags by which the app knows its relays (config.js RELAY_TAGS).
 *   A device that slept through a night, or an app left open without a network, came back to
 *   connections that were gone and to no relay it could dial again: it noted nothing, dialled
 *   nothing and stayed without a peer until it was reloaded (tests/Reconnect.spec.js). The
 *   records of earlier starts go at each start (forgetPeersOfEarlierStarts), so with a year a
 *   record lives as long as the app runs.
 */

/** for libp2p's `peerStore`: no record is dropped for its age while the app runs */
export const PEER_STORE = Object.freeze({ maxPeerAge: 365 * 24 * 60 * 60 * 1000 });

/** relay peer id → its addresses, each ending in /p2p/<id> */
const told = new Map();

/**
 * @param {string} id the relay's peer id
 * @param {Array<{ toString(): string }>} addresses
 */
export function tellRelay(id, addresses, book = told) {
	const full = [];
	for (const address of addresses) {
		try {
			full.push(withPeerId(multiaddr(address.toString()), id).toString());
		} catch {
			// not a multiaddr: left out
		}
	}
	if (full.length > 0) book.set(id, [...new Set(full)]);
}

/**
 * The relays of @le-space/aleph-bootstrap's records, with the addresses it dials in a browser:
 * the browser addresses a record names, else all of them, public and over a secure WebSocket,
 * WebTransport or WebRTC Direct (as its relayBootstrapPostsToMultiaddrs).
 *
 * @param {Array<{ content?: { peerId?: string, multiaddrs?: string[], browserMultiaddrs?: string[] } }>} records
 */
export function tellRelays(records, book = told) {
	for (const record of records ?? []) {
		const content = record?.content;
		if (!content?.peerId) continue;
		const candidates = content.browserMultiaddrs?.length ? content.browserMultiaddrs : (content.multiaddrs ?? []);
		tellRelay(content.peerId, filterPublicMultiaddrs(candidates, { browserDialableOnly: true }), book);
	}
}

/**
 * The relays of a list of multiaddrs (the configured ones), by peer id; addresses without one
 * are left out.
 *
 * @param {string[]} addresses
 * @returns {Map<string, string[]>}
 */
export function relaysOf(addresses) {
	const relays = new Map();
	for (const address of addresses) {
		const id = address.split('/p2p/').at(-1);
		if (!id || id === address || id.includes('/')) continue;
		relays.set(id, [...(relays.get(id) ?? []), address]);
	}
	return relays;
}

/**
 * Deletes the peer records of earlier starts from libp2p's datastore, before libp2p starts.
 *
 * @param {{ open?: () => Promise<void>, queryKeys: (query: { prefix: string }) => AsyncIterable<any>, delete: (key: any) => Promise<void> }} datastore
 * @returns {Promise<number>} how many went
 */
export async function forgetPeersOfEarlierStarts(datastore) {
	await datastore.open?.();
	const keys = [];
	for await (const key of datastore.queryKeys({ prefix: '/peers/' })) keys.push(key);
	for (const key of keys) await datastore.delete(key);
	return keys.length;
}

/**
 * @param {Pick<import('libp2p').Libp2p, 'peerStore'>} libp2p
 * @param {{ now?: () => number, book?: Map<string, string[]> }} [options]
 */
export function createRelayBook(libp2p, { now = Date.now, book = told } = {}) {
	/**
	 * Makes the record of a relay we were told of new when the peer store does not give all its
	 * addresses.
	 *
	 * @param {string} id
	 * @returns {Promise<boolean>} whether the record was made new
	 */
	async function keepDialable(id) {
		const wanted = book.get(id);
		if (!wanted) return false;
		const peerId = peerIdFromString(id);
		const stored = await libp2p.peerStore.get(peerId).catch(() => undefined);
		const readable = new Set((stored?.addresses ?? []).map(({ multiaddr: address }) => withPeerId(address, id).toString()));
		if (wanted.every((address) => readable.has(address))) return false;
		const tags = tagsToKeep(stored?.tags, now());
		if (stored) await libp2p.peerStore.delete(peerId);
		await libp2p.peerStore.merge(peerId, { multiaddrs: wanted.map((address) => multiaddr(address)), tags });
		return true;
	}

	return {
		keepDialable
	};
}

/**
 * @param {import('@multiformats/multiaddr').Multiaddr} address
 * @param {string} id
 */
function withPeerId(address, id) {
	return address.toString().endsWith(`/p2p/${id}`) ? address : address.encapsulate(`/p2p/${id}`);
}

/**
 * A record's tags as `merge` takes them, with what is left of each one's time to live.
 *
 * @param {Map<string, { value: number, expiry?: bigint }> | undefined} tags
 * @param {number} now
 */
export function tagsToKeep(tags, now) {
	/** @type {Record<string, { value: number, ttl?: number }>} */
	const kept = {};
	for (const [name, tag] of tags ?? []) {
		if (tag.expiry == null) {
			kept[name] = { value: tag.value };
			continue;
		}
		const left = Number(tag.expiry - BigInt(now));
		if (left > 0) kept[name] = { value: tag.value, ttl: left };
	}
	return kept;
}
