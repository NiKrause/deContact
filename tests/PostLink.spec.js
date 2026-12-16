import { test, expect } from '@playwright/test';
import { newPerson } from './helpers/passkeys.js';
import { fillOnboardingCard, names, openCodeOptions, openLink } from './helpers/onboarding.js';

// A link for a post (#298): Alice shares one link with many people, e.g. on social media. It
// works for a week, and nobody is taken without her: everybody who answers it is asked for.
// 1. Alice makes the link "For a post" and is offline. Opened again, the dialog shows the same
//    link; the start screen lists it, with the day it runs out.
// 2. Bob and Carol open it while she is offline: each gets her card from the link's mailbox at
//    once, and leaves an answer with their card there.
// 3. Alice is back: she is asked about Bob and about Carol, neither as one who "used the link
//    already", shares with both, and has both.
// 4. She withdraws the link: it leaves the start screen, Dave, who opens it then, reads that
//    it was withdrawn and gets no card, and his request goes nowhere.

/** as long as the app keeps handing a mailbox to the relays (p2p-operations.js RELAY_ROUNDS, half a minute each) */
const RELAY_WAIT = 150000;
const people = {
	alice: { first: 'Alice', last: 'Wolkenfabrik', city: 'Musterstadt' },
	bob: { first: 'Bob', last: 'Stromwerk', email: 'bob@example.com' },
	carol: { first: 'Carol', last: 'Beispiel', email: 'carol@example.com' }
};
const fullName = (person) => `${person.first} ${person.last}`;

test('a link for a post: many open it, she is asked about each, and she can withdraw it', async ({ browser }) => {
	test.setTimeout(600000);
	const alice = await newPerson(browser, people.alice);
	const others = [];
	try {
		let link;
		await test.step('Alice makes a link for a post, sees it again, and her app is gone', async () => {
			link = await postLink(alice.page);
			await expect.poll(() => alice.saw('a relay holds our card for the invitation link'), { timeout: RELAY_WAIT, message: "Alice's card in the link's mailbox, on the relay" }).toBe(true);
			await expect.poll(() => alice.saw('a relay holds our address book'), { timeout: RELAY_WAIT, message: "Alice's book on the relay" }).toBe(true);
			// one link for one post: the dialog shows it again
			expect(await postLink(alice.page)).toBe(link);
			await expect(alice.page.getByTestId('post-link')).toHaveCount(1);
			await expect(alice.page.getByTestId('post-link')).toContainText('Your link for a post works until');
			await alice.page.goto('about:blank');
		});

		const bob = await answerOffline(browser, link, alice, people.bob, others);
		const carol = await answerOffline(browser, link, alice, people.carol, others);

		await test.step('Alice is back: she is asked about Bob and about Carol, and shares with both', async () => {
			await alice.page.goto(process.env.PAGE_URL);
			await alice.page.getByRole('button', { name: 'Unlock with passkey' }).click();
			await expect.poll(() => names(alice.page), { timeout: 60000, message: "Alice's book open again" }).toContain(fullName(people.alice));
			// a dialog for each, one above the other: the one on top is answered first
			const dialogs = alice.page.getByTestId('request-dialog');
			await expect(dialogs, 'a request dialog for Bob and one for Carol').toHaveCount(2, { timeout: 120000 });
			const asked = [];
			for (let left = 2; left > 0; left--) {
				const dialog = dialogs.last();
				const from = (await dialog.getByTestId('request-from').textContent()) ?? '';
				asked.push([people.bob, people.carol].find((person) => from.includes(fullName(person)))?.first);
				// nobody used the link "already": it has no first person
				await expect(dialog.getByTestId('request-earlier')).toHaveCount(0);
				await expect(dialog.getByTestId('request-code-choice')).toHaveText('Your code asked for theirs as well: if you share, they can send you their business card.');
				await dialog.getByRole('button', { name: 'Share', exact: true }).click();
				await expect(dialogs).toHaveCount(left - 1);
			}
			expect(asked.sort()).toEqual(['Bob', 'Carol']);
			await expect.poll(() => names(alice.page), { timeout: 120000, message: "Bob's and Carol's cards in Alice's book" }).toEqual(expect.arrayContaining([fullName(people.bob), fullName(people.carol)]));
			expect(alice.saw('accepted the invitation link of')).toBe(false);
			expect(alice.saw(`asking for the answer of ${bob.did} to our link for a post`)).toBe(true);
			expect(alice.saw(`asking for the answer of ${carol.did} to our link for a post`)).toBe(true);
		});

		await test.step('Alice withdraws the link: Dave gets nothing from it', async () => {
			await alice.page.getByRole('link', { name: 'Exchange' }).click();
			await alice.page.getByTestId('post-link-withdraw').click();
			await expect(alice.page.getByTestId('post-link')).toHaveCount(0);
			await expect.poll(() => alice.saw('a relay holds the note that the link for a post is withdrawn'), { timeout: RELAY_WAIT, message: "the note in the link's mailbox, on the relay" }).toBe(true);
			const dave = await openLink(browser, link);
			others.push(dave);
			await expect(dave.page.getByTestId('onboarding-withdrawn')).toContainText('This link was withdrawn', { timeout: 120000 });
			expect(dave.saw(`took the card of ${alice.did}`)).toBe(false);
			await expect.poll(() => alice.saw(`dropped contact message from ${dave.did}: the invitation link they used was withdrawn`), { timeout: 60000 }).toBe(true);
			expect(alice.saw(`asking to confirm the request of ${dave.did}`)).toBe(false);
		});
	} finally {
		const shown = (person) => JSON.stringify(person.lines.filter((line) => /invitation link|link for a post|our card|could not|relay holds|mailbox|answer|confirm|dropped/i.test(line)).slice(-15), null, 1);
		console.log(`Alice: ${shown(alice)}`);
		await Promise.all([alice, ...others].map((person) => person.close()));
	}
});

/**
 * The link for a post of `page`, for a week: the third choice in the code's options. Returns
 * the link the code holds.
 */
async function postLink(page) {
	await page.getByRole('link', { name: 'Exchange' }).click();
	await page.getByRole('button', { name: 'Show my code' }).click();
	await openCodeOptions(page);
	await page.getByText('For a post, to many people', { exact: true }).click();
	await expect(page.getByRole('radio', { name: 'For a post, to many people' })).toBeChecked();
	await expect(page.getByRole('radio', { name: 'a week' })).toBeChecked();
	await expect(page.getByTestId('qr-summary')).toContainText('Anyone with this link can read this business card until');
	await expect(page.getByTestId('qr-summary')).toContainText('you decide on each person who sends you theirs');
	// a token of 1.<nonce>.<expiry>.<two-way>.<signature>: a week from now
	const qrCode = page.locator('img.qrcode');
	await expect(qrCode).toHaveAttribute('alt', /onBoardingToken=1\.[A-Za-z0-9_-]{22}\.\d+\.1\./);
	const link = await qrCode.getAttribute('alt');
	const expiresAt = Number(/onBoardingToken=1\.[A-Za-z0-9_-]{22}\.(\d+)\./.exec(link)[1]);
	expect(expiresAt - Date.now()).toBeGreaterThan(6 * 24 * 60 * 60 * 1000);
	// the link is in its mailbox once it was on screen for a moment (p2p-operations.js OFFER_AFTER_MS)
	await expect(page.getByTestId('post-link')).toHaveCount(1, { timeout: 30000 });
	await page.keyboard.press('Escape');
	return link;
}

/**
 * Somebody opens the link while Alice is offline: her card comes from the mailbox at once,
 * they save and share, and their app is gone once the relay holds their answer and their book.
 */
async function answerOffline(browser, link, alice, who, others) {
	return test.step(`${who.first} opens the link while Alice is offline, and shares`, async () => {
		const person = await openLink(browser, link);
		others.push(person);
		await expect(person.page.getByTestId('inviter-card'), `Alice's card for ${who.first}`)
			.toHaveText(`${fullName(people.alice)} was added to your address book`, { timeout: 120000 });
		expect(person.saw(`took the card of ${alice.did} from the mailbox of the link: a link for a post`)).toBe(true);
		await fillOnboardingCard(person.page, who);
		await person.page.getByRole('button', { name: /^Save and share/ }).click();
		await expect(person.page.getByRole('link', { name: 'Contacts' })).toBeVisible();
		await expect.poll(() => person.saw(`a relay holds our answer for ${alice.did}`), { timeout: RELAY_WAIT, message: `${who.first}'s answer on the relay` }).toBe(true);
		await expect.poll(() => person.saw('a relay holds our address book'), { timeout: RELAY_WAIT, message: `${who.first}'s book on the relay` }).toBe(true);
		await person.page.goto('about:blank');
		return person;
	});
}
