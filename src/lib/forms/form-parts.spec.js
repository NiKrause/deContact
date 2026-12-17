import { describe, expect, it } from 'vitest';
import { checkFormValues, checkTemplate, readTemplate } from './form-template.js';
import { FORM_PLACE, formLinkOf, formLinkParts } from './form-link.js';
import { cardOfForm, nameOf } from './form-card.js';
import { FORGET_AFTER_MS, MAX_TEMPLATES, formLinksOf, templatesOf } from './form-store.js';
import { NEUTRAL_TEMPLATE, neutralTemplateCid, neutralTemplateFile } from './neutral-template.js';

const ALICE = 'did:key:z6MkhaXgBZDvotDkL5257faiztiGiC2QtKLGpbnnEGta2doK';
const KEY = 'AAAAAAAAAAAAAAAAAAAAAA';

/** a storage in memory */
function memory() {
	const items = new Map();
	return {
		getItem: (/** @type {string} */ key) => items.get(key) ?? null,
		setItem: (/** @type {string} */ key, /** @type {string} */ value) => void items.set(key, value)
	};
}

describe('a form link', () => {
	it('carries the inviter and the key in the fragment, and reads back', () => {
		const link = formLinkOf('https://contacts.example.org/', ALICE, KEY);
		expect(link).toBe(`https://contacts.example.org/#${FORM_PLACE}/${ALICE}?k=${KEY}`);
		const url = new URL(link);
		expect(url.search).toBe('');
		expect(url.hash).toContain(KEY);
		expect(formLinkParts(ALICE, `k=${KEY}`)).toEqual({ inviter: ALICE, key: KEY });
	});

	it('is nothing without a DID or a key of the right form', () => {
		for (const [did, query] of [
			['', `k=${KEY}`],
			['did:web:example.org', `k=${KEY}`],
			[ALICE, ''],
			[ALICE, 'k=short'],
			[undefined, undefined]
		]) {
			expect(formLinkParts(did, query)).toBeUndefined();
		}
	});
});

describe('deContact’s own template', () => {
	it('is valid, and its CID names its file', async () => {
		const { template } = await readTemplate(await neutralTemplateCid(), neutralTemplateFile());
		expect(template).toEqual(NEUTRAL_TEMPLATE);
	});
});

describe('the card a form makes', () => {
	const full = checkTemplate({
		...structuredClone(NEUTRAL_TEMPLATE),
		lang: 'de',
		name: { de: 'Lieferadresse', en: 'Delivery address' },
		fields: [
			...NEUTRAL_TEMPLATE.fields.filter((f) => f.field !== 'email'),
			{ field: 'email', required: false },
			{ field: 'region', required: false },
			{ field: 'title', required: false }
		],
		extras: [
			{
				key: 'branch-code',
				kind: 'text',
				required: false,
				label: { de: 'Filialnummer', en: 'Branch code' }
			},
			{ key: 'vat-id', kind: 'text', required: false, label: { de: 'USt-IdNr.' } }
		],
		texts: {
			title: { de: 'Ihre Daten', en: 'Your details' },
			intro: { de: '{inviter} fragt.', en: '{inviter} asks.' },
			button: { de: 'Speichern', en: 'Save' }
		}
	}).template;
	const values = {
		name: 'Erika Mustermann',
		organization: ' Beispiel GmbH ',
		street: 'Musterstraße 1',
		postalCode: '12345',
		city: 'Musterstadt',
		region: 'Musterland',
		country: 'DE',
		email: 'erika@example.org',
		extras: { 'branch-code': '0042', 'vat-id': 'DE123456789' }
	};

	it('makes the card from checked values: the first address, e-mail and phone, labelled work', () => {
		checkFormValues(full, values);
		expect(
			cardOfForm(full, values, { lang: 'en', parts: { given: 'Erika', family: 'Mustermann' } })
		).toEqual({
			firstName: 'Erika',
			lastName: 'Mustermann',
			organization: 'Beispiel GmbH',
			title: '',
			addresses: [
				{
					label: 'work',
					street: 'Musterstraße 1',
					postalCode: '12345',
					city: 'Musterstadt',
					countryRegion: 'DE',
					region: 'Musterland'
				}
			],
			emails: [{ label: 'work', value: 'erika@example.org' }],
			phones: [],
			social: [],
			// each label in the form's language, else the template's
			extras: [
				{ key: 'branch-code', label: 'Branch code', value: '0042' },
				{ key: 'vat-id', label: 'USt-IdNr.', value: 'DE123456789' }
			]
		});
	});

	it('keeps the name whole when its parts do not make it up', () => {
		const card = cardOfForm(full, values, { lang: 'de', parts: { given: 'Mallory', family: 'X' } });
		expect([card.firstName, card.lastName]).toEqual(['', 'Erika Mustermann']);
		expect(nameOf({ given: ' Erika ', family: '' })).toBe('Erika');
	});

	it('has no address and no extra fields when none were entered', () => {
		const card = cardOfForm(full, { organization: 'Beispiel GmbH' }, { lang: 'de' });
		expect(card.addresses).toEqual([]);
		expect(card).not.toHaveProperty('extras');
	});
});

describe('what deContact keeps of form links', () => {
	it('templates: added, removed, at most MAX_TEMPLATES, declined per app', () => {
		const storage = memory();
		const templates = templatesOf(storage, ALICE);
		templates.add({ cid: 'b1', file: 'e30', addedAt: 2 });
		templates.add({ cid: 'b0', file: 'e30', addedAt: 1 });
		expect(templates.all().map((t) => t.cid)).toEqual(['b0', 'b1']);
		// another identity in the same browser sees none of them
		expect(templatesOf(storage, 'did:key:zOther').all()).toEqual([]);
		templates.remove('b0');
		expect(templates.get('b0')).toBeUndefined();
		for (let i = 0; i < MAX_TEMPLATES - 1; i++)
			templates.add({ cid: `x${i}`, file: 'e30', addedAt: 3 });
		expect(() => templates.add({ cid: 'one-more', file: 'e30', addedAt: 4 })).toThrow();
		templates.decline('grant-1', 'b9');
		expect(templates.isDeclined('grant-1', 'b9')).toBe(true);
		expect(templates.isDeclined('grant-2', 'b9')).toBe(false);
		templates.forgetGrant('grant-1');
		expect(templates.isDeclined('grant-1', 'b9')).toBe(false);
	});

	it('links: open until used, cancelled or expired; the same request within a day is the same link', () => {
		let now = 1_000_000;
		const links = formLinksOf(memory(), ALICE, { now: () => now });
		const base = {
			key: KEY,
			cid: 'b1',
			name: { en: 'Address' },
			label: '',
			app: 'Invoices',
			grantId: 'g',
			createdAt: now
		};
		links.add({ ...base, id: 'a', requestId: 'r1', expiresAt: now + 1000, state: 'open' });
		links.add({ ...base, id: 'b', expiresAt: now + 1000, state: 'open' });
		expect(
			links
				.open()
				.map((l) => l.id)
				.sort()
		).toEqual(['a', 'b']);
		expect(links.byRequest('g', 'r1')?.id).toBe('a');
		expect(links.byRequest('other', 'r1')).toBeUndefined();
		links.close('a', 'used', { contact: 'contact:did:key:zNew' });
		expect(links.get('a')).toMatchObject({
			state: 'used',
			contact: 'contact:did:key:zNew',
			closedAt: now
		});
		expect(links.openFor('g').map((l) => l.id)).toEqual(['b']);
		now += 2000;
		expect(links.open()).toEqual([]);
		expect(
			links
				.all()
				.map((l) => l.id)
				.sort()
		).toEqual(['a', 'b']);
		now += FORGET_AFTER_MS;
		expect(links.all()).toEqual([]);
	});
});
