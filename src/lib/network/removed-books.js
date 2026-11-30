/**
 * Our copy of a removed contact's address book, and how it goes.
 *
 * The app keeps a copy of every contact's book: it writes its card into it and keeps it as
 * a backup (p2p-operations.js initReplicationBackup). Removing a contact (#82) deletes our
 * card from their book and stops following it, but the copy stayed in the browser:
 * OrbitDB's heads and index in IndexedDB, its entries as pinned blocks in Helia's
 * blockstore. All of it sealed to the contact, nothing we could read, but it stayed for
 * good.
 *
 * A copy goes only once a relay holds everything of it, our deletion of our card among it
 * (relay-heads.js relayHolding): until then the copy is where that deletion waits to reach
 * the contact. Invited again, they get our card all the same: before we write into their
 * book, our copy takes the relay's heads (relay-heads.js catchUp).
 *
 * Then the entries' blocks are unpinned and deleted, the database is dropped and closed,
 * and its IndexedDB databases are deleted. The book's manifest and access controller stay:
 * two small blocks that name its owner's DID, which our revocation names anyway. A new
 * request of theirs is checked by them (book-owner.js); without them the check waited on
 * the network.
 *
 * At every start the copies of books whose owner we removed (a revocation in our book,
 * revocations.js) go the same way: the ones earlier versions left, and the ones whose relay
 * did not answer in time.
 */
import { CID } from 'multiformats/cid'
import { base58btc } from 'multiformats/bases/base58'
import { parseAddress } from '@orbitdb/core'

/**
 * Deletes our copy of `db`: the blocks of its entries, the database itself, and its
 * IndexedDB databases. Its manifest and access controller stay (see above).
 *
 * @param {any} db the OrbitDB database, open
 * @param {{
 *   helia: any,
 *   store: { has: (cid: CID) => Promise<boolean>, delete: (cid: CID) => Promise<void> },
 *   indexedDB?: { databases?: () => Promise<{ name?: string }[]>, deleteDatabase: (name: string) => any }
 * }} options store: the blockstore Helia was given. Helia's own `blockstore.delete` first
 *   cancels the block's reprovide, which throws in a Helia without content routers, as the
 *   app's is ("No content routers available")
 * @returns {Promise<number>} how many blocks were deleted
 */
export async function deleteCopy(db, { helia, store, indexedDB = globalThis.indexedDB }) {
    const { hash: manifest } = parseAddress(db.address)
    const entries = (await db.log.values()).map((entry) => entry.hash)
    await db.drop()
    await db.close()
    let deleted = 0
    for (const hash of entries) {
        if (await deleteBlock(helia, store, hash)) deleted++
    }
    await deleteFiles(indexedDB, manifest)
    return deleted
}

/** unpins a block and deletes it from the blockstore: false when it was not there, or another pin holds it */
async function deleteBlock(helia, store, hash) {
    try {
        const cid = CID.parse(hash, base58btc)
        if (await helia.pins.isPinned(cid)) {
            // eslint-disable-next-line no-unused-vars
            for await (const _ of helia.pins.rm(cid)) {
                // rm unpins as it is iterated
            }
        }
        // pinned still: by another pin, which keeps it
        if (await helia.pins.isPinned(cid)) return false
        if (!(await store.has(cid))) return false
        await store.delete(cid)
        return true
    } catch (error) {
        console.log(`could not delete the block ${hash}:`, error?.message)
        return false
    }
}

/**
 * The IndexedDB databases of the book with manifest `hash`: OrbitDB keeps a database's heads
 * and index in level databases under `<directory>/orbitdb/<hash>/` (@orbitdb/core database.js).
 */
async function deleteFiles(indexedDB, hash) {
    if (typeof indexedDB?.databases !== 'function') return
    for (const { name } of await indexedDB.databases()) {
        if (typeof name === 'string' && name.includes(`/orbitdb/${hash}/`)) indexedDB.deleteDatabase(name)
    }
}

/**
 * The books this browser holds a copy of, by the IndexedDB databases OrbitDB made for them.
 *
 * @param {{ name?: string }[]} databases what `indexedDB.databases()` lists
 * @returns {string[]} their addresses, `/orbitdb/<manifest hash>`
 */
export function localBooks(databases) {
    const addresses = new Set()
    for (const { name } of databases) {
        const match = typeof name === 'string' && /\/orbitdb\/(zdpu[1-9A-Za-z]+)\/log\/_heads\/$/.exec(name)
        if (match) addresses.add(`/orbitdb/${match[1]}`)
    }
    return [...addresses]
}

/**
 * Of the books held here, the ones to forget: not one we keep (our own, the ones we follow),
 * and owned by somebody we removed.
 *
 * @param {string[]} held localBooks
 * @param {{ keep: Set<string>, removed: Set<string>, ownerOf: (address: string) => Promise<string | undefined> }} options
 *   ownerOf: the owner of a book, from the blocks held here (book-owner.js); undefined when
 *   it is not an address book
 * @returns {Promise<{ address: string, owner: string }[]>}
 */
export async function copiesToForget(held, { keep, removed, ownerOf }) {
    const forget = []
    for (const address of held) {
        if (keep.has(address)) continue
        let owner
        try {
            owner = await ownerOf(address)
        } catch (error) {
            console.log(`could not tell whose book ${address} is:`, error?.message)
            continue
        }
        if (owner && removed.has(owner)) forget.push({ address, owner })
    }
    return forget
}
