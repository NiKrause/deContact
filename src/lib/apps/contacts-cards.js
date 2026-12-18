/**
 * The cards another app sees through the extension `contacts` 0.1.0 (Le-Space/ucep-spec,
 * extensions/contacts.md): which cards, in which form, how a search finds them, and the
 * `ref` that names one. Pure: the cards and the key come in, nothing is read or written here.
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
 */
import { countryCodeOf } from '#lib/card/countries.js';
import { MAX_ENTRIES, entriesOf } from '#lib/card/entries.js';
import { fullNameOf } from '#lib/card-template/fields.js';
import { graphemesOf } from '#lib/card/text.js';
import { isContactCard } from '#lib/identity/temporary.js';

export const EXTENSION_ID = 'contacts';
export const EXTENSION_VERSION = '0.1.0';

/** the scopes of contacts 0.1.0 */
export const SCOPES = Object.freeze({
	search: 'contacts:card:search',
	read: 'contacts:card:read',
	formLink: 'contacts:form-link:create'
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
	formLinkLabel: 60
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
