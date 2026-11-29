import { test, expect } from './helpers/policy.js';
import { addVirtualAuthenticator, newPerson, strayPasskey } from './helpers/passkeys.js';
import { invitationLink, openLink } from './helpers/onboarding.js';
import { checkEveryWidth } from './helpers/axe.js';
import { SETTINGS_SECTIONS, openSettings } from './helpers/settings.js';

// What a screen reader, a keyboard or weak eyes meet on each screen: axe-core with the rules
// of WCAG 2.1 A and AA, in English and German, at the width of each device of #110, light and
// dark. Each screen is checked as it is shown; one finding fails the test, and all of them
// are listed. The screens are the four places of #110 (Exchange, Contacts, My card, Settings),
// and each section of Settings.
// Not covered: the camera (<qr-scanner>), which needs a camera, and the passkey step dialog
// (<passkey-step-dialog>), which shows only during a passkey prompt.

const tabs = {
	en: ['Exchange', 'Contacts', 'My business card', 'Settings'],
	de: ['Austausch', 'Kontakte', 'Meine Visitenkarte', 'Einstellungen']
};

test('the first screen: the passkey screen, with what deContact is', async ({ browser }) => {
	test.setTimeout(300000);
	for (const [language, locale] of [
		['en', 'en-US'],
		['de', 'de-DE']
	]) {
		const context = await browser.newContext({ locale });
		try {
			const page = await context.newPage();
			await page.goto(process.env.PAGE_URL);
			await expect(page.getByTestId('passkey-gate')).toBeVisible();
			await expect(page.getByTestId('gate-lead')).toBeVisible();
			await expect(page.locator('#passkey-label')).toBeVisible();
			await checkEveryWidth(page, `the passkey screen (${language})`);
			// and with the examples unfolded (#110)
			const useful = page.getByRole('button', { name: language === 'de' ? 'Wozu ist das gut?' : 'Why is this useful?' });
			await useful.click();
			await expect(useful).toHaveAttribute('aria-expanded', 'true');
			await checkEveryWidth(page, `the passkey screen, why it is useful (${language})`);
		} finally {
			await context.close();
		}
	}
});

test('the passkey screen with a kept vault, and when a passkey opens nothing (#110)', async ({ browser }) => {
	test.setTimeout(420000);
	const alice = await newPerson(browser, { first: 'Alice', last: 'Wolkenfabrik', city: 'Musterstadt' });
	const context = await browser.newContext();
	try {
		// a reload: the vault is kept here, the screen offers to unlock it
		await alice.page.reload();
		await expect(alice.page.getByRole('button', { name: 'Unlock with passkey' })).toBeVisible();
		await checkEveryWidth(alice.page, 'the passkey screen with a kept vault (en)');
		await alice.page.getByTestId('gate-language-de').click();
		await expect(alice.page.getByRole('button', { name: 'Mit Passkey entsperren' })).toBeVisible();
		await checkEveryWidth(alice.page, 'the passkey screen with a kept vault (de)');

		const page = await context.newPage();
		await addVirtualAuthenticator(page);
		await page.goto(process.env.PAGE_URL);
		await strayPasskey(page);
		await page.getByRole('button', { name: 'Sign in with an existing passkey' }).click();
		await expect(page.getByTestId('ask-new')).toBeVisible({ timeout: 60000 });
		await checkEveryWidth(page, 'the passkey screen: this passkey opens nothing (en)');
	} finally {
		await Promise.all([alice.close(), context.close()]);
	}
});

test("the app's screens, the QR code and the invitation form", async ({ browser }) => {
	test.setTimeout(900000);
	const alice = await newPerson(browser, { first: 'Alice', last: 'Wolkenfabrik', city: 'Musterstadt' });
	let bob;
	try {
		for (const language of ['en', 'de']) {
			await test.step(`every place and the QR code (${language})`, async () => {
				const page = alice.page;
				if (language === 'de') {
					await page.getByRole('link', { name: tabs.en[3] }).click();
					await page.getByTestId('language-de').click();
					await expect(page.getByRole('link', { name: tabs.de[3] })).toBeVisible();
				}
				for (const name of tabs[language]) {
					await page.getByRole('link', { name }).click();
					await expect(page.getByRole('link', { name })).toHaveAttribute('aria-current', 'page');
					await checkEveryWidth(page, `${name} (${language})`);
				}
				// each section of Settings: on a phone a page of its own, beside the list from the open Fold on
				for (const section of SETTINGS_SECTIONS) {
					await openSettings(page, section);
					await checkEveryWidth(page, `Settings, ${section} (${language})`);
				}
				await page.getByRole('link', { name: tabs[language][0] }).click();
				await page.getByRole('button', { name: language === 'de' ? 'Meinen Code zeigen' : 'Show my code' }).click();
				await expect(page.locator('img.qrcode')).toBeVisible();
				await checkEveryWidth(page, `the QR code (${language})`);
				await page.keyboard.press('Escape');
				await expect(page.locator('img.qrcode')).toHaveCount(0);
			});
		}

		await test.step('the invitation form, in English and German', async () => {
			// back to English for the helper that reads the link
			await alice.page.getByRole('link', { name: tabs.de[3] }).click();
			await alice.page.getByTestId('language-en').click();
			await expect(alice.page.getByRole('link', { name: tabs.en[3] })).toBeVisible();
			bob = await openLink(browser, await invitationLink(alice.page));
			await checkEveryWidth(bob.page, 'the invitation form (en)');
			await bob.page.getByTestId('onboarding-language-de').click();
			await expect(bob.page.locator('html')).toHaveAttribute('lang', 'de');
			await checkEveryWidth(bob.page, 'the invitation form (de)');
		});
	} finally {
		await Promise.all([alice.close(), bob?.close()]);
	}
});
