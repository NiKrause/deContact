import { test, expect } from './helpers/policy.js';
import { editMyCard, formTab, newPerson } from './helpers/passkeys.js';
import { finger } from './helpers/touch.js';
import { DEVICES, size } from './helpers/devices.js';

// Where things are at each device of #110 (helpers/devices.js):
// - a phone (the closed Fold, the A57): the navigation at the bottom, the places the
//   screen's width with a 16 px gutter, Contacts and Settings one pane at a time;
// - the open Fold (wide like a tablet, held like a phone): the navigation at the bottom,
//   under the thumbs; Exchange and My card a column in the middle; Contacts the list and the
//   contact's page side by side, Settings its list and a section; Exchange's two buttons at
//   the bottom;
// - a desktop: the rail on the left, a column beside it, Contacts and Settings in two panes.

/** one of the four places, once the navigation marks it and its layout is there */
async function openPlace(page, name) {
	await page.getByRole('link', { name }).click();
	await expect(page.getByRole('link', { name })).toHaveAttribute('aria-current', 'page');
	await page.waitForTimeout(200);
}

const kind = (device) =>
	device.width >= 1056 ? 'desktop' : device.width >= 840 ? 'fold' : 'phone';

test('the places at every device width: navigation, column, and Contacts and Settings in panes', async ({
	browser
}) => {
	test.setTimeout(240000);
	const alice = await newPerson(browser, {
		first: 'Alice',
		last: 'Wolkenfabrik',
		city: 'Musterstadt'
	});
	const { page } = alice;
	try {
		await page.getByRole('link', { name: 'Contacts' }).click();
		await page.getByRole('button', { name: 'Add contact' }).click();
		await page.getByPlaceholder('Enter firstname...').fill('Bob');
		await page.getByPlaceholder('Enter lastname...').fill('Stromwerk');
		await page.getByRole('button', { name: 'Save', exact: true }).click();
		await page.getByTestId('contact-row').filter({ hasText: 'Stromwerk' }).click();

		for (const device of DEVICES) {
			await page.setViewportSize(size(device));
			await page.waitForTimeout(300);
			const what = `${device.name} (${device.width} px)`;
			const nav = await page.getByTestId('main-nav').boundingBox();
			if (kind(device) === 'desktop') {
				expect(nav.x, `${what}: the rail on the left`).toBe(0);
				expect(nav.height, `${what}: the rail runs down`).toBeGreaterThan(nav.width);
			} else {
				expect(nav.y + nav.height, `${what}: the navigation at the bottom`).toBeGreaterThanOrEqual(
					device.height - 2
				);
				expect(nav.width, `${what}: across the screen`).toBe(device.width);
			}

			// Contacts: two panes from the open Fold on; the navigation's Contacts is the list, so
			// Bob is opened from it again
			await openPlace(page, 'Contacts');
			const list = page.getByTestId('contacts-list-pane');
			const pane = page.getByTestId('contacts-contact-pane');
			await page.getByTestId('contact-row').filter({ hasText: 'Stromwerk' }).click();
			await expect(pane).toBeVisible();
			if (kind(device) === 'phone') {
				await expect(list, `${what}: one pane`).toBeHidden();
			} else {
				await expect(list, `${what}: the list beside the page`).toBeVisible();
				const left = await list.boundingBox();
				const right = await pane.boundingBox();
				expect(left.x + left.width, `${what}: side by side`).toBeLessThanOrEqual(right.x);
			}

			// Settings: its list, or the list and a section side by side from the open Fold on
			await openPlace(page, 'Settings');
			const settingsList = page.getByTestId('settings-list-pane');
			const section = page.getByTestId('settings-section');
			await expect(settingsList, `${what}: the list of Settings`).toBeVisible();
			if (kind(device) === 'phone') {
				await expect(section, `${what}: the list alone`).toBeHidden();
				const place = await page.locator('main.place').boundingBox();
				expect(Math.round(place.x), `${what}, Settings: 16 px from the edge`).toBe(16);
			} else {
				await expect(section, `${what}: a section beside the list`).toHaveAttribute('data-section', 'appearance');
				const left = await settingsList.boundingBox();
				const right = await section.boundingBox();
				expect(left.x + left.width, `${what}: side by side`).toBeLessThanOrEqual(right.x);
			}
			const settingsInfo = await page.getByTestId('app-info').boundingBox();
			const settingsPlace = await page.locator('main.place').boundingBox();
			expect(Math.round(settingsInfo.x), `${what}, Settings: the version line flush with the place`).toBe(
				Math.round(settingsPlace.x)
			);

			// the other places: a column, in the middle of the open Fold
			for (const name of ['Exchange', 'My business card']) {
				await openPlace(page, name);
				const place = await page.locator('main.place').boundingBox();
				if (kind(device) === 'phone') {
					expect(Math.round(place.x), `${what}, ${name}: 16 px from the edge`).toBe(16);
				} else if (kind(device) === 'fold') {
					expect(place.width, `${what}, ${name}: a column`).toBeLessThanOrEqual(704);
					expect(
						Math.abs(place.x + place.width / 2 - device.width / 2),
						`${what}, ${name}: in the middle`
					).toBeLessThanOrEqual(2);
				} else {
					expect(place.width, `${what}, ${name}: a column`).toBeLessThanOrEqual(992);
				}
				// the version line and the legal links are in Settings only
				await expect(page.getByTestId('app-info'), `${what}, ${name}: no version line`).toHaveCount(0);
			}

			// Exchange: the two buttons at the bottom, under the thumb, on the phone and the Fold
			await openPlace(page, 'Exchange');
			const show = await page.getByRole('button', { name: 'Show my code' }).boundingBox();
			if (kind(device) !== 'desktop') {
				expect(show.y, `${what}: Show my code in the lower half`).toBeGreaterThan(
					device.height / 2
				);
				expect(show.y + show.height, `${what}: above the navigation`).toBeLessThanOrEqual(nav.y);
			}
		}
	} finally {
		await alice.close();
	}
});

test('a touch screen: fields have 16 px text, so iOS Safari does not zoom into the form', async ({
	browser
}) => {
	// iOS Safari zooms into a field with smaller text as it gets the focus, and stays zoomed:
	// the invitation form then reached past the screen's edge, the header's peers with it
	const context = await browser.newContext({
		viewport: { width: 390, height: 844 },
		hasTouch: true,
		isMobile: true
	});
	try {
		const page = await context.newPage();
		await page.goto(
			'./#/onboarding/did:key:z6MkhaXgBZDvotDkL5257faiztiGiC2QtKLGpbnnEGta2doK?onBoardingToken=none'
		);
		// the form opens when asked for: "Fill in my card", while the inviter's is on its way
		await page.getByTestId('onboarding-start-form').click();
		const email = page.locator('#onboarding-email');
		await expect(email).toBeVisible();
		const fontSize = await email.evaluate((input) => parseFloat(getComputedStyle(input).fontSize));
		expect(fontSize).toBeGreaterThanOrEqual(16);
		const width = await page.evaluate(() => document.documentElement.scrollWidth);
		expect(width, 'nothing reaches past the screen').toBeLessThanOrEqual(390);
	} finally {
		await context.close();
	}
});

test('the start screen on an upright phone: a landscape card is turned, in the middle and whole', async ({ browser }) => {
	test.setTimeout(180000);
	// a touch screen held upright: the card's only format is landscape, so it is laid on its side
	const alice = await newPerson(
		browser,
		{ first: 'Alice', last: 'Wolkenfabrik', city: 'Musterstadt' },
		{ contextOptions: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } }
	);
	const { page } = alice;
	try {
		await page.getByRole('link', { name: 'Exchange' }).click();
		const stage = page.getByTestId('exchange-card-stage');
		await expect(stage).toHaveAttribute('data-turned', 'true');
		await page.waitForTimeout(300);
		const room = await stage.boundingBox();
		const box = await page.getByTestId('exchange-card').boundingBox();
		// turned, it is taller than wide; inside the room, as tall or as wide as it, in its middle
		expect(box.height).toBeGreaterThan(box.width);
		expect(box.x).toBeGreaterThanOrEqual(room.x - 1);
		expect(box.x + box.width).toBeLessThanOrEqual(room.x + room.width + 1);
		expect(box.y).toBeGreaterThanOrEqual(room.y - 1);
		expect(box.y + box.height).toBeLessThanOrEqual(room.y + room.height + 1);
		expect(Math.max(box.width / room.width, box.height / room.height)).toBeGreaterThan(0.97);
		expect(Math.abs(box.x + box.width / 2 - (room.x + room.width / 2))).toBeLessThan(2);
		expect(Math.abs(box.y + box.height / 2 - (room.y + room.height / 2))).toBeLessThan(2);
		const width = await page.evaluate(() => document.documentElement.scrollWidth);
		expect(width, 'nothing reaches past the screen').toBeLessThanOrEqual(390);
	} finally {
		await alice.close?.();
	}
});

test('the start screen on a phone: a finger swipes through the business cards, and the card goes with it', async ({ browser }) => {
	test.setTimeout(240000);
	const alice = await newPerson(
		browser,
		{ first: 'Alice', last: 'Wolkenfabrik', city: 'Musterstadt' },
		{ contextOptions: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } }
	);
	const { page } = alice;
	try {
		// a second business card
		await editMyCard(page);
		await page.getByLabel('Organization (optional)').fill('Wolkenfabrik GmbH');
		await formTab(page, 'cards');
		await page.getByTestId('add-business-card').click();
		const second = page.getByTestId('business-card');
		await second.getByLabel('Name of this card (only you see it)').fill('Le Space');
		await second.getByLabel('Organization (optional)').first().fill('Le Space UG');
		await page.getByRole('button', { name: 'Update' }).click();
		await expect(page.getByTestId('my-other-cards')).toHaveText('Other business cards: Le Space');

		await page.getByRole('link', { name: 'Exchange' }).click();
		const card = page.getByTestId('exchange-card');
		const controls = page.getByTestId('exchange-controls');
		const which = page.getByTestId('card-shown');
		await expect(card).toBeVisible();
		// the screen is the card's: the controls are out
		await expect(controls).toHaveAttribute('data-shown', 'false', { timeout: 30000 });
		const shown = async () => decodeURIComponent((await card.getAttribute('src')).replace('data:image/svg+xml;charset=utf-8,', ''));
		/** how far the card stands to the side of its place, in px */
		const aside = async () => Math.round(Number.parseFloat((await card.evaluate((img) => getComputedStyle(img).translate)).split(' ')[0]) || 0);
		const box = await card.boundingBox();
		const middle = box.y + box.height / 2;
		const hand = await finger(page);

		await test.step('the finger moves to the side: the card goes with it, and it is still the first one', async () => {
			await hand.down({ x: 300, y: middle });
			await hand.move({ x: 180, y: middle + 15 });
			// the browser hands the page a move of the finger with its next frame: read at once,
			// the card may still stand where the move before left it
			await expect.poll(aside).toBe(-120);
			await expect(which).toHaveText('Wolkenfabrik GmbH · 1 of 2');
		});

		await test.step('it lifts: the next card comes in, the controls with it, and stands in its place', async () => {
			await hand.up();
			await expect(which).toHaveText('Le Space · 2 of 2');
			await expect.poll(shown).toContain('Le Space UG');
			await expect(controls).toHaveAttribute('data-shown', 'true');
			await expect.poll(aside).toBe(0);
			await expect.poll(() => card.evaluate((img) => img.getAnimations().length)).toBe(0);
		});

		await test.step('with the controls in, the card is still large, and the two buttons stand right above the navigation', async () => {
			// a phone, then the open Fold: the same screen
			for (const viewport of [{ width: 390, height: 844 }, { width: 884, height: 905 }]) {
				await page.setViewportSize(viewport);
				// a touch on them, here on the card's name, keeps them in. `tap` waits until the name
				// stands still: right after the size changed it is on its way to its new place, and a
				// touch aimed at where it was hits the dot under it, which keeps the focus and with
				// it the controls
				await which.tap();
				await expect(controls).toHaveAttribute('data-shown', 'true');
				const navigation = await page.getByTestId('main-nav').boundingBox();
				await expect
					.poll(async () => {
						const buttons = await controls.getByRole('button', { name: 'Show my code' }).boundingBox();
						return Math.round(navigation.y - (buttons.y + buttons.height));
					}, 'the room between the buttons and the navigation, in px')
					.toBeLessThanOrEqual(24);
				// the card above the controls: more than a third of the screen's height
				await expect
					.poll(async () => (await card.boundingBox()).height / viewport.height, 'the part of the screen the card takes')
					.toBeGreaterThan(0.36);
				const shownCard = await card.boundingBox();
				expect(shownCard.y + shownCard.height, 'the card ends above the controls').toBeLessThanOrEqual((await controls.boundingBox()).y + 1);
				// the last of the controls are the two buttons: nothing stands under them
				const paste = await controls.getByRole('button', { name: 'Paste a copied code instead' }).boundingBox();
				expect(paste.y, 'the link to paste a code is above the buttons').toBeLessThan((await controls.getByRole('button', { name: 'Scan a code' }).boundingBox()).y);
				expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight), 'the page does not scroll').toBeLessThanOrEqual(0);
				expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 'nothing reaches past the screen').toBeLessThanOrEqual(0);
			}
			await page.setViewportSize({ width: 390, height: 844 });
		});

		await test.step('a swipe the other way, begun low on the screen where the controls come in: the card before', async () => {
			await expect(controls).toHaveAttribute('data-shown', 'false', { timeout: 30000 });
			const low = box.y + box.height - 24;
			await hand.swipe({ x: 90, y: low }, { x: 300, y: low - 40 });
			await expect(which).toHaveText('Wolkenfabrik GmbH · 1 of 2');
			await expect.poll(shown).toContain('Wolkenfabrik GmbH');
		});

		await test.step('let go after a short way, the card goes back; up and down is no swipe', async () => {
			await expect(controls).toHaveAttribute('data-shown', 'false', { timeout: 30000 });
			await hand.down({ x: 300, y: middle });
			await hand.move({ x: 270, y: middle });
			await expect.poll(aside).toBe(-30);
			await hand.up();
			await expect.poll(aside).toBe(0);
			await hand.swipe({ x: 200, y: middle }, { x: 190, y: middle + 150 });
			await expect.poll(aside).toBe(0);
			await expect(which).toHaveText('Wolkenfabrik GmbH · 1 of 2');
		});
	} finally {
		await alice.close?.();
	}
});

test('the start screen: our business card fills the room, the controls come in on the mouse and go again', async ({
	browser
}) => {
	test.setTimeout(180000);
	const alice = await newPerson(browser, { first: 'Alice', last: 'Wolkenfabrik', city: 'Musterstadt' });
	const { page } = alice;
	try {
		await page.getByRole('link', { name: 'Exchange' }).click();
		const stage = page.getByTestId('exchange-card-stage');
		const card = page.getByTestId('exchange-card');
		const controls = page.getByTestId('exchange-controls');
		await expect(card).toBeVisible();
		await page.mouse.move(1, 1);
		await expect(controls).toHaveAttribute('data-shown', 'false', { timeout: 10000 });
		for (const viewport of [{ width: 390, height: 844 }, { width: 1280, height: 800 }]) {
			await page.setViewportSize(viewport);
			await page.waitForTimeout(300);
			const room = await stage.boundingBox();
			const box = await card.boundingBox();
			// inside the room, and as wide or as tall as it
			expect(box.x).toBeGreaterThanOrEqual(room.x - 1);
			expect(box.x + box.width).toBeLessThanOrEqual(room.x + room.width + 1);
			expect(box.y + box.height).toBeLessThanOrEqual(room.y + room.height + 1);
			expect(Math.max(box.width / room.width, box.height / room.height)).toBeGreaterThan(0.97);
			// the navigation stays
			await expect(page.getByRole('link', { name: 'Contacts' })).toBeVisible();
			// a monitor is not turned in the hand: the card is never laid on its side
			await expect(stage).toHaveAttribute('data-turned', 'false');
		}
		// the mouse over the card brings them in, leaving takes them out again. Hidden, they
		// lie over the card's lower part: the mouse goes to its upper corner
		await card.hover({ position: { x: 24, y: 24 } });
		await expect(controls).toHaveAttribute('data-shown', 'true');
		// while they are in, the card stands whole above them
		await expect
			.poll(async () => {
				const shown = await card.boundingBox();
				const under = await controls.boundingBox();
				return shown.y + shown.height - under.y;
			})
			.toBeLessThanOrEqual(1);
		await page.mouse.move(1, 1);
		await expect(controls).toHaveAttribute('data-shown', 'false', { timeout: 5000 });
		// a wide monitor: the card large and in the middle over its controls, no gap between
		// them, and on a tall one the block in the middle of the screen below the header
		for (const viewport of [{ width: 1920, height: 1080 }, { width: 2560, height: 1440 }]) {
			await page.setViewportSize(viewport);
			await page.waitForTimeout(300);
			const what = `${viewport.width} × ${viewport.height}`;
			const hidden = await card.boundingBox();
			await card.hover({ position: { x: 24, y: 24 } });
			await expect(controls).toHaveAttribute('data-shown', 'true');
			await page.waitForTimeout(400);
			const shown = await card.boundingBox();
			const under = await controls.boundingBox();
			const header = await page.locator('header').first().boundingBox();
			expect(shown.width, `${what}: the card wider than the column of 40rem`).toBeGreaterThan(640);
			expect(under.width, `${what}: the controls a column of 40rem`).toBeLessThanOrEqual(641);
			expect(Math.abs(shown.x + shown.width / 2 - (under.x + under.width / 2)), `${what}: the card over the middle of its controls`).toBeLessThanOrEqual(2);
			expect(under.y - (shown.y + shown.height), `${what}: no gap between the card and its controls`).toBeLessThanOrEqual(24);
			expect(under.y - (shown.y + shown.height), `${what}: the card whole above its controls`).toBeGreaterThanOrEqual(-1);
			// where the card has more height than its width needs (2560 × 1440): as much room
			// above the block as below it; else it takes the room down to the bottom margin
			if (viewport.height >= 1440) {
				const above = shown.y - (header.y + header.height);
				const below = viewport.height - (under.y + under.height);
				expect(Math.abs(above - below), `${what}: as much room above as below`).toBeLessThanOrEqual(4);
			}
			// the card stays where it is while the controls come in and go
			expect(Math.abs(hidden.y - shown.y), `${what}: the card does not move`).toBeLessThanOrEqual(1);
			await page.mouse.move(1, 1);
			await expect(controls).toHaveAttribute('data-shown', 'false', { timeout: 5000 });
		}
		await page.setViewportSize({ width: 1280, height: 800 });
		// a button is one click away, hidden or not
		await page.getByRole('button', { name: 'Show my code' }).click();
		await expect(page.locator('img.qrcode')).toBeVisible({ timeout: 60000 });
	} finally {
		await alice.close?.();
		await page.context().close();
	}
});
