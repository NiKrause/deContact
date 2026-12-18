/**
 * The app on the other side of tests/ConnectedApps.spec.js: a libp2p node in Node.js, as an
 * invoicing app would run one, that reaches the browser through the suite's relay and pairs
 * with its address book as a UCEP consumer (@le-space/ucep). It binds a did:key of its own
 * user, or none (to be refused: docs/connected-apps.md).
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { webcrypto } from 'node:crypto';
import { createLibp2p } from 'libp2p';
import { noise } from '@chainsafe/libp2p-noise';
import { yamux } from '@chainsafe/libp2p-yamux';
import { identify, identifyPush } from '@libp2p/identify';
import { webSockets } from '@libp2p/websockets';
import { circuitRelayTransport } from '@libp2p/circuit-relay-v2';
import { multiaddr } from '@multiformats/multiaddr';
import { createConsumer } from '@le-space/ucep';

const { subtle } = webcrypto;
const B58 = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';

/** the suite's first relay (tests/start-e2e-server.mjs) */
export function relayAddress() {
	const info = JSON.parse(
		readFileSync(path.join(process.cwd(), 'test-results', 'e2e-relays.json'), 'utf8')
	);
	return info.first.address;
}

/** a did:key of a new Ed25519 key, and the proof ucep-auth.md §9 asks for */
async function newDidKey() {
	const keys = /** @type {CryptoKeyPair} */ (
		await subtle.generateKey({ name: 'Ed25519' }, true, ['sign', 'verify'])
	);
	const pub = new Uint8Array(await subtle.exportKey('raw', keys.publicKey));
	let n = 0n;
	for (const b of [0xed, 0x01, ...pub]) n = (n << 8n) | BigInt(b);
	let text = '';
	while (n > 0n) {
		text = B58[Number(n % 58n)] + text;
		n /= 58n;
	}
	return {
		did: `did:key:z${text}`,
		/** @param {Uint8Array} hash */
		signDid: async (hash) => ({
			format: /** @type {const} */ ('RAW'),
			signature: new Uint8Array(await subtle.sign('Ed25519', keys.privateKey, hash))
		})
	};
}

/**
 * A new app, dialled to the relay.
 *
 * @param {{ label?: string, withDid?: boolean }} [options]
 */
export async function newApp({ label = 'Invoices (test)', withDid = true } = {}) {
	const node = await createLibp2p({
		addresses: { listen: [] },
		transports: [webSockets(), circuitRelayTransport()],
		connectionEncrypters: [noise()],
		streamMuxers: [yamux()],
		// the suite's relay listens on 127.0.0.1
		connectionGater: { denyDialMultiaddr: () => false },
		services: { identify: identify(), identifyPush: identifyPush() }
	});
	await node.dial(multiaddr(relayAddress()));
	const key = withDid ? await newDidKey() : undefined;
	const consumer = createConsumer({ libp2p: node, label, did: key?.did, signDid: key?.signDid });
	return { node, consumer, did: key?.did ?? '', stop: () => node.stop() };
}

/** what a promise settles with: `{ value }` or `{ error }`, never a throw */
export const settled = (promise) =>
	promise.then(
		(value) => ({ value }),
		(error) => ({ error })
	);
