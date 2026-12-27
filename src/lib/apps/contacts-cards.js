/**
 * The cards another app sees through the extension `contacts` 0.4.0 (Le-Space/ucep-spec,
 * extensions/contacts.md): which cards, in which form, how a search finds them, the `ref`
 * that names one, the card an app adds (`add`), and the apps the cards show (`apps`). Pure:
 * the cards and the key come in, nothing is read or written here.
 *
 * - Every contact's card is answered, also those of family and friends (the spec's "Which
 *   cards"): the protection is the pairing, which shows the person behind the app. Our own card,
 *   our placeholders ("invited") and a card with neither a name nor an organisation are left out.
 * - A card in the spec's form keeps to the spec's limits, which count code points; deContact
 *   counts characters as a reader sees them (card/text.js). What is longer is shortened at a
 *   character boundary, and the card says `truncated`.
 * - Labels: deContact's e-mail label `private` is the spec's `home`.
 * - A country is its ISO 3166-1 alpha-2 code (card/countries.js); a country written as text
 *   that names no one country is left out, never guessed.
 * - A card an app adds is checked as strictly as one from a form, and refused, never repaired,
 *   at the first member that breaks a rule (`addArgsOf`); deContact keeps it as its own entries
 *   (`entriesOfAdded`).
 * - The apps a card shows (card/card-apps.js) are answered by `apps` alone, with its own
 *   scope: a card as `search` and `get` give it has none, and `add` refuses one that has, as
 *   it refuses every member the spec's card does not list.
 */
import { countryCodeOf, isCountryCode } from '#lib/card/countries.js';
import { isEmailAddress, isExtraKey } from '#lib/forms/form-template.js';
import { MAX_ENTRIES, entriesOf } from '#lib/card/entries.js';
import { fullNameOf } from '#lib/card-template/fields.js';
import { graphemesOf } from '#lib/card/text.js';
import { isContactCard } from '#lib/identity/temporary.js';
import { appsOf } from '#lib/card/card-apps.js';

export const EXTENSION_ID = 'contacts';
export const EXTENSION_VERSION = '0.4.0';

/** the scopes of contacts 0.4.0 */
export const SCOPES = Object.freeze({
	search: 'contacts:card:search',
	read: 'contacts:card:read',
	create: 'contacts:card:create',
	formLink: 'contacts:form-link:create',
	apps: 'contacts:app:read'
});

/** the limits of the spec's "Limits", in code points */
export const LIMITS = Object.freeze({
	queryMin: 2,
	queryMax: 100,
	limitMax: 10,
	ref: 64,
	name: 200,
	givenName: 100,
	familyName: 100,
	organization: 100,
	title: 100,
	street: 200,
	postalCode: 20,
	city: 100,
	region: 100,
	email: 254,
	phone: 40,
	extraKey: 40,
	extraLabel: 60,
	extraValue: 200,
	extras: 10,
	formLinkLabel: 60,
	appsLimitMax: 20
});

const REF = /^[A-Za-z0-9_-]{1,64}$/;
const isRecord = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
/** control characters, line and paragraph separators: never in a string of the spec */
const CONTROL = /[\p{Cc}\u2028\u2029]/gu;
const HAS_CONTROL = /[\p{Cc}\u2028\u2029]/u;

/** how many code points `value` has */
export const codePoints = (value) => [...value].length;

/**
 * `value` without control characters, trimmed, in NFC, and at most `max` code points, cut
 * between characters as a reader sees them.
 *
 * @param {unknown} value
 * @param {number} max
 * @returns {{ text: string, shortened: boolean }}
 */
export function fit(value, max) {
	const text = typeof value === 'string' ? value.replace(CONTROL, ' ').normalize('NFC').trim() : '';
	if (codePoints(text) <= max) return { text, shortened: false };
	let out = '';
	let count = 0;
	for (const grapheme of graphemesOf(text)) {
		const size = codePoints(grapheme);
		if (count + size > max) break;
		out += grapheme;
		count += size;
	}
	return { text: out.trimEnd(), shortened: true };
}

/** the label of an entry as the spec names it; deContact's `private` e-mail is the spec's `home` */
const emailLabel = (label) => (label === 'private' ? 'home' : label === 'work' ? 'work' : 'other');
const phoneLabel = (label) => (['work', 'mobile', 'home'].includes(label) ? label : 'other');
const addressLabel = (label) => (['work', 'home'].includes(label) ? label : 'other');

/**
 * Whether another app may see this card at all: a contact's card (not ours, not a placeholder)
 * with a name or an organisation.
 *
 * @param {any} card a row of the address book
 * @param {string | undefined} me our DID
 */
export function isAnswered(card, me) {
	if (!isContactCard(card, me)) return false;
	const { firstName, lastName, organization } = entriesOf(card);
	return Boolean(firstName || lastName || organization);
}

/**
 * The name, organisation and cities of a card, for a search and its answer.
 *
 * @param {any} card
 */
function summaryOf(card) {
	const entries = entriesOf(card);
	return {
		name: fit(fullNameOf(entries, entries.lang), LIMITS.name).text,
		organization: fit(entries.organization, LIMITS.organization).text,
		cities: entries.addresses.map((address) => fit(address.city, LIMITS.city).text)
	};
}

/**
 * A card in the spec's form ("The card").
 *
 * @param {any} card a row of the address book
 * @param {string} ref
 */
export function contactsCardOf(card, ref) {
	const entries = entriesOf(card);
	let truncated = false;
	/** @param {unknown} value @param {number} max */
	const take = (value, max) => {
		const { text, shortened } = fit(value, max);
		if (shortened) truncated = true;
		return text;
	};
	const out = /** @type {Record<string, any>} */ ({ ref });
	const name = take(fullNameOf(entries, entries.lang), LIMITS.name);
	if (name) out.name = name;
	const givenName = take(entries.firstName, LIMITS.givenName);
	const familyName = take(entries.lastName, LIMITS.familyName);
	if (givenName) out.givenName = givenName;
	if (familyName) out.familyName = familyName;
	const organization = take(entries.organization, LIMITS.organization);
	if (organization) out.organization = organization;
	const title = take(entries.title, LIMITS.title);
	if (title) out.title = title;

	out.addresses = [];
	for (const address of entries.addresses) {
		const entry = /** @type {Record<string, string>} */ ({ label: addressLabel(address.label) });
		for (const field of /** @type {const} */ (['street', 'postalCode', 'city', 'region'])) {
			const value = take(address[field], LIMITS[field]);
			if (value) entry[field] = value;
		}
		const country = countryCodeOf(address.countryRegion);
		if (country) entry.country = country;
		if (Object.keys(entry).length > 1) out.addresses.push(entry);
	}
	out.emails = entries.emails
		.map((email) => ({ label: emailLabel(email.label), value: take(email.value, LIMITS.email) }))
		.filter((email) => email.value);
	out.phones = entries.phones
		.map((phone) => ({ label: phoneLabel(phone.label), value: take(phone.value, LIMITS.phone) }))
		.filter((phone) => phone.value);
	// the extra fields a form added (lib/forms): the key as the template named it
	out.extras = [];
	for (const extra of entries.extras ?? []) {
		const value = take(extra.value, LIMITS.extraValue);
		if (!value || codePoints(extra.key) > LIMITS.extraKey) continue;
		if (out.extras.length === LIMITS.extras) {
			truncated = true;
			break;
		}
		const label = take(extra.label, LIMITS.extraLabel);
		out.extras.push({ key: extra.key, value, ...(label ? { label } : {}) });
	}
	for (const kind of ['addresses', 'emails', 'phones']) {
		if (out[kind].length > MAX_ENTRIES) {
			out[kind] = out[kind].slice(0, MAX_ENTRIES);
			truncated = true;
		}
	}
	if (truncated) out.truncated = true;
	return out;
}

/** a word as a search compares it: lower case, without diacritics */
const folded = (value) => value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
/** the words of a text, split at white space and punctuation */
const wordsOf = (value) =>
	folded(value)
		.split(/[\s\p{P}\p{S}]+/u)
		.filter(Boolean);
const startsAWord = (words, word) => words.some((it) => it.startsWith(word));

/**
 * The arguments of `search`, checked as the spec's rules say.
 *
 * @param {unknown} args argsJson
 * @returns {{ ok: true, query: string, limit: number } | { ok: false, field: string }}
 */
export function searchArgsOf(args) {
	if (!isRecord(args)) return { ok: false, field: 'query' };
	for (const key of Object.keys(args))
		if (key !== 'query' && key !== 'limit') return { ok: false, field: key };
	const query = typeof args.query === 'string' ? args.query.normalize('NFC').trim() : undefined;
	if (query === undefined || HAS_CONTROL.test(query)) return { ok: false, field: 'query' };
	const length = codePoints(query);
	if (length < LIMITS.queryMin || length > LIMITS.queryMax) return { ok: false, field: 'query' };
	const limit = args.limit === undefined ? LIMITS.limitMax : args.limit;
	if (!Number.isInteger(limit) || limit < 1 || limit > LIMITS.limitMax)
		return { ok: false, field: 'limit' };
	return { ok: true, query, limit: /** @type {number} */ (limit) };
}

/**
 * The arguments of `get`.
 *
 * @param {unknown} args argsJson
 * @returns {{ ok: true, ref: string } | { ok: false, field: string }}
 */
export function getArgsOf(args) {
	if (!isRecord(args)) return { ok: false, field: 'ref' };
	for (const key of Object.keys(args)) if (key !== 'ref') return { ok: false, field: key };
	return typeof args.ref === 'string' && REF.test(args.ref)
		? { ok: true, ref: args.ref }
		: { ok: false, field: 'ref' };
}

/** an extension id (ucep.md §3) */
const EXTENSION = /^[a-z0-9-]{1,64}$/;
/** where `apps` reads on: the ref of a card (22 characters, refOf) and the place of an app on it */
const AFTER = /^([A-Za-z0-9_-]{22})([0-7])$/;

/**
 * The arguments of `apps`. Its fields are named as JSON Pointers, as the spec names `/after`.
 *
 * @param {unknown} args argsJson
 * @returns {{ ok: true, ext?: string, limit: number, after?: { ref: string, index: number } } | { ok: false, field: string }}
 */
export function appsArgsOf(args) {
	if (args === undefined || args === null) return { ok: true, limit: LIMITS.appsLimitMax };
	if (!isRecord(args)) return { ok: false, field: '' };
	for (const key of Object.keys(args))
		if (key !== 'ext' && key !== 'limit' && key !== 'after') return { ok: false, field: `/${key}` };
	if (args.ext !== undefined && (typeof args.ext !== 'string' || !EXTENSION.test(args.ext)))
		return { ok: false, field: '/ext' };
	const limit = args.limit === undefined ? LIMITS.appsLimitMax : args.limit;
	if (!Number.isInteger(limit) || limit < 1 || limit > LIMITS.appsLimitMax)
		return { ok: false, field: '/limit' };
	const at =
		args.after === undefined
			? undefined
			: typeof args.after === 'string'
				? AFTER.exec(args.after)
				: null;
	if (at === null) return { ok: false, field: '/after' };
	return {
		ok: true,
		...(args.ext !== undefined ? { ext: args.ext } : {}),
		limit: /** @type {number} */ (limit),
		...(at ? { after: { ref: at[1], index: Number(at[2]) } } : {})
	};
}

/**
 * The apps the cards show, as `apps` answers them: one entry for each app on a card, with
 * the card's ref and its name (its organisation, when it has no name). The order is the
 * same from page to page: by ref, then as the card has them. `next` names the last entry
 * given, so reading on needs nothing kept here, and a card that changed meanwhile only
 * makes a reader see an entry twice or miss one. An `after` whose entry is gone is one we
 * no longer know: the reader starts again.
 *
 * @param {{ card: any, ref: string }[]} cards the cards another app may see, with their refs
 * @param {{ ext?: string, limit: number, after?: { ref: string, index: number } }} args from appsArgsOf
 * @returns {{ apps: { ref: string, name: string, link: string, label: string }[], next?: string } | undefined}
 *   undefined: `after` names no entry we have
 */
export function appsAnswer(cards, { ext, limit, after }) {
	const rows = [];
	let known = !after;
	for (const { card, ref } of [...cards].sort((a, b) =>
		a.ref < b.ref ? -1 : a.ref > b.ref ? 1 : 0
	)) {
		if (after && ref < after.ref) continue;
		const shown = appsOf(card?.apps);
		if (shown.length === 0) continue;
		const summary = summaryOf(card);
		shown.forEach((app, index) => {
			if (after && ref === after.ref && index === after.index) known = true;
			if (after && ref === after.ref && index <= after.index) return;
			if (ext !== undefined && !app.extensionIds.includes(ext)) return;
			rows.push({
				ref,
				index,
				name: summary.name || summary.organization,
				link: app.link,
				label: app.label
			});
		});
	}
	if (!known) return undefined;
	const page = rows.slice(0, limit);
	const last = page.at(-1);
	return {
		apps: page.map(({ ref, name, link, label }) => ({ ref, name, link, label })),
		...(rows.length > limit && last ? { next: `${last.ref}${last.index}` } : {})
	};
}

/** a CID as `form-link` takes it: CIDv1 in base32, lower case */
const TEMPLATE_CID = /^b[a-z2-7]{20,120}$/;

/**
 * The arguments of `form-link`: the template's CID, and a label of at most 60 characters.
 * Whether the CID is one a template may have is the template's check (forms/form-template.js).
 *
 * @param {unknown} args argsJson
 * @returns {{ ok: true, template: string, label: string } | { ok: false, field: string }}
 */
export function formLinkArgsOf(args) {
	if (!isRecord(args)) return { ok: false, field: 'template' };
	for (const key of Object.keys(args))
		if (key !== 'template' && key !== 'label') return { ok: false, field: key };
	if (typeof args.template !== 'string' || !TEMPLATE_CID.test(args.template))
		return { ok: false, field: 'template' };
	const label = args.label === undefined ? '' : args.label;
	if (typeof label !== 'string' || HAS_CONTROL.test(label)) return { ok: false, field: 'label' };
	const trimmed = label.normalize('NFC').trim();
	if (codePoints(trimmed) > LIMITS.formLinkLabel) return { ok: false, field: 'label' };
	return { ok: true, template: args.template, label: trimmed };
}

/**
 * The cards that match a query (the spec's "Matching"): every word of the query begins a word
 * of the card's name, its organisation or the city of one of its addresses, ignoring case and
 * diacritics. Matches in the name first, then in the organisation, then in a city; then in
 * alphabetical order.
 *
 * @template T
 * @param {{ card: T, ref: string }[]} cards the cards another app may see, each with its ref
 * @param {string} query as searchArgsOf returns it
 * @param {number} limit
 * @param {{ collator?: Intl.Collator }} [options]
 * @returns {{ cards: { ref: string, name?: string, organization?: string, city?: string }[], more: boolean }}
 */
export function search(cards, query, limit, { collator = new Intl.Collator() } = {}) {
	const words = wordsOf(query);
	if (words.length === 0) return { cards: [], more: false };
	const found = [];
	for (const { card, ref } of cards) {
		const summary = summaryOf(card);
		const inName = wordsOf(summary.name);
		const inOrganization = wordsOf(summary.organization);
		const inCities = summary.cities.map(wordsOf);
		const all = [...inName, ...inOrganization, ...inCities.flat()];
		if (!words.every((word) => startsAWord(all, word))) continue;
		const rank = words.every((word) => startsAWord(inName, word))
			? 0
			: words.every((word) => startsAWord([...inName, ...inOrganization], word))
				? 1
				: 2;
		const matched = summary.cities.find((_, i) =>
			words.some((word) => startsAWord(inCities[i], word))
		);
		const city = matched || summary.cities.find(Boolean);
		found.push({
			rank,
			sortBy: summary.name || summary.organization,
			answer: answerOf(ref, summary, city)
		});
	}
	found.sort((a, b) => a.rank - b.rank || collator.compare(a.sortBy, b.sortBy));
	return { cards: found.slice(0, limit).map((it) => it.answer), more: found.length > limit };
}

/** one match as `search` answers it: nothing but the ref, the name, the organisation and a city */
function answerOf(ref, summary, city) {
	const answer =
		/** @type {{ ref: string, name?: string, organization?: string, city?: string }} */ ({ ref });
	if (summary.name) answer.name = summary.name;
	if (summary.organization) answer.organization = summary.organization;
	if (city) answer.city = city;
	return answer;
}

const toBase64url = (bytes) =>
	btoa(String.fromCharCode(...bytes))
		.replace(/\+/g, '-')
		.replace(/\//g, '_')
		.replace(/=+$/, '');

/**
 * The key a card's `ref` is made with: from a signature of the identity's own key, so it is
 * the same on every device of the address book and nobody else can make it (Ed25519 signs
 * the same bytes the same way).
 *
 * @param {{ sign: (data: Uint8Array) => Promise<Uint8Array> }} signer the identity's signer
 * @returns {Promise<CryptoKey>}
 */
export async function refKeyOf(signer) {
	const signature = await signer.sign(new TextEncoder().encode('decontact/apps/card-ref/v1'));
	const secret = new Uint8Array(await crypto.subtle.digest('SHA-256', signature));
	return crypto.subtle.importKey('raw', secret, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
}

/**
 * A card's `ref`: 22 characters of an HMAC over its id in the address book. Opaque, the same
 * across restarts, edits and devices, never another card's, and no id another app could use
 * elsewhere (the spec's "ref").
 *
 * @param {CryptoKey} key from refKeyOf
 * @param {string} id the card's `_id`
 */
export async function refOf(key, id) {
	const mac = new Uint8Array(
		await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`card\n${id}`))
	);
	return toBase64url(mac).slice(0, 22);
}

/** the labels of each kind as the spec names them */
const SPEC_LABELS = Object.freeze({
	addresses: ['work', 'home', 'other'],
	emails: ['work', 'home', 'other'],
	phones: ['work', 'mobile', 'home', 'other']
});
const CARD_MEMBERS = [
	'name',
	'givenName',
	'familyName',
	'organization',
	'title',
	'addresses',
	'emails',
	'phones',
	'extras'
];
const ADDRESS_MEMBERS = ['label', 'street', 'postalCode', 'city', 'region', 'country'];
const ADD_ID = /^[A-Za-z0-9_-]{1,64}$/;

/** a card `add` refuses: where (a JSON Pointer), and why, for the error's data */
class Refused extends Error {
	/** @param {string} field */
	constructor(field) {
		super(field);
		this.field = field;
	}
}
const refuse = (/** @type {string} */ field) => {
	throw new Refused(field);
};

/** @param {any} value @param {string} at @param {string[]} allowed @param {string[]} [required] */
function membersOf(value, at, allowed, required = []) {
	// the whole arguments: RFC 6901's pointer to the whole document is ''
	if (!isRecord(value)) refuse(at);
	for (const key of Object.keys(value)) if (!allowed.includes(key)) refuse(`${at}/${key}`);
	for (const key of required) if (!Object.hasOwn(value, key)) refuse(`${at}/${key}`);
}

/**
 * A string member: absent, or trimmed, in NFC, within `max` code points. Empty, or white space
 * only, counts as absent; a control character or more than `max` refuses the card.
 *
 * @param {any} record @param {string} key @param {string} at @param {number} max
 * @returns {string | undefined}
 */
function stringOf(record, key, at, max) {
	if (!Object.hasOwn(record, key)) return undefined;
	const value = record[key];
	if (typeof value !== 'string' || !value.isWellFormed() || HAS_CONTROL.test(value))
		refuse(`${at}/${key}`);
	const text = value.trim().normalize('NFC');
	if (text === '') return undefined;
	if (codePoints(text) > max) refuse(`${at}/${key}`);
	return text;
}

/** @param {any} card @param {'addresses' | 'emails' | 'phones' | 'extras'} kind @param {number} max */
function listOf(card, kind, max) {
	if (!Object.hasOwn(card, kind)) return [];
	if (!Array.isArray(card[kind]) || card[kind].length > max) refuse(`/card/${kind}`);
	return card[kind];
}

/** @param {any} entry @param {string} at @param {'addresses' | 'emails' | 'phones'} kind */
function labelOf(entry, at, kind) {
	const label = stringOf(entry, 'label', at, 10);
	if (!label || !SPEC_LABELS[kind].includes(label)) refuse(`${at}/label`);
	return /** @type {string} */ (label);
}

/**
 * The arguments of `add`, checked as the spec's rules say ("add"): an id of the app's own and
 * a card as `get` answers one, without `ref` and `truncated`. A card is refused at its first
 * member that breaks a rule, never shortened or repaired.
 *
 * @param {unknown} args argsJson
 * @returns {{ ok: true, id: string, card: AddedCard } | { ok: false, field: string, reason?: 'card-invalid' }}
 */
export function addArgsOf(args) {
	try {
		membersOf(args, '', ['id', 'card'], ['id', 'card']);
		const { id, card } = /** @type {any} */ (args);
		if (typeof id !== 'string' || !ADD_ID.test(id)) refuse('/id');
		return { ok: true, id, card: addedCardOf(card) };
	} catch (error) {
		if (!(error instanceof Refused)) throw error;
		return error.field.startsWith('/card')
			? { ok: false, field: error.field, reason: 'card-invalid' }
			: { ok: false, field: error.field };
	}
}

/**
 * @typedef {{ name?: string, givenName?: string, familyName?: string, organization?: string, title?: string,
 *   addresses: { label: string, street?: string, postalCode?: string, city?: string, region?: string, country?: string }[],
 *   emails: { label: string, value: string }[], phones: { label: string, value: string }[],
 *   extras: { key: string, value: string, label?: string }[] }} AddedCard
 */

/** @param {any} card @returns {AddedCard} */
function addedCardOf(card) {
	membersOf(card, '/card', CARD_MEMBERS);
	const out = /** @type {AddedCard} */ ({ addresses: [], emails: [], phones: [], extras: [] });
	for (const key of /** @type {const} */ ([
		'name',
		'givenName',
		'familyName',
		'organization',
		'title'
	])) {
		const text = stringOf(card, key, '/card', LIMITS[key]);
		if (text !== undefined) out[key] = text;
	}
	if (!out.name && !out.givenName && !out.familyName && !out.organization) refuse('/card');
	out.addresses = listOf(card, 'addresses', MAX_ENTRIES).map((address, i) => {
		const at = `/card/addresses/${i}`;
		membersOf(address, at, ADDRESS_MEMBERS);
		const entry = /** @type {AddedCard['addresses'][number]} */ ({
			label: labelOf(address, at, 'addresses')
		});
		for (const field of /** @type {const} */ (['street', 'postalCode', 'city', 'region'])) {
			const text = stringOf(address, field, at, LIMITS[field]);
			if (text !== undefined) entry[field] = text;
		}
		const country = stringOf(address, 'country', at, 100);
		if (country !== undefined && !isCountryCode(country)) refuse(`${at}/country`);
		if (country !== undefined) entry.country = country;
		if (Object.keys(entry).length === 1) refuse(at);
		return entry;
	});
	for (const kind of /** @type {const} */ (['emails', 'phones'])) {
		out[kind] = listOf(card, kind, MAX_ENTRIES).map((entry, i) => {
			const at = `/card/${kind}/${i}`;
			membersOf(entry, at, ['label', 'value']);
			const label = labelOf(entry, at, kind);
			const value = stringOf(entry, 'value', at, kind === 'emails' ? LIMITS.email : LIMITS.phone);
			if (value === undefined || (kind === 'emails' && !isEmailAddress(value)))
				refuse(`${at}/value`);
			return { label, value: /** @type {string} */ (value) };
		});
	}
	const keys = new Set();
	out.extras = listOf(card, 'extras', LIMITS.extras).map((extra, i) => {
		const at = `/card/extras/${i}`;
		membersOf(extra, at, ['key', 'value', 'label'], ['key']);
		if (!isExtraKey(extra.key) || keys.has(extra.key)) refuse(`${at}/key`);
		keys.add(extra.key);
		const value = stringOf(extra, 'value', at, LIMITS.extraValue);
		if (value === undefined) refuse(`${at}/value`);
		const label = stringOf(extra, 'label', at, LIMITS.extraLabel);
		return { key: extra.key, value: /** @type {string} */ (value), ...(label ? { label } : {}) };
	});
	return out;
}

/**
 * A card an app added, as deContact keeps a card's entries (card/entries.js): the parts of the
 * name when they make up the name (or there is no name), else the name whole as the family
 * name, as a form does it (forms/form-card.js); the spec's `home` e-mail is deContact's
 * `private`; the country as its code.
 *
 * @param {AddedCard} card checked by addArgsOf
 */
export function entriesOfAdded(card) {
	const joined = [card.givenName, card.familyName].filter(Boolean).join(' ');
	const parts = joined !== '' && (!card.name || card.name === joined);
	return {
		firstName: parts ? (card.givenName ?? '') : '',
		lastName: parts ? (card.familyName ?? '') : (card.name ?? joined),
		organization: card.organization ?? '',
		title: card.title ?? '',
		addresses: card.addresses.map(
			({ label, street = '', postalCode = '', city = '', region, country = '' }) => ({
				label,
				street,
				postalCode,
				city,
				countryRegion: country,
				...(region ? { region } : {})
			})
		),
		emails: card.emails.map(({ label, value }) => ({
			label: label === 'home' ? 'private' : label,
			value
		})),
		phones: card.phones.map(({ label, value }) => ({ label, value })),
		social: [],
		...(card.extras.length > 0 ? { extras: card.extras } : {})
	};
}
