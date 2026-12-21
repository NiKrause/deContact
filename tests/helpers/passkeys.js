// Passkeys in the E2E tests (#60): a virtual authenticator with PRF (CDP WebAuthn, as in
// simple-todo passkey01 and Le-Space/belege's e2e), the steps between two prompts, and
// what a browser keeps on disk. The storage scan follows Belege's e2e/storage-scan.js.
import { expect } from '@playwright/test';
import { termsAcceptedIn } from './policy.js';

/**
 * A platform-style authenticator with PRF, resident keys and user verification, for this
 * page (a virtual authenticator belongs to the page it was added to, across navigations).
 *
 * @param {import('@playwright/test').Page} page
 */
export async function addVirtualAuthenticator(page) {
	const cdp = await page.context().newCDPSession(page);
	await cdp.send('WebAuthn.enable');
	const { authenticatorId } = await cdp.send('WebAuthn.addVirtualAuthenticator', {
		options: {
			protocol: 'ctap2',
			ctap2Version: 'ctap2_1',
			transport: 'internal',
			hasResidentKey: true,
			hasUserVerification: true,
			isUserVerified: true,
			hasPrf: true,
			automaticPresenceSimulation: true
		}
	});
	return { cdp, authenticatorId };
}

/**
 * Record every WebAuthn ceremony the page starts, and the PRF outputs it was given (so the
 * storage scan knows what must not be on disk). Injected by the test, not in the app.
 *
 * @param {import('@playwright/test').Page} page
 */
export async function recordCeremonies(page) {
	await page.addInitScript(() => {
		const log = [];
		const prf = [];
		const hex = (buffer) => Array.from(new Uint8Array(buffer), (b) => b.toString(16).padStart(2, '0')).join('');
		Object.defineProperty(window, '__webauthnCeremonies', { value: log });
		Object.defineProperty(window, '__prfOutputs', { value: prf });
		for (const kind of ['create', 'get']) {
			const original = navigator.credentials[kind].bind(navigator.credentials);
			navigator.credentials[kind] = async (options) => {
				const entry = {
					kind,
					prf: Boolean(options?.publicKey?.extensions?.prf),
					allow: options?.publicKey?.allowCredentials?.length ?? 0,
					ok: false
				};
				log.push(entry);
				const result = await original(options);
				entry.ok = true;
				const first = result?.getClientExtensionResults?.()?.prf?.results?.first;
				if (first) prf.push(hex(first));
				return result;
			};
		}
	});
}

/** the ceremonies since the last call, as [kind, prf, allow], and forget them */
export async function takeCeremonies(page) {
	const ceremonies = await page.evaluate(() => window.__webauthnCeremonies.splice(0));
	expect(ceremonies.every((c) => c.ok), JSON.stringify(ceremonies)).toBe(true);
	return ceremonies.map((c) => [c.kind, c.prf, c.allow]);
}

/** the PRF outputs this page was given, in hex */
export function prfOutputs(page) {
	return page.evaluate(() => [...new Set(window.__prfOutputs)]);
}

/** "Continue" in <passkey-step-dialog>, which announces the second prompt of an action */
export async function continuePasskeyStep(page) {
	const button = page.locator('passkey-step-dialog').getByRole('button', { name: 'Continue' });
	await expect(button).toBeVisible({ timeout: 30000 });
	// the dialog ignores clicks for a moment after it appears, so a click meant for the
	// step before cannot approve this one
	await page.waitForTimeout(600);
	await button.click();
	await expect(button).toBeHidden();
}

/** the DID of the page's OrbitDB, once it runs */
export async function didOf(page) {
	await expect.poll(() => page.evaluate(() => window.orbitdb?.identity?.id ?? ''), { timeout: 60000 }).toMatch(/^did:key:z6Mk/);
	return page.evaluate(() => window.orbitdb.identity.id);
}

/** a new address book with a new passkey: two prompts, the second announced */
export async function createAddressBook(page, label = 'E2E') {
	await page.getByLabel('Name of the new passkey (optional)').fill(label);
	await page.getByRole('button', { name: 'Create a new address book' }).click();
	await continuePasskeyStep(page);
	return didOf(page);
}

/**
 * A new person in a browser of their own, with a passkey and a contact card.
 *
 * @param {import('@playwright/test').Browser} browser
 * @param {{ first: string, last: string, city?: string }} person
 * @param {{
 *   webRTC?: boolean,
 *   relays?: { use?: string[], deny?: string[], aleph?: boolean },
 *   setup?: (context: import('@playwright/test').BrowserContext) => Promise<void>
 * }} options
 *   relays: the relays this browser dials and the ones its network cannot reach, and whether it
 *   looks on Aleph too, in a build for the tests (p2p-operations.js testRelays,
 *   tests/TwoRelays.spec.js, tests/RelaySearch.spec.js); setup: runs before the app loads, e.g.
 *   to answer in Aleph's place
 */
export async function newPerson(browser, person, { webRTC = true, relays, setup, contextOptions } = {}) {
	const context = await browser.newContext(contextOptions);
	await browserSettings(context, { webRTC, relays });
	if (setup) await setup(context);
	const page = await context.newPage();
	const lines = [];
	page.on('console', (message) => lines.push(message.text()));
	const authenticator = await addVirtualAuthenticator(page);
	// the PRF outputs: what a storage scan must not find, and the root of the vault (#59)
	await recordCeremonies(page);
	await page.goto(process.env.PAGE_URL);
	const did = await createAddressBook(page, person.first);
	await addCard(page, person);
	return {
		page,
		did,
		authenticator,
		lines,
		saw: (text) => lines.some((line) => line.includes(text)),
		close: () => context.close()
	};
}

/** what a browser is set to before the app loads: WebRTC off, the relays it may use */
export async function browserSettings(context, { webRTC = true, relays } = {}) {
	// the terms accepted, also for a spec that does not take its test from helpers/policy.js
	await termsAcceptedIn(context);
	if (!webRTC) await context.addInitScript(() => localStorage.setItem('useWebRTC', 'false'));
	if (relays) await context.addInitScript((relays) => localStorage.setItem('decontact.e2e.relays', JSON.stringify(relays)), relays);
}

/** our own card in the form: My card shows it as others see it, Edit opens the form (#110) */
export async function editMyCard(page) {
	await page.getByRole('link', { name: 'My business card' }).click();
	await page.getByRole('button', { name: 'Edit', exact: true }).click();
}

/** a part of our own card in the form, behind its tab: details, design or cards (ContactForm.svelte) */
export async function formTab(page, which) {
	await page.getByTestId(`form-tab-${which}`).click();
}

/**
 * The page Designs (#324): discover, yours, share. My business card leads there no more; the
 * form's Design tab does, as its last entry. What the form holds waits meanwhile.
 */
export async function openDesigns(page) {
	await editMyCard(page);
	await formTab(page, 'design');
	await page.getByTestId('form-designs-page').click();
	await expect(page.getByTestId('design-collection').getByRole('heading', { level: 2 })).toHaveText('Designs');
}

/**
 * Take a design offered in a collection (DesignChoices.svelte, #324 step 4): one button, then
 * the dialog asks where it goes. `where` is the label of the choice ('A new business card', 'My
 * main business card' or a business card's name); left out, the choice the dialog starts with.
 * `name` is typed over the new business card's filled-in name.
 */
export async function useDesign(design, testid, { where, name } = {}) {
	await design.getByTestId(`${testid}-take`).click();
	const dialog = design.page().getByTestId(`${testid}-take-dialog`);
	await expect(dialog).toBeVisible();
	if (where) await dialog.getByText(where, { exact: true }).click();
	if (name !== undefined) await dialog.getByTestId(`${testid}-name`).fill(name);
	await dialog.getByRole('button', { name: 'Use it', exact: true }).click();
	await expect(dialog).toBeHidden();
}

/**
 * A design of one's own imported into "Meine Designs" (#321) in the form's picker `testid`
 * ("card-design", "business-card-0-design"), then chosen for that card: importing alone
 * does not change the card's design. The tile is named after the file ("harp-saiten.svg" →
 * "Harp Saiten").
 */
export async function importOwnDesign(page, testid, file, name) {
	await page.getByTestId(`${testid}-import-file`).setInputFiles(file);
	await expect(page.getByTestId(`${testid}-import-note`)).toContainText(/My designs/);
	const tile = page.getByTestId(testid).getByRole('radio', { name: new RegExp(name) });
	await tile.check();
	await expect(tile).toBeChecked();
}

/** our own contact card */
export async function addCard(page, { first, last, city = 'Example City' }) {
	await page.getByRole('link', { name: 'My business card' }).click();
	await page.getByPlaceholder('Enter firstname...').fill(first);
	await page.getByPlaceholder('Enter lastname...').fill(last);
	// a new card has no address yet: "Add address" opens its fields (#109)
	await page.getByRole('button', { name: 'Add address' }).click();
	await page.getByPlaceholder('Enter city...').fill(city);
	await page.getByRole('button', { name: 'Save', exact: true }).click();
	await expect.poll(() => names(page), { timeout: 30000 }).toContain(`${first} ${last}`);
	// My business card shows the business card first; the photo, name and details behind the switch
	await expect(page.getByTestId('my-business-card')).toHaveAttribute('alt', `Business card of ${first} ${last}`);
}

/**
 * The photo, name and details instead of the business card, where the switch offers them (My
 * business card, the invitation: lib/card/card-view.js). The choice stays in this browser.
 */
export async function showProfile(page) {
	const button = page.getByTestId('card-view-profile').first();
	if ((await button.getAttribute('aria-pressed')) !== 'true') await button.click();
}

/** the business card again, where the switch offers it */
export async function showBusinessCard(page) {
	const button = page.getByTestId('card-view-card').first();
	if ((await button.getAttribute('aria-pressed')) !== 'true') await button.click();
}

/**
 * Asks somebody for their card by their contact address, as a person does without a camera:
 * Exchange → "Paste a copied code instead" → Ask (#110). The field says what goes in.
 */
export async function askByAddress(page, address) {
	await page.getByRole('link', { name: 'Exchange' }).click();
	const field = page.getByTestId('scan-field');
	if (!(await field.isVisible())) await page.getByRole('button', { name: 'Paste a copied code instead' }).click();
	await expect(page.getByRole('textbox', { name: 'Copied code' })).toHaveAccessibleDescription(
		'You get this text when somebody taps the QR code under “Show my code” and sends it to you.'
	);
	await field.fill(address);
	await page.getByRole('button', { name: 'Ask', exact: true }).click();
}

/**
 * Back to the list under Contacts (#110): "All contacts" on a phone; on a desktop the list is
 * beside the contact's page already.
 */
export async function allContacts(page) {
	const back = page.getByRole('button', { name: 'All contacts' });
	if (await back.isVisible()) await back.click();
	await expect(page.getByTestId('contacts-list-pane')).toBeVisible();
}

/** the list under Contacts, as it shows (#110): one text per contact */
export async function listedContacts(page) {
	await page.getByRole('link', { name: 'Contacts' }).click();
	await allContacts(page);
	return page.getByTestId('contact-row').allTextContents();
}

/** a contact's page: Contacts → their row (#110) */
export async function openContact(page, lastName) {
	await listedContacts(page);
	await page.getByTestId('contact-row').filter({ hasText: lastName }).first().click();
	await expect(page.getByTestId('contact-page')).toBeVisible();
	// a card still on its way shows no tabs yet; once it is there the page has them, on Card
	await expect(async () => {
		await showDetails(page);
		await expect(page.getByTestId('contact-name')).toContainText(lastName, { timeout: 1000 });
	}).toPass({ timeout: 60000 });
}

/**
 * A contact's page opens on their business card ("Card"); "Details" shows everything else.
 * A contact without a card yet has no tabs and shows the details at once.
 */
export async function showDetails(page) {
	const details = page.getByTestId('contact-tab-details');
	if ((await details.count()) > 0) await details.click();
}

/** "Card" on a contact's page: their business card */
export async function showCard(page) {
	await page.getByTestId('contact-tab-card').click();
}

/** names in this browser's own address book */
export function names(page) {
	return page.evaluate(async () => {
		if (!window.mydb) return [];
		return (await window.mydb.all()).map((record) => `${record.value.firstName} ${record.value.lastName}`);
	});
}

/**
 * `from` scans `to`'s DID; `to` sends their card and asks back; `from` answers. Then
 * each has the other's card.
 *
 * `from` is asked in a dialog, but for one case: they shared with `to` before and have
 * `to`'s card again by the time the request arrives. Their app then writes their card
 * without asking (p2p-operations.js answerKnown, #263). Which of the two arrives first, the
 * card or the request, is not decided here: either way `from`'s card ends up with `to`.
 */
export async function exchangeCards(from, to, { older = false } = {}) {
	// `older`: with `to`'s code as an app from before #273 shows it (contactAddressOf)
	await askByAddress(from.page, await contactAddressOf(to.page, { older }));
	await expect(to.page.getByTestId('request-from')).toBeVisible({ timeout: 90000 });
	await to.page.getByRole('button', { name: 'Share and ask for theirs' }).click({ timeout: 90000 });
	const fromName = await firstAndLast(from.page);
	const toName = await firstAndLast(to.page);
	const share = from.page.getByRole('button', { name: 'Share mine' });
	// what the app logs when it answers without a dialog: only a line that is new counts
	const unasked = () => (from.lines ?? []).filter((line) => line.includes('they have our card and we have theirs, nothing to ask')).length;
	const before = unasked();
	await expect(async () => {
		if (await share.isVisible()) return share.click({ timeout: 5000 });
		expect(unasked(), `${fromName} is asked for their card, or their app answered ${toName} without asking`).toBeGreaterThan(before);
	}).toPass({ timeout: 90000 });
	await expect.poll(() => names(from.page), { timeout: 90000, message: `${toName} in the book of ${fromName}` }).toContain(toName);
	await expect.poll(() => names(to.page), { timeout: 90000, message: `${fromName} in the book of ${toName}` }).toContain(fromName);
}

/** the name on this browser's own card */
export function firstAndLast(page) {
	return page.evaluate(async () => {
		const me = window.orbitdb.identity.id;
		const own = (await window.mydb.all()).map((record) => record.value).find((card) => card.owner === me && card.own);
		return `${own.firstName} ${own.lastName}`;
	});
}

/**
 * Everything this origin kept - localStorage, sessionStorage, every IndexedDB database -
 * gone, as on a device that has never been here. The passkey stays in the authenticator.
 * Done from a static file of the same origin: the app holds its databases open.
 */
export async function forgetThisDevice(page) {
	await page.goto(new URL('manifest.json', process.env.PAGE_URL).toString());
	await page.evaluate(async () => {
		localStorage.clear();
		sessionStorage.clear();
		for (const { name } of await indexedDB.databases()) {
			if (!name) continue;
			await new Promise((resolve, reject) => {
				const request = indexedDB.deleteDatabase(name);
				request.onsuccess = () => resolve(undefined);
				request.onerror = () => reject(request.error);
				request.onblocked = () => reject(new Error(`${name} is still open`));
			});
		}
	});
}

/**
 * Everything this origin keeps in IndexedDB, localStorage and sessionStorage, as text.
 * Bytes appear twice: as UTF-8 (for DIDs, words) and as hex (for keys).
 */
export async function everythingStoredAsText(page) {
	return page.evaluate(async () => {
		const decoder = new TextDecoder('utf-8', { fatal: false });
		const asText = (value) => {
			if (value == null) return '';
			if (typeof value === 'string') return value;
			const both = (bytes) => decoder.decode(bytes) + '\n' + Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
			if (value instanceof ArrayBuffer) return both(new Uint8Array(value));
			if (ArrayBuffer.isView(value)) return both(new Uint8Array(value.buffer, value.byteOffset, value.byteLength));
			if (typeof value === 'object') return Object.values(value).map(asText).join('\n');
			return String(value);
		};
		const inventory = [];
		let text = '';
		for (const { name } of await indexedDB.databases()) {
			if (!name) continue;
			const db = await new Promise((resolve, reject) => {
				const request = indexedDB.open(name);
				request.onsuccess = () => resolve(request.result);
				request.onerror = () => reject(request.error);
			});
			let records = 0;
			for (const storeName of db.objectStoreNames) {
				const store = db.transaction(storeName, 'readonly').objectStore(storeName);
				const [keys, values] = await Promise.all(
					[store.getAllKeys(), store.getAll()].map(
						(request) =>
							new Promise((resolve, reject) => {
								request.onsuccess = () => resolve(request.result);
								request.onerror = () => reject(request.error);
							})
					)
				);
				records += values.length;
				text += asText(keys) + '\n' + asText(values) + '\n';
			}
			db.close();
			inventory.push({ database: name, records });
		}
		for (const storage of [localStorage, sessionStorage]) {
			for (let i = 0; i < storage.length; i++) {
				const key = storage.key(i);
				text += key + '\n' + storage.getItem(key) + '\n';
			}
		}
		return { inventory, text };
	});
}

/**
 * The ways a secret could be written down: hex, base64, base64url, a JSON number array,
 * each for the whole secret and its first 32 bytes.
 *
 * @param {string} hex
 */
export function spellings(hex) {
	const forms = new Set();
	for (const part of new Set([hex, hex.slice(0, 64)])) {
		const bytes = Buffer.from(part, 'hex');
		forms.add(part);
		forms.add(part.toUpperCase());
		forms.add(bytes.toString('base64').replace(/=+$/, ''));
		forms.add(bytes.toString('base64url'));
		forms.add(Array.from(bytes).join(','));
	}
	return [...forms];
}

/**
 * What the QR code shows besides the invitation link: the DID and the device to ask it on
 * (src/lib/network/contact-address.js). Requests go peer to peer, so a DID alone reaches
 * nobody.
 */
export function contactAddressOf(page, { older = false } = {}) {
	// `&v=2` as the app's own code ends (contact-address.js): this app takes its card in our
	// book under a DID it has there alone (#273). `older`: the code of an app from before that
	return page.evaluate((older) => `${window.orbitdb.identity.id}?peer=${window.helia.libp2p.peerId.toString()}${older ? '' : '&v=2'}`, older);
}

/**
 * A passkey of this site that never made an address book (registered, nothing kept):
 * "Sign in with an existing passkey" with it asks before making one (the ask-new state).
 */
export async function strayPasskey(page) {
	await page.evaluate(async () => {
		await navigator.credentials.create({
			publicKey: {
				challenge: crypto.getRandomValues(new Uint8Array(32)),
				rp: { name: 'deContact', id: location.hostname },
				user: { id: crypto.getRandomValues(new Uint8Array(16)), name: 'stranger', displayName: 'stranger' },
				pubKeyCredParams: [{ alg: -7, type: 'public-key' }],
				authenticatorSelection: { residentKey: 'required', userVerification: 'required' },
				extensions: { prf: {} }
			}
		});
	});
}
