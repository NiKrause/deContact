import { test, expect } from './helpers/policy.js';
import { askByAddress, contactAddressOf, editMyCard, exchangeCards, listedContacts, names, newPerson, openContact, showProfile } from './helpers/passkeys.js';

// Two wishes that were one button: "I do not want to see Bob any more" and "Bob should no
// longer have my card" (p2p-operations.js removeContact, stopSharing).
// 1. Alice removes Bob and leaves him her card (the checkbox of the remove dialog,
//    unchecked): he is gone from her list, he still has her, and a change of her card still
//    reaches him. My business card lists him among those who have her card; "Stop sharing"
//    there takes it out of his book.
// 2. Alice stops sharing with Carol and keeps her: Carol no longer has Alice, Alice still has
//    Carol and gets her changes, and a change of Alice's card goes to Carol no more. Carol
//    asks again, Alice shares: Carol has her again, and the mark is gone.

const people = {
	alice: { first: 'Alice', last: 'Wolkenfabrik', city: 'Musterstadt' },
	bob: { first: 'Bob', last: 'Stromwerk', city: 'Beispielort' },
	carol: { first: 'Carol', last: 'Beispiel', city: 'Example City' }
};
const fullName = ({ first, last }) => `${first} ${last}`;

test('removing a contact who keeps our card, and stopping to share with them later', async ({ browser }) => {
	test.setTimeout(480000);
	const alice = await newPerson(browser, people.alice);
	const bob = await newPerson(browser, people.bob);
	try {
		await exchangeCards(bob, alice);

		await test.step('Alice removes Bob and leaves him her card', async () => {
			await openContact(alice.page, people.bob.last);
			await alice.page.getByRole('button', { name: 'Remove contact' }).click();
			await expect(alice.page.getByRole('heading', { name: `Remove ${fullName(people.bob)}?` })).toBeVisible();
			const withdraw = alice.page.getByRole('checkbox', { name: `Also remove my business card from ${fullName(people.bob)}` });
			await expect(withdraw).toBeChecked();
			await alice.page.getByText(`Also remove my business card from ${fullName(people.bob)}`).click();
			await expect(withdraw).not.toBeChecked();
			await alice.page.getByRole('button', { name: 'Remove', exact: true }).click();
			await expect(alice.page.getByText(`Removed ${fullName(people.bob)}. They keep your business card.`)).toBeVisible();
			await expect.poll(() => listedContacts(alice.page)).not.toContainEqual(expect.stringContaining(people.bob.last));
			expect(alice.saw(`removed our card from the address book of ${bob.did}`)).toBe(false);
		});

		await test.step('Bob still has Alice, and a change of her card reaches him', async () => {
			expect(await names(bob.page)).toContain(fullName(people.alice));
			await changeCity(alice.page, 'Neustadt am Beispiel');
			await expect.poll(() => cities(bob.page), { timeout: 90000, message: "Alice's new city in Bob's book" }).toContain('Neustadt am Beispiel');
		});

		await test.step('My business card lists Bob among those who have her card; she stops sharing', async () => {
			await alice.page.getByRole('link', { name: 'My business card' }).click();
			const recipients = alice.page.getByTestId('card-recipients');
			await expect(recipients.getByTestId('card-recipient')).toHaveText([new RegExp(fullName(people.bob))]);
			await recipients.getByRole('button', { name: 'Stop sharing' }).click();
			await confirmStop(alice.page, `Stop sharing your business card with ${fullName(people.bob)}?`);
			await expect(alice.page.getByTestId('card-recipients')).toHaveCount(0);
			await expect.poll(() => names(bob.page), { timeout: 90000, message: "Alice in Bob's book" }).not.toContain(fullName(people.alice));
		});
	} finally {
		await Promise.all([alice, bob].map((person) => person.close()));
	}
});

test('no longer sharing with a contact we keep, and sharing again', async ({ browser }) => {
	test.setTimeout(480000);
	const alice = await newPerson(browser, people.alice);
	const carol = await newPerson(browser, people.carol);
	try {
		await exchangeCards(carol, alice);
		const carolsBook = await carol.page.evaluate(() => window.mydb.address);

		await test.step('Alice stops sharing with Carol: Carol no longer has Alice, Alice keeps Carol', async () => {
			await openContact(alice.page, people.carol.last);
			await alice.page.getByRole('button', { name: 'Stop sharing' }).click();
			await confirmStop(alice.page, `Stop sharing your business card with ${fullName(people.carol)}?`);
			await expect(alice.page.getByTestId('contact-withheld')).toContainText(`${fullName(people.carol)} does not get your business card.`);
			await expect(alice.page.getByTestId('contact-circle')).toHaveCount(0);
			await expect(alice.page.getByRole('button', { name: 'Stop sharing' })).toHaveCount(0);
			await expect.poll(() => names(carol.page), { timeout: 90000, message: "Alice in Carol's book" }).not.toContain(fullName(people.alice));
			expect(await names(alice.page)).toContain(fullName(people.carol));
			// nobody hidden: Carol is in the list
			await alice.page.getByRole('link', { name: 'My business card' }).click();
			await expect(alice.page.getByTestId('my-card')).toBeVisible();
			await expect(alice.page.getByTestId('card-recipients')).toHaveCount(0);
		});

		await test.step("Carol's changes still reach Alice; Alice's go to Carol no more", async () => {
			await changeCity(carol.page, 'Altstadt am Beispiel');
			await expect.poll(() => cities(alice.page), { timeout: 90000, message: "Carol's new city in Alice's book" }).toContain('Altstadt am Beispiel');
			// Carol's page says when she changed her card, and when the change arrived here
			await openContact(alice.page, people.carol.last);
			const year = String(new Date().getFullYear());
			await expect(alice.page.getByTestId('contact-changed')).toContainText(/^Changed on .+/);
			await expect(alice.page.getByTestId('contact-changed')).toContainText(year);
			await expect(alice.page.getByTestId('contact-arrived')).toContainText(/^Arrived here on .+/);
			await changeCity(alice.page, 'Neustadt am Beispiel');
			expect(alice.lines.filter((line) => line.includes('updated our card in') && line.includes(carolsBook))).toEqual([]);
			expect(await names(carol.page)).not.toContain(fullName(people.alice));
		});

		await test.step('Carol asks again and Alice shares: Carol has her again, and the mark is gone', async () => {
			await askByAddress(carol.page, await contactAddressOf(alice.page));
			await expect(alice.page.getByTestId('request-from')).toBeVisible({ timeout: 90000 });
			await alice.page.getByRole('button', { name: 'Only share mine' }).click();
			await expect.poll(() => names(carol.page), { timeout: 90000, message: "Alice in Carol's book again" }).toContain(fullName(people.alice));
			await openContact(alice.page, people.carol.last);
			await expect(alice.page.getByTestId('contact-withheld')).toHaveCount(0);
			await expect(alice.page.getByTestId('contact-circle')).toBeVisible();
		});
	} finally {
		await Promise.all([alice, carol].map((person) => person.close()));
	}
});

/** the confirmation of "Stop sharing": the dialog on screen, its title, its button */
async function confirmStop(page, title) {
	const dialog = page.locator('.bx--modal.is-visible');
	await expect(dialog.getByRole('heading', { name: title })).toBeVisible();
	await dialog.getByRole('button', { name: 'Stop sharing' }).click();
	await expect(dialog).toHaveCount(0);
}

/** this person changes the city on their own card and saves it */
async function changeCity(page, city) {
	await editMyCard(page);
	await page.getByPlaceholder('Enter city...').fill(city);
	await page.getByRole('button', { name: 'Update' }).click();
	await showProfile(page);
	await expect(page.getByTestId('my-card-details')).toContainText(city);
}

/** the cities on the cards in this browser's own address book */
function cities(page) {
	return page.evaluate(async () => (await window.mydb.all()).map((record) => record.value.addresses?.[0]?.city ?? record.value.city));
}
