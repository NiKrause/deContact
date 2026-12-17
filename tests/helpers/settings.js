import { expect } from '@playwright/test';

/** the sections of Settings, in the order of its list (src/lib/settings-sections.js) */
export const SETTINGS_SECTIONS = /** @type {const} */ (['appearance', 'security', 'circles', 'apps', 'forms', 'network', 'developer']);

/**
 * Settings at one of its sections (#110): the place in the navigation, then the section's row
 * in the list, as a person gets there. In English or German.
 * @param {import('@playwright/test').Page} page
 * @param {typeof SETTINGS_SECTIONS[number]} section
 */
export async function openSettings(page, section) {
	await page.getByTestId('main-nav').getByRole('link', { name: /^(Settings|Einstellungen)$/ }).click();
	await page.getByTestId(`settings-row-${section}`).click();
	await expect(page.getByTestId('settings-section')).toHaveAttribute('data-section', section);
	await expect(page.getByTestId(`settings-${section}`)).toBeVisible();
}
