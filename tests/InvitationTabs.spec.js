import { test, expect } from './helpers/policy.js';
import { didOf, newPerson } from './helpers/passkeys.js';
import { fillOnboardingCard, invitationLink, openLink } from './helpers/onboarding.js';

// One invitation link opened twice in one browser (src/lib/identity/tab-handover.js): the
// second tab takes over the temporary identity of the first, instead of making a second DID.
// 1. Bob opens Alice's link and starts on the form: a temporary identity, in the tab.
// 2. He opens the link again, in a second tab of the same browser, and starts on the form
//    there: the same DID. The first tab says that the invitation goes on in the other one.
// 3. He shares his card from the second tab: Alice has one Bob, under that DID, and was
//    asked nothing.

const people = {
	alice: { first: 'Alice', last: 'Wolkenfabrik', city: 'Musterstadt' },
	bob: { email: 'bob@example.com', first: 'Bob', last: 'Stromwerk' }
};

test('a link opened in a second tab goes on under the same temporary identity', async ({ browser }) => {
	test.setTimeout(300000);
	const alice = await newPerson(browser, people.alice);
	let bob;
	try {
		const link = await invitationLink(alice.page);
		await test.step('Bob opens the link and starts on the form: a temporary identity in that tab', async () => {
			bob = await openLink(browser, link);
		});

		let second;
		await test.step('the link again, in a second tab of the same browser: the same DID, and the first tab steps back', async () => {
			second = await bob.page.context().newPage();
			const lines = [];
			second.on('console', (message) => lines.push(message.text()));
			await second.goto(link);
			await expect(second.getByTestId('onboarding')).toBeVisible();
			// its identity starts by itself, as the page opens
			expect(await didOf(second)).toBe(bob.did);
			await expect.poll(() => lines.some((line) => line.includes('taken over from another tab'))).toBe(true);
			await expect(bob.page.getByTestId('moved-to-other-tab')).toContainText('The invitation goes on in another tab');
			await expect(bob.page.getByTestId('onboarding')).toHaveCount(0);
		});

		await test.step('Bob shares his card from the second tab: Alice has one Bob, and was asked nothing', async () => {
			await expect(second.getByTestId('inviter-card')).toContainText(people.alice.first, { timeout: 120000 });
			await fillOnboardingCard(second, people.bob);
			await second.getByRole('button', { name: `Save and share with ${people.alice.first}` }).click({ timeout: 120000 });
			await expect.poll(() => bobs(alice.page), { timeout: 120000 }).toEqual([bob.did]);
			expect(alice.saw('asking to confirm the request')).toBe(false);
		});
	} finally {
		await Promise.all([alice, bob].filter(Boolean).map((person) => person.close()));
	}
});

/** the DIDs of the Bobs in this browser's book, placeholders left out */
function bobs(page) {
	return page.evaluate(async (last) => {
		return (await window.mydb.all())
			.map((record) => record.value)
			.filter((value) => value.lastName === last && !value.subscriber)
			.map((value) => value.owner);
	}, people.bob.last);
}
