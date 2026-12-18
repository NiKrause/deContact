import { test, expect } from './helpers/policy.js';
import { didOf, newPerson } from './helpers/passkeys.js';
import { DEVICES, size } from './helpers/devices.js';
import { openSettings } from './helpers/settings.js';

// Settings as a list of sections, each at an address of its own (#110):
// 1. On a phone, the list is the page and says where each section stands; a row opens its
//    section instead of the list, the focus on the section's heading; the browser's back
//    button and "All settings" go back to the list, the focus on the row left; an address
//    names a section, an unknown one shows the list.
// 2. From the open Fold on, the list stays beside the section shown, Appearance first, and
//    marks it. A change in a section shows in the list at once, and circles not saved yet are
//    still there after a look at another section.
// 3. WebRTC switched: Reload now reloads at the same address, and the network then runs as
//    the switch says.

const phone = DEVICES[0];
const desktop = DEVICES.at(-1);
const hashOf = (page) => page.evaluate(() => location.hash);

test('Settings: a list of sections, each at its own address', async ({ browser }) => {
	test.setTimeout(240000);
	const alice = await newPerson(browser, { first: 'Alice', last: 'Wolkenfabrik', city: 'Musterstadt' });
	const { page } = alice;
	const list = page.getByTestId('settings-list');
	const section = page.getByTestId('settings-section');
	try {
		await test.step('a phone: the list, each row with where its section stands', async () => {
			await page.setViewportSize(size(phone));
			await page.getByTestId('main-nav').getByRole('link', { name: 'Settings' }).click();
			expect(await hashOf(page)).toBe('#/settings');
			await expect(list).toBeVisible();
			await expect(section).toBeHidden();
			await expect(list.getByRole('link')).toHaveCount(7);
			await expect(page.getByTestId('settings-state-appearance')).toHaveText('light or dark as the device · Blue');
			await expect(page.getByTestId('settings-state-security')).toHaveText('1 passkey · no recovery words');
			await expect(page.getByTestId('settings-state-circles')).toHaveText('4 circles · new codes: your whole card');
			// deContact's own form template, from the start (lib/forms)
			await expect(page.getByTestId('settings-state-forms')).toHaveText('1 form template · no link open');
			await expect(page.getByTestId('settings-state-network')).toHaveText(/relay.* · WebRTC on$/, { timeout: 60000 });
			// beside nothing, no row is marked
			await expect(list.locator('[aria-current]')).toHaveCount(0);
		});

		await test.step('a row opens its section instead of the list; back goes to the list', async () => {
			await page.getByTestId('settings-row-circles').click();
			expect(await hashOf(page)).toBe('#/settings/circles');
			await expect(list).toBeHidden();
			await expect(section).toHaveAttribute('data-section', 'circles');
			await expect(page.getByRole('heading', { name: 'Circles', level: 3 })).toBeFocused();
			await expect(page.getByTestId('circle-settings')).toBeVisible();
			// the browser's back button: the list, the focus on the row left
			await page.goBack();
			expect(await hashOf(page)).toBe('#/settings');
			await expect(list).toBeVisible();
			await expect(page.getByTestId('settings-row-circles')).toBeFocused();
			// "All settings" does the same
			await page.getByTestId('settings-row-network').click();
			await expect(page.getByRole('heading', { name: 'Network', level: 3 })).toBeFocused();
			await page.getByRole('link', { name: 'All settings' }).click();
			expect(await hashOf(page)).toBe('#/settings');
			await expect(page.getByTestId('settings-row-network')).toBeFocused();
		});

		await test.step('an address names a section; an unknown one shows the list', async () => {
			await page.evaluate(() => (location.hash = '#/settings/security'));
			await expect(section).toHaveAttribute('data-section', 'security');
			await expect(page.getByTestId('passkey-settings')).toBeVisible();
			await expect(list).toBeHidden();
			await page.evaluate(() => (location.hash = '#/settings/statistics'));
			await expect(list).toBeVisible();
			await expect(section).toBeHidden();
			// still the place Settings
			await expect(page.getByTestId('main-nav').getByRole('link', { name: 'Settings' })).toHaveAttribute('aria-current', 'page');
		});

		await test.step('a desktop: the list beside the section shown, Appearance first, marked', async () => {
			await page.setViewportSize(size(desktop));
			await page.getByTestId('main-nav').getByRole('link', { name: 'Settings' }).click();
			await expect(list).toBeVisible();
			await expect(section).toHaveAttribute('data-section', 'appearance');
			await expect(page.getByTestId('settings-row-appearance')).toHaveAttribute('aria-current', 'page');
			await expect(page.getByRole('link', { name: 'All settings' })).toBeHidden();
			await page.getByTestId('settings-row-network').click();
			await expect(section).toHaveAttribute('data-section', 'network');
			await expect(page.getByTestId('settings-row-network')).toHaveAttribute('aria-current', 'page');
			await expect(page.getByTestId('settings-row-appearance')).not.toHaveAttribute('aria-current');
			await expect(list).toBeVisible();
			// one section at a time
			await expect(page.getByTestId('settings-network')).toBeVisible();
			await expect(page.getByTestId('settings-appearance')).toBeHidden();
		});

		await test.step('a change shows in the list at once', async () => {
			await openSettings(page, 'appearance');
			await page.getByTestId('accent-purple').click();
			await expect(page.getByTestId('settings-state-appearance')).toHaveText('light or dark as the device · Purple');
			await page.getByTestId('accent-blue').click();
			await openSettings(page, 'network');
			await page.locator('label[for="webrtc-toggle"]').click();
			await expect(page.getByTestId('settings-state-network')).toHaveText(/ · WebRTC off$/);
			await page.locator('label[for="webrtc-toggle"]').click();
			await expect(page.getByTestId('settings-state-network')).toHaveText(/ · WebRTC on$/);
		});

		await test.step('circles not saved yet are still there after a look at another section', async () => {
			await openSettings(page, 'circles');
			const circles = page.getByTestId('circle-settings');
			await circles.getByRole('checkbox', { name: 'Business sees Address · Home' }).check();
			await expect(circles.getByRole('button', { name: 'Save circles' })).toBeVisible();
			await page.getByTestId('settings-row-appearance').click();
			await expect(circles).toBeHidden();
			await page.getByTestId('settings-row-circles').click();
			await expect(circles.getByRole('checkbox', { name: 'Business sees Address · Home' })).toBeChecked();
			await expect(circles.getByRole('button', { name: 'Save circles' })).toBeVisible();
		});

		await test.step('WebRTC switched: Reload now applies it, at the same address', async () => {
			await openSettings(page, 'network');
			const reload = page.getByTestId('webrtc-reload');
			await expect(reload.getByRole('button', { name: 'Reload now' })).toHaveCount(0);
			await page.locator('label[for="webrtc-toggle"]').click();
			await expect(reload).toContainText('Applies after a reload.');
			await reload.getByRole('button', { name: 'Reload now' }).click();
			await page.getByRole('button', { name: 'Unlock with passkey' }).click();
			await didOf(page);
			expect(await hashOf(page)).toBe('#/settings/network');
			await expect(page.getByTestId('settings-state-network')).toHaveText(/ · WebRTC off$/);
			// the network runs as the switch says: nothing to reload
			await expect(page.locator('#webrtc-toggle')).not.toBeChecked();
			await expect(reload.getByRole('button', { name: 'Reload now' })).toHaveCount(0);
		});
	} finally {
		await alice.close();
	}
});
