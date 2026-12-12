import { afterEach, describe, expect, it } from 'vitest';
import { noise } from '@chainsafe/libp2p-noise';
import { yamux } from '@chainsafe/libp2p-yamux';
import { gossipsub } from '@libp2p/gossipsub';
import { identify } from '@libp2p/identify';
import { webSockets } from '@libp2p/websockets';
import { createLibp2p } from 'libp2p';
import { RELAY_BOOKS, pubsubLimits } from './pubsub-limits.js';

// A relay is subscribed to the topic of every address book it keeps, and a device that
// connects is told all of them at once. Two libp2p nodes on this machine: one subscribed as
// a relay with that many books, one that connects as an app does. No OrbitDB: what counts is
// which subscriptions the app keeps, and whether what it publishes is sent to the relay.

const DISCOVERY = 'todo._peer-discovery._p2p._pubsub';
/** a topic the relay subscribes to once the app is connected */
const LATER = 'later';
/** a topic as long as a book's, its OrbitDB address: 58 characters */
const bookTopic = (number) => `/orbitdb/zdpu${String(number).padStart(45, 'A')}`;

const nodes = [];
async function node(pubsub, listen = []) {
	const libp2p = await createLibp2p({
		addresses: { listen },
		transports: [webSockets()],
		connectionEncrypters: [noise()],
		streamMuxers: [yamux()],
		services: {
			identify: identify(),
			pubsub: gossipsub({ allowPublishToZeroTopicPeers: true, ...pubsub })
		}
	});
	nodes.push(libp2p);
	return libp2p;
}
afterEach(async () => {
	await Promise.all(nodes.splice(0).map((libp2p) => libp2p.stop()));
});

const until = async (check, timeout = 20_000) => {
	const end = Date.now() + timeout;
	while (!(await check())) {
		if (Date.now() > end) throw new Error('timed out');
		await new Promise((resolve) => setTimeout(resolve, 20));
	}
};

/**
 * A relay with `books` books, and an app with `options` for gossipsub that connects to it.
 * @returns the books the app knows the relay to be subscribed to, and `published(book)`:
 *   whether what the app publishes on the book's topic arrives at the relay
 */
async function appAtRelay(books, options) {
	const relay = await node({}, ['/ip4/127.0.0.1/tcp/0/ws']);
	relay.services.pubsub.subscribe(DISCOVERY);
	for (let book = 0; book < books; book++) relay.services.pubsub.subscribe(bookTopic(book));
	const app = await node(options);
	await app.dial(relay.getMultiaddrs()[0]);
	// A relay names its subscriptions in one message: with the first, the app has them all.
	// Where the app drops that message, it has read it once it hears of a topic named after it
	const subscribers = (topic) => app.services.pubsub.getSubscribers(topic);
	await until(() => {
		if (subscribers(DISCOVERY).length > 0 || subscribers(LATER).length > 0) return true;
		relay.services.pubsub.unsubscribe(LATER);
		relay.services.pubsub.subscribe(LATER);
		return false;
	});
	const heard = [];
	for (let book = 0; book < books; book++)
		if (subscribers(bookTopic(book)).length > 0) heard.push(book);
	return {
		heard,
		published: async (book) => {
			const arrived = new Promise((resolve) => {
				relay.services.pubsub.addEventListener('message', (event) => {
					if (event.detail.topic === bookTopic(book)) resolve(true);
				});
				setTimeout(() => resolve(false), 1500);
			});
			// as an app with the book open: subscribed to its topic, then a new entry published
			app.services.pubsub.subscribe(bookTopic(book));
			await app.services.pubsub.publish(bookTopic(book), new TextEncoder().encode('a card'));
			return arrived;
		}
	};
}

describe("a relay's books, as an app hears of them", () => {
	it("with gossipsub's own bounds, an app keeps 968 of a relay's 1,000 books: a card for a later one is published to nobody", async () => {
		const { heard, published } = await appAtRelay(1000, {});
		// the load test's 640 cards: the 20 cards of each of the 32 books 968 to 999
		expect(heard).toHaveLength(968);
		expect(heard.at(-1)).toBe(967);
		expect(await published(967)).toBe(true);
		expect(await published(999)).toBe(false);
	}, 60_000);

	it("with the app's bounds it keeps them all, and a card for the last book reaches the relay", async () => {
		const { heard, published } = await appAtRelay(1000, pubsubLimits);
		expect(heard).toHaveLength(1000);
		expect(await published(999)).toBe(true);
	}, 60_000);

	it("gossipsub's own bounds drop the whole list of a relay with 5,000 books", async () => {
		const { heard } = await appAtRelay(5000, {});
		expect(heard).toHaveLength(0);
	}, 60_000);

	it(`the app's bounds hold a relay with ${RELAY_BOOKS} books`, async () => {
		const { heard, published } = await appAtRelay(RELAY_BOOKS, pubsubLimits);
		expect(heard).toHaveLength(RELAY_BOOKS);
		expect(await published(RELAY_BOOKS - 1)).toBe(true);
	}, 60_000);
});

describe("the app's bounds for gossipsub", () => {
	it("change gossipsub's limits of decoding only in the number of subscriptions", async () => {
		// the option replaces all of them, and the package does not export its own: read from its file
		const file = new URL(
			'../../../node_modules/@libp2p/gossipsub/dist/src/message/decodeRpc.js',
			import.meta.url
		);
		const { defaultDecodeRpcLimits } = await import(/* @vite-ignore */ file.href);
		expect(pubsubLimits.decodeRpcLimits).toEqual({
			...defaultDecodeRpcLimits,
			maxSubscriptions: pubsubLimits.decodeRpcLimits.maxSubscriptions
		});
		expect(pubsubLimits.decodeRpcLimits.maxSubscriptions).toBeGreaterThan(RELAY_BOOKS);
	});

	it('are what the app starts libp2p with', async () => {
		const { createLibp2pConfig } = await import('../../config.js');
		const config = createLibp2pConfig({ relays: [], alephRelays: false });
		const service = config.services.pubsub({
			peerId: { toString: () => 'app' },
			privateKey: {},
			registrar: {},
			logger: { forComponent: () => Object.assign(() => {}, { error: () => {}, trace: () => {} }) }
		});
		expect(service.maxTopicBytesPerPeer).toBe(pubsubLimits.maxTopicBytesPerPeer);
		expect(service.decodeRpcLimits).toEqual(pubsubLimits.decodeRpcLimits);
	});
});
