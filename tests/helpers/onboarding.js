// Invitation links in the E2E tests (#72, #86, #97): the link in the QR code, somebody new
// who opens it (the form at once, a passkey afterwards), their onboarding form, and what an
// address book ever held under a key.
import { expect } from '@playwright/test';
import { deriveSubkey } from '@le-space/orbitdb-identity-provider-webauthn-did/vault';
import { contactKey } from '@le-space/orbitdb-access-controller-decontact';
import { openCard } from '../../src/lib/encryption/cards.js';
import { createPairwise } from '../../src/lib/identity/pairwise.js';
import { encryptionKeysFromSeed } from '../../src/lib/encryption/sealing.js';
import {
	addVirtualAuthenticator,
	browserSettings,
	continuePasskeyStep,
	createAddressBook,
	didOf,
	forgetThisDevice,
	prfOutputs,
	recordCeremonies,
	takeCeremonies
} from './passkeys.js';

// part of the data format (src/lib/identity/vault.js)
const IDENTITY_INFO = 'decontact/identity/v1';
/** what the QR dialog says the code does (i18n `qr.summary*`) */
export const QR_SUMMARY = {
	both: 'Anyone with this code can read this business card for 24 hours, also while your phone is offline. The first person can send you theirs right away; you are asked about anyone after that.',
	now: 'Anyone with this code can read this business card for 24 hours, also while your phone is offline.',
	ask: 'Only deContact can scan this code: the person sends you a request, and you decide whether to share your contact details.'
};

/**
 * An app in the background: its device does not answer contact requests (the end-to-end
 * build's hook, src/lib/network/e2e-hook.js), or does again.
 */
export const answerRequests = (page, answering) =>
	page.evaluate(
		(answering) =>
			answering ? window.__decontactE2E.resumeRequests() : window.__decontactE2E.pauseRequests(),
		answering
	);

/** the options of "Show my code", unfolded: they are one line until then (QRCodeModal.svelte) */
export async function openCodeOptions(page) {
	const line = page.getByTestId('qr-options-line');
	if ((await line.getAttribute('aria-expanded')) !== 'true') await line.click();
	await expect(line).toHaveAttribute('aria-expanded', 'true');
}

/**
 * The circle the codes of `page` are for, chosen on the start screen (#100): '' for the whole
 * card. The focus first: it brings the controls in, also on a touch screen where they take no
 * tap while they are out.
 */
export async function chooseCodeCircle(page, circle) {
	const chip = page.getByTestId(`code-circle-${circle || 'all'}`);
	await chip.locator('input').focus();
	await chip.click();
	await expect(chip.locator('input')).toBeChecked();
}

/** the business card the codes of `page` give, chosen on the start screen by the name its owner gave it */
export async function chooseCodeCard(page, name) {
	const pip = page.getByTestId('card-switcher').getByRole('button', { name, exact: true });
	await pip.focus();
	await pip.click();
	await expect(pip).toHaveAttribute('aria-current', 'true');
}

/**
 * The invitation link in the QR code of `page`, pointing at the app under test.
 * "Share right away" and "Also ask for their contact details" are on by default;
 * `twoWay: false` turns the second off first. `circle`: the one whoever opens it joins
 * (#100), '' for the whole card; else the one chosen last on this device, or the default for
 * a new code. `businessCard`: the name of the business card they get (business-cards.js);
 * else the one the start screen shows.
 */
export async function invitationLink(page, { twoWay = true, circle, businessCard } = {}) {
	await page.getByRole('link', { name: 'Exchange' }).click();
	// what the code gives is chosen on the start screen, before it is shown: the card first,
	// which comes with the circle chosen for it, then the circle
	if (businessCard !== undefined) await chooseCodeCard(page, businessCard);
	if (circle !== undefined) await chooseCodeCircle(page, circle);
	await page.getByRole('button', { name: 'Show my code' }).click();
	await openCodeOptions(page);
	await expect(page.getByRole('radio', { name: 'Share right away' })).toBeChecked();
	const option = page.getByRole('checkbox', { name: 'Also ask for their contact details' });
	await expect(option).toBeChecked();
	await expect(page.getByTestId('qr-summary')).toHaveText(QR_SUMMARY.both);
	if (!twoWay) {
		await page.getByText('Also ask for their contact details', { exact: true }).click();
		await expect(option).not.toBeChecked();
		await expect(page.getByTestId('qr-summary')).toHaveText(QR_SUMMARY.now);
	}
	// a token of 1.<nonce>.<expiry>.<two-way>.<signature>, issued again for the new choice
	const qrCode = page.locator('img.qrcode');
	await expect(qrCode).toHaveAttribute(
		'alt',
		new RegExp(`onBoardingToken=1\\.[A-Za-z0-9_-]{22}\\.\\d+\\.${twoWay ? 1 : 0}\\.`)
	);
	const link = await qrCode.getAttribute('alt');
	await page.keyboard.press('Escape');
	// the link leads back to the app that showed it, not to some other address
	expect(link.startsWith(`${process.env.PAGE_URL}#/onboarding/`)).toBe(true);
	return link;
}

/**
 * An invitation link of `page` as it is 25 hours after it was made: its token expired an hour
 * ago (contact-messages.js ONBOARDING_TOKEN_TTL_MS). The token is signed, so the link cannot
 * be changed afterwards: the page's clock goes back while its code is made. `options`: as
 * invitationLink's.
 */
export async function expiredInvitationLink(page, options) {
	await page.evaluate(() => {
		const now = Date.now;
		window.__e2eNow = now;
		Date.now = () => now() - 25 * 60 * 60 * 1000;
	});
	try {
		const link = await invitationLink(page, options);
		const expiresAt = Number(/onBoardingToken=1\.[A-Za-z0-9_-]{22}\.(\d+)\./.exec(link)?.[1]);
		expect(expiresAt, 'the token expired').toBeLessThan(Date.now());
		return link;
	} finally {
		await page.evaluate(() => {
			Date.now = window.__e2eNow;
		});
	}
}

/**
 * a browser of its own with a virtual authenticator, its console collected
 *
 * @param {{ webRTC?: boolean, relays?: { use?: string[], deny?: string[] }, setup?: (context: import('@playwright/test').BrowserContext) => Promise<void>, context?: import('@playwright/test').BrowserContextOptions }} [settings]
 *   as newPerson's; setup: runs before the app loads, e.g. to pose as an iPhone (asIphone)
 */
export async function newBrowser(browser, settings) {
	// context: Playwright's options, e.g. a touch screen ({ hasTouch: true, isMobile: true })
	const context = await browser.newContext(settings?.context ?? {});
	await browserSettings(context, settings);
	if (settings?.setup) await settings.setup(context);
	const page = await context.newPage();
	const lines = [];
	page.on('console', (message) => lines.push(message.text()));
	await addVirtualAuthenticator(page);
	await recordCeremonies(page);
	return {
		page,
		lines,
		saw: (text) => lines.some((line) => line.includes(text)),
		close: () => context.close()
	};
}

/**
 * Somebody new opens an invitation link (#97): the inviter's card on its way at once, without
 * a passkey and without a form. Their temporary identity starts as the page opens; the passkey
 * comes after the exchange (`secure`). `settings`: as newPerson's.
 */
export async function openLink(browser, link, settings) {
	const person = await newBrowser(browser, settings);
	const { page } = person;
	await page.goto(link);
	await expect(page.getByTestId('onboarding')).toBeVisible();
	await expect(page.getByTestId('sign-in-instead')).toBeVisible();
	expect(await takeCeremonies(page), 'a passkey prompt before the card').toEqual([]);
	person.did = await didOf(page);
	return person;
}

/**
 * The person's own card in the onboarding: the form, opened if it is not ("Send my
 * contact details back", or "Fill in my card" while hers is on its way), at the step named: 'name' (email,
 * first and last name), 'contact' (phone and profiles), 'address' or 'save'.
 *
 * @param {import('@playwright/test').Page} page
 * @param {'name' | 'contact' | 'address' | 'save'} [step]
 */
export async function onboardingStep(page, step = 'name') {
	const form = page.getByTestId('onboarding-form');
	const start = page.getByTestId('onboarding-start-form');
	await expect(form.or(start).first()).toBeVisible({ timeout: 30000 });
	if (!(await form.isVisible())) {
		// her card may lie over the page on the whole screen (a spec that does not put it away,
		// helpers/policy.js closesCardViewer): then the way on is under it, as for a person
		const viaCard =
			(await page.getByTestId('card-viewer').isVisible()) &&
			(await page
				.getByTestId('card-viewer-next')
				.click({ timeout: 3000 })
				.then(() => true)
				.catch(() => false));
		if (!viaCard) await start.click();
	}
	await expect(form).toBeVisible();
	if ((await form.getAttribute('data-step')) !== step) await page.getByTestId(`onboarding-to-${step}`).click();
	await expect(form).toHaveAttribute('data-step', step);
}

/** the person starts on the form: its first step, the email field */
export async function startOnTheForm(page) {
	await onboardingStep(page, 'name');
	await page.getByPlaceholder('Enter email...').focus();
}

/**
 * Somebody opens an invitation link with a passkey first, today's flow: "Already have a
 * deContact passkey? Sign in" on the form, then a new address book on the passkey screen.
 */
export async function openLinkWithPasskey(browser, link, label = 'Invitee') {
	const person = await newBrowser(browser);
	const { page } = person;
	await page.goto(link);
	// by its id: on an iPhone it reads "Sign in with a passkey", in a line of its own above the card
	await page.getByTestId('sign-in-instead').click();
	await expect(page.getByText('Create a passkey to open your own address book')).toBeVisible();
	person.did = await createAddressBook(page, label);
	await expect(page.getByTestId('onboarding')).toBeVisible();
	return person;
}

/**
 * "Secure with a passkey" (the banner's or the settings'): two prompts, the second announced.
 * Then the offer is gone; nothing asks for recovery words or a second passkey on the way in.
 */
export async function secure(
	page,
	button = page.getByRole('button', { name: 'Secure with a passkey' })
) {
	await button.click();
	await continuePasskeyStep(page);
	await expect(button).toHaveCount(0);
	await expect(page.getByTestId('safeguards-offer')).toHaveCount(0);
}

/**
 * Whether leaving the page now asks first (beforeunload). Asked of the page's own handler,
 * so no dialog opens.
 */
export function warnsBeforeLeaving(page) {
	return page.evaluate(() => {
		const event = new Event('beforeunload', { cancelable: true });
		window.dispatchEvent(event);
		return event.defaultPrevented;
	});
}

/** how many lines of a person's console contain `text` */
export const times = (person, text) => person.lines.filter((line) => line.includes(text)).length;

/** the onboarding form: email first, the names, the address only on request */
export async function fillOnboardingCard(page, { email, first, last }) {
	await onboardingStep(page, 'name');
	await page.getByPlaceholder('Enter email...').fill(email);
	if (first) await page.getByPlaceholder('Enter firstname...').fill(first);
	if (last) await page.getByPlaceholder('Enter lastname...').fill(last);
	// "That's enough: save": the last step, with what the inviter gets and the choice
	await onboardingStep(page, 'save');
}

/** the names in this browser's own address book, first name and last name */
export function names(page) {
	return page.evaluate(async () => {
		if (!window.mydb) return [];
		return (await window.mydb.all()).map(
			(record) => `${record.value.firstName} ${record.value.lastName}`
		);
	});
}

/**
 * Every card of `contact` (a DID) that was ever put into the book of `owner` (a person from
 * newPerson), oldest first, opened with the owner's keys: what the book held at any time,
 * not only now. Under the DID the contact has in that book alone (#273), where it says
 * inside whose it is, or under their own, as an earlier app wrote it. The X25519 key comes
 * from the vault's root, the first passkey's PRF output.
 */
export async function everPutOf(owner, contact) {
	const [root] = await prfOutputs(owner.page);
	const seed = await deriveSubkey(Uint8Array.from(Buffer.from(root, 'hex')), IDENTITY_INFO);
	const keys = await encryptionKeysFromSeed(seed, { did: owner.did });
	const pairwise = createPairwise({ me: owner.did, keys });
	const under = [contactKey(await pairwise.didInOurBook(contact)), contactKey(contact)];
	const values = await owner.page.evaluate(async (under) => {
		const entries = await window.mydb.raw.log.values();
		return entries
			.filter((entry) => entry.payload?.op === 'PUT' && under.includes(entry.payload?.key))
			.map((entry) => entry.payload.value);
	}, under);
	return Promise.all(values.map((value) => openCard(value, { bookOwner: owner.did, keys, didOf: pairwise.didInOurBook })));
}

/** the key of `contact`'s card in the book of `owner`: under the DID `contact` has there alone (#273) */
export async function cardKeyIn(owner, contact) {
	return contactKey(await owner.page.evaluate((did) => window.__decontactE2E.didOf(did), contact.did));
}

/** the key of this person's card in the book of the DID `owner`: under the DID they have there alone (#273) */
export async function ownCardKeyIn(person, owner) {
	return contactKey(await person.page.evaluate((did) => window.__decontactE2E.didIn(did), owner));
}

/**
 * The browser says it is an iPhone's Safari, and, with `installed`, the app on its Home
 * Screen (`navigator.standalone`): what lib/pwa/install.js asks (#181). The engine stays
 * Chromium; the storage of its own that an installed app has there is a new context here.
 */
export const asIphone =
	({ installed = false } = {}) =>
	async (context) => {
		await context.addInitScript((installed) => {
			Object.defineProperty(navigator, 'userAgent', {
				get: () =>
					'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1'
			});
			if (installed) Object.defineProperty(navigator, 'standalone', { get: () => true });
		}, installed);
	};

/**
 * The browser says it is Chrome on an Android phone: where Chrome offers to install
 * (chromeOffersToInstall), its dialog; until then, or after it was dismissed, the way through
 * Chrome's menu (lib/pwa/install.js androidBrowser).
 */
export const asAndroid = () => async (context) => {
	await context.addInitScript(() => {
		Object.defineProperty(navigator, 'userAgent', {
			get: () => 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36'
		});
	});
};

/**
 * Chrome says the app can be installed: its `beforeinstallprompt`, which the layout keeps
 * for our button (lib/pwa/install.js). The prompt counts how often it was opened
 * (installPrompts). A page load forgets it, as in Chrome: call this again after one.
 * outcome: what the person chooses in the dialog, 'accepted' or 'dismissed'.
 */
export async function chromeOffersToInstall(page, { outcome = 'accepted' } = {}) {
	await page.evaluate((outcome) => {
		const event = new Event('beforeinstallprompt', { cancelable: true });
		event.prompt = async () => {
			window.__installPrompted = (window.__installPrompted ?? 0) + 1;
		};
		event.userChoice = Promise.resolve({ outcome, platform: 'web' });
		window.dispatchEvent(event);
	}, outcome);
}

/** how often this page opened Chrome's install dialog */
export const installPrompts = (page) => page.evaluate(() => window.__installPrompted ?? 0);

/**
 * The app on an iPhone's Home Screen, as far as one browser can pose as it (#181): Safari's
 * passkeys (the same authenticator), a storage of its own (this browser forgets everything
 * it kept) and `navigator.standalone`. After it, Safari's side is gone here; on a phone it
 * stays.
 */
export async function openFromIphoneHomeScreen(page) {
	await forgetThisDevice(page);
	await page.context().addInitScript(() => Object.defineProperty(navigator, 'standalone', { get: () => true }));
	await page.goto(process.env.PAGE_URL);
}

/**
 * The app installed from Chrome, opened from the home screen: Chrome's storage, a new start,
 * a window of its own. Chromium opens no such window for a test, and takes no override of
 * the display mode, so the page is told that it runs in one (`display-mode: standalone`).
 */
export async function openInstalledFromChrome(page) {
	await page.context().addInitScript(() => {
		const original = window.matchMedia.bind(window);
		window.matchMedia = (query) => {
			const list = original(query);
			if (!/display-mode:\s*standalone/.test(query)) return list;
			return new Proxy(list, {
				get: (target, key) => (key === 'matches' ? true : typeof target[key] === 'function' ? target[key].bind(target) : target[key])
			});
		};
	});
	await page.goto(process.env.PAGE_URL);
}
