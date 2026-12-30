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
 * - `leaveWith`: a relay we are about to leave takes what we wrote last, in several books.
 * - `catchUp`: our copy takes the relay's heads, with their history, before we write into
 *   it. OrbitDB gives a new entry the clock of our heads plus one: written into a copy that
 *   lacks newer entries, it is older than they are, and the newer ones win. A copy opened
 *   anew (deleted when its owner was removed, or a new device) wrote our card at clock 1,
 *   and our own earlier deletion of it, at a later clock, kept it out of their book.
 * - `fetchHistory`: the entries those heads lead to, fetched in short tries before OrbitDB
 *   joins them. A peer's bitswap remembers the blocks it sent us, and a second want for one
 *   of them is merged into that memory instead of being answered (@helia/bitswap
 *   peer-want-lists/ledger.js `addWants`). So a block we had, deleted (removed-books.js) and
 *   want again never comes, and OrbitDB's own fetch waits its 30 seconds per block for
 *   nothing. A try given up cancels the want at the peer; the next try is a new want, which
 *   the peer answers.
 *
 * The exchange sends heads one after another with nothing between them, and a stream hands
 * its reader whatever it has buffered: several heads in one chunk, or one large head in
 * several (orbitdb/orbitdb#1261). `exchangeHeads` splits what it reads where each head ends,
 * as the patched OrbitDB does (patches/@orbitdb__core@4.0.4.patch, whose splitter it takes).
 */
import { CID } from 'multiformats/cid'
import { base58btc } from 'multiformats/bases/base58'
import { sha256 } from 'multiformats/hashes/sha2'
import * as dagCbor from '@ipld/dag-cbor'
import { Entry } from '@orbitdb/core'
// added to @orbitdb/core by deContact's patch: splits bytes into the CBOR items they hold, each byte read once
import { CborItemSplitter } from '@orbitdb/core/src/utils/cbor-item-length.js'

/** how often a relay is asked, and how long apart: it may still be fetching what our heads name */
export const RELAY_TRIES = 6
export const RELAY_TRY_EVERY_MS = 5_000
/** how long one exchange with a relay may take */
const EXCHANGE_TIMEOUT_MS = 10_000
/** the longest head the exchange takes, as OrbitDB's own (sync.js MaxHeadLength) */
const MAX_HEAD_LENGTH = 4 * 1024 * 1024
/** how long one try for a block of the history may take, and how many tries a block gets */
export const BLOCK_TRY_MS = 3_000
export const BLOCK_TRIES = 5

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
 * @returns {Promise<Uint8Array[]>} the bytes of their heads, one head each, however the
 *   stream cut them
 * @throws when the stream ends in the middle of a head, or what it sends is no CBOR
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
                // every head is one dag-cbor block: taken one at a time, where its CBOR item ends
                const heads = CborItemSplitter(MAX_HEAD_LENGTH)
                for await (const value of stream) theirs.push(...heads.push(value.subarray()))
                if (heads.pending() > 0) throw new Error(`the heads exchange ended in the middle of a head (${heads.pending()} bytes left)`)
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

/** how long a relay we leave is given to take what we wrote last, and how many books it is asked for at a time */
export const LEAVE_WITHIN_MS = 8_000
const LEAVE_AT_A_TIME = 8

/**
 * Waits until `relay` holds everything of our copies of `books`, `within` ms at most: what we
 * wrote a moment ago is sent with our heads (relayHolding), and whoever reaches no other relay
 * finds it there after we left. A relay that does not keep one of them is asked for it a few
 * times and no more; one we are not connected to is not waited for.
 *
 * @param {any[]} books the OrbitDB databases
 * @param {{ libp2p: any, relay: string, within?: number, tries?: number, every?: number, exchange?: typeof headsOf }} options
 *   relay: its peer id
 * @returns {Promise<boolean>} whether it holds them all; never rejects
 */
export async function leaveWith(books, { libp2p, relay, within = LEAVE_WITHIN_MS, tries = 4, every = 500, exchange }) {
    const relays = async () => new Set([relay])
    const connected = () => connectedRelays(libp2p, new Set([relay])).length > 0
    let over = false
    const taken = async () => {
        const waiting = [...books]
        let all = true
        while (waiting.length > 0) {
            if (over || !connected()) return false
            const held = await Promise.all(waiting.splice(0, LEAVE_AT_A_TIME).map((db) =>
                relayHolding(db, { libp2p, relays, tries, every, ...(exchange ? { exchange } : {}) }).catch(() => undefined)
            ))
            all &&= held.every(Boolean)
        }
        return all
    }
    const held = await Promise.race([taken(), wait(within).then(() => false)])
    over = true
    return held
}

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
 * @param {{
 *   libp2p: any,
 *   helia?: any,
 *   relays: () => Promise<Set<string>>,
 *   exchange?: typeof exchangeHeads,
 *   decode?: (bytes: Uint8Array) => Promise<any>,
 *   fetch?: typeof fetchHistory
 * }} options helia: whose blockstore the history is fetched into (fetchHistory); without it OrbitDB fetches alone
 * @returns {Promise<string | undefined>} the relay whose heads we took, if one answered
 */
export async function catchUp(db, { libp2p, helia, relays, exchange = exchangeHeads, decode = (bytes) => Entry.decode(bytes), fetch = fetchHistory }) {
    const { bytes } = await headBytes(db)
    for (const peer of connectedRelays(libp2p, await relays())) {
        try {
            const heads = await exchange(libp2p, peer, db.address, bytes)
            // the history first, in short tries: OrbitDB's join then finds every block here
            if (helia) await fetch(helia, heads)
            for (const theirs of heads) {
                const entry = await decode(theirs)
                if (!(await db.log.has(entry.hash))) await db.log.joinEntry(entry)
            }
            return String(peer)
        } catch (error) {
            console.log(`could not take the heads of ${db.address} from relay ${peer}: ${error?.name ?? error}`)
        }
    }
    return undefined
}

/** the entries an entry names: those before it, and the ones it points further back to */
function namedBy(bytes) {
    const entry = dagCbor.decode(bytes)
    return [...(Array.isArray(entry?.next) ? entry.next : []), ...(Array.isArray(entry?.refs) ? entry.refs : [])].filter((hash) => typeof hash === 'string')
}

/** a block from `helia`'s blockstore, from the network if it is not there, within `ms` */
async function blockWithin(helia, cid, ms) {
    const chunks = []
    for await (const chunk of helia.blockstore.get(cid, { signal: AbortSignal.timeout(ms) })) chunks.push(chunk)
    const bytes = new Uint8Array(chunks.reduce((length, chunk) => length + chunk.byteLength, 0))
    let offset = 0
    for (const chunk of chunks) {
        bytes.set(chunk.subarray ? chunk.subarray() : chunk, offset)
        offset += chunk.byteLength
    }
    return bytes
}

/**
 * The entries `heads` lead to, each fetched into `helia`'s blockstore unless it is there: in
 * short tries, a new want each time (see above). A block no try brings is left to OrbitDB.
 *
 * @param {any} helia
 * @param {Uint8Array[]} heads the bytes of head entries
 * @param {{ tries?: number, tryMs?: number }} options
 * @returns {Promise<{ fetched: number, missing: string[] }>} how many blocks came from the network, and the hashes that did not come
 */
export async function fetchHistory(helia, heads, { tries = BLOCK_TRIES, tryMs = BLOCK_TRY_MS } = {}) {
    const seen = new Set()
    const missing = []
    let fetched = 0
    let level = [...new Set(heads.flatMap(namedBy))]
    while (level.length > 0) {
        for (const hash of level) seen.add(hash)
        const next = await Promise.all(level.map(async (hash) => {
            const cid = CID.parse(hash, base58btc)
            const here = await helia.blockstore.has(cid)
            for (let attempt = 1; attempt <= tries; attempt++) {
                try {
                    const bytes = await blockWithin(helia, cid, tryMs)
                    if (!here) fetched++
                    return namedBy(bytes)
                } catch {
                    // given up: the want is cancelled at the peers, and the next try is a new one
                }
            }
            missing.push(hash)
            return []
        }))
        level = [...new Set(next.flat())].filter((hash) => !seen.has(hash))
    }
    if (missing.length > 0) console.log(`could not fetch ${missing.length} entries of a book's history in ${tries} tries each`)
    return { fetched, missing }
}
