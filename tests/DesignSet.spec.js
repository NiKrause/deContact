import { test, expect } from './helpers/policy.js';
import { addCard, createAddressBook, editMyCard, formTab, newPerson } from './helpers/passkeys.js';
import { newBrowser } from './helpers/onboarding.js';

// Business card designs made for somebody else, handed over by a link (#215,
// src/lib/card/design-set.js). Nico designed harp cards for Anna, a harpist.
// 1. Nico has the designs on business cards of his own: one on his main card, one on another
//    ("Concert"). "Share designs" on My business card: he names the set and each design and
//    gets a link. The designs lie in the link's mailbox, sealed, on the relay. His app is gone.
// 2. Anna opens the link in her app. She sees each design with her own card, nothing of
//    Nico's; nobody is told. She takes one as a new business card and the other for her main
//    card.
// 3. Somebody without an address book opens the link: after the passkey and the card, My
//    business card says that designs wait, and leads to them.
// 4. A link that is not complete says so.

/** as long as the app keeps handing a mailbox to the relays (p2p-operations.js RELAY_ROUNDS, half a minute each) */
const RELAY_WAIT = 150000;
const DESIGNS_WAIT = 150000;
const people = {
	nico: { first: 'Nico', last: 'Macher', city: 'Musterstadt' },
	anna: { first: 'Anna', last: 'Saite', city: 'Beispielstadt' },
	bea: { first: 'Bea', last: 'Neuling', city: 'Musterdorf' }
};
// a colour only this design has (docs/templates)
const STRINGS = '#E8D9B0';
const HALL = '#E3C47E';
const svgOf = async (image) => decodeURIComponent((await image.getAttribute('src')) ?? '');
const ownCard = (person) =>
	person.page.evaluate(
		async (did) =>
			(await window.mydb.all())
				.map((it) => it.value)
				.find((it) => it.owner === did && it.own === true),
		person.did
	);

test('designs for somebody else: shared by a link, shown with her own card, taken as business cards', async ({
	browser
}) => {
	test.setTimeout(600000);
	const nico = await newPerson(browser, people.nico);
	const anna = await newPerson(browser, people.anna);
	let bea;
	try {
		let link;
		await test.step('Nico has two designs of his own: on his main card and on another business card', async () => {
			const { page } = nico;
			// before: nothing to share
			await page.getByRole('link', { name: 'My business card' }).click();
			await expect(page.getByTestId('share-designs-open')).toHaveCount(0);
			await editMyCard(page);
			await formTab(page, 'design');
			await page
				.getByTestId('card-design-import-file')
				.setInputFiles('docs/templates/harp-saiten.svg');
			await expect(
				page.getByTestId('card-design').getByRole('radio', { name: /Your own design/ })
			).toBeChecked();
			await formTab(page, 'cards');
			await page.getByTestId('add-business-card').click();
			await page.locator('#business-card-0-name').fill('Concert');
			await page
				.getByTestId('business-card-0-design-import-file')
				.setInputFiles('docs/templates/harp-konzertsaal.svg');
			await expect(
				page.getByTestId('business-card-0-design').getByRole('radio', { name: /Your own design/ })
			).toBeChecked();
			await page.getByRole('button', { name: 'Update' }).click();
			await expect.poll(async () => svgOf(page.getByTestId('my-business-card'))).toContain(STRINGS);
		});

		await test.step('Share designs: a name for the set and for each design, and a link', async () => {
			const { page } = nico;
			await page.getByTestId('share-designs-open').click();
			const dialog = page.getByRole('dialog', { name: 'Share your designs' });
			await expect(dialog.getByTestId('share-designs-design')).toHaveCount(2);
			await dialog.getByLabel('Name of the set (optional)').fill('Harp cards');
			const names = dialog.getByLabel('Name of this design');
			await expect(names.nth(1)).toHaveValue('Concert');
			await names.nth(0).fill('Strings');
			await names.nth(1).fill('Concert hall');
			await dialog.getByTestId('share-designs-create').click();
			await expect(dialog.getByTestId('share-designs-link')).toHaveValue(
				/#\/designs\?k=[A-Za-z0-9_-]{22}$/,
				{ timeout: 60000 }
			);
			link = await dialog.getByTestId('share-designs-link').inputValue();
			// the link names a mailbox and nothing else: nobody's DID, no token of an invitation
			expect(link).not.toMatch(/did:key|onBoardingToken|peer=/);
			expect(nico.saw('left 2 designs in the mailbox of their link')).toBe(true);
			await expect(dialog.getByTestId('share-designs-held')).toHaveText(
				'A relay keeps the designs: the link works while this device is offline.',
				{ timeout: RELAY_WAIT }
			);
			await dialog.getByTestId('share-designs-done').click();
			await expect(dialog).toBeHidden();
			// his app is gone
			await page.goto('about:blank');
		});

		await test.step('Anna opens the link: each design with her own card, nothing of his', async () => {
			const { page } = anna;
			await page.goto(link);
			const set = page.getByTestId('design-set');
			await expect(set.getByRole('heading', { level: 2 })).toHaveText(
				'Designs for your business card: Harp cards',
				{ timeout: DESIGNS_WAIT }
			);
			const designs = set.getByTestId('design-set-design');
			await expect(designs).toHaveCount(2, { timeout: DESIGNS_WAIT });
			await expect(designs.getByRole('heading', { level: 3 })).toHaveText([
				'Strings',
				'Concert hall'
			]);
			// he is no contact of hers: she is told what looking shares
			await expect(set.getByTestId('design-set-from')).toHaveText(
				'Somebody who has this link made them. Nothing of yours is shared by looking at them.'
			);
			await expect(set.getByTestId('design-set-room')).toHaveText(
				'Your card has room for 5 more business cards.'
			);
			const first = await svgOf(designs.nth(0).getByTestId('design-set-card'));
			const second = await svgOf(designs.nth(1).getByTestId('design-set-card'));
			expect(first).toContain(STRINGS);
			expect(second).toContain(HALL);
			for (const svg of [first, second]) {
				expect(svg).toContain('Anna Saite');
				expect(svg).not.toContain('Nico');
				expect(svg).not.toContain('Macher');
			}
			// nothing is on her card yet
			const before = await ownCard(anna);
			expect(before.businessCards).toBeUndefined();
			expect(before.template?.variants).toBeUndefined();
			expect(anna.saw('read the 2 designs of the link from its mailbox')).toBe(true);
		});

		await test.step('she takes one as a new business card, under a name of her choice', async () => {
			const { page } = anna;
			const design = page.getByTestId('design-set-design').nth(0);
			await expect(design.getByTestId('design-set-where')).toHaveValue('+');
			await expect(design.getByTestId('design-set-name')).toHaveValue('Strings');
			await design.getByTestId('design-set-name').fill('Harp, strings');
			await design.getByTestId('design-set-take').click();
			await expect(design.getByTestId('design-set-taken')).toContainText(
				'Added as the business card “Harp, strings”.'
			);
			await expect(page.getByTestId('design-set-room')).toHaveText(
				'Your card has room for 4 more business cards.'
			);
			const card = await ownCard(anna);
			expect(card.businessCards).toHaveLength(1);
			expect(card.businessCards[0]).toMatchObject({ id: 'harp-strings', name: 'Harp, strings' });
			expect(card.businessCards[0].template.variants[0]).toContain(STRINGS);
			// her main card is as it was
			expect(card.template?.variants).toBeUndefined();
			expect(card).toMatchObject({ firstName: 'Anna', lastName: 'Saite' });
		});

		await test.step('and the other for her main business card', async () => {
			const { page } = anna;
			const design = page.getByTestId('design-set-design').nth(1);
			await design.getByTestId('design-set-where').selectOption({ label: 'My main business card' });
			await expect(design.getByTestId('design-set-name')).toHaveCount(0);
			await design.getByTestId('design-set-take').click();
			await expect(design.getByTestId('design-set-taken')).toContainText(
				'Your main business card has this design now.'
			);
			await design.getByRole('link', { name: 'Show my business cards' }).click();
			await expect.poll(async () => svgOf(page.getByTestId('my-business-card'))).toContain(HALL);
			await expect(page.getByTestId('my-other-cards')).toHaveText(
				'Other business cards: Harp, strings'
			);
			expect(await svgOf(page.getByTestId('my-other-business-card'))).toContain(STRINGS);
			// designs taken from somebody are hers now: she can hand them on
			await expect(page.getByTestId('share-designs-open')).toBeVisible();
			await expect(page.getByTestId('designs-waiting')).toHaveCount(0);
		});

		await test.step('somebody without an address book: the passkey and the card first, then the designs wait', async () => {
			bea = await newBrowser(browser);
			const { page } = bea;
			await page.goto(link);
			bea.did = await createAddressBook(page, people.bea.first);
			await expect(page.getByTestId('card-why')).toBeVisible();
			await addCard(page, people.bea);
			const waiting = page.getByTestId('designs-waiting');
			await expect(waiting).toContainText('Designs somebody made for you are waiting.');
			await waiting.getByRole('link', { name: 'Look at them' }).click();
			const designs = page.getByTestId('design-set-design');
			await expect(designs).toHaveCount(2, { timeout: DESIGNS_WAIT });
			expect(await svgOf(designs.nth(0).getByTestId('design-set-card'))).toContain('Bea Neuling');
			// seen: My business card no longer says that they wait
			await page.getByRole('link', { name: 'deContact' }).click();
			await page.getByRole('link', { name: 'My business card' }).click();
			await expect(page.getByTestId('my-card')).toBeVisible();
			await expect(page.getByTestId('designs-waiting')).toHaveCount(0);
		});

		await test.step('a link that is not complete says so', async () => {
			const { page } = anna;
			await page.goto(`${link.slice(0, -3)}`);
			await expect(page.getByTestId('design-set-bad-link')).toHaveText(
				'This link is not complete. Ask for it again.'
			);
		});
	} finally {
		await nico.close();
		await anna.close();
		await bea?.close();
	}
});
