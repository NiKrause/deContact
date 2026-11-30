import { test, expect } from './helpers/policy.js';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { exchangeCards, names, newPerson, openContact } from './helpers/passkeys.js';

// What removing a contact leaves in the browser (src/lib/network/removed-books.js). The app
// keeps a copy of each contact's book; once a relay holds all of it, our deletion of our
// card among it, the copy of a removed contact's book goes: its IndexedDB databases and its
// blocks.
// 1. Alice exchanges cards with Bob and Carol: her browser holds a copy of each one's book.
// 2. Alice removes Bob, with the relay there: the copy of his book goes, and Alice is gone
//    from Bob's list.
// 3. Alice's browser starts again without a relay, and she removes Carol: no relay holds
//    her deletion, so the copy stays.
// 4. The next start, with the relay: the copy goes, and Alice is gone from Carol's list.

const people = {
	alice: { first: 'Alice', last: 'Wolkenfabrik', city: 'Musterstadt' },
	bob: { first: 'Bob', last: 'Stromwerk', city: 'Beispielort' },
	carol: { first: 'Carol', last: 'Beispiel', city: 'Example City' }
};
const fullName = ({ first, last }) => `${first} ${last}`;

/** the peer ids of the suite's relays, as the E2E server wrote them */
function suiteRelays() {
	const info = JSON.parse(readFileSync(path.join(process.cwd(), 'test-results', 'e2e-relays.json'), 'utf8'));
	return Object.values(info).map((relay) => relay.address.split('/p2p/').at(-1));
}

test("a removed contact's book leaves no copy behind, once a relay holds the removal", async ({ browser }) => {
	test.setTimeout(600000);
	const alice = await newPerson(browser, people.alice);
	const bob = await newPerson(browser, people.bob);
	const carol = await newPerson(browser, people.carol);
	try {
		const bobsBook = await bookOf(bob.page);
		const carolsBook = await bookOf(carol.page);
		await test.step('Alice exchanges cards with Bob and Carol', async () => {
			await exchangeCards(bob, alice);
			await exchangeCards(carol, alice);
			await expect.poll(() => copies(alice.page), { timeout: 60000, message: "Alice's copies of their books" }).toEqual(
				expect.arrayContaining([bobsBook, carolsBook])
			);
		});

		await test.step('Alice removes Bob: the copy of his book goes, once the relay holds it', async () => {
			const entries = await entriesOf(alice.page, bobsBook);
			expect(entries.length).toBeGreaterThan(0);
			await remove(alice.page, people.bob);
			await expect.poll(() => alice.saw(`forgot our copy of the address book of ${bob.did}`), { timeout: 90000 }).toBe(true);
			expect(await copies(alice.page)).not.toContain(bobsBook);
			expect(await heldBlocks(alice.page, entries)).toEqual([]);
			await expect.poll(() => names(bob.page), { timeout: 90000, message: "Alice in Bob's book" }).not.toContain(fullName(people.alice));
		});

		let entries;
		await test.step('without a relay, Alice removes Carol: the copy of her book stays', async () => {
			await alice.page.evaluate((deny) => localStorage.setItem('decontact.e2e.relays', JSON.stringify({ deny })), suiteRelays());
			await unlockAgain(alice.page);
			await remove(alice.page, people.carol);
			await expect.poll(() => alice.saw(`kept our copy of the address book of ${carol.did} for now`), { timeout: 90000 }).toBe(true);
			expect(await copies(alice.page)).toContain(carolsBook);
			entries = await entriesOf(alice.page, carolsBook);
			expect(await heldBlocks(alice.page, entries)).toEqual(entries);
			// Carol keeps Alice's card meanwhile: the deletion waits in Alice's copy
			expect(await names(carol.page)).toContain(fullName(people.alice));
		});

		await test.step('the next start, with the relay: the copy goes, and Alice is gone from Carol\'s list', async () => {
			await alice.page.evaluate(() => localStorage.removeItem('decontact.e2e.relays'));
			await unlockAgain(alice.page);
			await expect.poll(() => alice.saw(`forgot our copy of the address book of ${carol.did}`), { timeout: 180000 }).toBe(true);
			expect(await copies(alice.page)).not.toContain(carolsBook);
			expect(await heldBlocks(alice.page, entries)).toEqual([]);
			await expect.poll(() => names(carol.page), { timeout: 90000, message: "Alice in Carol's book" }).not.toContain(fullName(people.alice));
		});
	} finally {
		await Promise.all([alice, bob, carol].map((person) => person.close()));
	}
});

/** the address of this browser's own book */
const bookOf = (page) => page.evaluate(() => window.mydb.address);

/** the books this browser holds a copy of: the ones OrbitDB keeps heads of in IndexedDB */
function copies(page) {
	return page.evaluate(async () =>
		(await indexedDB.databases())
			.map(({ name }) => /\/orbitdb\/(zdpu\w+)\/log\/_heads\/$/.exec(name ?? '')?.[1])
			.filter(Boolean)
			.map((hash) => `/orbitdb/${hash}`)
	);
}

/** the hashes of every entry of a book's log in this browser */
const entriesOf = (page, address) => page.evaluate((address) => window.__decontactE2E.entries(address), address);

/** which of these blocks this browser's blockstore holds */
const heldBlocks = (page, hashes) => page.evaluate((hashes) => window.__decontactE2E.heldBlocks(hashes), hashes);

/** removes a contact from the contact's page, as a person does (#110) */
async function remove(page, person) {
	await openContact(page, person.last);
	await page.getByRole('button', { name: 'Remove contact' }).click();
	await page.getByRole('button', { name: 'Remove', exact: true }).click();
	await expect.poll(() => names(page), { timeout: 30000 }).not.toContain(fullName(person));
}

/** the app started again, and the address book opened with the passkey */
async function unlockAgain(page) {
	await page.reload();
	await page.getByRole('button', { name: 'Unlock with passkey' }).click();
	await expect.poll(() => names(page), { timeout: 60000, message: 'the address book open again' }).toContainEqual(expect.stringContaining(people.alice.last));
}
