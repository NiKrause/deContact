/**
 * Contact requests go from peer to peer: a libp2p protocol of deContact's own, in place
 * of a pubsub topic per DID.
 *
 * Bob's app opens a stream to Alice's peer (CONTACT_PROTOCOL), over WebRTC or a relay's
 * circuit. It writes the sealed request (contact-messages.js) and reads her receipt. No
 * topic is involved, so neither a relay nor a third peer subscribes to anything or sees a
 * message go by. The relay only carries the stream, which is sealed end to end anyway.
 *
 * - The receipt says the request arrived and was readable for Alice. It says nothing of
 *   her answer, which comes later and on its own: her card in Bob's book, or a request
 *   of her own.
 * - Bob needs Alice's libp2p peer: her invitation link and her QR code name it
 *   (contact-address.js). Alice learns Bob's from the stream his request came on.
 * - Bob tries every way to Alice's peer in turn (deliveryTargets), each for at most
 *   DELIVERY_TIMEOUT_MS: a connection already open; the circuits she announces, through the
 *   relays she holds a reservation on (pubsub peer discovery, every few seconds), also a relay
 *   Bob is not connected to; a circuit through each relay he is connected to; at last her peer
 *   id, for libp2p to find a way. A relay connects only peers with a reservation on itself, so
 *   a circuit through the wrong relay ends in NO_RESERVATION, and the next way is tried. Every
 *   way's error is reported, not only the last one.
 */
import { lpStream } from '@libp2p/utils'
import { peerIdFromString } from '@libp2p/peer-id'
import { multiaddr } from '@multiformats/multiaddr'
import { MAX_SEALED_LENGTH } from './contact-messages.js'
import { isBrowserDialable } from './peer-connectivity.js'

export const CONTACT_PROTOCOL = '/decontact/request/1.0.0'
/**
 * How long one attempt to deliver a request may take, per way to the peer: a peer out of
 * reach must not hold up the next round of resends for long.
 */
export const DELIVERY_TIMEOUT_MS = 10_000
/** a receipt is a few bytes */
const MAX_RECEIPT_LENGTH = 256

const encode = (text) => new TextEncoder().encode(text)
const decode = (bytes) => new TextDecoder().decode(bytes.subarray())

/** whether a text names a libp2p peer */
export function isPeerId(text) {
    if (typeof text !== 'string' || text.length > 128) return false
    try {
        peerIdFromString(text)
        return true
    } catch {
        return false
    }
}

/**
 * Alice answers the protocol: every request is read, handed to `onRequest`, and
 * acknowledged with a receipt.
 *
 * @param {import('libp2p').Libp2p} libp2p
 * @param {(text: string, from: string) => Promise<boolean>} onRequest the request as text,
 *   and the peer it came from; resolves whether it was a request for us
 * @returns {() => Promise<void>} stops answering
 */
export async function answerContactRequests(libp2p, onRequest) {
    await libp2p.handle(
        CONTACT_PROTOCOL,
        async (stream, connection) => {
            const signal = AbortSignal.timeout(DELIVERY_TIMEOUT_MS)
            try {
                const lp = lpStream(stream, { maxDataLength: MAX_SEALED_LENGTH })
                const text = decode(await lp.read({ signal }))
                const ok = await onRequest(text, connection.remotePeer.toString())
                await lp.write(encode(JSON.stringify({ v: 1, received: Boolean(ok) })), { signal })
                await stream.close({ signal })
            } catch (error) {
                stream.abort(error)
            }
        },
        // a browser reaches another one through a relay's circuit when WebRTC does not connect
        // resends come on streams of their own: room for a few on one connection
        { runOnLimitedConnection: true, maxInboundStreams: 32 }
    )
    return () => libp2p.unhandle(CONTACT_PROTOCOL)
}

/** the addresses to try for `peer`: what libp2p knows, else the circuits of our relays */
export function circuitAddresses(connections, relayPeers, peer) {
    const seen = new Set()
    const addresses = []
    for (const connection of connections) {
        const relay = connection.remotePeer.toString()
        if (!relayPeers.has(relay) || seen.has(relay)) continue
        seen.add(relay)
        const base = connection.remoteAddr.toString()
        const withRelay = base.includes(`/p2p/${relay}`) ? base : `${base}/p2p/${relay}`
        addresses.push(multiaddr(`${withRelay}/p2p-circuit/p2p/${peer}`))
    }
    return addresses
}

/**
 * The addresses of `peer` through relays they named (a code, their card): one for each
 * address of each relay. libp2p dials the relay first when it holds no connection to it.
 *
 * @param {string[]} relayAddresses addresses of relays, ending in /p2p/<relay>
 * @param {string} peer
 */
export function circuitsThrough(relayAddresses, peer) {
    const addresses = []
    for (const address of relayAddresses ?? []) {
        try {
            addresses.push(multiaddr(`${address}/p2p-circuit/p2p/${peer}`))
        } catch {
            // not an address: left out
        }
    }
    return addresses
}

/** the relay of a circuit address: `/…/p2p/<relay>/p2p-circuit…` */
const relayOf = (ma) => {
    const address = ma.toString()
    const at = address.indexOf('/p2p-circuit')
    return at === -1 ? undefined : address.slice(0, at).split('/p2p/').at(-1)
}

const short = (id) => (id ?? '').slice(-6)

/**
 * The ways to Alice's peer, best first, each named for the log: a connection already open,
 * the circuits she announces (through her relays), the circuits through our relays, the
 * circuits through the relays she named (her code, her card), her peer id. A relay comes
 * once: her announced circuit through it is the one kept. Our relays come before the ones she
 * named: a relay we hold a connection to says at once when she has no place on it, while one
 * we have to dial first, and which may be gone, costs the whole wait.
 *
 * @param {{ peer: any, connected: boolean, announced: any[], viaOurRelays: any[], viaNamedRelays?: any[] }} ways
 *   peer: her peer id; connected: we hold a connection to her; announced: her circuit
 *   addresses from the peer store, ending in /p2p/<her peer>; viaOurRelays: circuitAddresses();
 *   viaNamedRelays: circuitsThrough()
 * @returns {{ label: string, target: any }[]}
 */
export function deliveryTargets({ peer, connected, announced, viaOurRelays, viaNamedRelays = [] }) {
    const targets = []
    if (connected) targets.push({ label: 'open connection', target: peer })
    const relays = new Set()
    for (const ma of announced) {
        const relay = relayOf(ma)
        if (!relay || relays.has(relay)) continue
        relays.add(relay)
        targets.push({ label: `her relay ${short(relay)}`, target: ma })
    }
    for (const ma of viaOurRelays) {
        const relay = relayOf(ma)
        if (!relay || relays.has(relay)) continue
        relays.add(relay)
        targets.push({ label: `our relay ${short(relay)}`, target: ma })
    }
    for (const ma of viaNamedRelays) {
        const relay = relayOf(ma)
        if (!relay || relays.has(relay)) continue
        relays.add(relay)
        targets.push({ label: `the relay she named ${short(relay)}`, target: ma })
    }
    if (!connected) targets.push({ label: 'peer id', target: peer })
    return targets
}

/** her circuit addresses the peer store knows, which a browser can dial, ending in her peer id */
async function announcedCircuits(libp2p, peerId) {
    const peer = await libp2p.peerStore.get(peerId).catch(() => null)
    const own = `/p2p/${peerId.toString()}`
    return (peer?.addresses ?? [])
        .map(({ multiaddr }) => multiaddr)
        .filter((ma) => ma.toString().includes('/p2p-circuit') && !ma.toString().includes('/webrtc') && isBrowserDialable(ma))
        .map((ma) => (ma.toString().endsWith(own) ? ma : ma.encapsulate(own)))
}

/**
 * Bob delivers a request to Alice's peer: one stream, the request, her receipt.
 *
 * @param {import('libp2p').Libp2p} libp2p
 * @param {string} peer Alice's peer id
 * @param {string | (() => string | Promise<string>)} text the sealed request (contact-messages.js
 *   sealMessage), or what makes it once her device is reached: reaching it can take seconds,
 *   and a request made only then says what is true then (the name typed meanwhile)
 * @param {{ relayPeers?: Set<string>, namedRelays?: string[] }} options relayPeers: the relays
 *   to dial her through when libp2p knows no address of hers yet; namedRelays: the addresses
 *   of the relays she named, in her code or on her card
 * @returns {Promise<{ delivered: boolean, received?: boolean, via?: string, error?: string }>}
 *   delivered: her app answered the protocol; received: it could open the request; via: the
 *   way it went (deliveryTargets); error: every way's error, `<way>: <error>; …`
 */
export async function deliverContactRequest(libp2p, peer, text, { relayPeers = new Set(), namedRelays = [] } = {}) {
    if (!isPeerId(peer)) return { delivered: false, error: 'no peer to deliver to' }
    const peerId = peerIdFromString(peer)
    const targets = deliveryTargets({
        peer: peerId,
        connected: libp2p.getConnections(peerId).length > 0,
        announced: await announcedCircuits(libp2p, peerId),
        viaOurRelays: circuitAddresses(libp2p.getConnections(), relayPeers, peer),
        viaNamedRelays: circuitsThrough(namedRelays, peer)
    })
    const errors = []
    for (const { label, target } of targets) {
        const signal = AbortSignal.timeout(DELIVERY_TIMEOUT_MS)
        try {
            const stream = await libp2p.dialProtocol(target, CONTACT_PROTOCOL, { signal, runOnLimitedConnection: true })
            const lp = lpStream(stream, { maxDataLength: MAX_RECEIPT_LENGTH })
            await lp.write(encode(typeof text === 'function' ? await text() : text), { signal })
            const receipt = JSON.parse(decode(await lp.read({ signal })))
            await stream.close({ signal }).catch(() => {})
            return { delivered: true, received: receipt?.received === true, via: label }
        } catch (error) {
            errors.push(`${label}: ${error?.message ?? String(error)}`)
        }
    }
    return { delivered: false, error: errors.join('; ') || 'no way to their device' }
}
