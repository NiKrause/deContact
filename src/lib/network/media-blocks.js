/**
 * The sound and the film of a card (#236, card/media.js), through the app's own Helia: put
 * into its blockstore when the owner adds one, and fetched over bitswap when a reader taps.
 * **No HTTP gateway and no lookup service**, not as a fallback either: the app's Helia has
 * neither (p2p-operations.js startNetwork), so a block comes only from a peer that holds it and
 * is connected to us, a relay that pins it or a device of the owner. Every block is checked
 * against its CID (Helia does it, and readMedium again).
 *
 * Bitswap asks every connected peer at once. A peer remembers what it sent us, and a second
 * want of the same block is not answered (relay-heads.js fetchHistory): so a block is asked in
 * tries, each given up after a while, which cancels the want; the next try is new. The design
 * collections of #240 fetch their blocks the same way (`fetchBlock` there); once both are in,
 * one of the two can go.
 */
import { MediaError, mediaBlocks, readMedium } from '../card/media.js'

/** how long one try for a block may take, and how many tries a block gets */
export const MEDIA_TRY_MS = 8_000
export const MEDIA_TRIES = 6

/** all the bytes of a block, from a blockstore's `get` (Helia 7 gives them in chunks) */
async function bytesOf(got) {
    const value = await got
    if (value instanceof Uint8Array) return value
    const chunks = []
    // a chunk is a Uint8Array or a Uint8ArrayList
    for await (const chunk of value) chunks.push(chunk instanceof Uint8Array ? chunk : chunk.subarray())
    if (chunks.length === 1) return chunks[0]
    const bytes = new Uint8Array(chunks.reduce((sum, chunk) => sum + chunk.byteLength, 0))
    let at = 0
    for (const chunk of chunks) {
        bytes.set(chunk, at)
        at += chunk.byteLength
    }
    return bytes
}

/**
 * A block, from our blockstore or over bitswap, in tries. Throws a MediaError ('not-found')
 * when no try brought it.
 *
 * @param {{ blockstore: { get: (cid: any, options?: { signal?: AbortSignal }) => any } }} helia
 * @param {import('multiformats/cid').CID} cid
 * @param {{ signal?: AbortSignal, tries?: number, tryMs?: number }} [options]
 * @returns {Promise<Uint8Array>}
 */
export async function blockOf(helia, cid, { signal, tries = MEDIA_TRIES, tryMs = MEDIA_TRY_MS } = {}) {
    for (let attempt = 1; attempt <= tries; attempt++) {
        signal?.throwIfAborted()
        const deadline = AbortSignal.timeout(tryMs)
        try {
            return await bytesOf(helia.blockstore.get(cid, { signal: signal ? AbortSignal.any([signal, deadline]) : deadline }))
        } catch (error) {
            if (signal?.aborted) throw error
            if (attempt === tries) throw new MediaError('not-found', error?.message)
        }
    }
    throw new MediaError('not-found')
}

/**
 * A card's sound or film, fetched with our own Helia and checked (card/media.js readMedium):
 * its bytes, of the card's type. Only ever called after a tap.
 *
 * @param {{ cid: string, type: string, size: number }} medium one of card/media.js mediaOf
 * @param {{ helia: any, signal?: AbortSignal, onProgress?: (received: number) => void, tries?: number, tryMs?: number }} options
 *   helia: the app's own (stores.js)
 * @returns {Promise<Uint8Array>}
 */
export async function fetchMedium(medium, { signal, onProgress, helia, ...tries }) {
    if (!helia?.blockstore) throw new MediaError('not-found', 'the network is not started')
    return readMedium((cid) => blockOf(helia, cid, { signal, ...tries }), medium, { onProgress })
}

/**
 * A file of the owner's, put into our blockstore, from where bitswap serves it to whoever has
 * its CID: a contact who taps, a relay that pins it. Nothing is sealed: a file under a CID is
 * public in effect.
 *
 * @param {Uint8Array} bytes checked by the caller (card/media.js mediaProblem)
 * @param {{ helia: any }} options the app's own Helia (stores.js)
 * @returns {Promise<string>} its CID
 */
export async function keepMedium(bytes, { helia }) {
    if (!helia?.blockstore) throw new Error('the network is not started')
    const { cid, blocks } = await mediaBlocks(bytes)
    for (const block of blocks) await helia.blockstore.put(block.cid, block.bytes)
    return cid.toString()
}

/**
 * A `blob:` URL for an `<audio>` or `<video>` element, of the type the app chose: never the
 * type the file or the card would say (card/media.js, rule 2). The caller revokes it.
 *
 * @param {Uint8Array} bytes from fetchMedium, of `type`
 * @param {string} type one of card/media.js MEDIA_TYPES
 */
export const mediaUrlOf = (bytes, type) => URL.createObjectURL(new Blob([bytes], { type }))
