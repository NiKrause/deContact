import { existsSync } from 'node:fs';
import { firefox } from '@playwright/test';
import { test, expect, keepCardViewer } from './helpers/policy.js';
import { browserSettings, listedContacts, newPerson } from './helpers/passkeys.js';
import { fillOnboardingCard, invitationLink } from './helpers/onboarding.js';

// An invitation opened in Firefox (a field test on Windows 10 with Firefox 161: the invitee
// did not know how to go on). Every other spec runs both sides in Chromium.
// 1. Alice shows her code in Chromium: the virtual authenticator her passkey needs is Chromium's.
// 2. Bob opens her link in Firefox, without a passkey: her card arrives and opens on the whole
//    screen, with "Send my contact details back" under it, within the window.
// 3. He fills in his card, saves and shares: he is in her book.
// 4. Nothing was thrown in his page, and the policy refused nothing (helpers/policy.js).
//
// And Firefox with WebRTC switched off (media.peerconnection.enabled, as privacy guides and
// some add-ons set it): the page has no RTCPeerConnection.
// 5. Her card arrives all the same, through the relay, and no dial over WebRTC was tried
//    (webrtc-support.js: each one failed, which held the card up for half a minute).
// 6. Settings → Network says that this browser offers no WebRTC, and its switch is off limits.
//
// E2E_INVITEE_BROWSER=chromium runs the same steps with the test's own browser, to check the
// spec where Firefox is not installed (WebRTC switched off: its globals taken out of the page).
// Without Firefox the spec is skipped, except in CI, where it is installed
// (.github/workflows/main.yml).

const people = {
	alice: { first: 'Alice', last: 'Wolkenfabrik', city: 'Musterstadt' },
	bob: { first: 'Bob', last: 'Stromwerk', email: 'bob@example.com' }
};
const inChromium = process.env.E2E_INVITEE_BROWSER === 'chromium';
const firefoxInstalled = existsSync(firefox.executablePath());
/** a laptop's window with the browser's bars taken off */
const LAPTOP = { width: 1366, height: 650 };

/** takes WebRTC out of a page of the test's own browser, as Firefox does with media.peerconnection.enabled off */
const withoutWebRTC = (context) =>
	context.addInitScript(() => {
		for (const name of ['RTCPeerConnection', 'webkitRTCPeerConnection', 'RTCDataChannel', 'RTCSessionDescription', 'RTCIceCandidate']) {
			Object.defineProperty(window, name, { value: undefined, configurable: true });
		}
	});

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
			await expect(next).toHaveText('Send my contact details back');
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

test('Firefox with WebRTC switched off: her card arrives through the relay, and Settings says why', async ({ browser }) => {
	test.skip(!inChromium && !firefoxInstalled && !process.env.CI, 'Firefox is not installed: pnpm exec playwright install firefox');
	test.setTimeout(480000);
	const alice = await newPerson(browser, people.alice);
	const invitee = inChromium ? browser : await firefox.launch({ firefoxUserPrefs: { 'media.peerconnection.enabled': false } });
	/** @type {import('@playwright/test').BrowserContext | undefined} */
	let context;
	const thrown = [];
	const lines = [];
	try {
		const link = await invitationLink(alice.page);

		context = await invitee.newContext({ locale: 'en-US', viewport: LAPTOP });
		await browserSettings(context);
		if (inChromium) await withoutWebRTC(context);
		const page = await context.newPage();
		page.on('pageerror', (error) => thrown.push(String(error)));
		page.on('console', (message) => lines.push(`${message.type()}: ${message.text()}`));

		await test.step('Bob opens the link in a browser without WebRTC: her card arrives', async () => {
			const opened = Date.now();
			await page.goto(link);
			await expect(page.getByTestId('onboarding')).toBeVisible();
			expect(await page.evaluate(() => typeof window.RTCPeerConnection)).toBe('undefined');
			await expect(page.getByTestId('inviter-card')).toHaveText(`${people.alice.first} ${people.alice.last} was added to your address book`, {
				timeout: 120000
			});
			test.info().annotations.push({ type: 'her card arrived after', description: `${Date.now() - opened} ms` });
			// the network started as with WebRTC switched off: nothing was dialled over it
			expect(lines.filter((line) => /webrtc/i.test(line) && /failed|not a constructor/.test(line))).toEqual([]);
		});

		await test.step('Settings → Network: this browser offers no WebRTC, and the switch cannot be turned', async () => {
			// by the address, without a reload: his address book lives in this tab only
			await page.evaluate(() => (window.location.hash = '/settings/network'));
			await expect(page.getByTestId('webrtc-hint')).toHaveText(
				'This browser does not offer WebRTC, or has it switched off: other browsers are reached through the relay.'
			);
			await expect(page.locator('#webrtc-toggle')).toBeDisabled();
			await expect(page.getByTestId('webrtc-reload')).toBeEmpty();
		});

		expect(thrown, 'errors thrown in the page').toEqual([]);
	} finally {
		await test.info().attach('console of the invitee', { body: lines.join('\n'), contentType: 'text/plain' });
		if (thrown.length) console.log(`thrown in the invitee's page:\n${thrown.join('\n')}`);
		await context?.close();
		if (!inChromium) await invitee.close();
		await alice.close();
	}
});
