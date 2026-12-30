import { test, expect } from './helpers/policy.js';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { newPerson } from './helpers/passkeys.js';
import { shortId } from '../src/lib/network/peer-list.js';
import { openSettings } from './helpers/settings.js';

// An app that stays open while its device sleeps, or is without a network, for a night: when it
// is back, it is connected again by itself (lib/network/wake.js, relay-book.js PEER_STORE).
// 1. Alice's browser holds a slot on the suite's relay.
// 2. The network goes, the connections with it, and seven hours pass by the browser's clock:
//    the toggletip says that this device has no network, and that the relay is gone.
// 3. The network is back: a slot again, without a reload and without a click.
// And Reconnect in the toggletip tries at once, for whoever does not want to wait. It stands
// in the title's line and adds none; Settings → Network has it too.

const alice = { first: 'Alice', last: 'Wolkenfabrik', city: 'Musterstadt' };
const SEVEN_HOURS = 7 * 60 * 60 * 1000;

/** the suite's relay, as the E2E server wrote it */
function suiteRelay() {
	const info = JSON.parse(readFileSync(path.join(process.cwd(), 'test-results', 'e2e-relays.json'), 'utf8'));
	return info.first.address.split('/p2p/').at(-1);
}

/** whether this browser holds a slot on the relay now: an address of its own through it */
const holdsSlot = (page, relay) =>
	page.evaluate((id) => window.helia.libp2p.getMultiaddrs().some((address) => address.toString().includes(`/p2p/${id}/p2p-circuit`)), relay);

test('a night without a network, the app left open: back online, it holds a slot on its relay again', async ({ browser }) => {
	test.setTimeout(300000);
	const relay = suiteRelay();
	const person = await newPerson(browser, alice);
	try {
		const { page } = person;
		const peers = page.getByTestId('peers-button');

		await test.step('a slot on the suite relay', async () => {
			await expect.poll(() => holdsSlot(page, relay), { timeout: 60000 }).toBe(true);
		});

		await test.step('the network goes, and seven hours pass', async () => {
			await page.context().setOffline(true);
			await page.evaluate(async (offset) => {
				const now = Date.now.bind(Date);
				Date.now = () => now() + offset;
				// what a device does that sleeps: its connections are gone
				await Promise.all(window.helia.libp2p.getConnections().map((connection) => connection.close().catch(() => connection.abort(new Error('asleep')))));
			}, SEVEN_HOURS);
			await expect.poll(() => holdsSlot(page, relay), { timeout: 30000 }).toBe(false);
			await expect(peers).toContainText('0', { timeout: 30000 });
			// what the toggletip says meanwhile: no network, and the relay it lost
			await peers.click();
			const tip = page.getByTestId('peers-toggletip');
			await expect(tip.getByTestId('peer-summary')).toHaveText('This device has no network: deContact connects again when it is back.');
			// disconnected, or not reachable once the first dial after that failed: no longer "slot reserved"
			await expect(tip.getByTestId('relay-search-relay').filter({ hasText: shortId(relay) })).toHaveAttribute('data-state', /^(closed|unreachable)$/);
			await page.screenshot({ path: test.info().outputPath('no-network.png') });
			await page.keyboard.press('Escape');
		});

		await test.step('the network is back: a slot again, by itself', async () => {
			await page.context().setOffline(false);
			await expect.poll(() => holdsSlot(page, relay), { timeout: 60000 }).toBe(true);
			await peers.click();
			const line = page.getByTestId('peers-toggletip').getByTestId('relay-search-relay').filter({ hasText: shortId(relay) });
			await expect(line).toHaveAttribute('data-state', 'reserved');
			await expect(page.getByTestId('peers-toggletip').getByTestId('peer-summary')).toContainText('1 relay');
			await page.screenshot({ path: test.info().outputPath('back-after-a-night.png') });
		});
	} finally {
		await person.close();
	}
});

test('Reconnect in the toggletip: the app tries at once, and says so while it does', async ({ browser }) => {
	test.setTimeout(300000);
	const relay = suiteRelay();
	const person = await newPerson(browser, alice);
	try {
		const { page } = person;
		await expect.poll(() => holdsSlot(page, relay), { timeout: 60000 }).toBe(true);
		/** what the app logs when it connects again, and why */
		const tries = [];
		page.on('console', (message) => message.text().startsWith('connecting again:') && tries.push(message.text()));

		await page.getByTestId('peers-button').click();
		const again = page.getByTestId('peers-toggletip').getByTestId('peers-reconnect');
		await expect(again).toHaveText('Reconnect');
		await again.click();
		await expect(again).toHaveText('Connecting…');
		// it keeps the focus while it tries, and the toggletip stays open
		await expect(again).toBeFocused();
		await expect(again).toHaveText('Reconnect', { timeout: 15000 });
		expect(tries).toEqual(['connecting again: asked']);
		// the relay answered the ping: its connection and the slot on it are as they were
		expect(await holdsSlot(page, relay)).toBe(true);
		await expect(page.getByTestId('peers-toggletip').getByTestId('relay-search-relay').filter({ hasText: shortId(relay) })).toHaveAttribute('data-state', 'reserved');

		// in the title's line: the toggletip is no higher for it
		const lines = await page.getByTestId('peers-toggletip').evaluate((tip) => {
			const title = tip.querySelector('.title').getBoundingClientRect();
			const head = tip.querySelector('.head').getBoundingClientRect();
			const button = tip.querySelector('[data-testid="peers-reconnect"]').getBoundingClientRect();
			return { head: head.height, title: title.height, besideTheTitle: button.top < title.bottom && button.bottom > title.top };
		});
		expect(lines.besideTheTitle).toBe(true);
		expect(lines.head).toBeCloseTo(lines.title, 0);

		await page.keyboard.press('Escape');
		await openSettings(page, 'network');
		await expect(page.getByTestId('network-peers').getByTestId('peers-reconnect')).toHaveText('Reconnect');
	} finally {
		await person.close();
	}
});
