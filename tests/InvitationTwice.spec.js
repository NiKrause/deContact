import { test, expect } from './helpers/policy.js';
import { editMyCard, listedContacts, newPerson, openContact, showProfile } from './helpers/passkeys.js';
import { fillOnboardingCard, invitationLink, openLink, onboardingStep } from './helpers/onboarding.js';

// One person, one invitation link, two DIDs (src/lib/card/duplicates.js): the link opened a
// second time, in another browser or tab, before a passkey secured the first identity.
// 1. Alice's link is for Business. Bob opens it, shares his card, and Alice has him at once;
//    she writes a note on him.
// 2. Bob opens the link again in another browser: a second DID. The page says first that the
//    invitation was accepted already (tests/InvitationAgain.spec.js); he goes on all the same,
//    and only then is Alice asked. Her request dialog says
//    that the link was used already, by Bob, offers to merge, and offers Business, the link's
//    circle. She shares: one Bob, under the second DID, with her note and in Business. No
//    placeholder waits for him, his new browser gets her Business fields only, and her card
//    leaves the first DID's book.
// A second test: Carol comes twice too, and Alice keeps both at first. Carol's page says
// that she is here twice; Alice merges, keeping the second DID: the phone number only the
// first card had goes into her note.

const people = {
	alice: { first: 'Alice', last: 'Wolkenfabrik', city: 'Musterstadt' },
	bob: { email: 'bob@example.com', first: 'Bob', last: 'Stromwerk' },
	carol: { email: 'carol@example.com', first: 'Carol', last: 'Beispiel' }
};
const PHONE = '+49 170 0000000';

test("a link opened again under a second DID: merged in the request dialog, in the link's circle", async ({ browser }) => {
	test.setTimeout(600000);
	const alice = await newPerson(browser, people.alice);
	const others = [];
	try {
		await addWorkEmail(alice.page);
		const link = await invitationLink(alice.page, { circle: 'business' });
		let first;
		await test.step('Bob opens the link and shares his card: Alice has him at once, and writes a note', async () => {
			first = await joinThroughLink(browser, link, people.bob, others);
			await expect.poll(() => ownersNamed(alice.page, people.bob.last), { timeout: 120000 }).toEqual([first.did]);
			await openContact(alice.page, people.bob.last);
			await alice.page.getByLabel('My notes').fill('Met at the stand');
			await alice.page.getByRole('button', { name: 'Save note' }).click();
			// saved: the button goes with the change
			await expect(alice.page.getByRole('button', { name: 'Save note' })).toHaveCount(0);
		});

		let second;
		await test.step('Bob opens the link again in another browser: Alice is told it was used by Bob, and offered to merge', async () => {
			second = await joinThroughLink(browser, link, people.bob, others, { again: true });
			expect(second.did).not.toBe(first.did);
			const dialog = alice.page.getByTestId('request-dialog');
			await expect(dialog.getByTestId('request-earlier')).toContainText('Your invitation link was used already', { timeout: 120000 });
			await expect(dialog.getByTestId('request-earlier')).toContainText(`by ${people.bob.first} ${people.bob.last}`);
			await expect(dialog.getByRole('checkbox', { name: `Merge with ${people.bob.first} ${people.bob.last}` })).toBeChecked();
			// the link's circle, not the whole card
			await expect(dialog.getByLabel('Circle')).toHaveValue('business');
			// the link asked for theirs already: the dialog does not ask again, only whether to share
			await expect(dialog.getByTestId('request-code-choice')).toHaveText('Your code asked for theirs as well: if you share, they can send you their business card.');
			await expect(dialog.getByRole('button', { name: 'Share and ask for theirs' })).toHaveCount(0);
			await dialog.getByRole('button', { name: 'Share', exact: true }).click();
		});

		await test.step('one Bob, under the second DID, with the note and in Business; no placeholder', async () => {
			await expect.poll(() => ownersNamed(alice.page, people.bob.last), { timeout: 120000 }).toEqual([second.did]);
			expect(await placeholders(alice.page)).toEqual([]);
			await openContact(alice.page, people.bob.last);
			await expect(alice.page.getByLabel('My notes')).toHaveValue('Met at the stand');
			await expect(alice.page.getByTestId('contact-circle').getByLabel('Circle')).toHaveValue('business');
			await expect(alice.page.getByTestId('contact-duplicate')).toHaveCount(0);
		});

		await test.step("Bob's second browser has Alice's Business fields only; the first DID's book no longer has her card", async () => {
			await expect.poll(() => cardOf(second.page, alice.did), { timeout: 120000 }).toMatchObject({ email: 'alice@example.com' });
			expect(await cardOf(second.page, alice.did)).toMatchObject({ city: '', addresses: [] });
			await expect.poll(() => cardOf(first.page, alice.did), { timeout: 120000, message: "Alice's card in the first DID's book" }).toBeUndefined();
		});
	} finally {
		await Promise.all([alice, ...others].map((person) => person.close()));
	}
});

test('a contact here twice is merged on their page: what only the other card says goes into the note', async ({ browser }) => {
	test.setTimeout(600000);
	const alice = await newPerson(browser, people.alice);
	const others = [];
	try {
		const link = await invitationLink(alice.page);
		let first;
		let second;
		await test.step('Carol comes twice through one link, the first time with a phone number; Alice keeps both', async () => {
			first = await joinThroughLink(browser, link, people.carol, others, { phone: PHONE });
			await expect.poll(() => ownersNamed(alice.page, people.carol.last), { timeout: 120000 }).toEqual([first.did]);
			second = await joinThroughLink(browser, link, people.carol, others, { again: true });
			const dialog = alice.page.getByTestId('request-dialog');
			const merge = dialog.getByRole('checkbox', { name: `Merge with ${people.carol.first} ${people.carol.last}` });
			await expect(merge).toBeChecked({ timeout: 120000 });
			await dialog.getByText(`Merge with ${people.carol.first} ${people.carol.last}`).click();
			await expect(merge).not.toBeChecked();
			await dialog.getByRole('button', { name: 'Share', exact: true }).click();
			await expect.poll(async () => (await ownersNamed(alice.page, people.carol.last)).sort(), { timeout: 120000 }).toEqual([first.did, second.did].sort());
			await expect.poll(async () => (await listedContacts(alice.page)).filter((row) => row.includes(people.carol.last)).length).toBe(2);
		});

		await test.step("Carol's page says she is here twice; Alice merges and keeps the second DID", async () => {
			await openContact(alice.page, people.carol.last);
			await expect(alice.page.getByTestId('contact-duplicate')).toContainText(`${people.carol.first} ${people.carol.last} is in your contacts twice.`);
			await alice.page.getByRole('button', { name: 'Merge …' }).click();
			const dialog = alice.page.getByTestId('merge-dialog');
			await expect(dialog.getByRole('radio')).toHaveCount(2);
			await dialog.getByText(short(second.did)).click();
			await expect(dialog.getByTestId('merge-carried')).toContainText(PHONE);
			await dialog.getByRole('button', { name: 'Merge', exact: true }).click();
			await expect(dialog).toBeHidden();
			await expect(alice.page.getByText(`Merged ${people.carol.first} ${people.carol.last}.`)).toBeVisible();
			await expect.poll(() => ownersNamed(alice.page, people.carol.last), { timeout: 60000 }).toEqual([second.did]);
			await openContact(alice.page, people.carol.last);
			await expect(alice.page.getByLabel('My notes')).toHaveValue(`From the earlier card:\n${PHONE}`);
			await expect(alice.page.getByTestId('contact-duplicate')).toHaveCount(0);
			await expect.poll(() => cardOf(first.page, alice.did), { timeout: 120000, message: "Alice's card in the first DID's book" }).toBeUndefined();
		});
	} finally {
		await Promise.all([alice, ...others].map((person) => person.close()));
	}
});

/** a work email on Alice's card: Business shows it, not her home address */
async function addWorkEmail(page) {
	await editMyCard(page);
	await page.getByLabel('Email 1', { exact: true }).fill('alice@example.com');
	await page.getByRole('button', { name: 'Update' }).click();
	await showProfile(page);
	await expect(page.getByTestId('my-card-details')).toContainText('alice@example.com');
}

/**
 * somebody opens the link in a browser of their own, fills in the form and shares their card;
 * `again`: the link was taken before, which the page says first, and they go on all the same
 */
async function joinThroughLink(browser, link, who, others, { phone, again = false } = {}) {
	const person = await openLink(browser, link);
	others.push(person);
	if (again) await goOnWithTakenLink(person.page);
	await fillOnboardingCard(person.page, who);
	if (phone) {
		await onboardingStep(person.page, 'contact');
		await person.page.getByPlaceholder('Phone number').fill(phone);
		await onboardingStep(person.page, 'save');
	}
	// "Save and share with Alice" once her card is there; a second DID gets it only after she answered
	await person.page.getByRole('button', { name: /^Save and share/ }).click({ timeout: 120000 });
	return person;
}

/** "This invitation was accepted already": "Continue here", and Alice is asked */
async function goOnWithTakenLink(page) {
	await expect(page.getByTestId('onboarding-taken')).toBeVisible({ timeout: 120000 });
	await page.getByTestId('onboarding-taken-continue').click();
	await expect(page.getByTestId('onboarding-taken')).toHaveCount(0);
}

/** the DIDs of the contacts in this browser's book with this last name, placeholders left out */
function ownersNamed(page, last) {
	return page.evaluate(async (last) => {
		if (!window.mydb) return [];
		return (await window.mydb.all())
			.map((record) => record.value)
			.filter((value) => value.lastName === last && !value.subscriber && !value.own)
			.map((value) => value.owner);
	}, last);
}

/** the placeholders ("invited") in this browser's book */
function placeholders(page) {
	return page.evaluate(async () =>
		(await window.mydb.all()).map((record) => record.value).filter((value) => value.firstName === 'invited' && value.lastName === value.owner)
	);
}

/** the card of `did` in this browser's book */
function cardOf(page, did) {
	return page.evaluate(async (did) => {
		if (!window.mydb) return undefined;
		const card = (await window.mydb.all())
			.map((record) => record.value)
			.find((value) => value.owner === did && value.firstName !== 'invited' && !value.subscriber);
		return card ? JSON.parse(JSON.stringify(card)) : undefined;
	}, did);
}

/** a DID as the merge dialog shortens it */
const short = (did) => `${did.slice(0, 12)}…${did.slice(-6)}`;
