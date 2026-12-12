import { existsSync } from 'node:fs';
import { firefox } from '@playwright/test';
import { test, expect, keepCardViewer } from './helpers/policy.js';
import { browserSettings, listedContacts, newPerson } from './helpers/passkeys.js';
import { fillOnboardingCard, invitationLink } from './helpers/onboarding.js';

// An invitation opened in Firefox (a field test on Windows 10 with Firefox 161: the invitee
// did not know how to go on). Every other spec runs both sides in Chromium.
// 1. Alice shows her code in Chromium: the virtual authenticator her passkey needs is Chromium's.
// 2. Bob opens her link in Firefox, without a passkey: her card arrives and opens on the whole
//    screen, with "Your card for Alice" under it, within the window.
// 3. He fills in his card, saves and shares: he is in her book.
// 4. Nothing was thrown in his page, and the policy refused nothing (helpers/policy.js).
//
// E2E_INVITEE_BROWSER=chromium runs the same steps with the test's own browser, to check the
// spec where Firefox is not installed. Without Firefox the spec is skipped, except in CI,
// where it is installed (.github/workflows/main.yml).

const people = {
	alice: { first: 'Alice', last: 'Wolkenfabrik', city: 'Musterstadt' },
	bob: { first: 'Bob', last: 'Stromwerk', email: 'bob@example.com' }
};
const inChromium = process.env.E2E_INVITEE_BROWSER === 'chromium';
const firefoxInstalled = existsSync(firefox.executablePath());
/** a laptop's window with the browser's bars taken off */
const LAPTOP = { width: 1366, height: 650 };

test('an invitation opened in Firefox: her card arrives, and he shares his', async ({ browser }) => {
	test.skip(!inChromium && !firefoxInstalled && !process.env.CI, 'Firefox is not installed: pnpm exec playwright install firefox');
	test.setTimeout(480000);
	const alice = await newPerson(browser, people.alice);
	const invitee = inChromium ? browser : await firefox.launch();
	/** @type {import('@playwright/test').BrowserContext | undefined} */
	let context;
	const thrown = [];
	const lines = [];
	try {
		const link = await invitationLink(alice.page);

		context = await invitee.newContext({ locale: 'en-US', viewport: LAPTOP });
		await browserSettings(context);
		const page = await context.newPage();
		page.on('pageerror', (error) => thrown.push(String(error)));
		page.on('console', (message) => lines.push(`${message.type()}: ${message.text()}`));

		await test.step('Bob opens the link: her card on the whole screen, and the way on within the window', async () => {
			await page.goto(link);
			// her card stays on the whole screen: this spec looks at it (after the page's first
			// answer, when the handler that would close it is in place)
			await keepCardViewer(page);
			await expect(page.getByTestId('onboarding')).toBeVisible();
			const viewer = page.getByTestId('card-viewer');
			await expect(viewer).toBeVisible({ timeout: 120000 });
			// the card is drawn: a picture with a size, inside the window
			const image = viewer.getByTestId('card-viewer-image');
			await expect(image).toBeVisible();
			expect(await image.evaluate((img) => img.complete && img.naturalWidth > 0)).toBe(true);
			const box = await image.boundingBox();
			expect(box.width).toBeGreaterThan(300);
			expect(box.x).toBeGreaterThanOrEqual(0);
			expect(box.x + box.width).toBeLessThanOrEqual(LAPTOP.width);
			// the way on comes in under it, a moment later
			const next = viewer.getByTestId('card-viewer-next');
			await expect(next).toHaveText(`Your card for ${people.alice.first}`);
			await expect(next).toBeInViewport({ ratio: 1 });
			await expect.poll(() => next.evaluate((button) => getComputedStyle(button.parentElement).opacity)).toBe('1');
			await page.screenshot({ path: test.info().outputPath('card-arrived.png') });
			await next.click();
			await expect(viewer).toHaveCount(0);
		});

		await test.step('he fills in his card, saves and shares: he is in her book', async () => {
			await fillOnboardingCard(page, people.bob);
			await page.getByRole('button', { name: `Save and share with ${people.alice.first}` }).click({ timeout: 120000 });
			await expect
				.poll(async () => (await listedContacts(alice.page)).join(' | '), { timeout: 120000 })
				.toContain(people.bob.last);
			await page.screenshot({ path: test.info().outputPath('saved.png') });
		});

		expect(thrown, 'errors thrown in the page').toEqual([]);
	} finally {
		// what the browser said, for a run that failed
		await test.info().attach('console of the invitee', { body: lines.join('\n'), contentType: 'text/plain' });
		if (thrown.length) console.log(`thrown in the invitee's page:\n${thrown.join('\n')}`);
		await context?.close();
		if (!inChromium) await invitee.close();
		await alice.close();
	}
});
