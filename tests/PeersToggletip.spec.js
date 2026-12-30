import { test, expect } from './helpers/policy.js';
import { newPerson, showBusinessCard } from './helpers/passkeys.js';
import { DEVICES, size } from './helpers/devices.js';
import { checkEveryWidth } from './helpers/axe.js';
import { relayVersionOf, shortId } from '../src/lib/network/peer-list.js';
import { openSettings } from './helpers/settings.js';

// The header's network state opens a toggletip that names the connected peers and how each
// is reached (lib/network/peer-list.js, PeersStatus.svelte). Two browsers and the suite's
// local relay: with WebRTC allowed the other browser shows as direct WebRTC, with WebRTC off
// (useWebRTC=false) as relayed. Then the keyboard, the mouse, the copy button, axe on the
// open toggletip at every width, its last line about a relay of one's own, and the same list
// in Settings → Network. Then the toggletip before there is an address book. Last, a mouse at
// rest: when the page changes under it and it lies on the antenna then (the business card on
// the whole screen has its close button there), the toggletip stays shut until the mouse
// comes back or clicks.

const RELAY_GUIDE = 'https://github.com/NiKrause/deContact/blob/main/docs/run-a-relay.md';

/**
 * The agent version the connected relay reported on identify, as this browser's peer store
 * holds it ('' until identify has run): the relay is the peer that offers the hop protocol.
 * @param {import('@playwright/test').Page} page
 */
const relaysAgent = (page) =>
	page.evaluate(async () => {
		const libp2p = window.helia.libp2p;
		for (const connection of libp2p.getConnections()) {
			const peer = await libp2p.peerStore.get(connection.remotePeer).catch(() => null);
			const bytes = peer?.metadata?.get('AgentVersion');
			if (bytes && peer.protocols.includes('/libp2p/circuit/relay/0.2.0/hop')) return new TextDecoder().decode(bytes);
		}
		return '';
	});

const people = {
	alice: { first: 'Alice', last: 'Wolkenfabrik', city: 'Musterstadt' },
	bob: { first: 'Bob', last: 'Stromwerk', city: 'Beispielort' }
};

for (const webRTC of [true, false]) {
	test(`the header lists the relay and the other browser, ${webRTC ? 'directly over WebRTC' : 'relayed with WebRTC off'}`, async ({ browser }) => {
		test.setTimeout(300000);
		const alice = await newPerson(browser, people.alice, { webRTC });
		const bob = await newPerson(browser, people.bob, { webRTC });
		try {
			const { page } = alice;
			const bobsId = await bob.page.evaluate(() => window.helia.libp2p.peerId.toString());
			const button = page.getByTestId('peers-button');
			// the hidden text names the state for a screen reader, as before
			await expect(button).toHaveAccessibleName(/Swarm connected \(\d+ peers\)/, { timeout: 90000 });
			await expect(button).toHaveAttribute('aria-expanded', 'false');

			await button.click();
			await expect(button).toHaveAttribute('aria-expanded', 'true');
			const tip = page.getByTestId('peers-toggletip');
			await expect(tip).toBeVisible();
			await expect(button).toHaveAttribute('aria-controls', 'peers-toggletip');

			// the relay, over the suite's WebSocket; its address is an IP, which stays off screen
			const relay = tip.locator('[data-testid="peer"][data-kind="relay"]');
			await expect(relay).toHaveCount(1, { timeout: 60000 });
			await expect(relay).toContainText('Relay');
			await expect(relay).toContainText('WebSocket, direct');
			// a relay's DNS name would show on a line of its own; an IP address does not
			await expect(relay.getByTestId('peer-host')).toHaveCount(0);
			// the relay's version in brackets, when its identify names one: what this browser's
			// peer store holds of it decides (orbitdb-relay before 0.12.1 names none)
			await expect.poll(() => relaysAgent(page), { timeout: 30000 }).not.toBe('');
			const relaysVersion = relayVersionOf(await relaysAgent(page));
			if (relaysVersion) await expect(relay.getByTestId('peer-version')).toHaveText(`(${relaysVersion})`);
			else await expect(relay.getByTestId('peer-version')).toHaveCount(0);

			const other = tip.getByTestId('peer').filter({ hasText: shortId(bobsId) });
			await expect(other).toHaveAttribute('data-kind', 'browser', { timeout: 90000 });
			await expect(other).toContainText('Browser');
			const summary = tip.getByTestId('peer-summary');
			if (webRTC) {
				// first reached through the relay, then upgraded: direct WebRTC
				await expect(other).toHaveAttribute('data-transport', 'webrtc', { timeout: 120000 });
				await expect(other).toHaveAttribute('data-relayed', 'false');
				await expect(other.locator('.how')).toHaveText('WebRTC, direct');
				await expect(summary).toHaveText('2 peers: 1 relay, 1 browser (direct, WebRTC)', { timeout: 30000 });
			} else {
				await expect(other).toHaveAttribute('data-relayed', 'true');
				await expect(other.locator('.how')).toContainText(/^relayed through 12D3Koo…\w{4} \(/);
				await expect(summary).toHaveText('2 peers: 1 relay, 1 browser (relayed)', { timeout: 30000 });
				// nothing in the list says WebRTC
				await expect(tip).not.toContainText('WebRTC');
			}
			// another browser's address never shows, nor the relay's IP
			await expect(tip).not.toContainText('127.0.0.1');
			await expect(tip).not.toContainText('/ip4/');

			// the whole id on demand: the copy button
			await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
			await other.getByRole('button', { name: `Copy the full peer id of ${shortId(bobsId)}` }).click();
			await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe(bobsId);
			await expect(tip).toBeVisible();

			if (webRTC) {
				await checkEveryWidth(page, 'the open network toggletip');
				// nothing opens it again: open at the end, it was open for each width
				await expect(tip).toBeVisible();
			}

			// Escape closes it (the copy button's own tooltip first, WCAG 1.4.13) and gives the
			// focus back to the button
			await escapeUntilClosed(page);
			await expect(button).toHaveAttribute('aria-expanded', 'false');
			await expect(button).toBeFocused();
			// Enter opens it again, Tab moves into it, to the copy buttons
			await page.keyboard.press('Enter');
			await expect(tip).toBeVisible();
			await page.keyboard.press('Tab');
			await expect(tip.getByRole('button').first()).toBeFocused();
			await escapeUntilClosed(page);
			await expect(button).toBeFocused();
			// Space toggles it as well
			await page.keyboard.press('Space');
			await expect(tip).toBeVisible();
			await page.keyboard.press('Space');
			await expect(tip).toBeHidden();

			// the mouse: resting on it opens it, leaving closes it; a click keeps it open
			await button.hover();
			await expect(tip).toBeVisible();
			await page.mouse.move(10, 400);
			await expect(tip).toBeHidden();
			await button.hover();
			await expect(tip).toBeVisible();
			await button.click();
			await page.mouse.move(10, 400);
			await page.waitForTimeout(600);
			await expect(tip).toBeVisible();
			// a click elsewhere closes it
			await page.mouse.click(10, 400);
			await expect(tip).toBeHidden();

			// on the Fold closed it opens by a tap and fits the screen
			await page.setViewportSize(size(DEVICES[0]));
			await button.click();
			await expect(tip).toBeVisible();
			const box = await tip.boundingBox();
			expect(box.x, 'the toggletip starts on the screen').toBeGreaterThanOrEqual(0);
			expect(box.x + box.width, 'the toggletip ends on the screen').toBeLessThanOrEqual(DEVICES[0].width);
			await button.click();
			await expect(tip).toBeHidden();
			await page.setViewportSize(size(DEVICES.at(-1)));

			// its last line, a relay of one's own: the guide to running one, and the way to
			// where its address is entered, which closes the toggletip
			await button.click();
			const own = tip.getByTestId('peers-own-relay');
			// deContact's own instance starts no relays (instances/decontact.json has no relayStart)
			await expect(own.getByRole('button', { name: 'Start a relay' })).toHaveCount(0);
			const guide = own.getByRole('link', { name: 'How to run a relay of your own' });
			await expect(guide).toHaveAttribute('href', RELAY_GUIDE);
			await expect(guide).toHaveAttribute('target', '_blank');
			await own.getByRole('link', { name: 'Add a relay' }).click();
			await expect(tip).toBeHidden();
			await expect(page).toHaveURL(/#\/settings\/network$/);
			await expect(page.getByTestId('settings-network')).toBeVisible();
			// the same guide as under "Your own relay" there
			await expect(page.getByTestId('own-relay-guide')).toHaveAttribute('href', RELAY_GUIDE);

			// Settings → Network lists the same peers
			await openSettings(page, 'network');
			const network = page.getByTestId('network-peers');
			await expect(network.locator('[data-kind="relay"]')).toHaveCount(1);
			await expect(network.getByTestId('peer').filter({ hasText: shortId(bobsId) })).toHaveAttribute(
				'data-relayed',
				String(!webRTC)
			);
			await expect(network.getByTestId('peer-summary')).toHaveText(await summary.textContent());
			// WebRTC is read when the network starts: switched, it offers the reload (#110)
			const reload = page.getByTestId('webrtc-reload');
			await page.locator('label[for="webrtc-toggle"]').click();
			await expect(reload).toContainText('Applies after a reload.');
			await expect(reload.getByRole('button', { name: 'Reload now' })).toBeVisible();
			await page.locator('label[for="webrtc-toggle"]').click();
			await expect(reload.getByRole('button', { name: 'Reload now' })).toHaveCount(0);
		} finally {
			// how Alice reached Bob, and how her browser tried: for a failed run
			const label = webRTC ? 'webrtc' : 'relay-only';
			const bobsPeer = await bob.page.evaluate(() => window.helia?.libp2p?.peerId?.toString()).catch(() => undefined);
			const connections = await alice.page
				.evaluate((id) => window.helia.libp2p.getConnections().filter((c) => c.remotePeer.toString() === id).map((c) => `${c.limits ? 'limited ' : ''}${c.remoteAddr}`), bobsPeer)
				.catch(() => []);
			console.log(`[${label}] Alice -> Bob connections: ${JSON.stringify(connections)}`);
			for (const [name, person] of [['Alice', alice], ['Bob', bob]]) {
				const dials = person.lines.filter((line) => /discovered peer|reserved a slot|refused a reservation/.test(line)).map((line) => line.slice(0, 240));
				console.log(`[${label}] ${name}'s dials: ${JSON.stringify([...new Set(dials)].slice(0, 8), null, 1)}`);
			}
			const bobsAddresses = await bob.page.evaluate(() => window.helia.libp2p.getMultiaddrs().map(String)).catch(() => []);
			console.log(`[${label}] Bob listens on: ${JSON.stringify(bobsAddresses)}`);
			await Promise.all([alice.close(), bob.close()]);
		}
	});
}

test('before there is an address book the toggletip names the relay guide, and no way into Settings', async ({ page }) => {
	await page.goto(process.env.PAGE_URL);
	await expect(page.getByTestId('passkey-gate')).toBeVisible();
	await page.getByTestId('peers-button').click();
	const own = page.getByTestId('peers-toggletip').getByTestId('peers-own-relay');
	await expect(own.getByRole('link', { name: 'How to run a relay of your own' })).toHaveAttribute('href', RELAY_GUIDE);
	// Settings open with an address book only
	await expect(own.getByRole('link')).toHaveCount(1);
});

test('a view that closes over the antenna leaves the toggletip shut under a mouse at rest: it opens when the mouse comes back, or by a click', async ({ browser }) => {
	test.setTimeout(120000);
	const alice = await newPerson(browser, people.alice);
	try {
		const { page } = alice;
		const button = page.getByTestId('peers-button');
		const tip = page.getByTestId('peers-toggletip');
		const underTheMouse = () => button.evaluate((element) => element.matches(':hover'));

		// her own business card on the whole screen lies over the header
		await showBusinessCard(page);
		await page.getByTestId('my-business-card-open').click();
		const viewer = page.getByTestId('my-card-viewer');
		await expect(viewer).toBeVisible();
		// the mouse where the antenna is, on the view (its close button is there)
		const antenna = await button.boundingBox();
		const at = { x: Math.round(antenna.x + antenna.width / 2), y: Math.round(antenna.y + antenna.height / 2) };
		await page.mouse.move(at.x, at.y);
		expect(await underTheMouse(), 'the view lies over the antenna').toBe(false);

		// the view closes, the mouse stays where it is: the browser now has it on the antenna
		await page.keyboard.press('Escape');
		await expect(viewer).toHaveCount(0);
		await expect.poll(underTheMouse, { message: 'the antenna is under the mouse' }).toBe(true);
		await expect(button).toHaveAttribute('aria-expanded', 'false');
		// and nothing opens it a moment later
		await page.waitForTimeout(500);
		await expect(tip).toBeHidden();
		await expect(button).toHaveAttribute('aria-expanded', 'false');

		// nor does the mouse on its way off the antenna: it did not come for it
		await page.mouse.move(at.x + 3, at.y + 2);
		await page.mouse.move(10, 400);
		await page.waitForTimeout(500);
		await expect(tip).toBeHidden();
		// when it comes back the toggletip opens, and closes when it leaves
		await button.hover();
		await expect(tip).toBeVisible();
		await expect(button).toHaveAttribute('aria-expanded', 'true');
		await page.mouse.move(10, 400);
		await expect(tip).toBeHidden();

		// at rest on the antenna again, a click opens it and keeps it open
		await page.getByTestId('my-business-card-open').click();
		await expect(viewer).toBeVisible();
		await page.mouse.move(at.x, at.y);
		await page.keyboard.press('Escape');
		await expect(viewer).toHaveCount(0);
		await expect.poll(underTheMouse).toBe(true);
		await expect(tip).toBeHidden();
		await page.mouse.down();
		await page.mouse.up();
		await expect(tip).toBeVisible();
		await page.mouse.move(10, 400);
		await page.waitForTimeout(600);
		await expect(tip).toBeVisible();
	} finally {
		await alice.close();
	}
});

/** Escape, as often as the open tooltips inside it take (at most three times) */
async function escapeUntilClosed(page) {
	const tip = page.getByTestId('peers-toggletip');
	for (let i = 0; i < 3 && (await tip.isVisible()); i++) {
		await page.keyboard.press('Escape');
		await page.waitForTimeout(200);
	}
	await expect(tip).toBeHidden();
}
