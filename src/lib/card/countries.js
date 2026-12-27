/**
 * The country of an address: an ISO 3166-1 alpha-2 code, picked from a list
 * (CountryPicker.svelte), kept in the address's `countryRegion` (entries.js). The name a
 * person reads comes from the browser (`Intl.DisplayNames`), in the language on screen or
 * the card's: no name of a country is in the catalogues.
 *
 * Cards from before held the country as text, typed by hand: "Germany", "Deutschland",
 * "USA". countryCodeOf maps such a text to its code where it names one country only, in a
 * language the app speaks; any other text stays as it was written, and shows so.
 *
 * Pure: no DOM, no store. Never throws.
 */

/**
 * ISO 3166-1 alpha-2, officially assigned: tzdata iso3166.tab (public domain), current as of
 * ISO/TC 46 N1127 (2024-02-29); and XK, Kosovo, a user-assigned code that the European
 * Commission and most address books use.
 */
export const COUNTRIES = Object.freeze(
	(
		'AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD ' +
		'CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF ' +
		'GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN ' +
		'KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA ' +
		'NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI ' +
		'SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI ' +
		'VN VU WF WS YE YT ZA ZM ZW XK'
	).split(' ')
);

const CODES = new Set(COUNTRIES);

/** the languages a country's name is recognised in: those the app speaks (i18n LOCALES) */
export const NAME_LANGUAGES = Object.freeze(['en', 'de', 'es', 'fr', 'hi', 'it', 'ru', 'zh']);

/**
 * Names people write for a country besides those the browser gives, each for one country
 * only: matched, never shown.
 *
 * @type {readonly [string, string][]}
 */
const ALIASES = Object.freeze([
	['US', 'USA'],
	['US', 'U.S.A.'],
	['US', 'U.S.'],
	['US', 'United States of America'],
	['US', 'Vereinigte Staaten von Amerika'],
	['GB', 'UK'],
	['GB', 'U.K.'],
	['GB', 'Great Britain'],
	// Großbritannien too: ß is compared as ss
	['GB', 'Grossbritannien'],
	['CZ', 'Czech Republic'],
	['CZ', 'Tschechische Republik'],
	['TR', 'Turkey'],
	['NL', 'Holland'],
	['CI', 'Ivory Coast'],
	['MM', 'Burma'],
	['SZ', 'Swaziland'],
	['TL', 'East Timor'],
	['RU', 'Russian Federation'],
	// the same names as people write them in Spanish, French and Italian
	['US', 'EE.UU.'],
	['US', 'Estados Unidos de América'],
	['US', 'États-Unis d’Amérique'],
	['US', 'Stati Uniti d’America'],
	['GB', 'Gran Bretaña'],
	['GB', 'Grande-Bretagne'],
	['GB', 'Gran Bretagna'],
	['CZ', 'República Checa'],
	['CZ', 'République tchèque'],
	['CZ', 'Repubblica Ceca'],
	['NL', 'Holanda'],
	['NL', 'Hollande'],
	['NL', 'Olanda'],
	['CI', 'Costa de Marfil'],
	['MM', 'Birmania'],
	['MM', 'Birmanie'],
	// … and in Hindi, Russian and Chinese; where the browser has one name with the other in
	// brackets ("Мьянма (Бирма)") or only the short form ("ОАЭ"), each alone and the full name
	['US', 'संयुक्त राज्य अमेरिका'],
	['US', 'यूएसए'],
	['GB', 'ब्रिटेन'],
	['GB', 'ग्रेट ब्रिटेन'],
	['GB', 'यूके'],
	['CZ', 'चेक गणराज्य'],
	['NL', 'हॉलैंड'],
	['CI', 'आइवरी कोस्ट'],
	['MM', 'म्यांमार'],
	['MM', 'बर्मा'],
	['RU', 'रूसी संघ'],
	['IN', 'इंडिया'],
	['IN', 'हिंदुस्तान'],
	['AE', 'यूएई'],
	['US', 'Соединённые Штаты Америки'],
	['GB', 'Соединённое Королевство'],
	['CZ', 'Чешская Республика'],
	['NL', 'Голландия'],
	['CI', 'Берег Слоновой Кости'],
	['MM', 'Мьянма'],
	['MM', 'Бирма'],
	['RU', 'Российская Федерация'],
	['KR', 'Южная Корея'],
	['KP', 'Северная Корея'],
	['AE', 'Объединённые Арабские Эмираты'],
	['BY', 'Белоруссия'],
	['MD', 'Молдавия'],
	['CD', 'Демократическая Республика Конго'],
	['CG', 'Республика Конго'],
	['US', '美利坚合众国'],
	['GB', '联合王国'],
	['GB', '大不列颠'],
	['CZ', '捷克共和国'],
	['CI', '象牙海岸'],
	['RU', '俄罗斯联邦'],
	['RU', '俄国'],
	['KR', '大韩民国'],
	['KR', '南韩'],
	['KP', '北朝鲜'],
	['KP', '北韩'],
	['AE', '阿联酋'],
	// 刚果（金） and 刚果（布） as they are written without the brackets, and in full
	['CD', '刚果金'],
	['CD', '刚果民主共和国'],
	['CG', '刚果布'],
	['CG', '刚果共和国']
]);

/**
 * Names more than one country goes by: never mapped, whatever a browser calls one of them
 * (a browser that names CG just "Congo" would otherwise decide for the person).
 *
 * @type {readonly [string, string[]][]}
 */
const AMBIGUOUS = Object.freeze([
	['Congo', ['CD', 'CG']],
	['Kongo', ['CD', 'CG']],
	['Korea', ['KR', 'KP']],
	['Virgin Islands', ['VG', 'VI']],
	['Jungferninseln', ['VG', 'VI']],
	['Corea', ['KR', 'KP']],
	['Corée', ['KR', 'KP']],
	['Islas Vírgenes', ['VG', 'VI']],
	['Îles Vierges', ['VG', 'VI']],
	['Isole Vergini', ['VG', 'VI']],
	['कांगो', ['CD', 'CG']],
	['Конго', ['CD', 'CG']],
	['刚果', ['CD', 'CG']],
	['कोरिया', ['KR', 'KP']],
	['Корея', ['KR', 'KP']],
	['वर्जिन द्वीपसमूह', ['VG', 'VI']],
	['Виргинские острова', ['VG', 'VI']],
	['维尔京群岛', ['VG', 'VI']]
]);

/**
 * Whether `value` is one of COUNTRIES, as it is kept: two capital letters.
 *
 * @param {unknown} value
 * @returns {value is string}
 */
export const isCountryCode = (value) => typeof value === 'string' && CODES.has(value);

/** @typedef {'long' | 'short'} NameStyle */

/** @type {Map<string, Intl.DisplayNames | undefined>} */
const displayNamesCache = new Map();
/**
 * The browser's names of regions in `locale`, or undefined where it has none.
 *
 * @param {string} locale
 * @param {NameStyle} [style]
 * @returns {Intl.DisplayNames | undefined}
 */
function displayNames(locale, style = 'long') {
	const key = `${locale}|${style}`;
	if (displayNamesCache.has(key)) return displayNamesCache.get(key);
	let names;
	try {
		names = new Intl.DisplayNames([locale || 'en'], { type: 'region', style, fallback: 'code' });
	} catch {
		names = locale && locale !== 'en' ? displayNames('en', style) : undefined;
	}
	displayNamesCache.set(key, names);
	return names;
}

/**
 * A country's name as the browser gives it; undefined where it has none.
 *
 * @param {string} code
 * @param {string} locale
 * @param {NameStyle} [style]
 */
function nameIn(code, locale, style = 'long') {
	try {
		const name = displayNames(locale, style)?.of(code);
		return name && name !== code ? name : undefined;
	} catch {
		return undefined;
	}
}

/**
 * A country's name in `locale` (a BCP 47 tag): "Germany", "Deutschland"; the code where the
 * browser knows none. Anything that is no code comes back as it is.
 *
 * @param {string} code
 * @param {string} [locale]
 * @returns {string}
 */
export function countryName(code, locale = 'en') {
	if (!isCountryCode(code)) return typeof code === 'string' ? code : '';
	return nameIn(code, locale) ?? code;
}

/**
 * Words a name is matched without: "Saint" however it is written, "and" in either language,
 * no "the".
 *
 * @type {Readonly<Record<string, string>>}
 */
const WORDS = Object.freeze({ st: 'saint', sankt: 'saint', und: 'and', the: '' });

/**
 * A text as it is compared: without accents, case, punctuation and spaces that say nothing
 * ("Côte d’Ivoire" and "cote divoire", "Bosnia & Herzegovina" and "Bosnia and Herzegovina").
 *
 * Only the accents that stand on a letter go (U+0300–036F: é is e, й is и). The marks of
 * other scripts are part of the word: in Hindi they are the vowels, and without them टोगो
 * (Togo) and टोंगा (Tonga) would be one name.
 *
 * @param {string} text
 */
function keyOf(text) {
	return String(text)
		.normalize('NFKD')
		.replace(/[\u0300-\u036f]/g, '')
		.toLowerCase()
		.replace(/ß/g, 'ss')
		.replace(/&/g, ' and ')
		.replace(/[.'’ʼ]/g, '')
		.split(/[^\p{L}\p{M}\p{N}]+/u)
		.map((word) => (Object.hasOwn(WORDS, word) ? WORDS[word] : word))
		.filter(Boolean)
		.join(' ');
}

/** @type {Readonly<Record<string, string>>} */
const UMLAUTS = Object.freeze({ ä: 'ae', ö: 'oe', ü: 'ue', Ä: 'Ae', Ö: 'Oe', Ü: 'Ue' });
/** a German name as it is written without umlauts too: "Oesterreich" @param {string} text */
const withoutUmlauts = (text) => text.replace(/[äöüÄÖÜ]/g, (letter) => UMLAUTS[letter]);

/** the keys a name is found by: as it is, and without umlauts @param {string} name */
const keysOfName = (name) =>
	[...new Set([keyOf(name), keyOf(withoutUmlauts(name))])].filter(Boolean);

/**
 * Every name of a country in `languages`, the browser's long and short ones, and its aliases.
 *
 * @param {string} code
 * @param {readonly string[]} languages
 * @returns {string[]}
 */
function namesOf(code, languages) {
	const names = [];
	for (const language of languages) {
		for (const style of /** @type {NameStyle[]} */ (['long', 'short'])) {
			const name = nameIn(code, language, style);
			if (name) names.push(name);
		}
	}
	for (const [alias, name] of ALIASES) if (alias === code) names.push(name);
	return names;
}

/** @type {Map<string, string> | undefined} */
let index;
/** the code of each name that one country alone goes by, by its key; built once */
function nameIndex() {
	if (index) return index;
	/** @type {Map<string, Set<string>>} */
	const codesByKey = new Map();
	/** @param {string} name @param {string} code */
	const add = (name, code) => {
		for (const key of keysOfName(name)) {
			const codes = codesByKey.get(key) ?? new Set();
			codes.add(code);
			codesByKey.set(key, codes);
		}
	};
	for (const code of COUNTRIES) for (const name of namesOf(code, NAME_LANGUAGES)) add(name, code);
	for (const [name, codes] of AMBIGUOUS) for (const code of codes) add(name, code);
	index = new Map();
	for (const [key, codes] of codesByKey) if (codes.size === 1) index.set(key, [...codes][0]);
	return index;
}

/**
 * The code of a country as it is kept or written: a code in any case ("de" is DE); a name
 * one country alone goes by in a language the app speaks, written however (accents, case,
 * spaces, "&" or "and"); a few names people write besides ("USA", "UK"). Anything else, and
 * a name more than one country goes by ("Congo"): undefined, never a guess.
 *
 * @param {unknown} value
 * @returns {string | undefined}
 */
export function countryCodeOf(value) {
	if (typeof value !== 'string') return undefined;
	const text = value.trim();
	if (!text) return undefined;
	if (/^[a-z]{2}$/i.test(text) && CODES.has(text.toUpperCase())) return text.toUpperCase();
	return nameIndex().get(keyOf(text));
}

/**
 * A country as a person reads it: its name in `locale` where the value is or maps to a code
 * (countryCodeOf), else the value as it was written.
 *
 * @param {unknown} value an address's `countryRegion`
 * @param {string} [locale]
 * @returns {string}
 */
export function countryText(value, locale = 'en') {
	const code = countryCodeOf(value);
	if (code) return countryName(code, locale);
	return typeof value === 'string' ? value : '';
}

/** @type {Map<string, readonly { code: string, name: string }[]>} */
const lists = new Map();

/**
 * Every country with its name in `locale`, sorted by name as that language sorts: the
 * picker's list.
 *
 * @param {string} [locale]
 * @returns {readonly { code: string, name: string }[]}
 */
export function countriesFor(locale = 'en') {
	const listed = lists.get(locale);
	if (listed) return listed;
	let collator;
	try {
		collator = new Intl.Collator([locale || 'en']);
	} catch {
		collator = new Intl.Collator(['en']);
	}
	const list = Object.freeze(
		COUNTRIES.map((code) => Object.freeze({ code, name: countryName(code, locale) })).sort((a, b) =>
			collator.compare(a.name, b.name)
		)
	);
	lists.set(locale, list);
	return list;
}

/** @type {Map<string, Map<string, string[]>>} */
const searches = new Map();
/**
 * The keys a country is searched by in the picker: its names in `locale` and in the languages
 * the app speaks, and its aliases.
 *
 * @param {string} code
 * @param {string} locale
 * @returns {string[]}
 */
function searchKeysOf(code, locale) {
	let byCode = searches.get(locale);
	if (!byCode) {
		byCode = new Map();
		searches.set(locale, byCode);
	}
	let keys = byCode.get(code);
	if (!keys) {
		const languages = [...new Set([locale || 'en', ...NAME_LANGUAGES])];
		keys = [...new Set(namesOf(code, languages).flatMap(keysOfName))];
		byCode.set(code, keys);
	}
	return keys;
}

/**
 * Whether a country is one a person may mean who typed `typed` into the picker: a word of
 * one of its names (in `locale`, in a language the app speaks, or a name it goes by)
 * starts with it, or it is the code. Chinese writes no spaces between words: there, any
 * part of a name fits. Nothing typed: every country.
 *
 * @param {string} code
 * @param {string} typed
 * @param {string} [locale]
 */
export function countryMatches(code, typed, locale = 'en') {
	if (typeof typed !== 'string') return true;
	const wanted = keyOf(typed);
	if (!wanted) return true;
	if (typed.trim().toUpperCase() === code) return true;
	const anywhere = /\p{Script=Han}/u.test(wanted);
	return searchKeysOf(code, locale).some(
		(key) => key.startsWith(wanted) || key.includes(` ${wanted}`) || (anywhere && key.includes(wanted))
	);
}
