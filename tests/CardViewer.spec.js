import { test, expect, keepCardViewer } from './helpers/policy.js';
import {
	editMyCard,
	formTab,
	listedContacts,
	newPerson,
	openContact,
	showCard,
	showDetails
} from './helpers/passkeys.js';
import { chooseCodeCard, fillOnboardingCard, invitationLink, openLink } from './helpers/onboarding.js';

// A business card on the whole screen (docs/business-card-templates.md, phase 3).
// 1. Alice's card has the design Bold, which turns with the phone, and she has another
//    business card, for Le Space.
// 2. Bob opens her invitation link: her card opens on the whole screen by itself, in the
//    format of his phone, and turns with it: nothing but the card, and under it "Your card
//    for Alice", which takes him to his form. A tap on a card with one side does nothing.
// 3. Alice gives Bob the business card of Le Space: his copy of her card says Le Space.
// 4. Alice changes her design to Classic, landscape only: on Bob's phone, held upright, her
//    card is turned on the whole screen. Her card as a vCard and to share are on her
//    details (here, without a share sheet, the picture is downloaded).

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
			(await window.mydb.all()).map((record) => record.value).find((value) => value.owner === did && !value.subscriber),
		did
	);

test('a business card on the whole screen, turning with the phone; shared from the details', async ({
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
			await formTab(page, 'design');
			await page.getByTestId('card-design').getByText('Bold', { exact: true }).click();
			await formTab(page, 'cards');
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

		await test.step('the card, and under it who sent it and the ways on: a tap on the card brings nothing up', async () => {
			await viewer().getByTestId('card-viewer-card').click();
			await expect(viewer()).toBeVisible();
			await expect(viewer().getByTestId('card-viewer-sent')).toHaveText('Alice Wolkenfabrik sent you this business card.');
			await expect(viewer().getByRole('button')).toHaveText([/^$/, 'Send my contact details back', 'Save to my contacts', 'What is this?']);
			await expect(viewer().getByRole('button').first()).toHaveAccessibleName('Close');
			// the card ends above what stands under it
			const card = await viewer().getByTestId('card-viewer-image').boundingBox();
			const sent = await viewer().getByTestId('card-viewer-sent').boundingBox();
			expect(card.y + card.height).toBeLessThanOrEqual(sent.y);
		});

		await test.step('"Send my contact details back": to his form, which he fills in and shares', async () => {
			// the way on comes in under the card by itself
			await viewer().getByTestId('card-viewer-next').click();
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
			await formTab(alice.page, 'design');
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
			// the close button, always there
			await viewer().getByTestId('card-viewer-close').click();
			await expect(viewer()).toHaveCount(0);
			// the mouse of this test rests on the header under the close button, whose network
			// panel then opens over the page: away with it
			await bob.page.mouse.move(PHONE.width / 2, PHONE.height / 2);
		});

		await test.step('her details: her card as a vCard, and shared as a picture', async () => {
			await showDetails(bob.page);
			const [vcard] = await Promise.all([
				bob.page.waitForEvent('download', { timeout: 30000 }),
				bob.page.getByTestId('export-vcard').click()
			]);
			expect(vcard.suggestedFilename()).toBe('Alice-Wolkenfabrik.vcf');
			// no share sheet in this browser: the picture is downloaded
			const share = bob.page.getByTestId('export-vcard-share');
			await expect(share).toHaveText('Share as picture and vCard');
			const [picture] = await Promise.all([bob.page.waitForEvent('download', { timeout: 30000 }), share.click()]);
			expect(picture.suggestedFilename()).toBe('Alice-Wolkenfabrik.png');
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
			await formTab(page, 'cards');
			await page.getByTestId('add-business-card').click();
			const businessCard = page.getByTestId('business-card');
			await businessCard.getByLabel('Name of this card (only you see it)').fill('Le Space');
			await businessCard.getByLabel('Organization (optional)').first().fill('Le Space UG');
			await businessCard.getByLabel('Job title (optional)').first().fill('CTO');
			await page.getByRole('button', { name: 'Update' }).click();
			await expect(page.getByTestId('my-other-cards')).toHaveText('Other business cards: Le Space');
		});

		await test.step('the start screen shows the business card chosen there; the code is for it, and has no card behind it', async () => {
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
			// two business cards: which one shows, with the arrows, the dots and the arrow keys
			const which = page.getByTestId('card-shown');
			await page.getByTestId('exchange-card').hover({ position: { x: 24, y: 24 } });
			await expect(which).toHaveText('Wolkenfabrik GmbH · 1 of 2');
			await page.getByRole('button', { name: 'Next business card' }).click();
			await expect(which).toHaveText('Le Space · 2 of 2');
			await expect.poll(shown).toContain('Le Space UG');
			expect(await shown()).toContain('CTO');
			expect(await shown()).not.toContain('Wolkenfabrik GmbH');
			// round and round, and back with the keyboard
			await page.getByRole('button', { name: 'Next business card' }).click();
			await expect(which).toHaveText('Wolkenfabrik GmbH · 1 of 2');
			await page.getByRole('button', { name: 'Next business card' }).blur();
			await page.keyboard.press('ArrowLeft');
			await expect(which).toHaveText('Le Space · 2 of 2');
			// the arrow keys as a swipe: Right the next card, Left the one before, said as the
			// buttons' change is (the line is a polite live region)
			await page.keyboard.press('ArrowRight');
			await expect(which).toHaveText('Wolkenfabrik GmbH · 1 of 2');
			await expect.poll(shown).toContain('Wolkenfabrik GmbH');
			await page.keyboard.press('ArrowLeft');
			await expect(which).toHaveText('Le Space · 2 of 2');
			await expect(which).toHaveAttribute('aria-live', 'polite');
			// right after Exchange is clicked in the navigation, its link keeping the focus, the
			// keys work too: no click on the card first. The address changes with the click, the
			// screen only with its hashchange: a key before that reaches Contacts, so the test
			// waits for each screen
			await page.getByRole('link', { name: 'Contacts' }).click();
			await expect(page.getByTestId('place-contacts')).toBeVisible();
			await page.getByRole('link', { name: 'Exchange' }).click();
			await expect(which).toHaveText('Le Space · 2 of 2');
			await expect(page.getByRole('link', { name: 'Exchange' })).toBeFocused();
			await page.keyboard.press('ArrowRight');
			await expect(which).toHaveText('Wolkenfabrik GmbH · 1 of 2');
			await page.keyboard.press('ArrowLeft');
			await expect(which).toHaveText('Le Space · 2 of 2');
			// a chip with the focus keeps its keys: they choose the circle, not the card
			await page.getByTestId('code-circle-all').locator('input').focus();
			await page.keyboard.press('ArrowRight');
			await expect(page.getByTestId('code-circle-family').locator('input')).toBeChecked();
			await expect(which).toHaveText('Le Space · 2 of 2');
			await page.getByTestId('code-circle-all').click();
			await expect(page.getByTestId('code-circle-all').locator('input')).toBeChecked();
			// nor while a code is typed into the paste field
			await page.getByRole('button', { name: 'Paste a copied code instead' }).click();
			const field = page.getByRole('textbox', { name: 'Copied code' });
			await field.fill('abc');
			await field.press('ArrowLeft');
			await field.press('ArrowRight');
			await expect(which).toHaveText('Le Space · 2 of 2');
			await field.fill('');
			await field.blur();
			// nor while a dialog is open: Show my code, and the camera's own dialog
			await page.getByRole('button', { name: 'Show my code' }).click();
			await expect(page.getByTestId('qr-stage').locator('img.qrcode')).toBeVisible();
			await page.keyboard.press('ArrowRight');
			await page.getByTestId('qr-change').click();
			await expect(page.locator('img.qrcode')).toHaveCount(0);
			await expect(which).toHaveText('Le Space · 2 of 2');
			await page.getByRole('button', { name: 'Scan a code' }).click();
			const camera = page.getByTestId('qr-scanner').locator('dialog[open]');
			await expect(camera).toBeVisible();
			await page.keyboard.press('ArrowRight');
			await page.keyboard.press('Escape');
			await expect(camera).toHaveCount(0);
			await expect(which).toHaveText('Le Space · 2 of 2');
			await chooseCodeCard(page, 'Wolkenfabrik GmbH');
			await expect.poll(shown).toContain('Wolkenfabrik GmbH');
			// a swipe over the card, as a finger does it
			const box = await page.getByTestId('exchange-card-stage').boundingBox();
			const swipe = (fromX, toX) =>
				page.getByTestId('exchange-card').evaluate(
					(card, { fromX, toX, y }) => {
						const at = (clientX) => ({ pointerId: 7, pointerType: 'touch', clientX, clientY: y, bubbles: true });
						card.dispatchEvent(new PointerEvent('pointerdown', at(fromX)));
						card.dispatchEvent(new PointerEvent('pointerup', at(toX)));
					},
					{ fromX, toX, y: box.y + box.height / 2 }
				);
			await swipe(box.x + box.width * 0.7, box.x + box.width * 0.3);
			await expect(which).toHaveText('Le Space · 2 of 2');
			await expect.poll(shown).toContain('Le Space UG');
			// the code is for the card on screen, and says so; "Change" leads back
			await page.getByRole('button', { name: 'Show my code' }).click();
			await expect(page.getByTestId('qr-stage').locator('img.qrcode')).toBeVisible();
			await expect(page.getByTestId('qr-stage').getByTestId('qr-card')).toHaveCount(0);
			await expect(page.getByTestId('qr-for')).toContainText('Le Space · everything');
			await page.getByTestId('qr-change').click();
			await expect(page.locator('img.qrcode')).toHaveCount(0);
			// it stays the one the start screen shows
			await page.getByRole('link', { name: 'Contacts' }).click();
			await expect(page.getByTestId('place-contacts')).toBeVisible();
			await page.getByRole('link', { name: 'Exchange' }).click();
			await expect.poll(shown).toContain('Le Space UG');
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
