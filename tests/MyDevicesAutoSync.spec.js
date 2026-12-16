import { test, expect } from './helpers/policy.js';
import {
	addVirtualAuthenticator,
	continuePasskeyStep,
	didOf,
	names,
	newPerson,
	recordCeremonies,
	takeCeremonies
} from './helpers/passkeys.js';
import { openSettings } from './helpers/settings.js';
import { readWords } from '../src/lib/identity/recovery-words.js';

// Two devices of one person (#60). Device A makes the address book with its passkey and
// sets up the recovery words. Device B, whose passkey does not sync, opens A's device
// link, unlocks with the words, adds a passkey of its own and from then on writes as the
// same DID: what it writes arrives on A, and A's card on B.

const alice = { first: 'Alice', last: 'Wolkenfabrik', city: 'Musterstadt' };

test('a second device with a passkey of its own writes as the same DID', async ({ browser }) => {
	test.setTimeout(300000);
	const a = await newPerson(browser, alice);
	const context = await browser.newContext();
	try {
		let words;
		let link;
		await test.step('device A: recovery words and a device link', async () => {
			await openSettings(a.page, 'security');
			await a.page.getByRole('button', { name: 'Set up recovery words' }).click();
			words = await a.page.getByTestId('recovery-words').locator('ol li').allTextContents();
			expect(words).toHaveLength(24);
			// the first words replace nothing
			await expect(a.page.getByTestId('old-words-stay')).toHaveCount(0);
			await a.page.getByLabel('I have written the words down').check();
			await a.page.getByRole('button', { name: 'Keep these recovery words' }).click();
			await expect(a.page.getByTestId('vault-slot')).toHaveCount(2);
			await expect(a.page.getByTestId('vault-slot').last()).toContainText('Recovery words');
			// new words in their place: the old ones still open older copies of the record, and Settings says so
			await a.page.getByRole('button', { name: 'Replace the recovery words' }).click();
			await expect(a.page.getByTestId('old-words-stay')).toContainText('Destroy them');
			await a.page.getByRole('button', { name: 'Cancel', exact: true }).click();
			await expect(a.page.getByTestId('recovery-words')).toHaveCount(0);
			// the words are not kept anywhere
			const stored = await a.page.evaluate(() => JSON.stringify({ ...localStorage }));
			expect(stored).not.toContain(words.slice(0, 3).join(' '));
			await a.page.getByRole('button', { name: 'Link another device' }).click();
			link = await a.page.getByTestId('device-link').inputValue();
			expect(link).toContain('#/link?vault=');
		});

		const page = await context.newPage();
		const lines = [];
		page.on('console', (message) => lines.push(message.text()));
		await addVirtualAuthenticator(page);
		await recordCeremonies(page);

		await test.step('device B: the link and the words open the vault', async () => {
			await page.goto(link);
			await expect(page.getByTestId('vault-handed-over')).toBeVisible();
			// the record left the address bar
			expect(page.url()).not.toContain('vault=');
			await page.getByRole('button', { name: 'Restore with recovery words' }).click();
			const field = page.getByLabel('Your 24 recovery words');
			// one word short and one misspelt: the count as typed, then what is wrong, by place
			const wrong = words.slice(0, 23).map((word, i) => (i === 4 ? `${word.slice(0, 2)}${word[3]}${word[2]}${word.slice(4)}` : word));
			await field.fill(wrong.join(' '));
			await expect(page.getByTestId('recovery-words-count')).toHaveText('23 of 24 words');
			await page.getByRole('button', { name: 'Open with recovery words' }).click();
			const problem = page.getByTestId('passkey-problem');
			await expect(problem).toContainText('These are 23 words; it takes exactly 24.');
			if (readWords(wrong[4]).unknown.length > 0) await expect(problem).toContainText(`Word 5 (“${wrong[4]}”) is not a recovery word.`);
			// numbered, one a line, blank lines and spaces between, in capitals, some cut to four letters
			await field.fill(`\n  ${words.map((word, i) => `${i + 1}. ${(i % 3 === 0 ? word.slice(0, 4) : word).toUpperCase()}  `).join('\n\n')}\n`);
			await expect(page.getByTestId('recovery-words-count')).toHaveText('24 of 24 words');
			await page.getByRole('button', { name: 'Open with recovery words' }).click();
			expect(await didOf(page)).toBe(a.did);
			expect(await takeCeremonies(page)).toEqual([]);
		});

		await test.step('device B: a passkey of its own', async () => {
			await openSettings(page, 'security');
			await page.getByRole('button', { name: 'Add a passkey' }).click();
			await page.getByLabel('Name of the new passkey (optional)').fill('Device B');
			await page.getByTestId('passkey-settings').getByRole('button', { name: 'Continue' }).click();
			await continuePasskeyStep(page);
			await expect(page.getByTestId('vault-slot')).toHaveCount(3);
			// added: the name field is put away again
			await expect(page.getByTestId('new-passkey')).toHaveCount(0);
			expect(await takeCeremonies(page)).toEqual([
				['create', true, 0],
				['get', true, 1]
			]);
		});

		await test.step('device B unlocks with its passkey as the same DID', async () => {
			await page.reload();
			await page.getByRole('button', { name: 'Unlock with passkey' }).click();
			expect(await didOf(page)).toBe(a.did);
			// one prompt, open to the two passkeys the vault knows
			expect(await takeCeremonies(page)).toEqual([['get', true, 2]]);
		});

		await test.step('what device B writes arrives on device A, and A\'s card on B', async () => {
			await expect.poll(() => names(page), { timeout: 90000, message: "A's card on B" }).toContain(`${alice.first} ${alice.last}`);
			await page.evaluate(() =>
				window.mydb.put({ _id: 'written-on-b', owner: window.orbitdb.identity.id, firstName: 'Written', lastName: 'on device B' })
			);
			await expect.poll(() => names(a.page), { timeout: 90000, message: "B's entry on A" }).toContain('Written on device B');
		});
	} finally {
		await Promise.all([a.close(), context.close()]);
	}
});
