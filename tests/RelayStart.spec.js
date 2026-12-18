import { test, expect } from './helpers/policy.js';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { newPerson } from './helpers/passkeys.js';
import { openSettings } from './helpers/settings.js';
import { shortId } from '../src/lib/network/peer-list.js';

// Starting a relay of one's own from the app (RelayStart.svelte, lib/network/relay-start.js), in
// an instance that offers it. relay-button's controller is played by the tests' stand-in
// (relay-start-fake.js, asked for under decontact.e2e.relayStart): no account, no credits, no
// Aleph. The relay it "starts" is the suite's second relay, which the app is not told of.
// 1. Without an account in the browser: the toggletip puts "Start a relay" first, with the way
//    that was there before below it; the dialog says no account was found and leads to where an
//    address is entered.
// 2. With one: connected, the costs per day, the credits and how long they last, each also in
//    dollars and euros with the line that says where the figures are from (#320); started, the
//    parts of the start one after the other, until the relay answers and keeps the address book.
//    Then it is her own relay, reserved, named in Settings as started from here with how long
//    the credits last, and in the toggletip as running.
// 3. Without a euro rate: dollars only, and the dialog says that no rate could be read.
// WebRTC is off: everything goes through the relays.

const alice = { first: 'Alice', last: 'Wolkenfabrik', city: 'Musterstadt' };
const rootDir = process.cwd();

/** the relays' WebSocket addresses, as the E2E server wrote them */
function relays() {
	const info = JSON.parse(readFileSync(path.join(rootDir, 'test-results', 'e2e-relays.json'), 'utf8'));
	const id = (address) => address.split('/p2p/').at(-1);
	return { a: { address: info.first.address, id: id(info.first.address) }, b: { address: info.second.address, id: id(info.second.address) } };
}

/** the relays this page holds a reservation on, sorted */
function reservedOn(page) {
	return page.evaluate(() => {
		const libp2p = window.orbitdb?.ipfs?.libp2p;
		if (!libp2p) return [];
		const found = new Set();
		for (const ma of libp2p.getMultiaddrs()) {
			const address = ma.toString();
			const at = address.indexOf('/p2p-circuit');
			if (at !== -1) found.add(address.slice(0, at).split('/p2p/').at(-1));
		}
		return [...found].sort();
	});
}

const keptRelays = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('decontact.relays') ?? '[]'));

/** a person whose app starts relays, with what the stand-in plays */
const withStart = (play) => async (context) => context.addInitScript((play) => localStorage.setItem('decontact.e2e.relayStart', JSON.stringify(play)), play);

test('without an account in this browser: the toggletip offers the start first, and the dialog leads to entering an address', async ({ browser }) => {
	test.setTimeout(180000);
	const { a } = relays();
	const person = await newPerson(browser, alice, { webRTC: false, relays: { use: [a.address] }, setup: withStart({ wallet: false }) });
	const { page } = person;
	try {
		await page.getByTestId('peers-button').click();
		const own = page.getByTestId('peers-toggletip').getByTestId('peers-own-relay');
		await expect(own).toContainText('You are using a built-in relay right now. One of your own belongs to you');
		// "Start a relay" first, and the way that was there before below it
		await expect(own.getByRole('button', { name: 'Start a relay' })).toBeVisible();
		await expect(own.getByRole('link', { name: 'Enter an address' })).toHaveAttribute('href', '#/settings/network');
		await expect(own.getByRole('link', { name: 'How to run a relay of your own' })).toHaveAttribute('target', '_blank');

		await own.getByRole('button', { name: 'Start a relay' }).click();
		await expect(page.getByTestId('peers-toggletip')).toBeHidden();
		const dialog = page.getByTestId('relay-start');
		await expect(dialog.getByRole('heading', { name: 'Start a relay of your own' })).toBeVisible();
		await expect(dialog.locator('[data-step="connect"]')).toHaveAttribute('data-mark', 'now');
		await expect(dialog).toContainText('The node runs on Aleph Cloud and is paid with Aleph credits from your wallet. MetaMask is supported.');
		await dialog.getByRole('button', { name: 'Connect wallet' }).click();
		await expect(dialog.getByTestId('relay-start-no-wallet')).toHaveText(
			'No wallet was found in this browser. On a computer it works with the MetaMask extension, on a phone in the browser of the MetaMask app.'
		);
		// searching again comes back to the first step
		await dialog.getByRole('button', { name: 'Search again' }).click();
		await expect(dialog.getByTestId('relay-start-no-wallet')).toHaveCount(0);
		await dialog.getByRole('button', { name: 'Connect wallet' }).click();
		await dialog.getByRole('link', { name: 'Enter an address' }).click();
		await expect(dialog).toBeHidden();
		await expect(page).toHaveURL(/#\/settings\/network$/);
		// Settings say the same: start first, the address below
		const section = page.getByTestId('own-relays');
		await expect(section.getByTestId('own-relay-start')).toContainText('Already running one? Enter its address below.');
		await expect(section.getByRole('button', { name: 'Start a relay' })).toBeVisible();
		await expect(page.getByLabel("The relay's address")).toBeVisible();
	} finally {
		await person.close();
	}
});

test('with an account: costs, the parts of the start, and then her own relay, reserved and named as started from here', async ({ browser }) => {
	test.setTimeout(240000);
	const { a, b } = relays();
	// 14250 credits an hour (Aleph's price of one compute unit), 10 million credits: 29 days
	// a euro rate of the day: 0.85 euros a dollar
	const play = { wallet: true, address: b.address, perHour: 14250, balance: 10_000_000, days: 29, eurPerUsd: 0.85 };
	const person = await newPerson(browser, alice, { webRTC: false, relays: { use: [a.address] }, setup: withStart(play) });
	const { page } = person;
	try {
		await expect.poll(() => reservedOn(page), { timeout: 60000, message: 'a reservation on the first relay' }).toEqual([a.id]);
		await openSettings(page, 'network');
		await page.getByTestId('own-relays').getByRole('button', { name: 'Start a relay' }).click();
		const dialog = page.getByTestId('relay-start');

		await test.step('connected: what a node costs per day, her credits, and how long they last', async () => {
			await dialog.getByRole('button', { name: 'Connect wallet' }).click();
			await expect(dialog.getByTestId('relay-start-account')).toHaveText('0xe2e2…e2e2 connected');
			await expect(dialog.locator('[data-step="connect"]')).toHaveAttribute('data-mark', 'done');
			const costs = dialog.getByTestId('relay-start-costs');
			await expect(costs).toContainText('1 vCPU · 2 GB RAM');
			await expect(costs).toContainText('342,000 credits per day');
			await expect(costs).toContainText('10,000,000 credits');
			await expect(dialog.getByTestId('relay-start-days')).toHaveText('29 days');
			// the same in money (#320): a million credits are a dollar, euros at the rate of the day
			await expect(dialog.getByTestId('relay-start-per-day-money')).toHaveText('≈ $0.34 (≈ €0.29)');
			await expect(dialog.getByTestId('relay-start-per-month')).toHaveText('≈ $10.26 (≈ €8.72)');
			await expect(dialog.getByTestId('relay-start-balance-money')).toHaveText('≈ $10.00 (≈ €8.50)');
			// and where the figures are from, each with its link
			const sources = dialog.getByTestId('relay-start-sources');
			await expect(sources).toContainText('1,000,000 credits are 1 US dollar (Aleph’s command-line tool).');
			await expect(sources).toContainText('Price per hour from Aleph’s price list.');
			await expect(sources).toContainText('Euros at the ECB reference rate of Dec 17, 2026 (api.frankfurter.dev).');
			await expect(sources.getByTestId('relay-start-source-ratio')).toHaveAttribute('href', /^https:\/\/github\.com\/aleph-im\/aleph-rs\/blob\/[0-9a-f]{40}\//);
			await expect(sources.getByTestId('relay-start-source-price')).toHaveAttribute('href', /^https:\/\/api\.aleph\.im\/api\/v0\/aggregates\/0x[0-9a-fA-F]{40}\.json\?keys=pricing$/);
			await expect(sources.getByTestId('relay-start-source-rate')).toHaveAttribute('href', /^https:\/\/api\.frankfurter\.dev\//);
			for (const link of await sources.getByRole('link').all()) {
				await expect(link).toHaveAttribute('target', '_blank');
				await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
			}
			await expect(dialog).toContainText('When the credits are used up, the relay ends. Your address book stays on your devices.');
		});

		await test.step('started: the parts one after the other, until the relay keeps her address book', async () => {
			await dialog.getByRole('button', { name: 'Start a relay' }).click();
			const parts = dialog.getByTestId('relay-start-parts');
			await expect(parts.locator('li')).toHaveText(['Creating the node …', 'Starting the relay', 'deContact dials it', 'The relay keeps your address book']);
			await expect(dialog).toContainText('342,000 credits per day · lasts about 29 days');
			await expect(dialog.getByRole('button', { name: 'Close, it keeps going' })).toBeVisible();
			const done = dialog.getByTestId('relay-start-done');
			await expect(done).toContainText('Your relay is running', { timeout: 90000 });
			await expect(done).toContainText(shortId(b.id));
			await expect(done).toContainText('deContact dials it first from now on, and your business card names it');
			// all three steps ticked off
			for (const step of ['connect', 'costs', 'start']) await expect(dialog.locator(`[data-step="${step}"]`)).toHaveAttribute('data-mark', 'done');
		});

		await test.step('her own relay: kept, reserved, started from here with how long the credits last', async () => {
			await dialog.getByRole('link', { name: 'View relay' }).click();
			await expect(dialog).toBeHidden();
			const kept = page.getByTestId('own-relays').getByTestId('own-relay');
			await expect(kept).toHaveCount(1);
			await expect(kept).toHaveAttribute('data-relay', b.id);
			await expect(kept.getByTestId('own-relay-started')).toHaveText('started from deContact');
			await expect(kept.getByTestId('own-relay-runway')).toHaveText('Credits last about 29 days');
			expect((await keptRelays(page)).map((relay) => relay.id)).toEqual([b.id]);
			await expect.poll(() => reservedOn(page), { timeout: 60000, message: 'a reservation on her own relay' }).toContain(b.id);
		});

		await test.step('the toggletip says her relay is running, and leads to where it is managed', async () => {
			await page.getByTestId('peers-button').click();
			const running = page.getByTestId('peers-toggletip').getByTestId('peers-own-relay-running');
			await expect(running).toContainText('Your relay is running');
			await expect(running).toContainText(shortId(b.id));
			await expect(page.getByTestId('peers-start-relay')).toHaveCount(0);
			await running.getByRole('link', { name: 'Manage' }).click();
			await expect(page).toHaveURL(/#\/settings\/network$/);
		});
	} finally {
		await person.close();
	}
});

test('without a euro rate: the costs in dollars only, and the dialog says so', async ({ browser }) => {
	test.setTimeout(120000);
	const { a, b } = relays();
	// the rate could not be read: the controller gives dollars, no euros
	const play = { wallet: true, address: b.address, perHour: 14250, balance: 3_428_026, days: 10 };
	const person = await newPerson(browser, alice, { webRTC: false, relays: { use: [a.address] }, setup: withStart(play) });
	const { page } = person;
	try {
		await openSettings(page, 'network');
		await page.getByTestId('own-relays').getByRole('button', { name: 'Start a relay' }).click();
		const dialog = page.getByTestId('relay-start');
		await dialog.getByRole('button', { name: 'Connect wallet' }).click();
		await expect(dialog.getByTestId('relay-start-costs')).toContainText('3,428,026 credits');
		await expect(dialog.getByTestId('relay-start-per-day-money')).toHaveText('≈ $0.34');
		await expect(dialog.getByTestId('relay-start-per-month')).toHaveText('≈ $10.26');
		await expect(dialog.getByTestId('relay-start-balance-money')).toHaveText('≈ $3.43');
		const sources = dialog.getByTestId('relay-start-sources');
		await expect(sources).toContainText('1,000,000 credits are 1 US dollar');
		await expect(sources.getByTestId('relay-start-no-rate')).toHaveText('No euro rate could be read: dollars only.');
		await expect(sources.getByTestId('relay-start-source-rate')).toHaveCount(0);
		await expect(dialog).not.toContainText('€');
	} finally {
		await person.close();
	}
});
