import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { circleRelay } from './helpers/circle-relay.js';
import { editMyCard, exchangeCards, names, newPerson, showProfile } from './helpers/passkeys.js';

// One relay fetches from the other (#309, step 7): Alice's network reaches only relay A, Bob's
// only relay B, and the two relays are peers (orbitdb-relay 0.12, RELAY_PEERS: B stays
// connected to A). Nothing else joins the two apps: WebRTC is off, and a circuit relay has one
// hop, so a browser reaches another only through a relay both hold a reservation on.
// 1. Alice and Bob exchange cards on relay A; Bob's app reaches relay B too, which takes his
//    address book.
// 2. The relays pass a change on: Bob sleeps, Alice changes her city. Her card goes into Bob's
//    book (her card for him lives there, sealed to him) on relay A, and relay B, which holds
//    his book, gets it from A by itself. Alice's app closes; Bob wakes up on relay B alone and
//    reads the new city.
// 3. A relay fetches what it is asked for: Bob sleeps again, relay B starts anew and holds no
//    book open, Alice changes her city once more and closes. Bob wakes up on relay B alone:
//    B opens his book and gets the new entry from A, and Bob reads the newer city.
// Relay A is the suite's first relay; relay B is started here (helpers/circle-relay.js).

const people = {
	alice: { first: 'Alice', last: 'Wolkenfabrik', city: 'Musterstadt' },
	bob: { first: 'Bob', last: 'Stromwerk', city: 'Beispielstadt' }
};
const fullName = (person) => `${person.first} ${person.last}`;
const relayB = circleRelay('peer-relay');
const relayBPort = process.env.E2E_CIRCLE_RELAY_HTTP_PORT || '29312';

/** relay A, the suite's first relay, as the E2E server wrote it */
function relayA() {
	const info = JSON.parse(readFileSync(path.join(process.cwd(), 'test-results', 'e2e-relays.json'), 'utf8'));
	return { address: info.first.address, id: info.first.address.split('/p2p/').at(-1), port: process.env.E2E_RELAY_HTTP_PORT || '29300' };
}

/** the browser WebSocket address of what a relay's page prints */
const wsAddressOf = (printed) => printed.split(/[\s",[\]]+/).find((address) => address.includes('/ws/p2p/'));

/** the peers this page is connected to */
const connectedTo = (page) => page.evaluate(() => (window.orbitdb?.ipfs?.libp2p?.getPeers() ?? []).map(String));

/** the cities on the cards in this browser's own address book */
function cities(page) {
	return page.evaluate(async () => (window.mydb ? (await window.mydb.all()).map((record) => record.value.addresses?.[0]?.city ?? record.value.city) : []));
}

/** the hashes of every entry of the book at `address`, as this page holds it */
const entriesOf = (page, address) => page.evaluate((address) => window.__decontactE2E.entries(address), address);

/** the hashes of the entries that hold the documents of the book at `address` now, as this page has it */
const currentOf = (page, address) => page.evaluate(async (address) => (await window.__decontactE2E.all(address)).map((record) => record.hash), address);

/**
 * Whether the relay whose HTTP port is `port` holds each of the entries `hashes` of the book at
 * `address`. The relay looks among the documents its copy holds now (orbitdb-relay's
 * /pinning/has-entry), so only entries no newer one replaced are asked for; and one at a time,
 * as the relay answers few such questions of one client at once.
 */
async function relayHolds(port, address, hashes) {
	for (const hash of hashes) {
		const response = await fetch(`http://127.0.0.1:${port}/pinning/has-entry`, {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({ dbAddress: address, entryHash: hash })
		}).catch(() => undefined);
		if (!response?.ok || (await response.json()).hasEntry !== true) return false;
	}
	return true;
}
/** how often a relay is asked: it takes 20 such questions of one client in 10 s */
const ASK_RELAY = { intervals: [3000] };

/**
 * Alice changes the city on her own card, and her app writes it into Bob's book: the entries
 * of his book that came with it, as her page holds them
 */
async function changeCity(alice, bookOfBob, city) {
	const before = new Set(await entriesOf(alice.page, bookOfBob));
	const written = alice.lines.filter((line) => line.includes(`updated our card in ${bookOfBob}`)).length;
	await editMyCard(alice.page);
	await alice.page.getByPlaceholder('Enter city...').fill(city);
	await alice.page.getByRole('button', { name: 'Update' }).click();
	await showProfile(alice.page);
	await expect(alice.page.getByTestId('my-card-details')).toContainText(city, { timeout: 30000 });
	await expect
		.poll(() => alice.lines.filter((line) => line.includes(`updated our card in ${bookOfBob}`)).length, { timeout: 60000, message: "Alice's card written into Bob's book" })
		.toBeGreaterThan(written);
	// the new entries that hold a document now: her card, not a step on the way to it
	const added = (await currentOf(alice.page, bookOfBob)).filter((hash) => !before.has(hash));
	expect(added.length, "the entry of Alice's new card in Bob's book").toBeGreaterThan(0);
	return added;
}

/** the app is closed: the page goes, the browser and its data stay */
async function sleep(person) {
	await person.page.goto('about:blank');
}

/** the app opened again, and unlocked */
async function wake(person, who) {
	await person.page.goto(process.env.PAGE_URL);
	await person.page.getByRole('button', { name: 'Unlock with passkey' }).click();
	await expect.poll(() => names(person.page), { timeout: 60000, message: `${who}'s address book open again` }).toContain(fullName(people[who.toLowerCase()]));
}

/** relay B, connected to relay A: what its page prints of its addresses once it is */
async function startRelayB(a) {
	const printed = await relayB.start(undefined, { env: { RELAY_PEERS: a.address, DEBUG: 'le-space:relay:peer-relays' } });
	await expect.poll(() => relayB.log(), { timeout: 60000, message: 'relay B connected to relay A (test-results/peer-relay.log)' }).toContain(`connected to ${a.id}`);
	return printed;
}

test.afterEach(() => relayB.stop());

test('Alice on relay A, Bob on relay B: the relays pass her changed card on, and B fetches what A holds when it is asked', async ({ browser }) => {
	test.setTimeout(900000);
	const a = relayA();
	relayB.reset();
	const b = { address: wsAddressOf(await startRelayB(a)) };
	b.id = b.address.split('/p2p/').at(-1);
	const alice = await newPerson(browser, people.alice, { webRTC: false, relays: { use: [a.address], deny: [b.id] } });
	const bob = await newPerson(browser, people.bob, { webRTC: false, relays: { use: [a.address, b.address] } });
	try {
		let bookOfBob;
		await test.step('they exchange cards on relay A; relay B takes Bob\'s book', async () => {
			await exchangeCards(alice, bob);
			bookOfBob = await bob.page.evaluate(() => window.mydb.address);
			const current = await currentOf(bob.page, bookOfBob);
			await expect.poll(() => relayHolds(relayBPort, bookOfBob, current), { ...ASK_RELAY, timeout: 120000, message: "Bob's book, with Alice's card, on relay B" }).toBe(true);
			expect(await connectedTo(alice.page)).not.toContain(b.id);
		});

		await test.step('the relays pass a change on: Bob sleeps, Alice moves, and B has it from A', async () => {
			await sleep(bob);
			const written = await changeCity(alice, bookOfBob, 'Neustadt');
			await expect.poll(() => relayHolds(a.port, bookOfBob, written), { ...ASK_RELAY, timeout: 60000, message: 'the new entry on relay A' }).toBe(true);
			// Alice never reached relay B: what B holds of it came from A
			expect(await connectedTo(alice.page)).not.toContain(b.id);
			await expect.poll(() => relayHolds(relayBPort, bookOfBob, written), { ...ASK_RELAY, timeout: 60000, message: 'the new entry on relay B, from relay A' }).toBe(true);
			await sleep(alice);
		});

		await test.step('Bob wakes up on relay B alone, while Alice is gone, and reads her new city', async () => {
			await bob.page.context().addInitScript((relays) => localStorage.setItem('decontact.e2e.relays', JSON.stringify(relays)), { use: [b.address], deny: [a.id] });
			await wake(bob, 'Bob');
			await expect.poll(() => cities(bob.page), { timeout: 120000, message: "Alice's new city in Bob's address book" }).toContain('Neustadt');
			expect(await connectedTo(bob.page)).not.toContain(a.id);
		});

		await test.step('a relay fetches what it is asked for: B starts anew, Alice moves again, and Bob reads it through B', async () => {
			await sleep(bob);
			// relay B holds no book open after a start: it opens one when an app asks for it
			await relayB.stop();
			relayB.clearLog();
			await startRelayB(a);
			await wake(alice, 'Alice');
			const written = await changeCity(alice, bookOfBob, 'Altdorf');
			await expect.poll(() => relayHolds(a.port, bookOfBob, written), { ...ASK_RELAY, timeout: 60000, message: 'the newer entry on relay A' }).toBe(true);
			expect(await connectedTo(alice.page)).not.toContain(b.id);
			await sleep(alice);
			await wake(bob, 'Bob');
			await expect.poll(() => cities(bob.page), { timeout: 120000, message: "Alice's newer city in Bob's address book, through relay B" }).toContain('Altdorf');
			expect(await connectedTo(bob.page)).not.toContain(a.id);
		});
	} finally {
		const shown = (person) => JSON.stringify(person.lines.filter((line) => /relay|our card|could not|sync|book/i.test(line)).slice(-12), null, 1);
		console.log(`Alice: ${shown(alice)}\nBob: ${shown(bob)}`);
		await Promise.all([alice.close(), bob.close()]);
	}
});
