/**
 * The app of tests/helpers/ucep-app.js, leaving a card in its mailbox while the address book is
 * closed (extensions/contacts.md "Leaving a card", #317): a libp2p node with Helia, gossipsub
 * and OrbitDB in Node.js that dials the suite's relay, opens the mailbox by the name `mailbox`
 * answered, checks it has the address answered, appends the card sealed to the address book,
 * and stays until the relay holds the entry. It writes with an OrbitDB identity made for this
 * mailbox alone, and keeps everything in memory or a folder it removes.
 */
import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { noise } from '@chainsafe/libp2p-noise';
import { yamux } from '@chainsafe/libp2p-yamux';
import { withBitswap } from '@helia/bitswap';
import { withLibp2pLight } from '@helia/libp2p';
import * as dagCbor from '@ipld/dag-cbor';
import { circuitRelayTransport } from '@libp2p/circuit-relay-v2';
import { gossipsub } from '@libp2p/gossipsub';
import { identify, identifyPush } from '@libp2p/identify';
import { webSockets } from '@libp2p/websockets';
import { multiaddr } from '@multiformats/multiaddr';
import { MemoryStorage } from '@orbitdb/core';
import { createHeliaLight } from 'helia';
import { sealMail } from '../../src/lib/apps/contacts-mailbox.js';
import { createOrbitDBFor } from '../../src/lib/identity/vault-directory.js';
import { newRoot, signerOfRoot } from '../../src/lib/identity/vault.js';
import { withoutOrbitdbHeadsAnnouncements } from '../../src/lib/network/identify-announcements.js';
import { openNamedMailbox } from '../../src/lib/network/link-mailbox.js';
import { pubsubLimits } from '../../src/lib/network/pubsub-limits.js';
import { relayHolding } from '../../src/lib/network/relay-heads.js';
import { relayAddress } from './ucep-app.js';

/** how often the relay is asked to hold the entry (p2p-operations.js RELAY_ROUNDS) */
const RELAY_ROUNDS = 4;

/**
 * Leaves `args` (the arguments of `add`) in the mailbox `answer` names, through the suite's
 * relay. Returns whether the relay holds the entry.
 *
 * @param {{ name: string, address: string, key: string, recipient: string, relays: string[] }} answer
 * @param {{ id: string, card: Record<string, unknown> }} args
 */
export async function leaveInMailbox(answer, args, { relay = relayAddress() } = {}) {
	const helia = await withBitswap(
		withLibp2pLight(createHeliaLight({ codecs: [dagCbor] }), {
			addresses: { listen: [] },
			transports: [webSockets(), circuitRelayTransport()],
			connectionEncrypters: [noise()],
			streamMuxers: [yamux()],
			// the suite's relay listens on 127.0.0.1
			connectionGater: { denyDialMultiaddr: () => false },
			services: {
				identify: withoutOrbitdbHeadsAnnouncements(identify({ maxMessageSize: 65_536 })),
				identifyPush: withoutOrbitdbHeadsAnnouncements(identifyPush({ maxMessageSize: 65_536 })),
				pubsub: gossipsub({
					allowPublishToZeroTopicPeers: true,
					runOnLimitedConnection: true,
					...pubsubLimits
				})
			}
		}),
		{ runOnLimitedConnections: true }
	).start();
	const directory = await mkdtemp(path.join(os.tmpdir(), 'decontact-mailbox-app-'));
	let orbitdb;
	try {
		// an identity made for this mailbox: every entry carries its writer in the clear
		orbitdb = await createOrbitDBFor(helia, await signerOfRoot(newRoot()), directory);
		await helia.libp2p.dial(multiaddr(relay));
		const mailbox = await openNamedMailbox(orbitdb, answer.name, {
			headsStorage: await MemoryStorage(),
			indexStorage: await MemoryStorage()
		});
		if (String(mailbox.address) !== answer.address) {
			throw new Error(`the mailbox opened as ${mailbox.address}, not ${answer.address}`);
		}
		await mailbox.add(await sealMail(answer, args));
		const relayId = relay.slice(relay.lastIndexOf('/p2p/') + 5);
		// the relay opens a mailbox only once it saw it subscribed to, in a queue of its own, and
		// then fetches the entry itself: we stay, as the app hands a mailbox over
		// (p2p-operations.js handToRelays), for up to four rounds of asking
		for (let round = 1; round <= RELAY_ROUNDS; round++) {
			const held = await relayHolding(mailbox, {
				libp2p: helia.libp2p,
				relays: async () => new Set([relayId])
			});
			if (held) return true;
		}
		return false;
	} finally {
		await orbitdb?.stop().catch(() => {});
		await helia.stop().catch(() => {});
		await rm(directory, { recursive: true, force: true });
	}
}
