/**
 * Relays of one's own (#228): the ones a person entered in Settings → Network, kept on this
 * device and dialled at every start beside the configured relays and Le Space's.
 *
 * - `relayIn`: the relay in what somebody pasted. A relay prints several addresses (TCP, QUIC,
 *   WebSocket, each for IPv4 and IPv6) and its HTTP page lists them as JSON, so the whole lot
 *   may be pasted: the addresses a browser can dial are taken, the rest left out.
 * - `ownRelays` / `saveOwnRelays`: the list in localStorage, read again through the same rule,
 *   so that nothing else than such an address is ever dialled from it.
 * - `withRelay` / `withoutRelay`: the list after one was entered or removed.
 *
 * What a relay has to be beyond its address (reachable, a relay, keeping address books) is
 * asked of the relay itself before it is saved (p2p-operations.js addOwnRelay).
 */
import { multiaddr } from '@multiformats/multiaddr';
import { peerIdFromString } from '@libp2p/peer-id';
import { isInsecureWebSocketDial } from './dial-policy.js';

/** the peer store tag of a relay of one's own (config.js RELAY_TAGS) */
export const OWN_RELAY_TAG = 'own-relay';
/** localStorage: `[{ id, addresses }]` */
export const OWN_RELAYS_KEY = 'decontact.relays';
/** how many relays a person enters, and how many addresses of each are kept */
export const MAX_OWN_RELAYS = 3;
export const MAX_ADDRESSES = 4;

/** @typedef {{ id: string, addresses: string[] }} OwnRelay */
/** @typedef {'empty' | 'notAddress' | 'noPeerId' | 'notWebSocket' | 'insecure'} AddressError */

const pageProtocolNow = () => (typeof location === 'undefined' ? '' : location.protocol);
const isWebSocket = (address) => /\/(wss?|tls\/ws)(\/|$)/.test(address);
const isSecure = (address) => address.includes('/tls/') || /\/wss(\/|$)/.test(address);

/**
 * One address, as a browser may dial a relay by it: a multiaddr over WebSocket that ends in the
 * relay's peer id; from an https page over a secure WebSocket only (dial-policy.js).
 *
 * @param {string} text
 * @param {string} [pageProtocol]
 * @returns {{ id: string, address: string } | { error: AddressError }}
 */
export function relayAddress(text, pageProtocol = pageProtocolNow()) {
	const address = String(text ?? '').trim();
	if (!address) return { error: 'empty' };
	if (!address.startsWith('/') || address.includes('/p2p-circuit')) return { error: 'notAddress' };
	try {
		multiaddr(address);
	} catch {
		return { error: 'notAddress' };
	}
	const at = address.lastIndexOf('/p2p/');
	const id = at === -1 ? '' : address.slice(at + 5);
	try {
		if (!id || id.includes('/')) return { error: 'noPeerId' };
		peerIdFromString(id);
	} catch {
		return { error: 'noPeerId' };
	}
	if (!isWebSocket(address)) return { error: 'notWebSocket' };
	if (isInsecureWebSocketDial(address, pageProtocol)) return { error: 'insecure' };
	return { id, address };
}

/**
 * The relay in pasted text: the addresses of the first relay a browser can dial, the secure
 * ones first. Without one, what is wrong with the first thing that looks like an address.
 *
 * @param {string} text one address, several lines of them, or JSON that holds them
 * @param {string} [pageProtocol]
 * @returns {{ relay: OwnRelay } | { error: AddressError }}
 */
export function relayIn(text, pageProtocol = pageProtocolNow()) {
	const candidates = String(text ?? '')
		.split(/[\s"',[\]{}]+/)
		.filter((token) => token.startsWith('/') && token.length > 1);
	if (candidates.length === 0) return { error: String(text ?? '').trim() ? 'notAddress' : 'empty' };
	const read = candidates.map((candidate) => relayAddress(candidate, pageProtocol));
	const first = read.find((result) => 'id' in result);
	if (!first || !('id' in first)) {
		// the most telling reason: an address of the right kind that is only not secure, then
		// one that names a relay, then whatever the first one lacks
		const errors = read.map((result) => ('error' in result ? result.error : 'notAddress'));
		const error = /** @type {AddressError[]} */ (['insecure', 'notWebSocket', 'noPeerId']).find((reason) => errors.includes(reason));
		return { error: error ?? errors[0] };
	}
	const addresses = read.flatMap((result) => ('id' in result && result.id === first.id ? [result.address] : []));
	const sorted = [...new Set(addresses)].sort((a, b) => Number(isSecure(b)) - Number(isSecure(a)));
	return { relay: { id: first.id, addresses: sorted.slice(0, MAX_ADDRESSES) } };
}

/**
 * The relays kept on this device. Whatever the storage holds is read again as addresses, so a
 * list written by hand or by an older version dials nothing a browser may not dial.
 *
 * @param {Pick<Storage, 'getItem'> | undefined} [storage]
 * @param {string} [pageProtocol]
 * @returns {OwnRelay[]}
 */
export function ownRelays(storage = globalThis.localStorage, pageProtocol = pageProtocolNow()) {
	let kept;
	try {
		kept = JSON.parse(storage?.getItem(OWN_RELAYS_KEY) ?? '[]');
	} catch {
		return [];
	}
	if (!Array.isArray(kept)) return [];
	/** @type {OwnRelay[]} */
	const relays = [];
	for (const entry of kept) {
		if (relays.length >= MAX_OWN_RELAYS) break;
		const result = relayIn(Array.isArray(entry?.addresses) ? entry.addresses.join('\n') : '', pageProtocol);
		if (!('relay' in result) || result.relay.id !== entry?.id) continue;
		if (!relays.some((relay) => relay.id === result.relay.id)) relays.push(result.relay);
	}
	return relays;
}

/**
 * @param {OwnRelay[]} relays
 * @param {Pick<Storage, 'setItem' | 'removeItem'> | undefined} [storage]
 */
export function saveOwnRelays(relays, storage = globalThis.localStorage) {
	if (relays.length === 0) storage?.removeItem(OWN_RELAYS_KEY);
	else storage?.setItem(OWN_RELAYS_KEY, JSON.stringify(relays.map(({ id, addresses }) => ({ id, addresses }))));
}

/** the list with `relay`: entered again, a relay takes its new addresses and keeps its place */
export function withRelay(/** @type {OwnRelay[]} */ relays, /** @type {OwnRelay} */ relay) {
	return relays.some((kept) => kept.id === relay.id) ? relays.map((kept) => (kept.id === relay.id ? relay : kept)) : [...relays, relay];
}

/** the list without the relay `id` */
export function withoutRelay(/** @type {OwnRelay[]} */ relays, /** @type {string} */ id) {
	return relays.filter((relay) => relay.id !== id);
}

/** whether one more relay may be entered: the list is full, unless `id` is in it already */
export function hasRoomFor(/** @type {OwnRelay[]} */ relays, /** @type {string} */ id) {
	return relays.length < MAX_OWN_RELAYS || relays.some((relay) => relay.id === id);
}

/** all addresses of `relays`, as @libp2p/bootstrap takes them */
export function addressesOf(/** @type {OwnRelay[]} */ relays) {
	return relays.flatMap((relay) => relay.addresses);
}

/**
 * The configured relays without those entered as one's own: such a relay is dialled once, as
 * one's own.
 *
 * @param {string[]} configured multiaddrs ending in /p2p/<id>
 * @param {OwnRelay[]} own
 */
export function withoutOwn(configured, own) {
	const ids = new Set(own.map((relay) => relay.id));
	return configured.filter((address) => !ids.has(address.split('/p2p/').at(-1) ?? ''));
}
