import { test, expect } from './helpers/policy.js';
import { newPerson } from './helpers/passkeys.js';
import { asIphone, fillOnboardingCard, invitationLink, newBrowser, openLink, secure } from './helpers/onboarding.js';

// Installing on an iPhone (#181). There the app on the Home Screen has a storage of its own
// and starts empty: it opens with a passkey and gets the address book from a relay. The
// browser of these tests says it is an iPhone's (helpers/onboarding.js asIphone).
// 1. Bob opens Alice's link in Safari and shares his card. Installing is not offered on the
//    form. Settings says to secure the address book first.
// 2. He secures it: the passkey is named after his card and the time. After the other ways
//    back in, the banner's last step offers to install, once a relay holds his address book
//    and vault record, and its guide names the passkey the installed app opens with.
// A second test: the installed app at its first start says that it starts empty and which
// passkey to use, offers to sign in first, and tells somebody who has not secured yet to go
// back to Safari. The whole way, into the installed app with the contact in it, is
// tests/OnboardingToInstalledApp.spec.js.

const people = {
	alice: { first: 'Alice', last: 'Wolkenfabrik', city: 'Musterstadt' },
	bob: { email: 'bob@example.com', first: 'Bob', last: 'Stromwerk' }
};

test('on an iPhone, installing comes after securing, once a relay holds the address book, and names the passkey', async ({ browser }) => {
	test.setTimeout(300000);
	const alice = await newPerson(browser, people.alice);
	let bob;
	try {
		const link = await invitationLink(alice.page);
		bob = await openLink(browser, link, { setup: asIphone() });
		const { page } = bob;

		await test.step('the form offers no installing; Settings says to secure first', async () => {
			await expect(page.getByRole('button', { name: 'Install deContact' })).toHaveCount(0);
			await fillOnboardingCard(page, people.bob);
			await page.getByRole('button', { name: /^Save and share/ }).click({ timeout: 120000 });
			await page.getByTestId('main-nav').getByRole('link', { name: 'Settings' }).click();
			await expect(page.getByTestId('settings-install-secure-first')).toContainText('Secure your address book with a passkey first.');
			await expect(page.getByRole('button', { name: 'Install deContact' })).toHaveCount(0);
		});

		await test.step('Bob secures it; the last step of the banner offers to install, and names his passkey', async () => {
			await page.getByTestId('main-nav').getByRole('link', { name: 'Exchange' }).click();
			await secure(page, page.getByTestId('secure-offer').getByRole('button', { name: 'Secure with a passkey' }));
			await page.getByTestId('secure-safeguards').getByRole('button', { name: 'Skip' }).click();
			const step = page.getByTestId('secure-install');
			await expect(step.getByRole('heading', { name: 'One more step: install deContact' })).toBeVisible();
			// a relay holds his address book and vault record: until then the step says it waits
			await expect(step.getByRole('button', { name: 'Install deContact' })).toBeVisible({ timeout: 90000 });
			await step.getByRole('button', { name: 'Install deContact' }).click();
			const guide = step.getByTestId('secure-install-offer-guide');
			await expect(guide).toContainText('Add to Home Screen');
			// Safari 18 (asIphone): Share is in the bar; from Safari 26 it is in a menu (install.spec.js)
			await expect(guide).toContainText('Share (the square with the arrow) in the bar');
			await expect(guide).toContainText(/Open it with the passkey “deContact · Bob Stromwerk · [^”]+”/);
			await step.getByRole('button', { name: 'Not now' }).click();
			await expect(step).toHaveCount(0);
		});

		await test.step('Settings offers it too, with the same guide', async () => {
			await page.getByTestId('main-nav').getByRole('link', { name: 'Settings' }).click();
			await page.getByTestId('settings-install').getByRole('button', { name: 'Install deContact' }).click();
			await expect(page.getByTestId('settings-install-guide')).toContainText('deContact · Bob Stromwerk');
		});
	} finally {
		await Promise.all([alice, bob].filter(Boolean).map((person) => person.close()));
	}
});

test('the app installed on an iPhone says at its first start that it starts empty, and offers to sign in', async ({ browser }) => {
	const installed = await newBrowser(browser, { setup: asIphone({ installed: true }) });
	try {
		const { page } = installed;
		await page.goto(process.env.PAGE_URL);
		const gate = page.getByTestId('passkey-gate');
		await expect(gate.getByTestId('installed-hint')).toContainText('deContact starts empty here');
		await expect(gate.getByTestId('installed-hint')).toContainText('the one you made last');
		// installed past our button, before securing: no passkey to sign in with, so back to Safari
		await expect(gate.getByTestId('installed-not-secured')).toContainText('Go back to Safari');
		// signing in comes first; a new address book is still there, below
		const buttons = await gate.getByRole('button').allTextContents();
		expect(buttons.indexOf('Sign in with an existing passkey')).toBeGreaterThanOrEqual(0);
		expect(buttons.indexOf('Sign in with an existing passkey')).toBeLessThan(buttons.findIndex((text) => text.includes('Create')));
		// installed already: nothing offers to install
		await expect(page.getByRole('button', { name: 'Install deContact' })).toHaveCount(0);
	} finally {
		await installed.close();
	}
});
