import { test, expect } from './helpers/policy.js';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { newPerson } from './helpers/passkeys.js';
import { checkEveryWidth } from './helpers/axe.js';
import { shortId } from '../src/lib/network/peer-list.js';
import { openSettings } from './helpers/settings.js';

// What the search for relays did, under the connected peers in the header's toggletip and in
// Settings → Network (lib/network/relay-search.js, RelaySearch.svelte). The suite's build does
// not look on Aleph; these browsers do (decontact.e2e.relays `aleph: true`), and the test
// answers in Aleph's place.
// 1. Aleph cannot be reached, and one of the two relays this browser knows does not answer:
//    the toggletip says both, with the browser's and libp2p's reasons, while the suite's relay
//    holds a slot. axe finds nothing in it at any width.
// 2. Aleph's first host cannot be reached, and the next answers with one registration of deContact's relays, 30 hours old by this device's
//    clock: none is current, so none is taken, and the toggletip asks whether the clock is
//    right. Settings → Network says the same.

const alice = { first: 'Alice', last: 'Wolkenfabrik', city: 'Musterstadt' };
const bob = { first: 'Bob', last: 'Stromwerk', city: 'Beispielort' };
/** every host of Aleph the app asks */
const ALEPH = /^https:\/\/api[23]?\.aleph\.im\//;
const FIRST_HOST = 'https://api.aleph.im/**';
/** made-up relays: one that nobody runs, one that registered long ago */
const DEAD_RELAY = '12D3KooWAGvgEDEXb9hpiXaA3Gmzynekg1dSbg8YggE3VyDDSmdi';
const OLD_RELAY = '12D3KooWFHrtddjmB3YWT7kJBVccZ9pMsum3rUQVj97dkQUrEgzp';
const HOUR = 60 * 60 * 1000;

/** the suite's relay, as the E2E server wrote it */
function suiteRelay() {
	const info = JSON.parse(readFileSync(path.join(process.cwd(), 'test-results', 'e2e-relays.json'), 'utf8'));
	return { address: info.first.address, id: info.first.address.split('/p2p/').at(-1) };
}

/** the toggletip, open */
async function openToggletip(page) {
	await page.getByTestId('peers-button').click();
	const tip = page.getByTestId('peers-toggletip');
	await expect(tip).toBeVisible();
	return tip;
}

test('Aleph not reachable and a relay that does not answer: the toggletip says why', async ({ browser }) => {
	test.setTimeout(300000);
	const relay = suiteRelay();
	// the suite's relay, and one on a port where nothing listens
	const dead = relay.address.replace(/\/tcp\/\d+\//, '/tcp/9/').replace(/\/p2p\/[^/]+$/, `/p2p/${DEAD_RELAY}`);
	const person = await newPerson(browser, alice, {
		relays: { use: [relay.address, dead], aleph: true },
		setup: (context) => context.route(ALEPH, (route) => route.abort('internetdisconnected'))
	});
	try {
		const { page } = person;
		const tip = await openToggletip(page);
		const search = tip.getByTestId('relay-search');
		await expect(search).toContainText('Finding relays');
		await expect(search.getByTestId('relay-search-remembered')).toHaveText('Remembered from before: 0 relays');

		const aleph = search.getByTestId('relay-search-aleph');
		await expect(aleph).toHaveAttribute('data-state', 'failed', { timeout: 30000 });
		await expect(aleph).toContainText('Aleph not reachable');
		// each host was asked, and each is named with the browser's reason
		for (const host of ['api.aleph.im', 'api2.aleph.im', 'api3.aleph.im']) await expect(aleph).toContainText(`${host}: TypeError: Failed to fetch`);

		const ours = search.getByTestId('relay-search-relay').filter({ hasText: shortId(relay.id) });
		await expect(ours).toHaveAttribute('data-state', 'reserved', { timeout: 90000 });
		await expect(ours).toContainText('slot reserved');

		const gone = search.getByTestId('relay-search-relay').filter({ hasText: shortId(DEAD_RELAY) });
		await expect(gone).toHaveAttribute('data-state', 'unreachable', { timeout: 90000 });
		await expect(gone).toContainText('not reachable');
		// libp2p's reason, as it gave it, readable
		await expect(gone.locator('.error')).not.toBeEmpty();
		await expect(gone.locator('.error')).not.toContainText('[object');

		await page.screenshot({ path: test.info().outputPath('relay-search-toggletip.png') });
		await checkEveryWidth(page, 'the toggletip with the relay search');
	} finally {
		await person.close();
	}
});

test('Aleph answers with a registration from yesterday: none current, and is the clock right?', async ({ browser }) => {
	test.setTimeout(300000);
	const relay = suiteRelay();
	const updatedAt = Date.now() - 30 * HOUR;
	const answer = {
		posts: [
			{
				item_hash: 'e2e-old-registration',
				type: 'relay-bootstrap-v2',
				address: '0x0000000000000000000000000000000000000001',
				time: updatedAt / 1000,
				content: {
					peerId: OLD_RELAY,
					updatedAt,
					profile: 'orbitdb-relay',
					registrationId: 'relay:orbitdb-relay:orbitdb-relay',
					multiaddrs: [`/dns4/relay.example.com/tcp/443/wss/p2p/${OLD_RELAY}`]
				}
			}
		]
	};
	const person = await newPerson(browser, bob, {
		relays: { use: [relay.address], aleph: true },
		setup: (context) =>
			context
				.route(ALEPH, (route) =>
					route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(answer) })
				)
				// the route added last is asked first
				.then(() => context.route(FIRST_HOST, (route) => route.abort('internetdisconnected')))
	});
	try {
		const { page } = person;
		const tip = await openToggletip(page);
		const aleph = tip.getByTestId('relay-search-aleph');
		await expect(aleph).toHaveAttribute('data-state', 'answered', { timeout: 30000 });
		await expect(aleph).toContainText('Registrations: 1; current: 0; for deContact: 0; passed the check: 0');
		await expect(aleph).toContainText('api2.aleph.im');
		await expect(tip.getByTestId('relay-search-skipped')).toContainText('api.aleph.im: TypeError: Failed to fetch');
		await expect(tip.getByTestId('relay-search-clock')).toContainText('30 h old');
		// nothing was taken from that answer
		await expect(tip.getByTestId('relay-search-found')).toHaveCount(0);
		await page.screenshot({ path: test.info().outputPath('relay-search-clock.png') });
		await page.keyboard.press('Escape');

		await openSettings(page, 'network');
		const network = page.getByTestId('network-peers');
		await expect(network.getByTestId('relay-search-aleph')).toContainText('Registrations: 1; current: 0');
		await expect(network.getByTestId('relay-search-clock')).toBeVisible();
	} finally {
		await person.close();
	}
});
