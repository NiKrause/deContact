import { test, expect } from './helpers/policy.js';
import { newPerson, showDetails } from './helpers/passkeys.js';
import { invitationLink, openLink, onboardingStep } from './helpers/onboarding.js';

// More than an email on the invitation form (#183): somebody who opens a link may give a
// messenger or a network instead.
// 1. Bob opens Alice's link. With nothing filled in he cannot save.
// 2. He adds a profile: Telegram comes first, then WhatsApp, then Signal. He gives a Telegram
//    name and a WhatsApp number, and for Signal a name that is none there: the form says that
//    it shows as text. No email, no name: he can save and share.
// 3. Alice has his card: the Telegram and WhatsApp profiles are links the app built, the
//    Signal one is text.

const people = {
	alice: { first: 'Alice', last: 'Wolkenfabrik', city: 'Musterstadt' }
};

test('the invitation form takes a messenger instead of an email', async ({ browser }) => {
	test.setTimeout(300000);
	const alice = await newPerson(browser, people.alice);
	let bob;
	try {
		const link = await invitationLink(alice.page);
		bob = await openLink(browser, link);
		const { page } = bob;
		const share = page.getByRole('button', { name: /^Save and share/ });

		await test.step('with nothing filled in, Bob cannot save', async () => {
			await expect(page.getByTestId('inviter-card')).toContainText(people.alice.first, { timeout: 120000 });
			await onboardingStep(page, 'save');
			await expect(share).toBeDisabled();
			await expect(page.getByTestId('onboarding-nothing-yet')).toContainText('Nothing on your card yet');
		});

		await test.step('he adds Telegram, WhatsApp and Signal, and nothing else', async () => {
			// the step after the name: a phone and profiles
			await onboardingStep(page, 'contact');
			const add = page.getByRole('button', { name: 'Add profile' });
			await add.click();
			await expect(page.getByLabel('Network of profile 1')).toHaveValue('telegram');
			await page.getByLabel('Profile 1', { exact: true }).fill('@bob_stromwerk');
			// a profile is a card: "That's enough" offers to save now
			await expect(page.getByTestId('onboarding-enough')).toBeVisible();
			await add.click();
			await expect(page.getByLabel('Network of profile 2')).toHaveValue('whatsapp');
			await page.getByLabel('Profile 2', { exact: true }).fill('+49 170 0000000');
			await add.click();
			await expect(page.getByLabel('Network of profile 3')).toHaveValue('signal');
			await page.getByLabel('Profile 3', { exact: true }).fill('bob');
			// no name there, so no link: said before it is saved
			await expect(page.getByTestId('onboarding-profile').nth(2)).toContainText('Shown as text: this is not a Signal profile name.');
			await expect(page.getByTestId('onboarding-profile').nth(0)).not.toContainText('Shown as text');
			await page.getByTestId('onboarding-enough').click();
			await expect(page.getByTestId('onboarding-preview')).toBeVisible();
			await share.click({ timeout: 120000 });
		});

		await test.step('Alice has his card: two profiles are links, the third is text', async () => {
			const bobs = () =>
				alice.page.evaluate(async (did) => (await window.mydb.all()).map((record) => record.value).find((value) => value.owner === did && !value.subscriber && value.firstName !== 'invited')?.social, bob.did);
			await expect.poll(bobs, { timeout: 120000, message: "Bob's profiles in Alice's book" }).toEqual([
				{ network: 'telegram', handle: '@bob_stromwerk' },
				{ network: 'whatsapp', handle: '+49 170 0000000' },
				{ network: 'signal', handle: 'bob' }
			]);
			// he gave no name: the list shows him all the same
			await alice.page.getByRole('link', { name: 'Contacts' }).click();
			await alice.page.getByTestId('contact-row').first().click();
			// a card without a name has no tabs: its page is the details
			await showDetails(alice.page);
			const details = alice.page.getByTestId('contact-details');
			await expect(details.getByRole('link', { name: '@bob_stromwerk' })).toHaveAttribute('href', 'https://t.me/bob_stromwerk');
			await expect(details.getByRole('link', { name: '+49 170 0000000' })).toHaveAttribute('href', 'https://wa.me/491700000000');
			await expect(details).toContainText('Signal');
			await expect(details.getByRole('link', { name: 'bob', exact: true })).toHaveCount(0);
		});
	} finally {
		await Promise.all([alice, bob].filter(Boolean).map((person) => person.close()));
	}
});
