import { test, expect, cardViewerOf, keepCardViewer } from './helpers/policy.js';
import { askByAddress, contactAddressOf, exchangeCards, listedContacts, newPerson } from './helpers/passkeys.js';
import { fillOnboardingCard, invitationLink, openLink, startOnTheForm } from './helpers/onboarding.js';

// Somebody we have comes again (#263): the app says so, instead of reading as the first time.
// 1. Alice and Bob have each other. Bob opens a new link of Alice's in his browser: "You
//    already have Alice Wolkenfabrik in your contacts", no card on the whole screen and no
//    form; Alice reads that Bob opened her invitation and that she has him, once. The same
//    the other way round. Then Alice pastes Bob's code again: a notice that he is in her
//    contacts already. One entry each throughout, and nobody is asked.
// 2. The case from the field: Bob has Alice's card, and opens a new link of hers in a browser
//    that keeps nothing of him. The form says first that a passkey he has brings his contacts
//    back. He fills it in again: a second DID. Alice is told as his card arrives that he is in
//    her contacts twice now, opens his card from the notice, and merges.

const people = {
	alice: { first: 'Alice', last: 'Wolkenfabrik', city: 'Musterstadt' },
	bob: { first: 'Bob', last: 'Stromwerk', city: 'Beispielstadt' },
	carol: { email: 'carol@example.com', first: 'Carol', last: 'Beispiel' }
};
const fullName = (person) => `${person.first} ${person.last}`;
const notice = (page, kind) => page.getByTestId(`exchange-notice-${kind}`);

test('two people who have each other: a new link each way and a code pasted again say so', async ({ browser }) => {
	test.setTimeout(600000);
	const alice = await newPerson(browser, people.alice);
	const bob = await newPerson(browser, people.bob);
	try {
		await exchangeCards(alice, bob);
		// the notices of the first exchange go: the ones below are of the links
		for (const { page } of [alice, bob]) await closeNotices(page);

		await test.step("Bob opens a new link of Alice's: he has her already, and she has his card", async () => {
			await opensLinkOfSomebodyKnown(bob, alice, people.alice, people.bob);
		});

		await test.step("Alice opens a link of Bob's: the same the other way round", async () => {
			await opensLinkOfSomebodyKnown(alice, bob, people.bob, people.alice);
		});

		await test.step("Alice pastes Bob's code again: a notice that he is in her contacts already", async () => {
			await askByAddress(alice.page, await contactAddressOf(bob.page));
			await expect(alice.page.getByText(`${fullName(people.bob)} is in your contacts already. Their business card keeps itself up to date.`)).toBeVisible({ timeout: 60000 });
			await expect(alice.page.getByText('Request sent. Their business card arrives once they answer.')).toHaveCount(0);
			// his app answers as before, without asking him
			await bob.page.waitForTimeout(3000);
			await expect(bob.page.getByTestId('request-dialog')).toHaveCount(0);
		});

		await test.step('one entry each, and no placeholder', async () => {
			expect(await ownersNamed(alice.page, people.bob.last)).toEqual([bob.did]);
			expect(await ownersNamed(bob.page, people.alice.last)).toEqual([alice.did]);
			expect(await placeholders(alice.page)).toEqual([]);
			expect(await placeholders(bob.page)).toEqual([]);
			expect((await listedContacts(alice.page)).filter((row) => row.includes(people.bob.last))).toHaveLength(1);
			expect((await listedContacts(bob.page)).filter((row) => row.includes(people.alice.last))).toHaveLength(1);
		});
	} finally {
		await Promise.all([alice, bob].map((person) => person.close()));
	}
});

test('a new link opened where nothing of the person is kept: the inviter is told they are here twice, and merges', async ({ browser }) => {
	test.setTimeout(600000);
	const alice = await newPerson(browser, people.alice);
	const others = [];
	try {
		let first;
		await test.step("Carol opens Alice's link and shares her card", async () => {
			first = await openLink(browser, await invitationLink(alice.page));
			others.push(first);
			await fillOnboardingCard(first.page, people.carol);
			await first.page.getByRole('button', { name: /^Save and share/ }).click({ timeout: 120000 });
			await expect.poll(() => ownersNamed(alice.page, people.carol.last), { timeout: 120000 }).toEqual([first.did]);
			// the notices of the first time go: the ones below are of the second
			await expect(notice(alice.page, 'complete')).toContainText(`${fullName(people.carol)}'s business card is in your contacts`, { timeout: 120000 });
			await expect(notice(alice.page, 'complete')).not.toHaveAttribute('data-twice', 'true');
			await closeNotices(alice.page);
		});

		let second;
		await test.step('a new link, in a browser with nothing of hers: the form says first that her passkey brings her contacts back', async () => {
			second = await openLink(browser, await invitationLink(alice.page));
			others.push(second);
			expect(second.did).not.toBe(first.did);
			await startOnTheForm(second.page);
			const usedBefore = second.page.getByTestId('onboarding-used-before');
			await expect(usedBefore).toContainText('Used deContact before? Sign in with your passkey: your contacts are there, and nothing has to be filled in again.');
			await expect(usedBefore.getByTestId('sign-in-instead')).toHaveText('Already have a deContact passkey? Sign in');
			// one way in on the page, not two
			await expect(second.page.getByTestId('sign-in-instead')).toHaveCount(1);
			await fillOnboardingCard(second.page, people.carol);
			// past the first step the offer is back at the foot of the page
			await expect(usedBefore).toHaveCount(0);
			await expect(second.page.getByTestId('sign-in-instead')).toHaveCount(1);
			await second.page.getByRole('button', { name: /^Save and share/ }).click({ timeout: 120000 });
		});

		await test.step('Alice is told as the card arrives that Carol is here twice, and merges from her card', async () => {
			const twice = alice.page.locator('[data-testid="exchange-notice-complete"][data-twice="true"]');
			await expect(twice).toContainText(`${fullName(people.carol)} is in your contacts twice now`, { timeout: 120000 });
			await expect(twice.getByTestId('exchange-notice-twice')).toHaveText('Likely the same person under a new identity, from a browser that had nothing of theirs. On their card you can merge the two.');
			await twice.getByTestId('exchange-notice-open').click();
			// her card, on its first tab: that she is here twice stands above it
			await expect(alice.page.getByTestId('contact-business-card-image')).toHaveAttribute('alt', `Business card of ${fullName(people.carol)}`);
			await expect(alice.page.getByTestId('contact-duplicate')).toContainText(`${fullName(people.carol)} is in your contacts twice.`);
			await alice.page.getByRole('button', { name: 'Merge …' }).click();
			const dialog = alice.page.getByTestId('merge-dialog');
			await expect(dialog.getByRole('radio')).toHaveCount(2);
			await dialog.getByRole('button', { name: 'Merge', exact: true }).click();
			await expect(dialog).toBeHidden();
			await expect.poll(async () => (await ownersNamed(alice.page, people.carol.last)).length, { timeout: 60000 }).toBe(1);
		});
	} finally {
		await Promise.all([alice, ...others].map((person) => person.close()));
	}
});

/**
 * `guest` opens a new link of `host` in the browser that has their address book: the page
 * says that they have `host` already and that `host` has their card, with no card on the
 * whole screen and no form; `host` reads once that `guest` opened the invitation.
 */
async function opensLinkOfSomebodyKnown(guest, host, hostIs, guestIs) {
	const link = await invitationLink(host.page);
	// the card on the whole screen would stay if it opened: the spec looks
	await keepCardViewer(guest.page);
	await guest.page.goto(link);
	const page = guest.page.getByTestId('onboarding');
	await expect(page.getByTestId('inviter-card')).toHaveText(`You already have ${fullName(hostIs)} in your contacts`, { timeout: 60000 });
	const known = page.getByTestId('onboarding-known');
	await expect(known.getByTestId('onboarding-known-line')).toHaveText(`${hostIs.first} has your business card too. Both cards keep themselves up to date.`);
	// nothing to give that they do not have, and nothing to fill in
	await expect(known.getByTestId('onboarding-give')).toHaveCount(0);
	await expect(page.getByTestId('onboarding-form')).toHaveCount(0);
	await expect(page.getByTestId('onboarding-your-turn')).toHaveCount(0);
	await expect(cardViewerOf(guest.page)).toHaveCount(0);

	// the host: one notice, with the way to the card they have; not the two of a first time
	const again = notice(host.page, 'again');
	await expect(again).toContainText(`${fullName(guestIs)} opened your invitation. Their business card is in your contacts already.`, { timeout: 120000 });
	await expect(notice(host.page, 'given')).toHaveCount(0);
	await expect(notice(host.page, 'complete')).toHaveCount(0);
	await again.getByTestId('exchange-notice-open').click();
	await expect(host.page.getByTestId('contact-business-card-image')).toHaveAttribute('alt', `Business card of ${fullName(guestIs)}`);
	await expect(again).toHaveCount(0);
	// nobody is asked
	await expect(host.page.getByTestId('request-dialog')).toHaveCount(0);
	await expect(guest.page.getByTestId('request-dialog')).toHaveCount(0);

	// the way on: their card under Contacts
	await known.getByTestId('onboarding-to-inviter').click();
	await expect(guest.page.getByTestId('contact-page')).toBeVisible();
	await expect(guest.page.getByTestId('contact-business-card-image')).toHaveAttribute('alt', `Business card of ${fullName(hostIs)}`);
}

/** closes the notices of an exchange that are still up: one that leads somewhere stays until it is closed */
async function closeNotices(page) {
	const open = page.getByTestId('exchange-notices').getByRole('button');
	// the last notice of an exchange may come a moment after the cards
	await page.waitForTimeout(2000);
	while ((await open.count()) > 0) await open.first().click();
	await expect(page.getByTestId('exchange-notices').locator('.bx--toast-notification')).toHaveCount(0);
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
