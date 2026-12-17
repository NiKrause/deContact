import { describe, expect, it } from 'vitest';
import { askLink, escapeText, fold, toVCard, vCardFileName } from './vcard.js';

/** a vCard's content lines, unfolded, as [name with parameters, value] */
function parse(text) {
	expect(text.endsWith('\r\n')).toBe(true);
	const unfolded = text.replace(/\r\n /g, '');
	return unfolded
		.split('\r\n')
		.filter(Boolean)
		.map((line) => {
			const colon = line.indexOf(':');
			return [line.slice(0, colon), line.slice(colon + 1)];
		});
}
const names = (text) => parse(text).map(([name]) => name.split(';')[0]);

const alice = {
	owner: 'did:key:z6MkAlice',
	firstName: 'Alice',
	lastName: 'Wolkenfabrik',
	organization: 'Wolkenfabrik Hosting GmbH',
	phones: [
		{ label: 'mobile', value: '+49 170 0000000' },
		{ label: 'work', value: '+49 30 0000000' }
	],
	emails: [{ label: 'work', value: 'alice@example.com' }],
	addresses: [{ label: 'work', street: 'Musterstraße 1', postalCode: '12345', city: 'Musterstadt', countryRegion: 'Deutschland' }],
	social: [
		{ network: 'github', handle: 'alice-example' },
		{ network: 'other', handle: 'javascript:alert(1)' }
	],
	notes: 'never in a vCard',
	sharedAddress: '/orbitdb/zdpuExample'
};

describe('a card as a vCard (#146)', () => {
	it('holds name, organisation, phones, emails, addresses and linked profiles, with their types', () => {
		const lines = parse(toVCard(alice));
		expect(lines[0]).toEqual(['BEGIN', 'VCARD']);
		expect(lines[1]).toEqual(['VERSION', '3.0']);
		expect(lines.at(-1)).toEqual(['END', 'VCARD']);
		expect(lines).toContainEqual(['N', 'Wolkenfabrik;Alice;;;']);
		expect(lines).toContainEqual(['FN', 'Alice Wolkenfabrik']);
		expect(lines).toContainEqual(['ORG', 'Wolkenfabrik Hosting GmbH']);
		expect(lines).toContainEqual(['TEL;TYPE=CELL', '+49 170 0000000']);
		expect(lines).toContainEqual(['TEL;TYPE=WORK', '+49 30 0000000']);
		expect(lines).toContainEqual(['EMAIL;TYPE=INTERNET,WORK', 'alice@example.com']);
		// the country by its name, in the language on screen where the card does not say its own
		expect(lines).toContainEqual(['ADR;TYPE=WORK', ';;Musterstraße 1;Musterstadt;;12345;Germany']);
		expect(lines).toContainEqual(['URL', 'https://github.com/alice-example']);
	});

	it('names the country, never its code: in the language of the card, else the one on screen', () => {
		/** @param {object} card @param {{ locale?: string }} [extra] */
		const adr = (card, extra) => parse(toVCard(card, extra)).find((/** @type {string[]} */ [name]) => name.startsWith('ADR'))?.[1];
		/** @param {string} countryRegion */
		const at = (countryRegion) => ({ ...alice, addresses: [{ ...alice.addresses[0], countryRegion }] });
		expect(adr(at('DE'))).toBe(';;Musterstraße 1;Musterstadt;;12345;Germany');
		expect(adr(at('DE'), { locale: 'de' })).toBe(';;Musterstraße 1;Musterstadt;;12345;Deutschland');
		expect(adr({ ...at('DE'), lang: 'de' }, { locale: 'en' })).toBe(';;Musterstraße 1;Musterstadt;;12345;Deutschland');
		// a country written as text that names none stays as it was written
		expect(adr(at('Musterland'), { locale: 'de' })).toBe(';;Musterstraße 1;Musterstadt;;12345;Musterland');
		expect(adr(at(''))).toBe(';;Musterstraße 1;Musterstadt;;12345;');
	});

	it('leaves out what is not part of the card for others: DID, book address, notes, unlinked profiles', () => {
		const text = toVCard(alice);
		for (const secret of ['did:key', '/orbitdb/', 'never in a vCard', 'javascript:']) expect(text).not.toContain(secret);
	});

	it('carries the way back into deContact and the note, only as an http(s) link', () => {
		const link = askLink('https://example.com/deContact/', 'did:key:z6MkAlice?peer=12D3KooWExample');
		expect(link).toBe('https://example.com/deContact/#/?ask=did%3Akey%3Az6MkAlice%3Fpeer%3D12D3KooWExample');
		const lines = parse(toVCard(alice, { link, note: `Always up to date there: ${link}` }));
		expect(lines).toContainEqual(['URL', link]);
		expect(lines).toContainEqual(['NOTE', `Always up to date there: ${link}`]);
		expect(names(toVCard(alice, { link: 'javascript:alert(1)' }))).toEqual(names(toVCard(alice)));
		expect(names(toVCard(alice, { link: 'https://example.com/\r\nTEL:1' }))).toEqual(names(toVCard(alice)));
	});

	it('cannot be given properties of its own through a name or a field', () => {
		const hostile = {
			firstName: 'Mallory\r\nTEL:+1 555',
			lastName: 'Example;X-EVIL:1',
			organization: 'Org,\nEND:VCARD\nBEGIN:VCARD',
			phones: [{ label: 'mobile', value: '+1\nURL:https://evil.example.com' }],
			emails: [{ label: 'work\nX', value: 'a@example.com\r\nNOTE:hi' }],
			addresses: [{ label: 'home', street: 'Street\n1;2', postalCode: '1\u0000', city: 'City,\\', countryRegion: '' }]
		};
		const text = toVCard(hostile, { note: 'line one\nline two' });
		expect(names(text)).toEqual(['BEGIN', 'VERSION', 'N', 'FN', 'ORG', 'TEL', 'EMAIL', 'ADR', 'NOTE', 'END']);
		const lines = parse(text);
		expect(lines).toContainEqual(['N', 'Example\\;X-EVIL:1;Mallory\\nTEL:+1 555;;;']);
		expect(lines).toContainEqual(['NOTE', 'line one\\nline two']);
		expect(text).not.toContain('\u0000');
	});

	it('escapes as RFC 2426 asks, and folds long lines without splitting a character', () => {
		expect(escapeText('a\\b,c;d\ne')).toBe('a\\\\b\\,c\\;d\\ne');
		const long = `NOTE:${'ä'.repeat(100)}`;
		const folded = fold(long);
		for (const line of folded.split('\r\n')) expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
		expect(folded.replace(/\r\n /g, '')).toBe(long);
	});

	it('takes a photo the app prepared, as JPEG in base64, and nothing that is not base64', () => {
		expect(parse(toVCard(alice, { photo: { type: 'JPEG', base64: 'AAEC' } }))).toContainEqual(['PHOTO;ENCODING=b;TYPE=JPEG', 'AAEC']);
		expect(names(toVCard(alice, { photo: { type: 'JPEG', base64: 'AA\r\nTEL:1' } }))).not.toContain('PHOTO');
		expect(names(toVCard(alice, { photo: { type: 'SVG', base64: 'AAEC' } }))).not.toContain('PHOTO');
	});

	it('names the file after the person, in letters, digits, dots and dashes', () => {
		expect(vCardFileName(alice)).toBe('Alice-Wolkenfabrik.vcf');
		expect(vCardFileName({ firstName: '../../etc', lastName: 'passwd' })).toBe('etc-passwd.vcf');
		expect(vCardFileName({})).toBe('contact.vcf');
	});
});

describe('the title and other languages in a vCard (docs/business-card-templates.md)', () => {
	const mohammed = {
		lang: 'en',
		firstName: 'Mohammed',
		lastName: 'Abdullah',
		organization: 'Desert Cloud LLC',
		title: 'Managing director',
		alt: { ar: { firstName: 'محمد', lastName: 'عبد الله', title: 'المدير العام' } },
		addresses: [{ label: 'work', street: 'King Fahd Road 1', city: 'Riyadh', countryRegion: 'Saudi Arabia', alt: { ar: { street: 'طريق الملك فهد 1', city: 'الرياض' } } }]
	};

	it('carries the title', () => {
		expect(parse(toVCard(mohammed))).toContainEqual(['TITLE', 'Managing director']);
		expect(names(toVCard({ firstName: 'Bob' }))).not.toContain('TITLE');
	});

	it('is in the default language without one asked for', () => {
		const lines = parse(toVCard(mohammed));
		expect(lines).toContainEqual(['N', 'Abdullah;Mohammed;;;']);
		expect(lines).toContainEqual(['ADR;TYPE=WORK', ';;King Fahd Road 1;Riyadh;;;Saudi Arabia']);
	});

	it('in another language takes its values, and the default where it has none', () => {
		const lines = parse(toVCard(mohammed, { language: 'ar' }));
		expect(lines).toContainEqual(['N', 'عبد الله;محمد;;;']);
		expect(lines).toContainEqual(['FN', 'محمد عبد الله']);
		expect(lines).toContainEqual(['TITLE', 'المدير العام']);
		// no organisation in Arabic: the default
		expect(lines).toContainEqual(['ORG', 'Desert Cloud LLC']);
		// the country by its name in that language
		expect(lines).toContainEqual(['ADR;TYPE=WORK', ';;طريق الملك فهد 1;الرياض;;;المملكة العربية السعودية']);
	});
});
