import { describe, expect, it } from 'vitest';
import {
	COUNTRIES,
	NAME_LANGUAGES,
	countriesFor,
	countryCodeOf,
	countryMatches,
	countryName,
	countryText,
	isCountryCode
} from './countries.js';
import { LOCALES } from '../i18n/index.js';
import { entriesOf, withEntries } from './entries.js';
import { toVCard } from './vcard.js';

describe('the countries (ISO 3166-1 alpha-2)', () => {
	it('are the 249 codes of tzdata iso3166.tab and XK, each once, in capitals', () => {
		expect(COUNTRIES).toHaveLength(250);
		expect(new Set(COUNTRIES).size).toBe(250);
		expect(COUNTRIES.every((code) => /^[A-Z]{2}$/.test(code))).toBe(true);
		for (const code of ['DE', 'AT', 'CH', 'US', 'GB', 'XK', 'AQ', 'SS'])
			expect(COUNTRIES).toContain(code);
		// not countries of the list: the EU, the UK as people write it, a code for "unknown"
		for (const code of ['EU', 'UK', 'ZZ']) expect(isCountryCode(code)).toBe(false);
		expect(isCountryCode('de')).toBe(false);
		expect(isCountryCode('DE')).toBe(true);
	});

	it('are recognised by name in every language the app speaks', () => {
		expect([...NAME_LANGUAGES].sort()).toEqual([...LOCALES].sort());
	});
});

describe('a country by its name', () => {
	it('in English and in German, from the browser', () => {
		expect(countryName('DE', 'en')).toBe('Germany');
		expect(countryName('DE', 'de')).toBe('Deutschland');
		expect(['es', 'fr', 'it'].map((language) => countryName('DE', language))).toEqual(['Alemania', 'Allemagne', 'Germania']);
		expect(['hi', 'ru', 'zh'].map((language) => countryName('DE', language))).toEqual(['जर्मनी', 'Германия', '德国']);
		expect(countryName('CH', 'de')).toBe('Schweiz');
		expect(countryName('XK', 'en')).toBe('Kosovo');
		expect(countryName('SA', 'ar')).toBe('المملكة العربية السعودية');
	});

	it('is the code where it is no language, and anything that is no code as it is', () => {
		expect(countryName('DE', '')).toBe('Germany');
		expect(countryName('DE', 'not a language!')).toBe('Germany');
		expect(countryName('Musterland', 'de')).toBe('Musterland');
		expect(countryName(/** @type {any} */ (undefined), 'de')).toBe('');
	});
});

describe('the code of a country as it is kept or was written', () => {
	it('a code in any case', () => {
		expect(countryCodeOf('DE')).toBe('DE');
		expect(countryCodeOf('de')).toBe('DE');
		expect(countryCodeOf(' at ')).toBe('AT');
		expect(countryCodeOf('xk')).toBe('XK');
	});

	it('a name in English or German, whatever its case, accents and spaces', () => {
		expect(countryCodeOf('Germany')).toBe('DE');
		expect(countryCodeOf('  GERMANY ')).toBe('DE');
		expect(countryCodeOf('Deutschland')).toBe('DE');
		expect(countryCodeOf('Österreich')).toBe('AT');
		expect(countryCodeOf('Osterreich')).toBe('AT');
		expect(countryCodeOf('Oesterreich')).toBe('AT');
		expect(countryCodeOf('Schweiz')).toBe('CH');
		expect(countryCodeOf('Switzerland')).toBe('CH');
		expect(countryCodeOf('Côte d’Ivoire')).toBe('CI');
		expect(countryCodeOf('cote divoire')).toBe('CI');
		expect(countryCodeOf('Bosnia and Herzegovina')).toBe('BA');
		expect(countryCodeOf('Bosnia & Herzegovina')).toBe('BA');
		expect(countryCodeOf('Bosnien und Herzegowina')).toBe('BA');
		expect(countryCodeOf('Saint Lucia')).toBe('LC');
		expect(countryCodeOf('St. Lucia')).toBe('LC');
		expect(countryCodeOf('The Netherlands')).toBe('NL');
		expect(countryCodeOf('Vereinigtes Königreich')).toBe('GB');
	});

	it('a name people write besides, where it is one country only', () => {
		expect(countryCodeOf('USA')).toBe('US');
		expect(countryCodeOf('U.S.A.')).toBe('US');
		expect(countryCodeOf('United States of America')).toBe('US');
		expect(countryCodeOf('UK')).toBe('GB');
		expect(countryCodeOf('Great Britain')).toBe('GB');
		expect(countryCodeOf('Großbritannien')).toBe('GB');
		expect(countryCodeOf('Grossbritannien')).toBe('GB');
		expect(countryCodeOf('Czech Republic')).toBe('CZ');
		expect(countryCodeOf('Holland')).toBe('NL');
		expect(countryCodeOf('Turkey')).toBe('TR');
		expect(countryCodeOf('Türkei')).toBe('TR');
	});

	it('a name in Spanish, French or Italian, and the names people write besides in them', () => {
		for (const name of ['Alemania', 'Allemagne', 'Germania']) expect(countryCodeOf(name), name).toBe('DE');
		for (const name of ['Suiza', 'Suisse', 'Svizzera']) expect(countryCodeOf(name), name).toBe('CH');
		for (const name of ['España', 'Espana', 'Espagne', 'Spagna']) expect(countryCodeOf(name), name).toBe('ES');
		for (const name of ['Estados Unidos', 'EE. UU.', 'EE.UU.', 'EEUU', 'États-Unis', 'Etats-Unis', 'Stati Uniti', "Stati Uniti d'America"])
			expect(countryCodeOf(name), name).toBe('US');
		for (const name of ['Reino Unido', 'Gran Bretaña', 'Royaume-Uni', 'Grande-Bretagne', 'Regno Unito', 'Gran Bretagna'])
			expect(countryCodeOf(name), name).toBe('GB');
		for (const name of ['Países Bajos', 'Holanda', 'Pays-Bas', 'Hollande', 'Paesi Bassi', 'Olanda']) expect(countryCodeOf(name), name).toBe('NL');
		for (const name of ['Costa de Marfil', "Costa d'Avorio"]) expect(countryCodeOf(name), name).toBe('CI');
		// two letters are a code first: RU is Russia, though Spanish shortens Reino Unido so
		expect(countryCodeOf('RU')).toBe('RU');
		expect(countryCodeOf('Corea del Sur')).toBe('KR');
		expect(countryCodeOf('Corée du Nord')).toBe('KP');
	});

	it('a name in Hindi, Russian or Chinese, and the names people write besides in them', () => {
		for (const name of ['जर्मनी', 'Германия', 'германия', '德国']) expect(countryCodeOf(name), name).toBe('DE');
		for (const name of ['भारत', 'इंडिया', 'Индия', '印度']) expect(countryCodeOf(name), name).toBe('IN');
		for (const name of ['अमेरिका', 'संयुक्त राज्य अमेरिका', 'США', 'сша', 'Соединённые Штаты Америки', 'Соединенные Штаты Америки', '美国', '美利坚合众国'])
			expect(countryCodeOf(name), name).toBe('US');
		for (const name of ['ब्रिटेन', 'यूके', 'Великобритания', 'Соединённое Королевство', '英国', '联合王国']) expect(countryCodeOf(name), name).toBe('GB');
		for (const name of ['Россия', 'Российская Федерация', 'रूस', '俄罗斯', '俄国']) expect(countryCodeOf(name), name).toBe('RU');
		// the browser has one name with the other in brackets, or only the short form: each alone too
		for (const name of ['Мьянма', 'Бирма', 'Мьянма (Бирма)', 'म्यांमार', 'बर्मा']) expect(countryCodeOf(name), name).toBe('MM');
		for (const name of ['ОАЭ', 'Объединённые Арабские Эмираты', '阿联酋']) expect(countryCodeOf(name), name).toBe('AE');
		for (const name of ['刚果（金）', '刚果(金)', '刚果金', '刚果民主共和国']) expect(countryCodeOf(name), name).toBe('CD');
		expect(countryCodeOf('Южная Корея')).toBe('KR');
		expect(countryCodeOf('韩国')).toBe('KR');
		expect(countryCodeOf('उत्तर कोरिया')).toBe('KP');
	});

	it('the marks of a script that writes its vowels with them stay: two countries are not one', () => {
		// without their vowel signs both would read टग
		expect(countryCodeOf('टोगो')).toBe('TG');
		expect(countryCodeOf('टोंगा')).toBe('TO');
		// an accent on a letter still says nothing, in Cyrillic as in Latin
		expect(countryCodeOf('Кот-д’Ивуар')).toBe('CI');
		expect(countryCodeOf('Кот-дИвуар')).toBe('CI');
		expect(countryCodeOf('Cote dIvoire')).toBe('CI');
	});

	it('never a guess: a name more than one country goes by, or none, is no code', () => {
		for (const name of ['Congo', 'Kongo', 'Korea', 'Corea', 'Corée', 'Virgin Islands', 'Jungferninseln', 'Islas Vírgenes', 'Îles Vierges', 'Isole Vergini'])
			expect(countryCodeOf(name), name).toBeUndefined();
		for (const name of ['कांगो', 'Конго', '刚果', 'कोरिया', 'Корея', 'वर्जिन द्वीपसमूह', 'Виргинские острова', '维尔京群岛'])
			expect(countryCodeOf(name), name).toBeUndefined();
		// the one meant, said in full
		expect(countryCodeOf('South Korea')).toBe('KR');
		expect(countryCodeOf('Südkorea')).toBe('KR');
		expect(countryCodeOf('Congo - Kinshasa')).toBe('CD');
		for (const text of ['Musterland', 'Niemcy', 'EU', 'Europe', 'Bavaria', 'Germ'])
			expect(countryCodeOf(text), text).toBeUndefined();
	});

	it('nothing for anything that is no text, or empty', () => {
		for (const value of [undefined, null, 49, {}, ['DE'], '', '   '])
			expect(countryCodeOf(value)).toBeUndefined();
	});
});

describe('a country as a person reads it', () => {
	it('its name where it is or names a code, else as it was written', () => {
		expect(countryText('DE', 'de')).toBe('Deutschland');
		expect(countryText('Germany', 'de')).toBe('Deutschland');
		expect(countryText('deutschland', 'en')).toBe('Germany');
		expect(countryText('Musterland', 'de')).toBe('Musterland');
		expect(countryText('Congo', 'de')).toBe('Congo');
		expect(countryText('', 'de')).toBe('');
		expect(countryText(undefined)).toBe('');
	});
});

describe('the list for the picker', () => {
	it('has every country, by its name in the language, sorted as that language sorts', () => {
		const german = countriesFor('de');
		expect(german).toHaveLength(COUNTRIES.length);
		expect(german.find((it) => it.code === 'DE')?.name).toBe('Deutschland');
		const names = german.map((it) => it.name);
		const collator = new Intl.Collator('de');
		expect([...names].sort(collator.compare)).toEqual(names);
		// Ä sorts with A in German
		expect(names.indexOf('Ägypten')).toBeLessThan(names.indexOf('Albanien'));
		expect(countriesFor('en').find((it) => it.code === 'DE')?.name).toBe('Germany');
		// the same list each time
		expect(countriesFor('de')).toBe(german);
	});

	it('fits what was typed: a word of a name that starts with it, in any language the app speaks, or the code', () => {
		const fitting = (/** @type {string} */ typed, /** @type {string} */ locale) =>
			countriesFor(locale)
				.filter((it) => countryMatches(it.code, typed, locale))
				.map((it) => it.code);
		expect(fitting('deu', 'de')).toEqual(['DE']);
		// in German, the English name finds it too
		expect(fitting('germ', 'de')).toEqual(['DE']);
		expect(fitting('kingdom', 'en')).toEqual(['GB']);
		expect(fitting('usa', 'de')).toEqual(['US']);
		expect(fitting('ch', 'de')).toContain('CH');
		expect(fitting('österr', 'en')).toEqual(['AT']);
		expect(fitting('oster', 'en')).toEqual(['AT']);
		// in Hindi and Russian a word of the name, in Chinese any part of it: it writes no spaces
		expect(fitting('भार', 'hi')).toEqual(['IN']);
		expect(fitting('герм', 'ru')).toEqual(['DE']);
		expect(fitting('德国', 'zh')).toEqual(['DE']);
		expect(fitting('德', 'zh')).toContain('GP');
		expect(fitting('大利亚', 'zh')).toEqual(['AU']);
		expect(fitting('ermany', 'en')).toEqual([]);
		// more than one fits: the picker lists them
		expect(fitting('congo', 'en')).toEqual(['CG', 'CD']);
		expect(fitting('', 'de')).toHaveLength(COUNTRIES.length);
		expect(fitting('zzzz', 'de')).toEqual([]);
	});
});

describe('a card of before, with its country as text', () => {
	/** @param {string} countryRegion @param {Record<string, Record<string, string>>} [alt] */
	const card = (countryRegion, alt) => ({
		firstName: 'Alice',
		addresses: [
			{
				label: 'home',
				street: 'Wolkenweg 1',
				postalCode: '12345',
				city: 'Musterstadt',
				countryRegion,
				...(alt ? { alt } : {})
			}
		]
	});

	it('reads as the code where the text names one country; any other text as written', () => {
		expect(entriesOf(card('Germany')).addresses[0].countryRegion).toBe('DE');
		expect(entriesOf(card('Deutschland')).addresses[0].countryRegion).toBe('DE');
		expect(entriesOf(card('Musterland')).addresses[0].countryRegion).toBe('Musterland');
		expect(entriesOf(card('Congo')).addresses[0].countryRegion).toBe('Congo');
	});

	it('is saved with the code where the text names one country; any other text as written', () => {
		expect(withEntries(card(' Germany ')).addresses[0].countryRegion).toBe('DE');
		expect(withEntries(card('Germany')).countryRegion).toBe('DE');
		expect(withEntries(card('Musterland')).addresses[0].countryRegion).toBe('Musterland');
	});

	it('keeps the country in another language only while it is text: a code names it in every language', () => {
		const alt = { ar: { city: 'مدينة', countryRegion: 'ألمانيا' } };
		expect(entriesOf(card('Germany', alt)).addresses[0].alt).toEqual({ ar: { city: 'مدينة' } });
		expect(withEntries(card('Germany', alt)).addresses[0].alt).toEqual({ ar: { city: 'مدينة' } });
		expect(
			entriesOf(card('DE', { en: { countryRegion: 'Germany' } })).addresses[0]
		).not.toHaveProperty('alt');
		expect(entriesOf(card('Musterland', alt)).addresses[0].alt).toEqual(alt);
	});

	it('goes into a vCard by its name, not its code', () => {
		const adr = (/** @type {string} */ text) =>
			text.split('\r\n').find((line) => line.startsWith('ADR'));
		expect(adr(toVCard(card('DE'), { locale: 'de' }))).toBe(
			'ADR;TYPE=HOME:;;Wolkenweg 1;Musterstadt;;12345;Deutschland'
		);
		expect(adr(toVCard(card('Germany')))).toBe(
			'ADR;TYPE=HOME:;;Wolkenweg 1;Musterstadt;;12345;Germany'
		);
		expect(adr(toVCard(card('Musterland')))).toBe(
			'ADR;TYPE=HOME:;;Wolkenweg 1;Musterstadt;;12345;Musterland'
		);
	});
});
