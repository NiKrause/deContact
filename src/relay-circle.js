/**
 * Whose address books a relay keeps (#228, step 3).
 *
 * Without a setting a deContact relay keeps every address book a browser brings. With
 * `RELAY_OWNER_DIDS` it keeps the books of the people named there (its operators), of their
 * contacts, and of their contacts' contacts: `RELAY_CIRCLE_DEPTH` steps away, 2 unless set.
 * Everybody else's book is not opened, so nothing of it is fetched, stored or answered for.
 *
 * What the relay goes by is what every holder of a book can read without a key: the book's
 * owner (its access controller names them), and the keys of its documents. A contact's card
 * lies under `contact:<their DID>`. Whoever has a card, or the place the owner made for one,
 * in a book is a contact of the book's owner; an owner who removes somebody deletes both,
 * and deletes a card the removed contact writes back (lib/network/p2p-operations.js
 * `deleteCardWrittenBack`). The cards themselves stay sealed.
 *
 * The owner's revocation of an invitation (lib/network/revocations.js) no longer says whom
 * it means (#273): its key is a name only the two of them can work out, and the relay skips
 * it. One written before that, `revoked:<their DID>`, still counts here: the card under it
 * may still be in the book.
 *
 * The relay learns the keys as OrbitDB hands it the entries: each new entry of a book passes
 * the access controller once (`canAppend`), and the wrapper below notes the ones that count,
 * once the entry is allowed and its signature holds. Per key the entry latest in the
 * log's order counts, as in the documents database. Entries the relay already stored are not
 * shown to it again, so what it noted is kept in a file beside its data (src/relay.js) and
 * read at the next start.
 *
 * Runs in Node and the browser alike (no built-ins): relay-circle.spec.js.
 */
import { Entry } from '@orbitdb/core'
import { publicKeyFromDid } from '@le-space/orbitdb-access-controller-decontact'

export const OWNERS_ENV = 'RELAY_OWNER_DIDS'
export const DEPTH_ENV = 'RELAY_CIRCLE_DEPTH'
export const DEFAULT_DEPTH = 2
/** each step multiplies the people: beyond this a relay is as good as open */
export const MAX_DEPTH = 3

const CONTACT = 'contact:'
/** a revocation from before #273: the DID it revokes follows. Later ones name nobody */
const REVOKED = 'revoked:'
const counts = (key) => key.startsWith(CONTACT) || key.startsWith(`${REVOKED}did:`)
/** a did:key inside a longer text: the text of a code as the app copies it */
const DID_IN_TEXT = /did:key:z[1-9A-HJ-NP-Za-km-z]+/

/**
 * The circle as the relay's environment sets it.
 *
 * @param {Record<string, string | undefined>} env
 * @returns {{ owners: string[], depth: number } | null} null: no owner is named, every book is kept
 * @throws when an owner is no DID or the depth no number the relay can go by: it must not start
 *   as an open relay because of a typing mistake
 */
export function circleSettings(env) {
    // the DID as Settings copies it, or the text of one's own code, which names it too: a contact
    // address (`<DID>?peer=<peer id>`, contact-address.js) or an invitation link
    // (`https://…#/onboarding/<DID>?onBoardingToken=…`)
    const owners = [...new Set((env[OWNERS_ENV] ?? '').split(/[\s,]+/).filter(Boolean).map((text) => DID_IN_TEXT.exec(text)?.[0] ?? text))]
    if (owners.length === 0) return null
    for (const did of owners) {
        if (!publicKeyFromDid(did)) throw new Error(`${OWNERS_ENV}: "${did}" is not a deContact DID (did:key:z6Mk…)`)
    }
    const raw = (env[DEPTH_ENV] ?? '').trim()
    const depth = raw === '' ? DEFAULT_DEPTH : Number(raw)
    if (!Number.isInteger(depth) || depth < 0 || depth > MAX_DEPTH) {
        throw new Error(`${DEPTH_ENV}: "${raw}" is not a whole number from 0 to ${MAX_DEPTH}`)
    }
    return { owners, depth }
}

/** whether the entry with clock `a` comes after the one with clock `b` in a log's order (OrbitDB's clock.js) */
const later = (a, b) => a.time > b.time || (a.time === b.time && a.id > b.id)

/**
 * The circle of a relay: who is in it, as far as the books it holds say.
 *
 * @param {{ owners: string[], depth?: number, books?: Record<string, Record<string, [number, string, string]>> }} settings
 *   books: what was noted before (`toJSON().books`): per book owner and key, the clock and
 *   operation of the latest entry
 */
export function createCircle({ owners, depth = DEFAULT_DEPTH, books = {} }) {
    /** @type {Map<string, Map<string, { time: number, id: string, op: string }>>} book owner → key → latest entry */
    const noted = new Map()
    for (const [owner, keys] of Object.entries(books ?? {})) {
        const kept = new Map()
        for (const [key, entry] of Object.entries(keys ?? {})) {
            if (!Array.isArray(entry)) continue
            const [time, id, op] = entry
            if (typeof time === 'number' && typeof id === 'string' && typeof op === 'string') kept.set(key, { time, id, op })
        }
        if (kept.size > 0) noted.set(owner, kept)
    }
    /** @type {Map<string, number> | undefined} DID → steps from an owner, worked out when asked */
    let levels

    /** the contacts of `owner`, as their book says */
    function contactsOf(owner) {
        const contacts = new Set()
        const keys = noted.get(owner)
        if (!keys) return contacts
        for (const [key, { op }] of keys) {
            if (!key.startsWith(CONTACT) || op !== 'PUT') continue
            const did = key.slice(CONTACT.length)
            if (did === owner || keys.get(REVOKED + did)?.op === 'PUT') continue
            contacts.add(did)
        }
        return contacts
    }

    function allLevels() {
        if (levels) return levels
        levels = new Map(owners.map((did) => [did, 0]))
        let edge = [...owners]
        for (let step = 1; step <= depth && edge.length > 0; step++) {
            const next = []
            for (const did of edge) {
                for (const contact of contactsOf(did)) {
                    if (levels.has(contact)) continue
                    levels.set(contact, step)
                    next.push(contact)
                }
            }
            edge = next
        }
        return levels
    }

    return {
        owners,
        depth,
        contactsOf,
        /** how many steps `did` is from an owner; undefined: outside the circle */
        levelOf: (did) => allLevels().get(did),
        /** whether the relay keeps the address book of `did` */
        keeps: (did) => allLevels().has(did),
        /** how many people are 0, 1, 2 … steps away */
        sizes() {
            const sizes = Array.from({ length: depth + 1 }, () => 0)
            for (const level of allLevels().values()) sizes[level]++
            return sizes
        },
        /**
         * An entry the book of `owner` took. Only a contact's card and a revocation that
         * names its contact count, and of each key the entry latest in the log's order.
         *
         * @param {string} owner
         * @param {{ payload?: { op?: string, key?: string }, clock?: { time?: number, id?: string } }} entry
         * @returns {boolean} whether it changed what is noted
         */
        note(owner, entry) {
            const { op, key } = entry?.payload ?? {}
            const { time, id } = entry?.clock ?? {}
            if (typeof key !== 'string' || !counts(key)) return false
            if ((op !== 'PUT' && op !== 'DEL') || typeof time !== 'number' || typeof id !== 'string') return false
            let keys = noted.get(owner)
            if (!keys) noted.set(owner, (keys = new Map()))
            const before = keys.get(key)
            if (before && !later({ time, id }, before)) return false
            keys.set(key, { time, id, op })
            if (before?.op === op) return true
            levels = undefined
            return true
        },
        /** what was noted, to keep between starts */
        toJSON() {
            const books = {}
            for (const [owner, keys] of noted) {
                books[owner] = Object.fromEntries([...keys].map(([key, { time, id, op }]) => [key, [time, id, op]]))
            }
            return { v: 1, books }
        }
    }
}

/** what a browser is told, in the relay's log, when a book is not opened */
export const outsideTheCircle = (owner) => `the address book of ${owner} is outside this relay's circle`

/**
 * deContact's access controller for a relay with a circle: a book whose owner is outside is
 * not opened (the relay then neither fetches nor answers for it), and a book it holds takes
 * nothing new once its owner has left the circle. The entries a book takes are shown to the
 * circle.
 *
 * @param {Function & { type: string }} Inner @le-space/orbitdb-access-controller-decontact
 * @param {ReturnType<typeof createCircle>} circle
 * @param {{ changed?: () => void, refused?: (owner: string) => void, verify?: typeof Entry.verify }} [options]
 *   changed: something new was noted; refused: a book was not opened
 */
export function circleAccessController(Inner, circle, { changed = () => {}, refused = () => {}, verify = Entry.verify } = {}) {
    const Wrapped = (options) => {
        const create = Inner(options)
        return async (context) => {
            const controller = await create(context)
            const { owner } = controller
            if (!circle.keeps(owner)) {
                refused(owner)
                throw new Error(outsideTheCircle(owner))
            }
            return {
                ...controller,
                canAppend: async (entry) => {
                    if (!circle.keeps(owner)) return false
                    if (!(await controller.canAppend(entry))) return false
                    // the log checks the entry's signature only after this: an entry that
                    // merely names an allowed writer must not bring anybody into the circle
                    const signed = await Promise.resolve()
                        .then(() => verify(context.orbitdb.identity, entry, context.identities))
                        .catch(() => false)
                    if (signed && circle.note(owner, entry)) changed()
                    return true
                }
            }
        }
    }
    Wrapped.type = Inner.type
    return Wrapped
}
