import { test, expect, keepCardViewer } from './helpers/policy.js';
import {
	editMyCard,
	formTab,
	listedContacts,
	newPerson,
	openContact,
	showBusinessCard,
	showCard,
	showProfile
} from './helpers/passkeys.js';
import { fillOnboardingCard, invitationLink, openLink } from './helpers/onboarding.js';
import { openSettings } from './helpers/settings.js';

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

/** Alice's card as Bob's book holds it */
const hersAtBob = (bob, did) =>
	bob.page.evaluate(
		async (did) =>
			(await window.mydb.all()).map((record) => record.value).find((value) => value.owner === did && !value.subscriber),
		did
	);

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

			// the other languages are folded behind one line in the details; the language of the
			// fields above is asked once there is another
			const languages = page.getByTestId('card-languages');
			await expect(languages).toHaveCount(0);
			await page.getByTestId('languages-ask').click();
			await expect(languages.getByLabel('Another language')).toBeFocused();
			await expect(languages.getByLabel('Language of the fields above')).toHaveCount(0);
			// "Not now" folds it again while no language was added
			await page.getByTestId('languages-fold').click();
			await expect(languages).toHaveCount(0);
			await page.getByTestId('languages-ask').click();
			await languages.getByLabel('Another language').selectOption('ar');
			await page.getByTestId('add-language').click();
			await languages.getByLabel('Language of the fields above').selectOption('en');
			const arabic = page.getByTestId('card-in-ar');
			await expect(arabic.getByText('In Arabic')).toBeVisible();
			await arabic.getByLabel('First name').fill('أليس');
			await expect(arabic.getByLabel('First name')).toHaveAttribute('lang', 'ar');

			// the other cards are a list; a new one opens at once
			await formTab(page, 'cards');
			await page.getByTestId('add-business-card').click();
			const businessCard = page.getByTestId('business-card');
			await expect(businessCard.getByLabel('Name of this card (only you see it)')).toBeFocused();
			await page.keyboard.type('Le Space');
			await businessCard.getByLabel('Organization (optional)').first().fill('Le Space UG');
			await businessCard.getByLabel('Job title (optional)').first().fill('CTO');
			await businessCard.getByRole('button', { name: 'Add phone' }).click();
			await expect(businessCard.getByLabel('Phone 1', { exact: true })).toBeFocused();
			await page.keyboard.type('+49 341 7777');
			// back in the list, the card is a row with its name
			await page.getByTestId('business-cards-back').click();
			await expect(page.getByTestId('business-card-row')).toContainText('Le Space');
			// the design: Bold for her card, previewed with what she typed
			await formTab(page, 'design');
			const design = page.getByTestId('card-design');
			await expect(design.getByTestId('card-design-classic')).toHaveAttribute(
				'src',
				/^data:image\/svg\+xml/
			);
			await design.getByText('Bold', { exact: true }).click();
			await expect(design.getByRole('radio', { name: /Bold/ })).toBeChecked();
			await page.getByRole('button', { name: 'Update' }).click();

			// the title under her name, on the profile side; then the business cards again
			await showProfile(page);
			await expect(page.getByTestId('my-card')).toContainText(
				'Managing director · Wolkenfabrik GmbH · Musterstadt'
			);
			await showBusinessCard(page);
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
					.find((value) => value.owner === did && !value.subscriber);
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

		await test.step('Business gives Le Space: Bob in Business gets it, as Standard on his page', async () => {
			const { page } = alice;
			await openSettings(page, 'circles');
			const settings = page.getByTestId('settings-circles');
			await settings.getByTestId('circle-business-cards').getByLabel('Business card for Business').selectOption({ label: 'Le Space' });
			await settings.getByRole('button', { name: 'Save circles' }).click();
			await expect(settings.getByRole('button', { name: 'Save circles' })).toHaveCount(0);
			await openContact(page, people.bob.last);
			await page.getByTestId('contact-circle').getByLabel('Circle').selectOption('business');
			await expect
				.poll(async () => (await hersAtBob(bob, alice.did))?.organization, { timeout: 120000, message: 'Le Space for Business' })
				.toBe('Le Space UG');
			const choice = page.getByTestId('contact-business-card-choice').getByLabel('Business card they get');
			await expect(choice.locator('option:checked')).toHaveText('Standard (Le Space)');
		});

		await test.step('the main card chosen for Bob; then Le Space made the main one: Bob keeps Wolkenfabrik', async () => {
			const { page } = alice;
			await page.getByTestId('contact-business-card-choice').getByLabel('Business card they get').selectOption({ label: 'Wolkenfabrik GmbH' });
			await expect
				.poll(async () => (await hersAtBob(bob, alice.did))?.organization, { timeout: 120000, message: 'the main card chosen for him' })
				.toBe('Wolkenfabrik GmbH');

			await page.getByRole('link', { name: 'My business card' }).click();
			await page.getByTestId('make-main').click();
			const confirm = page.getByTestId('make-main-confirm');
			await expect(confirm).toContainText('gets “Le Space” from now on');
			await confirm.getByRole('button', { name: 'Make it the main card' }).click();
			// her main card is Le Space now; the former one stays, named after its organisation
			await expect(page.getByTestId('my-business-card')).toHaveAttribute('alt', 'Business card of Alice Wolkenfabrik');
			await expect(page.getByTestId('my-other-cards')).toHaveText('Other business cards: Wolkenfabrik GmbH', { timeout: 30000 });
			const own = await page.evaluate(async (did) => (await window.mydb.all()).map((record) => record.value).find((value) => value.owner === did && value.own), alice.did);
			expect(own).toMatchObject({ organization: 'Le Space UG', title: 'CTO', businessCards: [{ name: 'Wolkenfabrik GmbH', organization: 'Wolkenfabrik GmbH' }] });
			// the circle named Le Space, which is the main card now: it names none
			const circles = await page.evaluate(async () => (await window.mydb.all()).map((record) => record.value).find((value) => value._id === 'settings:circles'));
			expect(circles.circles.find((circle) => circle.id === 'business')).not.toHaveProperty('businessCard');
			// Bob had the main card chosen: he keeps what it was
			await page.waitForTimeout(10000);
			expect((await hersAtBob(bob, alice.did))?.organization).toBe('Wolkenfabrik GmbH');
			await openContact(page, people.bob.last);
			await expect(page.getByTestId('contact-business-card-choice').getByLabel('Business card they get').locator('option:checked')).toHaveText('Wolkenfabrik GmbH');
		});
	} finally {
		await Promise.all([alice.close(), bob?.close()]);
	}
});

// A font of one's own (docs/business-card-templates.md, phase 5): Alice adds Inter, cut for
// the tests to Latin, Greek and Cyrillic (tests/fixtures/fonts, OFL-1.1), says that its licence
// allows embedding it, and chooses it. Her card carries only the letters it shows; Bob gets
// that cut, not where the whole font lies on her device. A WOFF file is refused.
test('a font of her own, cut to the letters her card shows', async ({ browser }) => {
	test.setTimeout(480000);
	const alice = await newPerson(browser, people.alice);
	let bob;
	try {
		await test.step('Alice adds a font: a WOFF is refused, a TTF or OTF asks for its licence', async () => {
			const { page } = alice;
			await editMyCard(page);
			await page.getByLabel('Organization (optional)').fill('Wolkenfabrik GmbH');
			await formTab(page, 'design');
			const file = page.getByTestId('card-design-font-file');
			await file.setInputFiles({
				name: 'Brand.woff2',
				mimeType: 'font/woff2',
				buffer: Buffer.from('wOF2' + '\0'.repeat(40))
			});
			await expect(
				page.getByText('This is a WOFF file: please choose the TTF or OTF file of this font.')
			).toBeVisible();
			await file.setInputFiles('tests/fixtures/fonts/Inter-sample.otf');
			const licence = page.getByRole('dialog', { name: 'May you embed this font?' });
			await expect(licence).toBeVisible();
			await expect(licence.getByRole('button', { name: 'Add font' })).toBeDisabled();
			await licence.getByText('Its licence allows me to embed it in my business card').click();
			await licence.getByRole('button', { name: 'Add font' }).click();
			await expect(page.getByTestId('card-design-font')).toHaveValue(/^[0-9a-f]{64}$/);
			// the previews show it, cut at once
			const preview = page.getByTestId('card-design-classic');
			await expect
				.poll(async () => decodeURIComponent(await preview.getAttribute('src')))
				.toContain('font-family:"Inter sample"');
			await page.getByRole('button', { name: 'Update' }).click();
			const card = page.getByTestId('my-business-card');
			await expect
				.poll(async () => decodeURIComponent(await card.getAttribute('src')))
				.toContain('@font-face{font-family:"Inter sample";src:url(data:font/otf;base64,');
		});

		await test.step('saved: the cut, small, and where the whole font lies on her device', async () => {
			const own = await alice.page.evaluate(async (did) => {
				return (await window.mydb.all())
					.map((record) => record.value)
					.find((value) => value.owner === did && value.own);
			}, alice.did);
			const [font] = own.template.fonts;
			expect(font).toMatchObject({
				family: 'Inter sample',
				source: expect.stringMatching(/^[0-9a-f]{64}$/),
				data: expect.stringMatching(/^data:font\/otf;base64,/)
			});
			// the whole fixture has 115 KB; the cut only the letters of her card
			expect(font.data.length).toBeLessThan(40 * 1024);
		});

		await test.step('Bob gets the cut, not where the whole font lies', async () => {
			bob = await openLink(browser, await invitationLink(alice.page));
			await fillOnboardingCard(bob.page, people.bob);
			await bob.page
				.getByRole('button', { name: `Save and share with ${people.alice.first}` })
				.click({ timeout: 120000 });
			await expect
				.poll(async () => (await hersAtBob(bob, alice.did))?.template?.fonts?.[0]?.family, {
					timeout: 120000
				})
				.toBe('Inter sample');
			const [font] = (await hersAtBob(bob, alice.did)).template.fonts;
			expect(font).not.toHaveProperty('source');
			expect(font.data).toMatch(/^data:font\/otf;base64,/);
		});
	} finally {
		await Promise.all([alice.close(), bob?.close()]);
	}
});

// A design of her own (docs/business-card-templates.md, phase 6): Alice imports the Le-Space
// card (docs/templates/le-space-business-card.svg), whose texts are bound by their ids; her
// card shows in it, in German and English, and Bob gets it so.
test('a design of her own, imported as SVG, in two languages', async ({ browser }) => {
	test.setTimeout(480000);
	const alice = await newPerson(browser, people.alice);
	let bob;
	try {
		await test.step('Alice imports the Le-Space design: its texts show her card', async () => {
			const { page } = alice;
			await editMyCard(page);
			await page.getByLabel('Job title (optional)').fill('Geschäftsführerin');
			await page.getByTestId('languages-ask').click();
			const languages = page.getByTestId('card-languages');
			await languages.getByLabel('Another language').selectOption('en');
			await page.getByTestId('add-language').click();
			await languages.getByLabel('Language of the fields above').selectOption('de');
			await page
				.getByTestId('card-in-en')
				.getByLabel('Job title (optional)')
				.fill('Managing director');
			await formTab(page, 'design');
			// where designs to import are, and how one is built: the app's repository
			await page.getByTestId('card-design-more').locator('summary').click();
			const designs = page.getByTestId('card-design-designs-link');
			await expect(designs).toHaveText('designs to import');
			await expect(designs).toHaveAttribute('href', 'https://github.com/NiKrause/deContact/tree/main/docs/templates#readme');
			const guide = page.getByTestId('card-design-guide-link');
			await expect(guide).toHaveText('how to make your own');
			await expect(guide).toHaveAttribute('href', 'https://github.com/NiKrause/deContact/blob/main/docs/templates/CONTRIBUTING.md');
			for (const link of [designs, guide]) await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
			await page.screenshot({ path: test.info().outputPath('design-links.png') });
			await page
				.getByTestId('card-design-import-file')
				.setInputFiles({
					name: 'broken.svg',
					mimeType: 'image/svg+xml',
					buffer: Buffer.from('<html>no</html>')
				});
			await expect(page.getByTestId('card-design-import-note')).toHaveText(
				'This file is no SVG design deContact can show.'
			);
			await page
				.getByTestId('card-design-import-file')
				.setInputFiles('docs/templates/le-space-business-card.svg');
			await expect(page.getByTestId('card-design-import-note')).toHaveText(
				'6 texts of your design show your card now. Check below what each text shows.'
			);
			const bindings = page.getByTestId('card-design-bindings');
			await expect(bindings.getByLabel('Nico Krause')).toHaveValue('fn');
			await expect(bindings.getByLabel('tel', { exact: true })).toHaveValue('');
			await expect(
				page.getByTestId('card-design').getByRole('radio', { name: /Your own design/ })
			).toBeChecked();
			await page.getByRole('button', { name: 'Update' }).click();
			const card = page.getByTestId('my-business-card');
			await expect
				.poll(async () => decodeURIComponent(await card.getAttribute('src')))
				.toContain('#0B0E15');
			const svg = decodeURIComponent(await card.getAttribute('src'));
			expect(svg).toContain('>Alice Wolkenfabrik<');
			expect(svg).toContain('>Geschäftsführerin<');
			expect(svg).not.toContain('Nico Krause');
		});

		await test.step('Bob gets her card in that design, in English by itself, and reads it in German', async () => {
			bob = await openLink(browser, await invitationLink(alice.page));
			await fillOnboardingCard(bob.page, people.bob);
			await bob.page
				.getByRole('button', { name: `Save and share with ${people.alice.first}` })
				.click({ timeout: 120000 });
			await expect
				.poll(async () => (await hersAtBob(bob, alice.did))?.template?.variants?.[0] ?? '', {
					timeout: 120000
				})
				.toContain('#0B0E15');
			await keepCardViewer(bob.page);
			await openContact(bob.page, people.alice.last);
			await showCard(bob.page);
			// her card is German and English, his browser reads English: it comes in English
			// by itself (languages.js languageFor), nothing to switch on
			const small = bob.page.getByTestId('contact-business-card-image');
			const textOf = async (image) => decodeURIComponent(await image.getAttribute('src'));
			await expect.poll(() => textOf(small)).toContain('>Managing director<');
			// the app in German: her card in German, and back
			await bob.page.getByTestId('header-language').selectOption('de');
			await expect.poll(() => textOf(small)).toContain('>Geschäftsführerin<');
			await bob.page.getByTestId('header-language').selectOption('en');
			await expect.poll(() => textOf(small)).toContain('>Managing director<');

			await bob.page.getByTestId('contact-business-card').click();
			const viewer = bob.page.getByTestId('card-viewer');
			const image = viewer.getByTestId('card-viewer-image');
			await expect.poll(() => textOf(image)).toContain('>Managing director<');
			// a button for each language of the card, by its code: his is the one pressed
			const languages = viewer.getByTestId('card-viewer-languages').getByRole('button');
			await expect(languages).toHaveText([/^DE\s*German$/, /^EN\s*English$/]);
			await expect(languages.last()).toHaveAttribute('aria-pressed', 'true');
			// by hand: German, and her card on his page of her stays as he chose it
			await viewer.getByRole('button', { name: 'German' }).click();
			await expect(languages.first()).toHaveAttribute('aria-pressed', 'true');
			await expect.poll(() => textOf(image)).toContain('>Geschäftsführerin<');
			await viewer.getByTestId('card-viewer-close').click();
			await expect.poll(() => textOf(small)).toContain('>Geschäftsführerin<');
		});
	} finally {
		await Promise.all([alice.close(), bob?.close()]);
	}
});
