import { test, expect } from './helpers/policy.js';
import { editMyCard, formTab, newPerson } from './helpers/passkeys.js';

// Our card is one document: a save without some business cards replaces them all. The book's
// log keeps every version, so Other cards offers what an earlier version had
// (card/earlier-business-cards.js).
// 1. Alice adds two business cards and saves.
// 2. She saves her card without one of them.
// 3. Other cards lists it under Earlier business cards; she brings it back and saves: her card
//    holds both again, and the offer is gone.

const people = { alice: { first: 'Alice', last: 'Wolkenfabrik', city: 'Musterstadt' } };

/** the names of the business cards of Alice's card as saved */
const savedNames = (alice) =>
	alice.page.evaluate(async (did) => {
		const own = (await window.mydb.all()).map((record) => record.value).find((value) => value.owner === did && value.own);
		return (own?.businessCards ?? []).map((businessCard) => businessCard.name);
	}, alice.did);

async function addBusinessCard(page, name) {
	await page.getByTestId('add-business-card').click();
	await page.keyboard.type(name);
	await page.getByTestId('business-card').getByLabel('Organization (optional)').last().fill(`${name} GmbH`);
	await page.getByTestId('business-cards-back').click();
}

test('a business card a save left out can be brought back from an earlier version', async ({ browser }) => {
	test.setTimeout(300000);
	const alice = await newPerson(browser, people.alice);
	try {
		const { page } = alice;
		await test.step('Alice saves two business cards', async () => {
			await editMyCard(page);
			await formTab(page, 'cards');
			await addBusinessCard(page, 'Studio');
			await addBusinessCard(page, 'Verein');
			await page.getByRole('button', { name: 'Update' }).click();
			await expect.poll(() => savedNames(alice)).toEqual(['Studio', 'Verein']);
		});

		await test.step('she saves her card without Verein', async () => {
			await editMyCard(page);
			await formTab(page, 'cards');
			// nothing to bring back while the card has every business card it had
			await expect(page.getByTestId('business-card-row')).toHaveCount(2);
			await expect(page.getByTestId('earlier-business-cards')).toHaveCount(0);
			await page.getByTestId('business-card-row').filter({ hasText: 'Verein' }).click();
			await page.getByTestId('business-card-1-remove').click();
			await page.getByRole('button', { name: 'Update' }).click();
			await expect.poll(() => savedNames(alice)).toEqual(['Studio']);
		});

		await test.step('Other cards offers Verein from the earlier version; brought back and saved, it is there again', async () => {
			await editMyCard(page);
			await formTab(page, 'cards');
			const earlier = page.getByTestId('earlier-business-cards');
			await expect(earlier.getByRole('heading', { name: 'Earlier business cards' })).toBeVisible();
			await expect(earlier.getByTestId('earlier-business-card')).toHaveCount(1);
			await expect(earlier.getByTestId('earlier-business-card')).toContainText('Verein GmbH');
			await earlier.getByRole('button', { name: 'Bring back' }).click();
			// in the form at once, and no more offered
			await expect(page.getByTestId('business-card-row')).toHaveCount(2);
			await expect(page.getByTestId('earlier-business-cards')).toHaveCount(0);
			await page.getByRole('button', { name: 'Update' }).click();
			await expect.poll(() => savedNames(alice)).toEqual(['Studio', 'Verein']);
		});
	} finally {
		await alice.close();
	}
});
