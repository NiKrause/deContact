/**
 * An instance of deContact: the same software under a name and an operator of its own, at an
 * address of its own (docs/run-your-own-instance.md). A JSON file in instances/ says what is
 * its own; vite.config.js reads the one INSTANCE names (instances/decontact.json unless told)
 * and hands it to the app as VITE_INSTANCE (instance.js).
 *
 * An instance changes only what people see and read: its name, colours, address, operator and
 * the legal texts that name them. What two apps need to understand each other stays the same in
 * every instance (protocol names, database names, the access controller), so that people on
 * different instances exchange business cards with each other.
 */

const HOSTINGS = ['github-pages', 'aleph'];
const OPERATOR_KINDS = ['person', 'company'];
const COLOR = /^#[0-9a-f]{6}$/i;
const HOSTNAME =
	/^(?=.{1,253}$)([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)*[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$/;

/**
 * An instance's settings, checked and completed with what may be left out.
 *
 * @param {any} raw what the JSON file holds
 * @param {{ name: string, url: string }[]} [known] instances.json: the instances an
 *   invitation opened in this one may be taken to
 * @returns {Instance}
 * @throws {Error} naming every setting that is missing or wrong
 */
export function instanceOf(raw, known = []) {
	const problems = [];
	const text = (value, name) => {
		if (typeof value !== 'string' || !value.trim()) problems.push(`${name} is missing`);
		return typeof value === 'string' ? value.trim() : '';
	};
	const name = text(raw?.name, 'name');
	const url = text(raw?.url, 'url');
	let address;
	try {
		address = new URL(url);
		if (address.protocol !== 'https:' && address.hostname !== 'localhost')
			problems.push(`url ${url} is not https`);
		if (!address.pathname.endsWith('/')) problems.push(`url ${url} does not end with /`);
	} catch {
		if (url) problems.push(`url ${url} is no address`);
	}
	const hosting = raw?.hosting ?? 'github-pages';
	if (!HOSTINGS.includes(hosting))
		problems.push(`hosting is ${hosting}, not one of ${HOSTINGS.join(', ')}`);
	const colors = { theme: '#262626', background: '#262626', ...(raw?.colors ?? {}) };
	for (const [which, value] of Object.entries(colors))
		if (!COLOR.test(value)) problems.push(`colors.${which} ${value} is no #rrggbb colour`);

	const operator = raw?.operator ?? {};
	const kind = operator.kind ?? 'person';
	if (!OPERATOR_KINDS.includes(kind))
		problems.push(`operator.kind is ${kind}, not one of ${OPERATOR_KINDS.join(', ')}`);
	for (const field of ['name', 'street', 'place', 'email'])
		text(operator[field], `operator.${field}`);
	for (const language of ['de', 'en'])
		text(operator.country?.[language], `operator.country.${language}`);
	if (kind === 'company')
		for (const field of ['representative', 'register', 'registerCourt'])
			text(operator[field], `operator.${field} (a company's imprint names it)`);

	const passkeyDomain =
		raw?.passkeyDomain === undefined ? undefined : text(raw.passkeyDomain, 'passkeyDomain');
	const formerPasskeyDomains = raw?.formerPasskeyDomains ?? [];
	for (const domain of [
		passkeyDomain,
		...(Array.isArray(formerPasskeyDomains) ? formerPasskeyDomains : [null])
	].filter((it) => it !== undefined))
		if (typeof domain !== 'string' || !HOSTNAME.test(domain))
			problems.push(`passkey domain ${domain} is no hostname`);

	if (problems.length) throw new Error(`the instance's settings: ${problems.join('; ')}`);

	const shortName = (raw.shortName ?? name).trim();
	const self = address.href;
	return Object.freeze({
		name,
		shortName,
		url: self,
		basePath: address.pathname.replace(/\/$/, ''),
		hosting,
		colors: Object.freeze(colors),
		operator: Object.freeze({ ...operator, kind }),
		source: raw.source ?? 'https://github.com/NiKrause/deContact',
		// the domain its passkeys belong to, shared with other instances (passkey-domains.js),
		// and the ones they belonged to before: its own address unless told
		passkeyDomain: passkeyDomain || address.hostname,
		formerPasskeyDomains: Object.freeze([...formerPasskeyDomains]),
		// every other instance an invitation link may be opened in, this one left out
		others: Object.freeze(
			known
				.filter((other) => other?.name && other?.url && new URL(other.url).href !== self)
				.map((other) => Object.freeze({ name: other.name, url: new URL(other.url).href }))
		)
	});
}

/**
 * The texts of a catalogue (i18n/en.js, de.js) with the instance's name where they say
 * "deContact": in deContact's own instance, the catalogue as it is.
 *
 * @template T
 * @param {T} catalogue
 * @param {string} name
 * @returns {T}
 */
export function branded(catalogue, name) {
	if (name === 'deContact') return catalogue;
	const walk = (node) => {
		if (typeof node === 'string') return node.replaceAll('deContact', name);
		if (Array.isArray(node)) return node.map(walk);
		if (node && typeof node === 'object')
			return Object.fromEntries(Object.entries(node).map(([key, value]) => [key, walk(value)]));
		return node;
	};
	return walk(catalogue);
}

/**
 * The invitation link that opened this instance, in another one: the same invitation (the part
 * after #, which every instance reads alike), at the other instance's address. A phone's camera
 * opens an invitation in the instance of whoever invited; whoever uses another one takes it
 * there.
 *
 * @param {{ url: string }} other an instance of INSTANCE.others
 * @param {string} hash location.hash of the invitation: #/onboarding/<did>?…
 * @param {string} [page] the language's page below the address (LOCALE_PAGES in seo.js)
 * @returns {string | null} null for anything that is not an invitation
 */
export function invitationIn(other, hash, page = '') {
	if (typeof hash !== 'string' || !hash.startsWith('#/onboarding/')) return null;
	return new URL(other.url).href + page + hash;
}

/**
 * @typedef {{
 *   name: string, shortName: string, url: string, basePath: string,
 *   hosting: 'github-pages' | 'aleph',
 *   colors: { theme: string, background: string },
 *   operator: { kind: 'person' | 'company', name: string, street: string, place: string,
 *     country: { de: string, en: string }, email: string, representative?: string,
 *     register?: string, registerCourt?: string, vatId?: string },
 *   source: string, passkeyDomain: string, formerPasskeyDomains: string[],
 *   others: { name: string, url: string }[]
 * }} Instance
 */
