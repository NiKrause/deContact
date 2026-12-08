/**
 * The blocks of design collections (#240, card/design-collection.js), through the app's own
 * Helia: put into its blockstore, and fetched over bitswap from the peers it is connected to,
 * the relays and other devices. **No HTTP gateway and no lookup service**: the app's Helia has
 * neither (p2p-operations.js startNetwork), so a block comes only from a peer that holds it and
 * is connected to us. Every block is checked against its CID (Helia does it, and readBlock again).
 *
 * - Bitswap asks every connected peer at once. A peer remembers what it sent us, and a second
 *   want of the same block is not answered (relay-heads.js fetchHistory): so a block is asked
 *   in tries, each given up after a while, which cancels the want; the next try is new.
 * - A design said to be larger than MAX_DESIGN_BYTES is not fetched; one that is larger when it
 *   arrives is refused, as is one that is no design. The others are shown.
 */
import { CID } from 'multiformats/cid'
import { CollectionError, MAX_COLLECTION_BYTES, MAX_DESIGN_BYTES, collectionDesignOf, collectionOf, designCidOf, readBlock } from '../card/design-collection.js'

/** how long one try for a block may take, and how many tries a block gets */
export const BLOCK_TRY_MS = 8_000
export const BLOCK_TRIES = 8
/** how many designs are fetched at once */
const AT_ONCE = 4

/** all the bytes of a block, from a blockstore's `get` (Helia 7 gives them in chunks) */
async function bytesOf(got) {
    if (got instanceof Uint8Array) return got
    const chunks = []
    // a chunk is a Uint8Array or a Uint8ArrayList
    for await (const chunk of got) chunks.push(chunk instanceof Uint8Array ? chunk : chunk.subarray())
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
 * A block, from our blockstore or over bitswap, in tries. Throws a CollectionError
 * ('not-found') when no try brought it.
 *
 * @param {{ blockstore: { get: (cid: CID, options?: { signal?: AbortSignal }) => any } }} helia
 * @param {CID} cid
 * @param {{ signal?: AbortSignal, tries?: number, tryMs?: number }} [options]
 * @returns {Promise<Uint8Array>}
 */
export async function fetchBlock(helia, cid, { signal, tries = BLOCK_TRIES, tryMs = BLOCK_TRY_MS } = {}) {
    for (let attempt = 1; attempt <= tries; attempt++) {
        signal?.throwIfAborted()
        const deadline = AbortSignal.timeout(tryMs)
        try {
            return await bytesOf(helia.blockstore.get(cid, { signal: signal ? AbortSignal.any([signal, deadline]) : deadline }))
        } catch (error) {
            if (signal?.aborted) throw error
            if (attempt === tries) throw new CollectionError('not-found', error?.message)
        }
    }
    throw new CollectionError('not-found')
}

/**
 * Puts blocks into our blockstore, where bitswap serves them to whoever asks.
 *
 * @param {{ blockstore: { put: (cid: CID, bytes: Uint8Array) => Promise<unknown> } }} helia
 * @param {{ cid: CID, bytes: Uint8Array }[]} blocks
 */
export async function putBlocks(helia, blocks) {
    for (const { cid, bytes } of blocks) await helia.blockstore.put(cid, bytes)
}

/**
 * A collection with its designs, read as they arrive: first the collection, then each design.
 * `onUpdate` is called whenever more is known; it is never thrown at.
 *
 * @param {Parameters<typeof fetchBlock>[0]} helia
 * @param {string | CID} cid the collection's
 * @param {(state: {
 *   collection?: ReturnType<typeof collectionOf>,
 *   designs: Record<string, ReturnType<typeof collectionDesignOf>>,
 *   refused: Record<string, string>,
 *   problem?: string,
 *   looking: boolean
 * }) => void} onUpdate designs and refused by the design's CID; refused: the reason
 *   (CollectionError); problem: why the collection itself is not shown
 * @param {{ signal?: AbortSignal, tries?: number, tryMs?: number }} [options]
 * @returns {Promise<void>} once everything was tried
 */
export async function readCollection(helia, cid, onUpdate, { signal, ...tries } = {}) {
    const state = { collection: undefined, designs: {}, refused: {}, problem: undefined, looking: true }
    const tell = () => {
        if (!signal?.aborted) onUpdate({ ...state, designs: { ...state.designs }, refused: { ...state.refused } })
    }
    const checked = designCidOf(cid)
    try {
        if (!checked) throw new CollectionError('cid')
        state.collection = collectionOf(await readBlock(checked, await fetchBlock(helia, checked, { signal, ...tries }), MAX_COLLECTION_BYTES))
    } catch (error) {
        if (signal?.aborted) return
        state.problem = error instanceof CollectionError ? error.reason : 'not-found'
        state.looking = false
        tell()
        return
    }
    tell()
    const queue = [...state.collection.designs]
    const next = async () => {
        for (let design = queue.shift(); design; design = queue.shift()) {
            try {
                if (design.size !== undefined && design.size > MAX_DESIGN_BYTES) throw new CollectionError('too-large')
                const at = CID.parse(design.cid)
                state.designs[design.cid] = collectionDesignOf(await readBlock(at, await fetchBlock(helia, at, { signal, ...tries }), MAX_DESIGN_BYTES))
            } catch (error) {
                if (signal?.aborted) return
                state.refused[design.cid] = error instanceof CollectionError ? error.reason : 'not-a-design'
            }
            tell()
        }
    }
    await Promise.all(Array.from({ length: AT_ONCE }, next))
    if (signal?.aborted) return
    state.looking = false
    tell()
}
