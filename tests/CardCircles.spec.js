import { test, expect } from './helpers/policy.js';
import { editMyCard, formTab, newPerson } from './helpers/passkeys.js';
import { chooseCodeCard, chooseCodeCircle } from './helpers/onboarding.js';
import { openSettings } from './helpers/settings.js';

// Each business card keeps its circle on the start screen (active-circle.js).
// 1. Alice has two business cards. She chooses Family while her main card is shown.
// 2. In Settings, Business gives the card "Le Space". The start screen stays as she left it;
//    Le Space, shown for the first time, comes with Business.
// 3. She chooses Friends for Le Space. Going back and forth, each card comes with its own
//    circle, also after another place of the app was open, and the record is on the device.
// 4. A circle chosen by its chip is for the card on screen: Business on her main card keeps
//    that card, and the dialog of the code names both.
// 5. Another default for a new code, saved in Settings, is the circle of the card shown, and
//    stays its circle after the other card was shown.
// 6. Le Space made the main card: each card keeps its circle under its new place.
// 7. The card on screen removed: her main card is shown with its own circle, and the record
//    of the card that is gone goes with it.

const alice = { first: 'Alice', last: 'Wolkenfabrik', city: 'Musterstadt' };
const MAIN = 'Wolkenfabrik GmbH';
/** what this device keeps per business card, for the one identity it has */
const keptPerCard = (page) =>
	page.evaluate(() => Object.values(JSON.parse(localStorage.getItem('decontact.card-circles.v1') ?? '{}'))[0]);

test('each business card keeps its circle on the start screen', async ({ browser }) => {
	test.setTimeout(240000);
	const person = await newPerson(browser, alice);
	const { page } = person;
	const circles = page.getByTestId('code-circles');
	const shown = page.getByTestId('card-shown');
	const checked = (name) => expect(circles.getByRole('radio', { name, exact: true })).toBeChecked();
	try {
		await test.step('Alice adds a business card for Le Space', async () => {
			await editMyCard(page);
			await page.getByLabel('Organization (optional)').fill('Wolkenfabrik GmbH');
			await formTab(page, 'cards');
			await page.getByTestId('add-business-card').click();
			const businessCard = page.getByTestId('business-card');
			await expect(businessCard.getByLabel('Name of this card (only you see it)')).toBeFocused();
			await page.keyboard.type('Le Space');
			await businessCard.getByLabel('Organization (optional)').first().fill('Le Space UG');
			await page.getByTestId('business-cards-back').click();
			await expect(page.getByTestId('business-card-row')).toContainText('Le Space');
			await page.getByRole('button', { name: 'Update' }).click();
			await expect(page.getByTestId('my-other-cards')).toHaveText('Other business cards: Le Space');
		});

		await test.step('her main card: Family, chosen while it is shown', async () => {
			await page.getByRole('link', { name: 'Exchange' }).click();
			await expect(shown).toHaveText(`${MAIN} · 1 of 2`);
			await checked('Everything');
			await chooseCodeCircle(page, 'family');
		});

		await test.step('Business gives Le Space: the start screen stays, and Le Space comes with Business', async () => {
			await openSettings(page, 'circles');
			const settings = page.getByTestId('settings-circles');
			await settings.getByTestId('circle-business-cards').getByLabel('Business card for Business').selectOption({ label: 'Le Space' });
			await settings.getByRole('button', { name: 'Save circles' }).click();
			await expect(settings.getByRole('button', { name: 'Save circles' })).toHaveCount(0);
			await page.getByRole('link', { name: 'Exchange' }).click();
			await expect(shown).toHaveText(`${MAIN} · 1 of 2`);
			await checked('Family');
			// shown for the first time: the circle that gives this card
			await chooseCodeCard(page, 'Le Space');
			await expect(shown).toHaveText('Le Space · 2 of 2');
			await checked('Business');
		});

		await test.step('Friends for Le Space: each card comes with its own circle, back and forth', async () => {
			await chooseCodeCircle(page, 'friends');
			await chooseCodeCard(page, MAIN);
			await checked('Family');
			await chooseCodeCard(page, 'Le Space');
			await checked('Friends');
			// the arrows as the dots, round and round
			await page.getByRole('button', { name: 'Next business card' }).click();
			await expect(shown).toHaveText(`${MAIN} · 1 of 2`);
			await checked('Family');
			await page.getByRole('button', { name: 'Previous business card' }).click();
			await expect(shown).toHaveText('Le Space · 2 of 2');
			await checked('Friends');
			// another place of the app in between
			await page.getByRole('link', { name: 'Contacts' }).click();
			await page.getByRole('link', { name: 'Exchange' }).click();
			await expect(shown).toHaveText('Le Space · 2 of 2');
			await checked('Friends');
			const kept = await keptPerCard(page);
			expect(kept['']).toBe('family');
			expect(Object.values(kept).sort()).toEqual(['family', 'friends']);
			expect(await page.evaluate(() => Object.values(JSON.parse(localStorage.getItem('decontact.active-circle.v1') ?? '{}')))).toEqual(['friends']);
		});

		await test.step('a chip is for the card on screen: Business on her main card, and the code says both', async () => {
			await chooseCodeCard(page, MAIN);
			await checked('Family');
			await chooseCodeCircle(page, 'business');
			// the card stays: the circle's own card does not take its place
			await expect(shown).toHaveText(`${MAIN} · 1 of 2`);
			await page.getByRole('button', { name: 'Show my code' }).click();
			await expect(page.getByTestId('qr-for')).toContainText(MAIN);
			await expect(page.getByTestId('qr-for')).toContainText('for Business');
			await page.getByTestId('qr-change').click();
			await expect(page.locator('img.qrcode')).toHaveCount(0);
			await chooseCodeCard(page, 'Le Space');
			await checked('Friends');
			await chooseCodeCard(page, MAIN);
			await checked('Business');
		});

		await test.step('Family saved as the default for a new code: the circle of the card shown, and it stays', async () => {
			await openSettings(page, 'circles');
			const settings = page.getByTestId('settings-circles');
			await settings.getByLabel('A new code is for').selectOption('family');
			await settings.getByRole('button', { name: 'Save circles' }).click();
			await expect(settings.getByRole('button', { name: 'Save circles' })).toHaveCount(0);
			await page.getByRole('link', { name: 'Exchange' }).click();
			await expect(shown).toHaveText(`${MAIN} · 1 of 2`);
			await checked('Family');
			await chooseCodeCard(page, 'Le Space');
			await checked('Friends');
			await chooseCodeCard(page, MAIN);
			await checked('Family');
		});

		await test.step('Le Space made the main card: each card keeps its circle', async () => {
			await page.getByRole('link', { name: 'My business card' }).click();
			await page.getByTestId('make-main').click();
			await page.getByTestId('make-main-confirm').getByRole('button', { name: 'Make it the main card' }).click();
			await expect(page.getByTestId('my-other-cards')).toHaveText(`Other business cards: ${MAIN}`, { timeout: 30000 });
			await page.getByRole('link', { name: 'Exchange' }).click();
			// the new main card is the one shown, with the circle chosen for it as Le Space
			await expect(shown).toHaveText('Le Space UG · 1 of 2');
			await checked('Friends');
			await chooseCodeCard(page, MAIN);
			await expect(shown).toHaveText(`${MAIN} · 2 of 2`);
			await checked('Family');
			expect(Object.values(await keptPerCard(page)).sort()).toEqual(['family', 'friends']);
			expect((await keptPerCard(page))['']).toBe('friends');
		});

		await test.step('the card on screen removed: her main card with its own circle, and no record of the other', async () => {
			await editMyCard(page);
			await formTab(page, 'cards');
			await page.getByTestId('business-card-row').click();
			await page.getByTestId('business-card-0-remove').click();
			await expect(page.getByTestId('business-card-row')).toHaveCount(0);
			await page.getByRole('button', { name: 'Update' }).click();
			await expect(page.getByTestId('my-other-cards')).toHaveCount(0);
			await page.getByRole('link', { name: 'Exchange' }).click();
			await expect(page.getByTestId('card-switcher')).toHaveCount(0);
			await checked('Friends');
			await expect.poll(() => keptPerCard(page)).toEqual({ '': 'friends' });
			await page.getByRole('button', { name: 'Show my code' }).click();
			await expect(page.getByTestId('qr-for')).toContainText('Le Space UG');
			await expect(page.getByTestId('qr-for')).toContainText('for Friends');
		});
	} finally {
		await person.close();
	}
});
