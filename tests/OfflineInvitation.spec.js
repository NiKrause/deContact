import { test, expect } from '@playwright/test';
import { newPerson } from './helpers/passkeys.js';
import { fillOnboardingCard, invitationLink, names, openLink, secure } from './helpers/onboarding.js';

// An invitation link while the inviter's phone is offline (#163). Alice shows her code, and
// her app is gone before Bob opens the link; Bob's app is gone before hers comes back. They
// are never online at the same time: whatever goes from one to the other waits on the relay,
// in the link's mailbox (src/lib/network/link-mail.js, link-mailbox.js).
// 1. Alice shows her code: her card for the link is in its mailbox, on the relay, and so is
//    her book. Her app is gone.
// 2. Bob opens the link. Her phone does not answer, and his app takes her card from the
//    mailbox.
// 3. Bob saves and shares: his answer, with his card, is in the mailbox, on the relay, and so
//    is his book. His app is gone.
// 4. Alice's app is back: Bob's card is in her book, nobody was asked, and her card for him
//    is in his book on the relay, where his app finds it when it is back. Her invitation for
//    him waits in the mailbox.
// 5. Bob's app is back: it takes her invitation, and writes his card into her book itself,
//    so that later changes of it reach her.
// A second test: Bob and Carol both open the link while Alice is offline, one after the
// other. Back online, Alice has Bob, who answered first, without being asked; for Carol the
// request dialog asks her, names Bob as the one who used the link, and does not offer to
// merge the two by default. She shares, and has both.

const relayHttp = `http://127.0.0.1:${process.env.E2E_RELAY_HTTP_PORT || '29300'}`;
/** as long as the app keeps handing a mailbox to the relays (p2p-operations.js RELAY_ROUNDS, half a minute each) */
const RELAY_WAIT = 150000;
const people = {
	alice: { first: 'Alice', last: 'Wolkenfabrik', city: 'Musterstadt' },
	bob: { first: 'Bob', last: 'Stromwerk', email: 'bob@example.com' },
	carol: { first: 'Carol', last: 'Beispiel', email: 'carol@example.com' }
};
const fullName = (person) => `${person.first} ${person.last}`;

test('the inviter is offline: Bob gets her card and shares his, and back online she has it', async ({ browser }) => {
	test.setTimeout(480000);
	const alice = await newPerson(browser, people.alice);
	let bob;
	let bobClosed = false;
	try {
		let link;
		await test.step('Alice shows her code; her book is on the relay; her app is gone', async () => {
			link = await invitationLink(alice.page);
			// the link names its mailbox: a key in the fragment, which no server sees
			expect(new URL(link.replace('#/onboarding/', 'onboarding/')).searchParams.get('k')).toMatch(/^[A-Za-z0-9_-]{22}$/);
			// her card for whoever opens the link, sealed to the link, on the relay
			await expect.poll(() => alice.saw('a relay holds our card for the invitation link'), { timeout: RELAY_WAIT, message: "Alice's card in the link's mailbox, on the relay" }).toBe(true);
			// and the heads of her book, which her app hands to the relay with it
			await expect.poll(() => alice.saw('a relay holds our address book'), { timeout: RELAY_WAIT, message: "Alice's book on the relay" }).toBe(true);
			await alice.page.goto('about:blank');
		});

		await test.step('Bob opens the link and gets her card', async () => {
			bob = await openLink(browser, link);
			// his app asks her device, which is gone, and then takes her card from the mailbox
			await expect(bob.page.getByTestId('inviter-card'), "Alice's card while she is offline")
				.toHaveText(`${fullName(people.alice)} was added to your address book`, { timeout: 120000 });
			expect(bob.saw(`took the card of ${alice.did} from the mailbox of the link`)).toBe(true);
		});

		let bobsBook;
		await test.step('Bob saves and shares; his book is on the relay; his app is gone', async () => {
			await fillOnboardingCard(bob.page, people.bob);
			// "Save and share with Alice" once her card is there, "Save and share" without it
			await bob.page.getByRole('button', { name: /^Save and share/ }).click();
			await expect(bob.page.getByRole('link', { name: 'Contacts' })).toBeVisible();
			bobsBook = await bob.page.evaluate(() => window.mydb.address);
			// his answer for her, with his card, sealed to her, on the relay
			await expect.poll(() => bob.saw(`a relay holds our answer for ${alice.did}`), { timeout: RELAY_WAIT, message: "Bob's answer in the link's mailbox, on the relay" }).toBe(true);
			// she will write her card into his book: from the relay's copy, which his app hands over with the answer
			await expect.poll(() => bob.saw('a relay holds our address book'), { timeout: RELAY_WAIT, message: "Bob's book on the relay" }).toBe(true);
			expect(bob.saw(`left our answer for ${alice.did} in the mailbox of the link, with our card`)).toBe(true);
			expect(bob.lines.filter((line) => line.startsWith(`left our answer for ${alice.did}`)), 'one answer for one choice').toHaveLength(1);
			// a passkey, so that his address book outlives the page; then his app is gone
			await secure(bob.page);
			await bob.page.goto('about:blank');
		});

		await test.step("Alice's app is back: Bob's card is in her book, and hers is on its way to his", async () => {
			await alice.page.goto(process.env.PAGE_URL);
			await alice.page.getByRole('button', { name: 'Unlock with passkey' }).click();
			await expect.poll(() => names(alice.page), { timeout: 60000, message: "Alice's book open again" }).toContain(fullName(people.alice));
			await expect.poll(() => names(alice.page), { timeout: 90000, message: "Bob's card in Alice's book" })
				.toContain(fullName(people.bob));
			// her card for Bob, with his invitation, in her copy of his book and on the relay; his
			// app finds it there when it is back
			await expect.poll(() => herCardOnTheRelay(alice, bob.did, bobsBook), { timeout: 60000, message: "Alice's card for Bob on the relay" })
				.toBe(true);
			// the link was Bob's: nobody had to confirm anything
			expect(alice.saw('asking to confirm the request')).toBe(false);
			// his phone is not there: her invitation for him waits in the mailbox
			await expect.poll(() => alice.saw(`a relay holds our invitation for ${bob.did}`), { timeout: RELAY_WAIT, message: "Alice's invitation in the link's mailbox, on the relay" }).toBe(true);
		});

		await test.step("Bob's app is back: her invitation is there, and he writes his card into her book himself", async () => {
			await bob.page.goto(process.env.PAGE_URL);
			await bob.page.getByRole('button', { name: 'Unlock with passkey' }).click();
			await expect.poll(() => bob.saw(`an invitation of ${alice.did} waited in the mailbox of the link`), { timeout: 90000, message: 'her invitation, from the mailbox' }).toBe(true);
			await expect.poll(() => bob.saw(`shared our card with ${alice.did}`), { timeout: 90000, message: 'his card, written into her book' }).toBe(true);
			// her card in his book is hers now, with his invitation: not the copy from the mailbox
			await expect
				.poll(() => bob.page.evaluate(async (did) => (await window.mydb.all()).map((record) => record.value).find((card) => card.owner === did && !card.subscriber)?.snapshot, alice.did), { timeout: 60000 })
				.toBeUndefined();
			expect(await names(bob.page)).toContain(fullName(people.alice));
		});
	} finally {
		// how far each app got
		const shown = (person) => JSON.stringify(person.lines.filter((line) => /invitation link|invitation to|our card|could not|has our card|relay holds|mailbox|answer/i.test(line)).slice(-15), null, 1);
		console.log(`Alice: ${shown(alice)}`);
		if (bob) console.log(`Bob: ${shown(bob)}`);
		await Promise.all([alice.close(), bob && !bobClosed ? bob.close() : undefined]);
	}
});

test('two people open the link while the inviter is offline: the first is taken, the second is asked for', async ({ browser }) => {
	test.setTimeout(480000);
	const alice = await newPerson(browser, people.alice);
	const others = [];
	try {
		let link;
		await test.step('Alice shows her code, and her app is gone', async () => {
			link = await invitationLink(alice.page);
			await expect.poll(() => alice.saw('a relay holds our card for the invitation link'), { timeout: RELAY_WAIT }).toBe(true);
			await expect.poll(() => alice.saw('a relay holds our address book'), { timeout: RELAY_WAIT }).toBe(true);
			await alice.page.goto('about:blank');
		});

		// one after the other: Carol's app sees Bob's answer in the mailbox before it leaves hers
		const [bob, carol] = [await answerOffline(browser, link, alice, people.bob, others), await answerOffline(browser, link, alice, people.carol, others)];

		await test.step("Alice's app is back: Bob is in her book, and she is asked about Carol", async () => {
			await alice.page.goto(process.env.PAGE_URL);
			await alice.page.getByRole('button', { name: 'Unlock with passkey' }).click();
			await expect.poll(() => names(alice.page), { timeout: 120000, message: "Bob's card in Alice's book" }).toContain(fullName(people.bob));
			expect(alice.saw(`accepted the invitation link of ${bob.did}`)).toBe(true);
			expect(alice.saw(`accepted the invitation link of ${carol.did}`)).toBe(false);
			expect(alice.saw(`asking to confirm the request of ${bob.did}`)).toBe(false);

			const dialog = alice.page.getByTestId('request-dialog');
			await expect(dialog.getByTestId('request-from')).toContainText(fullName(people.carol), { timeout: 120000 });
			await expect(dialog.getByTestId('request-earlier')).toContainText('Your invitation link was used already');
			await expect(dialog.getByTestId('request-earlier')).toContainText(`by ${fullName(people.bob)}. This request is from somebody else who has the link.`);
			// two people, not one person twice: merging is offered, and not chosen for her
			await expect(dialog.getByRole('checkbox', { name: `Merge with ${fullName(people.bob)}` })).not.toBeChecked();
			await expect(dialog.getByTestId('request-code-choice')).toHaveText('Your code asked for theirs as well: if you share, they can send you their business card.');
			expect(await names(alice.page)).not.toContain(fullName(people.carol));
			await dialog.getByRole('button', { name: 'Share', exact: true }).click();
		});

		await test.step('she shares: both are in her book, and her invitation for Carol waits in the mailbox', async () => {
			await expect.poll(() => names(alice.page), { timeout: 120000, message: "Carol's card in Alice's book" }).toContain(fullName(people.carol));
			expect(await names(alice.page)).toContain(fullName(people.bob));
			expect(alice.saw(`took the card of ${carol.did} from the mailbox of the link`)).toBe(true);
			await expect.poll(() => alice.saw(`a relay holds our invitation for ${carol.did}`), { timeout: RELAY_WAIT }).toBe(true);
			await expect.poll(() => alice.saw(`a relay holds our invitation for ${bob.did}`), { timeout: RELAY_WAIT }).toBe(true);
		});
	} finally {
		const shown = (person) => JSON.stringify(person.lines.filter((line) => /invitation link|invitation to|our card|could not|relay holds|mailbox|answer|confirm|dropped/i.test(line)).slice(-15), null, 1);
		console.log(`Alice: ${shown(alice)}`);
		await Promise.all([alice, ...others].map((person) => person.close()));
	}
});

/**
 * Somebody opens the link while Alice is offline: her card comes from the mailbox, they save
 * and share, and their app is gone once the relay holds their answer and their book.
 */
async function answerOffline(browser, link, alice, who, others) {
	const person = await openLink(browser, link);
	others.push(person);
	await expect(person.page.getByTestId('inviter-card'), `Alice's card for ${who.first} while she is offline`)
		.toHaveText(`${fullName(people.alice)} was added to your address book`, { timeout: 120000 });
	await fillOnboardingCard(person.page, who);
	await person.page.getByRole('button', { name: /^Save and share/ }).click();
	await expect(person.page.getByRole('link', { name: 'Contacts' })).toBeVisible();
	await expect.poll(() => person.saw(`a relay holds our answer for ${alice.did}`), { timeout: RELAY_WAIT, message: `${who.first}'s answer on the relay` }).toBe(true);
	await expect.poll(() => person.saw('a relay holds our address book'), { timeout: RELAY_WAIT, message: `${who.first}'s book on the relay` }).toBe(true);
	await person.page.goto('about:blank');
	return person;
}

/**
 * Whether Alice wrote her card into Bob's book with his invitation, and the relay holds it.
 * Bob's own placeholder for her has the same key; it carries no owner and no invitation in
 * the clear (cards.js).
 */
async function herCardOnTheRelay(alice, bobsDid, bobsBook) {
	// under the DID she has in his book alone (#273), which his invitation is for
	const hash = await alice.page.evaluate(
		async ({ book, bob }) => {
			const alice = await window.__decontactE2E.didIn(bob);
			return (await window.__decontactE2E.all(book)).find(
				(doc) => doc.key === `contact:${alice}` && doc.value?.owner === alice && doc.value?.invitation?.owner === bob && doc.value?.invitation?.invitee === alice
			)?.hash;
		},
		{ book: bobsBook, bob: bobsDid }
	);
	return hash ? relayHasEntry(bobsBook, hash) : false;
}

/** whether the relay holds this entry of a book */
async function relayHasEntry(address, entryHash) {
	const response = await fetch(`${relayHttp}/pinning/has-entry`, {
		method: 'POST',
		headers: { 'content-type': 'application/json' },
		body: JSON.stringify({ dbAddress: address, entryHash })
	});
	if (!response.ok) return false;
	return (await response.json()).hasEntry === true;
}
