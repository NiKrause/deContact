import { test, expect } from './helpers/policy.js';
import { newPerson } from './helpers/passkeys.js';
import { openCodeOptions } from './helpers/onboarding.js';

// The head of the contact list, the navigation's labels, and the invitation link shared
// together with a picture of the card (#213).
// 1. Without a contact, "Add contact" keeps its words on a phone. With contacts it is its
//    icon alone there, on one line with the heading, still named for a screen reader; on a
//    wider pane it has its words.
// 2. From ten contacts on there is a search. A search that finds nobody says so.
// 3. The search stays in view while the list scrolls under it.
// 4. Every label of the navigation at the bottom is on one line on a phone.
// 5. "Show my code": where the share sheet takes a picture, a button shares the link with a
//    picture of the card. With "Let them ask first" there is no link, and no button.
//    A share sheet that does not open: the app says so, and that the link is copied.

const PHONE = { width: 360, height: 640 };
const TABLET = { width: 600, height: 900 };
const DESKTOP = { width: 1280, height: 800 };
const PEOPLE = [
	['Andy', 'Muster'],
	['Anja', 'Lehmann'],
	['Caroline', 'Schmidt-Polex'],
	['Irina', 'Beispiel'],
	['Kilian', 'Schieri'],
	['Manfred', 'Tintenfass'],
	['Nora', 'Wolkenfabrik'],
	['Otto', 'Stromwerk'],
	['Paula', 'Zahnrad'],
	['Rosa', 'Lichtung']
];

/** the share sheet of a phone: it takes pictures, and notes what it was given */
const shareSheet = (context) =>
	context.addInitScript(() => {
		window.__shared = [];
		Object.defineProperty(navigator, 'canShare', {
			configurable: true,
			value: (data) => Boolean(data?.files?.length) && data.files.every((file) => file.type === 'image/png')
		});
		Object.defineProperty(navigator, 'share', {
			configurable: true,
			value: async (data) => {
				// a share sheet that does not open (the test sets __refuses)
				if (window.__refuses) throw new DOMException('Permission denied', 'NotAllowedError');
				const files = [];
				for (const file of data.files ?? []) {
					const { width, height } = await createImageBitmap(file);
					files.push({ name: file.name, type: file.type, size: file.size, width, height });
				}
				window.__shared.push({ text: data.text, title: data.title, files });
			}
		});
	});

test('Contacts: the head of the list on a phone, a search that finds nobody, and the link shared with the card as a picture', async ({
	browser
}) => {
	test.setTimeout(300000);
	const alice = await newPerson(browser, { first: 'Alice', last: 'Wolkenfabrik', city: 'Musterstadt' }, { setup: shareSheet });
	const { page } = alice;
	const add = page.getByRole('button', { name: 'Add contact' });
	const heading = page.getByRole('heading', { name: 'Contacts' });
	const rows = page.getByTestId('contact-row');
	const search = page.getByRole('searchbox', { name: 'Search contacts' });
	try {
		await test.step('no contact yet: "Add contact" in words, also on a phone', async () => {
			await page.setViewportSize(PHONE);
			await page.getByRole('link', { name: 'Contacts' }).click();
			await expect(page.getByTestId('contacts-empty')).toBeVisible();
			await expect(add).toContainText('Add contact');
			expect((await add.boundingBox()).width).toBeGreaterThan(100);
		});

		await test.step('ten contacts, added by hand', async () => {
			await page.setViewportSize(DESKTOP);
			for (const [first, last] of PEOPLE) {
				await add.click();
				await page.getByPlaceholder('Enter firstname...').fill(first);
				await page.getByPlaceholder('Enter lastname...').fill(last);
				await page.getByRole('button', { name: 'Save', exact: true }).click();
				await expect(rows.filter({ hasText: last })).toBeVisible();
				// the form closes once the card is written
				await expect(page.getByTestId('contacts-choose')).toBeVisible();
			}
			await expect(rows).toHaveCount(PEOPLE.length);
		});

		await test.step('a phone: the icon alone, on one line with the heading; a wider pane: its words', async () => {
			await page.setViewportSize(PHONE);
			const button = await add.boundingBox();
			const title = await heading.boundingBox();
			// 44 px, a square a thumb finds
			expect(Math.round(button.width)).toBe(44);
			expect(Math.round(button.height)).toBe(44);
			expect(Math.abs(button.y + button.height / 2 - (title.y + title.height / 2))).toBeLessThan(6);
			// its words are still there for a screen reader, and as a tooltip for a mouse
			await expect(add).toHaveAttribute('title', 'Add contact');
			const words = await add.locator('.label').boundingBox();
			expect(words.width).toBeLessThanOrEqual(1);
			await page.setViewportSize(TABLET);
			expect((await add.boundingBox()).width).toBeGreaterThan(100);
		});

		await test.step('a search that finds nobody says so', async () => {
			await page.setViewportSize(PHONE);
			await search.fill('zzz');
			await expect(page.getByTestId('contacts-no-match')).toHaveText('No contact matches “zzz”.');
			await expect(rows).toHaveCount(0);
			await search.fill('stromwerk');
			await expect(rows).toHaveText([/Otto Stromwerk/]);
			await expect(page.getByTestId('contacts-no-match')).toHaveCount(0);
			await search.fill('');
			await expect(rows).toHaveCount(PEOPLE.length);
		});

		await test.step('the search stays in view while the list scrolls under it', async () => {
			await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
			await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(100);
			const box = await search.boundingBox();
			// right under the header, 48 px high
			expect(box.y).toBeGreaterThanOrEqual(48);
			expect(box.y).toBeLessThan(72);
			// the first contact went under it
			expect((await rows.first().boundingBox()).y).toBeLessThan(48);
			await page.evaluate(() => window.scrollTo(0, 0));
		});

		await test.step('the navigation at the bottom: every label on one line', async () => {
			const labels = page.getByTestId('main-nav').locator('a .label');
			await expect(labels).toHaveText(['Exchange', 'Contacts', 'My business card', 'Settings']);
			for (const label of await labels.all()) expect((await label.boundingBox()).height, await label.textContent()).toBeLessThan(20);
		});

		await test.step('Show my code on a computer: a click copies the link, a button shares it with a picture of the card', async () => {
			await page.setViewportSize(DESKTOP);
			await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
			await page.getByRole('link', { name: 'Exchange' }).click();
			await page.getByRole('button', { name: 'Show my code' }).click();
			// the share sheet of a Mac takes the picture too, but its "Copy" drops the sentence and
			// the link: a click on the code copies the link, the share sheet is a button of its own
			const code = page.getByRole('button', { name: 'Tap the code to copy the link' });
			const withPicture = page.getByRole('button', { name: 'Share with a picture of the card' });
			await expect(page.getByText('Not in the same room? Tap the code to copy the link, and send it by messenger or e-mail.')).toBeVisible();
			await expect(withPicture).toBeVisible();
			await code.click();
			await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toContain('invite/#/onboarding/did:key:');
			const copied = await page.evaluate(() => navigator.clipboard.readText());
			expect(await page.evaluate(() => window.__shared.length)).toBe(0);
			await expect(page.getByRole('dialog', { name: 'Share your contact' })).toBeHidden();
			await page.getByRole('button', { name: 'Show my code' }).click();
			await withPicture.click();
			await expect.poll(() => page.evaluate(() => window.__shared.length)).toBe(1);
			const [shared] = await page.evaluate(() => window.__shared);
			// a sentence that says whose card it is, then the link, over the page of an invitation:
			// a messenger's preview of it says what it is (lib/seo.js)
			const [words, link, ...more] = shared.text.split('\n');
			expect(words).toBe('Here is my business card (Alice Wolkenfabrik). Open the link to look at it. If you like, send me yours back.');
			expect(more).toEqual([]);
			expect(link.startsWith(`${process.env.PAGE_URL}invite/#/onboarding/did:key:`)).toBe(true);
			expect(link).toMatch(/#\/onboarding\/did:key:[^?]+\?onBoardingToken=[^&]+&peer=[^&]+&k=[A-Za-z0-9_-]{22}&v=2$/);
			expect(shared.title).toBe('Business card of Alice Wolkenfabrik');
			expect(shared.files).toHaveLength(1);
			expect(shared.files[0].type).toBe('image/png');
			expect(shared.files[0].name).toMatch(/\.png$/);
			expect(shared.files[0].size).toBeGreaterThan(2000);
			// sharp in a chat, and not a whole mail at its actual size: the longer side 1080 pixels
			expect(Math.max(shared.files[0].width, shared.files[0].height)).toBe(1080);
			// the link copied first is the link of a fresh code, as the click's was
			expect(new URL(link).hash.split('?')[0]).toBe(new URL(copied).hash.split('?')[0]);
			// the share sheet does not open: a click that did nothing would leave the person guessing,
			// and the link they paste goes without the picture. The app says both
			await page.evaluate(() => (window.__refuses = true));
			await withPicture.click();
			// under the code: the dialog covers the app's notices
			const problem = page.getByTestId('qr-share-problem');
			await expect(problem).toHaveText('The share sheet did not open. The link is copied: paste it into your messenger. It goes without the picture of your card.');
			await expect(problem).toBeInViewport();
			expect(await page.evaluate(() => window.__shared.length)).toBe(1);
			expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(link);
			await expect(withPicture).toBeEnabled();
			// the next one that goes through takes the words away
			await page.evaluate(() => (window.__refuses = false));
			await withPicture.click();
			await expect.poll(() => page.evaluate(() => window.__shared.length)).toBe(2);
			await expect(problem).toHaveCount(0);
			// a contact address is no link to share with a picture: a tap copies it
			await openCodeOptions(page);
			await page.getByText('Let them ask first', { exact: true }).click();
			await expect(withPicture).toHaveCount(0);
			await expect(page.getByRole('button', { name: 'Tap the code to copy it as text, e.g. for a messenger' })).toBeVisible();
		});
	} finally {
		await alice.close();
	}
});

test('Show my code on a phone: a tap on the code opens the share sheet with a picture of the card', async ({ browser }) => {
	test.setTimeout(180000);
	const bob = await newPerson(
		browser,
		{ first: 'Bob', last: 'Zahnrad', city: 'Musterstadt' },
		{ setup: shareSheet, contextOptions: { hasTouch: true, isMobile: true, viewport: PHONE } }
	);
	const { page } = bob;
	try {
		await page.getByRole('link', { name: 'Exchange' }).tap();
		// on a phone the start screen's buttons come in with a touch
		await page.getByTestId('exchange').tap({ position: { x: 8, y: 8 } });
		await expect(page.getByTestId('exchange-controls')).toHaveAttribute('data-shown', 'true');
		await page.getByRole('button', { name: 'Show my code' }).tap();
		await expect(page.getByText('Not in the same room? Tap the code to send the link with a picture of your card', { exact: false })).toBeVisible();
		// on a phone the tap is the share sheet: no second button for it
		await expect(page.getByRole('button', { name: 'Share with a picture of the card' })).toHaveCount(0);
		await page.getByRole('button', { name: 'Tap the code to share the link' }).tap();
		await expect.poll(() => page.evaluate(() => window.__shared.length)).toBe(1);
		const [shared] = await page.evaluate(() => window.__shared);
		expect(shared.text).toContain('Here is my business card (Bob Zahnrad).');
		expect(shared.files).toHaveLength(1);
		expect(Math.max(shared.files[0].width, shared.files[0].height)).toBe(1080);
	} finally {
		await bob.close();
	}
});
