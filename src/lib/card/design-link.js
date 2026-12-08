/**
 * The link of a design set (#215, design-set.js): `<app>#/designs?k=<key>`. The key is in the
 * fragment, which no server sees; from it both sides make the name of the set's mailbox and
 * the keys its mails are sealed with (network/link-mail.js). Nothing of an invitation is in
 * it: opening it shares nothing and makes nobody a contact.
 */
import { writable } from 'svelte/store'
import { isLinkKey } from '../network/link-mail.js'
import { designCidOf } from './design-collection.js'

/** the place of the app a design set opens in */
export const DESIGNS_PLACE = '/designs'

/**
 * @param {string} app the app's address, ending with "/" (app-url.js)
 * @param {string} key the link's key
 */
export const designLink = (app, key) => `${app}#${DESIGNS_PLACE}?k=${key}`

/**
 * The key of a design set's link, from what follows the "?" of the app's address.
 *
 * @param {string | undefined} query e.g. "k=…" (routes/router.js query)
 * @returns {string | undefined} undefined when it has none of a key's form
 */
export function designKeyOf(query) {
    const key = new URLSearchParams(typeof query === 'string' ? query : '').get('k')
    return isLinkKey(key) ? key : undefined
}

/**
 * The key of a design set whose link was opened before we had a card to show it with (a new
 * address book): My business card says that designs wait, once the card is saved. Kept while
 * the app is open, nowhere else.
 */
export const waitingDesigns = writable(/** @type {string | undefined} */ (undefined))

/** the place of the app a design collection on IPFS opens in (#240, design-collection.js) */
export const COLLECTION_PLACE = '/collection'

/**
 * The link of a design collection: `<app>#/collection?cid=<cid>`. The CID is public: anybody
 * who has it can fetch the collection. It is in the fragment all the same, so the app's host
 * does not see which collection is looked at.
 *
 * @param {string} app the app's address, ending with "/" (app-url.js)
 * @param {string} cid the collection's
 */
export const collectionLink = (app, cid) => `${app}#${COLLECTION_PLACE}?cid=${cid}`

/**
 * The CID of a design collection's link, from what follows the "?" of the app's address.
 *
 * @param {string | undefined} query e.g. "cid=…"
 * @returns {string | undefined} undefined when it has none a collection may have
 */
export function collectionCidOf(query) {
    const cid = new URLSearchParams(typeof query === 'string' ? query : '').get('cid')
    return designCidOf(cid)?.toString()
}
