/**
 * How many of a relay's address books an app hears of.
 *
 * A relay is subscribed to the pubsub topic of every address book it keeps, and tells a peer
 * that connects all of them at once. An app publishes a new entry of a book to the peers it
 * knows to be subscribed to the book's topic, and OrbitDB starts its head exchange with them.
 * @libp2p/gossipsub bounds what it takes from one peer, in two ways, and what is over a bound
 * is dropped without a word:
 *
 * - `maxTopicBytesPerPeer`, 1 MiB when not set. Each subscription costs the length of its
 *   topic plus 1,024 bytes. The topic of a book is its OrbitDB address, 58 characters, so an
 *   app took the first 968 books a relay named and none after them. A card written into a
 *   later book was published to nobody: it reached the relay only when the app sent its
 *   heads itself (relay-heads.js), and until then no other writer heard of it either.
 * - `decodeRpcLimits.maxSubscriptions`, 5,000 when not set. A message with more subscriptions
 *   than that is not read at all: of a relay with 5,000 books an app knew no subscription.
 *
 * Both are set here for a relay with {@link RELAY_BOOKS} books. The price is what a peer can
 * make an app remember: about 9 MB of topics for each connected peer instead of 1 MB, by
 * gossipsub's own count.
 *
 * The app's libp2p (src/config.js) and the load test's scripted people
 * (scripts/relay-load/person.mjs) both take {@link pubsubLimits}. A relay hears of an app's
 * subscriptions with gossipsub's own bounds (orbitdb-relay sets none): they hold while an
 * app keeps fewer than 968 books open at once.
 */

/**
 * The books of one relay an app can hear of. A relay's server sets the limit below that:
 * about 1 MB of memory for each book, and eight open files (docs/relays.md, "What one relay
 * carries"; the guide's 65,536 open files are room for about 8,000 books).
 */
export const RELAY_BOOKS = 8192;

/** the topics a relay is subscribed to beside its books: peer discovery, and room for more */
const OTHER_TOPICS = 32;

/** the length of a book's topic, its OrbitDB address: `/orbitdb/` and a CID of 49 characters */
const BOOK_TOPIC_LENGTH = 58;

/** what gossipsub charges a subscription beside its topic's length (its GossipsubTopicEntryOverhead) */
const TOPIC_OVERHEAD = 1024;

/**
 * The options for `gossipsub()` that say how much of one peer's subscriptions is kept. The
 * limits of decoding other than `maxSubscriptions` are gossipsub's own (its
 * `defaultDecodeRpcLimits`, which the package does not export; pubsub-limits.spec.js compares
 * them): the option replaces them all.
 */
export const pubsubLimits = Object.freeze({
	maxTopicBytesPerPeer: (RELAY_BOOKS + OTHER_TOPICS) * (BOOK_TOPIC_LENGTH + TOPIC_OVERHEAD),
	decodeRpcLimits: Object.freeze({
		maxSubscriptions: RELAY_BOOKS + OTHER_TOPICS,
		maxMessages: 5000,
		maxIhaveMessageIDs: 5000,
		maxIwantMessageIDs: 5000,
		maxControlMessages: 5000,
		maxIdontwantMessageIDs: 512,
		maxPeerInfos: 16
	})
});
