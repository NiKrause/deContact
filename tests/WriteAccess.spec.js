import { test, expect } from './helpers/policy.js';
import { contactKey } from '@le-space/orbitdb-access-controller-decontact';
import { names, newPerson, listedContacts, openContact, editMyCard, exchangeCards } from './helpers/passkeys.js';
import { times, cardKeyIn, ownCardKeyIn } from './helpers/onboarding.js';

// Who may write into an address book, through the app and the relay (#81), and what
// removing a contact takes back (#82). The writes go through window.__decontactE2E
// (src/lib/network/e2e-hook.js), which only the E2E build has: as the page's identity,
// through the access controller, without the app's own rules.
//
// 1. Alice invites Bob with the normal exchange; Carol is not invited. Carol tries to put
//    her own card, Alice's card and a document of her own into Alice's book, and to delete
//    Bob's card. Bob tries to overwrite Alice's card and to write cards under other DIDs.
//    Each write is refused in the writer's browser, Alice's book stays as it was, and
//    Dave, who opens it later through the relay alone, finds none of it. Bob's update of
//    his own card still reaches Alice.
// 2. Alice removes Bob: his invitation is revoked, under a key that names neither of them
//    (#273). His app finds it all the same and stops writing his card into her book; a card
//    he writes anyway does not show in her list, and her app deletes it again. They exchange
//    cards again, and Bob is back.

const people = {
	alice: { first: 'Alice', last: 'Wolkenfabrik', city: 'Musterstadt' },
	bob: { first: 'Bob', last: 'Stromwerk', city: 'Beispielort' },
	carol: { first: 'Carol', last: 'Beispiel', city: 'Example City' },
	dave: { first: 'Dave', last: 'Example', city: 'Example City' }
};
const REFUSED = /is not allowed to write to the log/;
/** a revocation in a book's documents (src/lib/network/revocations.js) */
const isRevocation = (doc) => typeof doc.key === 'string' && doc.key.startsWith('revoked:');
const relayHttp = `http://127.0.0.1:${process.env.E2E_RELAY_HTTP_PORT || '29300'}`;

test('only the owner, and an invited contact with their own card, write into an address book', async ({ browser }) => {
	test.setTimeout(480000);
	const alice = await newPerson(browser, people.alice);
	const bob = await newPerson(browser, people.bob);
	const carol = await newPerson(browser, people.carol);
	let dave;
	try {
		const book = await bookOf(alice.page);
		await test.step('Alice invites Bob through the normal exchange', async () => {
			await exchangeCards(bob, alice);
		});

		// Alice's book as it stands, and as Bob and Carol see it before they try anything
		const before = await documents(alice.page, book);
		await expect.poll(() => documents(bob.page, book), { timeout: 90000, message: "Bob's copy of Alice's book" }).toEqual(before);
		await openBook(carol.page, book, alice.did);
		await expect.poll(() => documents(carol.page, book), { timeout: 90000, message: "Carol's copy of Alice's book" }).toEqual(before);
		const alicesCard = await ownCardKey(alice.page);
		// Bob's card lies under the DID he has in her book alone (#273), and his own is nowhere in it
		const bobsKey = await cardKeyIn(alice, bob);
		const bobThere = bobsKey.slice(contactKey('').length);
		expect(bobThere).not.toBe(bob.did);
		expect(await ownCardKeyIn(bob, alice.did)).toBe(bobsKey);
		const bobsCard = before.find((doc) => doc.key === bobsKey);
		expect(alicesCard, "Alice's own card").toBeTruthy();
		expect(JSON.stringify(before), "Bob's DID in Alice's book").not.toContain(bob.did);
		// Bob's invitation stands in the clear on his card: anybody who opens the book reads it
		const bobsInvitation = bobsCard.value.invitation;
		expect(bobsInvitation).toMatchObject({ owner: alice.did, invitee: bobThere });
		expect(bobsCard.value.owner).toBe(bobThere);

		const attempts = [
			[carol, 'her own card, without an invitation', { put: { _id: contactKey(carol.did), owner: carol.did, firstName: 'Carol' } }],
			[carol, "her own card, with Bob's invitation", { put: { _id: contactKey(carol.did), owner: carol.did, firstName: 'Carol', invitation: bobsInvitation } }],
			[carol, "Alice's own card", { put: { _id: alicesCard, owner: alice.did, firstName: 'Alice', lastName: 'Overwritten' } }],
			[carol, 'a document of her own', { put: { _id: 'written-by-carol', owner: carol.did, firstName: 'Carol' } }],
			[carol, "to delete Bob's card", { del: bobsKey }],
			[carol, "a card under Bob's key", { put: { _id: bobsKey, owner: bobThere, firstName: 'Carol', invitation: bobsInvitation } }],
			// Bob as himself: his invitation is for the DID he has in her book, not for his own
			[bob, "Alice's own card", { put: { _id: alicesCard, owner: bob.did, firstName: 'Alice', lastName: 'Overwritten', invitation: bobsInvitation } }],
			[bob, 'a card under his own DID', { put: { _id: contactKey(bob.did), owner: bob.did, firstName: 'Bob', invitation: bobsInvitation } }],
			[bob, 'his card, as himself', { put: { _id: bobsKey, owner: bobThere, firstName: 'Bob', invitation: bobsInvitation } }],
			[bob, "to delete Alice's own card", { del: alicesCard }],
			// Bob as the DID he has in her book: nothing but his own card
			[bob, "Alice's own card, as his DID in her book", { put: { _id: alicesCard, owner: bobThere, firstName: 'Alice', lastName: 'Overwritten', invitation: bobsInvitation }, as: bobThere }],
			[bob, "a card under Carol's DID, as his DID in her book", { put: { _id: contactKey(carol.did), owner: carol.did, firstName: 'Carol', invitation: bobsInvitation }, as: bobThere }],
			[bob, 'a card under his key, owned by Carol', { put: { _id: bobsKey, owner: carol.did, firstName: 'Carol', invitation: bobsInvitation }, as: bobThere }],
			[bob, "to delete Alice's own card, as his DID in her book", { del: alicesCard, as: bobThere }]
		];
		for (const [person, what, attempt] of attempts) {
			const who = person === bob ? 'Bob' : 'Carol';
			await test.step(`${who} tries ${what}: refused`, async () => {
				const result = await write(person.page, book, attempt);
				expect(result.ok, JSON.stringify(result)).toBe(false);
				expect(result.error).toMatch(REFUSED);
				// refused in the writer's browser: their copy of the book did not take it either
				expect(await documents(person.page, book)).toEqual(before);
			});
		}

		const NEW_CITY = 'Neustadt am Beispiel';
		let after;
		await test.step('Bob still updates his own card, and Alice sees it', async () => {
			await openOwnCard(bob.page, people.bob.last);
			await bob.page.getByPlaceholder('Enter city...').fill(NEW_CITY);
			await bob.page.getByRole('button', { name: 'Update' }).click();
			await expect.poll(() => cities(alice.page), { timeout: 90000, message: "Bob's new city in Alice's book" }).toContain(NEW_CITY);
			await expect.poll(() => listedContacts(alice.page)).toContainEqual(expect.stringContaining(people.bob.last));
			after = await documents(alice.page, book);
		});

		await test.step("Alice's book is unchanged but for Bob's update", async () => {
			expect(after.map((doc) => doc.key)).toEqual(before.map((doc) => doc.key));
			for (const doc of after) {
				if (doc.key === bobsCard.key) expect(doc.hash).not.toBe(bobsCard.hash);
				else expect(doc).toEqual(before.find((it) => it.key === doc.key));
			}
			expect(await names(alice.page)).not.toContain('Alice Overwritten');
			// the update came after every refused write, through the same relay and peers
			await expect.poll(() => documents(carol.page, book), { timeout: 60000, message: "Carol's copy of Alice's book" }).toEqual(after);
		});

		const entries = await entriesOf(alice.page, book);
		await test.step('the relay holds Alice\'s book with the update', async () => {
			const update = after.find((doc) => doc.key === bobsCard.key).hash;
			await expect.poll(() => relayHasEntry(book, update), { timeout: 90000, message: 'the update on the relay' }).toBe(true);
		});

		await test.step('Dave opens Alice\'s book through the relay alone: none of it is there', async () => {
			// nobody else is online, so whatever Dave gets comes from the relay
			await Promise.all([alice, bob, carol].map(leave));
			dave = await newPerson(browser, people.dave);
			await openBook(dave.page, book, alice.did);
			await expect.poll(() => documents(dave.page, book), { timeout: 120000, message: "Dave's copy of Alice's book" }).toEqual(after);
			// not one entry more: no refused write is hidden behind a newer one either
			await expect.poll(() => entriesOf(dave.page, book), { timeout: 60000 }).toEqual(entries);
		});
	} finally {
		await Promise.all([alice, bob, carol, dave].filter(Boolean).map(leave));
	}
});

test("a removed contact's card stays out until they are invited again", async ({ browser }) => {
	test.setTimeout(480000);
	const alice = await newPerson(browser, people.alice);
	const bob = await newPerson(browser, people.bob);
	try {
		const book = await bookOf(alice.page);
		/** the key of Alice's revocation of Bob */
		let revocation;
		await test.step('Alice and Bob exchange cards', async () => {
			await exchangeCards(bob, alice);
		});
		// what Bob can still write with: his invitation, which never expires, for the DID he has in her book (#273)
		const bobsKey = await cardKeyIn(alice, bob);
		const bobThere = bobsKey.slice(contactKey('').length);
		await expect.poll(() => documents(bob.page, book).then((docs) => docs.some((doc) => doc.key === bobsKey)), { timeout: 90000 })
			.toBe(true);
		const bobsInvitation = (await documents(bob.page, book)).find((doc) => doc.key === bobsKey).value.invitation;

		await test.step('Alice removes Bob: his invitation is revoked', async () => {
			await openContact(alice.page, people.bob.last);
			await alice.page.getByRole('button', { name: 'Remove contact' }).click();
			// asked first (#110)
			await expect(alice.page.getByRole('heading', { name: `Remove ${people.bob.first} ${people.bob.last}?` })).toBeVisible();
			await alice.page.getByRole('button', { name: 'Remove', exact: true }).click();
			await expect.poll(() => alice.saw(`revoked the invitation of ${bob.did}`), { timeout: 30000 }).toBe(true);
			await expect.poll(() => alice.saw(`removed our card from the address book of ${bob.did}`), { timeout: 60000 }).toBe(true);
			const docs = await documents(alice.page, book);
			const revocations = docs.filter(isRevocation);
			expect(revocations).toHaveLength(1);
			// only the key in the clear; whom she removed and when are sealed to Alice
			expect(Object.keys(revocations[0].value).sort()).toEqual(['_id', 'sealed']);
			// and the key names neither of them (#273): 16 bytes only the two can work out
			expect(revocations[0].key).toMatch(/^revoked:[A-Za-z0-9_-]{22}$/);
			expect(JSON.stringify(revocations)).not.toContain(bob.did);
			expect(JSON.stringify(revocations)).not.toContain(alice.did);
			revocation = revocations[0].key;
			expect(docs.some((doc) => doc.key === bobsKey)).toBe(false);
			// nothing in her book ever named him
			expect(JSON.stringify(docs)).not.toContain(bob.did);
			await expect.poll(() => listedContacts(alice.page)).not.toContainEqual(expect.stringContaining(people.bob.last));
		});

		await test.step("Bob's app stops writing his card into Alice's book", async () => {
			await expect.poll(() => documents(bob.page, book).then((docs) => docs.some((doc) => doc.key === revocation)), {
				timeout: 90000,
				message: "the revocation in Bob's copy of Alice's book"
			}).toBe(true);
			const updates = times(bob, `updated our card in ${book}`);
			await openOwnCard(bob.page, people.bob.last);
			await bob.page.getByPlaceholder('Enter city...').fill('Neustadt am Beispiel');
			await bob.page.getByRole('button', { name: 'Update' }).click();
			await expect.poll(() => bob.saw(`not updating our card in ${book}: its owner removed us`), { timeout: 30000 }).toBe(true);
			expect(times(bob, `updated our card in ${book}`)).toBe(updates);
			expect((await documents(bob.page, book)).some((doc) => doc.key === bobsKey)).toBe(false);
		});

		await test.step('a card Bob writes anyway does not show in her list', async () => {
			// the access controller still takes it: the invitation is Alice's signature
			// in the clear, and without saying who he is: under the DID he has in her book it is his all the same
			const card = { _id: bobsKey, owner: bobThere, firstName: 'Bob', lastName: 'Unwanted', invitation: bobsInvitation };
			const result = await write(bob.page, book, { put: card, as: bobThere });
			expect(result.ok, JSON.stringify(result)).toBe(true);
			await expect.poll(() => alice.saw(`ignored the card of ${bob.did}: we removed them`), {
				timeout: 90000,
				message: "Bob's card reaching Alice's book"
			}).toBe(true);
			const rows = await listedContacts(alice.page);
			expect(rows.some((row) => row.includes('Unwanted') || row.includes(people.bob.last)), rows.join(' | ')).toBe(false);
			// and her app deletes it again: the keys of her book show no card of somebody she removed
			await expect.poll(() => alice.saw(`deleted the card ${bob.did} wrote back: we removed them`), { timeout: 30000 }).toBe(true);
			await expect.poll(() => documents(alice.page, book).then((docs) => docs.some((doc) => doc.key === card._id)), {
				timeout: 30000,
				message: "Bob's card gone from Alice's book again"
			}).toBe(false);
		});

		await test.step('Alice and Bob exchange cards again: Bob is back', async () => {
			await exchangeCards(bob, alice);
			await expect.poll(() => alice.saw(`lifted the revocation of ${bob.did}: we invite them again`), { timeout: 30000 }).toBe(true);
			expect((await documents(alice.page, book)).some(isRevocation)).toBe(false);
			await expect.poll(() => listedContacts(alice.page), { timeout: 90000, message: "Bob's card in Alice's list" })
				.toContainEqual(expect.stringContaining(people.bob.last));
			await expect.poll(() => listedContacts(alice.page)).not.toContainEqual(expect.stringContaining('Unwanted'));
		});

		await test.step("Bob's updates reach Alice again", async () => {
			await expect.poll(() => documents(bob.page, book).then((docs) => docs.some(isRevocation)), {
				timeout: 60000,
				message: "the revocation gone from Bob's copy of Alice's book"
			}).toBe(false);
			await openOwnCard(bob.page, people.bob.last);
			await bob.page.getByPlaceholder('Enter city...').fill('Altstadt am Beispiel');
			await bob.page.getByRole('button', { name: 'Update' }).click();
			await expect.poll(() => cities(alice.page), { timeout: 90000, message: "Bob's new city in Alice's book" }).toContain('Altstadt am Beispiel');
		});
	} finally {
		await Promise.all([alice, bob].map(leave));
	}
});

const left = new WeakSet();
/** closes a person's browser once */
async function leave(person) {
	if (left.has(person)) return;
	left.add(person);
	await person.close();
}

/** the address of this browser's own book */
const bookOf = (page) => page.evaluate(() => window.mydb.address);

/** the `_id` of this browser's own card in its own book */
function ownCardKey(page) {
	return page.evaluate(async () => {
		const me = window.orbitdb.identity.id;
		return (await window.mydb.all()).find((record) => record.value.owner === me && record.value.own)?.key;
	});
}

/** opens a book by its address in this browser: its manifest names the owner */
async function openBook(page, address, owner) {
	const opened = await page.evaluate((address) => window.__decontactE2E.open(address), address);
	expect(opened).toEqual({ address, type: 'decontact-address-book', owner });
}

/** the documents of a book as this browser stores them, by key */
async function documents(page, address) {
	const docs = await page.evaluate((address) => window.__decontactE2E.all(address), address);
	return docs.sort((a, b) => a.key.localeCompare(b.key));
}

/** the hashes of every entry of a book's log in this browser */
async function entriesOf(page, address) {
	return (await page.evaluate((address) => window.__decontactE2E.entries(address), address)).sort();
}

/**
 * A put or a delete as this browser's identity, or `as` the DID it has in that book alone
 * (#273): `{ ok, hash }` or `{ ok: false, error }`.
 */
function write(page, address, attempt) {
	return page.evaluate(
		({ address, attempt }) =>
			attempt.del !== undefined
				? window.__decontactE2E.del(address, attempt.del, attempt.as)
				: window.__decontactE2E.put(address, attempt.put, attempt.as),
		{ address, attempt }
	);
}

/** whether the relay holds this entry of a book */
async function relayHasEntry(address, entryHash) {
	const response = await fetch(`${relayHttp}/pinning/has-entry`, {
		method: 'POST',
		headers: { 'content-type': 'application/json' },
		body: JSON.stringify({ dbAddress: address, entryHash })
	});
	if (!response.ok) return false;
	return (await response.json()).hasEntry === true;
}


/** our own card: My Address opens it, it is not in the list (#110) */
async function openOwnCard(page, lastName) {
	await editMyCard(page);
	await expect(page.getByPlaceholder('Enter lastname...')).toHaveValue(lastName);
}


/** the cities in this browser's own address book */
function cities(page) {
	return page.evaluate(async () => (await window.mydb.all()).map((record) => record.value.city));
}
