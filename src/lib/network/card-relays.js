/**
 * The relays a card names (#228, step 2): our own card says which relays we entered
 * (own-relays.js), so that our other devices use them too, and our contacts' apps find us and
 * our address book there. A contact's card says the same of theirs.
 *
 * Our card goes into every contact's book whole in this respect, whatever their circle shows
 * (card/circles.js cardForCircle keeps what the app needs to work), sealed to that book's
 * owner: only our contacts learn our relays. The field is `relays: [{ id, addresses }]`; a
 * card that never said anything about relays has none, a card whose owner gave up the last one
 * has an empty list.
 *
 * - `relaysOfCard`: what a card names, read through the rule for an address somebody pasted
 *   (own-relays.js relayIn): whoever wrote the card, nothing else than a WebSocket address a
 *   browser may dial comes out, from an https page an encrypted one.
 * - `withRelays`: our card with our relays, or null when it says so already.
 * - `relaysToAdopt`: on a device of ours, what our own card says when it differs from the
 *   device's list: another device of ours entered or removed a relay.
 * - `contactRelays`: the relays our contacts' cards name, each once, as far as we dial them.
 *
 * Pure rules, without app state (card-relays.spec.js).
 */
import { MAX_OWN_RELAYS, relayIn } from './own-relays.js';

/** how many relays of contacts a device dials: the ones named by most contacts first */
export const MAX_CONTACT_RELAYS = 8;
/** the peer store tag of a relay a contact's card names (config.js RELAY_TAGS) */
export const CONTACT_RELAY_TAG = 'contact-relay';

/** @typedef {import('./own-relays.js').OwnRelay} OwnRelay */

/** whether a card says anything about relays, be it that there is none */
export const namesRelays = (card) => Array.isArray(card?.relays);

/**
 * The relays a card names: well-formed ones only, each once, MAX_OWN_RELAYS at most.
 *
 * @param {Record<string, any> | undefined} card
 * @param {string} [pageProtocol]
 * @returns {OwnRelay[]}
 */
export function relaysOfCard(card, pageProtocol) {
	/** @type {OwnRelay[]} */
	const relays = [];
	for (const entry of Array.isArray(card?.relays) ? card.relays : []) {
		if (relays.length >= MAX_OWN_RELAYS) break;
		if (typeof entry?.id !== 'string' || !Array.isArray(entry.addresses)) continue;
		const result = relayIn(entry.addresses.filter((address) => typeof address === 'string').join('\n'), pageProtocol);
		if (!('relay' in result) || result.relay.id !== entry.id) continue;
		if (!relays.some((relay) => relay.id === result.relay.id)) relays.push(result.relay);
	}
	return relays;
}

/** whether two lists name the same relays at the same addresses, in the same order */
export function sameRelays(/** @type {OwnRelay[]} */ a, /** @type {OwnRelay[]} */ b) {
	return JSON.stringify(a.map(({ id, addresses }) => [id, addresses])) === JSON.stringify(b.map(({ id, addresses }) => [id, addresses]));
}

/**
 * Our own card naming `relays`, or null when nothing is to be written: the card names them
 * already, or it never named any and there is none.
 *
 * @param {Record<string, any>} card our own card
 * @param {OwnRelay[]} relays the device's list
 * @param {string} [pageProtocol]
 */
export function withRelays(card, relays, pageProtocol) {
	if (!namesRelays(card) && relays.length === 0) return null;
	if (namesRelays(card) && sameRelays(relaysOfCard(card, pageProtocol), relays)) return null;
	return { ...card, relays: relays.map(({ id, addresses }) => ({ id, addresses })) };
}

/**
 * What this device takes from our own card: its relays when the card names some other than
 * the device's list, undefined when there is nothing to take (the card says nothing about
 * relays, or the same). A relay is entered or removed on one device, which writes the card at
 * once; wherever the two differ afterwards, the card is the newer.
 *
 * @param {Record<string, any> | undefined} card our own card
 * @param {OwnRelay[]} relays the device's list
 * @param {string} [pageProtocol]
 * @returns {OwnRelay[] | undefined}
 */
export function relaysToAdopt(card, relays, pageProtocol) {
	if (!namesRelays(card)) return undefined;
	const named = relaysOfCard(card, pageProtocol);
	return sameRelays(named, relays) ? undefined : named;
}

/**
 * The relays our contacts' cards name, each once with the contacts who name it: the ones
 * most contacts name first, MAX_CONTACT_RELAYS at most. Not our own cards', and none of
 * `known`, the relays this device uses anyway.
 *
 * A relay named by a card that `waiting` says we still wait for comes before all others: the
 * placeholder of somebody whose code we just read names the relay of that code (#234), and
 * without it their card may never arrive, while a contact's card is here already. Such a
 * relay is marked `awaited`: this device takes a place on it, so that their answer reaches
 * us through their own relay (p2p-operations.js followContactRelays).
 *
 * @param {Array<Record<string, any>>} cards the cards of our address book
 * @param {{ me?: string, known?: Iterable<string>, max?: number, pageProtocol?: string, waiting?: (card: Record<string, any>) => boolean }} [options]
 * @returns {Array<OwnRelay & { contacts: string[], awaited?: true }>}
 */
export function contactRelays(cards, { me, known = [], max = MAX_CONTACT_RELAYS, pageProtocol, waiting = () => false } = {}) {
	const skip = new Set(known);
	/** @type {Map<string, OwnRelay & { contacts: string[] }>} */
	const relays = new Map();
	const awaited = new Set();
	for (const card of cards ?? []) {
		if (typeof card?.owner !== 'string' || card.owner === me) continue;
		for (const relay of relaysOfCard(card, pageProtocol)) {
			if (skip.has(relay.id)) continue;
			const kept = relays.get(relay.id) ?? { ...relay, contacts: [] };
			if (!kept.contacts.includes(card.owner)) kept.contacts.push(card.owner);
			relays.set(relay.id, kept);
			if (waiting(card)) awaited.add(relay.id);
		}
	}
	// a stable order: the ones we wait on first, then most contacts first, then by id
	return [...relays.values()]
		.map((relay) => (awaited.has(relay.id) ? { ...relay, awaited: /** @type {const} */ (true) } : relay))
		.sort((a, b) => Number(awaited.has(b.id)) - Number(awaited.has(a.id)) || b.contacts.length - a.contacts.length || (a.id < b.id ? -1 : 1))
		.slice(0, max);
}
