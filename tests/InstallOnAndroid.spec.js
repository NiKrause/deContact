import { test, expect } from './helpers/policy.js';
import { newPerson } from './helpers/passkeys.js';
import { asAndroid, chromeOffersToInstall, fillOnboardingCard, installPrompts, invitationLink, newBrowser, openLink, secure } from './helpers/onboarding.js';

// Installing on Android where the browser opens no dialog of its own (lib/pwa/install.js):
// the way through its menu, said for the browser it is, and nothing in an app's own browser
// but the way into the phone's. The browsers of these tests say they are Samsung Internet,
// Chrome on Android, or Telegram's built-in browser (by the user agent, and what Telegram puts
// into the page); the engine stays Chromium. Chrome's dialog where it offers one:
// tests/OnboardingToInstalledApp.spec.js and tests/VCard.spec.js.
// 1. Bob opens Alice's link in Samsung Internet and shares his card. Settings says to secure
//    it first. He secures it: the banner's last step offers to install at once (the installed
//    app shares the browser's storage), and its guide names Samsung Internet's way.
// 2. Chrome on Android before it offers its dialog: its menu; after the dialog was dismissed:
//    its menu again; after it was accepted: nothing.
// 3. Telegram's built-in browser: the invitation's hint says that installing is not possible
//    there. After "Continue here" and the exchange, Settings says that the phone's browser
//    installs, once a passkey keeps the address book; after securing, with the link into it.

const people = {
	alice: { first: 'Alice', last: 'Wolkenfabrik', city: 'Musterstadt' },
	bob: { email: 'bob@example.com', first: 'Bob', last: 'Stromwerk' },
	carol: { first: 'Carol', last: 'Beispiel' }
};

const SAMSUNG_INTERNET =
	'Mozilla/5.0 (Linux; Android 13; SAMSUNG SM-G981B) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/27.0 Chrome/125.0.0.0 Mobile Safari/537.36';
const TELEGRAM_ANDROID =
	'Mozilla/5.0 (Linux; Android 13; SM-G981B Build/TP1A.220624.014; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/140.0.0.0 Mobile Safari/537.36';

/** the browser says it is `agent`; `telegram`: Telegram's built-in browser, which puts its proxy into the page */
const posingAs =
	(agent, { telegram = false } = {}) =>
	async (context) => {
		await context.addInitScript(
			({ agent, telegram }) => {
				Object.defineProperty(navigator, 'userAgent', { get: () => agent });
				if (telegram) window.TelegramWebviewProxy = { postEvent() {} };
			},
			{ agent, telegram }
		);
	};

test('Samsung Internet installs from its own menu: the banner and Settings say how, after securing', async ({ browser }) => {
	test.setTimeout(300000);
	const alice = await newPerson(browser, people.alice);
	let bob;
	try {
		const link = await invitationLink(alice.page);
		bob = await openLink(browser, link, { setup: posingAs(SAMSUNG_INTERNET) });
		const { page } = bob;

		await test.step('Bob shares his card; Settings says to secure first', async () => {
			await fillOnboardingCard(page, people.bob);
			await page.getByRole('button', { name: /^Save and share/ }).click({ timeout: 120000 });
			await page.getByTestId('main-nav').getByRole('link', { name: 'Settings' }).click();
			await expect(page.getByTestId('settings-install-secure-first')).toContainText('until then it lives in this tab only');
			await expect(page.getByRole('button', { name: 'Install deContact' })).toHaveCount(0);
		});

		await test.step("he secures it; the banner's last step names Samsung Internet's way, at once", async () => {
			await page.getByTestId('main-nav').getByRole('link', { name: 'Exchange' }).click();
			const offer = page.getByTestId('secure-offer');
			await expect(offer.getByTestId('secure-way-install')).toHaveText('Install the app');
			await secure(page, offer.getByRole('button', { name: 'Secure with a passkey' }));
			await page.getByTestId('secure-safeguards').getByRole('button', { name: 'Skip' }).click();
			const step = page.getByTestId('secure-install');
			await expect(step.getByRole('heading', { name: 'One more step: install deContact' })).toBeVisible();
			await step.getByRole('button', { name: 'Install deContact' }).click();
			const guide = step.getByTestId('secure-install-offer-guide');
			await expect(guide).toHaveAttribute('data-browser', 'samsung');
			await expect(guide).toHaveText(
				'In Samsung Internet, tap the install icon in the address bar. If there is none, open the menu (≡ at the bottom right), then "Add page to" and "Home screen".'
			);
			expect(await installPrompts(page)).toBe(0);
		});

		await test.step('Settings offers it too, with the same guide', async () => {
			await page.getByTestId('main-nav').getByRole('link', { name: 'Settings' }).click();
			await page.getByTestId('settings-install').getByRole('button', { name: 'Install deContact' }).click();
			await expect(page.getByTestId('settings-install-guide')).toContainText('In Samsung Internet');
		});
	} finally {
		await Promise.all([alice, bob].filter(Boolean).map((person) => person.close()));
	}
});

test("Chrome on Android: its menu before its dialog and after it was dismissed; nothing once it was accepted", async ({ browser }) => {
	test.setTimeout(180000);
	const carol = await newPerson(browser, people.carol, { setup: asAndroid() });
	try {
		const { page } = carol;
		await page.getByTestId('main-nav').getByRole('link', { name: 'Settings' }).click();
		const offer = page.getByTestId('settings-install');
		const button = offer.getByRole('button', { name: 'Install deContact' });

		await test.step("before Chrome offers its dialog: the way through Chrome's menu", async () => {
			await button.click();
			await expect(page.getByTestId('settings-install-guide')).toHaveAttribute('data-browser', 'chrome');
			await expect(page.getByTestId('settings-install-guide')).toContainText('In Chrome, open the menu (⋮ at the top right)');
		});

		await test.step('its dialog, dismissed: the menu again', async () => {
			await chromeOffersToInstall(page, { outcome: 'dismissed' });
			await button.click();
			await expect.poll(() => installPrompts(page)).toBe(1);
			await expect(button).toBeVisible();
			await button.click();
			await expect(page.getByTestId('settings-install-guide')).toContainText('In Chrome');
		});

		await test.step('its dialog, accepted: nothing offers to install any more', async () => {
			await chromeOffersToInstall(page);
			await button.click();
			await expect.poll(() => installPrompts(page)).toBe(2);
			await expect(offer).toHaveCount(0);
		});
	} finally {
		await carol.close();
	}
});

test("Telegram's built-in browser installs nothing: the phone's browser does, after securing", async ({ browser }) => {
	test.setTimeout(300000);
	const alice = await newPerson(browser, people.alice);
	let bob;
	try {
		const link = await invitationLink(alice.page);
		bob = await newBrowser(browser, { setup: posingAs(TELEGRAM_ANDROID, { telegram: true }) });
		const { page } = bob;

		await test.step('the invitation says first that installing is not possible here either', async () => {
			await page.goto(link);
			const hint = page.getByTestId('in-app-browser');
			await expect(hint).toHaveAttribute('data-app', 'Telegram');
			await expect(hint).toContainText('Nor can deContact be installed from here.');
			await hint.getByTestId('in-app-continue').click();
		});

		await test.step('after the exchange, Settings says the phone\'s browser installs, once a passkey keeps the address book', async () => {
			await fillOnboardingCard(page, people.bob);
			await page.getByRole('button', { name: /^Save and share/ }).click({ timeout: 120000 });
			await page.getByTestId('main-nav').getByRole('link', { name: 'Settings' }).click();
			await expect(page.getByTestId('settings-install-browser')).toHaveText(
				"An app's built-in browser cannot install deContact; your phone's browser can. Secure your address book with a passkey first, then open deContact there and sign in with it."
			);
			await expect(page.getByTestId('settings-install-open-browser')).toHaveCount(0);
			await expect(page.getByRole('button', { name: 'Install deContact' })).toHaveCount(0);
		});

		await test.step("secured: the banner's last step and Settings lead into the phone's browser, at the start", async () => {
			await page.getByTestId('main-nav').getByRole('link', { name: 'Exchange' }).click();
			await secure(page, page.getByTestId('secure-offer').getByRole('button', { name: 'Secure with a passkey' }));
			await page.getByTestId('secure-safeguards').getByRole('button', { name: 'Skip' }).click();
			const step = page.getByTestId('secure-install');
			await expect(step.getByTestId('secure-install-offer-browser')).toHaveText(
				"An app's built-in browser cannot install deContact; your phone's browser can. Open deContact there and sign in with your passkey."
			);
			const open = step.getByTestId('secure-install-offer-open-browser');
			await expect(open).toHaveText('Open in the browser');
			const start = new URL('/', page.url());
			expect(await open.getAttribute('href')).toBe(
				`intent://${start.host}/#Intent;scheme=${start.protocol.slice(0, -1)};action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;end`
			);
			await expect(step.getByRole('button', { name: 'Install deContact' })).toHaveCount(0);
			await page.getByTestId('main-nav').getByRole('link', { name: 'Settings' }).click();
			await expect(page.getByTestId('settings-install-open-browser')).toBeVisible();
		});
	} finally {
		await Promise.all([alice, bob].filter(Boolean).map((person) => person.close()));
	}
});
