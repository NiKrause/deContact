/**
 * What a design collection (#240, design-collection.js) may name, without the rest of it: its
 * designs' CIDs and how many. Apart, so that encryption/cards.js can name a collection's CIDs
 * for the relays (published-collections.js) without the templates and the cleaner.
 */
import { CID } from 'multiformats/cid'
import { sha256 } from 'multiformats/hashes/sha2'
import * as json from 'multiformats/codecs/json'
import * as raw from 'multiformats/codecs/raw'

/** the most designs a collection names */
export const MAX_COLLECTION_DESIGNS = 50

/** the longest name of a collection, in characters: design-collection.js MAX_COLLECTION_NAME */
export const MAX_COLLECTION_NAME_LENGTH = 60

/**
 * A CID a collection may name: CIDv1, the `json` or `raw` codec, SHA-256. Never throws.
 *
 * @param {unknown} value a CID's string or a CID
 * @returns {CID | undefined}
 */
export function designCidOf(value) {
    let cid
    try {
        cid = typeof value === 'string' ? CID.parse(value.trim()) : CID.asCID(value)
    } catch {
        return undefined
    }
    if (!cid || cid.version !== 1 || (cid.code !== json.code && cid.code !== raw.code) || cid.multihash.code !== sha256.code) return undefined
    return cid
}
