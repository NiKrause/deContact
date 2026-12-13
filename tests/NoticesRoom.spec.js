import { test, expect } from './helpers/policy.js';
import { exchangeCards, newPerson, openContact } from './helpers/passkeys.js';

// A notice that leads somewhere stays until it is closed or followed (ExchangeNotices.svelte),
// and it lies over the page. The page keeps as much room free as the notices are tall: at its
// top where they are below the header, at its end where they are at the bottom (a desktop).
// Alice has Bob's and Carol's card and opens Bob's page: his notice goes, Carol's stays.
// - a phone and the open Fold, the page at its start: no control of the page under the notice;
// - a desktop, the page at its end: none either, and "Remove contact" takes the click.

const people = {
	alice: { first: 'Alice', last: 'Wolkenfabrik', city: 'Musterstadt' },
	bob: { first: 'Bob', last: 'Stromwerk', city: 'Beispielort' },
	carol: { first: 'Carol', last: 'Beispiel', city: 'Example City' }
};
const fullName = (person) => `${person.first} ${person.last}`;

test('a notice that stays covers no control at the start of a page, nor at its end', async ({ browser }) => {
	test.setTimeout(300000);
	const alice = await newPerson(browser, people.alice);
	const bob = await newPerson(browser, people.bob);
	const carol = await newPerson(browser, people.carol);
	try {
		await exchangeCards(bob, alice);
		await exchangeCards(carol, alice);
		const notices = alice.page.getByTestId('exchange-notice-complete');
		await expect(notices).toHaveCount(2, { timeout: 30000 });

		await openContact(alice.page, people.bob.last);
		await expect(notices).toHaveCount(1);
		await expect(notices).toContainText(fullName(people.carol));
		// the app's own toast goes by itself, and the page is longer while it is up: without
		// it "Remove contact" is what Bob's page ends with
		const toast = alice.page.locator('main > .toast');
		if ((await toast.count()) > 0) await toast.getByRole('button').click();
		await expect(toast).toHaveCount(0);

		for (const [name, size, end] of [
			['a phone', { width: 390, height: 844 }, 'start'],
			['the open Fold', { width: 900, height: 1100 }, 'start'],
			['a desktop', { width: 1280, height: 720 }, 'end']
		]) {
			await test.step(`${name}: the page at its ${end}`, async () => {
				await alice.page.setViewportSize(size);
				await expect(notices).toBeVisible();
				// the room follows the notice's height at this width
				await expect.poll(() => covered(alice.page, end), { timeout: 5000, message: `controls under the notice, ${name}` }).toEqual([]);
			});
		}

		await test.step('a desktop: "Remove contact" takes the click', async () => {
			await alice.page.getByRole('button', { name: 'Remove contact' }).click({ timeout: 5000 });
			await expect(alice.page.getByRole('button', { name: 'Remove', exact: true })).toBeVisible();
		});
	} finally {
		await Promise.all([alice, bob, carol].map((person) => person.close()));
	}
});

/** the page's controls that lie under a notice, with the page scrolled to its start or its end */
function covered(page, end) {
	return page.evaluate(async (end) => {
		window.scrollTo(0, end === 'end' ? document.documentElement.scrollHeight : 0);
		await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
		const boxOf = (element) => element.getBoundingClientRect();
		const notices = [...document.querySelectorAll('[data-testid="exchange-notices"] .bx--toast-notification')].map(boxOf);
		if (notices.length === 0) return ['no notice is up'];
		const inView = (box) => box.width > 0 && box.height > 0 && box.bottom > 0 && box.top < innerHeight;
		// a dialog that is closed is in the page, unseen
		const seen = (control) => control.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true });
		const meets = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
		return [...document.querySelectorAll('main :is(button, a[href], [role="tab"], input, select, textarea, summary)')]
			.filter((control) => !control.closest('[data-testid="exchange-notices"], .toast'))
			.filter((control) => seen(control) && inView(boxOf(control)) && notices.some((notice) => meets(boxOf(control), notice)))
			.map((control) => `${control.tagName.toLowerCase()} "${(control.textContent || control.getAttribute('aria-label') || '').trim().slice(0, 40)}"`);
	}, end);
}
