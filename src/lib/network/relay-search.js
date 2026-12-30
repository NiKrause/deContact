import { writable } from 'svelte/store';
import {
	createAlephRelayCache,
	fetchAlephBootstrapPosts,
	filterRelayBootstrapPostsByProfile,
	filterRelayBootstrapPostsByRegistration,
	relayBootstrapTrustMode,
	relayCacheKey,
	selectCurrentRelayBootstrapPosts,
	verifyRelayBootstrapDualKeyContent
} from '@le-space/aleph-bootstrap';

/**
 * What the search for relays did, for the header's toggletip and Settings → Network
 * (RelaySearch.svelte): when a phone finds no relay, it says where it stopped.
 *
 * - **Aleph.** @le-space/aleph-bootstrap asks Aleph for the relays' signed registrations and
 *   remembers what it found (localStorage). It reports none of that, so deContact hands it a
 *   `fetch` and a `cache` that tell (observeAleph): how many relays were remembered from an
 *   earlier start; when Aleph was asked, and which of its hosts; whether it was reached,
 *   answered with an error or answered; what its answer held, step by step as the package sorts it out (all
 *   registrations, the current ones by this device's clock, deContact's own, the ones that
 *   pass the check); and how many relays it kept. The answer is read a second time from a
 *   copy, with the package's own functions; the package's way through it is unchanged.
 * - **Each relay.** What became of it last (peer-connectivity.js, watchRelaySearch): not
 *   reachable and why, connected, a slot reserved or refused and why, no relay service,
 *   disconnected.
 *
 * Only what the app itself did and what came back; error messages as the browser or libp2p
 * gave them. Kept in memory, never stored.
 */

/** the relays named at most: the ones heard of last */
export const MAX_RELAYS = 8;
/** an error message is cut to this length */
const MAX_ERROR = 300;

/**
 * @typedef {{ posts: number, current: number, ours: number, trusted: number, newestAt?: number, checkError?: string }} Funnel
 * @typedef {{ host: string, error?: string, status?: number }} HostFailure
 * @typedef {{ state: 'asking' | 'answered' | 'failed', at: number, host: string, failures?: HostFailure[], funnel?: Funnel, found?: number }} AlephLookup
 *   `host`: asked or heard from last. `failures`: the hosts that did not answer this lookup
 * @typedef {'unreachable' | 'connected' | 'reserved' | 'refused' | 'no-hop' | 'closed'} RelayState
 * @typedef {{ state: RelayState, at: number, error?: string }} RelayNote
 * @typedef {{ remembered?: number, aleph?: AlephLookup, relays: Record<string, RelayNote> }} RelaySearch
 * @typedef {{ kind: 'remembered', count: number }
 *   | { kind: 'aleph-asking', at: number, host: string, page: number }
 *   | { kind: 'aleph-failed', at: number, host: string, error?: string, status?: number }
 *   | { kind: 'aleph-answered', at: number, host: string, page: number, funnel: Funnel }
 *   | { kind: 'aleph-found', count: number }
 *   | { kind: 'relay', peer: string, state: RelayState, at: number, error?: string }} SearchEvent
 */

/** @type {RelaySearch} */
export const NOTHING_YET = { relays: {} };

/** @type {import('svelte/store').Writable<RelaySearch>} */
export const relaySearch = writable(NOTHING_YET);

/** @param {SearchEvent} event */
export function noteRelaySearch(event) {
	relaySearch.update((state) => searchAfter(state, event));
}

/**
 * An error as a person can read it: its name and message, and for libp2p's "all addresses
 * failed" the first reasons inside it; short. A WebSocket that fails hands libp2p a DOM event,
 * not an error: it is named by what sent it and its type (never the address it went to).
 */
export function messageOf(error) {
	const one = (/** @type {any} */ e) => {
		if (e instanceof Error) return e.name && e.name !== 'Error' ? `${e.name}: ${e.message}` : e.message;
		if (e && typeof e === 'object') {
			if (typeof e.message === 'string' && e.message) return e.message;
			if (typeof e.type === 'string') return `${e.target?.constructor?.name ?? 'Event'}: ${e.type} event`;
		}
		return String(e);
	};
	const inner = Array.isArray(error?.errors) ? error.errors.slice(0, 3).map(one) : [];
	const text = inner.length > 0 ? `${one(error)} (${inner.join('; ')})` : one(error);
	return text.length > MAX_ERROR ? `${text.slice(0, MAX_ERROR - 1)}…` : text;
}

/**
 * The search after one more event.
 *
 * @param {RelaySearch} state
 * @param {SearchEvent} event
 * @returns {RelaySearch}
 */
export function searchAfter(state, event) {
	switch (event.kind) {
		case 'remembered':
			return { ...state, remembered: event.count };
		case 'aleph-asking': {
			const { aleph } = state;
			// a further page belongs to the same lookup, and so does the next host; the package
			// asks each host once in a lookup, so one that failed before starts a new one
			const same = aleph && (event.page > 1 || (aleph.state !== 'answered' && !aleph.failures?.some(({ host }) => host === event.host)));
			return { ...state, aleph: { ...(same ? aleph : {}), state: 'asking', at: event.at, host: event.host } };
		}
		case 'aleph-failed': {
			const failure = { host: event.host, ...(event.error ? { error: event.error } : {}), ...(event.status ? { status: event.status } : {}) };
			return {
				...state,
				aleph: { ...state.aleph, state: 'failed', at: event.at, host: event.host, failures: [...(state.aleph?.failures ?? []), failure] }
			};
		}
		case 'aleph-answered': {
			const before = event.page > 1 ? state.aleph?.funnel : undefined;
			return { ...state, aleph: { ...state.aleph, state: 'answered', at: event.at, host: event.host, funnel: before ? sum(before, event.funnel) : event.funnel } };
		}
		case 'aleph-found':
			return state.aleph ? { ...state, aleph: { ...state.aleph, found: event.count } } : state;
		case 'relay': {
			// one more connection to a relay that holds our slot changes nothing
			if (event.state === 'connected' && state.relays[event.peer]?.state === 'reserved') return state;
			const note = { state: event.state, at: event.at, ...(event.error ? { error: event.error } : {}) };
			const relays = Object.entries({ ...state.relays, [event.peer]: note })
				.sort(([, a], [, b]) => b.at - a.at)
				.slice(0, MAX_RELAYS);
			return { ...state, relays: Object.fromEntries(relays) };
		}
		default:
			return state;
	}
}

/** @param {Funnel} a @param {Funnel} b @returns {Funnel} */
function sum(a, b) {
	const newest = Math.max(a.newestAt ?? 0, b.newestAt ?? 0);
	return {
		posts: a.posts + b.posts,
		current: a.current + b.current,
		ours: a.ours + b.ours,
		trusted: a.trusted + b.trusted,
		...(newest > 0 ? { newestAt: newest } : {}),
		...((a.checkError ?? b.checkError) ? { checkError: a.checkError ?? b.checkError } : {})
	};
}

/**
 * What one page of Aleph's answer holds, step by step as @le-space/aleph-bootstrap sorts it out:
 * its registrations; the current ones (at most a day old by this device's clock, one per relay);
 * deContact's own (profile and registration); and the ones that pass the package's check.
 *
 * @param {string} body the answer, as text
 * @param {{ profile?: string, registrationId?: string, now?: number }} options
 * @returns {Promise<Funnel>}
 */
export async function funnelOf(body, { profile, registrationId, now = Date.now() } = {}) {
	const posts = await fetchAlephBootstrapPosts({ fetch: async () => new Response(body, { status: 200 }) });
	const newestAt = Math.max(0, ...posts.map((post) => post.content?.updatedAt ?? 0));
	const current = selectCurrentRelayBootstrapPosts(posts, { now });
	const ours = filterRelayBootstrapPostsByRegistration(filterRelayBootstrapPostsByProfile(current, profile), registrationId);
	/** @type {Funnel} */
	const funnel = { posts: posts.length, current: current.length, ours: ours.length, trusted: 0, ...(newestAt > 0 ? { newestAt } : {}) };
	// the package's check (its filterTrustedRelayBootstrapPosts with its defaults, which it does
	// not export): a registration signed by its poster only counts as it is; one that carries
	// the relay's own proof counts when both signatures hold. Why the first one failed is kept.
	for (const post of ours) {
		try {
			if (relayBootstrapTrustMode(post.content) === 'wallet-signed') {
				funnel.trusted += 1;
				continue;
			}
			const verification = await verifyRelayBootstrapDualKeyContent(post.content);
			if (verification.ok) funnel.trusted += 1;
			else funnel.checkError ??= messageOf(verification.errors.join(' '));
		} catch (error) {
			funnel.checkError ??= messageOf(error);
		}
	}
	return funnel;
}

/**
 * A `fetch` and a `cache` for alephBootstrapDiscovery that tell `record` what the package does
 * with them. The cache is the package's own, under the key it would use itself, so the relays
 * remembered from an earlier start stay.
 *
 * @param {{
 *   profile?: string,
 *   registrationId?: string,
 *   fetch?: typeof fetch,
 *   cache?: ReturnType<typeof createAlephRelayCache>,
 *   now?: () => number,
 *   record?: (event: SearchEvent) => void,
 *   onRecords?: (records: any[]) => void
 * }} options onRecords: the registrations the package remembered or took from Aleph, as it
 *   loads or saves them (relay-book.js keeps their addresses)
 */
export function observeAleph({ profile, registrationId, fetch: fetchImpl, cache, now = Date.now, record = noteRelaySearch, onRecords = () => {} } = {}) {
	const inner = cache ?? createAlephRelayCache({ key: relayCacheKey({ profile, registrationId }) });
	const doFetch = fetchImpl ?? ((input, init) => globalThis.fetch(input, init));

	/** @type {typeof fetch} */
	async function tracedFetch(input, init) {
		const { hostname: host, searchParams } = new URL(String(input));
		const page = Number(searchParams.get('page') ?? 1) || 1;
		// another host answered first and the package ended this request: not a failure
		const superseded = () => init?.signal?.aborted === true && init.signal.reason?.name === 'AbortError';
		record({ kind: 'aleph-asking', at: now(), host, page });
		let response;
		try {
			response = await doFetch(input, init);
		} catch (error) {
			if (!superseded()) record({ kind: 'aleph-failed', at: now(), host, error: messageOf(error) });
			throw error;
		}
		if (!response.ok) {
			record({ kind: 'aleph-failed', at: now(), host, status: response.status });
			return response;
		}
		// read from a copy: the package reads the answer itself
		void response
			.clone()
			.text()
			.then((body) => funnelOf(body, { profile, registrationId, now: now() }))
			.then(
				(funnel) => superseded() || record({ kind: 'aleph-answered', at: now(), host, page, funnel }),
				(error) => superseded() || record({ kind: 'aleph-failed', at: now(), host, error: messageOf(error) })
			);
		return response;
	}

	const observedCache = {
		key: inner.key,
		async load() {
			const records = await inner.load();
			record({ kind: 'remembered', count: records.length });
			onRecords(records);
			return records;
		},
		savedAt: () => inner.savedAt(),
		/** @param {any[]} records what the package kept of Aleph's answer */
		async save(records) {
			await inner.save(records);
			record({ kind: 'aleph-found', count: records.length });
			onRecords(records);
		},
		recordFailure: (/** @type {string} */ peerId) => inner.recordFailure(peerId),
		recordSuccess: (/** @type {string} */ peerId) => inner.recordSuccess(peerId),
		clear: () => inner.clear()
	};

	return { fetch: tracedFetch, cache: observedCache };
}

/**
 * Notes when a relay connects or goes: a peer the peer store tags as a relay (RELAY_TAGS).
 * Why a dial or a reservation failed comes from peer-connectivity.js.
 *
 * @param {import('libp2p').Libp2p} libp2p
 * @param {{ relayTags?: string[], now?: () => number, record?: (event: SearchEvent) => void }} options
 * @returns {() => void} stop
 */
export function watchRelaySearch(libp2p, { relayTags = [], now = Date.now, record = noteRelaySearch } = {}) {
	/** @param {import('@libp2p/interface').PeerId} peerId */
	async function isRelay(peerId) {
		const peer = await libp2p.peerStore.get(peerId).catch(() => null);
		return relayTags.some((tag) => peer?.tags?.has(tag) ?? false);
	}
	/** @param {'connected' | 'closed'} state */
	const listener = (state) => async (/** @type {CustomEvent<any>} */ event) => {
		const connection = event.detail;
		// a relayed circuit through a relay is not that relay's connection
		if (connection.remoteAddr.toString().includes('/p2p-circuit')) return;
		if (!(await isRelay(connection.remotePeer))) return;
		// the relay is still there over another connection
		if (state === 'closed' && libp2p.getConnections(connection.remotePeer).length > 0) return;
		record({ kind: 'relay', peer: connection.remotePeer.toString(), state, at: now() });
	};
	const opened = listener('connected');
	const closed = listener('closed');

	// a slot on a relay shows as our address through it, `/p2p/<relay>/p2p-circuit`, whoever
	// asked for it: noted when it appears. libp2p says that our addresses changed
	// (`self:peer:update`) only when the record it keeps of them did, and after a device slept
	// for hours it does not say that a slot went; the circuit transport says each time
	// (`transport:listening`, `transport:close`). Without those, a slot held again after the
	// pause was not noted, and the relay stayed at "connected".
	let reserved = new Set();
	const ownAddresses = () => {
		const current = reservedVia(libp2p.getMultiaddrs().map(String));
		for (const relay of current) if (!reserved.has(relay)) record({ kind: 'relay', peer: relay, state: 'reserved', at: now() });
		reserved = current;
	};

	libp2p.addEventListener('connection:open', opened);
	libp2p.addEventListener('connection:close', closed);
	libp2p.addEventListener('self:peer:update', ownAddresses);
	libp2p.addEventListener('transport:listening', ownAddresses);
	libp2p.addEventListener('transport:close', ownAddresses);
	ownAddresses();
	return () => {
		libp2p.removeEventListener('connection:open', opened);
		libp2p.removeEventListener('connection:close', closed);
		libp2p.removeEventListener('self:peer:update', ownAddresses);
		libp2p.removeEventListener('transport:listening', ownAddresses);
		libp2p.removeEventListener('transport:close', ownAddresses);
	};
}

/**
 * The relays that hold a slot for us, by our own addresses through them.
 *
 * @param {string[]} addresses
 * @returns {Set<string>}
 */
export function reservedVia(addresses) {
	const relays = new Set();
	for (const address of addresses) {
		const at = address.indexOf('/p2p-circuit');
		if (at === -1) continue;
		const relay = address.slice(0, at).split('/p2p/').at(-1);
		if (relay && !relay.includes('/')) relays.add(relay);
	}
	return relays;
}
