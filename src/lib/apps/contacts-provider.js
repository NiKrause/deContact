/**
 * deContact as the provider of the UCEP extension `contacts` 0.1.0 (Le-Space/ucep-spec,
 * extensions/contacts.md; docs/connected-apps.md): an app the person paired with this address
 * book searches its cards and reads the one its user picks.
 *
 * - Pairing (ucep-auth.md) with an invitation (a link or QR code this app shows) or in-band (a
 *   window of two minutes, a six-digit code). Either way the person sees the app's name, the
 *   person behind it (a DID the app must bind, DID_REQUIRED otherwise) and what it asks for,
 *   and types the code the app shows: an invitation is confirmed too, never granted at once.
 * - Commands: `help` for anyone; `search` and `get` for a paired app with their scope.
 * - Limits per grant (the spec's SHOULD): 600 searches and 100 cards an hour.
 *
 * The provider runs while the address book is open; another app reaches it only then.
 */
import { UcepError, createProvider } from '@le-space/ucep';
import {
	EXTENSION_ID,
	EXTENSION_VERSION,
	SCOPES,
	contactsCardOf,
	getArgsOf,
	isAnswered,
	refKeyOf,
	refOf,
	search,
	searchArgsOf
} from './contacts-cards.js';
import { forgetExpiredInvitations, grantsKey, invitationsKey, keyValueIn } from './app-storage.js';

/** how many searches and cards one grant may ask for in an hour */
export const PER_HOUR = Object.freeze({ search: 600, get: 100 });
const HOUR = 60 * 60_000;

/** what the manifest says of the scopes, in the spec's words */
const SCOPE_DESCRIPTIONS = Object.freeze({
	[SCOPES.search]:
		'Search all cards in your address book, also those of family and friends, by name, organization or city, and see the name, organization and city of up to ten matches at a time.',
	[SCOPES.read]:
		'Read any card in your address book in full: name, organization, title, addresses, e-mail addresses, phone numbers and extra fields.'
});

/** @param {string} field @param {string} [reason] */
const invalid = (field, reason) =>
	new UcepError(
		'INVALID_ARGUMENTS',
		reason ? `${field}: ${reason}` : `${field}: not as contacts 0.1.0 has it`,
		{
			data: reason ? { field, reason } : { field }
		}
	);

/**
 * Counts per grant and command within the last hour.
 * @param {() => number} now
 */
function hourlyLimits(now) {
	/** `${grantId} ${command}` -> times @type {Map<string, number[]>} */
	const seen = new Map();
	return {
		/** @param {string} grantId @param {'search' | 'get'} command */
		take(grantId, command) {
			const at = now();
			const key = `${grantId} ${command}`;
			const times = (seen.get(key) ?? []).filter((time) => time > at - HOUR);
			if (times.length >= PER_HOUR[command]) {
				seen.set(key, times);
				throw new UcepError('RATE_LIMITED', `at most ${PER_HOUR[command]} an hour`, {
					data: { retryAfterMs: times[0] + HOUR - at }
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
 *   now?: () => number
 * }} init cards: the rows of the address book now; me: our DID
 */
export function contactsCommands({ cards, me, refKey, now = Date.now }) {
	const limits = hourlyLimits(now);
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
					}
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
		}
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
 *   now?: () => number
 * }} init name: the app's name, as other apps list it
 */
export function createContactsProvider({ libp2p, name, signer, cards, storage, now = Date.now }) {
	const invitations = keyValueIn(storage, invitationsKey(signer.did));
	/** @type {Promise<CryptoKey> | undefined} */
	let key;
	const provider = createProvider({
		libp2p,
		manifest: {
			id: EXTENSION_ID,
			name,
			version: EXTENSION_VERSION,
			description: 'The cards of an address book, for the apps its owner pairs with it',
			scopes: Object.values(SCOPES).map((scope) => ({
				name: scope,
				description: SCOPE_DESCRIPTIONS[scope]
			}))
		},
		commands: contactsCommands({
			cards,
			me: () => signer.did,
			refKey: () => (key ??= refKeyOf(signer)),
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
		/** forget the invitations that ran out, with their secrets */
		tidy: () => forgetExpiredInvitations(invitations, now())
	};
}
