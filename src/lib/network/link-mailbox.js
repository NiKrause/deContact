/**
 * A mailbox for one invitation link (#163): a small OrbitDB log that anyone may write into,
 * found by a name both sides make from the link. The relays keep it as they keep every
 * database a browser opens, so what one side leaves there waits for the other, also while
 * the first is offline. What is written is sealed (link-mail.js): the relay and anybody
 * without the link read nothing.
 *
 * This module only opens the log and reads and writes its entries; what they mean is
 * link-mail.js's.
 */
import { IPFSAccessController } from '@orbitdb/core'

/** the name of the mailbox of a link: both sides open it by this name and get the same address */
export const mailboxName = (id) => `decontact/link/${id}`

/**
 * Opens the mailbox of a link, making it when this browser does not have it yet.
 *
 * @param {any} orbitdb
 * @param {string} id what the link's key gives (link-mail.js mailboxIdOf)
 * @param {{ headsStorage?: any, indexStorage?: any }} [storage] where its heads and index are
 *   kept, if not in IndexedDB: the form page keeps them in memory (lib/forms)
 */
export function openMailbox(orbitdb, id, storage = {}) {
    return openNamedMailbox(orbitdb, mailboxName(id), storage)
}

/**
 * Opens a mailbox by its name, as every peer opens it: an `events` log with the `ipfs` access
 * controller and `write: ['*']`, so the name gives the same address everywhere. The mailboxes
 * of the apps paired with this address book are opened so too (lib/apps/contacts-mailbox.js).
 *
 * @param {any} orbitdb
 * @param {string} name
 * @param {{ headsStorage?: any, indexStorage?: any }} [storage]
 */
export function openNamedMailbox(orbitdb, name, storage = {}) {
    return orbitdb.open(name, { type: 'events', AccessController: IPFSAccessController({ write: ['*'] }), sync: true, ...storage })
}

/** every entry of a mailbox, oldest first: `[{ hash, value }]` */
export async function mailOf(mailbox) {
    const entries = []
    for await (const entry of mailbox.iterator()) entries.unshift({ hash: entry.hash, value: entry.value })
    return entries
}
