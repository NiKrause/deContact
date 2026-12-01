import { test, expect } from './helpers/policy.js';
import { didOf, editMyCard, newPerson, takeCeremonies } from './helpers/passkeys.js';
import {
	asAndroid,
	asIphone,
	chromeOffersToInstall,
	fillOnboardingCard,
	installPrompts,
	invitationLink,
	names,
	openFromIphoneHomeScreen,
	openInstalledFromChrome,
	openLink,
	secure
} from './helpers/onboarding.js';

// From an invitation link to the installed app, one story per phone (#181, #183): what
// somebody new does in the order the app leads them, and what they find in the installed app.
//
// On an iPhone:
// 1. Bob opens Alice's link in Safari and shares his card. Installing is not offered yet.
// 2. He secures his address book with a passkey. After the other ways back in, the banner's
//    last step offers to install, once a relay holds his address book and vault record, and
//    names the passkey.
// 3. He opens the app from the Home Screen: a storage of its own, empty, and Safari's
//    passkeys. He signs in with the passkey: the same DID, and Alice is in his contacts.
// 4. The exchange holds from there: Alice's change reaches the installed app, his reaches her.
//
// On Android, in Chrome:
// 1. Bob opens Alice's link and shares his card. Chrome offers to install; while his address
//    book lives in the tab only, Settings says to secure it first.
// 2. He secures it. The banner's last step opens Chrome's install dialog, once, without
//    waiting for a relay: the installed app shares Chrome's storage.
// 3. He opens the installed app: a new start. One passkey prompt opens the same DID with
//    Alice in his contacts, and nothing offers to install any more.
// 4. The exchange holds from there, both ways.
//
// What these cannot show: the engine is Chromium, for both. That the app on an iPhone's Home
// Screen has a storage of its own and Safari's passkeys, and that Android's installed app
// shares Chrome's storage, is posed here (helpers/onboarding.js), not exercised. Nor is the
// choice between several passkeys that a phone shows.

const people = {
	alice: { first: 'Alice', last: 'Wolkenfabrik', city: 'Musterstadt' },
	bob: { email: 'bob@example.com', first: 'Bob', last: 'Stromwerk' }
};
const fullName = (person) => `${person.first} ${person.last}`;
const PHONE = { iphone: { width: 390, height: 844 }, android: { width: 412, height: 915 } };

test('on an iPhone: from the link in Safari to the app on the Home Screen, which opens with the passkey and has the contact', async ({ browser }) => {
	test.setTimeout(600000);
	const alice = await newPerson(browser, people.alice);
	let bob;
	try {
		const link = await invitationLink(alice.page);
		bob = await openLink(browser, link, { setup: asIphone() });
		const { page } = bob;
		await page.setViewportSize(PHONE.iphone);

		await test.step('Bob shares his card from the form; installing is not offered yet', async () => {
			await shareFromTheForm(alice, bob);
			await expect(page.getByRole('button', { name: 'Install deContact' })).toHaveCount(0);
		});

		await test.step('he secures it; once a relay holds his address book, the last step says how to install and names the passkey', async () => {
			await secureFromTheBanner(page);
			const step = page.getByTestId('secure-install');
			await expect(step.getByRole('heading', { name: 'One more step: install deContact' })).toBeVisible();
			// a relay holds his address book and vault record: until then the step says that it waits
			await expect(step.getByRole('button', { name: 'Install deContact' })).toBeVisible({ timeout: 90000 });
			await step.getByRole('button', { name: 'Install deContact' }).click();
			const guide = step.getByTestId('secure-install-offer-guide');
			await expect(guide).toContainText('Add to Home Screen');
			await expect(guide).toContainText(/Open it with the passkey “deContact · Bob Stromwerk · [^”]+”/);
		});

		await test.step('the app on the Home Screen starts empty, and says which passkey opens it', async () => {
			await openFromIphoneHomeScreen(page);
			const gate = page.getByTestId('passkey-gate');
			await expect(gate.getByTestId('installed-hint')).toContainText('deContact starts empty here');
			await expect(gate.getByTestId('installed-hint')).toContainText('the one you made last');
			expect(await takeCeremonies(page), 'a passkey prompt before he asked for one').toEqual([]);
		});

		await test.step('he signs in with the passkey: the same DID, and his card and Alice come back from the relay', async () => {
			await page.getByTestId('passkey-gate').getByRole('button', { name: 'Sign in with an existing passkey' }).click();
			expect(await didOf(page)).toBe(bob.did);
			expect(await takeCeremonies(page)).toEqual([['get', true, 0]]);
			await expect
				.poll(() => names(page), { timeout: 120000, message: 'his address book, back from the relay' })
				.toEqual(expect.arrayContaining([fullName(people.alice), fullName(people.bob)]));
			await expectNothingLeftToDo(page);
		});

		await test.step("the exchange holds: Alice's change reaches the installed app, his reaches her", async () => {
			// His copy of her book is new in this storage and does not hold his card yet. The app takes
			// what a relay holds before it writes (writeMyCardIntoFollowedBooks); it once took itself
			// for never invited there, and his change went nowhere.
			await exchangeHoldsBothWays(alice, bob);
		});
	} finally {
		await Promise.all([alice, bob].filter(Boolean).map((person) => person.close()));
	}
});

test('on Android: from the link in Chrome to the installed app, secured before it is installed', async ({ browser }) => {
	test.setTimeout(600000);
	const alice = await newPerson(browser, people.alice);
	let bob;
	try {
		const link = await invitationLink(alice.page);
		bob = await openLink(browser, link, { setup: asAndroid() });
		const { page } = bob;
		await page.setViewportSize(PHONE.android);

		await test.step('Bob shares his card from the form', async () => {
			await shareFromTheForm(alice, bob);
		});

		await test.step('Chrome offers to install; while his address book lives in the tab only, Settings says to secure it first', async () => {
			await chromeOffersToInstall(page);
			await page.getByTestId('main-nav').getByRole('link', { name: 'Settings' }).click();
			await expect(page.getByTestId('settings-list')).toBeVisible();
			await expect(page.getByTestId('settings-install-secure-first')).toContainText('until then it lives in this tab only');
			await expect(page.getByRole('button', { name: 'Install deContact' })).toHaveCount(0);
		});

		await test.step("he secures it; the last step opens Chrome's install dialog, once, without waiting for a relay", async () => {
			await secureFromTheBanner(page);
			const step = page.getByTestId('secure-install');
			await expect(step.getByRole('heading', { name: 'One more step: install deContact' })).toBeVisible();
			await step.getByRole('button', { name: 'Install deContact' }).click();
			await expect.poll(() => installPrompts(page)).toBe(1);
			// no guide here, and the prompt can be used once: the step is done
			await expect(step).toHaveCount(0);
		});

		await test.step('the installed app is a new start: one prompt opens the same DID, with Alice in his contacts', async () => {
			await openInstalledFromChrome(page);
			expect(await page.evaluate(() => matchMedia('(display-mode: standalone)').matches), 'the page runs as the installed app').toBe(true);
			await page.getByRole('button', { name: 'Unlock with passkey' }).click();
			expect(await didOf(page)).toBe(bob.did);
			expect(await takeCeremonies(page)).toEqual([['get', true, 1]]);
			await expect
				.poll(() => names(page), { timeout: 60000, message: 'his address book, as Chrome kept it' })
				.toEqual(expect.arrayContaining([fullName(people.alice), fullName(people.bob)]));
			// installed already: even when Chrome offers again, nothing offers to install
			await chromeOffersToInstall(page);
			await expectNothingLeftToDo(page);
		});

		await test.step("the exchange holds: Alice's change reaches the installed app, his reaches her", async () => {
			await exchangeHoldsBothWays(alice, bob);
		});
	} finally {
		await Promise.all([alice, bob].filter(Boolean).map((person) => person.close()));
	}
});

/** Bob fills in the form and shares: each has the other's card, and no passkey was asked for */
async function shareFromTheForm(alice, bob) {
	const { page } = bob;
	await expect(page.getByTestId('inviter-card')).toContainText(people.alice.first, { timeout: 120000 });
	await fillOnboardingCard(page, people.bob);
	await page.getByRole('button', { name: /^Save and share/ }).click({ timeout: 120000 });
	await expect.poll(() => names(alice.page), { timeout: 120000, message: "Bob's card in Alice's book" }).toContain(fullName(people.bob));
	await expect.poll(() => names(page), { timeout: 60000, message: "Alice's card in Bob's book" }).toContain(fullName(people.alice));
	expect(await takeCeremonies(page), 'a passkey prompt on the way through the form').toEqual([]);
}

/** the banner on Exchange: "Secure with a passkey" (two prompts), then the other ways back in, skipped */
async function secureFromTheBanner(page) {
	await page.getByTestId('main-nav').getByRole('link', { name: 'Exchange' }).click();
	await secure(page, page.getByTestId('secure-offer').getByRole('button', { name: 'Secure with a passkey' }));
	expect(await takeCeremonies(page)).toEqual([
		['create', true, 0],
		['get', true, 1]
	]);
	await page.getByTestId('secure-safeguards').getByRole('button', { name: 'Skip' }).click();
}

/** in the installed app, opened: nothing asks to secure the address book, and nothing offers to install */
async function expectNothingLeftToDo(page) {
	await expect(page.getByTestId('secure-offer')).toHaveCount(0);
	await page.getByTestId('main-nav').getByRole('link', { name: 'Settings' }).click();
	await expect(page.getByTestId('settings-list')).toBeVisible();
	await expect(page.getByRole('button', { name: 'Install deContact' })).toHaveCount(0);
	await expect(page.getByTestId('settings-install')).toHaveCount(0);
}

/** Alice changes her city: it reaches Bob's installed app. Bob adds his: it reaches her book. */
async function exchangeHoldsBothWays(alice, bob) {
	await editMyCard(alice.page);
	await alice.page.getByPlaceholder('Enter city...').fill('Neustadt am Beispiel');
	await alice.page.getByRole('button', { name: 'Update' }).click();
	await expect.poll(() => cities(bob.page), { timeout: 120000, message: "Alice's new city in the installed app" }).toContain('Neustadt am Beispiel');

	// his card from the invitation form has no address yet: "Add address" opens its fields (#109)
	await editMyCard(bob.page);
	await bob.page.getByRole('button', { name: 'Add address' }).click();
	await bob.page.getByPlaceholder('Enter city...').fill('Beispielort');
	await bob.page.getByRole('button', { name: 'Update' }).click();
	await expect.poll(() => cities(alice.page), { timeout: 120000, message: "Bob's city in Alice's book" }).toContain('Beispielort');
}

/** the cities on the cards in this browser's own address book */
function cities(page) {
	return page.evaluate(async () => (await window.mydb.all()).map((record) => record.value.addresses?.[0]?.city ?? record.value.city));
}
