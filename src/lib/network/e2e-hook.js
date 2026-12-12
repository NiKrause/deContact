/**
 * The end-to-end tests' hook (#81), as in Le-Space/belege: `window.__decontactE2E`.
 *
 * p2p-operations.js loads this module only when the build sets VITE_E2E
 * (tests/start-e2e-server.mjs does), so a production build contains neither the module
 * nor the global (scripts/check-production-build.mjs fails the build otherwise).
 *
 * It writes into any address book by its address the way any copy of the app could: as
 * the page's OrbitDB identity, through the access controller, but without the app's
 * rules and without sealing (tests/WriteAccess.spec.js). Every call says what happened
 * instead of throwing, so the test can tell a refused write from a broken page.
 */
import { multiaddr } from '@multiformats/multiaddr'
import { CID } from 'multiformats/cid'
import { base58btc } from 'multiformats/bases/base58'
import { sha256 } from 'multiformats/hashes/sha2'
import * as raw from 'multiformats/codecs/raw'
import * as json from 'multiformats/codecs/json'

/**
 * @param {any} orbitdb the page's OrbitDB
 * @param {{ pauseRequests: () => void, resumeRequests: () => void, deliver: (peer: string, text: string) => Promise<object>, open: (address: string) => Promise<any>, ourDidIn: (owner: string) => Promise<string | undefined>, didInOurBook: (contact: string) => Promise<string>, older: (on: boolean) => Promise<void>, as: (db: any, did: string, write: () => Promise<string>) => Promise<string> }} requests
 *   pauseRequests: the app answers no contact request, as an app in the background
 *   (tests/Onboarding.spec.js); deliver: a message of the test's own making, sent as the
 *   app sends requests (tests/ContactRequestSecurity.spec.js); open: a book as the app
 *   opens it, one instance per address; ourDidIn: the DID this page has in somebody's book
 *   alone (#273), and didInOurBook: the one somebody has in this page's; as: a write as that DID, or as the page's own
 */
export function installE2EHook(orbitdb, requests) {
    const libp2p = orbitdb.ipfs.libp2p
    const open = (address) => requests.open(address)
    /** a write as the page's own identity, or as the DID `as` it has in that book alone (#273) */
    const write = async (address, as, run) => {
        const db = await open(address)
        return requests.as(db, as ?? orbitdb.identity.id, () => run(db))
    }
    const attempt = async (write) => {
        try {
            return { ok: true, hash: await write() }
        } catch (error) {
            return { ok: false, error: String(error?.message ?? error) }
        }
    }
    window.__decontactE2E = {
        /** opens a book by its address: its owner and access controller, from its manifest */
        async open(address) {
            const db = await open(address)
            return { address: db.address, type: db.access?.type, owner: db.access?.owner }
        },
        /** puts a document as it is, as the page's identity or as `as`: `{ ok: true, hash }` or `{ ok: false, error }` */
        put: (address, doc, as) => attempt(() => write(address, as, (db) => db.put(doc))),
        /** deletes a document, as the page's identity or as `as`: `{ ok: true, hash }` or `{ ok: false, error }` */
        del: (address, key, as) => attempt(() => write(address, as, (db) => db.del(key))),
        /** the DID this page has in the book of `owner` alone (#273, identity/pairwise.js) */
        didIn: (owner) => requests.ourDidIn(owner),
        /** the DID `contact` has in this page's own book alone (#273) */
        didOf: (contact) => requests.didInOurBook(contact),
        /**
         * This page behaves as an app from before #273 (`true`), or as it is (`false`): it says
         * nothing of a DID per relationship, takes no invitation for one and moves no card
         * (tests/ContactsMove.spec.js).
         */
        older: (on) => requests.older(on),
        /** the documents as this page stores them, sealed or not: `[{ key, value, hash }]` */
        async all(address) {
            const records = await (await open(address)).all()
            return records.map(({ key, value, hash }) => ({ key, value, hash }))
        },
        /** the hashes of every entry in the book's log, the ones a newer one replaced too */
        async entries(address) {
            const entries = await (await open(address)).log.values()
            return entries.map((entry) => entry.hash)
        },
        /**
         * dials a peer by its address, e.g. a relay this browser was not told of
         * (tests/TwoRelays.spec.js): `{ ok: true, hash: <the address dialled> }` or `{ ok: false, error }`
         */
        dial: (address) => attempt(async () => String((await libp2p.dial(multiaddr(address))).remoteAddr)),
        /** which of these blocks (OrbitDB hashes) this browser's blockstore holds, without asking the network */
        async heldBlocks(hashes) {
            const held = []
            for (const hash of hashes) {
                if (await orbitdb.ipfs.blockstore.has(CID.parse(hash, base58btc))) held.push(hash)
            }
            return held
        },
        /** which of these blocks (CIDs as strings, a card's sound or film, #236) this browser's blockstore holds, without asking the network */
        async heldCids(cids) {
            const held = []
            for (const cid of cids) {
                if (await orbitdb.ipfs.blockstore.has(CID.parse(cid))) held.push(cid)
            }
            return held
        },
        /**
         * puts a file of the test's making into this browser's blockstore as one raw block,
         * CIDv1 and SHA-256, unchecked, as an app of somebody else's making could (#236): its CID
         */
        async putRawBlock(text) {
            const bytes = new TextEncoder().encode(text)
            const cid = CID.createV1(raw.code, await sha256.digest(bytes))
            await orbitdb.ipfs.blockstore.put(cid, bytes)
            return { cid: cid.toString(), size: bytes.length }
        },
        /**
         * puts a file of the test's making into this browser's blockstore as one block, CIDv1
         * `json` and SHA-256, as a collection's maker would (#240): its CID, for bitswap to serve
         */
        async putJsonBlock(text) {
            const bytes = new TextEncoder().encode(text)
            const cid = CID.createV1(json.code, await sha256.digest(bytes))
            await orbitdb.ipfs.blockstore.put(cid, bytes)
            return cid.toString()
        },
        pauseRequests: requests.pauseRequests,
        resumeRequests: requests.resumeRequests,
        deliver: requests.deliver
    }
}
