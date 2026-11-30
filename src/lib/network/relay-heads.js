/**
 * What a relay holds of an address book, asked with OrbitDB's own head exchange
 * (`/orbitdb/heads/<address>`, @orbitdb/core sync.js): our heads sent, so that the relay
 * fetches what it lacks, and its heads read. No new protocol and no new host: the relay
 * answers as any peer of the book does, and orbitdb-relay keeps the books it replicates
 * open, or opens one on demand.
 *
 * - `relayHolding`: a relay that holds everything of our copy. An OrbitDB log takes a head
 *   only with its history, so a relay whose heads include all of ours has every entry of
 *   ours (removed-books.js deletes a copy only then).
 * - `catchUp`: our copy takes the relay's heads, with their history, before we write into
 *   it. OrbitDB gives a new entry the clock of our heads plus one: written into a copy that
 *   lacks newer entries, it is older than they are, and the newer ones win. A copy opened
 *   anew (deleted when its owner was removed, or a new device) wrote our card at clock 1,
 *   and our own earlier deletion of it, at a later clock, kept it out of their book.
 */
import { CID } from 'multiformats/cid'
import { base58btc } from 'multiformats/bases/base58'
import { sha256 } from 'multiformats/hashes/sha2'
import * as dagCbor from '@ipld/dag-cbor'
import { Entry } from '@orbitdb/core'

/** how often a relay is asked, and how long apart: it may still be fetching what our heads name */
export const RELAY_TRIES = 6
export const RELAY_TRY_EVERY_MS = 5_000
/** how long one exchange with a relay may take */
const EXCHANGE_TIMEOUT_MS = 10_000

/** the protocol of OrbitDB's head exchange for `address` (@orbitdb/core sync.js headsSyncAddress) */
export const headsProtocol = (address) => `/orbitdb/heads/${address.replace(/^\/+/, '')}`

/** the hash OrbitDB gives an entry: the CID of its dag-cbor bytes, in base58btc (oplog/entry.js) */
export async function entryHash(bytes) {
    return CID.create(1, dagCbor.code, await sha256.digest(bytes)).toString(base58btc)
}

/** whether `theirs` holds each of `ours` */
export const holdsAll = (theirs, ours) => ours.every((hash) => theirs.includes(hash))

/**
 * The heads `peer` holds of the book at `address`, through OrbitDB's head exchange: ours
 * sent, theirs read. Whatever ours name that the peer lacks, it fetches from us.
 *
 * @param {any} libp2p
 * @param {any} peer a PeerId
 * @param {string} address
 * @param {Uint8Array[]} ours the bytes of our heads
 * @returns {Promise<Uint8Array[]>} the bytes of their heads
 */
export async function exchangeHeads(libp2p, peer, address, ours, { timeout = EXCHANGE_TIMEOUT_MS } = {}) {
    const signal = AbortSignal.timeout(timeout)
    const stream = await libp2p.dialProtocol(peer, headsProtocol(address), { signal })
    const stop = () => stream.abort?.(signal.reason ?? new Error('timed out'))
    signal.addEventListener('abort', stop, { once: true })
    try {
        const theirs = []
        await Promise.all([
            (async () => {
                for await (const value of stream) theirs.push(value.subarray())
            })(),
            (async () => {
                for (const bytes of ours) stream.send(bytes)
                await stream.close()
            })()
        ])
        return theirs
    } finally {
        signal.removeEventListener('abort', stop)
    }
}

/**
 * A relay that holds everything of our copy of `db`, or undefined: each relay we are
 * connected to, asked a few times. A relay that does not keep the book refuses the protocol.
 *
 * @param {any} db the OrbitDB database (not the sealed view of p2p-operations.js bookOf)
 * @param {{
 *   libp2p: any,
 *   relays: () => Promise<Set<string>>,
 *   tries?: number,
 *   every?: number,
 *   exchange?: typeof headsOf,
 *   sleep?: (ms: number) => Promise<void>
 * }} options relays: the peer ids of the relays we are connected to
 * @returns {Promise<string | undefined>} the relay's peer id
 */
export async function relayHolding(db, { libp2p, relays, tries = RELAY_TRIES, every = RELAY_TRY_EVERY_MS, exchange = headsOf, sleep = wait }) {
    for (let attempt = 1; attempt <= tries; attempt++) {
        const { hashes: ours, bytes } = await headBytes(db)
        for (const peer of connectedRelays(libp2p, await relays())) {
            try {
                if (holdsAll(await exchange(libp2p, peer, db.address, bytes), ours)) return String(peer)
            } catch (error) {
                console.log(`relay ${peer} did not tell its heads of ${db.address}: ${error?.name ?? error}`)
            }
        }
        if (attempt < tries) await sleep(every)
    }
    return undefined
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

/** the hashes of the heads `peer` holds of the book at `address`: exchangeHeads */
export async function headsOf(libp2p, peer, address, ours, options) {
    return Promise.all((await exchangeHeads(libp2p, peer, address, ours, options)).map(entryHash))
}

/** the relays among our connections, each once */
function connectedRelays(libp2p, ids) {
    const peers = libp2p.getConnections().map((connection) => connection.remotePeer).filter((peer) => ids.has(String(peer)))
    return [...new Map(peers.map((peer) => [String(peer), peer])).values()]
}

/** the bytes of our copy's heads, as the exchange sends them */
async function headBytes(db) {
    const heads = await db.log.heads()
    return { hashes: heads.map((head) => head.hash), bytes: (await Promise.all(heads.map((head) => db.log.storage.get(head.hash)))).filter(Boolean) }
}

/**
 * Our copy of `db` takes what a relay holds before we write into it (see above): the
 * relay's heads, joined with their history, which OrbitDB fetches from the network. The
 * first relay that answers counts.
 *
 * @param {any} db the OrbitDB database (p2p-operations.js bookOf passes it through)
 * @param {{ libp2p: any, relays: () => Promise<Set<string>>, exchange?: typeof exchangeHeads, decode?: (bytes: Uint8Array) => Promise<any> }} options
 * @returns {Promise<string | undefined>} the relay whose heads we took, if one answered
 */
export async function catchUp(db, { libp2p, relays, exchange = exchangeHeads, decode = (bytes) => Entry.decode(bytes) }) {
    const { bytes } = await headBytes(db)
    for (const peer of connectedRelays(libp2p, await relays())) {
        try {
            for (const theirs of await exchange(libp2p, peer, db.address, bytes)) {
                const entry = await decode(theirs)
                if (!(await db.log.has(entry.hash))) await db.log.joinEntry(entry)
            }
            return String(peer)
        } catch (error) {
            console.log(`could not take the heads of ${db.address} from relay ${peer}: ${error?.name ?? error}: ${error?.message ?? ''}`)
        }
    }
    return undefined
}
