import { test, expect } from './helpers/policy.js';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { didOf, editMyCard, exchangeCards, forgetThisDevice, names, newPerson, showProfile } from './helpers/passkeys.js';
import { times } from './helpers/onboarding.js';

// A change of the own card made while the browser reaches nobody (card-owed.js). Bob has
// Alice as a contact; his browser starts without a relay, so it reaches neither a relay nor
// her, and he changes his card. With the connection back she gets the change, and he does
// not have to change his card again.
// 1. From the browser he always used: his copy of her book holds his card, so the change is
//    written into the copy at once and waits there. Nothing is owed, and nothing is written
//    a second time when the connection is back.
// 2. From a browser that started with nothing (the app on a phone's Home Screen, a browser
//    restored with the passkey): his copy of her book is new and does not hold his card,
//    with the invitation that lets him write there. The change cannot be written; the
//    browser keeps that her book is owed it, the address and nothing of the card. With the
//    connection back the app tries again by itself, once.
//
// The copy of step 2 is posed: whether the restored browser has opened her book by then,
// and filled it from the relay, depends on what came first at its start. The test takes the
// copy's heads and index away (IndexedDB), which leaves what a device has at first.

const relayHttp = `http://127.0.0.1:${process.env.E2E_RELAY_HTTP_PORT || '29300'}`;
/** where the browser keeps the books it owes a change of the card (card-owed.js) */
const OWED_KEY = 'decontact.card-owed.v1';
const people = {
	alice: { first: 'Alice', last: 'Wolkenfabrik', city: 'Musterstadt' },
	bob: { first: 'Bob', last: 'Stromwerk', city: 'Beispielort' }
};
const fullName = ({ first, last }) => `${first} ${last}`;

test('a change of the own card made without a connection reaches the contact once the connection is back', async ({ browser }) => {
	test.setTimeout(720000);
	const alice = await newPerson(browser, people.alice);
	const bob = await newPerson(browser, people.bob);
	try {
		await exchangeCards(bob, alice);
		const alicesBook = await alice.page.evaluate(() => window.mydb.address);
		const bobsBook = await bob.page.evaluate(() => window.mydb.address);
		const written = () => times(bob, `updated our card in ${alicesBook}`);

		await test.step('without a connection, Bob changes his card: it waits in his copy of her book', async () => {
			await startAgain(bob.page, { relays: false });
			const before = written();
			await changeCity(bob.page, 'Neustadt am Beispiel');
			await expect.poll(written, { timeout: 30000, message: "his card in his copy of Alice's book" }).toBe(before + 1);
			expect(await owedBooks(bob.page)).toEqual([]);
			expect(await peers(bob.page), 'peers of a browser without a relay').toBe(0);
			expect(await cities(alice.page)).not.toContain('Neustadt am Beispiel');
		});

		await test.step('the connection is back: Alice gets the change, and nothing is written again', async () => {
			const before = written();
			await startAgain(bob.page, { relays: true });
			await expect.poll(() => cities(alice.page), { timeout: 120000, message: "Bob's new city in Alice's book" }).toContain('Neustadt am Beispiel');
			expect(written()).toBe(before);
		});

		await test.step('Bob opens the app where nothing was kept, and signs in with his passkey', async () => {
			// the relay holds every document of his book, his changed card among them: the restored browser gets them there
			await expect.poll(() => missingOnRelay(bob.page, bobsBook), { timeout: 120000, message: "Bob's book on the relay" }).toEqual([]);
			await forgetThisDevice(bob.page);
			await bob.page.goto(process.env.PAGE_URL);
			await bob.page.getByRole('button', { name: 'Sign in with an existing passkey' }).click();
			expect(await didOf(bob.page)).toBe(bob.did);
			await expect
				.poll(() => names(bob.page), { timeout: 120000, message: 'his address book, back from the relay' })
				.toEqual(expect.arrayContaining([fullName(people.alice), fullName(people.bob)]));
			await expect.poll(() => cities(bob.page), { timeout: 60000, message: 'his card as he last changed it' }).toContain('Neustadt am Beispiel');
		});

		await test.step('without a connection again, he changes his card: it cannot be written, and her book is owed the change', async () => {
			await startAgain(bob.page, { relays: false, emptyCopyOf: alicesBook });
			const before = written();
			// the form waits for the books it writes into, and a book never opened here takes its
			// time without a relay; the app notes her book as owed before it opens any
			await changeCity(bob.page, 'Altstadt am Beispiel', { saved: 120000 });
			await expect.poll(() => owedBooks(bob.page), { timeout: 30000, message: 'the books owed the change' }).toEqual([alicesBook]);
			// what the browser keeps of it: her book's address and the change's number, nothing of the card
			const kept = await bob.page.evaluate((key) => localStorage.getItem(key), OWED_KEY);
			expect(Object.keys(JSON.parse(kept)).sort()).toEqual(['books', 'changes']);
			for (const text of ['Altstadt', people.bob.first, people.bob.last, bob.did, alice.did]) expect(kept).not.toContain(text);
			expect(await peers(bob.page), 'peers of a browser without a relay').toBe(0);
			expect(written()).toBe(before);
			expect(await cities(alice.page)).not.toContain('Altstadt am Beispiel');
			// His card names this device by now (devices.js), which a start sees to once the books
			// are followed. So the next start has no reason of its own to write his card.
			await expect.poll(() => cardNamesThisDevice(bob.page), { timeout: 120000, message: 'this device in his own card' }).toBe(true);
		});

		await test.step('the connection is back: the app tries again by itself, once, and Alice gets the change', async () => {
			const before = written();
			const tries = times(bob, `our card in ${alicesBook} is owed a change: trying again`);
			await startAgain(bob.page, { relays: true });
			await expect.poll(() => cities(alice.page), { timeout: 180000, message: "Bob's new city in Alice's book" }).toContain('Altstadt am Beispiel');
			expect(times(bob, `our card in ${alicesBook} is owed a change: trying again`)).toBeGreaterThan(tries);
			await expect.poll(() => owedBooks(bob.page), { timeout: 30000, message: 'the books owed the change' }).toEqual([]);
			// one write, and the news of it starts no other: Alice's own changes arrive meanwhile
			await changeCity(alice.page, 'Hafenstadt am Beispiel');
			await expect.poll(() => cities(bob.page), { timeout: 120000, message: "Alice's new city in Bob's book" }).toContain('Hafenstadt am Beispiel');
			expect(written()).toBe(before + 1);
		});
	} catch (error) {
		// how far his card got
		const shown = bob.lines.filter((line) => /our card|could not|error while loading|catch up/i.test(line)).slice(-25);
		console.log(`Bob: ${JSON.stringify(shown, null, 1)}`);
		throw error;
	} finally {
		await Promise.all([alice, bob].map((person) => person.close()));
	}
});

/** the peer ids of the suite's relays, as the E2E server wrote them */
function suiteRelays() {
	const info = JSON.parse(readFileSync(path.join(process.cwd(), 'test-results', 'e2e-relays.json'), 'utf8'));
	return Object.values(info).map((relay) => relay.address.split('/p2p/').at(-1));
}

/**
 * The app started again and the address book opened with the passkey: with the suite's
 * relays, or with a network that reaches none of them (p2p-operations.js testRelays), so
 * that this browser reaches nobody. `emptyCopyOf`: this browser's copy of that book is left
 * as a device has it at first, without heads and index; its blocks stay.
 *
 * From a static file of the same origin: the app holds its databases open.
 */
async function startAgain(page, { relays, emptyCopyOf }) {
	await page.goto(new URL('manifest.json', process.env.PAGE_URL).toString());
	await page.evaluate(
		async ({ deny, book }) => {
			if (deny) localStorage.setItem('decontact.e2e.relays', JSON.stringify({ deny }));
			else localStorage.removeItem('decontact.e2e.relays');
			if (!book) return;
			for (const { name } of await indexedDB.databases()) {
				if (!name?.includes(`${book}/`)) continue;
				await new Promise((resolve, reject) => {
					const request = indexedDB.deleteDatabase(name);
					request.onsuccess = () => resolve(undefined);
					request.onerror = () => reject(request.error);
					request.onblocked = () => reject(new Error(`${name} is still open`));
				});
			}
		},
		{ deny: relays ? undefined : suiteRelays(), book: emptyCopyOf }
	);
	await page.goto(process.env.PAGE_URL);
	await page.getByRole('button', { name: 'Unlock with passkey' }).click();
	await expect.poll(() => names(page), { timeout: 60000, message: 'the address book open again' }).toContainEqual(expect.stringContaining(people.bob.last));
}

/** this person changes the city on their own card and saves it; `saved`: how long the form may take to close */
async function changeCity(page, city, { saved = 30000 } = {}) {
	await editMyCard(page);
	await page.getByPlaceholder('Enter city...').fill(city);
	await page.getByRole('button', { name: 'Update' }).click();
	await showProfile(page);
	await expect(page.getByTestId('my-card-details')).toContainText(city, { timeout: saved });
}

/** the cities on the cards in this browser's own address book */
function cities(page) {
	return page.evaluate(async () => (window.mydb ? (await window.mydb.all()).map((record) => record.value.addresses?.[0]?.city ?? record.value.city) : []));
}

/** the books this browser owes a change of the own card, as it keeps them */
function owedBooks(page) {
	return page.evaluate((key) => Object.keys(JSON.parse(localStorage.getItem(key) ?? '{}').books ?? {}), OWED_KEY);
}

/** whether this browser's own card names this device, the peer contacts send their requests to */
function cardNamesThisDevice(page) {
	return page.evaluate(async () => {
		const me = window.orbitdb.identity.id;
		const peer = window.helia.libp2p.peerId.toString();
		const own = (await window.mydb.all()).map((record) => record.value).find((card) => card.owner === me && card.own);
		return (own?.devices ?? []).some((device) => device.peer === peer);
	});
}

/** how many peers this browser is connected to */
function peers(page) {
	return page.evaluate(() => window.helia.libp2p.getPeers().length);
}

/**
 * The documents of a book, as this page has it, that the relay does not hold: by the hash of
 * the entry that wrote each, which is what the relay answers for (its documents, not its log).
 */
async function missingOnRelay(page, address) {
	const hashes = await page.evaluate(async (address) => (await window.__decontactE2E.all(address)).map((doc) => doc.hash), address);
	if (hashes.length === 0) return ['(the page has no document)'];
	const held = await Promise.all(
		hashes.map(async (entryHash) => {
			const response = await fetch(`${relayHttp}/pinning/has-entry`, {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ dbAddress: address, entryHash })
			});
			return response.ok && (await response.json()).hasEntry === true;
		})
	);
	return hashes.filter((hash, index) => !held[index]);
}
