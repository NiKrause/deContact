import { test, expect } from './helpers/policy.js';
import { editMyCard, formTab, listedContacts, newPerson, openContact, showCard, showDetails } from './helpers/passkeys.js';
import { chooseCodeCard, chooseCodeCircle, fillOnboardingCard, invitationLink, openLink } from './helpers/onboarding.js';
import { openSettings } from './helpers/settings.js';

// A circle added after the exchange, which shows one phone number only, on a business card of
// its own (circles.js cardForCircle, business-cards.js cardWithBusinessCard).
// 1. Alice's main card (Wolkenfabrik GmbH) has a mobile and a work number. Her business card
//    "Le Space" has a work number of its own; the main card's work number is not on it, her
//    mobile is.
// 2. Alice and Bob exchange cards through a code for the whole card: Bob gets both numbers of
//    her main card.
// 3. In Settings Alice adds a circle, Kunden, that sees her work number and her organisation,
//    no other number, and gives Le Space.
// 4. The start screen, before anybody is in Kunden: the card it previews is what Kunden gets.
//    Le Space for Kunden prints Le Space's number, her main card for Kunden its own work number,
//    never her mobile; the line under the chips names the mobile as left out. The design prints
//    the first number a card has (dc-tel), so a number that should be left out and is not would
//    be printed in place of the right one.
// 5. Alice puts Bob into Kunden: his page says he gets Le Space. Bob's copy of her card holds
//    Le Space's number only, not her mobile and not the main card's work number; his page of
//    hers and the business card on it say so.
// 6. Alice moves Bob to Family: he gets her main card with both numbers again.

const people = {
	alice: { first: 'Alice', last: 'Wolkenfabrik', city: 'Musterstadt' },
	bob: { first: 'Bob', last: 'Stromwerk', email: 'bob@example.com' }
};
const MAIN = 'Wolkenfabrik GmbH';
const MOBILE = '+49 151 1111 1111';
const MAIN_WORK = '+49 30 2222 2222';
const LE_SPACE_WORK = '+49 89 3333 3333';

test('a circle added later shows only the work number, on the business card it gives', async ({ browser }) => {
	test.setTimeout(480000);
	const alice = await newPerson(browser, people.alice);
	let bob;
	/** what the start screen previews: the card as the code gives it, an SVG in a data URL */
	const preview = async () =>
		decodeURIComponent((await alice.page.getByTestId('exchange-card').getAttribute('src')).replace('data:image/svg+xml;charset=utf-8,', ''));
	try {
		await test.step('Alice: a mobile and a work number on her main card, and Le Space with a work number of its own', async () => {
			const { page } = alice;
			await editMyCard(page);
			await page.getByLabel('Organization (optional)').fill(MAIN);
			// the first phone field is there from the start, a mobile
			await expect(page.getByLabel('Label of phone 1')).toHaveValue('mobile');
			await page.getByLabel('Phone 1', { exact: true }).fill(MOBILE);
			await page.getByRole('button', { name: 'Add phone' }).click();
			await expect(page.getByLabel('Label of phone 2')).toHaveValue('work');
			await page.getByLabel('Phone 2', { exact: true }).fill(MAIN_WORK);
			await formTab(page, 'cards');
			await page.getByTestId('add-business-card').click();
			const businessCard = page.getByTestId('business-card');
			await expect(businessCard.getByLabel('Name of this card (only you see it)')).toBeFocused();
			await page.keyboard.type('Le Space');
			await businessCard.getByLabel('Organization (optional)').first().fill('Le Space UG');
			await businessCard.getByRole('button', { name: 'Add phone' }).click();
			await businessCard.getByLabel('Phone 1', { exact: true }).fill(LE_SPACE_WORK);
			await businessCard.getByLabel('Label of phone 1').selectOption('work');
			await page.getByTestId('business-cards-back').click();
			await expect(page.getByTestId('business-card-row')).toContainText('Le Space');
			await page.getByRole('button', { name: 'Update' }).click();
			await expect(page.getByTestId('my-other-cards')).toHaveText('Other business cards: Le Space');
		});

		await test.step('Alice and Bob exchange cards through a code for the whole card: Bob gets both numbers of her main card', async () => {
			bob = await openLink(browser, await invitationLink(alice.page, { circle: '' }));
			await fillOnboardingCard(bob.page, people.bob);
			await bob.page.getByRole('button', { name: `Save and share with ${people.alice.first}` }).click({ timeout: 120000 });
			await expect.poll(async () => (await listedContacts(bob.page)).join(' | '), { timeout: 120000 }).toContain(people.alice.last);
			await expect.poll(async () => (await listedContacts(alice.page)).join(' | '), { timeout: 120000 }).toContain(people.bob.last);
			await expect.poll(async () => phonesOf(await cardOf(bob.page, alice.did)), { timeout: 60000 }).toEqual([`mobile ${MOBILE}`, `work ${MAIN_WORK}`]);
			expect(await cardOf(bob.page, alice.did)).toMatchObject({ organization: MAIN });
		});

		await test.step('Settings: Alice adds Kunden, which sees her work number and organisation only and gives Le Space', async () => {
			const { page } = alice;
			await openSettings(page, 'circles');
			const settings = page.getByTestId('circle-settings');
			await settings.getByRole('button', { name: 'Add circle' }).click();
			await settings.getByLabel('Name of circle 5').fill('Kunden');
			// a new circle sees the photo, and nothing else, until it is told otherwise
			await expect(settings.getByRole('checkbox', { name: 'Kunden sees Phone · Work' })).not.toBeChecked();
			await expect(settings.getByRole('checkbox', { name: 'Kunden sees Phone · Mobile' })).not.toBeChecked();
			await settings.getByRole('checkbox', { name: 'Kunden sees Phone · Work' }).check();
			// and the organisation, so that the card says which business card it is
			await settings.getByRole('checkbox', { name: 'Kunden sees Organization and job title' }).check();
			await page.getByTestId('circle-business-cards').getByLabel('Business card for Kunden').selectOption({ label: 'Le Space' });
			await page.getByRole('button', { name: 'Save circles' }).click();
			await expect(page.getByText('Circles saved.')).toBeVisible();
			await expect(page.getByRole('button', { name: 'Save circles' })).toHaveCount(0);
		});

		await test.step('the start screen previews what Kunden gets: Le Space with its number, the main card with its work number, never the mobile', async () => {
			const { page } = alice;
			await page.getByRole('link', { name: 'Exchange' }).click();
			const kunden = await circleIdOf(page, 'Kunden');
			// the whole main card first: its first number is the mobile
			await expect(page.getByTestId('card-shown')).toHaveText(`${MAIN} · 1 of 2`);
			await chooseCodeCircle(page, '');
			await expect.poll(preview).toContain(MOBILE);
			// Le Space for Kunden
			await chooseCodeCard(page, 'Le Space');
			await chooseCodeCircle(page, kunden);
			await expect.poll(preview).toContain(LE_SPACE_WORK);
			expect(await preview()).toContain('Le Space UG');
			expect(await preview()).not.toContain(MOBILE);
			expect(await preview()).not.toContain(MAIN_WORK);
			expect(await preview()).not.toContain(MAIN);
			await expect(page.getByTestId('code-shows')).toContainText('Phone · Mobile');
			// her main card for Kunden: its own work number, not the mobile in front of it
			await chooseCodeCard(page, MAIN);
			await chooseCodeCircle(page, kunden);
			await expect.poll(preview).toContain(MAIN_WORK);
			expect(await preview()).not.toContain(MOBILE);
			expect(await preview()).not.toContain(LE_SPACE_WORK);
			await expect(page.getByTestId('code-shows')).toContainText('Phone · Mobile');
		});

		await test.step('Alice puts Bob into Kunden: he gets Le Space with its number only', async () => {
			await openContact(alice.page, people.bob.last);
			await showDetails(alice.page);
			const circle = alice.page.getByTestId('contact-circle');
			await circle.getByLabel('Circle').selectOption({ label: 'Kunden' });
			await expect(circle).toContainText('What Bob already received stays with them.');
			// her side: the business card he gets is the one of his circle
			await expect(alice.page.getByTestId('contact-business-card-choice').locator('option:checked')).toHaveText('Standard (Le Space)');
			await expect
				.poll(async () => phonesOf(await cardOf(bob.page, alice.did)), { timeout: 120000, message: 'Le Space for Kunden' })
				.toEqual([`work ${LE_SPACE_WORK}`]);
			const card = await cardOf(bob.page, alice.did);
			expect(card).toMatchObject({ firstName: people.alice.first, lastName: people.alice.last, organization: 'Le Space UG' });
			expect(JSON.stringify(card)).not.toContain(MOBILE);
			expect(JSON.stringify(card)).not.toContain(MAIN_WORK);
			// his page of hers, and the business card on it
			await openContact(bob.page, people.alice.last);
			await showDetails(bob.page);
			const details = bob.page.getByTestId('contact-details');
			await expect(details).toContainText(LE_SPACE_WORK);
			await expect(details).not.toContainText(MOBILE);
			await expect(details).not.toContainText(MAIN_WORK);
			await showCard(bob.page);
			const image = async () =>
				decodeURIComponent((await bob.page.getByTestId('contact-business-card-image').getAttribute('src')).replace('data:image/svg+xml;charset=utf-8,', ''));
			await expect.poll(image).toContain(LE_SPACE_WORK);
			expect(await image()).toContain('Le Space UG');
			expect(await image()).not.toContain(MOBILE);
			expect(await image()).not.toContain(MAIN_WORK);
		});

		await test.step('Alice moves Bob to Family: her main card with both numbers again', async () => {
			await alice.page.getByTestId('contact-circle').getByLabel('Circle').selectOption('family');
			await expect(alice.page.getByTestId('contact-business-card-choice').locator('option:checked')).toHaveText(`Standard (${MAIN})`);
			await expect
				.poll(async () => phonesOf(await cardOf(bob.page, alice.did)), { timeout: 120000, message: 'her main card for Family' })
				.toEqual([`mobile ${MOBILE}`, `work ${MAIN_WORK}`]);
			expect(await cardOf(bob.page, alice.did)).toMatchObject({ organization: MAIN });
			expect(JSON.stringify(await cardOf(bob.page, alice.did))).not.toContain(LE_SPACE_WORK);
		});
	} finally {
		await Promise.all([alice.close(), bob?.close()]);
	}
});

/** a card's phone numbers as "label value", in their order */
const phonesOf = (card) => (card?.phones ?? []).map((it) => `${it.label} ${it.value}`);

/** the id of the circle `name` on the start screen's chips */
async function circleIdOf(page, name) {
	const chip = page.getByTestId('code-circles').locator('label', { hasText: name });
	const id = (await chip.getAttribute('data-testid')).replace('code-circle-', '');
	expect(id).not.toBe('all');
	return id;
}

/** the card of `did` in this browser's own book, as it opens */
function cardOf(page, did) {
	return page.evaluate(async (did) => {
		if (!window.mydb) return undefined;
		const card = (await window.mydb.all())
			.map((record) => record.value)
			.find((value) => value.owner === did && value.firstName !== 'invited' && !value.subscriber);
		return card ? JSON.parse(JSON.stringify(card)) : undefined;
	}, did);
}
