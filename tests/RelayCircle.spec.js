import { test, expect } from '@playwright/test';
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { exchangeCards, newPerson } from './helpers/passkeys.js';
import { openSettings } from './helpers/settings.js';

// Who a relay keeps address books for (#228, step 3; src/relay-circle.js). The spec starts a
// third relay, src/relay.js with RELAY_OWNER_DIDS set to Alice's DID, and each person tries to
// enter it as a relay of their own: the app saves a relay only if it holds their address book
// (tests/OwnRelay.spec.js), so "saved" and "refused" are what the relay decided.
// 1. Alice, the owner, is taken. Dave, whom nobody knows, is refused, and the app says why.
// 2. Bob exchanged cards with Alice: taken. Carol exchanged cards with Bob only: taken, two
//    steps from the owner. Dave exchanged cards with Carol: three steps, still refused.
// 3. The relay started again goes by what it noted in decontact-circle.json: Carol, whose
//    way in the relay is not shown again, is taken again.
// Everybody also reaches the suite's first relay, where the cards are exchanged. WebRTC is off.

const people = {
	alice: { first: 'Alice', last: 'Wolkenfabrik', city: 'Musterstadt' },
	bob: { first: 'Bob', last: 'Sternwarte', city: 'Beispielstadt' },
	carol: { first: 'Carol', last: 'Leuchtturm', city: 'Neustadt' },
	dave: { first: 'Dave', last: 'Windrad', city: 'Altdorf' }
};
const rootDir = process.cwd();
const ports = {
	http: process.env.E2E_CIRCLE_RELAY_HTTP_PORT || '29312',
	tcp: process.env.E2E_CIRCLE_RELAY_TCP_PORT || '29313',
	ws: process.env.E2E_CIRCLE_RELAY_WS_PORT || '29314',
	webrtc: process.env.E2E_CIRCLE_RELAY_WEBRTC_PORT || '29315'
};
const datastore = path.join(rootDir, 'test-results', 'e2e-circle-relay-datastore');
const logPath = path.join(rootDir, 'test-results', 'circle-relay.log');
const circlePath = path.join(datastore, 'decontact-circle.json');
const SAVED = 'Saved. deContact dials this relay first from now on';
const REFUSED = 'it does not keep your address book';

/** the suite's first relay, as the E2E server wrote it */
function firstRelay() {
	const info = JSON.parse(readFileSync(path.join(rootDir, 'test-results', 'e2e-relays.json'), 'utf8'));
	return info.first.address;
}

/** @type {import('node:child_process').ChildProcess | undefined} */
let relay;

/** src/relay.js for `owner`, on the spec's ports and its own data; resolves with what its page prints of its addresses */
async function startRelayFor(owner) {
	relay = spawn('node', [path.join(rootDir, 'src', 'relay.js'), '--test'], {
		cwd: datastore,
		env: {
			...process.env,
			NODE_ENV: 'development',
			RELAY_OWNER_DIDS: owner,
			RELAY_TCP_PORT: ports.tcp,
			RELAY_WS_PORT: ports.ws,
			RELAY_WEBRTC_PORT: ports.webrtc,
			METRICS_PORT: ports.http,
			DATASTORE_PATH: datastore,
			PUBSUB_TOPICS: 'todo._peer-discovery._p2p._pubsub',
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
	for (const out of [relay.stdout, relay.stderr]) out?.on('data', (data) => writeFileSync(logPath, data, { flag: 'a' }));
	let printed = '';
	await expect
		.poll(
			async () => {
				printed = await fetch(`http://127.0.0.1:${ports.http}/multiaddrs`)
					.then((response) => response.text())
					.catch(() => '');
				return printed;
			},
			{ timeout: 60000, message: `the relay's addresses on port ${ports.http} (test-results/circle-relay.log)` }
		)
		.toContain('/ws/p2p/');
	return printed;
}

async function stopRelay() {
	const stopped = relay;
	relay = undefined;
	if (!stopped || stopped.exitCode !== null) return;
	const gone = new Promise((resolve) => stopped.once('exit', resolve));
	stopped.kill('SIGTERM');
	await gone;
}

const relayLog = () => readFileSync(logPath, 'utf8');
/** what the relay noted of the books, as it keeps it; undefined before it noted anything */
function noted() {
	try {
		return JSON.parse(readFileSync(circlePath, 'utf8')).books;
	} catch {
		return undefined;
	}
}

/** the person pastes the relay's addresses under Settings → Network and has them checked */
async function enter(page, text) {
	await openSettings(page, 'network');
	await page.getByLabel("The relay's address").fill(text);
	await page.getByTestId('own-relay-add').click();
}

async function taken(page, text, who) {
	await enter(page, text);
	await expect(page.getByTestId('own-relay-status'), `${who} is taken by the relay`).toContainText(SAVED, { timeout: 90000 });
	await expect(page.getByTestId('own-relay')).toHaveCount(1);
}

async function refused(page, text, who) {
	await enter(page, text);
	// asked anew: what an earlier try left on the page is gone
	await expect(page.getByTestId('own-relay-status')).toContainText('Asking the relay to keep your address book…', { timeout: 30000 });
	await expect(page.getByTestId('own-relays').getByText(REFUSED, { exact: false }), `${who} is refused by the relay`).toBeVisible({ timeout: 90000 });
	await expect(page.getByTestId('own-relay')).toHaveCount(0);
}

test.afterEach(stopRelay);

test("a relay run for Alice keeps the books of her contacts and of theirs, and nobody else's", async ({ browser }) => {
	test.setTimeout(900000);
	rmSync(datastore, { recursive: true, force: true });
	mkdirSync(datastore, { recursive: true });
	writeFileSync(logPath, '');
	const settings = { webRTC: false, relays: { use: [firstRelay()] } };
	const [alice, bob, carol, dave] = await Promise.all(Object.values(people).map((person) => newPerson(browser, person, settings)));
	try {
		let printed = await startRelayFor(alice.did);
		expect(relayLog()).toContain('keeps the address books of 1 owner(s) and of whoever is up to 2 step(s) from them');

		await test.step('the owner is taken; somebody nobody knows is refused, and told why', async () => {
			await taken(alice.page, printed, 'Alice');
			await refused(dave.page, printed, 'Dave');
			await expect.poll(relayLog, { timeout: 30000 }).toContain(`not keeping the address book of ${dave.did}: outside the circle`);
		});

		await test.step('her contact is taken', async () => {
			await exchangeCards(alice, bob);
			await taken(bob.page, printed, 'Bob');
			await expect.poll(() => Object.keys(noted()?.[alice.did] ?? {}), { timeout: 30000, message: 'what the relay noted of her book' }).toContain(`contact:${bob.did}`);
		});

		await test.step("her contact's contact is taken, two steps from her", async () => {
			await exchangeCards(bob, carol);
			await taken(carol.page, printed, 'Carol');
			await expect.poll(() => Object.keys(noted()?.[bob.did] ?? {}), { timeout: 30000, message: "what the relay noted of Bob's book" }).toContain(`contact:${carol.did}`);
			expect(Object.keys(noted()[alice.did])).not.toContain(`contact:${carol.did}`);
		});

		await test.step('three steps from her is outside', async () => {
			await exchangeCards(carol, dave);
			// Carol's book with his card in it reaches the relay, and still does not let him in
			await expect.poll(() => Object.keys(noted()?.[carol.did] ?? {}), { timeout: 90000, message: "what the relay noted of Carol's book" }).toContain(`contact:${dave.did}`);
			await refused(dave.page, printed, 'Dave');
		});

		await test.step('started again, the relay goes by what it noted', async () => {
			await openSettings(carol.page, 'network');
			await carol.page.getByTestId('own-relay-remove').click();
			await expect(carol.page.getByTestId('own-relay')).toHaveCount(0);
			await stopRelay();
			writeFileSync(logPath, '');
			printed = await startRelayFor(alice.did);
			expect(relayLog()).toContain('1 + 1 + 1 people so far');
			await taken(carol.page, printed, 'Carol');
			await refused(dave.page, printed, 'Dave');
		});

		await test.step('without its notes and its logs, with the blocks only, it learns the circle again from the apps', async () => {
			await stopRelay();
			rmSync(circlePath);
			rmSync(path.join(datastore, 'orbitdb'), { recursive: true });
			writeFileSync(logPath, '');
			printed = await startRelayFor(alice.did);
			expect(relayLog()).toContain('1 + 0 + 0 people so far');
			// her app dials its relay again and hands her book over: every entry is checked anew
			await expect.poll(() => Object.keys(noted()?.[alice.did] ?? {}), { timeout: 180000, message: 'what the relay noted of her book again' }).toContain(`contact:${bob.did}`);
			await expect.poll(() => Object.keys(noted()?.[bob.did] ?? {}), { timeout: 180000, message: "what the relay noted of Bob's book again" }).toContain(`contact:${carol.did}`);
		});
	} finally {
		await Promise.all([alice, bob, carol, dave].map((person) => person.close()));
	}
});
