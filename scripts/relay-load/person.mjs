/**
 * A scripted person for the relay load test (scripts/relay-load.mjs): what the app does with
 * a relay, without a browser. An identity of its own, a libp2p node that dials the relay over
 * WebSockets, Helia with bitswap, OrbitDB with deContact's access controller, and the person's
 * address book, sealed as the app seals it. Everything is kept in memory.
 */
import { noise } from '@chainsafe/libp2p-noise';
import { yamux } from '@chainsafe/libp2p-yamux';
import { withBitswap } from '@helia/bitswap';
import { withLibp2pLight } from '@helia/libp2p';
import * as dagCbor from '@ipld/dag-cbor';
import { bootstrap } from '@libp2p/bootstrap';
import { circuitRelayTransport } from '@libp2p/circuit-relay-v2';
import { gossipsub } from '@libp2p/gossipsub';
import { identify, identifyPush } from '@libp2p/identify';
import { ping } from '@libp2p/ping';
import { pubsubPeerDiscovery } from '@libp2p/pubsub-peer-discovery';
import { webSockets } from '@libp2p/websockets';
import { multiaddr } from '@multiformats/multiaddr';
import { MemoryStorage, useAccessController } from '@orbitdb/core';
import AddressBookAccessController, {
	contactKey,
	createInvitation
} from '@le-space/orbitdb-access-controller-decontact';
import { createHeliaLight } from 'helia';
import { sealCard } from '../../src/lib/encryption/cards.js';
import { createOrbitDBFor } from '../../src/lib/identity/vault-directory.js';
import { newRoot, signerOfRoot } from '../../src/lib/identity/vault.js';
import { withoutOrbitdbHeadsAnnouncements } from '../../src/lib/network/identify-announcements.js';
import {
	MAX_RELAY_RESERVATIONS,
	startPeerConnectivity
} from '../../src/lib/network/peer-connectivity.js';
import { pubsubLimits } from '../../src/lib/network/pubsub-limits.js';
import { catchUp, relayHolding } from '../../src/lib/network/relay-heads.js';

useAccessController(AddressBookAccessController);

const sha256 = async (text) =>
	Array.from(
		new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))),
		(byte) => byte.toString(16).padStart(2, '0')
	).join('');

/** the name the app gives a person's address book (p2p-operations.js `startAddressBook`) */
export const bookName = async (did) => `/myAddressBook/${await sha256(did)}`;

// heads and index in memory instead of LevelDB on disk. The entries stay where OrbitDB puts
// them, in Helia's blockstore (in memory here): bitswap serves them to the relay from there
const memory = async () => ({
	headsStorage: await MemoryStorage(),
	indexStorage: await MemoryStorage()
});

/** an identity: who a person is, without a node */
export async function newIdentity() {
	const root = newRoot();
	return { root, signer: await signerOfRoot(root) };
}

/** the topic deContact's browsers announce themselves on (src/config.js) */
const DISCOVERY_TOPIC = 'todo._peer-discovery._p2p._pubsub';

/**
 * The person's node, connected to the relay, with their own book open.
 *
 * @param {{ root: Uint8Array, signer: any }} identity
 * @param {string} relayAddress the relay's WebSocket address with its peer id
 * @param {string} directory where OrbitDB may write (its keystore is in memory, the books' storage too)
 * @param {{ online?: boolean, connect?: boolean }} [options] online: behave as an app that
 *   stays open does (src/config.js, peer-connectivity.js): announce itself on the discovery
 *   topic, take a place on the relay, and dial every other app it hears of, which without
 *   WebRTC means through the relay. Without it the node only talks to the relay: a visit to
 *   write or read. connect false: the relay is dialled later, with `comeBack()`. oneAddressOk:
 *   gossipsub does not score peers down for sharing an IP address (see below)
 */
export async function startPerson(
	identity,
	relayAddress,
	directory,
	{ online = false, connect = true, oneAddressOk = false } = {}
) {
	const helia = await withBitswap(
		withLibp2pLight(createHeliaLight({ codecs: [dagCbor] }), {
			addresses: { listen: online ? Array(MAX_RELAY_RESERVATIONS).fill('/p2p-circuit') : [] },
			transports: [webSockets(), circuitRelayTransport({ reservationCompletionTimeout: 20_000 })],
			connectionEncrypters: [noise()],
			streamMuxers: [yamux()],
			peerDiscovery: online
				? [
						bootstrap({ list: [relayAddress] }),
						pubsubPeerDiscovery({ interval: 5000, topics: [DISCOVERY_TOPIC], listenOnly: false })
					]
				: [],
			services: {
				identify: withoutOrbitdbHeadsAnnouncements(identify({ maxMessageSize: 65_536 })),
				identifyPush: withoutOrbitdbHeadsAnnouncements(identifyPush({ maxMessageSize: 65_536 })),
				ping: ping({ timeout: 10_000 }),
				// gossipsub counts the peers behind one IP address and scores them down past ten. An
				// app reached through a relay counts at the relay's address, and here all come from
				// this machine anyway: oneAddressOk leaves that count out, as the relay itself does
				pubsub: gossipsub({
					allowPublishToZeroTopicPeers: true,
					canRelayMessage: true,
					runOnLimitedConnection: true,
					// as the app (src/config.js): every book a relay names is kept, not the first 968
					...pubsubLimits,
					...(oneAddressOk ? { scoreParams: { IPColocationFactorWeight: 0 } } : {})
				})
			}
		}),
		{ runOnLimitedConnections: true }
	).start();
	const stopConnectivity = online
		? startPeerConnectivity(helia.libp2p, { webRTC: false, relayTags: ['bootstrap'] })
		: () => {};
	const orbitdb = await createOrbitDBFor(helia, identity.signer, directory);
	const did = orbitdb.identity.id;
	if (connect) await helia.libp2p.dial(multiaddr(relayAddress));
	const relays = async () => new Set([relayAddress.slice(relayAddress.lastIndexOf('/p2p/') + 5)]);
	const book = await orbitdb.open(await bookName(did), {
		type: 'documents',
		sync: true,
		AccessController: AddressBookAccessController(),
		...(await memory())
	});

	return {
		did,
		helia,
		orbitdb,
		book,
		address: book.address,
		/** our own card, in our own book */
		writeOwnCard: async (card) =>
			book.put(
				await sealCard({ _id: `own:${did}`, own: true, ...card }, { bookOwner: did, writer: did })
			),
		/** what our book holds for a contact until their card comes (p2p-operations.js `writePlaceholder`) */
		writePlaceholder: async (contact) =>
			book.put(
				await sealCard(
					{ _id: contactKey(contact), placeholder: true },
					{ bookOwner: did, writer: did }
				)
			),
		/** an invitation that lets `invitee` write their card into our book */
		invite: (invitee) => createInvitation(identity.signer, did, invitee),
		/** somebody's book, opened by its address */
		open: async (address) =>
			orbitdb.open(address, { type: 'documents', sync: true, ...(await memory()) }),
		/** our card into the book of somebody who invited us */
		writeCardInto: async (theirBook, card, invitation) =>
			theirBook.put(
				await sealCard(
					{ _id: contactKey(did), owner: did, invitation, ...card },
					{ bookOwner: theirBook.access.owner, writer: did }
				)
			),
		/**
		 * A book handed to the relay as the app hands it over (relay-heads.js `relayHolding`, sent
		 * when a code is shown or a link opened): our heads sent, until the relay holds them all.
		 * A relay does not fetch a book by itself that was empty when it first looked.
		 */
		handToRelay: (db = book, more = {}) =>
			relayHolding(db, { libp2p: helia.libp2p, relays, ...more }),
		/** what the relay holds of somebody's book, taken before we write into it (relay-heads.js `catchUp`) */
		catchUp: (db) => catchUp(db, { libp2p: helia.libp2p, helia, relays }),
		/** as a phone that goes off: the relay's connection closes, the books stay as they are */
		leave: () => helia.libp2p.hangUp(multiaddr(relayAddress)),
		comeBack: () => helia.libp2p.dial(multiaddr(relayAddress)),
		/** whether the relay is connected */
		connected: () =>
			helia.libp2p
				.getConnections()
				.some(
					(connection) =>
						relayAddress.endsWith(`/p2p/${connection.remotePeer}`) && !connection.limits
				),
		/** whether the relay gave this node a place (a /p2p-circuit address) */
		reachable: () =>
			helia.libp2p.getMultiaddrs().some((address) => address.toString().includes('/p2p-circuit')),
		stop: async () => {
			stopConnectivity();
			await orbitdb.stop().catch(() => {});
			await helia.stop().catch(() => {});
		}
	};
}
