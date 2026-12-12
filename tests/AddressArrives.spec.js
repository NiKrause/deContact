import { test, expect } from './helpers/policy.js';
import { addVirtualAuthenticator, contactAddressOf, createAddressBook, askByAddress, listedContacts } from './helpers/passkeys.js';
import { openSettings } from './helpers/settings.js';

// The other specs only click through the dialogs. This one checks that each address
// really ends up in the other address book, and logs which way it travelled:
// - WebRTC on: Alice and Bob may connect directly; the relay (orbitdb-relay) keeps a
//   replica of both books either way.
// - WebRTC off: the browsers only meet through the relay; the address has to come from
//   the relay's replica or over the relayed circuit.
// Each learns it at once, without a reload (#99): a notice names the other, and the list
// under Contacts shows them.
// Afterwards Alice's card in Bob's book names her device (devices.js), so her DID alone,
// without the device of a QR code, reaches her.

const people = {
	alice: { first: 'Alice', last: 'Wolkenfabrik', city: 'Musterstadt' },
	bob: { first: 'Bob', last: 'Stromwerk', city: 'Beispielort' }
};

for (const webRTC of [true, false]) {
	test(`addresses arrive on both sides (${webRTC ? 'WebRTC allowed' : 'relay only'})`, async ({ browser }) => {
		test.setTimeout(240000);
		const alice = await startPerson(browser, people.alice, { webRTC });
		const bob = await startPerson(browser, people.bob, { webRTC });
		try {
			// a reload would lose this: what follows happens in the page as it is
			for (const person of [alice, bob]) await person.page.evaluate(() => (window.__sameDocument = true));
			await askByAddress(bob.page, await contactAddressOf(alice.page));

			// Alice is asked and answers; Bob is asked back and answers
			await alice.page.getByRole('button', { name: 'Share and ask for theirs' }).click({ timeout: 90000 });
			await bob.page.getByRole('button', { name: 'Share mine' }).click({ timeout: 90000 });

			try {
				await expect.poll(() => names(alice.page), { timeout: 90000, message: "Bob's address in Alice's book" })
					.toContain(`${people.bob.first} ${people.bob.last}`);
				await expect.poll(() => names(bob.page), { timeout: 90000, message: "Alice's address in Bob's book" })
					.toContain(`${people.alice.first} ${people.alice.last}`);
			} finally {
				const label = webRTC ? 'webrtc' : 'relay-only';
				const path = await pathBetween(bob.page, alice.page);
				console.log(`[${label}] Bob -> Alice connections: ${JSON.stringify(path.connections)}`);
				console.log(`[${label}] Bob synced his copy of Alice's book with: ${JSON.stringify(path.syncedWith)}`);
				console.log(`[${label}] Alice's book: ${JSON.stringify(await names(alice.page))}, Bob's book: ${JSON.stringify(await names(bob.page))}`);
				console.log(`[${label}] Bob's dials: ${JSON.stringify([...new Set(bob.dials)].slice(0, 8), null, 1)}`);
				if (!webRTC) expect(path.connections.filter((c) => c.startsWith('webrtc'))).toEqual([]);
			}

			await test.step('each is told, and sees the other in the list, without a reload (#99)', async () => {
				for (const [person, other] of [[alice, people.bob], [bob, people.alice]]) {
					const name = `${other.first} ${other.last}`;
					await expect(person.page.getByTestId('exchange-notice-complete').filter({ hasText: name }))
						.toContainText(`${name}'s business card is in your contacts`, { timeout: 30000 });
					await expect.poll(async () => (await listedContacts(person.page)).join(' | '), { timeout: 30000 }).toContain(name);
					expect(await person.page.evaluate(() => window.__sameDocument)).toBe(true);
				}
			});

			// her card names her device; his request by her DID alone goes there
			const alicesPeer = await alice.page.evaluate(() => window.helia.libp2p.peerId.toString());
			await expect.poll(() => devicesInCard(bob.page, alice.did), { timeout: 90000, message: "Alice's device in her card in Bob's book" })
				.toContain(alicesPeer);
			await askByAddress(bob.page, alice.did);
			// they have each other: her app takes his request without asking her, and he reads
			// that she is in his contacts already (#263)
			await expect.poll(() => alice.saw(`the request of ${bob.did}: they have our card and we have theirs`), { timeout: 90000, message: "Bob's request at Alice's device" }).toBe(true);
			await expect(bob.page.getByText(`${people.alice.first} ${people.alice.last} is in your contacts already. Their business card keeps itself up to date.`)).toBeVisible();
			await expect(alice.page.getByTestId('request-dialog')).toHaveCount(0);
		} finally {
			await Promise.all([alice.close(), bob.close()]);
		}
	});
}

async function startPerson(browser, person, { webRTC }) {
	const context = await browser.newContext();
	if (!webRTC) {
		await context.addInitScript(() => localStorage.setItem('useWebRTC', 'false'));
	}
	const page = await context.newPage();
	// how this browser tried to reach the other one (peer-connectivity.js)
	const dials = [];
	// what the app logged, for a request that is answered without a dialog
	const lines = [];
	page.on('console', (message) => {
		const text = message.text();
		lines.push(text);
		if (/discovered peer|reserved a slot|refused a reservation/.test(text)) dials.push(text.slice(0, 300));
	});
	await addVirtualAuthenticator(page);
	await page.goto(process.env.PAGE_URL);
	await createAddressBook(page, person.first);
	await openSettings(page, 'developer');
	const didField = page.getByLabel('DID', { exact: true });
	await expect(didField).not.toHaveValue('');
	const did = await didField.inputValue();
	await page.getByRole('link', { name: 'My business card' }).click();
	await page.getByPlaceholder('Enter firstname...').fill(person.first);
	await page.getByPlaceholder('Enter lastname...').fill(person.last);
	// a new card has no address yet: "Add address" opens its fields (#109)
	await page.getByRole('button', { name: 'Add address' }).click();
	await page.getByPlaceholder('Enter city...').fill(person.city);
	await page.getByRole('button', { name: 'Save', exact: true }).click();
	return { page, did, dials, saw: (text) => lines.some((line) => line.includes(text)), close: () => context.close() };
}

/** the devices the card of `did` in this browser's own book names */
function devicesInCard(page, did) {
	return page.evaluate(async (did) => {
		const card = (await window.mydb.all()).map((record) => record.value).find((value) => value.owner === did && Array.isArray(value.devices));
		return (card?.devices ?? []).map((device) => device.peer);
	}, did);
}

/** names in this browser's own address book */
function names(page) {
	return page.evaluate(async () =>
		(await window.mydb.all()).map((record) => `${record.value.firstName} ${record.value.lastName}`)
	);
}

/** how `from` reaches `to`, and with whom `from` exchanged heads of `to`'s address book */
async function pathBetween(from, to) {
	const toPeerId = await to.evaluate(() => window.helia.libp2p.peerId.toString());
	const toBook = await to.evaluate(() => window.mydb.address);
	return from.evaluate(async ({ toPeerId, toBook }) => {
		const libp2p = window.helia.libp2p;
		const kind = (addr) => (addr.includes('/webrtc') ? 'webrtc' : addr.includes('/p2p-circuit') ? 'relayed' : 'direct');
		const connections = libp2p.getConnections()
			.filter((c) => c.remotePeer.toString() === toPeerId)
			.map((c) => `${kind(c.remoteAddr.toString())} ${c.remoteAddr}`);
		const relays = libp2p.getConnections()
			.filter((c) => kind(c.remoteAddr.toString()) === 'direct')
			.map((c) => c.remotePeer.toString());
		// already open in this browser, so open() hands back that instance
		const db = await window.orbitdb.open(toBook);
		const syncedWith = [...(db.peers ?? [])].map(String)
			.map((id) => (id === toPeerId ? 'the other browser' : relays.includes(id) ? 'relay' : id));
		return { connections, syncedWith };
	}, { toPeerId, toBook });
}
