import { test, expect } from '@playwright/test';
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { newPerson } from './helpers/passkeys.js';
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
// WebRTC is off: everything goes through the relays.

const alice = { first: 'Alice', last: 'Wolkenfabrik', city: 'Musterstadt' };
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
			await expect(page.getByTestId('own-relay-status')).toHaveText('Saved on this device. deContact dials this relay first from now on.', { timeout: 60000 });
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
			await expect(page.getByTestId('own-relays').getByText('it does not keep deContact address books', { exact: false })).toBeVisible({ timeout: 90000 });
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
