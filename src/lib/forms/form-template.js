/**
 * Form templates (Le-Space/ucep-spec, extensions/contacts.md, "Form templates"): what a form
 * behind a one-time link asks for and how it looks. A template is a public block of JSON on
 * IPFS, named by its CID; another app publishes it, the person adds it once, and every form
 * link made from it carries its CID.
 *
 * - A template that breaks a rule is refused, never repaired. The one exception is `font`:
 *   a name the format does not know means `sans-serif`, so names can be added without a new
 *   `v`. The refusals name the rule and where (`rule`, `at`), as the spec's test vectors do.
 * - Values a new contact entered are checked against the template on the form page and again
 *   when the card arrives in the address book (form-card.js): the page runs on their device.
 * - Strings are shown as text only. The footer link is the only URL, opened on a click.
 *
 * Pure: no DOM, no store, no network.
 */
import { CID } from 'multiformats/cid';
import { base32 } from 'multiformats/bases/base32';
import { sha256 } from 'multiformats/hashes/sha2';
import { isCountryCode } from '#lib/card/countries.js';

/** the largest template file */
export const MAX_TEMPLATE_BYTES = 32 * 1024;

/** the multicodecs a template's CID may name: json and raw */
const CODECS = Object.freeze({ json: 0x0200, raw: 0x55 });
const SHA2_256 = 0x12;

/** the card's fields a form may ask for, in the order the form shows them */
export const FORM_FIELDS = Object.freeze([
	'name',
	'organization',
	'title',
	'street',
	'postalCode',
	'city',
	'region',
	'country',
	'email',
	'phone'
]);

/** how long a value of each field may be (country: a code) */
export const FIELD_LIMITS = Object.freeze({
	name: 200,
	organization: 100,
	title: 100,
	street: 200,
	postalCode: 20,
	city: 100,
	region: 100,
	email: 254,
	phone: 40
});

/** the most extra fields a template has, and how long an extra value may be */
export const MAX_EXTRAS = 10;
export const MAX_EXTRA_VALUE = 200;

/** the type faces a look may name; any other name is sans-serif */
export const FONTS = Object.freeze(['sans-serif', 'serif', 'rounded', 'monospace']);

const LANG = /^[a-z]{2,3}(?:-[A-Z][a-z]{3})?(?:-(?:[A-Z]{2}|[0-9]{3}))?$/;
const CONTROL = /[\p{Cc}\p{Zl}\p{Zp}]/u;
const KEY = /^[a-z][a-z0-9-]{0,39}$/;
const HEX = /^#[0-9a-fA-F]{6}$/;
/** HTML's valid e-mail address, as `<input type="email">` checks it */
const EMAIL =
	/^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;
/** whether `value` is an e-mail address by HTML's rule; also for a card a connected app adds */
export const isEmailAddress = (/** @type {string} */ value) => EMAIL.test(value);
/** whether `key` is an extra field's key: its form, and no name of a field */
export const isExtraKey = (/** @type {unknown} */ key) =>
	typeof key === 'string' && KEY.test(key) && !FORM_FIELDS.includes(key);

/** A template, a CID or the values of a form that break a rule: which one, and where. */
export class TemplateRefused extends Error {
	/** @param {string} rule @param {string} at a JSON Pointer, '' for the whole */
	constructor(rule, at) {
		super(`${rule}${at ? ` at ${at}` : ''}`);
		this.name = 'TemplateRefused';
		this.rule = rule;
		this.at = at;
	}
}

/** @param {string} rule @param {string} at @returns {never} */
const fail = (rule, at) => {
	throw new TemplateRefused(rule, at);
};

/** @param {unknown} value @returns {value is Record<string, any>} */
const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
/** @param {object} obj @param {string} key */
const has = (obj, key) => Object.hasOwn(obj, key);
/** characters as the spec counts them: code points @param {string} text */
const chars = (text) => [...text].length;
/** @param {string} text */
const wellFormed = (text) =>
	typeof (/** @type {any} */ (text).isWellFormed) === 'function'
		? /** @type {any} */ (text).isWellFormed()
		: !/\p{Cs}/u.test(text);

/**
 * The bytes of a template's block, as they were fetched: at most 32 KiB of UTF-8 without a
 * byte order mark, holding JSON.
 *
 * @param {Uint8Array} bytes
 * @returns {unknown} the parsed JSON, to check with checkTemplate
 */
export function readTemplateFile(bytes) {
	if (bytes.length > MAX_TEMPLATE_BYTES) fail('file-too-large', '');
	let text = '';
	try {
		text = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes);
	} catch {
		fail('file-not-utf8', '');
	}
	if (text.startsWith('﻿')) fail('file-byte-order-mark', '');
	try {
		return JSON.parse(text);
	} catch {
		return fail('file-not-json', '');
	}
}

/**
 * A template's CID as another app gives it: CIDv1 in lower-case base32, the json or raw
 * codec, SHA-256. Anything else (CIDv0, base58btc, dag-pb as a UnixFS file has) is refused.
 *
 * @param {unknown} text
 * @returns {CID}
 */
export function parseTemplateCid(text) {
	if (typeof text !== 'string' || !/^b[a-z2-7]+$/.test(text)) fail('cid-not-base32', '');
	let cid;
	try {
		cid = CID.parse(text, base32);
	} catch {
		return fail('cid-not-base32', '');
	}
	if (cid.version !== 1) fail('cid-version', '');
	if (cid.code !== CODECS.json && cid.code !== CODECS.raw) fail('cid-codec', '');
	if (cid.multihash.code !== SHA2_256 || cid.multihash.size !== 32) fail('cid-hash', '');
	return cid;
}

/**
 * The block fetched for a CID is the one it names, as a whole.
 *
 * @param {string} text the CID
 * @param {Uint8Array} bytes the block
 */
export async function checkTemplateCid(text, bytes) {
	const cid = parseTemplateCid(text);
	const digest = await sha256.digest(bytes);
	const expected = cid.multihash.digest;
	if (digest.digest.length !== expected.length || digest.digest.some((b, i) => b !== expected[i])) {
		fail('cid-mismatch', '');
	}
}

/**
 * The CID of a template file, in the form other apps ask with: json codec.
 *
 * @param {Uint8Array} bytes
 * @returns {Promise<string>}
 */
export async function templateCidOf(bytes) {
	return CID.createV1(CODECS.json, await sha256.digest(bytes)).toString(base32);
}

/** @param {any} obj @param {string} at @param {string[]} required @param {string[]} [optional] */
function members(obj, at, required, optional = []) {
	if (!isObject(obj)) fail('wrong-type', at);
	for (const key of Object.keys(obj)) {
		if (!required.includes(key) && !optional.includes(key)) fail('unknown-member', `${at}/${key}`);
	}
	for (const key of required) if (!has(obj, key)) fail('missing-member', `${at}/${key}`);
}

/** @param {unknown} value @param {string} at @param {number} max */
function string(value, at, max) {
	if (typeof value !== 'string') fail('wrong-type', at);
	if (!wellFormed(value)) fail('string-lone-surrogate', at);
	if (CONTROL.test(value)) fail('string-control-character', at);
	const trimmed = value.trim();
	if (trimmed === '') fail('string-empty', at);
	if (chars(trimmed) > max) fail('string-too-long', at);
}

/** @param {unknown} value @param {string} at @param {number} max @param {string} lang */
function text(value, at, max, lang) {
	if (!isObject(value)) fail('wrong-type', at);
	const tags = Object.keys(value);
	if (tags.length > 10) fail('text-too-many-languages', at);
	for (const tag of tags) {
		if (!LANG.test(tag)) fail('language-tag-malformed', `${at}/${tag}`);
		string(value[tag], `${at}/${tag}`, max);
	}
	if (!has(value, lang)) fail('text-missing-default-language', at);
}

/**
 * A pattern as HTML's pattern attribute takes it: it compiles on its own and anchored, with
 * the `v` flag, so it cannot close the group and drop the anchors.
 *
 * @param {string} pattern
 */
export function patternCompiles(pattern) {
	try {
		new RegExp(pattern, 'v');
		new RegExp(`^(?:${pattern})$`, 'v');
		return true;
	} catch {
		return false;
	}
}

/** @param {unknown} value @param {string} at */
function httpsUrl(value, at) {
	string(value, at, 200);
	let parsed;
	try {
		parsed = new URL(/** @type {string} */ (value));
	} catch {
		return fail('url-malformed', at);
	}
	if (parsed.protocol !== 'https:') fail('url-not-https', at);
	if (parsed.hostname === '') fail('url-malformed', at);
	if (parsed.username !== '' || parsed.password !== '') fail('url-credentials', at);
}

/** relative luminance, WCAG 2.2 @param {string} hex */
function luminance(hex) {
	const n = parseInt(hex.slice(1), 16);
	const [r, g, b] = [n >> 16, (n >> 8) & 255, n & 255].map((c) => {
		const s = c / 255;
		return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
	});
	return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** the contrast ratio of two colours, unrounded @param {string} a @param {string} b */
export function contrast(a, b) {
	const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
	return (hi + 0.05) / (lo + 0.05);
}

/**
 * @typedef {{ field: string, required: boolean }} TemplateField
 * @typedef {{ key: string, kind: 'text' | 'email', required: boolean, label: Record<string, string>, pattern?: string, hint?: Record<string, string> }} TemplateExtra
 * @typedef {{
 *   v: 1, kind: 'form-template', lang: string, name: Record<string, string>,
 *   fields: TemplateField[], extras?: TemplateExtra[],
 *   texts: { title: Record<string, string>, intro: Record<string, string>, button: Record<string, string> },
 *   look?: { colors?: { background: string, text: string, accent: string }, font?: string, footer?: { text?: Record<string, string>, link?: { label: Record<string, string>, url: string } } }
 * }} FormTemplate
 */

/**
 * A parsed template, against every rule of the format.
 *
 * @param {unknown} template
 * @returns {{ template: FormTemplate, font: string | null }} font: the type face the form
 *   uses, null for the address book's own look
 */
export function checkTemplate(template) {
	const t = /** @type {any} */ (template);
	members(t, '', ['v', 'kind', 'lang', 'name', 'fields', 'texts'], ['extras', 'look']);
	if (t.v !== 1) fail('v-unknown', '/v');
	if (t.kind !== 'form-template') fail('kind-unknown', '/kind');
	if (typeof t.lang !== 'string' || !LANG.test(t.lang)) fail('language-tag-malformed', '/lang');
	const lang = t.lang;
	text(t.name, '/name', 60, lang);

	if (!Array.isArray(t.fields)) fail('wrong-type', '/fields');
	const seen = new Set();
	t.fields.forEach((/** @type {any} */ f, /** @type {number} */ i) => {
		const at = `/fields/${i}`;
		members(f, at, ['field', 'required']);
		if (!FORM_FIELDS.includes(f.field)) fail('field-unknown', `${at}/field`);
		if (seen.has(f.field)) fail('field-twice', `${at}/field`);
		seen.add(f.field);
		if (typeof f.required !== 'boolean') fail('wrong-type', `${at}/required`);
	});
	if (
		!t.fields.some(
			(/** @type {any} */ f) => (f.field === 'name' || f.field === 'organization') && f.required
		)
	) {
		fail('no-required-name-or-organization', '/fields');
	}

	if (has(t, 'extras')) {
		if (!Array.isArray(t.extras)) fail('wrong-type', '/extras');
		if (t.extras.length > MAX_EXTRAS) fail('extras-too-many', '/extras');
		const keys = new Set();
		t.extras.forEach((/** @type {any} */ x, /** @type {number} */ i) => {
			const at = `/extras/${i}`;
			members(x, at, ['key', 'kind', 'required', 'label'], ['pattern', 'hint']);
			if (typeof x.key !== 'string' || !KEY.test(x.key)) fail('extra-key-malformed', `${at}/key`);
			if (FORM_FIELDS.includes(x.key)) fail('extra-key-is-a-field', `${at}/key`);
			if (keys.has(x.key)) fail('extra-key-twice', `${at}/key`);
			keys.add(x.key);
			if (x.kind !== 'text' && x.kind !== 'email') fail('extra-kind-unknown', `${at}/kind`);
			if (typeof x.required !== 'boolean') fail('wrong-type', `${at}/required`);
			text(x.label, `${at}/label`, 60, lang);
			if (has(x, 'pattern')) {
				if (x.kind !== 'text') fail('pattern-not-for-email', `${at}/pattern`);
				string(x.pattern, `${at}/pattern`, 100);
				if (!patternCompiles(x.pattern)) fail('pattern-does-not-compile', `${at}/pattern`);
			}
			if (has(x, 'hint')) text(x.hint, `${at}/hint`, 100, lang);
		});
	}

	members(t.texts, '/texts', ['title', 'intro', 'button']);
	text(t.texts.title, '/texts/title', 80, lang);
	text(t.texts.intro, '/texts/intro', 300, lang);
	text(t.texts.button, '/texts/button', 30, lang);

	let font = null;
	if (has(t, 'look')) {
		members(t.look, '/look', [], ['colors', 'font', 'footer']);
		if (has(t.look, 'colors')) {
			const c = t.look.colors;
			members(c, '/look/colors', ['background', 'text', 'accent']);
			for (const key of ['background', 'text', 'accent']) {
				if (typeof c[key] !== 'string' || !HEX.test(c[key])) {
					fail('color-malformed', `/look/colors/${key}`);
				}
			}
			if (contrast(c.text, c.background) < 4.5) fail('contrast-too-low', '/look/colors/text');
			if (contrast(c.accent, c.background) < 4.5) fail('contrast-too-low', '/look/colors/accent');
		}
		if (has(t.look, 'font')) {
			if (typeof t.look.font !== 'string') fail('wrong-type', '/look/font');
			font = FONTS.includes(t.look.font) ? t.look.font : 'sans-serif';
		}
		if (has(t.look, 'footer')) {
			const f = t.look.footer;
			members(f, '/look/footer', [], ['text', 'link']);
			if (!has(f, 'text') && !has(f, 'link')) fail('footer-empty', '/look/footer');
			if (has(f, 'text')) text(f.text, '/look/footer/text', 120, lang);
			if (has(f, 'link')) {
				members(f.link, '/look/footer/link', ['label', 'url']);
				text(f.link.label, '/look/footer/link/label', 40, lang);
				httpsUrl(f.link.url, '/look/footer/link/url');
			}
		}
	}
	return { template: /** @type {FormTemplate} */ (t), font };
}

/**
 * A template file as fetched for its CID: the CID, the bytes, the format.
 *
 * @param {string} cid
 * @param {Uint8Array} bytes
 * @returns {Promise<{ template: FormTemplate, font: string | null }>}
 */
export async function readTemplate(cid, bytes) {
	if (bytes.length > MAX_TEMPLATE_BYTES) fail('file-too-large', '');
	await checkTemplateCid(cid, bytes);
	return checkTemplate(readTemplateFile(bytes));
}

/**
 * Whether a value matches a pattern, whole. The form page and the arriving card pass a
 * matcher that stops a runaway match (pattern-matcher.js); a stopped match fails.
 *
 * @typedef {(pattern: string, value: string) => boolean} Matcher
 * @type {Matcher}
 */
export const matchesWhole = (pattern, value) => new RegExp(`^(?:${pattern})$`, 'v').test(value);

/**
 * @param {unknown} value
 * @param {string} at
 * @param {{ required: boolean, max?: number, kind: 'text' | 'email' | 'country', pattern?: string, matches: Matcher }} rule
 */
function checkValue(value, at, { required, max = 0, kind, pattern, matches }) {
	if (value === undefined) {
		if (required) fail('value-required', at);
		return;
	}
	if (typeof value !== 'string') fail('wrong-type', at);
	if (!wellFormed(value) || CONTROL.test(value)) fail('value-control-character', at);
	const trimmed = value.trim();
	if (trimmed === '') {
		if (required) fail('value-required', at);
		return;
	}
	if (kind === 'country') {
		if (!isCountryCode(trimmed)) fail('value-not-a-country', at);
		return;
	}
	if (chars(trimmed) > max) fail('value-too-long', at);
	if (kind === 'email' && !EMAIL.test(trimmed)) fail('value-not-an-email', at);
	if (pattern !== undefined && !matches(pattern, trimmed)) fail('value-pattern-mismatch', at);
}

/**
 * @typedef {Record<string, string> & { extras?: Record<string, string> }} FormValues the
 *   values of a form by field, and its extra fields by key
 */

/**
 * The values of a form against its (checked) template: on the form page before it saves,
 * and in the address book when the card arrives.
 *
 * @param {FormTemplate} template
 * @param {unknown} values
 * @param {{ matches?: Matcher }} [options]
 */
export function checkFormValues(template, values, { matches = matchesWhole } = {}) {
	if (!isObject(values)) fail('wrong-type', '');
	const asked = new Map(template.fields.map((f) => [f.field, f.required]));
	for (const key of Object.keys(values)) {
		if (key !== 'extras' && !asked.has(key)) fail('value-not-asked', `/${key}`);
	}
	const extras = new Map((template.extras ?? []).map((x) => [x.key, x]));
	const given = values.extras ?? {};
	if (!isObject(given)) fail('wrong-type', '/extras');
	for (const key of Object.keys(given)) {
		if (!extras.has(key)) fail('value-not-asked', `/extras/${key}`);
	}
	for (const [field, required] of asked) {
		const kind = field === 'email' ? 'email' : field === 'country' ? 'country' : 'text';
		checkValue(values[field], `/${field}`, {
			required,
			max: /** @type {any} */ (FIELD_LIMITS)[field],
			kind,
			matches
		});
	}
	for (const [key, x] of extras) {
		checkValue(given[key], `/extras/${key}`, {
			required: x.required,
			max: MAX_EXTRA_VALUE,
			kind: x.kind,
			pattern: x.pattern,
			matches
		});
	}
}

/**
 * A template's intro with `{inviter}` replaced, literally and wherever it appears, by the
 * name on the inviter's card, or its organization when it has no name. Nothing else is
 * replaced.
 *
 * @param {string} intro
 * @param {{ name?: string, organization?: string }} inviter
 */
export const introOf = (intro, inviter) =>
	intro.split('{inviter}').join(inviter.name || inviter.organization || '');

/**
 * The language a form is shown in: of the languages its title has, the one that best
 * matches the new contact's browser, else the template's default.
 *
 * @param {FormTemplate} template
 * @param {readonly string[]} [preferred] the browser's languages, most wanted first
 */
export function formLanguage(template, preferred = []) {
	const offered = Object.keys(template.texts.title);
	for (const wanted of preferred) {
		if (offered.includes(wanted)) return wanted;
		const primary = wanted.split('-')[0];
		const near = offered.find((tag) => tag === primary || tag.split('-')[0] === primary);
		if (near) return near;
	}
	return template.lang;
}

/**
 * One text of a template in a language, else in the template's default.
 *
 * @param {Record<string, string> | undefined} value
 * @param {string} lang
 * @param {string} fallback the template's `lang`
 */
export const textIn = (value, lang, fallback) => (value?.[lang] ?? value?.[fallback] ?? '').trim();
