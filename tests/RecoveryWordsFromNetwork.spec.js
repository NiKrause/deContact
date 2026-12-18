import { test, expect } from './helpers/policy.js';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { addVirtualAuthenticator, didOf, newPerson } from './helpers/passkeys.js';
import { openSettings } from './helpers/settings.js';
import { newRecoveryWords } from '../src/lib/identity/recovery-words.js';

// The recovery words on an empty device, with nothing but the network (vault.js lookupsOf).
// Alice sets up her words while her browser reaches no relay, so the record under the
// words' lookup id reaches nobody then, as when the relay that took it is gone since.
// Her next start opens the vault with the passkey, which alone does not know the words'
// lookup id: the payload names it, and the record is published under it again. An empty
// browser then opens her address book with the words alone. Words that open nothing say
// so, without the passkey's question whether to make an address book.

const alice = { first: 'Alice', last: 'Wolkenfabrik', city: 'Musterstadt' };

test('the recovery words find the vault on an empty device after a start without a relay', async ({
	browser
}) => {
	test.setTimeout(300000);
	const a = await newPerson(browser, alice);
	const context = await browser.newContext();
	try {
		let words;
		await test.step('without a relay, Alice sets up her words: Settings says no relay holds the vault', async () => {
			await startAgain(a.page, { relays: false });
			await openSettings(a.page, 'security');
			await a.page.getByRole('button', { name: 'Set up recovery words' }).click();
			words = await a.page.getByTestId('recovery-words').locator('ol li').allTextContents();
			await a.page.getByLabel('I have written the words down').check();
			await a.page.getByRole('button', { name: 'Keep these recovery words' }).click();
			await expect(a.page.getByTestId('vault-slot')).toHaveCount(2);
			const status = a.page.getByTestId('vault-on-relay');
			await expect(status).toHaveAttribute('data-held', 'false', { timeout: 30000 });
			await expect(status).toContainText('No relay holds your address book and your vault');
		});

		await test.step('the next start, with the relays and the passkey: a relay holds the vault, under the words too', async () => {
			await startAgain(a.page, { relays: true });
			await openSettings(a.page, 'security');
			const status = a.page.getByTestId('vault-on-relay');
			await expect
				.poll(
					async () => {
						const held = await status.getAttribute('data-held');
						if (held === 'false') await a.page.getByTestId('vault-on-relay-again').click();
						return held;
					},
					{
						timeout: 90000,
						intervals: [3000],
						message: 'a relay holds the book and the vault record'
					}
				)
				.toBe('true');
			await expect(status).toContainText('for every passkey and the recovery words');
		});

		const page = await context.newPage();
		await addVirtualAuthenticator(page);
		await page.goto(process.env.PAGE_URL);

		await test.step('an empty browser: other words find nothing, and say so', async () => {
			await page.getByRole('button', { name: 'Restore with recovery words' }).click();
			const field = page.getByLabel('Your 24 recovery words');
			await field.fill(newRecoveryWords().join(' '));
			await page.getByRole('button', { name: 'Open with recovery words' }).click();
			await expect(page.getByTestId('passkey-problem')).toContainText(
				'No address book was found for these recovery words',
				{ timeout: 60000 }
			);
			await expect(page.getByTestId('ask-new')).toHaveCount(0);
		});

		await test.step('the empty browser opens her address book with her words alone', async () => {
			await page.getByLabel('Your 24 recovery words').fill(words.join(' '));
			await page.getByRole('button', { name: 'Open with recovery words' }).click();
			expect(await didOf(page)).toBe(a.did);
		});
	} finally {
		await Promise.all([a.close(), context.close()]);
	}
});

/** the peer ids of the suite's relays, which a browser can be told not to reach */
function suiteRelays() {
	const info = JSON.parse(
		readFileSync(path.join(process.cwd(), 'test-results', 'e2e-relays.json'), 'utf8')
	);
	return Object.values(info).map((relay) => relay.address.split('/p2p/').at(-1));
}

/**
 * The app started again and the vault opened with the passkey: with the suite's relays, or
 * with a network that reaches none of them (p2p-operations.js testRelays). From a static
 * file of the same origin: the app holds its databases open.
 */
async function startAgain(page, { relays }) {
	await page.goto(new URL('manifest.json', process.env.PAGE_URL).toString());
	await page.evaluate(
		(deny) => {
			if (deny) localStorage.setItem('decontact.e2e.relays', JSON.stringify({ deny }));
			else localStorage.removeItem('decontact.e2e.relays');
		},
		relays ? undefined : suiteRelays()
	);
	await page.goto(process.env.PAGE_URL);
	await page.getByRole('button', { name: 'Unlock with passkey' }).click();
	await expect(page.getByTestId('passkey-gate')).toHaveCount(0, { timeout: 60000 });
}
