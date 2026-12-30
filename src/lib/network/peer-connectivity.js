import { messageOf } from './relay-search.js'

/**
 * How a deContact browser finds the other browsers, adapted from simple-todo:
 *
 * - libp2p 2+ stores a peer that pubsub peer discovery announces but no longer dials it,
 *   so we dial it ourselves, retry it while it keeps being announced, and give each dial
 *   10 s: a WebRTC dial (signalling over the relay, then ICE) often needs longer than
 *   libp2p's per-address default.
 * - A relayed circuit is a limited connection; OrbitDB's head exchange doesn't run on it.
 *   While a peer is only reachable through the relay we keep trying to reach it over WebRTC.
 * - We reserve a slot on connected relays explicitly: identify may report the relay's hop
 *   protocol only after the /p2p-circuit listener has already looked for relays. On up to
 *   MAX_RELAY_RESERVATIONS of them: a relay connects only peers that hold a reservation on
 *   itself (circuit relay v2 has one hop), so a contact who reaches only one of our relays
 *   still reaches us, and one relay going away leaves us reachable through the other.
 * - All of it is best effort and quiet: a relay that refuses, does not answer or goes away is
 *   asked again later (RESERVE_BACKOFF_MS, doubling), and a relay we know but lost is dialled
 *   again while we hold fewer reservations than we want. Nothing throws; what became of each
 *   relay, and why a dial or a reservation failed, goes to `onRelay` (relay-search.js), which
 *   the header's toggletip shows.
 * - `reconnect`: the app is back (wake.js: its network, its page or its device), or the person
 *   chose Reconnect. Nothing waits out an earlier failure then, a connection that no longer
 *   answers is ended, and the relays are asked or dialled at once.
 */
const CIRCUIT_RELAY_HOP_PROTOCOL = '/libp2p/circuit/relay/0.2.0/hop'
const RETRY_INTERVAL_MS = 2_000
const RETRY_COOLDOWN_MS = 5_000
const WEBRTC_UPGRADE_COOLDOWN_MS = 30_000
const DIAL_TIMEOUT_MS = 10_000
/**
 * libp2p dials a relay's addresses one after the other and gives each 6 s: with 10 s in all,
 * two that hang keep the ones behind them, the relay's own IPv6 address among them, from
 * being tried. So a relay gets this long for each address a browser can dial.
 */
const RELAY_DIAL_MS_PER_ADDRESS = 7_000
const FORGET_AFTER_MS = 60_000
const HOP_WAIT_MS = 5_000
/** the relays we keep a reservation on; one is enough to be reachable */
export const MAX_RELAY_RESERVATIONS = 2
/** how long one reservation may take before the relay counts as not answering */
const RESERVE_TIMEOUT_MS = 30_000
/** after a relay refused or did not answer: wait this long before asking it again, doubling */
const RESERVE_BACKOFF_MS = 10_000
const RESERVE_BACKOFF_MAX_MS = 5 * 60_000
/** a peer without the hop protocol is no relay: looked at again after this long */
const NOT_A_RELAY_RECHECK_MS = 60_000
/** how long a connection has to answer a ping when the app is back, before it counts as gone */
export const ALIVE_TIMEOUT_MS = 5_000

const isWebRTCAddr = (ma) => ma.toString().includes('/webrtc')
const isCircuitAddr = (ma) => ma.toString().includes('/p2p-circuit')
const isLimited = (connection) => connection.limits != null

/**
 * Whether a browser can dial this address at all: a WebSocket or WebRTC-direct address,
 * or a circuit through a relay reached that way (relays also announce TCP and QUIC).
 */
export function isBrowserDialable(ma) {
    const address = ma.toString()
    const [toRelay] = address.split('/p2p-circuit')
    return /\/(wss?|tls\/ws|webrtc-direct)(\/|$)/.test(toRelay)
}

/** how long a dial to a relay with these addresses may take: long enough to try each */
export function relayDialTimeoutMs(addresses) {
    return Math.max(DIAL_TIMEOUT_MS, addresses.filter(isBrowserDialable).length * RELAY_DIAL_MS_PER_ADDRESS)
}

/** best first: WebRTC via a relay, relayed circuit, WebRTC-direct, direct WebSocket */
function rank(ma) {
    const address = ma.toString()
    const webSocket = /\/wss?(\/|$)/.test(address) || address.includes('/tls/ws')
    if (isCircuitAddr(ma) && isWebRTCAddr(ma)) return 0
    if (isCircuitAddr(ma)) return 1
    if (address.includes('/webrtc-direct')) return 2
    if (webSocket) return 3
    return 10
}

function withPeerId(ma, peerId) {
    const last = ma.getComponents().at(-1)
    return last?.name === 'p2p' && last.value === peerId ? ma : ma.encapsulate(`/p2p/${peerId}`)
}

/**
 * The relays this node holds a reservation on: the relay of each of its /p2p-circuit
 * addresses (`/…/p2p/<relay>/p2p-circuit…`).
 *
 * @param {Iterable<{ toString(): string }>} multiaddrs our own addresses (libp2p.getMultiaddrs())
 * @returns {Set<string>} the relays' peer ids
 */
export function reservedRelays(multiaddrs) {
    const relays = new Set()
    for (const ma of multiaddrs) {
        const address = ma.toString()
        const at = address.indexOf('/p2p-circuit')
        if (at === -1) continue
        const relay = address.slice(0, at).split('/p2p/').at(-1)
        if (relay) relays.add(relay)
    }
    return relays
}

/**
 * Which of the connected peers to ask for a reservation now: as many as are missing to
 * `max`, counting those already asked, and none that is waiting out a failure. A relay of
 * the person's own (`always`, own-relays.js) is asked whenever it is connected, first and
 * beside the `max` others: whoever was told to reach us through it finds us there. A relay
 * of a contact (`never`, card-relays.js) is not asked here and takes none of the places: we
 * go there for the contact, and others look for us on the relays every app knows. (libp2p
 * may take one of its own two general places on such a relay while one is free.)
 *
 * @param {{ reserved: Set<string>, connected: string[], pending: Set<string>, retryAt: Map<string, number>, now: number, max?: number, always?: Set<string>, never?: Set<string> }} state
 *   reserved: relays we hold a reservation on; connected: peers we hold a direct connection
 *   to, in the order to ask them; pending: relays asked and not answered yet; retryAt: when
 *   a relay may be asked again; always: the relays of the person's own; never: the relays
 *   of contacts
 * @returns {string[]}
 */
export function relaysToReserve({ reserved, connected, pending, retryAt, now, max = MAX_RELAY_RESERVATIONS, always = new Set(), never = new Set() }) {
    const others = (relays) => [...relays].filter((relay) => !always.has(relay) && !never.has(relay))
    const free = max - others(reserved).length - others(pending).filter((relay) => !reserved.has(relay)).length
    const ready = (relay) => !reserved.has(relay) && !pending.has(relay) && !((retryAt.get(relay) ?? 0) > now)
    const candidates = [...new Set(connected)].filter(ready)
    return [...candidates.filter((relay) => always.has(relay)), ...others(candidates).slice(0, Math.max(0, free))]
}

/** how long to wait before asking a relay again after its `failures`-th failure in a row */
export function reserveBackoffMs(failures) {
    return Math.min(RESERVE_BACKOFF_MS * 2 ** Math.max(0, failures - 1), RESERVE_BACKOFF_MAX_MS)
}

/**
 * Whether the peer store tags a peer as a relay another discovery dials.
 *
 * @param {{ get(peerId: any): Promise<{ tags?: Map<string, unknown> }> }} peerStore
 * @param {any} peerId
 * @param {string[]} relayTags
 */
export async function isTaggedRelay(peerStore, peerId, relayTags) {
    if (relayTags.length === 0) return false
    const peer = await peerStore.get(peerId).catch(() => null)
    return relayTags.some((tag) => peer?.tags?.has(tag) ?? false)
}

/**
 * @param {import('libp2p').Libp2p} libp2p
 * @param {{
 *   webRTC?: boolean,
 *   relayTags?: string[],
 *   onRelay?: (event: { kind: 'relay', peer: string, state: 'unreachable' | 'refused' | 'no-hop', at: number, error?: string }) => void,
 *   relayBook?: { keepDialable(id: string): Promise<boolean> },
 *   ownRelays?: () => Set<string>,
 *   contactRelays?: () => Set<string>,
 *   letGo?: () => Set<string>
 * }} options relayTags: peer store tags of relays that bootstrap or Aleph discovery dial
 *   themselves; such peers are not dialled here. onRelay: what became of a relay, and why
 *   ('no-hop', connected without the relay service, only of a peer we were told is a relay).
 *   relayBook: the relays whose addresses we were told (relay-book.js); before a lost one is
 *   dialled again, its record in the peer store is made new if it has lost them. ownRelays:
 *   the peer ids of the relays the person entered (own-relays.js), read each time: a
 *   reservation is kept on each beside the MAX_RELAY_RESERVATIONS others. contactRelays: the
 *   peer ids of the relays our contacts' cards name (card-relays.js), read each time: kept
 *   connected, not asked for a reservation here. letGo: the peer ids of the relays we gave up
 *   (p2p-operations.js letGoOf), read each time: a relay announces itself as browsers do, and
 *   without its tag it would be taken for one and dialled again
 * @returns {(() => void) & { reconnect: () => Promise<void> }} stop, and `reconnect`: try now
 *   (above); settles once every open connection was asked whether it still answers
 */
export function startPeerConnectivity(libp2p, { webRTC = true, relayTags = [], onRelay = () => {}, relayBook, ownRelays = () => new Set(), contactRelays = () => new Set(), letGo = () => new Set() } = {}) {
    const note = (peer, state, error) =>
        onRelay({ kind: 'relay', peer, state, at: Date.now(), ...(error ? { error: messageOf(error) } : {}) })
    const ownId = libp2p.peerId.toString()
    /** @type {Map<string, { peer: any, multiaddrs: any[], dialing: boolean, lastAttempt: number, lastSeen: number }>} */
    const discovered = new Map()
    /** relays asked for a reservation and not answered yet @type {Map<string, Promise<void>>} */
    const reservations = new Map()

    async function dialDiscovered(info) {
        if (info.dialing || letGo().has(info.peer.toString())) return
        const connections = libp2p.getConnections(info.peer)
        if (connections.some((c) => !isLimited(c))) return
        const upgrading = connections.length > 0
        if (upgrading && !webRTC) return
        const cooldown = upgrading ? WEBRTC_UPGRADE_COOLDOWN_MS : RETRY_COOLDOWN_MS
        if (Date.now() - info.lastAttempt < cooldown) return

        const candidates = info.multiaddrs
            .filter((ma) => webRTC || !isWebRTCAddr(ma))
            .filter((ma) => !upgrading || isWebRTCAddr(ma))
            .sort((a, b) => rank(a) - rank(b))
        if (candidates.length === 0) return

        info.dialing = true
        info.lastAttempt = Date.now()
        try {
            for (const ma of candidates) {
                try {
                    // force: with a relayed connection open, libp2p would otherwise hand that one back
                    const connection = await libp2p.dial(ma, { signal: AbortSignal.timeout(DIAL_TIMEOUT_MS), force: upgrading })
                    console.log(`connected to discovered peer over ${connection.remoteAddr}`)
                    return
                } catch (e) {
                    console.log(`dialling discovered peer ${ma} failed:`, e?.message)
                }
            }
        } finally {
            info.dialing = false
        }
    }

    const onDiscovery = async (event) => {
        const { id, multiaddrs } = event.detail
        const peerId = id.toString()
        // a relay is tagged before it is announced, so the tag is there by now
        if (peerId === ownId || await isTaggedRelay(libp2p.peerStore, id, relayTags)) return
        const info = discovered.get(peerId) ?? { peer: id, multiaddrs: [], dialing: false, lastAttempt: 0, lastSeen: 0 }
        const known = new Map(info.multiaddrs.map((ma) => [ma.toString(), ma]))
        for (const ma of multiaddrs.filter(isBrowserDialable)) {
            const full = withPeerId(ma, peerId)
            known.set(full.toString(), full)
        }
        info.multiaddrs = [...known.values()]
        info.lastSeen = Date.now()
        discovered.set(peerId, info)
        void dialDiscovered(info)
    }

    const retry = setInterval(() => {
        for (const [peerId, info] of discovered) {
            if (Date.now() - info.lastSeen > FORGET_AFTER_MS) {
                discovered.delete(peerId)
                continue
            }
            void dialDiscovered(info)
        }
        // a reservation that expired or went with its relay is replaced here
        reserveOnRelays()
    }, RETRY_INTERVAL_MS)

    const hasCircuitAddressVia = (relayId) =>
        libp2p.getMultiaddrs().some((ma) => ma.toString().includes(`/p2p/${relayId}/p2p-circuit`))

    /** relay -> when it may be asked again; relay -> its failures in a row */
    const retryAt = new Map()
    const failures = new Map()
    /** relay -> when we may dial it again, while we lack reservations */
    const redialAt = new Map()
    /** the relays being dialled again right now: a dial may outlast the wait before the next */
    const redialling = new Set()

    /** @returns {Promise<'reserved' | 'no-hop' | 'refused'>} */
    async function reserve(connection) {
        const relayId = connection.remotePeer.toString()
        if (hasCircuitAddressVia(relayId)) return 'reserved'
        const deadline = Date.now() + HOP_WAIT_MS
        let hop = false
        while (!hop && Date.now() < deadline) {
            const peer = await libp2p.peerStore.get(connection.remotePeer).catch(() => null)
            hop = peer?.protocols?.includes(CIRCUIT_RELAY_HOP_PROTOCOL) ?? false
            if (!hop) await new Promise((resolve) => setTimeout(resolve, 250))
        }
        if (!hop) return 'no-hop'
        if (hasCircuitAddressVia(relayId)) return 'reserved'
        let timer
        try {
            // a relay that never answers must not hold the next one up (a reservation that
            // comes later still counts: its address appears, and we see it)
            await Promise.race([
                libp2p.components.transportManager.listen([connection.remoteAddr.encapsulate('/p2p-circuit')]),
                new Promise((resolve, reject) => {
                    timer = setTimeout(() => reject(new Error(`no answer within ${RESERVE_TIMEOUT_MS / 1000} s`)), RESERVE_TIMEOUT_MS)
                })
            ])
            console.log(`reserved a slot on relay ${relayId}`)
            return 'reserved'
        } catch (e) {
            console.log(`relay ${relayId} refused a reservation:`, e?.message)
            note(relayId, 'refused', e)
            return 'refused'
        } finally {
            clearTimeout(timer)
        }
    }

    /**
     * Whether we were told that this peer is a relay: one of the person's own (ownRelays), or
     * one the peer store tags as a relay (relayTags).
     */
    const toldOfRelay = async (peerId) => ownRelays().has(peerId.toString()) || isTaggedRelay(libp2p.peerStore, peerId, relayTags)

    function afterAttempt(peerId, outcome) {
        const relayId = peerId.toString()
        reservations.delete(relayId)
        // a slot that came is seen in our addresses (relay-search.js watchRelaySearch)
        if (outcome === 'reserved') {
            failures.delete(relayId)
            retryAt.delete(relayId)
            return
        }
        if (outcome === 'no-hop') {
            // news only of a peer we were told is a relay. Every direct connection is looked
            // at for the relay service, another browser reached over WebRTC too: that one
            // never was a relay, and the search for relays has nothing to say of it
            void toldOfRelay(peerId).then((told) => told && note(relayId, 'no-hop'))
            retryAt.set(relayId, Date.now() + NOT_A_RELAY_RECHECK_MS)
            return
        }
        const count = (failures.get(relayId) ?? 0) + 1
        failures.set(relayId, count)
        retryAt.set(relayId, Date.now() + reserveBackoffMs(count))
    }

    /**
     * Fewer reservations than we want and no connected relay left to ask: dial a relay we
     * know (bootstrap or Aleph) that we lost, quietly, once per backoff.
     */
    async function redialKnownRelays(reserved) {
        if (relayTags.length === 0) return
        const now = Date.now()
        // the relays the peer store tags (a record that lost its addresses keeps its tags)
        /** @type {Map<string, any>} */
        const relays = new Map()
        for (const peer of await libp2p.peerStore.all().catch(() => [])) {
            if (relayTags.some((tag) => peer.tags?.has(tag))) relays.set(peer.id.toString(), peer.id)
        }
        // no more dials than reservations are missing: Aleph may list relays long gone. A relay
        // of the person's own, and one of a contact, is dialled whatever the others give, and
        // before them
        const own = ownRelays()
        const contact = contactRelays()
        const kept = (relay) => own.has(relay) || contact.has(relay)
        let dials = MAX_RELAY_RESERVATIONS - [...reserved].filter((relay) => !kept(relay)).length
        const keptFirst = [...relays].sort(([a], [b]) => Number(kept(b)) - Number(kept(a)))
        for (const [relayId, peerId] of keptFirst) {
            if (dials <= 0 && !kept(relayId)) break
            if (reserved.has(relayId) || reservations.has(relayId) || redialling.has(relayId)) continue
            if (libp2p.getConnections().some((c) => c.remotePeer.toString() === relayId) || (redialAt.get(relayId) ?? 0) > now) continue
            const count = (failures.get(relayId) ?? 0) + 1
            redialAt.set(relayId, now + reserveBackoffMs(count))
            redialling.add(relayId)
            if (!kept(relayId)) dials -= 1
            // its record made new first when the peer store no longer gives all the addresses we
            // were told (relay-book.js), then dialled by its peer id, as bootstrap and Aleph
            // discovery dial it: with a dial by address beside theirs, the relay did not take a
            // new address book (tests/Passkeys.spec.js)
            Promise.resolve(relayBook?.keepDialable(relayId))
                .catch(() => false)
                .then(() => libp2p.peerStore.get(peerId))
                .then((peer) => peer.addresses.map(({ multiaddr }) => multiaddr), () => [])
                .then((addresses) => libp2p.dial(peerId, { signal: AbortSignal.timeout(relayDialTimeoutMs(addresses)) }))
                .then(() => {
                    console.log(`dialled relay ${relayId} again`)
                    // no reservation follows on a contact's relay to say that it answers again
                    if (contact.has(relayId)) failures.delete(relayId)
                })
                .catch((e) => {
                    failures.set(relayId, count)
                    console.log(`relay ${relayId} is not reachable:`, e?.message)
                    note(relayId, 'unreachable', e)
                })
                .finally(() => redialling.delete(relayId))
        }
    }

    const reserveOnRelays = () => {
        const reserved = reservedRelays(libp2p.getMultiaddrs())
        const own = ownRelays()
        const contact = contactRelays()
        const direct = libp2p.getConnections().filter((c) => !isLimited(c) && !isCircuitAddr(c.remoteAddr))
        const connected = direct.map((c) => c.remotePeer.toString())
        // nothing to do: every relay of our own holds our reservation, the others hold as many
        // as we want, and no contact's relay is lost
        const ownMissing = [...own].some((relay) => !reserved.has(relay))
        const contactLost = [...contact].some((relay) => !connected.includes(relay))
        const others = [...reserved].filter((relay) => !own.has(relay) && !contact.has(relay)).length
        if (!ownMissing && !contactLost && others >= MAX_RELAY_RESERVATIONS) return
        const chosen = relaysToReserve({
            reserved,
            connected,
            pending: new Set(reservations.keys()),
            retryAt,
            now: Date.now(),
            always: own,
            never: contact
        })
        for (const relayId of chosen) {
            const connection = direct.find((c) => c.remotePeer.toString() === relayId)
            const attempt = reserve(connection)
                .catch(() => 'refused')
                .then((outcome) => afterAttempt(connection.remotePeer, outcome))
            reservations.set(relayId, attempt)
        }
        if (chosen.length === 0 && reservations.size === 0) void redialKnownRelays(reserved)
    }

    /**
     * A device that slept comes back to connections that are gone, and some still look open:
     * libp2p's own check finds them in its time (every ten seconds), a ping finds them now.
     * Only silence ends a connection: a peer that answers stays, also one that answers that
     * it does not ping, or with any other error.
     */
    async function endWhatNoLongerAnswers() {
        const ping = libp2p.services?.ping
        if (typeof ping?.ping !== 'function') return
        /** @type {Map<string, any>} */
        const peers = new Map()
        for (const connection of libp2p.getConnections()) {
            if (!isLimited(connection)) peers.set(connection.remotePeer.toString(), connection.remotePeer)
        }
        await Promise.all([...peers].map(async ([peerId, peer]) => {
            const silence = new AbortController()
            const timer = setTimeout(() => silence.abort(new Error('no answer')), ALIVE_TIMEOUT_MS)
            try {
                await ping.ping(peer, { signal: silence.signal })
            } catch (e) {
                if (!silence.signal.aborted) return
                console.log(`peer ${peerId} did not answer within ${ALIVE_TIMEOUT_MS} ms: its connections are ended`)
                for (const connection of libp2p.getConnections(peer)) {
                    if (connection.remotePeer.toString() === peerId) connection.abort(new Error('no answer when the app was back'))
                }
            } finally {
                clearTimeout(timer)
            }
        }))
    }

    let stopped = false
    async function reconnect() {
        if (stopped) return
        retryAt.clear()
        failures.clear()
        redialAt.clear()
        for (const info of discovered.values()) info.lastAttempt = 0
        await endWhatNoLongerAnswers().catch((e) => console.log('could not check the open connections:', e?.message))
        if (stopped) return
        for (const info of discovered.values()) void dialDiscovered(info)
        reserveOnRelays()
    }

    libp2p.addEventListener('peer:discovery', onDiscovery)
    libp2p.addEventListener('connection:open', reserveOnRelays)
    libp2p.addEventListener('peer:identify', reserveOnRelays)
    libp2p.addEventListener('connection:close', reserveOnRelays)
    reserveOnRelays()

    const stop = () => {
        stopped = true
        clearInterval(retry)
        libp2p.removeEventListener('peer:discovery', onDiscovery)
        libp2p.removeEventListener('connection:open', reserveOnRelays)
        libp2p.removeEventListener('peer:identify', reserveOnRelays)
        libp2p.removeEventListener('connection:close', reserveOnRelays)
    }
    return Object.assign(stop, { reconnect })
}
