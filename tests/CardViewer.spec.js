import { test, expect, keepCardViewer } from './helpers/policy.js';
import { editMyCard, listedContacts, newPerson, openContact, showCard } from './helpers/passkeys.js';
import { fillOnboardingCard, invitationLink, openLink } from './helpers/onboarding.js';

// A business card on the whole screen (docs/business-card-templates.md, phase 3).
// 1. Alice's card has the design Bold, which turns with the phone, and she has another
//    business card, for Le Space.
// 2. Bob opens her invitation link: her card opens on the whole screen by itself, in the
//    format of his phone, and turns with it. A tap brings up the sheet: share (here, without
//    a share sheet, the picture is downloaded), save as vCard, and "Your card for Alice",
//    which takes him to his form.
// 3. Alice gives Bob the business card of Le Space: his copy of her card says Le Space.
// 4. Alice changes her design to Classic, landscape only: on Bob's phone, held upright, her
//    card is turned on the whole screen.

const people = {
	alice: { first: 'Alice', last: 'Wolkenfabrik', city: 'Musterstadt' },
	bob: { first: 'Bob', last: 'Stromwerk', email: 'bob@example.com' }
};
const PHONE = { width: 412, height: 915 };
const TURNED_PHONE = { width: 915, height: 412 };

/** Alice's card as Bob's book holds it */
const hersAtBob = (bob, did) =>
	bob.page.evaluate(
		async (did) =>
			(await window.mydb.all()).map((record) => record.value).find((value) => value.owner === did),
		did
	);

test('a business card on the whole screen, turning with the phone, with its sheet', async ({
	browser
}) => {
	test.setTimeout(600000);
	const alice = await newPerson(browser, people.alice);
	let bob;
	try {
		await test.step('Alice: the design Bold, and a business card for Le Space', async () => {
			const { page } = alice;
			await editMyCard(page);
			await page.getByLabel('Organization (optional)').fill('Wolkenfabrik GmbH');
			await page.getByLabel('Job title (optional)').fill('Managing director');
			await page.getByTestId('card-design').getByText('Bold', { exact: true }).click();
			await page.getByTestId('add-business-card').click();
			const businessCard = page.getByTestId('business-card');
			await businessCard.getByLabel('Name of this card (only you see it)').fill('Le Space');
			await businessCard.getByLabel('Organization (optional)').first().fill('Le Space UG');
			await page.getByRole('button', { name: 'Update' }).click();
			await expect(page.getByTestId('my-other-cards')).toHaveText('Other business cards: Le Space');
		});

		const viewer = () => bob.page.getByTestId('card-viewer');
		await test.step('Bob opens her link: her card on the whole screen, by itself, as his phone is held', async () => {
			// a phone: a touch screen, which the view may turn for a card (a monitor never)
			bob = await openLink(browser, await invitationLink(alice.page), {
				context: { hasTouch: true, isMobile: true, viewport: PHONE }
			});
			await keepCardViewer(bob.page);
			await bob.page.setViewportSize(PHONE);
			await expect(viewer()).toBeVisible({ timeout: 120000 });
			await expect(viewer().getByTestId('card-viewer-image')).toHaveAttribute(
				'alt',
				'Business card of Alice Wolkenfabrik'
			);
			const stage = viewer().locator('.stage');
			await expect(stage).toHaveAttribute('data-shown', 'portrait');
			await expect(stage).toHaveAttribute('data-turned', 'false');
			await expect
				.poll(() =>
					viewer()
						.getByTestId('card-viewer-image')
						.evaluate((image) => image.complete && image.naturalWidth)
				)
				.toBeGreaterThan(0);
			// Bold has a variant for each format: it turns with the phone
			await bob.page.setViewportSize(TURNED_PHONE);
			await expect(stage).toHaveAttribute('data-shown', 'landscape');
			await expect(stage).toHaveAttribute('data-turned', 'false');
			await bob.page.setViewportSize(PHONE);
			await expect(stage).toHaveAttribute('data-shown', 'portrait');
			await expect
				.poll(() => viewer().evaluate((element) => element.getAnimations().length))
				.toBe(0);
			await bob.page.screenshot({ path: test.info().outputPath('viewer-upright.png') });
		});

		await test.step('a tap: the sheet, to share and to save; Escape puts it away', async () => {
			const sheet = viewer().getByTestId('card-viewer-sheet');
			await expect(sheet).toHaveAttribute('aria-hidden', 'true');
			await viewer().getByTestId('card-viewer-card').click();
			await expect(sheet).toHaveAttribute('aria-hidden', 'false');
			await expect(sheet).toContainText('Alice Wolkenfabrik');
			// the sheet is in place once it moved in
			await expect
				.poll(() => sheet.evaluate((element) => getComputedStyle(element).transform))
				.toMatch(/^none$|matrix\(1, 0, 0, 1, 0, 0\)/);
			await bob.page.screenshot({ path: test.info().outputPath('viewer-sheet.png') });
			// no share sheet in this browser: the picture is downloaded
			const [picture] = await Promise.all([
				bob.page.waitForEvent('download'),
				sheet.getByTestId('card-viewer-share').click()
			]);
			expect(picture.suggestedFilename()).toBe('Alice-Wolkenfabrik.png');
			// no vCard in an invitation: the copy for the phone's address book is on her page, later
			await expect(sheet.getByTestId('card-viewer-vcard')).toHaveCount(0);
			await bob.page.keyboard.press('Escape');
			await expect(sheet).toHaveAttribute('aria-hidden', 'true');
			await expect(viewer()).toBeVisible();
		});

		await test.step('"Your card for Alice": to his form, which he fills in and shares', async () => {
			// the way on comes in under the card by itself; the sheet has it too
			await expect(viewer().getByTestId('card-viewer-next')).toHaveText(`Your card for ${people.alice.first}`);
			await viewer().getByTestId('card-viewer-card').click();
			await viewer().getByTestId('card-viewer-to-form').click();
			await expect(viewer()).toHaveCount(0);
			await expect(bob.page.getByPlaceholder('Enter email...')).toBeFocused();
			// her card stays on the form, a tap away
			await expect(bob.page.getByTestId('inviter-business-card')).toBeVisible();
			await fillOnboardingCard(bob.page, people.bob);
			// typed into the form: her card does not open by itself again
			await bob.page
				.getByRole('button', { name: `Save and share with ${people.alice.first}` })
				.click({ timeout: 120000 });
			await expect
				.poll(async () => (await listedContacts(alice.page)).join(' | '), { timeout: 120000 })
				.toContain(people.bob.last);
		});

		await test.step('Alice gives Bob her business card of Le Space', async () => {
			await openContact(alice.page, people.bob.last);
			await alice.page
				.getByTestId('contact-business-card-choice')
				.getByLabel('Business card they get')
				.selectOption({ label: 'Le Space' });
			await expect(
				alice.page.getByText('Saved. They get this business card from now on.')
			).toBeVisible();
			await expect
				.poll(async () => (await hersAtBob(bob, alice.did))?.organization, { timeout: 120000 })
				.toBe('Le Space UG');
			const hers = await hersAtBob(bob, alice.did);
			expect(hers).not.toHaveProperty('businessCards');
			expect(JSON.stringify(hers)).not.toContain('Wolkenfabrik GmbH');
		});

		await test.step("Alice changes her design to Classic: on Bob's upright phone her card is turned", async () => {
			// back to her main card, whose design she changes
			await alice.page
				.getByTestId('contact-business-card-choice')
				.getByLabel('Business card they get')
				.selectOption({ label: 'Wolkenfabrik GmbH' });
			await editMyCard(alice.page);
			await alice.page.getByTestId('card-design').getByText('Classic', { exact: true }).click();
			await alice.page.getByRole('button', { name: 'Update' }).click();
			await expect
				.poll(async () => (await hersAtBob(bob, alice.did))?.template?.builtin, { timeout: 120000 })
				.toBe('classic');
			await openContact(bob.page, people.alice.last);
			await expect(bob.page.getByTestId('contact-sub')).toContainText('Wolkenfabrik GmbH');
			await showCard(bob.page);
			await bob.page.getByTestId('contact-business-card').click();
			const stage = viewer().locator('.stage');
			await expect(stage).toHaveAttribute('data-shown', 'landscape');
			await expect(stage).toHaveAttribute('data-turned', 'true');
			await expect
				.poll(() => viewer().evaluate((element) => element.getAnimations().length))
				.toBe(0);
			await bob.page.screenshot({ path: test.info().outputPath('viewer-turned.png') });
			// from her page the sheet saves her card as a vCard
			await viewer().getByTestId('card-viewer-card').click();
			const [vcard] = await Promise.all([
				bob.page.waitForEvent('download'),
				viewer().getByTestId('card-viewer-vcard').click()
			]);
			expect(vcard.suggestedFilename()).toBe('Alice-Wolkenfabrik.vcf');
			await bob.page.keyboard.press('Escape');
			// the close button, always there
			await viewer().getByTestId('card-viewer-close').click();
			await expect(viewer()).toHaveCount(0);
		});
	} finally {
		await Promise.all([alice.close(), bob?.close()]);
	}
});

// Show my code with the business card behind it (docs/business-card-templates.md, phase 4):
// the card as whoever scans it will see it, with the business card chosen for the code;
// Bob, who opens it, gets that business card, and Alice's page of Bob says so.
test('show my code: the business card behind it, and a business card chosen for the code', async ({
	browser
}) => {
	test.setTimeout(480000);
	const alice = await newPerson(browser, people.alice);
	let bob;
	try {
		await test.step('Alice has a main card and one for Le Space', async () => {
			const { page } = alice;
			await editMyCard(page);
			await page.getByLabel('Organization (optional)').fill('Wolkenfabrik GmbH');
			await page.getByTestId('add-business-card').click();
			const businessCard = page.getByTestId('business-card');
			await businessCard.getByLabel('Name of this card (only you see it)').fill('Le Space');
			await businessCard.getByLabel('Organization (optional)').first().fill('Le Space UG');
			await businessCard.getByLabel('Job title (optional)').first().fill('CTO');
			await page.getByRole('button', { name: 'Update' }).click();
			await expect(page.getByTestId('my-other-cards')).toHaveText('Other business cards: Le Space');
		});

		await test.step('the start screen shows the business card chosen last for a code; the code has no card behind it', async () => {
			const { page } = alice;
			await page.getByRole('link', { name: 'Exchange' }).click();
			const shown = async () =>
				decodeURIComponent(
					(await page.getByTestId('exchange-card').getAttribute('src')).replace(
						'data:image/svg+xml;charset=utf-8,',
						''
					)
				);
			// her card, large: her default business card
			await expect(page.getByTestId('exchange-card')).toHaveAttribute('alt', 'Business card of Alice Wolkenfabrik');
			expect(await shown()).toContain('Wolkenfabrik GmbH');
			await page.getByRole('button', { name: 'Show my code' }).click();
			await expect(page.getByTestId('qr-stage').locator('img.qrcode')).toBeVisible();
			await expect(page.getByTestId('qr-stage').getByTestId('qr-card')).toHaveCount(0);
			await page.getByLabel('Business card for this code').selectOption({ label: 'Le Space' });
			await page.keyboard.press('Escape');
			await expect(page.locator('img.qrcode')).toHaveCount(0);
			// the one chosen for the code is the one the start screen shows now
			await expect.poll(shown).toContain('Le Space UG');
			expect(await shown()).toContain('CTO');
			expect(await shown()).not.toContain('Wolkenfabrik GmbH');
			// and the code starts with it next time
			await page.getByRole('button', { name: 'Show my code' }).click();
			await expect(page.getByLabel('Business card for this code').locator('option:checked')).toHaveText('Le Space');
			await page.keyboard.press('Escape');
		});

		await test.step('Bob opens the code for Le Space: he gets that business card', async () => {
			bob = await openLink(browser, await invitationLink(alice.page, { businessCard: 'Le Space' }));
			await fillOnboardingCard(bob.page, people.bob);
			await bob.page
				.getByRole('button', { name: `Save and share with ${people.alice.first}` })
				.click({ timeout: 120000 });
			await expect
				.poll(async () => (await hersAtBob(bob, alice.did))?.organization, { timeout: 120000 })
				.toBe('Le Space UG');
			expect(JSON.stringify(await hersAtBob(bob, alice.did))).not.toContain('Wolkenfabrik GmbH');
			await expect
				.poll(async () => (await listedContacts(alice.page)).join(' | '), { timeout: 120000 })
				.toContain(people.bob.last);
			await openContact(alice.page, people.bob.last);
			await expect(
				alice.page.getByTestId('contact-business-card-choice').getByLabel('Business card they get')
			).toHaveValue('business-card');
		});
	} finally {
		await Promise.all([alice.close(), bob?.close()]);
	}
});
