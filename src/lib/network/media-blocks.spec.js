import { describe, expect, it } from 'vitest'
import { blockOf, fetchMedium, keepMedium, mediaUrlOf } from './media-blocks.js'

// The sound and film of a card through the app's own Helia (#236): put by the owner, fetched
// in tries by the reader, each block checked; no gateway, nothing but the blockstore.

const MP3 = new Uint8Array(3000).map((_, i) => (i * 7) & 255)
MP3.set([0x49, 0x44, 0x33, 4, 0])

/** a Helia with a blockstore in memory; `lost` blocks are wanted `lost` times before they come */
function heliaOf({ lost = 0 } = {}) {
    const blocks = new Map()
    const wants = new Map()
    return {
        wants,
        blockstore: {
            async put(cid, bytes) {
                blocks.set(cid.toString(), bytes)
            },
            async *get(cid, { signal } = {}) {
                const key = cid.toString()
                wants.set(key, (wants.get(key) ?? 0) + 1)
                if (wants.get(key) <= lost) {
                    // a want a peer does not answer: given up when the try's time is over
                    await new Promise((resolve, reject) => {
                        if (signal?.aborted) reject(signal.reason)
                        signal?.addEventListener('abort', () => reject(signal.reason))
                    })
                }
                const bytes = blocks.get(key)
                if (!bytes) throw new Error('not here')
                yield bytes
            }
        }
    }
}

describe('media blocks', () => {
    it('the owner puts a file into the blockstore; a reader fetches it by its CID', async () => {
        const helia = heliaOf()
        const cid = await keepMedium(MP3, { helia })
        expect(cid).toMatch(/^bafkrei/)
        expect(await fetchMedium({ cid, type: 'audio/mpeg', size: MP3.length }, { helia })).toEqual(MP3)
    })

    it('a want that is not answered is asked again, as a new one', async () => {
        const helia = heliaOf({ lost: 2 })
        const cid = await keepMedium(MP3, { helia })
        expect(await fetchMedium({ cid, type: 'audio/mpeg', size: MP3.length }, { helia, tries: 3, tryMs: 30 })).toEqual(MP3)
        expect(helia.wants.get(cid)).toBe(3)
    })

    it('says not-found when no try brought the block, and stops when the reader closes', async () => {
        const helia = heliaOf({ lost: 99 })
        const cid = await keepMedium(MP3, { helia })
        await expect(fetchMedium({ cid, type: 'audio/mpeg', size: MP3.length }, { helia, tries: 2, tryMs: 20 })).rejects.toMatchObject({ reason: 'not-found' })
        const closed = new AbortController()
        const fetching = blockOf(helia, /** @type {any} */ ({ toString: () => cid }), { signal: closed.signal, tries: 5, tryMs: 10_000 })
        closed.abort()
        await expect(fetching).rejects.toBeTruthy()
    })

    it('without a network nothing is fetched', async () => {
        await expect(fetchMedium({ cid: 'bafkreicqs7t5lbzvf5ijobrk4z47g662labnt6dvvoquzdfu2gqyrlnbpe', type: 'audio/mpeg', size: 1 }, { helia: undefined })).rejects.toMatchObject({ reason: 'not-found' })
    })

    it('the blob: has the type the app chose', async () => {
        const url = mediaUrlOf(MP3, 'audio/mpeg')
        expect(url).toMatch(/^blob:/)
        const blob = await (await fetch(url)).blob()
        expect(blob.type).toBe('audio/mpeg')
        URL.revokeObjectURL(url)
    })
})
