/**
 * Connected apps (docs/connected-apps.md): the provider of `contacts` while the address book is
 * open, and what Settings and the pairing dialog show of it.
 *
 * - `connectedApps`: the apps paired with this address book on this device (their grants).
 * - `pairingRequests`: apps that asked to connect and wait for the person: the dialog asks for
 *   the code the app shows, and which of the scopes it asks for to grant. An in-band request
 *   waits two minutes, one by invitation until the invitation runs out. An app that connects
 *   again gets a new grant in place of its old one (@le-space/ucep replaces it).
 * - `pairingWindow`: until when apps may ask without an invitation (ms since 1970, 0: closed).
 * - `templateQuestions`: form templates an app asked for that the person has not added: the
 *   dialog asks whether to add each (form-link-requests.js, TemplateQuestion.svelte).
 */
import { get, writable } from 'svelte/store';
import { encodeProviderLink } from '@le-space/ucep';
import { createContactsProvider } from './contacts-provider.js';
import { createFormLinkRequests } from './form-link-requests.js';
import { EXTENSION_ID, SCOPES } from './contacts-cards.js';
import { relaysOf } from './contacts-mailbox.js';

/** how long an invitation link works, and how long the window for a code stays open */
export const INVITATION_SECONDS = 10 * 60;
export const WINDOW_MS = 2 * 60_000;
/** how many of this device's relayed addresses an invitation names: enough, and a QR code that scans */
const INVITATION_ADDRS = 2;

/** @type {import('svelte/store').Writable<any[]>} */
export const connectedApps = writable([]);
/** @type {import('svelte/store').Writable<{ mode: 'invitation' | 'in-band', id: string, peerId: string, label: string, did: string, scopes: string[], until: number }[]>} */
export const pairingRequests = writable([]);
export const pairingWindow = writable(0);
/** @type {import('svelte/store').Writable<import('./form-link-requests.js').TemplateQuestion[]>} */
export const templateQuestions = writable([]);

/** @type {{ provider: any, tidy: () => Promise<void>, libp2p: any, timer: any, expiries: Map<string, number>, formLinks?: ReturnType<typeof createFormLinkRequests>, mailboxes?: { read: () => Promise<void>, stop: () => Promise<void> } } | undefined} */
let running;

const label = (text) => (typeof text === 'string' ? text.slice(0, 64) : '');

async function showApps() {
	connectedApps.set(running ? await running.provider.grants() : []);
}

/** the apps anew, e.g. when Settings shows them: when each was last used changes with every call */
export const refreshConnectedApps = () => showApps();

/** requests whose time ran out leave the dialog; a window that ran out closes */
function tick() {
	const now = Date.now();
	pairingRequests.update((requests) => requests.filter((request) => request.until > now));
	if (get(pairingWindow) && get(pairingWindow) <= now) pairingWindow.set(0);
	void running?.tidy();
}

/**
 * Start the provider for the identity just opened; the one of an earlier identity stops.
 *
 * @param {{ libp2p: any, name: string, signer: any, cards: () => any[], storage: Pick<Storage, 'getItem' | 'setItem'>,
 *   forms?: Omit<Parameters<typeof createFormLinkRequests>[0], 'ask' | 'lapse'>,
 *   addCard?: (entries: any, app: { label: string, at: number }) => Promise<string>,
 *   mailboxes?: { open: (name: string) => Promise<any>, fresh?: (db: any) => Promise<unknown> } }} init
 *   forms: the form templates and links of this identity, for `form-link`; addCard: puts a card
 *   an app added into the book, for `add`; mailboxes: opens the mailbox of an app's grant, for
 *   `mailbox` and the cards that wait in it (p2p-operations.js)
 */
export async function startConnectedApps({
	libp2p,
	name,
	signer,
	cards,
	storage,
	forms,
	addCard,
	mailboxes
}) {
	await stopConnectedApps();
	const formLinks = forms
		? createFormLinkRequests({
				...forms,
				ask: (question) =>
					templateQuestions.update((questions) => [
						...questions.filter((it) => it.id !== question.id),
						{ ...question, app: label(question.app) }
					]),
				lapse: (id) =>
					templateQuestions.update((questions) => questions.filter((it) => it.id !== id))
			})
		: undefined;
	const made = createContactsProvider({
		libp2p,
		name,
		signer,
		cards,
		storage,
		formLinks,
		addCard,
		...(mailboxes
			? {
					mailboxes: {
						...mailboxes,
						// where an app reaches the relays this device keeps a place on now
						relays: () => relaysOf(libp2p.getMultiaddrs().map(String))
					}
				}
			: {})
	});
	const expiries = new Map();
	made.provider.events.addEventListener('pairing:pending', (/** @type {any} */ event) => {
		// the code the app shows stays with the provider, which compares what the person types
		const request = { ...event.detail };
		delete request.sas;
		const until =
			request.mode === 'invitation'
				? (expiries.get(request.id) ?? Date.now() + INVITATION_SECONDS * 1000)
				: Date.now() + WINDOW_MS;
		pairingRequests.update((requests) => [
			...requests.filter((it) => it.id !== request.id),
			{ ...request, label: label(request.label), until }
		]);
	});
	made.provider.events.addEventListener('pairing:granted', (/** @type {any} */ event) => {
		// an app that connected again: its new grant took the old one's place, and what was kept
		// for the old one (the templates it was asked about) goes with it
		const grant = event.detail;
		for (const old of get(connectedApps)) {
			if (old.consumerPeerId === grant?.consumerPeerId && old.grantId !== grant?.grantId) {
				formLinks?.forget(old.grantId);
			}
		}
		// the old grant's mailbox is no longer read: the new grant gets one of its own
		void made.mailboxes?.read();
		void showApps();
	});
	made.provider.events.addEventListener('grant:revoked', (/** @type {any} */ event) => {
		if (event.detail?.grantId) formLinks?.forget(event.detail.grantId);
		void made.mailboxes?.read();
		void showApps();
	});
	await made.tidy();
	await made.provider.start();
	running = { ...made, libp2p, timer: setInterval(tick, 5_000), expiries, formLinks };
	await showApps();
	// what the apps left in their mailboxes while the address book was closed
	void made.mailboxes?.read();
}

export async function stopConnectedApps() {
	const was = running;
	running = undefined;
	if (!was) return;
	clearInterval(was.timer);
	was.formLinks?.stop();
	await was.mailboxes?.stop();
	templateQuestions.set([]);
	await was.provider.stop();
	connectedApps.set([]);
	pairingRequests.set([]);
	pairingWindow.set(0);
}

/** this device's addresses through a relay, which another app can dial */
function relayedAddrs() {
	if (!running) return [];
	const self = running.libp2p.peerId.toString();
	return (
		running.libp2p
			.getMultiaddrs()
			.map(String)
			// through a relay, not WebRTC: what any app can dial
			.filter((addr) => addr.endsWith(`/p2p-circuit/p2p/${self}`))
			.slice(0, INVITATION_ADDRS)
	);
}

/**
 * An invitation for one app: its `web+ucep:` link, which the app takes as text or QR code.
 * @returns {Promise<{ uri: string, expiresAt: number }>} expiresAt: ms since 1970
 */
export async function inviteApp() {
	if (!running) throw new Error('connected apps are not running');
	const addrs = relayedAddrs();
	const { invitationId, uri, expiresAt } = await running.provider.createInvitation({
		scopes: Object.values(SCOPES),
		ttlSeconds: INVITATION_SECONDS,
		...(addrs.length ? { addrs } : {})
	});
	running.expiries.set(invitationId, expiresAt * 1000);
	return { uri, expiresAt: expiresAt * 1000 };
}

/**
 * Let apps ask without an invitation for two minutes; the link they add this address book by.
 * @returns {{ link: string, until: number }}
 */
export function openPairingWindow() {
	if (!running) throw new Error('connected apps are not running');
	running.provider.openPairingWindow(WINDOW_MS);
	const until = Date.now() + WINDOW_MS;
	pairingWindow.set(until);
	return { link: providerLink(), until };
}

export function closePairingWindow() {
	running?.provider.closePairingWindow();
	pairingWindow.set(0);
}

/** the link another app adds this address book by: its peer id and relayed addresses, no secret */
export function providerLink() {
	if (!running) return '';
	return encodeProviderLink({
		peerId: running.libp2p.peerId.toString(),
		addrs: relayedAddrs(),
		extensionIds: [EXTENSION_ID]
	});
}

/**
 * Connect the app that asked, if the code typed is the one it shows, with the scopes the person
 * left ticked. A wrong code throws (PAIRING_DENIED) and the request stays, for another try.
 *
 * @param {string} id the request's id
 * @param {string} code six digits
 * @param {string[]} [scopes] the scopes to grant, of those the app asked for; all if absent
 */
export async function approvePairing(id, code, scopes) {
	if (!running) throw new Error('connected apps are not running');
	const request = get(pairingRequests).find((it) => it.id === id);
	const asked = request?.scopes ?? [];
	const granted = scopes ? asked.filter((scope) => scopes.includes(scope)) : asked;
	if (scopes && granted.length === 0) throw new Error('grant at least one scope');
	await running.provider.approve(id, {
		code: String(code).replace(/\s+/g, ''),
		// fewer only when the person left some out: the library grants what was asked otherwise
		...(scopes && granted.length < asked.length ? { scopes: granted } : {})
	});
	pairingRequests.update((requests) => requests.filter((it) => it.id !== id));
	// the window closes after the first app connected through it (ucep-auth.md §5.2)
	if (request?.mode === 'in-band') pairingWindow.set(0);
}

/** @param {string} id */
export function declinePairing(id) {
	running?.provider.deny(id);
	pairingRequests.update((requests) => requests.filter((it) => it.id !== id));
}

/**
 * The person's answer to an app's template: added to the templates of this address book, or
 * declined for that app.
 *
 * @param {string} id the question's id
 * @param {boolean} add
 */
export async function answerTemplateQuestion(id, add) {
	templateQuestions.update((questions) => questions.filter((it) => it.id !== id));
	await running?.formLinks?.answer(id, add);
}

/** @param {string} grantId */
export async function disconnectApp(grantId) {
	if (!running) return;
	await running.provider.revoke(grantId);
	await showApps();
}

/**
 * Who uses an app, as the person knows them: themselves, a contact by name, else a short DID.
 *
 * @param {string} did
 * @param {{ me?: string, cards?: any[], you: string }} known
 */
export function whoIs(did, { me, cards = [], you }) {
	if (!did) return '';
	if (did === me) return you;
	const card = cards.find((it) => it?.owner === did && !it.own);
	const name = [card?.firstName, card?.lastName]
		.filter((part) => typeof part === 'string' && part.trim())
		.join(' ');
	return name || shortDid(did);
}

/** did:key:z6Mk…AbCd */
export const shortDid = (did) => (did.length > 24 ? `${did.slice(0, 14)}…${did.slice(-4)}` : did);
