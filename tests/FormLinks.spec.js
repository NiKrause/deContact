import { test, expect } from '@playwright/test';
import { names, newPerson, openContact, showDetails, takeCeremonies } from './helpers/passkeys.js';
import { newBrowser } from './helpers/onboarding.js';
import { openSettings } from './helpers/settings.js';
import { newApp, settled } from './helpers/ucep-app.js';

// A form link (lib/forms, docs/form-links.md): somebody without deContact adds their card to
// Alice's address book through a form.
// 1. Alice adds a template from a file, under Settings → Form links, beside deContact's own,
//    and connects an app (in Node.js, docs/connected-apps.md), which asks for a link from it.
// 2. Erika opens it in a browser without deContact: Alice's card and the template's form, no
//    passkey. A value that does not fit the template's pattern is said so (the pattern runs in
//    a Web Worker, under the page's Trusted Types). She sends; nothing of it stays in her
//    browser's storage.
// 3. Alice's app makes the card from her values: in the book, with the extra field, and saying
//    it came from the form; the connected app finds it by search and reads it. The link is
//    used: whoever opens it next reads so.
// 4. A link Alice made herself, and cancels, says so too.

/** as long as the app keeps handing a mailbox to the relays (p2p-operations.js RELAY_ROUNDS, half a minute each) */
const RELAY_WAIT = 150000;
const alicePerson = { first: 'Alice', last: 'Wolkenfabrik', city: 'Musterstadt' };

/** `app` connects to Alice's address book by an invitation link; returns her device's peer id */
async function connect(page, app) {
	await openSettings(page, 'apps');
	await page.getByTestId('apps-connect-link').click();
	const uri = await page.getByTestId('apps-invitation-link').inputValue();
	let showCode;
	const shown = new Promise((resolve) => (showCode = resolve));
	const pairing = settled(app.consumer.pairWithInvitation(uri, { onCode: (code) => showCode(code) }));
	const dialog = page.getByTestId('pairing-request');
	await expect(dialog).toBeVisible({ timeout: 60000 });
	await page.getByTestId('pairing-code').fill(await shown);
	await dialog.getByRole('button', { name: 'Connect' }).click();
	await expect(dialog).toBeHidden();
	const paired = await pairing;
	expect(paired.error).toBeUndefined();
	return paired.value.providerPeerId;
}

/** a template of a shop, as a file: one extra field, with a pattern, and a look of its own */
const shopTemplate = {
	v: 1,
	kind: 'form-template',
	lang: 'en',
	name: { en: 'Delivery address' },
	fields: [
		{ field: 'name', required: true },
		{ field: 'organization', required: false },
		{ field: 'city', required: false },
		{ field: 'email', required: true }
	],
	extras: [
		{
			key: 'branch-code',
			kind: 'text',
			required: true,
			label: { en: 'Branch code' },
			pattern: '[0-9]{4}',
			hint: { en: 'Four digits' }
		}
	],
	texts: {
		title: { en: 'Your delivery address' },
		intro: { en: '{inviter} asks for your delivery address.' },
		button: { en: 'Send' }
	},
	look: {
		colors: { background: '#ffffff', text: '#1a1a1a', accent: '#0b5cad' },
		font: 'serif',
		footer: { text: { en: 'Example Ltd' } }
	}
};

test('a form link: somebody without deContact adds their card, once', async ({ browser }) => {
	test.setTimeout(600000);
	const alice = await newPerson(browser, alicePerson);
	const others = [];
	const app = await newApp({ label: 'Shop app (test)' });
	try {
		let link;
		let peer;
		await test.step('Alice adds a template from a file; an app she connects asks for a link from it', async () => {
			await openSettings(alice.page, 'forms');
			const templates = alice.page.getByTestId('form-template');
			await expect(templates, "deContact's own template, from the start").toHaveCount(1, { timeout: 30000 });
			await expect(templates.first()).toContainText('Address');
			await alice.page
				.getByTestId('forms-settings')
				.locator('input[type=file]')
				.setInputFiles({ name: 'delivery.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(shopTemplate)) });
			const shop = templates.filter({ hasText: 'Delivery address' });
			await expect(shop).toHaveCount(1);
			await expect(shop).toContainText('Branch code');
			const cid = await shop.getAttribute('data-cid');
			peer = await connect(alice.page, app);
			({ link } = await app.consumer.call(peer, 'contacts', 'form-link', { template: cid, label: 'New customer' }));
			expect(link).toMatch(new RegExp(`#/form/${alice.did}\\?k=[A-Za-z0-9_-]{22}$`));
			await openSettings(alice.page, 'forms');
			await expect(alice.page.getByTestId('form-link')).toHaveCount(1);
			await expect(alice.page.getByTestId('form-link')).toContainText('Open until');
			await expect(alice.page.getByTestId('form-link')).toContainText('made by Shop app (test)');
			await expect.poll(() => alice.saw('a relay holds a form link'), { timeout: RELAY_WAIT, message: "the offer in the link's mailbox, on the relay" }).toBe(true);
		});

		await test.step('Erika opens it without deContact: the form, a value that does not fit, then sent', async () => {
			const erika = await newBrowser(browser);
			others.push(erika);
			const { page } = erika;
			await page.goto(link);
			const form = page.getByTestId('form-page');
			await expect(form).toHaveAttribute('data-state', 'form', { timeout: 120000 });
			await expect(page.getByTestId('form-inviter-card')).toBeVisible();
			await expect(form).toContainText('Your delivery address');
			await expect(form).toContainText('Alice Wolkenfabrik asks for your delivery address.');
			await expect(page.getByTestId('form-provider-note')).toContainText('kept in the address book of Alice Wolkenfabrik');
			await expect(form).toContainText('Example Ltd');
			expect(await takeCeremonies(page), 'no passkey prompt on a form').toEqual([]);

			await page.getByLabel('Given name', { exact: true }).fill('Erika');
			await page.getByLabel('Family name', { exact: true }).fill('Mustermann');
			await page.getByLabel('Organization (optional)').fill('Beispiel GmbH');
			await page.getByLabel('Email', { exact: true }).fill('erika@example.org');
			await page.getByLabel('Branch code', { exact: true }).fill('12ab');
			await page.getByTestId('form-save').click();
			await expect(form, 'the pattern, matched in the worker').toContainText('This does not have the form asked for.');
			await expect(form).toHaveAttribute('data-state', 'form');

			await page.getByLabel('Branch code', { exact: true }).fill('0042');
			await page.getByTestId('form-save').click();
			await expect(form).toHaveAttribute('data-state', 'sent', { timeout: RELAY_WAIT });
			await expect(page.getByTestId('form-sent')).toHaveText('Alice Wolkenfabrik receives your details.');
			expect(erika.saw('a relay holds the values of a form')).toBe(true);
			// nothing of the form in the browser's storage: no database, no stored key
			const kept = await page.evaluate(async () => ({
				databases: (await indexedDB.databases()).map((db) => db.name),
				local: Object.keys(localStorage).filter((key) => key.startsWith('decontact.forms'))
			}));
			expect(kept).toEqual({ databases: [], local: [] });
		});

		await test.step("Alice's app makes the card: in her book, with the extra field, from the form; the connected app finds it", async () => {
			await expect.poll(() => names(alice.page), { timeout: 120000, message: "Erika's card in Alice's book" }).toContain('Erika Mustermann');
			expect(alice.saw('a form link made the card contact:')).toBe(true);
			await openContact(alice.page, 'Mustermann');
			await showDetails(alice.page);
			await expect(alice.page.getByTestId('contact-from-form')).toHaveText('Entered through the form link “New customer” (Delivery address)');
			await expect(alice.page.getByTestId('contact-details')).toContainText('Branch code');
			await expect(alice.page.getByTestId('contact-details')).toContainText('0042');
			await expect(alice.page.getByTestId('contact-details')).toContainText('erika@example.org');
			// the app that asked for the link finds the new card by search, and reads it in full
			const found = await app.consumer.call(peer, 'contacts', 'search', { query: 'erika muster' });
			expect(found.cards).toEqual([
				{ ref: expect.stringMatching(/^[A-Za-z0-9_-]{22}$/), name: 'Erika Mustermann', organization: 'Beispiel GmbH' }
			]);
			expect(await app.consumer.call(peer, 'contacts', 'get', { ref: found.cards[0].ref })).toMatchObject({
				name: 'Erika Mustermann',
				emails: [{ label: 'work', value: 'erika@example.org' }],
				extras: [{ key: 'branch-code', label: 'Branch code', value: '0042' }]
			});
			await openSettings(alice.page, 'forms');
			await expect(alice.page.getByTestId('form-link')).toHaveAttribute('data-state', 'used');
			await expect.poll(() => alice.saw('a relay holds the note that a form link was used'), { timeout: RELAY_WAIT }).toBe(true);
		});

		await test.step('the link is used: whoever opens it next reads so', async () => {
			const next = await newBrowser(browser);
			others.push(next);
			await next.page.goto(link);
			await expect(next.page.getByTestId('form-page')).toHaveAttribute('data-state', 'used', { timeout: 120000 });
			await expect(next.page.getByTestId('form-closed')).toHaveText('Each link works once. Ask Alice Wolkenfabrik for a new one.');
		});

		await test.step('a link Alice made herself, and cancels, says so', async () => {
			const own = alice.page.getByTestId('form-template').filter({ hasText: 'Address' }).filter({ hasNotText: 'Delivery' });
			await own.getByRole('button', { name: 'Make a link' }).click();
			const cancelled = await alice.page.getByTestId('form-link-made').getByRole('textbox').inputValue();
			const open = alice.page.getByTestId('form-link').filter({ has: alice.page.getByRole('button', { name: 'Cancel link' }) });
			await expect(open).toHaveCount(1);
			await open.getByRole('button', { name: 'Cancel link' }).click();
			await expect(alice.page.getByTestId('form-link').and(alice.page.locator('[data-state=cancelled]'))).toHaveCount(1);
			await expect.poll(() => alice.saw('a relay holds the note that a form link was cancelled'), { timeout: RELAY_WAIT }).toBe(true);
			const dave = await newBrowser(browser);
			others.push(dave);
			await dave.page.goto(cancelled);
			await expect(dave.page.getByTestId('form-page')).toHaveAttribute('data-state', 'cancelled', { timeout: 120000 });
		});
	} finally {
		const shown = (person) => JSON.stringify(person.lines.filter((line) => /form|relay holds|could not|mailbox/i.test(line)).slice(-15), null, 1);
		console.log(`Alice: ${shown(alice)}`);
		for (const other of others) console.log(`other: ${shown(other)}`);
		await app.stop();
		await Promise.all([alice, ...others].map((person) => person.close()));
	}
});
