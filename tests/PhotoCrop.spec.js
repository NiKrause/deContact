import { test, expect } from './helpers/policy.js';
import { editMyCard, newPerson, showProfile } from './helpers/passkeys.js';
import { checkEveryWidth } from './helpers/axe.js';
import { DEVICES, size } from './helpers/devices.js';
import { usePhoto } from './helpers/portrait.js';

// The photo on My card is a button (MyCard.svelte), and a new photo opens in the crop dialog
// (PhotoCrop.svelte), where its section is chosen. The test image has two halves, red on the
// left and blue on the right, so the photo's colour says which section was taken.
// 1. No photo yet: a tap on the initials chooses one. The dialog shows it under a round
//    section; axe finds nothing at any width, and on the narrowest phone it fits. The slider
//    zooms in, the arrow keys move the image to its right edge; Use photo saves the card at
//    once, without the form: blue.
// 2. With a photo, a tap opens a menu. Change photo: the mouse wheel zooms in, a drag moves
//    the image to its left edge: red. Cancel keeps the photo as it was.
//    A long line under the name wraps beside the photo: on every device it keeps its size
//    and its place.
// 3. Remove photo: the initials again, the card saved without a photo.
// 4. Under Edit, Choose photo opens the same dialog; Use photo puts it into the form, and
//    Update saves it.

const alice = { first: 'Alice', last: 'Wolkenfabrik', city: 'Musterstadt' };

test('a tap on the photo on My card chooses one, its section, and saves it at once', async ({ browser }) => {
	test.setTimeout(300000);
	const person = await newPerson(browser, alice);
	const { page } = person;
	try {
		const image = await twoHalves(page);
		const dialog = page.getByTestId('photo-crop');
		const zoom = dialog.getByRole('slider', { name: 'Zoom' });
		await page.getByRole('link', { name: 'My business card' }).click();
		// the photo is on the profile side of My business card
		await showProfile(page);
		await expect(page.getByTestId('my-card')).toBeVisible();

		await test.step('no photo yet: a tap on the initials chooses one; the dialog shows it', async () => {
			await expect(page.locator('.bx--toast-notification')).toHaveCount(0, { timeout: 10000 });
			await page.screenshot({ path: test.info().outputPath('my-card-initials.png') });
			const chooser = page.waitForEvent('filechooser');
			await page.getByRole('button', { name: 'Add a photo' }).click();
			await (await chooser).setFiles({ name: 'halves.png', mimeType: 'image/png', buffer: Buffer.from(image) });
			await expect(dialog.getByRole('heading', { name: 'Choose the section' })).toBeVisible();
			await expect(dialog.getByRole('button', { name: 'Use photo' })).toBeEnabled();
			await expect(dialog.locator('.stage img')).toHaveAttribute('src', /^data:image\/jpeg;base64,/);
		});

		await test.step('axe finds nothing at any width; on the narrowest phone the dialog fits', async () => {
			await checkEveryWidth(page, 'the crop dialog');
			// at every width the hint, the section, the slider and the buttons show without scrolling
			for (const device of DEVICES) {
				await page.setViewportSize(size(device));
				await page.waitForTimeout(300);
				const body = dialog.locator('.bx--modal-content');
				expect(await body.evaluate((element) => element.scrollHeight - element.clientHeight), `${device.width} px`).toBeLessThanOrEqual(1);
				await expect(dialog.getByRole('button', { name: 'Use photo' })).toBeInViewport();
			}
			await page.setViewportSize(size(DEVICES[0]));
			await page.waitForTimeout(300);
			for (const part of [page.getByTestId('photo-crop-stage'), dialog.getByRole('button', { name: 'Use photo' })]) {
				const box = await part.boundingBox();
				expect(box.x).toBeGreaterThanOrEqual(0);
				expect(box.x + box.width).toBeLessThanOrEqual(DEVICES[0].width);
				expect(box.y + box.height).toBeLessThanOrEqual(DEVICES[0].height);
			}
			expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(DEVICES[0].width);
			await page.screenshot({ path: test.info().outputPath('crop-dialog-phone.png') });
			await page.setViewportSize(size(DEVICES.at(-1)));
			await page.waitForTimeout(300);
		});

		await test.step('the slider zooms in, the arrow keys move the image to its right edge; Use photo saves it', async () => {
			await zoom.focus();
			for (let i = 0; i < 10; i++) await zoom.press('ArrowRight');
			await expect(zoom).toHaveAttribute('aria-valuenow', '2');
			const stage = page.getByRole('application', { name: 'Section of the photo' });
			await stage.focus();
			for (let i = 0; i < 30; i++) await stage.press('Shift+ArrowLeft');
			await page.screenshot({ path: test.info().outputPath('crop-dialog-right-edge.png') });
			await dialog.getByRole('button', { name: 'Use photo' }).click();
			await expect(dialog).toHaveCount(0);
			await expect.poll(() => ownPhotoColours(page), { timeout: 30000 }).toEqual(['blue', 'blue', 'blue']);
			// saved from My card itself: no form on the way
			await expect(page.getByTestId('my-card-photo')).toBeVisible();
			await expect(page.getByTestId('card-form')).toHaveCount(0);
			expect(await ownPhoto(page)).toMatch(/^data:image\/webp;base64,/);
		});

		await test.step('My card with the photo: axe finds nothing at any width', async () => {
			await expect(page.locator('.bx--toast-notification')).toHaveCount(0, { timeout: 10000 });
			await checkEveryWidth(page, 'My card with a photo');
			await page.getByRole('button', { name: 'Your photo: change or remove it' }).click();
			await expect(page.getByRole('menuitem', { name: 'Remove photo' })).toBeVisible();
			await page.screenshot({ path: test.info().outputPath('my-card-photo-menu.png') });
			await page.keyboard.press('Escape');
			await expect(page.getByRole('menuitem', { name: 'Remove photo' })).toHaveCount(0);
		});

		await test.step('a long line under the name wraps beside the photo: the photo keeps its size and place at every width', async () => {
			await page.evaluate(async () => {
				const me = window.orbitdb.identity.id;
				const own = (await window.mydb.all()).map((record) => record.value).find((card) => card.owner === me && card.own);
				await window.mydb.put({ ...own, title: 'Managing director', organization: 'Wolkenfabrik Gesellschaft mit beschränkter Haftung' });
			});
			const head = page.getByTestId('my-card').locator('header.who');
			await expect(head.locator('.sub')).toContainText('Wolkenfabrik Gesellschaft');
			for (const device of DEVICES) {
				await page.setViewportSize(size(device));
				const [who, photo, name] = await Promise.all([head, head.getByTestId('my-card-photo'), head.getByTestId('my-card-name')].map((it) => it.boundingBox()));
				expect(photo.width, device.name).toBe(96);
				expect(photo.x, device.name).toBeGreaterThanOrEqual(who.x);
				expect(name.x, device.name).toBeGreaterThanOrEqual(photo.x + photo.width);
			}
			await page.setViewportSize(size(DEVICES[0]));
			await page.screenshot({ path: test.info().outputPath('my-card-photo-long-line-fold-closed.png') });
		});

		await test.step('with a photo a tap opens a menu: Change photo, the wheel zooms, a drag takes the left edge', async () => {
			await page.getByRole('button', { name: 'Your photo: change or remove it' }).click();
			const chooser = page.waitForEvent('filechooser');
			await page.getByRole('menuitem', { name: 'Change photo' }).click();
			await (await chooser).setFiles({ name: 'halves.png', mimeType: 'image/png', buffer: Buffer.from(image) });
			await expect(dialog.getByRole('button', { name: 'Use photo' })).toBeEnabled();
			// the dialog at rest, where the wheel and the drag happen
			await page.waitForTimeout(500);
			const box = await page.getByTestId('photo-crop-stage').boundingBox();
			const middle = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
			await page.mouse.move(middle.x, middle.y);
			await page.mouse.wheel(0, -200);
			await expect.poll(async () => Number(await zoom.getAttribute('aria-valuenow'))).toBeGreaterThan(1.5);
			await page.mouse.down();
			await page.mouse.move(middle.x + box.width, middle.y, { steps: 10 });
			await page.mouse.up();
			await dialog.getByRole('button', { name: 'Use photo' }).click();
			await expect(dialog).toHaveCount(0);
			await expect.poll(() => ownPhotoColours(page), { timeout: 30000 }).toEqual(['red', 'red', 'red']);
		});

		await test.step('Cancel keeps the photo as it was', async () => {
			const before = await ownPhoto(page);
			await page.getByRole('button', { name: 'Your photo: change or remove it' }).click();
			const chooser = page.waitForEvent('filechooser');
			await page.getByRole('menuitem', { name: 'Change photo' }).click();
			await (await chooser).setFiles({ name: 'halves.png', mimeType: 'image/png', buffer: Buffer.from(image) });
			await expect(dialog.getByRole('button', { name: 'Use photo' })).toBeEnabled();
			await dialog.getByRole('button', { name: 'Cancel' }).click();
			await expect(dialog).toHaveCount(0);
			await page.waitForTimeout(1000);
			expect(await ownPhoto(page)).toBe(before);
		});

		await test.step('Remove photo: the initials again, the card saved without it', async () => {
			await page.getByRole('button', { name: 'Your photo: change or remove it' }).click();
			await page.getByRole('menuitem', { name: 'Remove photo' }).click();
			await expect(page.getByRole('button', { name: 'Add a photo' })).toBeVisible();
			await expect(page.getByTestId('my-card-photo')).toHaveCount(0);
			await expect.poll(() => ownPhoto(page), { timeout: 30000 }).toBeUndefined();
		});

		await test.step('under Edit, Choose photo opens the same dialog; Update saves its section', async () => {
			await editMyCard(page);
			const chooser = page.waitForEvent('filechooser');
			await page.getByRole('button', { name: 'Choose photo' }).click();
			await (await chooser).setFiles({ name: 'halves.png', mimeType: 'image/png', buffer: Buffer.from(image) });
			const stage = page.getByRole('application', { name: 'Section of the photo' });
			await expect(dialog.getByRole('button', { name: 'Use photo' })).toBeEnabled();
			await stage.focus();
			for (let i = 0; i < 10; i++) await stage.press('+');
			for (let i = 0; i < 30; i++) await stage.press('Shift+ArrowLeft');
			await usePhoto(page);
			await expect(page.getByTestId('form-photo')).toBeVisible();
			expect(await ownPhoto(page)).toBeUndefined();
			await page.getByRole('button', { name: 'Update' }).click();
			await expect.poll(() => ownPhotoColours(page), { timeout: 30000 }).toEqual(['blue', 'blue', 'blue']);
		});
	} finally {
		await person.close();
	}
});

/** a PNG of 1600 × 800, drawn in `page`: red on the left half, blue on the right */
async function twoHalves(page) {
	const bytes = await page.evaluate(async () => {
		const canvas = document.createElement('canvas');
		canvas.width = 1600;
		canvas.height = 800;
		const context = canvas.getContext('2d');
		context.fillStyle = '#f00';
		context.fillRect(0, 0, 800, 800);
		context.fillStyle = '#00f';
		context.fillRect(800, 0, 800, 800);
		const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
		return Array.from(new Uint8Array(await blob.arrayBuffer()));
	});
	return Uint8Array.from(bytes);
}

/** the photo on this browser's own card */
function ownPhoto(page) {
	return page.evaluate(async () => {
		const me = window.orbitdb.identity.id;
		const own = (await window.mydb.all()).map((record) => record.value).find((card) => card.owner === me && card.own);
		return own?.photo;
	});
}

/** the colour of the own photo near its upper left corner, in its middle and near its lower right corner */
function ownPhotoColours(page) {
	return page.evaluate(async () => {
		const me = window.orbitdb.identity.id;
		const own = (await window.mydb.all()).map((record) => record.value).find((card) => card.owner === me && card.own);
		if (!own?.photo) return undefined;
		const image = new Image();
		image.src = own.photo;
		await image.decode();
		const canvas = document.createElement('canvas');
		canvas.width = image.naturalWidth;
		canvas.height = image.naturalHeight;
		const context = canvas.getContext('2d');
		context.drawImage(image, 0, 0);
		const at = (x, y) => {
			const [red, green, blue] = context.getImageData(x, y, 1, 1).data;
			if (red > 200 && green + blue < 80) return 'red';
			if (blue > 200 && red + green < 80) return 'blue';
			return `rgb(${red}, ${green}, ${blue})`;
		};
		return [at(8, 8), at(128, 128), at(247, 247)];
	});
}
