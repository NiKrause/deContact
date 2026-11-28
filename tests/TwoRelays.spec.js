import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { newPerson } from './helpers/passkeys.js';
import { fillOnboardingCard, invitationLink, names, openLink } from './helpers/onboarding.js';

// Two relays (tests/start-e2e-server.mjs runs a second one, which only these tests use).
// Circuit relay v2 has one hop: a relay connects only peers that hold a reservation on
// itself. So every browser keeps a reservation on up to two relays (peer-connectivity.js),
// and a request tries every way to the other device (contact-protocol.js deliveryTargets).
// 1. A browser that knows both relays holds a reservation on each.
// 2. Alice reserved on relay A before she met relay B; Bob's network reaches only relay B.
//    She takes a reservation on B as well, so his request reaches her, and the exchange
//    completes. With one reservation per browser it never did: NO_RESERVATION on B (the
//    failure of Bob on an Aleph VM, 2026-11-28).
// 3. Relay B goes away during an exchange: it completes over relay A, neither person is told
//    anything, no page throws, and once B is back each browser holds two reservations again.
// WebRTC is off: everything goes through the relays.

const people = {
	alice: { first: 'Alice', last: 'Wolkenfabrik', city: 'Musterstadt' },
	bob: { first: 'Bob', last: 'Stromwerk', email: 'bob@example.com' }
};
const fullName = (person) => `${person.first} ${person.last}`;

/** the relays' WebSocket addresses and the second one's pid, as the E2E server wrote them */
function relays() {
	const info = JSON.parse(readFileSync(path.join(process.cwd(), 'test-results', 'e2e-relays.json'), 'utf8'));
	const id = (address) => address.split('/p2p/').at(-1);
	return {
		a: { address: info.first.address, id: id(info.first.address) },
		b: { address: info.second.address, id: id(info.second.address), pid: info.second.pid }
	};
}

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

/** what a person was shown as a warning or an error, and what their page threw, from now on */
async function watchTrouble(person) {
	person.trouble = [];
	person.page.on('pageerror', (error) => person.trouble.push(`page error: ${error.message}`));
	await person.page.exposeFunction('__reportToast', (text) => person.trouble.push(`toast: ${text}`));
	await person.page.evaluate(() => {
		const seen = new WeakSet();
		const look = () => {
			for (const toast of document.querySelectorAll('.bx--toast-notification--error, .bx--toast-notification--warning')) {
				if (seen.has(toast)) continue;
				seen.add(toast);
				window.__reportToast(toast.textContent.trim());
			}
		};
		new MutationObserver(look).observe(document.body, { childList: true, subtree: true });
		look();
	});
}

test('a browser that knows two relays holds a reservation on each', async ({ browser }) => {
	test.setTimeout(180000);
	const { a, b } = relays();
	const alice = await newPerson(browser, people.alice, { webRTC: false, relays: { use: [a.address, b.address] } });
	try {
		await expect.poll(() => reservedOn(alice.page), { timeout: 60000, message: 'reservations on both relays' }).toEqual([a.id, b.id].sort());
	} finally {
		await alice.close();
	}
});

test("Alice met relay B after reserving on A; Bob reaches only B: his request reaches her", async ({ browser }) => {
	test.setTimeout(360000);
	const { a, b } = relays();
	const alice = await newPerson(browser, people.alice, { webRTC: false, relays: { use: [a.address] } });
	let bob;
	try {
		await test.step('Alice holds her reservation on relay A, then meets relay B and reserves there too', async () => {
			await expect.poll(() => reservedOn(alice.page), { timeout: 60000 }).toEqual([a.id]);
			const dialled = await alice.page.evaluate((address) => window.__decontactE2E.dial(address), b.address);
			expect(dialled, JSON.stringify(dialled)).toMatchObject({ ok: true });
			await expect.poll(() => reservedOn(alice.page), { timeout: 60000, message: 'Alice on relay B as well' }).toEqual([a.id, b.id].sort());
		});

		await test.step('Bob, whose network reaches only relay B, opens her link: both cards arrive', async () => {
			const link = await invitationLink(alice.page);
			bob = await openLink(browser, link, { webRTC: false, relays: { use: [b.address], deny: [a.id] } });
			await expect(bob.page.getByTestId('inviter-card')).toHaveText(`${fullName(people.alice)} was added to your address book`, {
				timeout: 120000
			});
			await fillOnboardingCard(bob.page, people.bob);
			await bob.page.getByRole('button', { name: `Save and share with ${people.alice.first}` }).click();
			await expect.poll(() => names(alice.page), { timeout: 120000, message: "Bob's card in Alice's book" }).toContain(fullName(people.bob));
			// his request went through relay B, the one way his network has to her
			expect(bob.lines.filter((line) => line.startsWith(`reached the device of ${alice.did} by `)).join('\n')).toContain(b.id.slice(-6));
		});
	} finally {
		await Promise.all([alice.close(), bob?.close()]);
	}
});

test('relay B goes away during an exchange: it completes over A, quietly, and B is taken again once it is back', async ({ browser }) => {
	test.setTimeout(420000);
	const { a, b } = relays();
	const both = { use: [a.address, b.address] };
	const alice = await newPerson(browser, people.alice, { webRTC: false, relays: both });
	let bob;
	try {
		await expect.poll(() => reservedOn(alice.page), { timeout: 60000 }).toEqual([a.id, b.id].sort());
		await watchTrouble(alice);
		const link = await invitationLink(alice.page);

		await test.step('Bob opens the link, and relay B stops at once', async () => {
			bob = await openLink(browser, link, { webRTC: false, relays: both });
			await watchTrouble(bob);
			process.kill(b.pid, 'SIGKILL');
			await expect(bob.page.getByTestId('inviter-card')).toHaveText(`${fullName(people.alice)} was added to your address book`, {
				timeout: 120000
			});
			await fillOnboardingCard(bob.page, people.bob);
			await bob.page.getByRole('button', { name: `Save and share with ${people.alice.first}` }).click();
			await expect.poll(() => names(alice.page), { timeout: 120000, message: "Bob's card in Alice's book" }).toContain(fullName(people.bob));
		});

		await test.step('nobody was told anything, no page threw, and relay B is taken again', async () => {
			expect(alice.trouble).toEqual([]);
			expect(bob.trouble).toEqual([]);
			// the E2E server starts relay B again, with the same peer id
			await expect.poll(() => reservedOn(alice.page), { timeout: 180000, message: 'Alice back on relay B' }).toEqual([a.id, b.id].sort());
		});
	} finally {
		await Promise.all([alice.close(), bob?.close()]);
	}
});
