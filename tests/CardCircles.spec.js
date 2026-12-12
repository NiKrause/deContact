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

const alice = { first: 'Alice', last: 'Wolkenfabrik', city: 'Musterstadt' };
const MAIN = 'Your main business card';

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
			const kept = await page.evaluate(() => ({
				cards: Object.values(JSON.parse(localStorage.getItem('decontact.card-circles.v1') ?? '{}')),
				active: Object.values(JSON.parse(localStorage.getItem('decontact.active-circle.v1') ?? '{}'))
			}));
			expect(kept.active).toEqual(['friends']);
			expect(kept.cards).toHaveLength(1);
			expect(Object.values(kept.cards[0]).sort()).toEqual(['family', 'friends']);
			expect(kept.cards[0]['']).toBe('family');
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
	} finally {
		await person.close();
	}
});
