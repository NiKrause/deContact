/**
 * Revoking the invitation of a contact we removed (#82).
 *
 * An invitation (@le-space/orbitdb-access-controller-decontact `createInvitation`) lets a
 * contact write their own card, `contact:<their DID>`, into our address book, and it never
 * expires: the access controller only checks that we signed it. So removing a contact
 * leaves them able to write their card back. Instead of changing the controller (and every
 * relay that bundles it), the owner's app writes a revocation into its own book and stops
 * counting their card:
 *
 * - `revoked:<name>`: `_id`, and sealed to us whom it means (`revokes`), our DID as `owner`
 *   and the time. Only the owner may write a key other than `contact:<own DID>`, so nobody
 *   else can write or delete it. It goes through the sealed book like every document
 *   (cards.js): `_id` stays in the clear, so the contact's app sees it in its copy of our
 *   book; the rest is sealed to us.
 * - The name does not say who was removed (#273, step 1). It is one only the two of us can
 *   work out, each from their own key and the other's DID (encryption/sealing.js
 *   `sharedName`), for this book. A relay, and the other contacts who keep a copy of the
 *   book, see that a revocation exists, not whom it means, and cannot check a guess.
 *   Until then the key was `revoked:<their DID>`: a revocation written so still counts,
 *   and is lifted with the other; none is written so any more.
 * - While it exists, our app ignores `contact:<their DID>`, whenever and however often
 *   they write it. That is sound because only they, or we, may write under that key.
 * - Inviting them again (any request that carries an invitation for them) deletes it first.
 * - The contact's app stops writing its card into a book that revoked it.
 *
 * Pure functions on records and a book's `get`/`put`/`del`, without app state
 * (revocations.spec.js); p2p-operations.js calls them.
 */
import { contactKey } from '@le-space/orbitdb-access-controller-decontact'
import { areKeysOf, sharedName } from '../encryption/sealing.js'

const PREFIX = 'revoked:'
const CONTACT = contactKey('')
/** what the name is made for: changed, no revocation written before is found again */
const CONTEXT = 'decontact/revoked/v1'

/** the key of a revocation as it was until #273: it names the contact. Read, never written */
export const revocationKeyByDid = (did) => `${PREFIX}${did}`

/**
 * The key of the revocation of `contact`'s invitation into `owner`'s address book. The two
 * of them get the same one, each with their own keys; nobody else gets it at all.
 *
 * @param {{ owner: string, contact: string, keys: { publicKey: Uint8Array, privateKey: CryptoKey } }} options
 *   keys: of whoever asks, the owner or the contact
 */
export async function revocationKey({ owner, contact, keys }) {
    // the one of the two whose keys these are not
    const other = areKeysOf(keys, owner) ? contact : owner
    return `${PREFIX}${await sharedName(keys, other, { context: `${CONTEXT}\n${owner}\n${contact}` })}`
}

/** whether a document of an address book (`{ key, value }`) is a revocation */
export const isRevocation = (record) => typeof record?.key === 'string' && record.key.startsWith(PREFIX)

/** the revocation document: as small as it gets */
export const revocationOf = (did, { owner, key, now = Date.now() }) => ({ _id: key, owner, revokes: did, revokedAt: now })

/** whom a revocation of our own book means: what it says, sealed to us; before #273, its key */
function revokedBy(record) {
    if (typeof record.value?.revokes === 'string') return record.value.revokes
    const named = record.key.slice(PREFIX.length)
    return named.startsWith('did:') ? named : undefined
}

/**
 * The DIDs whose invitation these records of our own address book revoke.
 *
 * @param {{ key: string, value: any }[]} records as our book lists them, opened (sealed-book.js)
 */
export function revokedDids(records) {
    return new Set(records.filter(isRevocation).map(revokedBy).filter((did) => did !== undefined))
}

/**
 * The records of our address book that count: no revocation, and no card of a contact
 * whose invitation is revoked.
 *
 * A contact's card lies under `contact:<their DID>`, or under the DID they have in our
 * book alone (#273, identity/pairwise.js): opened, it names them as `owner` either way.
 * What they write under that DID without saying who they are is theirs all the same:
 * `didOf` gives the DID each removed contact has in our book.
 *
 * @param {{ key: string, value: any }[]} records as our book lists them, opened (sealed-book.js)
 * @param {{ didOf?: Map<string, string> }} [options] didOf: for each removed contact, the DID they have in our book alone
 * @returns {{ visible: { key: string, value: any }[], ignored: string[], ignoredKeys: string[] }}
 *   ignored: the DIDs whose card is there and does not count; ignoredKeys: where each lies
 */
export function withoutRevoked(records, { didOf = new Map() } = {}) {
    const revoked = revokedDids(records)
    /** the keys a removed contact may write under, each with whose it is */
    const theirs = new Map()
    for (const did of revoked) {
        theirs.set(contactKey(did), did)
        if (didOf.has(did)) theirs.set(contactKey(didOf.get(did)), did)
    }
    const ignored = []
    const ignoredKeys = []
    const visible = records.filter((record) => {
        if (isRevocation(record)) return false
        if (typeof record.key !== 'string' || !record.key.startsWith(CONTACT)) return true
        const did = revoked.has(record.value?.owner) ? record.value.owner : theirs.get(record.key)
        if (did === undefined) return true
        ignored.push(did)
        ignoredKeys.push(record.key)
        return false
    })
    return { visible, ignored, ignoredKeys }
}

/**
 * We removed `did`: their invitation into `book`, our own, counts no more.
 *
 * @param {{ put: (doc: object) => Promise<string> }} book our address book
 * @param {string} did the contact
 * @param {{ owner: string, keys: { publicKey: Uint8Array, privateKey: CryptoKey }, now?: number }} options
 *   owner: our DID; keys: ours
 */
export async function revoke(book, did, { owner, keys, now }) {
    return book.put(revocationOf(did, { owner, key: await revocationKey({ owner, contact: did, keys }), now }))
}

/**
 * We invite `did` again: their card counts again.
 *
 * @param {{ get: (key: string) => Promise<any>, del: (key: string) => Promise<string> }} book our address book
 * @param {string} did
 * @param {{ owner: string, keys: { publicKey: Uint8Array, privateKey: CryptoKey } }} options owner: our DID; keys: ours
 * @returns {Promise<boolean>} whether there was a revocation
 */
export async function liftRevocation(book, did, { owner, keys }) {
    let lifted = false
    // the one under their DID too: written before #273, or by a device of ours that runs an earlier version
    for (const key of [await revocationKey({ owner, contact: did, keys }), revocationKeyByDid(did)]) {
        if (!(await book.get(key))) continue
        await book.del(key)
        lifted = true
    }
    return lifted
}

/**
 * Whether the owner of `book`, somebody else's address book we write our card into, has
 * removed us. The revocation's `_id` is in the clear, and we can work it out: our copy of
 * their book shows it.
 *
 * @param {{ get: (key: string) => Promise<any> }} book
 * @param {string} me our DID
 * @param {{ owner: string, keys?: { publicKey: Uint8Array, privateKey: CryptoKey } }} options
 *   owner: whose book it is; keys: ours. Without them only a revocation under our DID is seen
 */
export async function removedUs(book, me, { owner, keys } = {}) {
    if (await book.get(revocationKeyByDid(me))) return true
    if (!keys || typeof owner !== 'string' || owner === me) return false
    return Boolean(await book.get(await revocationKey({ owner, contact: me, keys })))
}
