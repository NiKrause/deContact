import { test, expect } from './helpers/policy.js';
import { editMyCard, formTab, newPerson } from './helpers/passkeys.js';

// Our card is one document, and the form edits a copy of it (operations.js). The card can
// change while the form is open: on another device of ours, or by the app itself. The newer
// version is written here straight into the book, as it arrives from another device.
// 1. The form open with nothing changed: the newer version shows in it.
// 2. The form open with a change: saving keeps both the change and the business card that
//    was added meanwhile (card/merge-own-card.js), and the notice says so.

const people = { alice: { first: 'Alice', last: 'Wolkenfabrik', city: 'Musterstadt' } };

/** Alice's card as the book holds it */
const ownCard = (alice) =>
	alice.page.evaluate(async (did) => (await window.mydb.all()).map((record) => record.value).find((value) => value.owner === did && value.own), alice.did);

/** a newer version of Alice's card with one more business card, as if from another device */
const addElsewhere = (alice, id, name) =>
	alice.page.evaluate(
		async ({ did, id, name }) => {
			const own = (await window.mydb.all()).map((record) => record.value).find((value) => value.owner === did && value.own);
			const businessCards = [...(own.businessCards ?? []), { id, name, organization: `${name} GmbH` }];
			await window.mydb.put({ ...own, businessCards, updatedAt: Date.now() });
		},
		{ did: alice.did, id, name }
	);

const namesOf = (card) => (card?.businessCards ?? []).map((businessCard) => businessCard.name);

test('a newer version of our card that arrives while the form is open is not overwritten', async ({ browser }) => {
	test.setTimeout(300000);
	const alice = await newPerson(browser, people.alice);
	try {
		const { page } = alice;
		await test.step('the form open with nothing changed shows the newer version', async () => {
			await editMyCard(page);
			await formTab(page, 'cards');
			await expect(page.getByTestId('business-card-row')).toHaveCount(0);
			await addElsewhere(alice, 'studio', 'Studio');
			await expect(page.getByTestId('business-card-row')).toHaveCount(1);
			await expect(page.getByTestId('business-card-row')).toContainText('Studio');
			// nothing to save: the form took the newer version as its start
			await expect(page.getByTestId('form-unsaved')).toHaveCount(0);
		});

		await test.step('a change in the form, a business card added elsewhere meanwhile: saving keeps both', async () => {
			await formTab(page, 'details');
			await page.getByLabel('Job title (optional)').first().fill('Cloud engineer');
			await addElsewhere(alice, 'club', 'Verein');
			await expect.poll(async () => namesOf(await ownCard(alice))).toEqual(['Studio', 'Verein']);
			// the form keeps the change
			await expect(page.getByLabel('Job title (optional)').first()).toHaveValue('Cloud engineer');
			await page.getByRole('button', { name: 'Update' }).click();
			await expect(page.getByText('It had changed elsewhere meanwhile')).toBeVisible();
			await expect.poll(async () => {
				const card = await ownCard(alice);
				return { title: card?.title, names: namesOf(card) };
			}).toEqual({ title: 'Cloud engineer', names: ['Studio', 'Verein'] });
		});
	} finally {
		await alice.close();
	}
});
