import { test, expect } from './helpers/policy.js';
import { addVirtualAuthenticator, didOf, forgetThisDevice, newPerson, recordCeremonies, takeCeremonies } from './helpers/passkeys.js';
import { fillOnboardingCard, invitationLink, names, newBrowser, openLink, secure } from './helpers/onboarding.js';

// An invitation link opened again where the person chose already (OnBoarding.svelte): a link
// in a messenger is easily tapped twice. The page says what was done instead of asking for
// the card again.
// 1. Bob opens Alice's link and shares his card.
// 2. He opens it again in a second tab, which takes over his temporary identity: no form,
//    and her card does not open on the whole screen by itself. "You accepted this invitation
//    already. Alice has your business card."
// 3. He secures his address book with a passkey there, and opens the link again after a
//    reload: one passkey prompt, then the same. Alice was asked nothing.
// 4. "To my contacts" leads to Contacts, with Alice. "Change what Alice gets" opens the form at
//    its last step, with his card, and the choice.
// A second test: the link opened again where his first identity is not (Telegram's own
// browser, which keeps a storage of its own). Alice's app noted in the link's mailbox that
// the link was taken; the new identity reads it there. Its request asks Alice's app to hold
// it if the link was taken by somebody else, and her app does. The page says that the
// invitation was accepted already, shows her card, and offers the way into the phone's
// browser; Alice is asked nothing. "Continue here" asks her, and her dialog says Bob took the
// link first.
// A third: Bob has a passkey, but the link opens in a browser that keeps nothing of his, so
// a temporary identity starts and takes the link. He signs in from the link's page ("Already
// have a deContact passkey?"): under his vault's DID nothing says that the invitation was
// accepted already, and Alice is asked, with the offer to merge, as before.

const people = {
	alice: { first: 'Alice', last: 'Wolkenfabrik', city: 'Musterstadt' },
	bob: { email: 'bob@example.com', first: 'Bob', last: 'Stromwerk' }
};
const fullName = (person) => `${person.first} ${person.last}`;
const relayHttp = `http://127.0.0.1:${process.env.E2E_RELAY_HTTP_PORT || '29300'}`;
const TELEGRAM_ANDROID =
	'Mozilla/5.0 (Linux; Android 13; SM-G981B Build/TP1A.220624.014; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/140.0.0.0 Mobile Safari/537.36';

test('a link opened again after the choice says what was done, not the form', async ({ browser }) => {
	test.setTimeout(420000);
	const alice = await newPerson(browser, people.alice);
	let bob;
	try {
		const link = await invitationLink(alice.page);

		await test.step('Bob opens the link and shares his card', async () => {
			bob = await openLink(browser, link);
			await expect(bob.page.getByTestId('inviter-card')).toContainText(people.alice.first, { timeout: 120000 });
			await fillOnboardingCard(bob.page, people.bob);
			await bob.page.getByRole('button', { name: `Save and share with ${people.alice.first}` }).click({ timeout: 120000 });
			await expect.poll(() => names(alice.page), { timeout: 120000, message: "Bob's card in Alice's book" }).toContain(fullName(people.bob));
			await expect.poll(() => names(bob.page), { timeout: 60000, message: "Alice's card in Bob's book" }).toContain(fullName(people.alice));
		});

		let page;
		await test.step('the link again, in a second tab: what was done, no form, and her card stays put', async () => {
			page = await bob.page.context().newPage();
			// a passkey for this tab, as for the first (a virtual authenticator belongs to its page)
			await addVirtualAuthenticator(page);
			await recordCeremonies(page);
			await page.goto(link);
			await expectDone(page, `${people.alice.first} has your business card.`);
			await expect(bob.page.getByTestId('moved-to-other-tab')).toBeVisible();
		});

		await test.step('secured with a passkey and opened again after a reload: one prompt, then the same', async () => {
			await page.getByTestId('onboarding-to-contacts').click();
			await expect(page.getByTestId('place-contacts')).toBeVisible();
			await secure(page, page.getByTestId('secure-offer').getByRole('button', { name: 'Secure with a passkey' }));
			await page.getByTestId('secure-safeguards').getByRole('button', { name: 'Skip' }).click();
			await page.evaluate((url) => history.replaceState(null, '', url), link);
			await page.reload();
			await takeCeremonies(page);
			await page.getByRole('button', { name: 'Unlock with passkey' }).click();
			await expectDone(page, `${people.alice.first} has your business card.`);
			expect(await takeCeremonies(page)).toEqual([['get', true, 1]]);
			expect(alice.saw('asking to confirm the request')).toBe(false);
			expect(alice.saw('rejected the invitation link')).toBe(false);
		});

		await test.step('"To my contacts" leads to Alice; "Change what Alice gets" to the form with his card', async () => {
			await page.getByTestId('onboarding-to-contacts').click();
			await expect(page.getByTestId('place-contacts')).toBeVisible();
			await expect(page.getByTestId('contacts')).toContainText(fullName(people.alice));
			// the link once more, in the open page
			await page.evaluate((url) => (location.href = url), link);
			await expectDone(page, `${people.alice.first} has your business card.`);
			await page.getByRole('button', { name: `Change what ${people.alice.first} gets` }).click();
			const form = page.getByTestId('onboarding-form');
			await expect(form).toHaveAttribute('data-step', 'save');
			await expect(page.getByTestId('onboarding-preview')).toBeVisible();
			await expect(page.getByRole('button', { name: `Save and share with ${people.alice.first}` })).toBeEnabled();
			await expect(page.getByRole('button', { name: 'Save only' })).toBeEnabled();
			await page.getByTestId('onboarding-to-name').click();
			await expect(page.getByPlaceholder('Enter email...')).toHaveValue(people.bob.email);
		});
	} finally {
		await Promise.all([alice, bob].filter(Boolean).map((person) => person.close()));
	}
});

test("the link opened again in Telegram's own browser: accepted already, and Alice is asked only if Bob goes on", async ({ browser }) => {
	test.setTimeout(480000);
	const alice = await newPerson(browser, people.alice);
	const others = [];
	try {
		const link = await invitationLink(alice.page);

		await test.step("Bob opens the link in his browser and shares his card; Alice's app notes in the link's mailbox that it was taken", async () => {
			const bob = await openLink(browser, link);
			others.push(bob);
			await expect(bob.page.getByTestId('inviter-card')).toContainText(people.alice.first, { timeout: 120000 });
			await fillOnboardingCard(bob.page, people.bob);
			await bob.page.getByRole('button', { name: `Save and share with ${people.alice.first}` }).click({ timeout: 120000 });
			await expect.poll(() => names(alice.page), { timeout: 120000, message: "Bob's card in Alice's book" }).toContain(fullName(people.bob));
			await expect.poll(() => alice.saw('left the note that the invitation link is taken'), { timeout: 60000 }).toBe(true);
		});

		let again;
		await test.step("he taps it again in Telegram: accepted already, her card, the way into the browser, and nothing to Alice", async () => {
			again = await newBrowser(browser, {
				context: { userAgent: TELEGRAM_ANDROID },
				setup: (context) =>
					context.addInitScript(() => {
						window.TelegramWebviewProxy = { postEvent() {} };
					})
			});
			others.push(again);
			await again.page.goto(link);
			await again.page.getByTestId('in-app-browser').getByTestId('in-app-continue').click();
			again.did = await didOf(again.page);
			const gate = again.page.getByTestId('onboarding-taken');
			await expect(gate).toBeVisible({ timeout: 120000 });
			await expect(gate.getByRole('heading')).toHaveText('This invitation was accepted already');
			// her card from the link's mailbox: the page says whose invitation it is
			await expect(again.page.getByTestId('inviter-card')).toContainText(people.alice.first, { timeout: 120000 });
			await expect(gate).toContainText(`Was that you? Then ${people.alice.first} has your business card.`);
			// into the phone's browser, with this link: where his address book is
			expect(await gate.getByTestId('onboarding-taken-browser').getAttribute('href')).toBe(
				`intent://${link.replace(/^https?:\/\//, '')}#Intent;scheme=${new URL(link).protocol.slice(0, -1)};action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;end`
			);
			await expect(again.page.getByTestId('onboarding-form')).toHaveCount(0);
			await expect(again.page.getByTestId('card-viewer')).toHaveCount(0);
			// his requests reach her app, which holds them: she is asked nothing
			await expect.poll(() => alice.saw(`held the request of ${again.did}`), { timeout: 120000 }).toBe(true);
			await again.page.waitForTimeout(5000);
			expect(alice.saw(`rejected the invitation link of ${again.did}`)).toBe(false);
			await expect(alice.page.getByTestId('request-dialog')).toHaveCount(0);
		});

		await test.step('"Continue here": Alice is asked, and her dialog says the link was used already, by Bob', async () => {
			await again.page.getByTestId('onboarding-taken-continue').click();
			await expect(again.page.getByTestId('onboarding-taken')).toHaveCount(0);
			await expect(again.page.getByTestId('onboarding-your-turn')).toBeVisible();
			const dialog = alice.page.getByTestId('request-dialog');
			await expect(dialog.getByTestId('request-earlier')).toContainText('Your invitation link was used already', { timeout: 120000 });
			await expect(dialog.getByTestId('request-earlier')).toContainText(`by ${fullName(people.bob)}`);
		});
	} finally {
		await Promise.all([alice, ...others].map((person) => person.close()));
	}
});

test('signed in from the link after his temporary identity took it: Alice is asked, and offered to merge', async ({ browser }) => {
	test.setTimeout(480000);
	const bob = await newPerson(browser, { first: people.bob.first, last: people.bob.last });
	let alice;
	try {
		await test.step("Bob's vault record is on the relay; then his browser forgets everything", async () => {
			await expect.poll(() => bob.lines.find((line) => line.startsWith('published the vault record in')), { timeout: 30000 }).toBeTruthy();
			await expect.poll(() => relayHoldsVaultRecord(bob), { timeout: 120000, message: 'the vault record on the relay' }).toBe(true);
			await forgetThisDevice(bob.page);
		});

		alice = await newPerson(browser, people.alice);
		const link = await invitationLink(alice.page);

		await test.step('the link opens with a temporary identity, which takes it', async () => {
			await bob.page.goto(link);
			const temporary = await didOf(bob.page);
			expect(temporary).not.toBe(bob.did);
			await expect.poll(() => alice.saw(`accepted the invitation link of ${temporary}`), { timeout: 120000 }).toBe(true);
		});

		await test.step('he signs in with his passkey: nothing says "accepted already", and Alice is asked', async () => {
			await bob.page.getByRole('button', { name: 'Already have a deContact passkey? Sign in' }).click();
			await expect(bob.page.getByText('Create a passkey to open your own address book')).toBeVisible();
			await bob.page.getByRole('button', { name: 'Sign in with an existing passkey' }).click();
			expect(await didOf(bob.page)).toBe(bob.did);
			await expect(bob.page.getByTestId('onboarding')).toBeVisible();
			const dialog = alice.page.getByTestId('request-dialog');
			await expect(dialog.getByTestId('request-earlier')).toContainText('Your invitation link was used already', { timeout: 120000 });
			expect(alice.saw(`held the request of ${bob.did}`)).toBe(false);
			await expect(bob.page.getByTestId('onboarding-taken')).toHaveCount(0);
		});
	} finally {
		await Promise.all([bob, alice].filter(Boolean).map((person) => person.close()));
	}
});

/** whether the relay holds the vault record this person published (as tests/Passkeys.spec.js asks) */
async function relayHoldsVaultRecord(person) {
	const log = person.lines.find((line) => line.startsWith('published the vault record in'))?.split(' in ')[1];
	if (!log) return false;
	const hashes = await person.page.evaluate(async (address) => {
		const db = await window.orbitdb?.open(address);
		return db ? (await db.all()).map((entry) => entry.hash) : [];
	}, log);
	if (hashes.length === 0) return false;
	const response = await fetch(`${relayHttp}/pinning/has-entry`, {
		method: 'POST',
		headers: { 'content-type': 'application/json' },
		body: JSON.stringify({ dbAddress: log, entryHash: hashes[0] })
	});
	return response.ok && (await response.json()).hasEntry === true;
}

/** the page of a link opened again: what was done, and nothing that asks for the card */
async function expectDone(page, line) {
	const done = page.getByTestId('onboarding-done');
	await expect(done).toBeVisible({ timeout: 120000 });
	await expect(done.getByRole('heading')).toHaveText('You accepted this invitation already');
	await expect(page.getByTestId('onboarding-done-line')).toHaveText(line);
	await expect(page.getByTestId('inviter-card')).toContainText(people.alice.first);
	await expect(page.getByTestId('onboarding-form')).toHaveCount(0);
	await expect(page.getByTestId('onboarding-your-turn')).toHaveCount(0);
	await expect(page.getByTestId('sign-in-instead')).toHaveCount(0);
	// her card does not open over it by itself: its button would ask for his
	await page.waitForTimeout(1000);
	await expect(page.getByTestId('card-viewer')).toHaveCount(0);
}
