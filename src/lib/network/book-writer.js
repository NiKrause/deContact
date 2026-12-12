/**
 * Who writes into somebody's address book (#273).
 *
 * OrbitDB signs every entry of a database with the identity the database was opened with,
 * the one of the OrbitDB instance. We write our card into a contact's book as an identity
 * made for that one book (identity/pairwise.js), and into the book of a contact from before
 * as ourselves. So the identity a book of somebody else is opened with is one that stands
 * for another: ours at first, and for each write the one the document is written as.
 *
 * - `DocumentsWithWriter` is what `orbitdb.open(address, { Database })` takes: OrbitDB's
 *   documents database, opened with such an identity.
 * - `writeAs(db, identity, write)` makes `identity` the writer and runs `write`, one write
 *   at a time for a database: the log reads the identity when it appends, and two writes
 *   as two identities are not to cross.
 *
 * Reading a book and following it does not depend on the identity; nor does what a peer or
 * a relay accepts: they check every entry by the identity it names.
 */
import { Documents } from '@orbitdb/core'

/**
 * An identity that stands for another, which can be changed.
 *
 * @param {any} identity an OrbitDB identity: the one it stands for at first
 */
export function switchableIdentity(identity) {
    let current = identity
    return {
        get id() { return current.id },
        get publicKey() { return current.publicKey },
        get signatures() { return current.signatures },
        get type() { return current.type },
        get hash() { return current.hash },
        get bytes() { return current.bytes },
        // OrbitDB hands the identity it holds, this one, to its own `sign`
        sign: (_identity, data) => current.sign(current, data),
        verify: (signature, publicKey, data) => current.verify(signature, publicKey, data),
        /** stands for `next` from now on */
        use(next) {
            current = next
        }
    }
}

/** @type {WeakMap<object, ReturnType<typeof switchableIdentity>>} */
const writers = new WeakMap()
/** @type {WeakMap<object, Promise<any>>} the write under way, by database */
const turns = new WeakMap()

/** OrbitDB's documents database, whose writer `writeAs` chooses */
export async function DocumentsWithWriter(options) {
    const writer = switchableIdentity(options.identity)
    const db = await Documents()({ ...options, identity: writer })
    writers.set(db, writer)
    return db
}

/**
 * Runs `write` on `db` with `identity` as the one that signs, after the writes before it.
 *
 * @template T
 * @param {object} db opened with `DocumentsWithWriter`
 * @param {any} identity an OrbitDB identity
 * @param {() => Promise<T>} write
 * @returns {Promise<T>}
 */
export function writeAs(db, identity, write) {
    const writer = writers.get(db)
    if (!writer) return Promise.reject(new Error(`${db?.address} was not opened to write as another identity`))
    const turn = (turns.get(db) ?? Promise.resolve()).then(async () => {
        writer.use(identity)
        return write()
    })
    // a write that failed does not fail the ones after it
    turns.set(db, turn.catch(() => {}))
    return turn
}

/** for tests: `db` as `DocumentsWithWriter` would have opened it */
export function withWriter(db, identity) {
    const writer = switchableIdentity(identity)
    writers.set(db, writer)
    return writer
}
