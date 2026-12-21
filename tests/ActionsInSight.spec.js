import { test, expect } from './helpers/policy.js';
import { formTab, newPerson } from './helpers/passkeys.js';
import { DEVICES, size } from './helpers/devices.js';

// #322: the main action is in sight without scrolling, on My business card and in the form,
// at every reference width (helpers/devices.js), with one business card and with six. Edit is
// a bar at the lower edge, above the navigation where that is at the bottom; the further
// business cards are one row to swipe through. #324: Edit is all My business card offers;
// the page Designs is the Design tab's last entry.

/** whether a box lies inside the screen, above the navigation where that is at the bottom */
async function inSight(page, box, device) {
	const nav = await page.getByTestId('main-nav').boundingBox();
	const bottom = nav.y > device.height / 2 ? nav.y : device.height;
	return box.y >= 0 && box.y + box.height <= bottom + 1;
}

/** at every width: Edit on My business card, then Update in the form's Design tab */
async function everyWidth(page, what) {
	for (const device of DEVICES) {
		const where = `${what}, ${device.name} (${device.width} px)`;
		await page.setViewportSize(size(device));
		await page.getByRole('link', { name: 'My business card' }).click();
		await page.evaluate(() => window.scrollTo(0, 0));
		const edit = page.getByTestId('my-card-edit');
		await expect(edit).toBeVisible();
		expect(await inSight(page, await edit.boundingBox(), device), `${where}: Edit in sight`).toBe(true);
		const width = await page.evaluate(() => document.documentElement.scrollWidth);
		expect(width, `${where}: nothing reaches past the screen`).toBeLessThanOrEqual(device.width);

		// the bar keeps room for itself: scrolled to the end, the last of the card is above it
		await page.evaluate(() => window.scrollTo(0, document.scrollingElement.scrollHeight));
		const bar = await page.getByTestId('my-card-actions').boundingBox();
		const last = await page.getByTestId('my-business-card').boundingBox();
		expect(last.y + last.height, `${where}: the card is not under the bar`).toBeLessThanOrEqual(bar.y);

		await edit.click();
		await formTab(page, 'design');
		await page.evaluate(() => window.scrollTo(0, 0));
		const update = page.getByRole('button', { name: 'Update' });
		expect(await inSight(page, await update.boundingBox(), device), `${where}: Update in sight`).toBe(true);
		await page.getByTestId('form-cancel').click();
	}
}

test('Edit and Update are in sight at every width, with one business card and with six', async ({ browser }) => {
	test.setTimeout(240000);
	const alice = await newPerson(browser, { first: 'Alice', last: 'Wolkenfabrik', city: 'Musterstadt' });
	const { page } = alice;
	try {
		await test.step('one business card', () => everyWidth(page, 'one card'));

		await test.step('six business cards: the five further ones are one row', async () => {
			await page.setViewportSize(size(DEVICES[0]));
			await page.getByTestId('my-card-edit').click();
			await formTab(page, 'cards');
			for (let i = 2; i <= 6; i++) {
				if (i > 2) await page.getByTestId('business-cards-back').click();
				await page.getByTestId('add-business-card').click();
				await page.getByTestId('business-card').last().getByLabel('Name of this card (only you see it)').fill(`Card ${i}`);
			}
			await page.getByRole('button', { name: 'Update' }).click();
			await expect(page.getByTestId('my-other-cards')).toContainText('Card 6');
			const row = page.getByTestId('my-other-cards-row');
			const cards = row.getByTestId('my-other-business-card');
			await expect(cards).toHaveCount(5);
			const first = await cards.first().boundingBox();
			const fifth = await cards.last().boundingBox();
			expect(Math.abs(fifth.y - first.y), 'all on one line').toBeLessThan(2);
			expect(await row.evaluate((el) => el.scrollWidth > el.clientWidth), 'the row scrolls sideways').toBe(true);
		});

		await test.step('six business cards', () => everyWidth(page, 'six cards'));
	} finally {
		await alice.close();
	}
});

test('My business card offers Edit alone; the Design tab leads to the page Designs and back', async ({ browser }) => {
	test.setTimeout(120000);
	const alice = await newPerson(
		browser,
		{ first: 'Alice', last: 'Wolkenfabrik', city: 'Musterstadt' },
		{ contextOptions: { viewport: size(DEVICES[0]) } }
	);
	const { page } = alice;
	try {
		await page.getByRole('link', { name: 'My business card' }).click();
		const bar = page.getByTestId('my-card-actions');
		await expect(bar.getByRole('button')).toHaveText(['Edit']);
		await expect(bar.getByRole('link')).toHaveCount(0);

		// something typed waits while the page Designs is open
		await page.getByTestId('my-card-edit').click();
		await page.getByLabel('Organization (optional)').fill('Wolkenfabrik GmbH');
		await formTab(page, 'design');
		const way = page.getByTestId('form-designs-page');
		await expect(way).toHaveText('All designs: discover, share your own');
		await way.click();
		const view = page.getByTestId('design-collection');
		await expect(view.getByRole('heading', { level: 2 })).toHaveText('Designs');
		await expect(view.getByRole('heading', { level: 3 })).toHaveText(['Discover', 'Your designs', 'Share and publish']);
		await expect(view.getByTestId('design-collection-christmas')).toBeVisible();
		await expect(view.getByTestId('designs-mine-none')).toBeVisible();
		await expect(view.getByTestId('design-collection-share')).toBeVisible();

		// the page has no navigation: its way back leads to the form, with what was typed
		await view.getByTestId('designs-back').click();
		await expect(page.getByLabel('Organization (optional)')).toHaveValue('Wolkenfabrik GmbH');
	} finally {
		await alice.close();
	}
});
