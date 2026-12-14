/**
 * An OrbitDB documents database of an address book that seals what is put into it and
 * opens what is read from it (cards.js). Everything else - address, events, access,
 * del, drop, close - is the database's own.
 *
 * - Our own book: `get` and `all` open every document with our keys.
 * - Somebody else's book (we write our card into it, or keep it as a backup): we can
 *   read only the clear fields; the rest is sealed to its owner.
 *
 * The book's owner is the DID in its access controller's manifest, so a document is
 * never sealed to somebody a writer merely claims.
 *
 * A contact's document in our book, `contact:<DID>`, may lie under a DID made for our book
 * alone (#273, identity/pairwise.js): their card, or the place we made for it. It is read
 * with the person as `owner` and that DID as `as`.
 */
import AddressBookAccessController from '@le-space/orbitdb-access-controller-decontact'
import { contactKey } from '@le-space/orbitdb-access-controller-decontact'
import { isSealedCard, openCard, sealCard } from './cards.js'

const CONTACT = contactKey('')

const wrapped = new WeakMap()

/**
 * @param {any} db an open documents database
 * @param {{ me: string, keys?: { publicKey: Uint8Array, privateKey: CryptoKey }, didOf?: (person: string) => Promise<string> }} options
 *   me: our DID; keys: our pair (used only when the book is ours); didOf: the DID a
 *   contact has in our book (identity/pairwise.js `didInOurBook`)
 */
export function sealedBook(db, { me, keys, didOf }) {
    if (wrapped.has(db)) return wrapped.get(db)
    if (db?.access?.type !== AddressBookAccessController.type || typeof db.access.owner !== 'string') {
        throw new Error(`${db?.address} is not a deContact address book`)
    }
    const bookOwner = db.access.owner
    const ours = bookOwner === me
    const open = (value) => openCard(value, { bookOwner, keys: ours ? keys : undefined, didOf: ours ? didOf : undefined })
    const openRecord = async (record) => {
        if (!record) return record
        const value = await open(record.value)
        // the place we made for a contact's card, under the DID they have here
        const under = ours && typeof record.key === 'string' && record.key.startsWith(CONTACT) ? record.key.slice(CONTACT.length) : undefined
        if (under && value && typeof value.owner === 'string' && value.owner !== under && value.sealed !== true) value.as = under
        return { ...record, value }
    }

    const overrides = {
        bookOwner,
        sealed: true,
        put: async (doc) => db.put(await sealCard(doc, { bookOwner, writer: me })),
        get: async (key) => openRecord(await db.get(key)),
        all: async () => Promise.all((await db.all()).map(openRecord)),
        /** the documents still stored in the clear (written before #59) */
        unsealed: async () => (await db.all()).filter((record) => !isSealedCard(record.value)),
        /**
         * The documents as they were put, newest first, each opened as `all` opens it: every
         * version the log keeps, not only the one that counts now. A document that cannot be
         * opened is left out.
         *
         * @param {{ amount?: number }} [options] amount: the most entries of the log to read
         */
        history: async function* ({ amount = -1 } = {}) {
            for await (const entry of db.log.iterator({ amount })) {
                const { op, key, value } = entry?.payload ?? {}
                if (op !== 'PUT') continue
                const opened = await openRecord({ hash: entry.hash, key, value }).catch(() => undefined)
                if (opened?.value) yield opened
            }
        },
        /** the database itself, as relays and backups see it */
        raw: db
    }
    const book = new Proxy(db, {
        get(target, property) {
            if (Object.hasOwn(overrides, property)) return overrides[property]
            const value = Reflect.get(target, property, target)
            return typeof value === 'function' ? value.bind(target) : value
        }
    })
    wrapped.set(db, book)
    return book
}
