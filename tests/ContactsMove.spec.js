import { test, expect } from './helpers/policy.js';
import { contactKey } from '@le-space/orbitdb-access-controller-decontact';
import { names, newPerson, listedContacts, editMyCard, exchangeCards } from './helpers/passkeys.js';
import { cardKeyIn } from './helpers/onboarding.js';

// Contacts from before #273 move (src/lib/network/moves.js). Alice and Bob exchange cards
// while both apps behave as before: each card lies in the other's book under its writer's
// own DID, for every holder of the book to read. Through window.__decontactE2E the pages
// are told to behave so (src/lib/network/e2e-hook.js `older`).
//
// 1. Alice's app alone is as it is now: her card goes once more into Bob's book, with the
//    offer in it, and nothing else changes: his app does not know the offer. A change of
//    his card still reaches her.
// 2. Bob's app is as it is now too: his card moves under the DID he has in her book alone,
//    and hers in his. Each book holds one card of the other, under a key that is not their
//    DID; a change of a card still arrives, in both directions.

const people = {
	alice: { first: 'Alice', last: 'Wolkenfabrik', city: 'Musterstadt' },
	bob: { first: 'Bob', last: 'Stromwerk', city: 'Beispielort' }
};

/** this page as an app from before #273, or as it is */
const older = (person, on) => person.page.evaluate((on) => window.__decontactE2E.older(on), on);

/** the keys of the contacts' cards in this person's own book, as it stores them */
function cardKeys(person) {
	return person.page.evaluate(async () => {
		const docs = await window.__decontactE2E.all(window.mydb.address);
		return docs.map((doc) => doc.key).filter((key) => key.startsWith('contact:')).sort();
	});
}

/** this person's own book as it is stored now, as one text */
const stored = (person) => person.page.evaluate(async () => JSON.stringify(await window.__decontactE2E.all(window.mydb.address)));

/** what the deletes of `key` in this person's own book carry, oldest first: the value of each */
const deletesOf = (person, key) =>
	person.page.evaluate(async (key) => {
		const entries = await window.mydb.raw.log.values();
		return entries.filter((entry) => entry.payload?.op === 'DEL' && entry.payload.key === key).map((entry) => entry.payload.value);
	}, key);

/** the cities in this person's own book, as it opens */
const cities = (person) => person.page.evaluate(async () => (await window.mydb.all()).map((record) => record.value.city));

async function changeCity(person, city) {
	await editMyCard(person.page);
	await expect(person.page.getByPlaceholder('Enter lastname...')).toHaveValue(people[person.who].last);
	await person.page.getByPlaceholder('Enter city...').fill(city);
	await person.page.getByRole('button', { name: 'Update' }).click();
}

test('contacts from before move under a DID for one book alone, once both apps can', async ({ browser }) => {
	test.setTimeout(600000);
	const [alice, bob] = await Promise.all([newPerson(browser, people.alice), newPerson(browser, people.bob)]);
	alice.who = 'alice';
	bob.who = 'bob';
	try {
		await test.step('as before #273: each card lies under its writer’s own DID', async () => {
			await Promise.all([older(alice, true), older(bob, true)]);
			await exchangeCards(bob, alice, { older: true });
			await expect.poll(() => cardKeys(alice), { timeout: 60000 }).toEqual([contactKey(bob.did)]);
			await expect.poll(() => cardKeys(bob), { timeout: 60000 }).toEqual([contactKey(alice.did)]);
		});

		await test.step('her app alone can: it offers, and nothing moves', async () => {
			await older(alice, false);
			// her card goes into his book once more, with the offer inside, sealed to him
			await expect.poll(() => alice.saw('offering 1 contact(s) from before to move'), { timeout: 60000 }).toBe(true);
			await expect.poll(() => alice.saw('updated our card in'), { timeout: 90000 }).toBe(true);
			await changeCity(bob, 'Neustadt am Beispiel');
			await expect.poll(() => cities(alice), { timeout: 90000, message: "Bob's new city in Alice's book" }).toContain('Neustadt am Beispiel');
			expect(await cardKeys(alice)).toEqual([contactKey(bob.did)]);
			expect(await cardKeys(bob)).toEqual([contactKey(alice.did)]);
		});

		await test.step('his app can too: both cards move', async () => {
			await older(bob, false);
			const hisKey = await cardKeyIn(alice, bob);
			const herKey = await cardKeyIn(bob, alice);
			expect(hisKey).not.toBe(contactKey(bob.did));
			expect(herKey).not.toBe(contactKey(alice.did));
			// one card each, under the DID its writer has in that book alone
			await expect.poll(() => cardKeys(alice), { timeout: 120000, message: "Bob's card in Alice's book" }).toEqual([hisKey]);
			await expect.poll(() => cardKeys(bob), { timeout: 120000, message: "Alice's card in Bob's book" }).toEqual([herKey]);
			// and each still has one contact, by name
			expect((await listedContacts(alice.page)).filter((name) => name.includes(people.bob.last))).toHaveLength(1);
			expect((await listedContacts(bob.page)).filter((name) => name.includes(people.alice.last))).toHaveLength(1);
			expect(await names(alice.page)).toContain(`${people.bob.first} ${people.bob.last}`);
			// the card under their own DID was taken out with the invitation it lay there with: a
			// book may ask that of a delete (the access controller's `deletes`)
			for (const [owner, contact] of [[alice, bob], [bob, alice]]) {
				const deletes = await deletesOf(owner, contactKey(contact.did));
				expect(deletes, `${contact.who}'s card out of ${owner.who}'s book`).toHaveLength(1);
				expect(deletes[0]?.invitation).toMatchObject({ v: 1, owner: owner.did, invitee: contact.did });
			}
			// what each book holds now names the other nowhere in clear
			expect(await stored(alice), "Bob's DID in Alice's book").not.toContain(bob.did);
			expect(await stored(bob), "Alice's DID in Bob's book").not.toContain(alice.did);
		});

		await test.step('a change of a card still arrives, in both directions', async () => {
			await changeCity(bob, 'Altstadt am Beispiel');
			await expect.poll(() => cities(alice), { timeout: 90000, message: "Bob's new city in Alice's book" }).toContain('Altstadt am Beispiel');
			await changeCity(alice, 'Musterstadt West');
			await expect.poll(() => cities(bob), { timeout: 90000, message: "Alice's new city in Bob's book" }).toContain('Musterstadt West');
			expect(await cardKeys(alice)).toEqual([await cardKeyIn(alice, bob)]);
			expect(await cardKeys(bob)).toEqual([await cardKeyIn(bob, alice)]);
		});
	} finally {
		await Promise.all([alice, bob].map((person) => person.close()));
	}
});
