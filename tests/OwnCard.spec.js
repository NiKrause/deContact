import { test, expect } from './helpers/policy.js';
import { addCard, editMyCard, formTab, listedContacts, names, newPerson, showProfile } from './helpers/passkeys.js';
import { fillOnboardingCard, invitationLink, openLink, times } from './helpers/onboarding.js';
import { openSettings } from './helpers/settings.js';

// Our own card is the one card marked as ours (src/lib/card/own.js). A contact added by hand
// has our DID as its owner too, since it is ours to change, but it is nobody's card to send.
// 1. Alice and Bob exchange cards. Alice deletes her own card and adds Carol by hand. Saving
//    a card names this device in our own card (ensureOwnDevice): with no card of her own,
//    nothing is written, and Bob keeps her card. Carol's once went out in its place, as the
//    first card with Alice's DID.
// 2. Alice types her card again: it goes to Bob, and Carol stays in her list.
// A second test: "Drop Followed & Follower DBs" in Settings keeps Alice's own book when she
// added a contact by hand. Such a card names her own book, which was dropped with the copies
// of other people's books.
// A third: the form of our own card. Its parts are behind tabs; what is typed and not saved
// waits while another place is on screen, and Cancel asks before it drops it.

const people = {
	alice: { first: 'Alice', last: 'Wolkenfabrik', city: 'Musterstadt' },
	bob: { first: 'Bob', last: 'Stromwerk', email: 'bob@example.com' },
	carol: { first: 'Carol', last: 'Beispiel' }
};

test('a contact added by hand never goes out as our card, also without a card of our own', async ({ browser }) => {
	test.setTimeout(480000);
	const alice = await newPerson(browser, people.alice);
	let bob;
	try {
		await test.step('Alice and Bob exchange cards', async () => {
			bob = await openLink(browser, await invitationLink(alice.page));
			await fillOnboardingCard(bob.page, people.bob);
			await bob.page.getByRole('button', { name: `Save and share with ${people.alice.first}` }).click({ timeout: 120000 });
			await expect.poll(async () => (await listedContacts(alice.page)).join(' | '), { timeout: 120000 }).toContain(people.bob.last);
			await expect.poll(() => cardOf(bob.page, alice.did), { timeout: 120000 }).toMatchObject({ firstName: people.alice.first, city: people.alice.city });
		});

		await test.step('Alice deletes her own card and adds Carol by hand: nothing goes to Bob', async () => {
			const { page } = alice;
			await editMyCard(page);
			await page.getByRole('button', { name: 'Delete', exact: true }).click();
			await page.getByRole('alertdialog').getByRole('button', { name: 'Delete', exact: true }).click();
			await expect.poll(() => names(page), { timeout: 30000 }).not.toContain(`${people.alice.first} ${people.alice.last}`);
			// My card is the empty form for a new card again, not the deleted one
			await expect(page.getByPlaceholder('Enter firstname...')).toHaveValue('');

			const named = times(alice, 'our card names this device now');
			await page.getByRole('link', { name: 'Contacts' }).click();
			await page.getByRole('button', { name: 'Add contact' }).click();
			await page.getByPlaceholder('Enter firstname...').fill(people.carol.first);
			await page.getByPlaceholder('Enter lastname...').fill(people.carol.last);
			await page.getByRole('button', { name: 'Save', exact: true }).click();
			await expect(page.getByTestId('contact-row').filter({ hasText: people.carol.last })).toBeVisible();
			// saving looks for our own card to name this device in: there is none
			await expect
				.poll(() => alice.saw('no card of our own') || times(alice, 'our card names this device now') > named, { timeout: 30000 })
				.toBe(true);
			expect(times(alice, 'our card names this device now'), "Carol's card named this device as Alice's").toBe(named);
			const card = await cardOf(bob.page, alice.did);
			expect(card).toMatchObject({ firstName: people.alice.first, lastName: people.alice.last });
			expect(JSON.stringify(card)).not.toContain(people.carol.last);
		});

		await test.step('Alice types her card again: it goes to Bob, Carol stays in her list', async () => {
			await addCard(alice.page, { ...people.alice, city: 'Neustadt' });
			await expect.poll(async () => (await cardOf(bob.page, alice.did))?.city, { timeout: 120000 }).toBe('Neustadt');
			expect(JSON.stringify(await cardOf(bob.page, alice.did))).not.toContain(people.carol.last);
			await expect.poll(async () => (await listedContacts(alice.page)).join(' | '), { timeout: 30000 }).toContain(people.carol.last);
			// Contacts leaves out our own card
			await expect(alice.page.getByTestId('contact-row').filter({ hasText: people.alice.last })).toHaveCount(0);
		});
	} finally {
		await Promise.all([alice.close(), bob?.close()]);
	}
});

test('"Drop Followed & Follower DBs" keeps our own book with a contact added by hand', async ({ browser }) => {
	test.setTimeout(240000);
	const alice = await newPerson(browser, people.alice);
	try {
		const { page } = alice;
		await page.getByRole('link', { name: 'Contacts' }).click();
		await page.getByRole('button', { name: 'Add contact' }).click();
		await page.getByPlaceholder('Enter firstname...').fill(people.carol.first);
		await page.getByPlaceholder('Enter lastname...').fill(people.carol.last);
		await page.getByRole('button', { name: 'Save', exact: true }).click();
		await expect(page.getByTestId('contact-row').filter({ hasText: people.carol.last })).toBeVisible();

		await openSettings(page, 'developer');
		await page.getByRole('button', { name: 'Drop Followed & Follower DBs' }).click();
		await page.getByRole('alertdialog').getByRole('button', { name: 'Drop', exact: true }).click();
		await expect(page.getByRole('alertdialog')).toBeHidden();
		// the dialog says: "Your own card and your passkeys stay."
		await expect
			.poll(() => names(page), { timeout: 10000 })
			.toEqual(expect.arrayContaining([`${people.alice.first} ${people.alice.last}`, `${people.carol.first} ${people.carol.last}`]));
		await page.reload();
		await page.getByRole('button', { name: 'Unlock with passkey' }).click();
		await expect.poll(() => names(page), { timeout: 30000 }).toContain(`${people.carol.first} ${people.carol.last}`);
		await page.getByRole('link', { name: 'My business card' }).click();
		await showProfile(page);
		await expect(page.getByTestId('my-card-name')).toHaveText(`${people.alice.first} ${people.alice.last}`);
	} finally {
		await alice.close();
	}
});

test('changes of our own card wait while another place is on screen; Cancel asks before it drops them', async ({ browser }) => {
	test.setTimeout(240000);
	const alice = await newPerson(browser, people.alice);
	try {
		const { page } = alice;
		const details = page.locator('#form-panel-details');
		await editMyCard(page);
		await expect(page.getByTestId('card-heading')).toHaveText('Edit business card');
		// as saved: nothing to save
		await expect(page.getByTestId('form-unsaved')).toHaveCount(0);
		await details.getByLabel('Organization (optional)').fill('Wolkenfabrik GmbH');
		await expect(page.getByTestId('form-unsaved')).toHaveText('Not saved yet');
		// another part of the card: what was typed in the first one stays
		await formTab(page, 'cards');
		await expect(details).toBeHidden();
		await page.getByTestId('add-business-card').click();
		await page.locator('#business-card-0-name').fill('Le Space');
		await formTab(page, 'details');
		await expect(details.getByLabel('Organization (optional)')).toHaveValue('Wolkenfabrik GmbH');

		// a field over its length is not saved: the part it is in opens, the field marked
		await formTab(page, 'cards');
		await page.locator('#business-card-0-name').fill('L'.repeat(200));
		await formTab(page, 'details');
		await page.getByRole('button', { name: 'Update' }).click();
		await expect(page.getByText('Not saved: a field is too long. It is marked in the form.')).toBeVisible();
		await expect(page.getByTestId('form-tab-cards')).toHaveAttribute('aria-selected', 'true');
		await expect(page.locator('#business-card-0-name')).toHaveAttribute('aria-invalid', 'true');
		await page.locator('#business-card-0-name').fill('Le Space');
		await formTab(page, 'details');

		// the card as a contact will see it, before it is saved
		await page.getByTestId('form-preview-open').click();
		await expect(page.getByTestId('form-preview-image')).toHaveAttribute('alt', 'Business card of Alice Wolkenfabrik');
		await page.getByTestId('form-preview-close').click();
		await expect(page.getByTestId('form-preview')).toHaveCount(0);

		// another place: nothing is saved, nothing is lost, and the navigation says so
		await page.getByRole('link', { name: 'Contacts' }).click();
		await expect(page.getByText('Your changes are not saved yet. They wait for you under My business card.')).toBeVisible();
		await expect(page.getByTestId('nav-unsaved')).toBeVisible();
		await page.getByRole('link', { name: 'My business card' }).click();
		await expect(page.getByTestId('nav-unsaved')).toHaveCount(0);
		await expect(details.getByLabel('Organization (optional)')).toHaveValue('Wolkenfabrik GmbH');
		await expect(page.getByTestId('form-unsaved')).toBeVisible();
		await formTab(page, 'cards');
		await expect(page.getByTestId('business-card-row')).toContainText('Le Space');

		// Cancel asks first; "Keep editing" keeps it all
		const question = page.getByRole('alertdialog');
		await page.getByRole('button', { name: 'Cancel' }).click();
		await question.getByRole('button', { name: 'Keep editing' }).click();
		await expect(page.getByTestId('business-card-row')).toContainText('Le Space');
		await page.getByRole('button', { name: 'Cancel' }).click();
		await question.getByRole('button', { name: 'Discard changes' }).click();
		await expect(page.getByTestId('my-card')).toBeVisible();
		await expect(page.getByTestId('card-heading')).toHaveText('My business card');
		await expect(page.getByTestId('my-other-cards')).toHaveCount(0);
		// nothing waits any more: My card is the card, and Edit the card as saved
		await page.getByRole('link', { name: 'Contacts' }).click();
		await expect(page.getByTestId('nav-unsaved')).toHaveCount(0);
		await editMyCard(page);
		await expect(details.getByLabel('Organization (optional)')).toHaveValue('');
		await expect(page.getByTestId('form-unsaved')).toHaveCount(0);
		// unchanged, Cancel does not ask
		await page.getByRole('button', { name: 'Cancel' }).click();
		await expect(page.getByTestId('my-card')).toBeVisible();
	} finally {
		await alice.close();
	}
});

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
