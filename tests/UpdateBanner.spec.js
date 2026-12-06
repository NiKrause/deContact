import { test, expect } from './helpers/policy.js';
import { addCard, addVirtualAuthenticator, createAddressBook, newPerson } from './helpers/passkeys.js';
import { fillOnboardingCard, invitationLink, openLink, secure } from './helpers/onboarding.js';
import { checkEveryWidth } from './helpers/axe.js';
import { DEVICES, size } from './helpers/devices.js';

// A running app learns of a newer build (#121, src/lib/pwa/update.js, UpdateBanner.svelte).
// The test deploys one by answering _app/version.json with another version than the build's,
// and makes the app look by a focus event, as when a phone app is opened again (SvelteKit
// also looks every five minutes).
// 1. Nothing new: no banner. A newer build: the banner, and the version line old → new.
//    "Not now" puts it away until the next start; Reload starts the app at the same place.
// 2. It never breaks off an exchange: not while Show my code is open, not on the invitee's
//    form. An address book that lives in this tab only (#97) is secured first: the banner
//    offers the passkey, and Reload only after it.

const people = {
	alice: { first: 'Alice', last: 'Wolkenfabrik', city: 'Musterstadt' },
	bob: { first: 'Bob', last: 'Stromwerk', email: 'bob@example.com' }
};
const NEXT = '9.9.9+0123456789ab';

/** from now on the build that is out is `version`, for every page of `context` */
const deploy = (context, version) =>
	context.route('**/_app/version.json', (route) =>
		route.fulfill({ contentType: 'application/json', headers: { 'cache-control': 'no-cache' }, body: JSON.stringify({ version }) })
	);

/** the app looks for a newer build, as when it comes back to the foreground */
const lookAgain = (page) => page.evaluate(() => window.dispatchEvent(new Event('focus')));

/** the app looks until the banner is there: a look before the app has started goes unheard */
const lookUntilShown = (page, banner) =>
	expect
		.poll(
			async () => {
				await lookAgain(page);
				return banner.count();
			},
			{ timeout: 30000 }
		)
		.toBe(1);

/** a moment for a look that should find nothing to say */
const aLook = (page) => page.waitForTimeout(1500);

test('a newer build: said at the bottom, put away until the next start, and Reload starts it at the same place', async ({ browser }) => {
	test.setTimeout(240000);
	// no service worker: every request of the page reaches the test's route
	const context = await browser.newContext({ serviceWorkers: 'block' });
	try {
		const page = await context.newPage();
		await addVirtualAuthenticator(page);
		await page.goto(process.env.PAGE_URL);
		await createAddressBook(page, people.alice.first);
		await addCard(page, people.alice);
		await page.getByRole('link', { name: 'Contacts' }).click();
		const banner = page.getByTestId('update-banner');
		/** the version line is in Settings: a look there, and back to Contacts */
		const versionLine = async (/** @type {(line: import('@playwright/test').Locator) => Promise<void>} */ check) => {
			await page.getByRole('link', { name: 'Settings' }).click();
			await check(page.getByTestId('app-version'));
			await page.getByRole('link', { name: 'Contacts' }).click();
			await expect(page.getByTestId('place-contacts')).toBeVisible();
		};

		await test.step('the build that runs is the newest: nothing to say', async () => {
			await lookAgain(page);
			await aLook(page);
			await expect(banner).toHaveCount(0);
			await versionLine(async (line) => {
				await expect(line).toBeVisible();
				await expect(line).not.toContainText('→');
			});
		});

		await test.step('a newer build is out: the banner, and the version line says old → new', async () => {
			await deploy(context, NEXT);
			await lookAgain(page);
			await expect(banner).toContainText('A new version of deContact is ready.');
			await expect(banner.getByRole('button', { name: 'Reload' })).toBeVisible();
			await versionLine((line) => expect(line).toHaveText(/^Version \S+ → 9\.9\.9$/));
			// still there after the look at Settings
			await expect(banner).toContainText('A new version of deContact is ready.');
		});

		await test.step('axe finds nothing at any width; on the narrowest phone it fits above the navigation', async () => {
			await checkEveryWidth(page, 'the update banner');
			await page.setViewportSize(size(DEVICES[0]));
			await page.waitForTimeout(300);
			const box = await banner.boundingBox();
			const nav = await page.getByTestId('main-nav').boundingBox();
			expect(box.x).toBeGreaterThanOrEqual(0);
			expect(box.x + box.width).toBeLessThanOrEqual(DEVICES[0].width);
			expect(box.y + box.height).toBeLessThanOrEqual(nav.y);
			expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(DEVICES[0].width);
			await page.setViewportSize(size(DEVICES.at(-1)));
		});

		await test.step('Not now puts it away; the next start brings it back', async () => {
			await banner.getByRole('button', { name: 'Not now' }).click();
			await expect(banner).toHaveCount(0);
			await lookAgain(page);
			await aLook(page);
			await expect(banner).toHaveCount(0);
			await page.reload();
			await expect(page.getByRole('button', { name: 'Unlock with passkey' })).toBeVisible();
			await lookUntilShown(page, banner);
		});

		await test.step('Reload: a new start, at the same place', async () => {
			await page.evaluate(() => (window.__beforeReload = true));
			await Promise.all([page.waitForEvent('load'), banner.getByRole('button', { name: 'Reload' }).click()]);
			expect(await page.evaluate(() => window.__beforeReload)).toBeUndefined();
			expect(new URL(page.url()).hash).toBe('#/contacts');
			await page.getByRole('button', { name: 'Unlock with passkey' }).click();
			await expect(page.getByTestId('place-contacts')).toBeVisible();
		});
	} finally {
		await context.close();
	}
});

test('it never breaks off an exchange, and an address book in this tab only is secured first', async ({ browser }) => {
	test.setTimeout(360000);
	const alice = await newPerson(browser, people.alice);
	let bob;
	try {
		await deploy(alice.page.context(), NEXT);

		await test.step('Show my code is open: the banner waits until it is closed', async () => {
			await alice.page.getByRole('link', { name: 'Exchange' }).click();
			await alice.page.getByRole('button', { name: 'Show my code' }).click();
			await expect(alice.page.getByTestId('qr-summary')).toBeVisible();
			await lookAgain(alice.page);
			await aLook(alice.page);
			await expect(alice.page.getByTestId('update-banner')).toHaveCount(0);
			await alice.page.keyboard.press('Escape');
			await expect(alice.page.getByTestId('update-banner')).toContainText('A new version of deContact is ready.');
		});

		const link = await invitationLink(alice.page);
		bob = await openLink(browser, link);
		await deploy(bob.page.context(), NEXT);
		const banner = bob.page.getByTestId('update-banner');

		await test.step("the invitee's form: no banner while he is on it", async () => {
			await lookAgain(bob.page);
			await aLook(bob.page);
			await expect(banner).toHaveCount(0);
		});

		await test.step('his address book lives in this tab only: secure it first, then Reload', async () => {
			await fillOnboardingCard(bob.page, people.bob);
			await bob.page.getByRole('button', { name: /^Save and share/ }).click();
			await expect(bob.page.getByRole('link', { name: 'Contacts' })).toBeVisible();
			await expect(bob.page.getByTestId('waiting-for-phone')).toHaveCount(0, { timeout: 120000 });
			await lookAgain(bob.page);
			await expect(banner).toContainText('Secure your address book first, then reload');
			await expect(banner.getByRole('button', { name: 'Reload' })).toHaveCount(0);
			await secure(bob.page, bob.page.getByTestId('update-secure'));
			await expect(banner.getByRole('button', { name: 'Reload' })).toBeVisible();
		});
	} finally {
		await Promise.all([alice, bob].filter(Boolean).map((person) => person.close()));
	}
});
