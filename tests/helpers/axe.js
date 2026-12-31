// What axe-core finds on a screen as shown now (#107, #110): the rules of WCAG 2.1 A and AA,
// at the width of each device of #110, light and dark (the system's setting, which the app
// follows at once). Soft: every finding is listed, as "rule (impact): where", and fails the
// test at its end. Back at a desktop's width, light, afterwards.
import { expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { DEVICES, LOOKS, size } from './devices.js';

const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];
/** a page on which something fades all the time is judged by what the last look found */
const LOOKS_AT_MOST = 4;

/**
 * What axe finds once nothing fades in or out: half faded, any text is too pale. Waiting for
 * that before the look is not enough: axe takes a few hundred milliseconds, and what leaves by
 * itself (the "Copied!" of a copy button, two seconds after the click) can start to fade while
 * it looks. A finding during which something started to fade is therefore looked at again; one
 * that is there without it stays a finding.
 *
 * @param {import('@playwright/test').Page} page
 * @param {string} [include]
 */
async function findings(page, include) {
	for (let look = 1; ; look++) {
		const before = await fadesSoFar(page);
		await page
			.waitForFunction(
				() =>
					document
						.getAnimations()
						.every((animation) => animation.playState !== 'running' || animation.effect?.getTiming().iterations === Infinity),
				null,
				{ timeout: 5000 }
			)
			.catch(() => {});
		const builder = new AxeBuilder({ page }).withTags(WCAG);
		const { violations } = await (include ? builder.include(include) : builder).analyze();
		if (violations.length === 0 || look === LOOKS_AT_MOST || (await fadesSoFar(page)) === before) return violations;
	}
}

/**
 * How many animations and transitions have started on this page since the first call.
 *
 * @param {import('@playwright/test').Page} page
 * @returns {Promise<number>}
 */
const fadesSoFar = (page) =>
	page.evaluate(() => {
		const counted = /** @type {Window & { __fades?: number }} */ (window);
		if (counted.__fades === undefined) {
			counted.__fades = 0;
			for (const start of ['animationstart', 'transitionrun'])
				document.addEventListener(start, () => (counted.__fades = (counted.__fades ?? 0) + 1), true);
		}
		return counted.__fades;
	});

/**
 * @param {import('@playwright/test').Page} page
 * @param {string} screen named in each finding
 * @param {{ include?: string }} [only] include: a CSS selector to check alone, e.g. a dialog,
 *   whose overlay dims the page behind it (axe would measure that page's contrast through it)
 */
export async function checkEveryWidth(page, screen, { include } = {}) {
	for (const look of LOOKS) {
		await page.emulateMedia({ colorScheme: look });
		await expect(page.locator('html')).toHaveAttribute('theme', look === 'dark' ? 'g90' : 'white');
		for (const device of DEVICES) {
			await page.setViewportSize(size(device));
			// some parts lay out again after a resize (the navigation moves to the bottom on a phone)
			await page.waitForTimeout(300);
			const violations = await findings(page, include);
			const found = violations.map(
				(violation) =>
					`${violation.id} (${violation.impact}): ${violation.nodes.map((node) => node.target.join(' ')).join(' | ')}`
			);
			expect.soft(found, `${screen}, ${device.width} px, ${look}`).toEqual([]);
		}
	}
	await page.emulateMedia({ colorScheme: 'light' });
	await page.setViewportSize(size(DEVICES.at(-1)));
}
