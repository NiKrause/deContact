import { describe, expect, it } from 'vitest'
import { CID } from 'multiformats/cid'
import { sha256 } from 'multiformats/hashes/sha2'
import * as raw from 'multiformats/codecs/raw'
import * as json from 'multiformats/codecs/json'
import { CHUNK_BYTES, MAX_MEDIA_BYTES, MediaError, isOfType, kindOfBytes, mediaBlocks, mediaCidOf, mediaOf, mediaProblem, readMedium, sizeInWords, typeFor } from './media.js'
import { templateOf } from './template.js'
import { designOf } from './design-set.js'

// Sound and film of a design (#236): named by CID, of a type the app chose, played only.

const text = (value) => new TextEncoder().encode(value)
/** a file of `length` bytes that starts as `head` says */
const fileOf = (head, length = 4096) => {
    const bytes = new Uint8Array(length).map((_, i) => (i * 13 + 5) & 255)
    bytes.set(head)
    return bytes
}
const MP3 = fileOf([...text('ID3'), 4, 0, 0, 0, 0, 0, 0])
const MP3_FRAME = fileOf([0xff, 0xfb, 0x90, 0x64])
const OGG = fileOf(text('OggS'))
const MP4 = fileOf([0, 0, 0, 0x18, ...text('ftypisom')])
const WEBM = fileOf([0x1a, 0x45, 0xdf, 0xa3])
const HTML = text('<!doctype html><script>alert(1)</script>')
const SVG = text('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>')

/** a blockstore in memory, as Helia's get: by the CID's string */
async function storeOf(...files) {
    const blocks = new Map()
    const cids = []
    for (const bytes of files) {
        const { cid, blocks: made } = await mediaBlocks(bytes)
        for (const block of made) blocks.set(block.cid.toString(), block.bytes)
        cids.push(cid.toString())
    }
    const asked = []
    const getBlock = async (cid) => {
        asked.push(cid.toString())
        const bytes = blocks.get(cid.toString())
        if (!bytes) throw new MediaError('not-found')
        return bytes
    }
    return { blocks, cids, asked, getBlock }
}

describe('mediaCidOf: a CID a card may name', () => {
    it('takes CIDv1 of raw or dag-pb with SHA-256', async () => {
        const { cids } = await storeOf(MP3, fileOf(text('OggS'), CHUNK_BYTES + 1))
        expect(cids[0]).toMatch(/^bafkrei/)
        expect(cids[1]).toMatch(/^bafybei/)
        for (const cid of cids) expect(mediaCidOf(cid)).toBe(cid)
    })

    it('refuses a web address, an ipfs: or gateway URL, CIDv0 and other codecs', async () => {
        const jsonCid = CID.createV1(json.code, await sha256.digest(text('{}'))).toString()
        for (const value of [
            'https://example.com/song.mp3',
            'http://example.com/song.mp3',
            'ipfs://bafkreicqs7t5lbzvf5ijobrk4z47g662labnt6dvvoquzdfu2gqyrlnbpe',
            'https://ipfs.io/ipfs/bafkreicqs7t5lbzvf5ijobrk4z47g662labnt6dvvoquzdfu2gqyrlnbpe',
            'QmYwAPJzv5CZsnA625s3Xf2nemtYgPpHdWEz79ojWnPbdG',
            jsonCid,
            '',
            42,
            undefined
        ]) {
            expect(mediaCidOf(value)).toBeUndefined()
        }
    })
})

describe('mediaOf and templateOf: template.media checked', () => {
    const cid = 'bafkreicqs7t5lbzvf5ijobrk4z47g662labnt6dvvoquzdfu2gqyrlnbpe'

    it('keeps a sound and a film, one of each, the sound first', () => {
        expect(
            mediaOf([
                { cid, type: 'video/webm', size: 1000, role: 'film' },
                { cid, type: 'audio/mpeg', size: 1000, role: 'sound', extra: 'gone' },
                { cid, type: 'audio/ogg', size: 1000, role: 'sound' }
            ])
        ).toEqual([
            { cid, type: 'audio/mpeg', size: 1000, role: 'sound' },
            { cid, type: 'video/webm', size: 1000, role: 'film' }
        ])
    })

    it('refuses a web address, another type, a type of the other role, a size over the limit', () => {
        expect(
            mediaOf([
                { cid: 'https://example.com/a.mp3', type: 'audio/mpeg', size: 1000, role: 'sound' },
                { cid, type: 'text/html', size: 1000, role: 'sound' },
                { cid, type: 'image/svg+xml', size: 1000, role: 'film' },
                { cid, type: 'video/mp4', size: 1000, role: 'sound' },
                { cid, type: 'audio/wav', size: 1000, role: 'sound' },
                { cid, type: 'audio/mpeg', size: MAX_MEDIA_BYTES.sound + 1, role: 'sound' },
                { cid, type: 'video/mp4', size: 0, role: 'film' },
                { cid, type: 'video/mp4', size: 1.5, role: 'film' },
                { cid, type: 'video/mp4', size: 1000, role: 'background' },
                'bafkreicqs7t5lbzvf5ijobrk4z47g662labnt6dvvoquzdfu2gqyrlnbpe'
            ])
        ).toEqual([])
        expect(mediaOf({ cid, type: 'audio/mpeg', size: 1, role: 'sound' })).toEqual([])
        expect(mediaOf(undefined)).toEqual([])
    })

    it('templateOf keeps the media of a design of the app and of one of the owner, and only checked ones', () => {
        const sound = { cid, type: 'audio/mpeg', size: 1000, role: 'sound' }
        expect(templateOf({ v: 1, builtin: 'christmas-robin', media: [sound] })).toEqual({ v: 1, builtin: 'christmas-robin', media: [sound] })
        expect(templateOf({ v: 1, variants: ['<svg/>'], media: [sound, { cid: 'https://example.com/x.mp4', type: 'video/mp4', size: 9, role: 'film' }] })).toEqual({ v: 1, variants: ['<svg/>'], media: [sound] })
        expect(templateOf({ v: 1, builtin: 'classic', media: [{ ...sound, cid: 'https://example.com/a.mp3' }] })).toEqual({ v: 1, builtin: 'classic' })
    })

    it('a design set carries no media: a design handed to somebody else goes without (open, #236)', () => {
        const sound = { cid, type: 'audio/mpeg', size: 1000, role: 'sound' }
        expect(designOf({ name: 'Robin', template: { v: 1, builtin: 'christmas-robin', media: [sound] } })?.template).toEqual({ v: 1, builtin: 'christmas-robin' })
    })
})

describe('kindOfBytes, isOfType, typeFor: the first bytes', () => {
    it('knows MP3, Ogg, MP4 and WebM by their first bytes', () => {
        expect(kindOfBytes(MP3)).toBe('mpeg')
        expect(kindOfBytes(MP3_FRAME)).toBe('mpeg')
        expect(kindOfBytes(OGG)).toBe('ogg')
        expect(kindOfBytes(MP4)).toBe('mp4')
        expect(kindOfBytes(WEBM)).toBe('webm')
    })

    it('knows no HTML page, no SVG, no WAV, nothing short', () => {
        expect(kindOfBytes(HTML)).toBeUndefined()
        expect(kindOfBytes(SVG)).toBeUndefined()
        expect(kindOfBytes(fileOf(text('RIFF\0\0\0\0WAVE')))).toBeUndefined()
        expect(kindOfBytes(text('ID3'))).toBeUndefined()
        expect(kindOfBytes(fileOf(text('﻿<html>')))).toBeUndefined()
    })

    it('a type only for the bytes of its kind', () => {
        expect(isOfType(MP3, 'audio/mpeg')).toBe(true)
        expect(isOfType(MP3, 'audio/ogg')).toBe(false)
        expect(isOfType(MP4, 'audio/mp4')).toBe(true)
        expect(isOfType(MP4, 'video/mp4')).toBe(true)
        expect(isOfType(HTML, 'text/html')).toBe(false)
        expect(isOfType(WEBM, 'video/webm')).toBe(true)
        expect(typeFor(WEBM, 'sound')).toBeUndefined()
        expect(typeFor(WEBM, 'film')).toBe('video/webm')
        expect(typeFor(MP4, 'sound')).toBe('audio/mp4')
        expect(typeFor(MP4, 'film')).toBe('video/mp4')
        expect(typeFor(HTML, 'film')).toBeUndefined()
    })

    it('mediaProblem: a type the role does not play, a file over its limit', () => {
        expect(mediaProblem(MP3, 'sound')).toBeUndefined()
        expect(mediaProblem(MP3, 'film')).toBe('type')
        expect(mediaProblem(SVG, 'sound')).toBe('type')
        expect(mediaProblem(fileOf(text('OggS'), MAX_MEDIA_BYTES.sound + 1), 'sound')).toBe('size')
    })
})

describe('readMedium: the bytes under a CID, checked', () => {
    it('reads a file of one block and one of many, every block by its CID', async () => {
        const long = fileOf([0, 0, 0, 0x18, ...text('ftypisom')], CHUNK_BYTES * 3 + 123)
        const { cids, asked, getBlock } = await storeOf(MP3, long)
        const progress = []
        expect(await readMedium(getBlock, { cid: cids[0], type: 'audio/mpeg', size: MP3.length })).toEqual(MP3)
        expect(await readMedium(getBlock, { cid: cids[1], type: 'video/mp4', size: long.length }, { onProgress: (n) => progress.push(n) })).toEqual(long)
        expect(asked).toHaveLength(1 + 1 + 4)
        expect(progress.at(-1)).toBe(long.length)
    })

    it('refuses a file of another type under the CID: an HTML page, an SVG, a film said to be a sound', async () => {
        const { cids, getBlock } = await storeOf(HTML, SVG, WEBM)
        await expect(readMedium(getBlock, { cid: cids[0], type: 'audio/mpeg', size: HTML.length })).rejects.toMatchObject({ reason: 'type' })
        await expect(readMedium(getBlock, { cid: cids[1], type: 'video/mp4', size: SVG.length })).rejects.toMatchObject({ reason: 'type' })
        await expect(readMedium(getBlock, { cid: cids[2], type: 'audio/ogg', size: WEBM.length })).rejects.toMatchObject({ reason: 'type' })
    })

    it('refuses a file larger than the card says, before its leaves are fetched', async () => {
        const long = fileOf(text('OggS'), CHUNK_BYTES * 4)
        const { cids, asked, getBlock } = await storeOf(long, MP3)
        await expect(readMedium(getBlock, { cid: cids[0], type: 'audio/ogg', size: CHUNK_BYTES })).rejects.toMatchObject({ reason: 'size' })
        expect(asked).toEqual([cids[0]])
        await expect(readMedium(getBlock, { cid: cids[1], type: 'audio/mpeg', size: MP3.length - 1 })).rejects.toMatchObject({ reason: 'size' })
        await expect(readMedium(getBlock, { cid: cids[1], type: 'audio/mpeg', size: MP3.length + 1 })).rejects.toMatchObject({ reason: 'size' })
    })

    it('refuses a block that is not of its CID', async () => {
        const { cids, getBlock } = await storeOf(MP3)
        const lying = async (cid) => (cid.toString() === cids[0] ? OGG : getBlock(cid))
        await expect(readMedium(lying, { cid: cids[0], type: 'audio/ogg', size: OGG.length })).rejects.toMatchObject({ reason: 'not-a-file' })
    })

    it('says when no block came', async () => {
        const { getBlock } = await storeOf()
        const cid = CID.createV1(raw.code, await sha256.digest(MP3)).toString()
        await expect(readMedium(getBlock, { cid, type: 'audio/mpeg', size: MP3.length })).rejects.toMatchObject({ reason: 'not-found' })
    })
})

it('sizeInWords: what the reader is told before the fetch', () => {
    expect(sizeInWords(1_468_006, 'en')).toBe('1.4 MB')
    expect(sizeInWords(1_468_006, 'de')).toBe('1,4 MB')
    expect(sizeInWords(820 * 1024, 'en')).toBe('820 KB')
    expect(sizeInWords(10, 'en')).toBe('1 KB')
})
