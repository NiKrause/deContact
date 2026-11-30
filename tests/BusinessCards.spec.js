import { test, expect } from './helpers/policy.js';
import { editMyCard, listedContacts, newPerson, openContact } from './helpers/passkeys.js';
import { fillOnboardingCard, invitationLink, openLink } from './helpers/onboarding.js';

// A job title, a second language and another business card (docs/business-card-templates.md,
// phase 1).
// 1. Alice gives her card a job title and her name in Arabic, and adds a business card for a
//    second company, with its own organisation, title and phone.
// 2. Saved, her card holds them; My card shows the title and names the other business card.
// 3. Bob opens her invitation link: he gets her default card with the title and the Arabic
//    name, and nothing of the other business card, not even that it exists.

const people = {
	alice: { first: 'Alice', last: 'Wolkenfabrik', city: 'Musterstadt' },
	bob: { first: 'Bob', last: 'Stromwerk', email: 'bob@example.com' }
};

test('a job title, a second language and another business card', async ({ browser }) => {
	test.setTimeout(480000);
	const alice = await newPerson(browser, people.alice);
	let bob;
	try {
		await test.step('Alice adds a job title, her name in Arabic and a business card for Le Space', async () => {
			const { page } = alice;
			await editMyCard(page);
			await page.getByLabel('Organization (optional)').fill('Wolkenfabrik GmbH');
			await page.getByLabel('Job title (optional)').fill('Managing director');

			const languages = page.getByTestId('card-languages');
			await languages.getByLabel('Language of what you entered above').selectOption('en');
			await languages.getByLabel('Another language').selectOption('ar');
			await page.getByTestId('add-language').click();
			const arabic = page.getByTestId('card-in-ar');
			await expect(arabic.getByText('In Arabic')).toBeVisible();
			await arabic.getByLabel('First name').fill('أليس');
			await expect(arabic.getByLabel('First name')).toHaveAttribute('lang', 'ar');

			await page.getByTestId('add-business-card').click();
			const businessCard = page.getByTestId('business-card');
			await expect(businessCard.getByLabel('Name of this card (only you see it)')).toBeFocused();
			await page.keyboard.type('Le Space');
			await businessCard.getByLabel('Organization (optional)').first().fill('Le Space UG');
			await businessCard.getByLabel('Job title (optional)').first().fill('CTO');
			await businessCard.getByRole('button', { name: 'Add phone' }).click();
			await expect(businessCard.getByLabel('Phone 1', { exact: true })).toBeFocused();
			await page.keyboard.type('+49 341 7777');
			// the design: Bold for her card, previewed with what she typed
			const design = page.getByTestId('card-design');
			await expect(design.getByTestId('card-design-classic')).toHaveAttribute(
				'src',
				/^data:image\/svg\+xml/
			);
			await design.getByText('Bold', { exact: true }).click();
			await expect(design.getByRole('radio', { name: /Bold/ })).toBeChecked();
			await page.getByRole('button', { name: 'Update' }).click();

			await expect(page.getByTestId('my-card')).toContainText(
				'Managing director · Wolkenfabrik GmbH · Musterstadt'
			);
			await expect(page.getByTestId('my-other-cards')).toHaveText('Other business cards: Le Space');
			// her business card, rendered: an image the browser could draw, with her name in it
			const card = page.getByTestId('my-business-card');
			await expect(card).toHaveAttribute('alt', 'Business card of Alice Wolkenfabrik');
			await expect
				.poll(() => card.evaluate((image) => image.complete && image.naturalWidth))
				.toBeGreaterThan(0);
			const svg = decodeURIComponent(
				(await card.getAttribute('src')).replace('data:image/svg+xml;charset=utf-8,', '')
			);
			expect(svg).toContain('Alice Wolkenfabrik');
			expect(svg).toContain('Managing director');
			expect(svg).toContain('#002d9c');
			await expect(page.getByTestId('my-other-business-card')).toHaveCount(1);
		});

		await test.step('saved: the title, the Arabic name and the business card', async () => {
			const own = await alice.page.evaluate(async (did) => {
				return (await window.mydb.all())
					.map((record) => record.value)
					.find((value) => value.owner === did && value.own);
			}, alice.did);
			expect(own).toMatchObject({
				title: 'Managing director',
				lang: 'en',
				alt: { ar: { firstName: 'أليس' } }
			});
			expect(own.businessCards).toEqual([
				{
					id: 'business-card',
					name: 'Le Space',
					organization: 'Le Space UG',
					title: 'CTO',
					phones: [{ label: 'mobile', value: '+49 341 7777' }],
					emails: [],
					addresses: [],
					social: []
				}
			]);
		});

		await test.step('Bob gets her default card with the title and the Arabic name, nothing of Le Space', async () => {
			const link = await invitationLink(alice.page);
			bob = await openLink(browser, link);
			await fillOnboardingCard(bob.page, people.bob);
			await bob.page
				.getByRole('button', { name: `Save and share with ${people.alice.first}` })
				.click({ timeout: 120000 });
			await expect
				.poll(async () => (await listedContacts(bob.page)).join(' | '), { timeout: 120000 })
				.toContain(people.alice.last);
			await openContact(bob.page, people.alice.last);
			await expect(bob.page.getByTestId('contact-sub')).toHaveText(
				'Managing director · Wolkenfabrik GmbH · Musterstadt'
			);
			const hers = await bob.page.evaluate(async (did) => {
				return (await window.mydb.all())
					.map((record) => record.value)
					.find((value) => value.owner === did);
			}, alice.did);
			expect(hers).toMatchObject({
				template: { v: 1, builtin: 'bold' },
				title: 'Managing director',
				alt: { ar: { firstName: 'أليس' } }
			});
			expect(hers).not.toHaveProperty('businessCards');
			expect(JSON.stringify(hers)).not.toContain('Le Space');
			expect(JSON.stringify(hers)).not.toContain('+49 341 7777');
		});
	} finally {
		await Promise.all([alice.close(), bob?.close()]);
	}
});
