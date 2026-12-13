import { test, expect } from '@playwright/test';
import { readFileSync, rmSync } from 'node:fs';
import path from 'node:path';
import { circleRelay } from './helpers/circle-relay.js';
import { exchangeCards, newPerson } from './helpers/passkeys.js';
import { openSettings } from './helpers/settings.js';

// Who a relay keeps address books for (#228, step 3; src/relay-circle.js). The spec starts a
// third relay, src/relay.js with RELAY_OWNER_DIDS set to Alice's DID, and each person tries to
// enter it as a relay of their own: the app saves a relay only if it holds their address book
// (tests/OwnRelay.spec.js), so "saved" and "refused" are what the relay decided.
// 1. Alice, the owner, is taken. Dave, whom nobody knows, is refused, and the app says why.
// 2. Bob exchanged cards with Alice: taken. Carol exchanged cards with Bob only: taken, two
//    steps from the owner. Dave exchanged cards with Carol: three steps, still refused.
// 3. The relay started again goes by what it kept in decontact-circle.json: Carol, whose
//    way in the relay is not told again, is taken again.
// Who is whose contact, the relay has from the people's apps (#273, lib/network/circle-list.js):
// the books say it no longer, and the spec checks that the keys the relay notes name nobody.
// Everybody also reaches the suite's first relay, where the cards are exchanged. WebRTC is off.

const people = {
	alice: { first: 'Alice', last: 'Wolkenfabrik', city: 'Musterstadt' },
	bob: { first: 'Bob', last: 'Sternwarte', city: 'Beispielstadt' },
	carol: { first: 'Carol', last: 'Leuchtturm', city: 'Neustadt' },
	dave: { first: 'Dave', last: 'Windrad', city: 'Altdorf' }
};
const rootDir = process.cwd();
const relay = circleRelay('circle-relay');
const { datastore, circlePath } = relay;
const SAVED = 'Saved. deContact dials this relay first from now on';
const REFUSED = 'it does not keep your address book';

/** the suite's first relay, as the E2E server wrote it */
function firstRelay() {
	const info = JSON.parse(readFileSync(path.join(rootDir, 'test-results', 'e2e-relays.json'), 'utf8'));
	return info.first.address;
}

const startRelayFor = relay.start;
const stopRelay = relay.stop;
const relayLog = relay.log;

/** what the relay keeps of its circle: `{ books, lists }`; undefined before it kept anything */
function kept() {
	try {
		return JSON.parse(readFileSync(circlePath, 'utf8'));
	} catch {
		return undefined;
	}
}

/** whom `person` told the relay to keep the books of; none before they said so */
const toldBy = (person) => kept()?.lists?.[person.did]?.[1] ?? [];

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
	relay.reset();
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
			await expect.poll(() => toldBy(alice), { timeout: 30000, message: 'whom her app told the relay of' }).toEqual([bob.did]);
			// her book says no more who he is: his card lies under a DID he has there alone
			const keys = Object.keys(kept().books?.[alice.did] ?? {});
			expect(keys.join(' ')).not.toContain(bob.did);
		});

		await test.step("her contact's contact is taken, two steps from her", async () => {
			await exchangeCards(bob, carol);
			await taken(carol.page, printed, 'Carol');
			await expect.poll(() => toldBy(bob).sort(), { timeout: 30000, message: "whom Bob's app told the relay of" }).toEqual([alice.did, carol.did].sort());
			expect(toldBy(alice)).toEqual([bob.did]);
		});

		await test.step('three steps from her is outside', async () => {
			await exchangeCards(carol, dave);
			// Carol's book with his card in it reaches the relay, and still does not let him in
			await expect.poll(() => Object.keys(kept().books?.[carol.did] ?? {}).length, { timeout: 90000, message: "what the relay noted of Carol's book" }).toBeGreaterThan(0);
			await refused(dave.page, printed, 'Dave');
			// whom she knows is of no use to the relay where she stands, and it keeps no list of hers
			expect(toldBy(carol)).toEqual([]);
			expect(JSON.stringify(kept())).not.toContain(dave.did);
		});

		await test.step('started again, the relay goes by what it noted', async () => {
			await openSettings(carol.page, 'network');
			await carol.page.getByTestId('own-relay-remove').click();
			await expect(carol.page.getByTestId('own-relay')).toHaveCount(0);
			await stopRelay();
			relay.clearLog();
			printed = await startRelayFor(alice.did);
			expect(relayLog()).toContain('1 + 1 + 1 people so far');
			await taken(carol.page, printed, 'Carol');
			await refused(dave.page, printed, 'Dave');
		});

		await test.step('without its notes and its logs, with the blocks only, it learns the circle again from the apps', async () => {
			await stopRelay();
			rmSync(circlePath);
			rmSync(path.join(datastore, 'orbitdb'), { recursive: true });
			relay.clearLog();
			printed = await startRelayFor(alice.did);
			expect(relayLog()).toContain('1 + 0 + 0 people so far');
			// her app dials its relay again, hands her book over and says again whom she knows
			await expect.poll(() => toldBy(alice), { timeout: 180000, message: 'whom her app told the relay of again' }).toEqual([bob.did]);
			await expect.poll(() => toldBy(bob).sort(), { timeout: 180000, message: "whom Bob's app told the relay of again" }).toEqual([alice.did, carol.did].sort());
		});
	} finally {
		await Promise.all([alice, bob, carol, dave].map((person) => person.close()));
	}
});
