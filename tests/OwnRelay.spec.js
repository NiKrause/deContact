import { test, expect } from '@playwright/test';
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { addVirtualAuthenticator, browserSettings, didOf, editMyCard, exchangeCards, names, newPerson, recordCeremonies, showProfile } from './helpers/passkeys.js';
import { openSettings } from './helpers/settings.js';

// A relay of one's own (#228), entered in Settings → Network. Alice's browser is given the
// first relay only (tests/start-e2e-server.mjs runs a second one, which the app is not told of).
// 1. What she pastes is read before anything is dialled: text that is no address, and an
//    address nothing answers at, are refused with the reason, and nothing is kept.
// 2. She pastes everything the second relay's HTTP page prints (JSON with its TCP address, its
//    WebSocket address, ...): the app takes the address a browser can dial, asks the relay,
//    saves it, and holds a reservation on it without a reload.
// 3. After a reload the relay is still there and reserved again: it is dialled at every start.
// 4. Removed, it is gone from the device, and its reservation with it.
// 5. An orbitdb-relay without deContact's access controller relays connections but cannot keep
//    an address book: it is refused, and nothing of it stays.
// Her business card names the relay (step 2, lib/network/card-relays.js):
// 6. Bob has her card: his app goes to her relay by itself, and keeps nothing of it in his settings.
//    When it is the one relay his network reaches, her changed card still arrives, and his at hers.
// 7. Her second device reads the relay from her card and uses it as its own; removed there,
//    it is gone from the card and from the first device too.
// WebRTC is off: everything goes through the relays.

const alice = { first: 'Alice', last: 'Wolkenfabrik', city: 'Musterstadt' };
const bob = { first: 'Bob', last: 'Sternwarte', city: 'Beispielstadt' };
const rootDir = process.cwd();
const secondRelayHttpPort = process.env.E2E_RELAY2_HTTP_PORT || '29304';
const plainPorts = {
	http: process.env.E2E_PLAIN_RELAY_HTTP_PORT || '29308',
	tcp: process.env.E2E_PLAIN_RELAY_TCP_PORT || '29309',
	ws: process.env.E2E_PLAIN_RELAY_WS_PORT || '29310',
	webrtc: process.env.E2E_PLAIN_RELAY_WEBRTC_PORT || '29311'
};
/** a peer id nobody has: of a relay that is not there */
const NOBODY = '12D3KooWRBhwfeP2Y4TCx1SM6s9rUoHhR5STiGwxBhgFRcw3UERE';

/** the relays' WebSocket addresses, as the E2E server wrote them */
function relays() {
	const info = JSON.parse(readFileSync(path.join(rootDir, 'test-results', 'e2e-relays.json'), 'utf8'));
	const id = (address) => address.split('/p2p/').at(-1);
	return { a: { address: info.first.address, id: id(info.first.address) }, b: { address: info.second.address, id: id(info.second.address) } };
}

/** what a relay's HTTP page prints of its addresses, as text */
const addressesPage = async (port) => (await fetch(`http://127.0.0.1:${port}/multiaddrs`)).text();

/** the relays this page holds a reservation on, sorted */
function reservedOn(page) {
	return page.evaluate(() => {
		const libp2p = window.orbitdb?.ipfs?.libp2p;
		if (!libp2p) return [];
		const relays = new Set();
		for (const ma of libp2p.getMultiaddrs()) {
			const address = ma.toString();
			const at = address.indexOf('/p2p-circuit');
			if (at !== -1) relays.add(address.slice(0, at).split('/p2p/').at(-1));
		}
		return [...relays].sort();
	});
}

/** the peers this page is connected to */
const connectedTo = (page) => page.evaluate(() => (window.orbitdb?.ipfs?.libp2p?.getPeers() ?? []).map(String));
const keptRelays = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('decontact.relays') ?? '[]'));

async function enter(page, text) {
	await page.getByLabel("The relay's address").fill(text);
	await page.getByTestId('own-relay-add').click();
}

const SAVED = 'Saved. deContact dials this relay first from now on, and your business card names it: your other devices use it too, and your contacts reach you through it.';

/** the relays the card of `owner` names in this browser's address book, by id */
function relaysOnCardOf(page, owner) {
	return page.evaluate(async (owner) => {
		if (!window.mydb) return undefined;
		const cards = (await window.mydb.all()).map((record) => record.value).filter((card) => card.owner === owner && card.firstName !== 'invited' && !card.subscriber);
		const own = cards.find((card) => card.own) ?? cards[0];
		return own ? (own.relays ?? []).map((relay) => relay.id) : undefined;
	}, owner);
}

/** this person changes the city on their own card and saves it */
async function changeCity(page, city) {
	await editMyCard(page);
	await page.getByPlaceholder('Enter city...').fill(city);
	await page.getByRole('button', { name: 'Update' }).click();
	await showProfile(page);
	await expect(page.getByTestId('my-card-details')).toContainText(city, { timeout: 30000 });
}

/** the cities on the cards in this browser's own address book */
function cities(page) {
	return page.evaluate(async () => (window.mydb ? (await window.mydb.all()).map((record) => record.value.addresses?.[0]?.city ?? record.value.city) : []));
}

test('a relay of her own: entered in Settings, checked, reserved at once and at every start, and removed again', async ({ browser }) => {
	test.setTimeout(240000);
	const { a, b } = relays();
	const person = await newPerson(browser, alice, { webRTC: false, relays: { use: [a.address] } });
	const { page } = person;
	try {
		await expect.poll(() => reservedOn(page), { timeout: 60000, message: 'a reservation on the first relay' }).toEqual([a.id]);
		await openSettings(page, 'network');
		const section = page.getByTestId('own-relays');
		const kept = section.getByTestId('own-relay');
		await expect(section.getByRole('heading', { name: 'Your own relay' })).toBeVisible();
		// how to get a relay to enter here: the guide in the repository, in a tab of its own
		const guide = section.getByTestId('own-relay-guide');
		await expect(guide).toHaveText('How to run a relay of your own');
		await expect(guide).toHaveAttribute('href', /\/docs\/run-a-relay\.md$/);
		await expect(guide).toHaveAttribute('target', '_blank');
		// the guide's first step: her DID, for the relay's RELAY_OWNER_DIDS, and nothing else with it
		await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
		await expect(section).toContainText('A relay you set up is told whom it is run for: it needs your DID in its settings.');
		await section.getByRole('button', { name: 'Copy my DID' }).click();
		await expect(page.getByText('Your DID is copied.')).toBeVisible();
		expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(person.did);
		await expect(kept).toHaveCount(0);
		await expect(page.getByTestId('own-relay-add')).toBeDisabled();

		await test.step('what is no address, and an address nothing answers at, are refused with the reason', async () => {
			await enter(page, 'relay.example.org');
			await expect(section.getByText('This is not a relay address.', { exact: false })).toBeVisible();
			await enter(page, '/ip4/127.0.0.1/tcp/29302/ws');
			await expect(section.getByText('The address does not say which relay it is', { exact: false })).toBeVisible();
			await enter(page, `/ip4/127.0.0.1/tcp/29301/p2p/${a.id}`);
			await expect(section.getByText('A browser cannot dial this address.', { exact: false })).toBeVisible();
			// a port nothing listens on
			await enter(page, `/ip4/127.0.0.1/tcp/9/ws/p2p/${NOBODY}`);
			await expect(section.getByText('The relay did not answer at this address.')).toBeVisible({ timeout: 30000 });
			await expect(kept).toHaveCount(0);
			expect(await keptRelays(page)).toEqual([]);
		});

		await test.step("everything the relay's page prints is pasted: saved, and reserved without a reload", async () => {
			const printed = await addressesPage(secondRelayHttpPort);
			// more than a browser can dial is in it
			expect(printed).toContain(b.address);
			expect(printed).toMatch(new RegExp(`/tcp/\\d+/p2p/${b.id}`));
			await enter(page, printed);
			await expect(page.getByTestId('own-relay-status')).toHaveText(SAVED, { timeout: 60000 });
			await expect(kept).toHaveCount(1);
			await expect(kept).toHaveAttribute('data-relay', b.id);
			await expect(page.getByLabel("The relay's address")).toHaveValue('');
			expect(await keptRelays(page)).toEqual([{ id: b.id, addresses: [b.address] }]);
			await expect.poll(() => reservedOn(page), { timeout: 60000, message: 'reservations on both relays' }).toEqual([a.id, b.id].sort());
			await expect(kept).toHaveAttribute('data-state', 'reserved');
			await expect(kept).toContainText('slot reserved');
		});

		await test.step('after a reload it is dialled again, and reserved', async () => {
			await page.reload();
			await page.getByRole('button', { name: 'Unlock with passkey' }).click();
			await expect.poll(() => reservedOn(page), { timeout: 90000, message: 'reservations on both relays after the reload' }).toEqual([a.id, b.id].sort());
			await openSettings(page, 'network');
			await expect(kept).toHaveCount(1);
			await expect(kept).toHaveAttribute('data-state', 'reserved');
		});

		await test.step('removed: gone from the device, and its reservation with it', async () => {
			await kept.getByTestId('own-relay-remove').click();
			await expect(kept).toHaveCount(0);
			expect(await page.evaluate(() => localStorage.getItem('decontact.relays'))).toBeNull();
			await expect.poll(() => reservedOn(page), { timeout: 60000, message: 'only the first relay is left' }).toEqual([a.id]);
			expect(await connectedTo(page)).not.toContain(b.id);
		});
	} finally {
		await person.close();
	}
});

test('her card names her relay: his app goes there by itself, and when it is the one relay he reaches, changed cards still arrive', async ({ browser }) => {
	test.setTimeout(480000);
	const { a, b } = relays();
	const [her, him] = await Promise.all([
		newPerson(browser, alice, { webRTC: false, relays: { use: [a.address] } }),
		newPerson(browser, bob, { webRTC: false, relays: { use: [a.address] } })
	]);
	try {
		await exchangeCards(her, him);
		expect(await connectedTo(him.page)).not.toContain(b.id);

		await test.step('she enters her relay: her card names it, on his device too', async () => {
			await openSettings(her.page, 'network');
			await enter(her.page, b.address);
			await expect(her.page.getByTestId('own-relay-status')).toHaveText(SAVED, { timeout: 60000 });
			expect(await relaysOnCardOf(her.page, her.did)).toEqual([b.id]);
			await expect.poll(() => relaysOnCardOf(him.page, her.did), { timeout: 90000, message: "her relay on her card in Bob's address book" }).toEqual([b.id]);
		});

		await test.step('his app goes to her relay by itself, and keeps nothing of it in his settings', async () => {
			await expect.poll(() => connectedTo(him.page), { timeout: 60000, message: "Bob's app connected to Alice's relay" }).toContain(b.id);
			expect(him.saw(`relay ${b.id} is named by 1 of our contacts`)).toBe(true);
			// it is read from her card at every start, not kept as a relay of his own
			expect(await keptRelays(him.page)).toEqual([]);
		});

		await test.step('his network loses the first relay: her relay is the one he reaches', async () => {
			await him.page.context().addInitScript((deny) => localStorage.setItem('decontact.e2e.relays', JSON.stringify({ use: [], deny })), [a.id]);
			await him.page.reload();
			await him.page.getByRole('button', { name: 'Unlock with passkey' }).click();
			await expect.poll(() => names(him.page), { timeout: 60000, message: "Bob's address book open again" }).toContain(`${alice.first} ${alice.last}`);
			await expect.poll(() => connectedTo(him.page), { timeout: 90000, message: "Bob's app connected to Alice's relay after the restart" }).toContain(b.id);
			expect(await connectedTo(him.page)).not.toContain(a.id);
		});

		await test.step('her changed card arrives at his, and his at hers', async () => {
			await changeCity(her.page, 'Neustadt');
			await expect.poll(() => cities(him.page), { timeout: 120000, message: "Alice's new city in Bob's address book" }).toContain('Neustadt');
			await changeCity(him.page, 'Altdorf');
			await expect.poll(() => cities(her.page), { timeout: 120000, message: "Bob's new city in Alice's address book" }).toContain('Altdorf');
			expect(await connectedTo(him.page)).not.toContain(a.id);
		});

		await test.step('she removes her relay: her card names none, and his app lets go of it', async () => {
			await openSettings(her.page, 'network');
			await her.page.getByTestId('own-relay-remove').click();
			await expect(her.page.getByTestId('own-relay')).toHaveCount(0);
			await expect.poll(() => relaysOnCardOf(her.page, her.did), { timeout: 30000 }).toEqual([]);
			await expect.poll(() => connectedTo(him.page), { timeout: 120000, message: "Bob's app lets go of the relay her card no longer names" }).not.toContain(b.id);
			// said once the connection is closed, a moment after it is gone
			await expect.poll(() => him.saw(`relay ${b.id} is named by none of our contacts any more`)).toBe(true);
		});
	} finally {
		await Promise.all([her.close(), him.close()]);
	}
});

test('her second device reads her relay from her card and uses it as its own; removed there, it is gone from both', async ({ browser }) => {
	test.setTimeout(480000);
	const { a, b } = relays();
	const first = await newPerson(browser, alice, { webRTC: false, relays: { use: [a.address] } });
	const context = await browser.newContext();
	try {
		let words;
		let link;
		await test.step('the first device: her relay, recovery words and a device link', async () => {
			await openSettings(first.page, 'network');
			await enter(first.page, b.address);
			await expect(first.page.getByTestId('own-relay-status')).toHaveText(SAVED, { timeout: 60000 });
			await openSettings(first.page, 'security');
			await first.page.getByRole('button', { name: 'Set up recovery words' }).click();
			words = await first.page.getByTestId('recovery-words').locator('ol li').allTextContents();
			await first.page.getByLabel('I have written the words down').check();
			await first.page.getByRole('button', { name: 'Keep these recovery words' }).click();
			await first.page.getByRole('button', { name: 'Link another device' }).click();
			link = await first.page.getByTestId('device-link').inputValue();
		});

		await browserSettings(context, { webRTC: false, relays: { use: [a.address] } });
		const page = await context.newPage();
		const lines = [];
		page.on('console', (message) => lines.push(message.text()));
		await addVirtualAuthenticator(page);
		await recordCeremonies(page);

		await test.step('the second device opens the address book: the relay comes with her card', async () => {
			await page.goto(link);
			await page.getByRole('button', { name: 'Restore with recovery words' }).click();
			await page.getByLabel('Your 24 recovery words').fill(words.join(' '));
			await page.getByRole('button', { name: 'Open with recovery words' }).click();
			expect(await didOf(page)).toBe(first.did);
			await expect.poll(() => names(page), { timeout: 90000, message: 'her card on the second device' }).toContain(`${alice.first} ${alice.last}`);
			await expect.poll(() => keptRelays(page), { timeout: 60000, message: 'her relay kept on the second device' }).toEqual([{ id: b.id, addresses: [b.address] }]);
			await expect.poll(() => reservedOn(page), { timeout: 90000, message: 'the second device holds a place on her relay' }).toContain(b.id);
			await openSettings(page, 'network');
			await expect(page.getByTestId('own-relay')).toHaveAttribute('data-relay', b.id);
		});

		await test.step('removed on the second device: gone from her card, and from the first device', async () => {
			await page.getByTestId('own-relay-remove').click();
			await expect(page.getByTestId('own-relay')).toHaveCount(0);
			await expect.poll(() => keptRelays(first.page), { timeout: 120000, message: 'the first device gives the relay up' }).toEqual([]);
			await expect.poll(() => reservedOn(first.page), { timeout: 60000, message: 'the first device holds a place on the first relay only' }).toEqual([a.id]);
			await openSettings(first.page, 'network');
			await expect(first.page.getByTestId('own-relay')).toHaveCount(0);
		});
	} finally {
		await Promise.all([first.close(), context.close()]);
	}
});

test.describe('a relay without deContact', () => {
	/** @type {import('node:child_process').ChildProcess | undefined} */
	let plain;
	let printed = '';
	const datastore = path.join(rootDir, 'test-results', 'e2e-plain-relay-datastore');
	const logPath = path.join(rootDir, 'test-results', 'plain-relay.log');

	test.beforeAll(async () => {
		rmSync(datastore, { recursive: true, force: true });
		mkdirSync(datastore, { recursive: true });
		writeFileSync(logPath, '');
		plain = spawn('node', [path.join(rootDir, 'tests', 'fixtures', 'plain-relay.mjs')], {
			cwd: datastore,
			env: {
				...process.env,
				NODE_ENV: 'development',
				RELAY_TCP_PORT: plainPorts.tcp,
				RELAY_WS_PORT: plainPorts.ws,
				RELAY_WEBRTC_PORT: plainPorts.webrtc,
				METRICS_PORT: plainPorts.http,
				DATASTORE_PATH: datastore,
				PUBSUB_TOPICS: 'todo._peer-discovery._p2p._pubsub',
				RELAY_ACCESS_CONTROLLERS: '',
				RELAY_LISTEN_IPV4: '127.0.0.1',
				RELAY_DISABLE_IPV6: 'true',
				RELAY_DISABLE_QUIC: 'true',
				RELAY_DISABLE_WEBRTC: 'true',
				RELAY_DISABLE_BOOTSTRAP: 'true',
				RELAY_DISABLE_DHT: 'true',
				RELAY_DISABLE_AUTONAT: 'true',
				disableAutoTLS: 'true',
				STRUCTURED_LOGS: 'false',
				ENABLE_GENERAL_LOGS: 'true',
				DEBUG_COLORS: 'false',
				ENABLE_SYNC_LOGS: 'true'
			},
			stdio: ['ignore', 'pipe', 'pipe']
		});
		for (const out of [plain.stdout, plain.stderr]) out?.on('data', (data) => writeFileSync(logPath, data, { flag: 'a' }));
		await expect
			.poll(
				async () => {
					printed = await addressesPage(plainPorts.http).catch(() => '');
					return printed;
				},
				{ timeout: 60000, message: `the plain relay's addresses on port ${plainPorts.http} (test-results/plain-relay.log)` }
			)
			.toContain('/ws/p2p/');
	});

	test.afterAll(() => {
		plain?.kill('SIGTERM');
	});

	test('it relays connections but keeps no address books: refused, and nothing of it stays', async ({ browser }) => {
		test.setTimeout(240000);
		const { a } = relays();
		const plainId = /\/ws\/p2p\/([A-Za-z0-9]+)/.exec(printed)?.[1];
		expect(plainId).toBeTruthy();
		const person = await newPerson(browser, alice, { webRTC: false, relays: { use: [a.address] } });
		const { page } = person;
		try {
			await expect.poll(() => reservedOn(page), { timeout: 60000 }).toEqual([a.id]);
			await openSettings(page, 'network');
			await enter(page, printed);
			const status = page.getByTestId('own-relay-status');
			await expect(status).toContainText('Asking the relay to keep your address book…', { timeout: 30000 });
			await expect(page.getByTestId('own-relays').getByText('it does not keep your address book', { exact: false })).toBeVisible({ timeout: 90000 });
			await expect(page.getByTestId('own-relay')).toHaveCount(0);
			expect(await keptRelays(page)).toEqual([]);
			// what she pasted is still there to look at
			await expect(page.getByLabel("The relay's address")).not.toHaveValue('');
			await expect.poll(() => connectedTo(page), { timeout: 30000, message: 'the plain relay is let go' }).not.toContain(plainId);
			expect(await reservedOn(page)).toEqual([a.id]);
		} finally {
			await person.close();
		}
	});
});
