import { test, expect, keepCardViewer } from './helpers/policy.js';
import {
	editMyCard,
	formTab,
	newPerson,
	showBusinessCard,
	showProfile
} from './helpers/passkeys.js';
import { invitationLink, openLink } from './helpers/onboarding.js';

// A business card with two sides and a melody (docs/business-card-templates.md, "Two sides
// and a melody"): the design "Christmas pyramid".
// 1. Alice chooses it. Her card moves on My card; a tap shows it on the whole screen, the
//    cover with the greeting first. A tap turns it over to the card with her details, a tap
//    there turns it back, every time. The button with the arrows does the same; the one with
//    the note plays the melody and stops it.
// 2. Where the system asks for less motion, her card stands still.
// 3. Bob opens her invitation link: the cover first, and under it how to turn it over.
//
// The design "Christmas nativity scene" is built the same way: its own cover and melody, a
// long name and organisation fit both sides, and a phone held on its side turns the view.
//
// Every other Christmas design (a robin for England, pipers for Italy, santons for France,
// the Three Kings for Spain, the koliada of the Russian Christmas) is offered, moves, and
// greets on its cover in the words of its region.

const people = { alice: { first: 'Alice', last: 'Wolkenfabrik', city: 'Seiffen' } };
const PHONE = { width: 412, height: 915 };

/**
 * The day the app takes for today (card-template/seasons.js, a build for the tests only): the
 * Christmas designs are tiles in the form from the 1st to the 26th of December, else only in
 * the app's collection.
 */
const dayOfYear = (page, day) => page.evaluate((day) => localStorage.setItem('decontact.e2e.today', day), day);
const CHRISTMAS_DAY = '2026-12-20';
const AFTER_CHRISTMAS = '2027-01-10';

/** the SVG an image shows */
const svgOf = (image) => image.evaluate((element) => decodeURIComponent(element.getAttribute('src') ?? ''));
/** whether the side of the viewer faces the reader: turned less than a quarter */
const facing = (image) =>
	image.evaluate((element) => {
		const sides = element.closest('.sides');
		const turned = new DOMMatrixReadOnly(getComputedStyle(sides).transform).m11 < 0;
		return element.classList.contains('back') ? turned : !turned;
	});

test('a Christmas card: the cover first, turned over to the card, with a melody', async ({ browser }) => {
	test.setTimeout(600000);
	const alice = await newPerson(browser, people.alice);
	await dayOfYear(alice.page, CHRISTMAS_DAY);
	let bob;
	try {
		const { page } = alice;
		const desktop = page.viewportSize();
		await test.step('Alice chooses the design: her card moves on My card', async () => {
			// upright, as a phone is held
			await page.setViewportSize(PHONE);
			await editMyCard(page);
			await page.getByLabel('Organization (optional)').fill('Wolkenfabrik GmbH');
			await formTab(page, 'design');
			await page.getByTestId('card-design').getByText('Christmas pyramid (two sides, melody)', { exact: true }).click();
			// the small previews of the form stand still
			expect(await svgOf(page.getByTestId('card-design-christmas-pyramid'))).toContain('animation:none!important');
			await page.getByRole('button', { name: 'Update' }).click();
			const mine = page.getByTestId('my-business-card');
			await expect(mine).toBeVisible();
			const svg = await svgOf(mine);
			expect(svg).toContain('@keyframes turn');
			expect(svg).not.toContain('animation:none');
			expect(svg).toContain('Alice Wolkenfabrik');
			// it does move: two looks at it differ
			const first = await mine.screenshot();
			await page.waitForTimeout(700);
			expect((await mine.screenshot()).equals(first)).toBe(false);
		});

		const viewer = page.getByTestId('my-card-viewer');
		const stage = viewer.locator('.stage');
		const cover = viewer.getByTestId('my-card-viewer-cover');
		const card = viewer.getByTestId('my-card-viewer-image');
		await test.step('a tap: the whole screen, the cover with the greeting first', async () => {
			await page.getByTestId('my-business-card-open').click();
			await expect(viewer).toBeVisible();
			await expect(stage).toHaveAttribute('data-side', 'cover');
			await expect(cover).toHaveAttribute('alt', "Cover of Alice Wolkenfabrik's business card");
			const svg = await svgOf(cover);
			expect(svg).toContain('Frohe Weihnachten');
			expect(svg).toContain('Alice Wolkenfabrik');
			expect(svg).toContain('Wolkenfabrik GmbH');
			await expect.poll(() => facing(cover)).toBe(true);
			// the view is in place once it faded in
			await expect.poll(() => viewer.evaluate((element) => element.getAnimations().length)).toBe(0);
			// both sides have the place of one card
			const [front, back] = [await cover.boundingBox(), await card.boundingBox()];
			expect(Math.round(front.width)).toBe(Math.round(back.width));
			expect(front.height).toBeGreaterThan(front.width);
			expect(front.height).toBeLessThanOrEqual(PHONE.height);
			await page.screenshot({ path: test.info().outputPath('cover.png') });
		});

		await test.step('a tap turns it over to the card, a tap there back to the cover, every time', async () => {
			const settled = () => expect.poll(() => viewer.locator('.sides').evaluate((element) => element.getAnimations().length)).toBe(0);
			await viewer.getByTestId('my-card-viewer-card').click();
			await expect(stage).toHaveAttribute('data-side', 'card');
			await expect.poll(() => facing(card)).toBe(true);
			await settled();
			await page.screenshot({ path: test.info().outputPath('card.png') });
			await viewer.getByTestId('my-card-viewer-card').click();
			await expect(stage).toHaveAttribute('data-side', 'cover');
			await expect.poll(() => facing(cover)).toBe(true);
			await settled();
			await viewer.getByTestId('my-card-viewer-card').click();
			await expect(stage).toHaveAttribute('data-side', 'card');
			await expect.poll(() => facing(card)).toBe(true);
			// nothing comes up from below, and nothing here shares or saves: that is on the details
			await expect(viewer.getByRole('button')).toHaveCount(3);
		});

		await test.step('the button with the arrows turns it too: the one for a keyboard', async () => {
			const turn = viewer.getByTestId('my-card-viewer-turn');
			await expect(turn).toHaveAccessibleName('Turn the card over: the cover');
			await turn.click();
			await expect(stage).toHaveAttribute('data-side', 'cover');
			await expect.poll(() => facing(cover)).toBe(true);
			await expect(turn).toHaveAccessibleName('Turn the card over: the business card');
			await expect.poll(() => viewer.locator('.sides').evaluate((element) => element.getAnimations().length)).toBe(0);
			await page.screenshot({ path: test.info().outputPath('cover-again.png') });
			// it has the focus when the view opens, so Enter turns the card
			await turn.focus();
			await page.keyboard.press('Enter');
			await expect(stage).toHaveAttribute('data-side', 'card');
			await page.keyboard.press('Enter');
			await expect(stage).toHaveAttribute('data-side', 'cover');
		});

		await test.step('the button with the note plays the melody, and stops it', async () => {
			const melody = viewer.getByTestId('my-card-viewer-melody');
			await expect(melody).toHaveAccessibleName('Play the melody');
			await expect(melody).toHaveAttribute('aria-pressed', 'false');
			await melody.click();
			await expect(melody).toHaveAttribute('aria-pressed', 'true');
			await expect(melody).toHaveAccessibleName('Stop the melody');
			await melody.click();
			await expect(melody).toHaveAttribute('aria-pressed', 'false');
			// Escape closes the view (the mouse of this test would rest on the header under its close button)
			await page.keyboard.press('Escape');
			await expect(viewer).toHaveCount(0);
		});

		await test.step('with "reduce motion" her card stands still, and one side fades into the other', async () => {
			await page.emulateMedia({ reducedMotion: 'reduce' });
			// the card is drawn again when it comes back to the screen
			await showProfile(page);
			await showBusinessCard(page);
			const mine = page.getByTestId('my-business-card');
			await expect(mine).toBeVisible();
			expect(await svgOf(mine)).toContain('animation:none!important');
			await page.getByTestId('my-business-card-open').click();
			expect(await svgOf(cover)).toContain('animation:none!important');
			await viewer.getByTestId('my-card-viewer-card').click();
			await expect(stage).toHaveAttribute('data-side', 'card');
			await expect(card).toHaveCSS('opacity', '1');
			await expect(cover).toHaveCSS('opacity', '0');
			expect(await viewer.locator('.sides').evaluate((element) => getComputedStyle(element).transform)).toBe('none');
			await page.keyboard.press('Escape');
			await expect(viewer).toHaveCount(0);
			await page.emulateMedia({ reducedMotion: 'no-preference' });
		});

		await test.step('Bob opens her link: the cover first, and how to turn it over', async () => {
			await page.setViewportSize(desktop);
			bob = await openLink(browser, await invitationLink(page), { context: { hasTouch: true, isMobile: true, viewport: PHONE } });
			await keepCardViewer(bob.page);
			const his = bob.page.getByTestId('card-viewer');
			await expect(his).toBeVisible({ timeout: 120000 });
			await expect(his.locator('.stage')).toHaveAttribute('data-side', 'cover');
			expect(await svgOf(his.getByTestId('card-viewer-cover'))).toContain('Frohe Weihnachten');
			await expect(his.getByTestId('card-viewer-cta')).toContainText('Tap the card to turn it over');
			await his.getByTestId('card-viewer-card').click();
			await expect(his.locator('.stage')).toHaveAttribute('data-side', 'card');
			// and back, as often as he likes
			await expect(his.getByTestId('card-viewer-cta')).toContainText('Tap the card to turn it over');
			await expect(his.getByTestId('card-viewer-image')).toHaveAttribute('alt', 'Business card of Alice Wolkenfabrik');
		});
	} finally {
		await alice.close();
		await bob?.close();
	}
});

test('the nativity scene: its own cover and melody, a long name fits, a phone on its side turns it', async ({ browser }) => {
	test.setTimeout(300000);
	const person = { first: 'Maximiliane', last: 'von Oberammergau', city: 'Oberammergau' };
	const name = `${person.first} ${person.last}`;
	const organization = 'Holzschnitzerei & Krippenbau Oberammergau GmbH';
	// a phone: a screen one turns in the hand
	const maxi = await newPerson(browser, person, { contextOptions: { hasTouch: true, isMobile: true, viewport: PHONE } });
	await dayOfYear(maxi.page, CHRISTMAS_DAY);
	try {
		const { page } = maxi;
		// A phone whose browser cannot lock the screen to the card's format (an iPhone): the view
		// is turned in CSS instead. Where the lock works (CardViewer.svelte lockToFormat), the
		// screen stays upright in full screen and there is nothing to turn.
		await page.evaluate(() => {
			ScreenOrientation.prototype.lock = () => Promise.reject(new DOMException('no lock here', 'NotSupportedError'));
		});
		const viewer = page.getByTestId('my-card-viewer');
		const stage = viewer.locator('.stage');
		const cover = viewer.getByTestId('my-card-viewer-cover');
		const card = viewer.getByTestId('my-card-viewer-image');
		/** the font size the name was given on a side: smaller than the template's when it is long */
		const nameSize = (svg) => Number(/<text id="dc-fn"[^>]* font-size="([\d.]+)"/.exec(svg)?.[1]);

		await test.step('the design is offered beside the pyramid, its preview stands still', async () => {
			await editMyCard(page);
			await page.getByLabel('Organization (optional)').fill(organization);
			await formTab(page, 'design');
			await expect(page.getByTestId('card-design').getByText('Christmas pyramid (two sides, melody)', { exact: true })).toBeVisible();
			await page.getByTestId('card-design').getByText('Christmas nativity scene (two sides, melody)', { exact: true }).click();
			expect(await svgOf(page.getByTestId('card-design-christmas-nativity'))).toContain('animation:none!important');
			await page.screenshot({ path: test.info().outputPath('nativity-design-picker.png') });
			await page.getByRole('button', { name: 'Update' }).click();
			const mine = page.getByTestId('my-business-card');
			await expect(mine).toBeVisible();
			const svg = await svgOf(mine);
			expect(svg).toContain('@keyframes flicker');
			expect(svg).not.toContain('animation:none');
			// the long name is whole, in a smaller size
			expect(svg).toContain(name);
			expect(nameSize(svg)).toBeLessThan(42);
			expect(nameSize(svg)).toBeGreaterThanOrEqual(21);
			const first = await mine.screenshot();
			await page.waitForTimeout(700);
			expect((await mine.screenshot()).equals(first)).toBe(false);
		});

		await test.step('the whole screen: its own greeting first, then the card, and its own melody', async () => {
			await page.getByTestId('my-business-card-open').click();
			await expect(viewer).toBeVisible();
			await expect(stage).toHaveAttribute('data-side', 'cover');
			await expect(stage).toHaveAttribute('data-turned', 'false');
			const svg = await svgOf(cover);
			expect(svg).toContain('Gesegnete Weihnachten');
			expect(svg).not.toContain('Frohe Weihnachten');
			expect(svg).toContain(name);
			expect(svg).toContain('Holzschnitzerei &amp; Krippenbau Oberammergau GmbH');
			await expect.poll(() => viewer.evaluate((element) => element.getAnimations().length)).toBe(0);
			await page.screenshot({ path: test.info().outputPath('nativity-cover.png') });
			await viewer.getByTestId('my-card-viewer-card').click();
			await expect(stage).toHaveAttribute('data-side', 'card');
			await expect.poll(() => facing(card)).toBe(true);
			await expect.poll(() => viewer.locator('.sides').evaluate((element) => element.getAnimations().length)).toBe(0);
			await page.screenshot({ path: test.info().outputPath('nativity-card.png') });
			const melody = viewer.getByTestId('my-card-viewer-melody');
			await melody.click();
			await expect(melody).toHaveAttribute('aria-pressed', 'true');
			await melody.click();
			await expect(melody).toHaveAttribute('aria-pressed', 'false');
		});

		await test.step('the phone on its side: the view is turned, the card as large as the screen lets it', async () => {
			// the full screen asked for with the lock is left again once the lock failed
			await expect.poll(() => page.evaluate(() => document.fullscreenElement === null)).toBe(true);
			await page.setViewportSize({ width: PHONE.height, height: PHONE.width });
			await expect(stage).toHaveAttribute('data-shown', 'portrait');
			await expect(stage).toHaveAttribute('data-turned', 'true');
			const box = await card.boundingBox();
			// turned, the upright card lies along the screen
			expect(box.width).toBeGreaterThan(box.height);
			expect(box.width).toBeLessThanOrEqual(PHONE.height);
			expect(box.height).toBeLessThanOrEqual(PHONE.width);
			await page.screenshot({ path: test.info().outputPath('nativity-card-phone-on-its-side.png') });
			await page.setViewportSize(PHONE);
			await expect(stage).toHaveAttribute('data-turned', 'false');
		});
	} finally {
		await maxi.close();
	}
});

test('the Christmas designs of the regions: each offered, moving, with its own greeting, and a melody where it has one', async ({ browser }) => {
	test.setTimeout(600000);
	const designs = [
		['christmas-robin', 'Christmas robin (two sides, melody)', 'Merry Christmas', 'tilt'],
		['christmas-pipers', 'Christmas pipers (two sides, melody)', 'Buon Natale', 'swell'],
		['christmas-santons', 'Christmas santons (two sides, melody)', 'Joyeux Noël', 'mill'],
		['christmas-kings', 'Three Kings (two sides, melody)', '¡Feliz Navidad', 'amble'],
		['christmas-koliada', 'Koliada: Russian Christmas (two sides, melody)', 'С Рождеством Христовым!', 'spin']
	];
	const anna = await newPerson(browser, { first: 'Anna', last: 'Wolkenfabrik', city: 'Seiffen' }, { contextOptions: { hasTouch: true, isMobile: true, viewport: PHONE } });
	await dayOfYear(anna.page, CHRISTMAS_DAY);
	try {
		const { page } = anna;
		const viewer = page.getByTestId('my-card-viewer');
		const stage = viewer.locator('.stage');
		const mine = page.getByTestId('my-business-card');
		for (const [id, name, greeting, motion, melodious = true] of designs) {
			await test.step(`${id}: chosen, it moves; the cover greets, the card is behind it, its melody plays`, async () => {
				await editMyCard(page);
				await formTab(page, 'design');
				await page.getByTestId('card-design').getByText(name, { exact: true }).click();
				expect(await svgOf(page.getByTestId(`card-design-${id}`))).toContain('animation:none!important');
				await page.getByRole('button', { name: 'Update' }).click();
				await expect(mine).toBeVisible();
				// what moves in this design and in no other
				await expect.poll(() => svgOf(mine)).toContain(`@keyframes ${motion} `);
				const svg = await svgOf(mine);
				expect(svg).not.toContain('animation:none');
				expect(svg).toContain('Anna Wolkenfabrik');
				const first = await mine.screenshot();
				await page.waitForTimeout(700);
				expect((await mine.screenshot()).equals(first)).toBe(false);

				await page.getByTestId('my-business-card-open').click();
				await expect(viewer).toBeVisible();
				await expect(stage).toHaveAttribute('data-side', 'cover');
				const cover = await svgOf(viewer.getByTestId('my-card-viewer-cover'));
				expect(cover).toContain(greeting);
				expect(cover).toContain('Anna Wolkenfabrik');
				await expect.poll(() => viewer.evaluate((element) => element.getAnimations().length)).toBe(0);
				await page.screenshot({ path: test.info().outputPath(`${id}-cover.png`) });
				await viewer.getByTestId('my-card-viewer-card').click();
				await expect(stage).toHaveAttribute('data-side', 'card');
				await expect.poll(() => facing(viewer.getByTestId('my-card-viewer-image'))).toBe(true);
				await expect.poll(() => viewer.locator('.sides').evaluate((element) => element.getAnimations().length)).toBe(0);
				await page.screenshot({ path: test.info().outputPath(`${id}-card.png`) });
				// a design without a melody would have no button that plays nothing
				const melody = viewer.getByTestId('my-card-viewer-melody');
				await expect(melody).toHaveCount(melodious ? 1 : 0);
				if (melodious) {
					await melody.click();
					await expect(melody).toHaveAttribute('aria-pressed', 'true');
					await melody.click();
					await expect(melody).toHaveAttribute('aria-pressed', 'false');
				}
				await viewer.getByTestId('my-card-viewer-close').click();
				await expect(viewer).toHaveCount(0);
			});
		}
	} finally {
		await anna.close();
	}
});

test('out of season: the Christmas tiles go from the form, the one the card has stays, More designs opens them', async ({ browser }) => {
	test.setTimeout(300000);
	const carl = await newPerson(browser, { first: 'Carl', last: 'Kalender', city: 'Seiffen' });
	try {
		const { page } = carl;
		const picker = page.getByTestId('card-design');
		const tiles = picker.locator('.choice');

		await test.step('in December the Christmas designs are tiles; he takes the pyramid', async () => {
			await dayOfYear(page, CHRISTMAS_DAY);
			await editMyCard(page);
			await formTab(page, 'design');
			await expect(tiles).toHaveCount(10);
			await picker.getByText('Christmas pyramid (two sides, melody)', { exact: true }).click();
			await page.getByRole('button', { name: 'Update' }).click();
			await expect(page.getByTestId('my-business-card')).toBeVisible();
		});

		await test.step('in January: the designs of all year, and his pyramid; More designs opens the collection', async () => {
			await dayOfYear(page, AFTER_CHRISTMAS);
			await editMyCard(page);
			await formTab(page, 'design');
			await expect(tiles).toHaveCount(4);
			await expect(picker.getByRole('radio', { name: /Christmas pyramid/ })).toBeChecked();
			await expect(picker.getByText('Christmas nativity scene (two sides, melody)', { exact: true })).toHaveCount(0);
			// he takes Classic: the pyramid stays a tile until the form is opened again
			await picker.getByText('Classic', { exact: true }).click();
			await expect(tiles).toHaveCount(4);
			await page.getByRole('button', { name: 'Update' }).click();
			await expect(page.getByTestId('my-business-card')).toBeVisible();
			await editMyCard(page);
			await formTab(page, 'design');
			await expect(tiles).toHaveCount(3);
			// font, sound and film folded: the card has none of them
			await expect(page.getByTestId('card-design-more')).not.toHaveAttribute('open', '');
			await page.getByTestId('card-design-more-designs').click();
			const view = page.getByTestId('design-collection');
			await expect(view.getByRole('heading', { level: 2 })).toHaveText('Designs: Christmas', { timeout: 30000 });
			await expect(view.getByTestId('design-collection-design')).toHaveCount(7, { timeout: 30000 });
		});
	} finally {
		await carl.close();
	}
});
