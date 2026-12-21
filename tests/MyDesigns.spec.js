import { readFileSync } from 'node:fs';
import { test, expect } from './helpers/policy.js';
import { editMyCard, formTab, newPerson } from './helpers/passkeys.js';

// #321 "My designs": every design of one's own is kept in the address book, apart from the
// business cards that use it. Importing adds and does not replace, several files at once; a
// card keeps a design of its own when one of the app's is chosen and saved, and gets it back
// with a tap; a design removed is asked about first.

// a colour only this design has (docs/templates)
const STRINGS = '#E8D9B0';
const svgOf = async (image) => decodeURIComponent((await image.getAttribute('src')) ?? '');
/** the entries of "My designs" and our card, as our book keeps them */
const book = (person) =>
	person.page.evaluate(async (did) => {
		const values = (await window.mydb.all()).map((it) => it.value);
		return {
			designs: values.filter((it) => typeof it?._id === 'string' && it._id.startsWith('design:')),
			card: values.find((it) => it.owner === did && it.own === true)
		};
	}, person.did);
const file = (name) => `docs/templates/${name}.svg`;
/** a file as the file field takes it beside one made here */
const fileBuffer = (name) => ({ name: `${name}.svg`, mimeType: 'image/svg+xml', buffer: readFileSync(file(name)) });

test('My designs: imports add, an app design saved keeps them, several at once, removing asks', async ({ browser }) => {
	test.setTimeout(240000);
	const erin = await newPerson(browser, { first: 'Erin', last: 'Sammelt', city: 'Musterstadt' });
	try {
		const { page } = erin;
		const picker = page.getByTestId('card-design');
		const note = page.getByTestId('card-design-import-note');
		const mine = picker.locator('.choice.mine');

		await test.step('a second import keeps the first; neither changes the card', async () => {
			await editMyCard(page);
			await formTab(page, 'design');
			await page.getByTestId('card-design-import-file').setInputFiles(file('harp-saiten'));
			await expect(note).toHaveText('One design is in “My designs” now. Tap a design above to use it.');
			await page.getByTestId('card-design-import-file').setInputFiles(file('harp-bogen'));
			await expect(mine).toHaveCount(2);
			await expect(picker.getByRole('radio', { name: /Harp Saiten/ })).not.toBeChecked();
			await expect(picker.getByRole('radio', { name: /Classic/ })).toBeChecked();
			await expect.poll(async () => (await book(erin)).designs.length).toBe(2);
		});

		await test.step('chosen and saved: the card shows it and names its entry', async () => {
			await picker.getByRole('radio', { name: /Harp Saiten/ }).check();
			await page.getByRole('button', { name: 'Update' }).click();
			await expect.poll(async () => svgOf(page.getByTestId('my-business-card'))).toContain(STRINGS);
			const { designs, card } = await book(erin);
			const saiten = designs.find((it) => it.name === 'Harp Saiten');
			expect(card.template.design).toBe(saiten._id);
		});

		await test.step('one of the app’s chosen and saved: "My designs" keeps hers, a tap brings it back', async () => {
			await editMyCard(page);
			await formTab(page, 'design');
			await picker.getByRole('radio', { name: /Classic/ }).check();
			await page.getByRole('button', { name: 'Update' }).click();
			await expect.poll(async () => svgOf(page.getByTestId('my-business-card'))).not.toContain(STRINGS);
			await editMyCard(page);
			await formTab(page, 'design');
			await expect(mine).toHaveCount(2);
			await picker.getByRole('radio', { name: /Harp Saiten/ }).check();
			await page.getByRole('button', { name: 'Update' }).click();
			await expect.poll(async () => svgOf(page.getByTestId('my-business-card'))).toContain(STRINGS);
		});

		await test.step('several files at once; one that is no design is named, the others are taken', async () => {
			await editMyCard(page);
			await formTab(page, 'design');
			await page.getByTestId('card-design-import-file').setInputFiles([
				fileBuffer('piano-fluegel'),
				fileBuffer('piano-nocturne'),
				{ name: 'broken.svg', mimeType: 'image/svg+xml', buffer: Buffer.from('<html>no</html>') }
			]);
			await expect(note).toHaveText(
				'2 designs are in “My designs” now. No design deContact can show: broken.svg. Tap a design above to use it.'
			);
			await expect(mine).toHaveCount(4);
			await expect.poll(async () => (await book(erin)).designs.length).toBe(4);
		});

		await test.step('removing asks; a card that uses it keeps it', async () => {
			// the card uses Harp Saiten: removed from "My designs", it stays on the card
			// open already: the card has a design of its own
			await expect(page.getByTestId('card-design-more')).toHaveAttribute('open', '');
			await page.getByTestId('card-design-remove-mine').click();
			const dialog = page.getByTestId('card-design-remove-mine-dialog');
			await expect(dialog).toContainText('“Harp Saiten” goes from “My designs”, on your other devices too.');
			await dialog.getByRole('button', { name: 'Remove' }).click();
			await expect(mine).toHaveCount(3);
			await expect(picker.getByRole('radio', { name: /Your own design/ })).toBeChecked();
			await expect.poll(async () => (await book(erin)).designs.map((it) => it.name).sort()).toEqual(['Harp Bogen', 'Piano Fluegel', 'Piano Nocturne']);
			await page.getByRole('button', { name: 'Update' }).click();
			await expect.poll(async () => svgOf(page.getByTestId('my-business-card'))).toContain(STRINGS);
		});
	} finally {
		await erin.close();
	}
});
