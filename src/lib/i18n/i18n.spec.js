import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { get } from 'svelte/store';

import de from './de.js';
import en from './en.js';
// not `it`: that is the test function
import spanish from './es.js';
import french from './fr.js';
import hindi from './hi.js';
import italian from './it.js';
import russian from './ru.js';
import chinese from './zh.js';
import {
	CATALOGUES,
	LOCALES,
	LOCALE_KEY,
	_,
	language,
	currentLocale,
	formatDate,
	formatDateTime,
	has,
	initialLocale,
	intlLocale,
	keysOf,
	passkeyStepStrings,
	readerLanguages,
	setLocale,
	startLocale,
	t,
	textIn
} from './index.js';

/** @param {any} catalogue @param {string} key */
const at = (catalogue, key) => key.split('.').reduce((node, part) => node?.[part], catalogue);
/** @param {unknown} text */
const placeholders = (text) => [...String(text).matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
/** every catalogue as it is written, English first */
const WRITTEN = { en, de, es: spanish, fr: french, hi: hindi, it: italian, ru: russian, zh: chinese };
/** the texts of en.js that depend on a number: each holds `one` and `other` */
const NUMBER_TEXTS = keysOf(/** @type {any} */ (en))
	.filter((key) => key.endsWith('.one') && typeof at(en, `${key.slice(0, -4)}.other`) === 'string')
	.map((key) => key.slice(0, -4));
/** a form of such a text that only some languages have (Russian: `few`, `many`), beside `one` and `other` */
const OWN_FORM = /\.(zero|two|few|many)$/;
/** @param {string} key */
const isOwnForm = (key) => OWN_FORM.test(key) && NUMBER_TEXTS.includes(key.replace(OWN_FORM, ''));
/** @param {string} key */
const isForm = (key) => isOwnForm(key) || NUMBER_TEXTS.includes(key.replace(/\.(one|other)$/, ''));

/** a localStorage of its own for each test (vitest runs in Node, which has none) */
function fakeStorage() {
	const items = new Map();
	return {
		getItem: (/** @type {string} */ key) => (items.has(key) ? items.get(key) : null),
		setItem: (/** @type {string} */ key, /** @type {string} */ value) => void items.set(key, String(value)),
		removeItem: (/** @type {string} */ key) => void items.delete(key)
	};
}

describe('the catalogues (#89)', () => {
	beforeEach(() => {
		globalThis.localStorage = /** @type {any} */ (fakeStorage());
	});
	afterEach(() => {
		setLocale('en');
		delete (/** @type {any} */ (globalThis).localStorage);
	});

	// what a new language has to bring (docs/add-a-language.md): this fails until it does
	it('every language is in the list, has the keys and placeholders of English, and its name in each catalogue', () => {
		expect(Object.keys(CATALOGUES).sort()).toEqual([...LOCALES].sort());
		expect(LOCALES[0]).toBe('en');
		const english = keysOf(/** @type {any} */ (en));
		for (const [code, catalogue] of Object.entries(CATALOGUES)) {
			// the keys of English, and beside `one` and `other` the forms the language has of its own
			const keys = keysOf(/** @type {any} */ (catalogue));
			const own = keys.filter(isOwnForm);
			expect(keys.filter((key) => !own.includes(key)), code).toEqual(english);
			for (const key of [...english, ...own]) {
				const text = at(catalogue, key);
				expect(typeof text, `${code}: ${key}`).toBe('string');
				expect(text.trim(), `${code}: ${key}`).not.toBe('');
				// a form of its own is filled like `other`
				const wanted = placeholders(at(en, key.replace(OWN_FORM, '.other')));
				// a form may name the count where English writes the number out ("One design …")
				const named = placeholders(text).filter((name) => !isForm(key) || name !== 'count' || wanted.includes('count'));
				expect(named, `${code}: ${key}`).toEqual(wanted);
			}
			// the list in the header names each language in every language
			for (const other of LOCALES) expect(typeof at(catalogue, `language.${other}`), `${code}: language.${other}`).toBe('string');
		}
	});

	it('the notices are sentences: no hash, DID or command name in them (#110)', () => {
		for (const key of keysOf(/** @type {any} */ (en)).filter((key) => key.startsWith('notify.'))) {
			for (const [code, catalogue] of Object.entries(WRITTEN)) {
				const text = at(catalogue, key);
				// a name or a reason may be filled in; nothing technical
				expect(placeholders(text).filter((name) => name !== 'name'), `${code}: ${key}`).toEqual([]);
				expect(text, `${code}: ${key}`).not.toMatch(/did:|zdpu|orbitdb|ipfs|SEND_ADDRESS|hash|DB\b/i);
				// the closing mark of the language: Hindi ends a sentence with ।, Chinese with 。
				expect(text, `${code}: ${key}`).toMatch(/^\S.*[.!?…।。！？]$/);
			}
		}
	});

	it('the agreed wording of the QR dialog: what scanning the code does (#86)', () => {
		expect(textIn('en', 'qr.shareNow')).toBe('Share right away');
		expect(textIn('de', 'qr.shareNow')).toBe('Sofort teilen');
		expect(textIn('en', 'qr.letThemAsk')).toBe('Let them ask first');
		expect(textIn('de', 'qr.letThemAsk')).toBe('Erst anfragen lassen');
		expect(textIn('en', 'qr.twoWay')).toBe('Also ask for their contact details');
		expect(textIn('de', 'qr.twoWay')).toBe('Auch um ihre Kontaktdaten bitten');
		// since #163 the card waits on the relay for whoever has the code: the sentence says so
		expect(textIn('en', 'qr.summaryBoth')).toBe(
			'Anyone with this code can read this business card for 24 hours, also while your phone is offline. The first person can send you theirs right away; you are asked about anyone after that.'
		);
		expect(textIn('de', 'qr.summaryBoth')).toBe(
			'Wer diesen Code hat, kann diese Visitenkarte 24 Stunden lang lesen, auch wenn dein Telefon offline ist. Die erste Person kann dir ihre sofort schicken; bei allen weiteren wirst du gefragt.'
		);
		expect(textIn('de', 'qr.summaryAsk')).toMatch(/^Nur in deContact scannbar: .* du entscheidest/);
	});

	it('the start screen says when a book that updates itself helps, and German capitalises the tagline (#110, #119)', () => {
		// Nico (#119): in German each word of the tagline starts with a capital, as in the title
		expect(textIn('de', 'gate.tagline')).toBe('Selbstaktualisierend · Lokal · Peer-to-Peer');
		expect(textIn('de', 'meta.title')).toContain(textIn('de', 'gate.tagline'));
		expect(textIn('en', 'gate.tagline')).toBe('self-updating · local · peer-to-peer');
		// one short sentence in the lead
		expect(textIn('de', 'gate.useful')).toBe('So erreichen sie dich auch nach Umzug oder Jobwechsel.');
		expect(textIn('en', 'gate.useful')).toBe('So they can still reach you after you move or change jobs.');
		// the examples, folded away under a question
		expect(textIn('de', 'gate.usefulTitle')).toBe('Wozu ist das gut?');
		expect(textIn('en', 'gate.usefulTitle')).toBe('Why is this useful?');
		for (const example of ['Konferenz', 'Ausbildung', 'Studium', 'Beruf', 'ziehst', 'Stelle', 'soziales Netzwerk', 'du bekommst ihre']) {
			expect(textIn('de', 'gate.usefulText')).toContain(example);
		}
		for (const example of ['conference', 'training', 'university', 'work', 'move', 'jobs', 'social network', 'you get theirs']) {
			expect(textIn('en', 'gate.usefulText')).toContain(example);
		}
		// the words of the parallel change: business cards, not cards
		expect(textIn('de', 'gate.lead')).toContain('Visitenkarten');
		expect(textIn('en', 'gate.lead')).toContain('business cards');
		// the heading says what the app is; its name stands above it
		expect(textIn('de', 'gate.title')).toBe('Dein Adressbuch, das sich selbst aktuell hält');
		expect(textIn('en', 'gate.title')).toBe('Your address book that keeps itself up to date');
	});

	it('the start screen names the four the contact details are not stored with, in every language', () => {
		expect(textIn('de', 'gate.private')).toBe(
			'Deine Kontaktdaten liegen nicht bei Google, Apple, Microsoft oder Meta. Sie sind Ende-zu-Ende verschlüsselt: Nur du und deine Kontakte können sie lesen.'
		);
		expect(textIn('en', 'gate.private')).toBe(
			'Your contact details are not stored with Google, Apple, Microsoft or Meta. They are end-to-end encrypted: only you and your contacts can read them.'
		);
		for (const language of LOCALES) {
			const text = textIn(language, 'gate.private');
			// in this order, and written as the four write themselves
			expect(text.match(/Google|Apple|Microsoft|Meta/g), language).toEqual(['Google', 'Apple', 'Microsoft', 'Meta']);
		}
	});

	it('switches at once and fills in the placeholders', () => {
		expect(currentLocale()).toBe('en');
		expect(t('onboarding.saveAndShare', { name: 'Alice' })).toBe('Save and share with Alice');
		setLocale('de');
		expect(currentLocale()).toBe('de');
		expect(t('onboarding.saveAndShare', { name: 'Alice' })).toBe('Speichern und mit Alice teilen');
		// a placeholder without a value stays visible
		expect(t('onboarding.saveAndShare')).toBe('Speichern und mit {name} teilen');
		expect(t('passkeys.added', { date: '1. Jan.' })).toBe('hinzugefügt am 1. Jan.');
	});

	it('a key German lacks shows in English, never blank; an unknown key shows as itself', () => {
		setLocale('de');
		const saved = /** @type {any} */ (de).onboarding.saveOnly;
		try {
			delete (/** @type {any} */ (de).onboarding.saveOnly);
			expect(t('onboarding.saveOnly')).toBe('Save only');
			/** @type {any} */ (de).onboarding.saveOnly = '';
			expect(t('onboarding.saveOnly')).toBe('Save only');
		} finally {
			/** @type {any} */ (de).onboarding.saveOnly = saved;
		}
		expect(t('onboarding.saveOnly')).toBe('Nur speichern');
		expect(t('no.such.key')).toBe('no.such.key');
		// a branch of the catalogue is not a text
		expect(t('onboarding')).toBe('onboarding');
	});

	it('a count picks the plural form of the language', () => {
		expect(t('contacts.itemRange', { count: 1, min: 1, max: 1, total: 1 })).toBe('1–1 of 1 item');
		expect(t('contacts.itemRange', { count: 3, min: 1, max: 3, total: 3 })).toBe('1–3 of 3 items');
		setLocale('de');
		expect(t('contacts.pageRange', { count: 1, total: 1 })).toBe('von 1 Seite');
		expect(t('contacts.pageRange', { count: 2, total: 2 })).toBe('von 2 Seiten');
		// without a count it is no text
		expect(t('contacts.pageRange')).toBe('contacts.pageRange');
		// French counts none as one, Spanish and Italian as many: the browser's rules, not English's
		const pages = (/** @type {any} */ catalogue, /** @type {'one' | 'other'} */ form, /** @type {number} */ total) =>
			at(catalogue, `contacts.pageRange.${form}`).replace('{total}', String(total));
		expect(textIn('fr', 'contacts.pageRange', { count: 0, total: 0 })).toBe(pages(french, 'one', 0));
		expect(textIn('fr', 'contacts.pageRange', { count: 2, total: 2 })).toBe(pages(french, 'other', 2));
		expect(textIn('es', 'contacts.pageRange', { count: 0, total: 0 })).toBe(pages(spanish, 'other', 0));
		expect(textIn('it', 'contacts.pageRange', { count: 1, total: 1 })).toBe(pages(italian, 'one', 1));
		// Hindi counts none as one too; Chinese has one form for every number
		expect(textIn('hi', 'contacts.pageRange', { count: 0, total: 0 })).toBe(pages(hindi, 'one', 0));
		expect(textIn('hi', 'contacts.pageRange', { count: 2, total: 2 })).toBe(pages(hindi, 'other', 2));
		expect(textIn('zh', 'contacts.pageRange', { count: 1, total: 1 })).toBe(pages(chinese, 'other', 1));
	});

	it('Russian has four forms: 1 and 21 take `one`, 2 `few`, 5 and none `many`', () => {
		const peers = (/** @type {string} */ form, /** @type {number} */ count) => at(russian, `peers.total.${form}`).replace('{count}', String(count));
		expect(new Set(['one', 'few', 'many'].map((form) => at(russian, `peers.total.${form}`))).size).toBe(3);
		for (const [count, form] of /** @type {const} */ ([[1, 'one'], [21, 'one'], [101, 'one'], [2, 'few'], [24, 'few'], [5, 'many'], [11, 'many'], [0, 'many']]))
			expect(textIn('ru', 'peers.total', { count }), String(count)).toBe(peers(form, count));
		// through t() and the store, as components read it
		setLocale('ru');
		expect(t('peers.total', { count: 3 })).toBe(peers('few', 3));
		expect(get(_)('peers.total', { count: 12 })).toBe(peers('many', 12));
		// a language without these forms is not asked for them: German has `one` and `other`
		expect(textIn('de', 'peers.total', { count: 3 })).toBe(at(de, 'peers.total.other').replace('{count}', '3'));
	});

	// what a language with other plural rules has to bring (docs/add-a-language.md)
	it('every language has each form its plural rules pick for a count, and the count in `one` where that is more than 1', () => {
		const counts = Array.from({ length: 201 }, (_, count) => count);
		/** @type {Record<string, string[]>} */
		const picked = {};
		for (const [code, catalogue] of Object.entries(WRITTEN)) {
			const rules = new Intl.PluralRules(code);
			const forms = [...new Set(counts.map((count) => rules.select(count)))].sort();
			picked[code] = forms;
			// Russian: 21, 31, 101 … are `one`, so the text says how many
			const oneOfMany = counts.some((count) => count > 1 && rules.select(count) === 'one');
			for (const text of NUMBER_TEXTS) {
				for (const form of forms) expect(typeof at(catalogue, `${text}.${form}`), `${code}: ${text}.${form}`).toBe('string');
				if (oneOfMany && placeholders(at(en, `${text}.other`)).includes('count'))
					expect(placeholders(at(catalogue, `${text}.one`)), `${code}: ${text}.one`).toContain('count');
			}
			// and no form the rules never pick, but `one` and `other`, which every catalogue has
			const own = keysOf(/** @type {any} */ (catalogue)).filter(isOwnForm).map((key) => key.split('.').pop());
			for (const form of own) expect(forms, `${code}: ${form}`).toContain(form);
		}
		expect(picked.ru).toEqual(['few', 'many', 'one']);
		expect(picked.zh).toEqual(['other']);
		expect(picked.hi).toEqual(['one', 'other']);
	});

	it('components get the same words through the store $_, which changes with each switch', () => {
		const english = get(_);
		expect(get(language)).toBe('en');
		expect(english('nav.contacts')).toBe('Contacts');
		setLocale('de');
		expect(get(language)).toBe('de');
		const german = get(_);
		expect(german).not.toBe(english);
		expect(german('nav.contacts')).toBe('Kontakte');
		expect(german('home.waiting', { name: 'Alice' })).toBe(t('home.waiting', { name: 'Alice' }));
		expect(german('contacts.itemRange', { count: 2, min: 1, max: 2, total: 2 })).toBe('1–2 von 2 Einträgen');
	});

	it('starts in the choice made in Settings, else the browser’s language, else English', () => {
		expect(initialLocale({ stored: null, languages: ['de-DE'] })).toBe('de');
		expect(initialLocale({ stored: null, languages: ['de-AT', 'en'] })).toBe('de');
		expect(initialLocale({ stored: null, languages: ['de'] })).toBe('de');
		expect(initialLocale({ stored: null, languages: ['en-US', 'de-DE'] })).toBe('en');
		// a language the app does not have; `xx` is no language, so none added later breaks this
		expect(initialLocale({ stored: null, languages: ['xx-XX'] })).toBe('en');
		// the language itself, not what its code starts with: "den" is not German
		expect(initialLocale({ stored: null, languages: ['den'] })).toBe('en');
		expect(initialLocale({ stored: null, languages: ['DE-ch'] })).toBe('de');
		expect(initialLocale({ stored: null, languages: [] })).toBe('en');
		expect(initialLocale({ stored: 'en', languages: ['de-DE'] })).toBe('en');
		expect(initialLocale({ stored: 'de', languages: ['en-US'] })).toBe('de');
		expect(initialLocale({ stored: 'xx', languages: ['en-US'] })).toBe('en');
		// Spanish, French and Italian, whatever the region
		expect(initialLocale({ stored: null, languages: ['es-MX', 'en'] })).toBe('es');
		expect(initialLocale({ stored: null, languages: ['fr-CA'] })).toBe('fr');
		expect(initialLocale({ stored: null, languages: ['it-CH', 'de-CH'] })).toBe('it');
		expect(initialLocale({ stored: 'fr', languages: ['de-DE'] })).toBe('fr');
		// Hindi, Russian and Chinese; Chinese in either writing starts in the one the app has
		expect(initialLocale({ stored: null, languages: ['hi-IN', 'en-IN'] })).toBe('hi');
		expect(initialLocale({ stored: null, languages: ['ru-KZ'] })).toBe('ru');
		expect(initialLocale({ stored: null, languages: ['zh-CN'] })).toBe('zh');
		expect(initialLocale({ stored: null, languages: ['zh-Hant-TW', 'en'] })).toBe('zh');
		expect(initialLocale({ stored: 'zh', languages: ['ru-RU'] })).toBe('zh');
	});

	it('every language besides English and German: each shows its own words, and names every language as the others do', () => {
		for (const [code, catalogue] of /** @type {const} */ ([['es', spanish], ['fr', french], ['hi', hindi], ['it', italian], ['ru', russian], ['zh', chinese]])) {
			setLocale(code);
			expect(currentLocale()).toBe(code);
			for (const key of ['nav.settings', 'gate.title', 'onboarding.saveOnly', 'language.label']) {
				expect(t(key), `${code}: ${key}`).toBe(at(catalogue, key));
				expect(t(key), `${code}: ${key}`).not.toBe(at(en, key));
			}
			// a language's own name is the same in every list
			for (const other of LOCALES) expect(t(`language.${other}`)).toBe(at(en, `language.${other}`));
			expect(t('onboarding.saveAndShare', { name: 'Alice' })).toBe(at(catalogue, 'onboarding.saveAndShare').replace('{name}', 'Alice'));
			// as in English, the page's title carries the tagline of the start screen
			expect(at(catalogue, 'meta.title').toLowerCase()).toContain(at(catalogue, 'gate.tagline').toLowerCase());
		}
		expect(at(en, 'language')).toMatchObject({ es: 'Español', fr: 'Français', hi: 'हिन्दी', it: 'Italiano', ru: 'Русский', zh: '简体中文' });
	});

	it('lists what a reader reads: a language chosen in the app, then the browser’s, then the one on screen', () => {
		expect(readerLanguages({ stored: null, languages: ['ar-EG', 'en-US'], current: 'en' })).toEqual(['ar-EG', 'en-US', 'en']);
		expect(readerLanguages({ stored: 'de', languages: ['en-US', 'de-DE'], current: 'de' })).toEqual(['de', 'en-US', 'de-DE']);
		expect(readerLanguages({ stored: 'xx', languages: [], current: 'en' })).toEqual(['en']);
	});

	it('keeps the choice in this browser; a start reads it back', () => {
		setLocale('de');
		expect(localStorage.getItem(LOCALE_KEY)).toBe('de');
		setLocale('xx');
		expect(currentLocale()).toBe('de');
		setLocale('en');
		expect(localStorage.getItem(LOCALE_KEY)).toBe('en');
		localStorage.setItem(LOCALE_KEY, 'de');
		startLocale();
		expect(currentLocale()).toBe('de');
	});

	it('dates and times follow the language on screen, in the browser’s variant of it', () => {
		const when = new Date(Date.UTC(2026, 10, 27, 12, 0, 0));
		expect(intlLocale(['en-US', 'de-DE'])).toBe('en-US');
		expect(intlLocale(['fr-FR'])).toBe('en');
		expect(formatDate(when, ['en-US'])).toBe(new Intl.DateTimeFormat('en-US', { dateStyle: 'medium' }).format(when));
		setLocale('de');
		expect(intlLocale(['en-US', 'de-AT'])).toBe('de-AT');
		expect(intlLocale(['en-US'])).toBe('de');
		expect(formatDate(when, ['en-US'])).toBe('27.11.2026');
		expect(formatDateTime(when.getTime(), ['en-US'])).toMatch(/^27\.11\.2026, \d{2}:\d{2}:\d{2}$/);
	});

	it('the passkey step dialog gets deContact’s wording in every language', () => {
		const strings = passkeyStepStrings();
		expect(Object.keys(strings)).toEqual([...LOCALES]);
		expect(strings.it.purposes.create.why).toBe(at(italian, 'passkeyStep.create.why'));
		expect(strings.en.purposes.create.title).toBe(at(en, 'passkeyStep.create.title'));
		expect(strings.de.purposes.prf.why).toBe(at(de, 'passkeyStep.prf.why'));
		expect(Object.keys(strings.de.purposes)).toEqual(['create', 'prf']);
	});

	it('every key the code names is in the catalogue', () => {
		// node:fs is polyfilled away under Vite: the sources come as text
		/** @type {Record<string, string>} */
		const sources = import.meta.glob(['/src/**/*.{js,svelte}', '!**/*.spec.js'], {
			query: '?raw',
			import: 'default',
			eager: true
		});
		/** @type {string[]} */
		const missing = [];
		let named = 0;
		for (const [file, text] of Object.entries(sources)) {
			// t('a.b') in scripts, $_('a.b') in components
			for (const m of text.matchAll(/(?:\bt|\$_)\(\s*['"]([a-zA-Z]\w*(?:\.\w+)+)['"]/g)) {
				named++;
				if (!has(m[1])) missing.push(`${file}: ${m[1]}`);
			}
		}
		expect(named).toBeGreaterThan(100);
		expect(missing).toEqual([]);
	});
});
