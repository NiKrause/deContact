import { test, expect } from './helpers/policy.js';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { newPerson } from './helpers/passkeys.js';
import { shortId } from '../src/lib/network/peer-list.js';

// libp2p keeps its peer store in IndexedDB, across starts. An address there counts for an hour
// after it was first seen, and entering it again does not make it new: a relay seen more than an
// hour ago, in an app opened again since, had no address left to dial ("NoValidAddressesError"),
// although Aleph or the configured list named it at every start (relay-book.js).
// 1. Alice's browser reserves a slot on the suite's relay, which the peer store now holds.
// 2. The next start, two hours later by the browser's clock: the relay holds a slot again.

const alice = { first: 'Alice', last: 'Wolkenfabrik', city: 'Musterstadt' };
const TWO_HOURS = 2 * 60 * 60 * 1000;

/** the suite's relay, as the E2E server wrote it */
function suiteRelay() {
	const info = JSON.parse(readFileSync(path.join(process.cwd(), 'test-results', 'e2e-relays.json'), 'utf8'));
	return info.first.address.split('/p2p/').at(-1);
}

/** the relay's line in the toggletip's relay search, waited for until it holds a slot */
async function expectSlot(page, relay) {
	await page.getByTestId('peers-button').click();
	const line = page.getByTestId('peers-toggletip').getByTestId('relay-search-relay').filter({ hasText: shortId(relay) });
	await expect(line).toHaveAttribute('data-state', 'reserved', { timeout: 60000 });
	await page.keyboard.press('Escape');
}

test('two hours later, the relay is dialled again: its stored addresses are made new', async ({ browser }) => {
	test.setTimeout(300000);
	const relay = suiteRelay();
	const person = await newPerson(browser, alice);
	try {
		const { page } = person;
		await test.step('the first start: a slot on the suite relay', async () => {
			await expectSlot(page, relay);
		});

		await test.step('the next start, two hours later by this browser\'s clock: a slot again', async () => {
			await page.context().addInitScript((offset) => {
				const now = Date.now.bind(Date);
				Date.now = () => now() + offset;
			}, TWO_HOURS);
			await page.reload();
			// libp2p starts before the passkey opens the address book
			await expect(page.getByRole('button', { name: 'Unlock with passkey' })).toBeVisible({ timeout: 30000 });
			await expectSlot(page, relay);
			await page.screenshot({ path: test.info().outputPath('relay-two-hours-later.png') });
		});
	} finally {
		await person.close();
	}
});
