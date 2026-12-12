import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { circleRelay } from './helpers/circle-relay.js';
import { askByAddress, newPerson } from './helpers/passkeys.js';
import { fillOnboardingCard, invitationLink, names, openCodeOptions, openLink, times } from './helpers/onboarding.js';
import { openSettings } from './helpers/settings.js';

// An invitation names the inviter's relay (#234, step 1; src/lib/network/contact-address.js).
// Alice's app uses a relay she entered as her own and cannot reach the suite's first relay.
// Everybody she meets uses the first relay only: the two apps have no relay in common, and before #234 her
// code reached nobody.
// 1. Her invitation link names her relay. Bob opens it: his app reaches her device through
//    that relay, her card arrives, he shares his, and it arrives at hers. His app stays
//    connected to her relay and keeps nothing of it in his settings.
// 2. "Let them ask first": her contact address names the relay too. Carol pastes it, Alice is
//    asked, and both have each other's card.
// 3. Alice's phone is off: Dave opens her link and takes her card from the link's mailbox,
//    which lies on her relay.
// Once with the suite's second relay as hers, which keeps every address book. Once with a
// relay run for her alone (RELAY_OWNER_DIDS, tests/RelayCircle.spec.js), the only relay her
// app knows: the people she invites are outside its circle until her book has a place for
// their card, and the relay keeps none of their books before.
// WebRTC is off: everything goes through the relays.

const people = {
	alice: { first: 'Alice', last: 'Wolkenfabrik', city: 'Musterstadt' },
	bob: { first: 'Bob', last: 'Sternwarte', email: 'bob@example.com' },
	carol: { first: 'Carol', last: 'Leuchtturm', city: 'Neustadt' },
	dave: { first: 'Dave', last: 'Windrad', email: 'dave@example.com' }
};
const fullName = (person) => `${person.first} ${person.last}`;
const rootDir = process.cwd();
/** as long as the app keeps handing a mailbox to the relays (p2p-operations.js RELAY_ROUNDS, half a minute each) */
const RELAY_WAIT = 150000;
const SAVED = 'Saved. deContact dials this relay first from now on';

/** the relays' WebSocket addresses, as the E2E server wrote them */
function relays() {
	const info = JSON.parse(readFileSync(path.join(rootDir, 'test-results', 'e2e-relays.json'), 'utf8'));
	const id = (address) => address.split('/p2p/').at(-1);
	return { a: { address: info.first.address, id: id(info.first.address) }, b: { address: info.second.address, id: id(info.second.address) } };
}

/** a browser that is told of this one relay, without WebRTC */
const usingOnly = (relay) => ({ webRTC: false, relays: { use: [relay.address] } });
/** the peers this page is connected to */
const connectedTo = (page) => page.evaluate(() => (window.orbitdb?.ipfs?.libp2p?.getPeers() ?? []).map(String));
const keptRelays = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('decontact.relays') ?? '[]'));
/** what a link says after the `?` of its fragment */
const paramsOf = (link) => new URLSearchParams(link.slice(link.indexOf('?') + 1));

/**
 * Bob, Carol and Dave, who use the first relay only, meet Alice by her link and her code.
 *
 * @param {import('@playwright/test').Browser} browser
 * @param {Awaited<ReturnType<typeof newPerson>>} alice
 * @param {{ address: string, id: string }} relay the relay she entered as her own
 * @param {{ address: string, id: string }} a the suite's first relay
 * @param {Array<{ close: () => Promise<void> }>} others whoever joins, for the caller to close
 */
async function meetThroughHerRelay(browser, alice, relay, a, others) {
	await test.step('her link names her relay; Bob, on another relay, gets her card and she his', async () => {
		const link = await invitationLink(alice.page);
		expect(paramsOf(link).get('relay'), 'the relay in the link').toBe(relay.address);
		const bob = await openLink(browser, link, usingOnly(a));
		others.push(bob);
		await expect(bob.page.getByTestId('inviter-card'), "Alice's card at Bob's").toHaveText(`${fullName(people.alice)} was added to your address book`, { timeout: 120000 });
		await fillOnboardingCard(bob.page, people.bob);
		await bob.page.getByRole('button', { name: /^Save and share/ }).click();
		await expect(bob.page.getByRole('link', { name: 'Contacts' })).toBeVisible();
		await expect.poll(() => names(alice.page), { timeout: 120000, message: "Bob's card in Alice's address book" }).toContain(fullName(people.bob));
		await expect.poll(() => names(bob.page), { timeout: 120000, message: "Alice's card in Bob's address book" }).toContain(fullName(people.alice));

		// his app went to her relay for her: it asked her phone through it (again, if her card
		// came from the link's mailbox first), and keeps nothing of the relay as his own
		await expect.poll(() => bob.saw(`reached the device of ${alice.did} by`), { timeout: 60000, message: "Bob's request at her phone" }).toBe(true);
		expect(await connectedTo(bob.page)).toContain(relay.id);
		expect(await keptRelays(bob.page)).toEqual([]);
	});

	await test.step('"Let them ask first": her contact address names the relay, and Carol asks her through it', async () => {
		const carol = await newPerson(browser, people.carol, usingOnly(a));
		others.push(carol);
		await alice.page.getByRole('link', { name: 'Exchange' }).click();
		await alice.page.getByRole('button', { name: 'Show my code' }).click();
		await openCodeOptions(alice.page);
		await alice.page.getByText('Let them ask first', { exact: true }).click();
		const code = alice.page.locator('img.qrcode');
		await expect(code).toHaveAttribute('alt', new RegExp(`^${alice.did}\\?peer=`));
		const address = await code.getAttribute('alt');
		expect(address).toBe(`${alice.did}?peer=${await alice.page.evaluate(() => window.helia.libp2p.peerId.toString())}&relay=${relay.address}`);
		// the dialog opens with the choice made last: back to the link for the next code
		await alice.page.getByText('Share right away', { exact: true }).click();
		await alice.page.keyboard.press('Escape');

		await askByAddress(carol.page, address);
		await expect(alice.page.getByTestId('request-from')).toBeVisible({ timeout: 90000 });
		await alice.page.getByRole('button', { name: 'Share and ask for theirs' }).click({ timeout: 90000 });
		await carol.page.getByRole('button', { name: 'Share mine' }).click({ timeout: 90000 });
		await expect.poll(() => names(carol.page), { timeout: 120000, message: "Alice's card in Carol's address book" }).toContain(fullName(people.alice));
		await expect.poll(() => names(alice.page), { timeout: 120000, message: "Carol's card in Alice's address book" }).toContain(fullName(people.carol));
		expect(await connectedTo(carol.page)).toContain(relay.id);
	});

	await test.step("her phone is off: Dave takes her card from the link's mailbox, on her relay", async () => {
		const held = times(alice, 'a relay holds our card for the invitation link');
		const link = await invitationLink(alice.page);
		expect(paramsOf(link).get('relay')).toBe(relay.address);
		await expect.poll(() => times(alice, 'a relay holds our card for the invitation link'), { timeout: RELAY_WAIT, message: "Alice's card in the link's mailbox, on her relay" }).toBeGreaterThan(held);
		await alice.page.goto('about:blank');

		const dave = await openLink(browser, link, usingOnly(a));
		others.push(dave);
		await expect(dave.page.getByTestId('inviter-card'), "Alice's card while she is offline").toHaveText(`${fullName(people.alice)} was added to your address book`, { timeout: 180000 });
		expect(dave.saw(`took the card of ${alice.did} from the mailbox of the link`)).toBe(true);
		expect(await connectedTo(dave.page)).toContain(relay.id);
	});
}

/** Settings → Network: the relay is saved as her own */
async function enterAsOwn(page, relay) {
	await openSettings(page, 'network');
	await page.getByLabel("The relay's address").fill(relay.address);
	await page.getByTestId('own-relay-add').click();
	await expect(page.getByTestId('own-relay-status')).toContainText(SAVED, { timeout: 90000 });
}

test('an invitation names her relay: people who use no relay of hers get her card, by link, by code, and while her phone is off', async ({ browser }) => {
	test.setTimeout(900000);
	const { a, b } = relays();
	// her network reaches the second relay only: nothing gets to her through the first
	const alice = await newPerson(browser, people.alice, { webRTC: false, relays: { use: [b.address], deny: [a.id] } });
	const others = [];
	try {
		await test.step('Alice enters the relay she uses as her own', async () => {
			await enterAsOwn(alice.page, b);
			expect(await connectedTo(alice.page)).not.toContain(a.id);
		});
		await meetThroughHerRelay(browser, alice, b, a, others);
	} finally {
		for (const person of [alice, ...others]) await person.close().catch(() => {});
	}
});

const ownersRelay = circleRelay('invitation-relay');
test.afterEach(ownersRelay.stop);

test('the relay she names is run for her alone: the people she invites, outside its circle, get her card all the same', async ({ browser }) => {
	test.setTimeout(900000);
	const { a, b } = relays();
	ownersRelay.reset();
	// her app knows no relay until she enters hers, and reaches neither of the suite's
	const alice = await newPerson(browser, people.alice, { webRTC: false, relays: { use: [], deny: [a.id, b.id] } });
	const others = [];
	try {
		const printed = await ownersRelay.start(alice.did);
		const address = printed.match(/\/ip4\/127\.0\.0\.1\/tcp\/\d+\/ws\/p2p\/\w+/)?.[0];
		expect(address, `the relay's WebSocket address in ${printed}`).toBeTruthy();
		const hers = { address, id: address.split('/p2p/').at(-1) };
		await test.step('Alice enters the relay run for her as her own', async () => {
			await enterAsOwn(alice.page, hers);
			await expect(alice.page.getByTestId('own-relay')).toHaveCount(1);
		});
		await meetThroughHerRelay(browser, alice, hers, a, others);
		// whom she met is in the circle now, by the place her book has for their card
		const noted = () => Object.keys(JSON.parse(readFileSync(ownersRelay.circlePath, 'utf8')).books?.[alice.did] ?? {});
		await expect.poll(noted, { timeout: 60000, message: 'what the relay noted of her book' }).toEqual(expect.arrayContaining([`contact:${others[0].did}`, `contact:${others[1].did}`]));
	} finally {
		for (const person of [alice, ...others]) await person.close().catch(() => {});
	}
});
