import { test, expect } from './helpers/policy.js';
import { newPerson } from './helpers/passkeys.js';
import { openSettings } from './helpers/settings.js';
import { newApp, settled } from './helpers/ucep-app.js';

// Other apps connected to the address book (docs/connected-apps.md): an app in Node.js pairs
// through the suite's relay, as a UCEP consumer, and searches and reads the person's cards.
// It gets nothing before the person typed the code it shows, nothing without a user of its
// own (a DID it proves), and nothing more once it is disconnected.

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
			expect(paired.value.scopes.sort()).toEqual(['contacts:card:read', 'contacts:card:search']);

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
