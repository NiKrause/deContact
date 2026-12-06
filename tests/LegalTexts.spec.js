import { test, expect, withoutTerms } from './helpers/policy.js';
import { onboardingStep } from './helpers/onboarding.js';
import { addVirtualAuthenticator, createAddressBook, recordCeremonies } from './helpers/passkeys.js';

// The terms of use, the privacy policy and the imprint (src/lib/legal/):
// 1. A first visit: the terms are asked for before an address book opens; the privacy policy
//    is linked beside the box, not ticked. The texts open without an identity.
// 2. Accepted once, the box is gone, and the address book opens; the texts stay one tap away
//    under every screen, in German too.
// 3. An invitation's form asks for the terms before the card is saved.

test('the terms of use before the first address book; privacy and imprint always at hand', async ({ browser }) => {
	test.setTimeout(180000);
	const context = await browser.newContext();
	await withoutTerms(context);
	const page = await context.newPage();
	await addVirtualAuthenticator(page);
	await recordCeremonies(page);
	try {
		await page.goto(process.env.PAGE_URL);
		const create = page.getByRole('button', { name: 'Create a new address book' });
		const box = page.getByTestId('gate-accept-terms-box');

		await test.step('asked first: nothing opens before the box is ticked', async () => {
			await expect(page.getByTestId('gate-accept-terms')).toContainText('I accept the Terms of use.');
			await expect(page.getByTestId('gate-accept-terms')).toContainText('How deContact handles data: Privacy.');
			await expect(create).toBeDisabled();
			await expect(page.getByRole('button', { name: 'Sign in with an existing passkey' })).toBeDisabled();
		});

		await test.step('the texts open without an identity', async () => {
			await page.getByTestId('gate-accept-terms').getByRole('link', { name: 'Terms of use' }).click();
			await expect(page.getByTestId('legal-terms').getByRole('heading', { level: 2 })).toHaveText('Terms of use');
			await expect(page.getByTestId('legal-terms')).toContainText('Nico Krause');
			await page.getByTestId('legal-terms').getByRole('link', { name: 'Privacy' }).click();
			await expect(page.getByTestId('legal-privacy')).toContainText('No account, no cookies, no tracking, no advertising.');
			await expect(page.getByTestId('legal-privacy')).toContainText('stun.l.google.com');
			await page.getByTestId('legal-privacy').getByRole('link', { name: 'Imprint' }).click();
			await expect(page.getByTestId('legal-imprint')).toContainText('Lichtenberg 44');
			await expect(page.getByTestId('legal-imprint')).toContainText('84307 Eggenfelden');
			await page.goto(process.env.PAGE_URL);
			await expect(create).toBeDisabled();
		});

		await test.step('ticked: the address book opens; next time nothing is asked', async () => {
			await box.check();
			await expect(box).toBeDisabled();
			await expect(create).toBeEnabled();
			const kept = await page.evaluate(() => JSON.parse(localStorage.getItem('decontact.terms-accepted.v1') ?? 'null'));
			expect(kept).toMatchObject({ version: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/) });
			await createAddressBook(page, 'Legal');
			await expect(page.getByRole('link', { name: 'Contacts' })).toBeVisible({ timeout: 60000 });
		});

		await test.step('in Settings, in English and German; not under the other places', async () => {
			await expect(page.getByRole('link', { name: 'Contacts' })).toBeVisible();
			await expect(page.getByTestId('legal-links')).toHaveCount(0);
			await page.getByRole('link', { name: 'Settings' }).click();
			const links = page.getByTestId('legal-links');
			await expect(links).toBeVisible();
			await links.getByRole('link', { name: 'Privacy' }).click();
			await expect(page.getByTestId('legal-privacy')).toBeVisible();
			await page.getByTestId('legal-privacy').getByRole('link', { name: 'Back' }).click();
			await expect(page.getByTestId('legal-privacy')).toHaveCount(0);
			await page.getByRole('link', { name: 'Settings' }).click();
			await page.getByTestId('header-language').selectOption('de');
			await page.getByTestId('legal-links').getByRole('link', { name: 'Nutzungsbedingungen' }).click();
			await expect(page.getByTestId('legal-terms').getByRole('heading', { level: 2 })).toHaveText('Nutzungsbedingungen');
			await expect(page.getByTestId('legal-terms')).toContainText('Es gilt deutsches Recht.');
		});
	} finally {
		await context.close();
	}
});

test('an invitation asks for the terms before the card is saved', async ({ browser }) => {
	const context = await browser.newContext();
	await withoutTerms(context);
	try {
		const page = await context.newPage();
		await page.goto(`${process.env.PAGE_URL}#/onboarding/did:key:z6MkhaXgBZDvotDkL5257faiztiGiC2QtKLGpbnnEGta2doK?onBoardingToken=none`);
		// the terms are asked for where the card is saved: the last step of the form
		await onboardingStep(page, 'save');
		const accept = page.getByTestId('onboarding-accept-terms');
		await expect(accept).toContainText('I accept the Terms of use.');
		await page.getByTestId('onboarding-accept-terms-box').check();
		await expect(page.getByTestId('onboarding-accept-terms-box')).toBeDisabled();

	} finally {
		await context.close();
	}
});
