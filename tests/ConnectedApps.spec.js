import { test, expect } from './helpers/policy.js';
import { names, newPerson, openContact } from './helpers/passkeys.js';
import { openSettings } from './helpers/settings.js';
import { checkEveryWidth } from './helpers/axe.js';
import { newApp, relayAddress, settled } from './helpers/ucep-app.js';
import { leaveInMailbox } from './helpers/ucep-mailbox.js';

// Other apps connected to the address book (docs/connected-apps.md): an app in Node.js pairs
// through the suite's relay, as a UCEP consumer, searches and reads the person's cards, adds
// contacts, and asks for form links (docs/form-links.md). It gets nothing before the person
// typed the code it shows, nothing without a user of its own (a DID it proves), nothing the
// person unticked, no link from a template the person did not add, and nothing more once it is
// disconnected. Connecting again replaces its grant. While the address book is closed, the app
// leaves contacts sealed in its mailbox on the relay, and they are added when it opens (#317).

/** a contact in the person's book, written as the app writes one; a made-up person */
const ERIKA = {
	_id: 'contact-erika-e2e',
	owner: 'did:key:z6MkfErikaMustermannE2eExampleOnlyNotARealKey1',
	firstName: 'Erika',
	lastName: 'Mustermann',
	organization: 'Beispiel GmbH',
	addresses: [
		{
			label: 'work',
			street: 'Musterstraße 1',
			postalCode: '12345',
			city: 'Musterstadt',
			// as an older card keeps it: a name, which the app gets as its code
			countryRegion: 'Deutschland'
		}
	],
	emails: [{ label: 'work', value: 'erika.mustermann@example.org' }],
	phones: []
};

/** the person, with one contact */
async function alice(browser) {
	const person = await newPerson(browser, { first: 'Alice', last: 'Example' });
	await person.page.evaluate((card) => window.mydb.put(card), ERIKA);
	return person;
}

/** the code an app shows, once it has one */
function codeOf() {
	let resolve;
	const code = new Promise((r) => (resolve = r));
	return { code, onCode: (/** @type {string} */ sas) => resolve(sas) };
}

/** a code that is not `code` */
const otherThan = (code) => String((Number(code) + 1) % 1_000_000).padStart(6, '0');

/**
 * `app` connects by an invitation link of the person's, who unticks the scopes `untick` names
 * (their texts in the dialog); with `axe`, the dialog is checked at every width before the code
 * is typed. Returns the provider's peer id and the scopes granted.
 */
async function pair(page, app, { untick = [], axe = false } = {}) {
	await openSettings(page, 'apps');
	await page.getByTestId('apps-connect-link').click();
	const uri = await page.getByTestId('apps-invitation-link').inputValue();
	const { code, onCode } = codeOf();
	const pairing = settled(app.consumer.pairWithInvitation(uri, { onCode }));
	const shown = await code;
	const dialog = page.getByTestId('pairing-request');
	await expect(dialog).toBeVisible({ timeout: 60000 });
	for (const text of untick) {
		// Carbon hides the box itself: its label is what one clicks
		await dialog.getByText(text).click();
		await expect(dialog.getByLabel(text)).not.toBeChecked();
	}
	if (axe) {
		await checkEveryWidth(page, 'the pairing dialog, a box per scope', {
			include: '[data-testid="pairing-request"]'
		});
	}
	await page.getByTestId('pairing-code').fill(shown);
	await dialog.getByRole('button', { name: 'Connect' }).click();
	await expect(dialog).toBeHidden();
	const paired = await pairing;
	expect(paired.error).toBeUndefined();
	return { peer: paired.value.providerPeerId, scopes: [...paired.value.scopes].sort() };
}

const ADD_CONTACTS =
	'Add new contacts to your address book, marked with its name, also while it is closed (they wait sealed on a relay); never change or remove one';

/** a template of a shop: the form asks for a name, an e-mail address and a branch code */
const SHOP_TEMPLATE = {
	v: 1,
	kind: 'form-template',
	lang: 'en',
	name: { en: 'Delivery address' },
	fields: [
		{ field: 'name', required: true },
		{ field: 'email', required: true }
	],
	extras: [
		{
			key: 'branch-code',
			kind: 'text',
			required: true,
			label: { en: 'Branch code' },
			pattern: '[0-9]{4}'
		}
	],
	texts: {
		title: { en: 'Your delivery address' },
		intro: { en: '{inviter} asks for your delivery address.' },
		button: { en: 'Send' }
	},
	look: { footer: { link: { label: { en: 'Terms' }, url: 'https://shop.example.org/terms' } } }
};

test.describe('Connected apps', () => {
	test('an app connects by link once the person typed its code, searches and reads a card, and is disconnected', async ({
		browser
	}) => {
		test.setTimeout(300000);
		const person = await alice(browser);
		const { page } = person;
		const app = await newApp({ label: 'Invoices (test)' });
		try {
			await openSettings(page, 'apps');
			await expect(page.getByTestId('apps-none')).toBeVisible();

			// an app that names no user of its own is refused, and the person is not asked
			await page.getByTestId('apps-connect-link').click();
			const nobody = await newApp({ label: 'Nobody (test)', withDid: false });
			try {
				const refused = await settled(
					nobody.consumer.pairWithInvitation(
						await page.getByTestId('apps-invitation-link').inputValue()
					)
				);
				expect(refused.error?.code).toBe('DID_REQUIRED');
				await expect(page.getByTestId('pairing-request')).toBeHidden();
			} finally {
				await nobody.stop();
			}

			// a new link for the app that does
			await page.getByTestId('apps-connect-link').click();
			const uri = await page.getByTestId('apps-invitation-link').inputValue();
			expect(uri).toMatch(/^web\+ucep:pair\?/);
			const { code, onCode } = codeOf();
			const pairing = settled(app.consumer.pairWithInvitation(uri, { onCode }));
			const shown = await code;

			// the dialog names the app, the one who uses it, and what it asks for
			const dialog = page.getByTestId('pairing-request');
			await expect(dialog).toBeVisible({ timeout: 60000 });
			await expect(dialog).toContainText('Invoices (test) wants to connect');
			await expect(page.getByTestId('pairing-request-who')).toContainText(app.did.slice(0, 14));
			await expect(dialog).toContainText('Search all your contacts by name, organization or city');
			await expect(dialog).toContainText("Read a contact's card in full");
			await expect(dialog).toContainText('Make form links from templates you added');
			await expect(dialog).toContainText(ADD_CONTACTS);

			// a wrong code connects nothing, and the request stays
			await page.getByTestId('pairing-code').fill(otherThan(shown));
			await dialog.getByRole('button', { name: 'Connect' }).click();
			await expect(dialog).toContainText('That is not the code the app shows');
			// the right one
			await page.getByTestId('pairing-code').fill(shown);
			await dialog.getByRole('button', { name: 'Connect' }).click();
			await expect(dialog).toBeHidden();
			const paired = await pairing;
			expect(paired.error).toBeUndefined();
			expect(paired.value.scopes.sort()).toEqual([
				'contacts:card:create',
				'contacts:card:read',
				'contacts:card:search',
				'contacts:form-link:create'
			]);

			// the app searches: the contact, never the person's own card
			const peer = paired.value.providerPeerId;
			const found = await app.consumer.call(peer, 'contacts', 'search', { query: 'muster' });
			expect(found.cards).toEqual([
				{
					ref: expect.stringMatching(/^[A-Za-z0-9_-]{22}$/),
					name: 'Erika Mustermann',
					organization: 'Beispiel GmbH',
					city: 'Musterstadt'
				}
			]);
			expect(
				(await app.consumer.call(peer, 'contacts', 'search', { query: 'alice' })).cards
			).toEqual([]);
			// and reads the card it picked
			const card = await app.consumer.call(peer, 'contacts', 'get', { ref: found.cards[0].ref });
			expect(card).toMatchObject({
				ref: found.cards[0].ref,
				name: 'Erika Mustermann',
				organization: 'Beispiel GmbH',
				addresses: [
					{
						label: 'work',
						street: 'Musterstraße 1',
						postalCode: '12345',
						city: 'Musterstadt',
						country: 'DE'
					}
				],
				emails: [{ label: 'work', value: 'erika.mustermann@example.org' }]
			});
			const unknown = await settled(
				app.consumer.call(peer, 'contacts', 'get', { ref: 'nothing-here' })
			);
			expect(unknown.error?.code).toBe('INVALID_ARGUMENTS');
			expect(unknown.error?.data).toEqual({ field: 'ref', reason: 'unknown-card' });

			// Settings lists it; disconnected, it gets nothing more
			const listed = page.getByTestId('connected-app');
			await expect(listed).toHaveCount(1);
			await expect(listed).toContainText('Invoices (test)');
			await expect(page.getByTestId('settings-row-apps')).toContainText('1 app connected');
			await listed.getByTestId('connected-app-disconnect').click();
			await expect(listed).toHaveCount(0);
			const after = await settled(
				app.consumer.call(peer, 'contacts', 'search', { query: 'muster' })
			);
			expect(after.error?.code).toBe('PAIRING_REQUIRED');
		} finally {
			await app.stop();
			await person.close();
		}
	});

	test('an app asks for form links: at once from a template the person added, from another once they added it', async ({
		browser
	}) => {
		test.setTimeout(300000);
		const person = await alice(browser);
		const { page } = person;
		const app = await newApp({ label: 'Invoices (test)' });
		try {
			// deContact's own template is there from the start; a shop's is added from a file and
			// removed again: its block stays in this browser, where deContact finds it by its CID
			await openSettings(page, 'forms');
			const templates = page.getByTestId('form-template');
			await expect(templates).toHaveCount(1, { timeout: 30000 });
			const own = await templates.first().getAttribute('data-cid');
			await page
				.getByTestId('forms-settings')
				.locator('input[type=file]')
				.setInputFiles({
					name: 'shop.json',
					mimeType: 'application/json',
					buffer: Buffer.from(JSON.stringify(SHOP_TEMPLATE))
				});
			const shopRow = templates.filter({ hasText: 'Delivery address' });
			const shop = await shopRow.getAttribute('data-cid');
			await shopRow.getByRole('button', { name: 'Remove' }).click();
			await expect(templates).toHaveCount(1);

			const { peer } = await pair(page, app);
			const formLink = (template, requestId) =>
				settled(
					app.consumer.call(
						peer,
						'contacts',
						'form-link',
						{ template, label: 'Beispiel GmbH, new contact' },
						{ requestId }
					)
				);

			// the template the person added: a link at once, the same one for the same request
			const first = await formLink(own, 'request-1');
			expect(first.error).toBeUndefined();
			expect(first.value.link).toMatch(new RegExp(`#/form/${person.did}\\?k=[A-Za-z0-9_-]{22}$`));
			expect(new Date(first.value.expiresAt).getTime() - Date.now()).toBeGreaterThan(
				13 * 24 * 60 * 60 * 1000
			);
			expect((await formLink(own, 'request-1')).value).toEqual(first.value);

			// the shop's: not added, so the person is asked, and the app waits
			const pending = await formLink(shop, 'request-2');
			expect(pending.error?.code).toBe('UNAVAILABLE');
			expect(pending.error?.data).toMatchObject({
				reason: 'template-pending',
				retryAfterMs: expect.any(Number)
			});
			const question = page.getByTestId('template-question');
			await expect(question).toBeVisible({ timeout: 30000 });
			await expect(question).toContainText('Invoices (test) wants to use a form template');
			await expect(question).toContainText('“Delivery address”');
			await expect(question).toContainText('Branch code');
			await expect(page.getByTestId('template-question-preview-footer-host')).toContainText(
				'shop.example.org'
			);
			await question.getByRole('button', { name: 'Add template' }).click();
			await expect(question).toBeHidden();
			const second = await formLink(shop, 'request-3');
			expect(second.error).toBeUndefined();
			expect(second.value.link).not.toBe(first.value.link);

			// Settings lists both links, with the app that made them
			await openSettings(page, 'forms');
			const links = page.getByTestId('form-link');
			await expect(links).toHaveCount(2);
			await expect(links.first()).toContainText('Beispiel GmbH, new contact');
			await expect(links.first()).toContainText('made by Invoices (test)');
			await expect(page.getByTestId('settings-row-forms')).toContainText(
				'2 form templates · 2 links open'
			);
		} finally {
			await app.stop();
			await person.close();
		}
	});

	test('an app adds contacts, marked, once per id; one connected without that may not, until it connects again', async ({
		browser
	}) => {
		test.setTimeout(300000);
		const person = await alice(browser);
		const { page } = person;
		const app = await newApp({ label: 'Invoices (test)' });
		const shop = await newApp({ label: 'Shop (test)' });
		try {
			const { peer } = await pair(page, app);
			const LENA = {
				id: 'customer-17',
				card: {
					givenName: 'Lena',
					familyName: 'Musterfrau',
					organization: 'Beispiel AG',
					addresses: [
						{
							label: 'work',
							street: 'Musterweg 3',
							postalCode: '1010',
							city: 'Musterdorf',
							country: 'AT'
						}
					],
					emails: [{ label: 'work', value: 'lena.musterfrau@example.org' }],
					extras: [{ key: 'customer-number', label: 'Customer number', value: '10017' }]
				}
			};
			const added = await app.consumer.call(peer, 'contacts', 'add', LENA);
			expect(added.ref).toMatch(/^[A-Za-z0-9_-]{22}$/);
			// sent again after a lost answer: the same card, no second one
			expect(await app.consumer.call(peer, 'contacts', 'add', LENA)).toEqual(added);
			expect(
				(await app.consumer.call(peer, 'contacts', 'search', { query: 'lena' })).cards
			).toEqual([
				{ ref: added.ref, name: 'Lena Musterfrau', organization: 'Beispiel AG', city: 'Musterdorf' }
			]);
			// a card that breaks a rule is refused, at its member
			const broken = await settled(
				app.consumer.call(peer, 'contacts', 'add', {
					id: 'customer-18',
					card: { name: 'Nora Neu', emails: [{ label: 'work', value: 'nora@' }] }
				})
			);
			expect(broken.error?.code).toBe('INVALID_ARGUMENTS');
			expect(broken.error?.data).toEqual({ field: '/card/emails/0/value', reason: 'card-invalid' });

			// the person sees the contact, marked with the app
			await openContact(page, 'Musterfrau');
			await expect(page.getByTestId('contact-from-app')).toHaveText('Added by Invoices (test)');
			await expect(page.getByTestId('contact-page')).toContainText('lena.musterfrau@example.org');

			// another app, connected without adding: it may search, not add
			const first = await pair(page, shop, { untick: [ADD_CONTACTS], axe: true });
			expect(first.scopes).toEqual([
				'contacts:card:read',
				'contacts:card:search',
				'contacts:form-link:create'
			]);
			const refused = await settled(
				shop.consumer.call(first.peer, 'contacts', 'add', {
					id: 'shop-1',
					card: { name: 'Nora Neu' }
				})
			);
			expect(refused.error?.code).toBe('SCOPE_MISSING');
			// connected again with everything: its new grant takes the old one's place
			const again = await pair(page, shop);
			expect(again.scopes).toContain('contacts:card:create');
			expect(
				(
					await shop.consumer.call(again.peer, 'contacts', 'add', {
						id: 'shop-1',
						card: { name: 'Nora Neu' }
					})
				).ref
			).toMatch(/^[A-Za-z0-9_-]{22}$/);
			await openSettings(page, 'apps');
			const listed = page.getByTestId('connected-app');
			await expect(listed).toHaveCount(2);
			await expect(listed.filter({ hasText: 'Shop (test)' })).toContainText(ADD_CONTACTS);
		} finally {
			await shop.stop();
			await app.stop();
			await person.close();
		}
	});

	test('an app leaves a contact in its mailbox while the address book is closed; it is added, marked, when it opens', async ({
		browser
	}) => {
		test.setTimeout(300000);
		const person = await alice(browser);
		const { page } = person;
		const app = await newApp({ label: 'Invoices (test)' });
		try {
			const { peer } = await pair(page, app);
			const answer = await app.consumer.call(peer, 'contacts', 'mailbox', {});
			expect(answer.name).toMatch(/^ucep\/contacts\/mailbox\/[A-Za-z0-9_-]{20}$/);
			expect(answer.address).toMatch(/^\/orbitdb\/zdpu/);
			expect(answer.key).toMatch(/^[A-Za-z0-9_-]{43}$/);
			expect(answer.recipient).toHaveLength(1622);
			// the relay the address book keeps a place on, where it reads its mailboxes
			const relayId = relayAddress().slice(relayAddress().lastIndexOf('/p2p/') + 5);
			expect(answer.relays.some((relay) => relay.endsWith(`/p2p/${relayId}`))).toBe(true);
			// the same mailbox on every call of the grant
			expect(await app.consumer.call(peer, 'contacts', 'mailbox', {})).toEqual(answer);

			// the address book closes; the app leaves a customer typed in meanwhile
			await page.goto('about:blank');
			const NORA = {
				id: 'customer-21',
				card: {
					givenName: 'Nora',
					familyName: 'Musterfrau',
					organization: 'Beispiel KG',
					emails: [{ label: 'work', value: 'nora.musterfrau@example.org' }]
				}
			};
			expect(await leaveInMailbox(answer, NORA)).toBe(true);

			// it opens again: the card that waited is added, marked with the app, once
			await page.goto(process.env.PAGE_URL);
			await page.getByRole('button', { name: 'Unlock with passkey' }).click();
			await expect
				.poll(() => names(page), { timeout: 90000, message: 'the card from the mailbox added' })
				.toContain('Nora Musterfrau');
			await openContact(page, 'Musterfrau');
			await expect(page.getByTestId('contact-from-app')).toHaveText('Added by Invoices (test)');
			await expect(page.getByTestId('contact-page')).toContainText('nora.musterfrau@example.org');
			// read once: opened again, the mailbox adds nothing a second time
			await page.reload();
			await page.getByRole('button', { name: 'Unlock with passkey' }).click();
			await expect.poll(() => names(page), { timeout: 60000 }).toContain('Nora Musterfrau');
			await page.waitForTimeout(5000);
			expect((await names(page)).filter((name) => name === 'Nora Musterfrau')).toHaveLength(1);
		} finally {
			await app.stop();
			await person.close();
		}
	});

	test('by code: apps may ask for two minutes, and a declined one gets nothing', async ({
		browser
	}) => {
		test.setTimeout(300000);
		const person = await alice(browser);
		const { page } = person;
		const app = await newApp({ label: 'Invoices by code (test)' });
		try {
			await openSettings(page, 'apps');
			// the window, and the address the app adds this address book by
			await page.getByTestId('apps-connect-code').click();
			const address = await page.getByTestId('apps-window-address').inputValue();
			expect(address).toMatch(/^web\+ucep:peer\?/);
			const added = await app.consumer.addProvider(address);
			expect(added.reachable).toBe(true);
			const peer = added.peerId;

			// the first request: declined
			const first = codeOf();
			const declined = settled(
				app.consumer.pairInBand(peer, 'contacts', {
					scopes: ['contacts:card:search'],
					onCode: first.onCode
				})
			);
			await first.code;
			const dialog = page.getByTestId('pairing-request');
			await expect(dialog).toBeVisible({ timeout: 60000 });
			await expect(dialog).toContainText('Invoices by code (test) wants to connect');
			// the footer button: the X in the header says Decline too, as closing declines
			await dialog.locator('.bx--modal-footer').getByRole('button', { name: 'Decline' }).click();
			await expect(dialog).toBeHidden();
			expect((await declined).error?.code).toBe('PAIRING_DENIED');
			// declining closes no window: the next app may still ask
			await expect(page.getByTestId('apps-window')).toBeVisible();

			// the second: connected with its code
			const second = codeOf();
			const pairing = settled(
				app.consumer.pairInBand(peer, 'contacts', {
					scopes: ['contacts:card:search'],
					onCode: second.onCode
				})
			);
			const shown = await second.code;
			await expect(dialog).toBeVisible({ timeout: 60000 });
			await page.getByTestId('pairing-code').fill(shown);
			await dialog.getByRole('button', { name: 'Connect' }).click();
			await expect(dialog).toBeHidden();
			expect((await pairing).value?.scopes).toEqual(['contacts:card:search']);
			// the window closes after one app connected through it
			await expect(page.getByTestId('apps-window')).toBeHidden();

			// it may search, and only that
			const found = await app.consumer.call(peer, 'contacts', 'search', { query: 'erika' });
			expect(found.cards.map((it) => it.name)).toEqual(['Erika Mustermann']);
			const read = await settled(
				app.consumer.call(peer, 'contacts', 'get', { ref: found.cards[0].ref })
			);
			expect(read.error?.code).toBe('SCOPE_MISSING');
		} finally {
			await app.stop();
			await person.close();
		}
	});
});
