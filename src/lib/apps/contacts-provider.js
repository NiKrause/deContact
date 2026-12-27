/**
 * deContact as the provider of the UCEP extension `contacts` 0.4.0 (Le-Space/ucep-spec,
 * extensions/contacts.md; docs/connected-apps.md): an app the person paired with this address
 * book searches its cards, reads the one its user picks, adds a card its user typed in, and
 * sees which apps the contacts show (#341).
 *
 * - Pairing (ucep-auth.md) with an invitation (a link or QR code this app shows) or in-band (a
 *   window of two minutes, a six-digit code). Either way the person sees the app's name, the
 *   person behind it (a DID the app must bind, DID_REQUIRED otherwise) and what it asks for,
 *   and types the code the app shows: an invitation is confirmed too, never granted at once.
 * - Commands: `help` for anyone; `search`, `get`, `add`, `form-link` and `apps` for a paired app
 *   with their scope. `form-link` makes a one-time link to a form (lib/forms;
 *   form-link-requests.js).
 * - `apps` lists the apps the contacts' cards show, under a scope of its own: `search` and
 *   `get` never tell who uses which app. Our own card is not among them.
 * - `mailbox` (0.3.0) is answered, but no mailbox is kept yet (#317): it says so with
 *   `no-mailbox`, as the spec has it for a provider that cannot keep one at the moment, and
 *   an app adds cards while the address book is open.
 * - `add` always makes a new card, marked with the app: it never merges one into a card the
 *   book holds and never says that a similar one exists, so an app that may add but not search
 *   learns nothing of the book. An id the app already sent answers the card it made then.
 * - The person may grant fewer scopes than an app asks for; pairing the same app again replaces
 *   its grant (@le-space/ucep does), and the ids it sent stay, kept per app, not per grant.
 * - Limits per grant (the spec's SHOULD): 600 searches, 100 cards read, 100 added and 100
 *   calls of `apps` an hour.
 *
 * The provider runs while the address book is open; another app reaches it only then.
 */
import { UcepError, createProvider } from '@le-space/ucep';
import {
	EXTENSION_ID,
	EXTENSION_VERSION,
	SCOPES,
	addArgsOf,
	appsAnswer,
	appsArgsOf,
	contactsCardOf,
	entriesOfAdded,
	formLinkArgsOf,
	getArgsOf,
	isAnswered,
	refKeyOf,
	refOf,
	search,
	searchArgsOf
} from './contacts-cards.js';
import {
	addedKey,
	forgetExpiredInvitations,
	forgetOldAdded,
	grantsKey,
	invitationsKey,
	keyValueIn
} from './app-storage.js';

/** how many searches, cards read, cards added and lists of apps one grant may ask for in an hour */
export const PER_HOUR = Object.freeze({ search: 600, get: 100, add: 100, apps: 100 });
/** what a limit that is reached says besides its code, where the spec names a reason */
const LIMIT_REASONS = Object.freeze({ add: 'too-many-cards', apps: 'too-many-requests' });
const HOUR = 60 * 60_000;

/** what the manifest says of the scopes, in the spec's words */
const SCOPE_DESCRIPTIONS = Object.freeze({
	[SCOPES.search]:
		'Search all cards in your address book, also those of family and friends, by name, organization or city, and see the name, organization and city of up to ten matches at a time.',
	[SCOPES.read]:
		'Read any card in your address book in full: name, organization, title, addresses, e-mail addresses, phone numbers and extra fields.',
	[SCOPES.create]:
		'Add new cards to your address book. It cannot change or remove a card, and every card it adds is marked with its name.',
	[SCOPES.formLink]:
		'Create one-time links to a form, made from a form template you added, through which someone can add their card to your address book.',
	[SCOPES.apps]:
		"See which apps your contacts show you, with your contacts' names, so that your apps can offer to work with theirs."
});

/** @param {string} field @param {string} [reason] */
const invalid = (field, reason) =>
	new UcepError(
		'INVALID_ARGUMENTS',
		reason ? `${field}: ${reason}` : `${field}: not as contacts 0.4.0 has it`,
		{
			data: reason ? { field, reason } : { field }
		}
	);

/**
 * Counts per grant and command within the last hour.
 * @param {() => number} now
 * @param {Record<string, number>} perHour
 */
function hourlyLimits(now, perHour) {
	/** `${grantId} ${command}` -> times @type {Map<string, number[]>} */
	const seen = new Map();
	return {
		/** @param {string} grantId @param {'search' | 'get' | 'add' | 'apps'} command */
		take(grantId, command) {
			const at = now();
			const key = `${grantId} ${command}`;
			const times = (seen.get(key) ?? []).filter((time) => time > at - HOUR);
			if (times.length >= perHour[command]) {
				seen.set(key, times);
				throw new UcepError('RATE_LIMITED', `at most ${perHour[command]} an hour`, {
					data: {
						...(LIMIT_REASONS[command] ? { reason: LIMIT_REASONS[command] } : {}),
						retryAfterMs: times[0] + HOUR - at
					}
				});
			}
			times.push(at);
			seen.set(key, times);
		}
	};
}

/**
 * The commands of `contacts` over the cards of an address book.
 *
 * @param {{
 *   cards: () => any[],
 *   me: () => string | undefined,
 *   refKey: () => Promise<CryptoKey>,
 *   formLinks?: { request: ReturnType<typeof import('./form-link-requests.js').createFormLinkRequests>['request'] },
 *   added?: import('./app-storage.js').KeyValue<any>,
 *   addCard?: (entries: ReturnType<typeof entriesOfAdded>, app: { label: string, at: number }) => Promise<string>,
 *   now?: () => number,
 *   perHour?: Partial<Record<keyof typeof PER_HOUR, number>>
 * }} init cards: the rows of the address book now; me: our DID; formLinks: `form-link`;
 *   added: the ids apps sent with `add`; addCard: puts a card into the book, returns its id.
 *   Without `added` and `addCard`, `add` is not offered. perHour: other limits, for tests
 */
export function contactsCommands({
	cards,
	me,
	refKey,
	formLinks,
	added,
	addCard,
	now = Date.now,
	perHour = {}
}) {
	const limits = hourlyLimits(now, { ...PER_HOUR, ...perHour });
	/** `${peerId} ${id}` -> the `add` still running for it: a card sent twice at once is one card */
	const adding = new Map();
	/** card id -> ref: the HMAC once per card @type {Map<string, string>} */
	const refs = new Map();

	/** the cards another app may see now, each with its ref */
	async function visible() {
		const key = await refKey();
		const out = [];
		for (const card of cards() ?? []) {
			if (!isAnswered(card, me())) continue;
			const id = String(card._id ?? card.id);
			let ref = refs.get(id);
			if (!ref) refs.set(id, (ref = await refOf(key, id)));
			out.push({ card, ref });
		}
		return out;
	}

	return {
		help: {
			description: 'The commands of this address book',
			handler: () => ({
				commands: [
					{
						name: 'help',
						syntax: 'help',
						description: 'The commands of this address book',
						scope: ''
					},
					{
						name: 'search',
						syntax: 'search { query, limit? }',
						description: 'Cards whose name, organization or city begins with the words typed',
						scope: SCOPES.search
					},
					{
						name: 'get',
						syntax: 'get { ref }',
						description: 'One card in full',
						scope: SCOPES.read
					},
					{
						name: 'apps',
						syntax: 'apps { ext?, limit?, after? }',
						description: 'The apps the cards show, with the name of each card',
						scope: SCOPES.apps
					},
					...(added && addCard
						? [
								{
									name: 'add',
									syntax: 'add { id, card }',
									description: 'A new card, marked with the app that added it',
									scope: SCOPES.create
								},
								{
									name: 'mailbox',
									syntax: 'mailbox {}',
									description:
										'The mailbox for cards while the address book is closed: none is kept yet',
									scope: SCOPES.create
								}
							]
						: []),
					...(formLinks
						? [
								{
									name: 'form-link',
									syntax: 'form-link { template, label? }',
									description: 'A one-time link to a form made from a template',
									scope: SCOPES.formLink
								}
							]
						: [])
				]
			})
		},
		search: {
			scope: SCOPES.search,
			description: 'Cards whose name, organization or city begins with the words typed',
			syntax: 'search { query, limit? }',
			/** @param {{ argsJson: any, grant: any }} ctx */
			handler: async ({ argsJson, grant }) => {
				const args = searchArgsOf(argsJson);
				if (!args.ok) throw invalid(args.field);
				limits.take(grant.grantId, 'search');
				return search(await visible(), args.query, args.limit);
			}
		},
		get: {
			scope: SCOPES.read,
			description: 'One card in full',
			syntax: 'get { ref }',
			/** @param {{ argsJson: any, grant: any }} ctx */
			handler: async ({ argsJson, grant }) => {
				const args = getArgsOf(argsJson);
				if (!args.ok) throw invalid(args.field);
				limits.take(grant.grantId, 'get');
				const found = (await visible()).find((it) => it.ref === args.ref);
				// unknown, removed or left out: the same answer, never a hint that it exists
				if (!found) throw invalid('ref', 'unknown-card');
				return contactsCardOf(found.card, found.ref);
			}
		},
		apps: {
			scope: SCOPES.apps,
			description: 'The apps the cards show, with the name of each card',
			syntax: 'apps { ext?, limit?, after? }',
			/** @param {{ argsJson: any, grant: any }} ctx */
			handler: async ({ argsJson, grant }) => {
				const args = appsArgsOf(argsJson);
				if (!args.ok) throw invalid(args.field);
				limits.take(grant.grantId, 'apps');
				// the cards `search` and `get` answer, so never our own: its apps are ours
				const answer = appsAnswer(await visible(), args);
				// the entry it read on from is gone: the app starts again without `after`
				if (!answer) throw invalid('/after');
				return answer;
			}
		},
		...(added && addCard
			? {
					mailbox: {
						scope: SCOPES.create,
						description: 'The mailbox for cards while the address book is closed: none is kept yet',
						syntax: 'mailbox {}',
						handler: async () => {
							// no mailbox yet (#317): the app adds cards while we are open, as the spec says for this answer
							throw new UcepError('UNAVAILABLE', 'no mailbox is kept at the moment', {
								data: { reason: 'no-mailbox' }
							});
						}
					},
					add: {
						scope: SCOPES.create,
						idempotent: true,
						description: 'A new card, marked with the app that added it',
						syntax: 'add { id, card }',
						/** @param {{ argsJson: any, grant: any, peerId: string }} ctx */
						handler: async ({ argsJson, grant, peerId }) => {
							const args = addArgsOf(argsJson);
							if (!args.ok) throw invalid(args.field, args.reason);
							// kept per app (its PeerId), not per grant: pairing again keeps them
							const key = `${peerId} ${args.id}`;
							const running = adding.get(key);
							if (running) return running;
							const answer = (async () => {
								const known = await added.get(key);
								if (known?.ref) return { ref: known.ref };
								limits.take(grant.grantId, 'add');
								const at = now();
								const id = await addCard(entriesOfAdded(args.card), {
									label: String(grant.label ?? ''),
									at
								});
								const ref = await refOf(await refKey(), id);
								await added.set(key, { key, ref, at });
								return { ref };
							})();
							adding.set(key, answer);
							try {
								return await answer;
							} finally {
								adding.delete(key);
							}
						}
					}
				}
			: {}),
		...(formLinks
			? {
					'form-link': {
						scope: SCOPES.formLink,
						idempotent: true,
						description: 'A one-time link to a form made from a template',
						syntax: 'form-link { template, label? }',
						/** @param {{ argsJson: any, grant: any, requestId: string }} ctx */
						handler: async ({ argsJson, grant, requestId }) => {
							const args = formLinkArgsOf(argsJson);
							if (!args.ok) throw invalid(args.field);
							return formLinks.request({
								template: args.template,
								label: args.label,
								grant,
								requestId
							});
						}
					}
				}
			: {})
	};
}

/**
 * The provider on this device's libp2p node, for one identity.
 *
 * @param {{
 *   libp2p: any,
 *   name: string,
 *   signer: { did: string, sign: (data: Uint8Array) => Promise<Uint8Array> },
 *   cards: () => any[],
 *   storage: Pick<Storage, 'getItem' | 'setItem'>,
 *   formLinks?: { request: Function },
 *   addCard?: (entries: any, app: { label: string, at: number }) => Promise<string>,
 *   now?: () => number
 * }} init name: the app's name, as other apps list it; formLinks: `form-link`, addCard: `add`,
 *   each command not offered without it
 */
export function createContactsProvider({
	libp2p,
	name,
	signer,
	cards,
	storage,
	formLinks,
	addCard,
	now = Date.now
}) {
	const invitations = keyValueIn(storage, invitationsKey(signer.did));
	const added = keyValueIn(storage, addedKey(signer.did));
	let addedTidied = -Infinity;
	/** @type {Promise<CryptoKey> | undefined} */
	let key;
	const provider = createProvider({
		libp2p,
		manifest: {
			id: EXTENSION_ID,
			name,
			version: EXTENSION_VERSION,
			description: 'The cards of an address book, for the apps its owner pairs with it',
			scopes: Object.values(SCOPES)
				.filter((scope) => formLinks || scope !== SCOPES.formLink)
				.filter((scope) => addCard || scope !== SCOPES.create)
				.map((scope) => ({
					name: scope,
					description: SCOPE_DESCRIPTIONS[scope]
				}))
		},
		commands: contactsCommands({
			cards,
			me: () => signer.did,
			refKey: () => (key ??= refKeyOf(signer)),
			formLinks: /** @type {any} */ (formLinks),
			...(addCard ? { added, addCard } : {}),
			now
		}),
		pairingModes: ['INVITATION', 'IN_BAND'],
		confirmInvitations: true,
		requireDid: true,
		store: { grants: keyValueIn(storage, grantsKey(signer.did)), invitations },
		now
	});
	return {
		provider,
		/** forget the invitations that ran out, with their secrets; old ids of added cards hourly */
		tidy: async () => {
			await forgetExpiredInvitations(invitations, now());
			if (now() - addedTidied < HOUR) return;
			addedTidied = now();
			await forgetOldAdded(added, now());
		}
	};
}
