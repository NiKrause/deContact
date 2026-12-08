/**
 * A collection of business card designs on IPFS (#240): a JSON file with its own CID that
 * names designs, each a JSON file with a CID of its own. Whoever has the collection's CID (typed
 * in, or in a link `<app>#/collection?cid=<cid>`) sees each design filled with their own card
 * and takes one (design-set.js withDesignAsBusinessCard, withDesignFor).
 *
 * The format (docs/business-card-templates.md, "Collections on IPFS"):
 *
 * - **A design**: `{ v: 1, kind: 'design', name, description, variants: [svg…], cover?: [svg…],
 *   melody?: { v: 1, bpm, notes, transpose }, fonts?: [{ family, data }] }`. Every SVG is cleaned
 *   as an import is (card-template/import.js) and kept within its size; the melody is read by
 *   music-box.js scheduleOf and nothing else; the fonts as a template's (card/template.js fontsOf).
 * - **A collection**: `{ v: 1, kind: 'collection', name, description, designs: [{ cid, name,
 *   description, size }] }`, at most MAX_COLLECTION_DESIGNS designs. `size` is the design
 *   file's length in bytes: a design said to be larger than MAX_DESIGN_BYTES is not fetched.
 * - **One block each**: UTF-8 JSON, a CIDv1 with the `json` codec and SHA-256. A file added as
 *   a single raw block (`raw` codec) is read the same way. Anything else (a UnixFS file of
 *   several blocks, another hash) is refused: one block is checked against its CID as a whole.
 *
 * A design carries no personal data: it is filled on the reader's device. A collection is
 * public in effect (anybody with its CID can fetch it) and can never be changed: a revised one
 * has a new CID.
 *
 * Everything is checked as it is read; names and descriptions are text, shown as text only.
 * Nothing of a collection is ever run. Pure functions (design-collection.spec.js).
 */
import { CID } from 'multiformats/cid'
import { sha256 } from 'multiformats/hashes/sha2'
import * as json from 'multiformats/codecs/json'
import * as raw from 'multiformats/codecs/raw'
import { MAX_DESIGN_NAME, MAX_SET_NAME } from './design-set.js'
import { MAX_VARIANTS, fontsOf } from './template.js'
import { cut } from './text.js'
import { importDesign } from '../card-template/import.js'
import { scheduleOf } from '../card-template/music-box.js'

/** the most designs a collection names */
export const MAX_COLLECTION_DESIGNS = 50
/** the most bytes of a design's file: two variants and a cover of two, with room for multibyte text */
export const MAX_DESIGN_BYTES = 1024 * 1024
/** the most bytes of a collection's file */
export const MAX_COLLECTION_BYTES = 64 * 1024
/** the longest a collection's name may be, in characters: as a design set's */
export const MAX_COLLECTION_NAME = MAX_SET_NAME
/** the longest a description may be, in characters */
export const MAX_DESCRIPTION = 280

/** why something of a collection is not shown */
export class CollectionError extends Error {
    /**
     * @param {'cid' | 'too-large' | 'not-json' | 'not-a-design' | 'not-a-collection' | 'not-found'} reason
     * @param {string} [message]
     */
    constructor(reason, message = reason) {
        super(message)
        this.name = 'CollectionError'
        this.reason = reason
    }
}

const sameBytes = (a, b) => a.byteLength === b.byteLength && a.every((byte, i) => byte === b[i])
const isRecord = (value) => value !== null && typeof value === 'object' && !Array.isArray(value)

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

/**
 * The CID in what somebody typed or opened: a CID, a link of the app (`…#/collection?cid=…`),
 * an `ipfs://` address or a path with `/ipfs/<cid>`. Only the CID is taken from it: nothing
 * is fetched from a host it names.
 *
 * @param {unknown} text
 * @returns {CID | undefined}
 */
export function cidIn(text) {
    if (typeof text !== 'string') return undefined
    const trimmed = text.trim()
    const named = /[?&]cid=([A-Za-z0-9]+)/.exec(trimmed)?.[1] ?? /(?:^ipfs:\/\/|\/ipfs\/)([A-Za-z0-9]+)/.exec(trimmed)?.[1] ?? trimmed
    return designCidOf(named)
}

/** a block's CID, as a collection names it: CIDv1, `json`, SHA-256 */
export async function cidOfBytes(bytes) {
    return CID.createV1(json.code, await sha256.digest(bytes))
}

/**
 * A file of a collection, as it is put into the blockstore: its bytes and its CID.
 *
 * @param {object} value a design or a collection (designFile, collectionFile)
 * @returns {Promise<{ cid: CID, bytes: Uint8Array }>}
 */
export async function blockOf(value) {
    const bytes = json.encode(value)
    return { cid: await cidOfBytes(bytes), bytes }
}

/**
 * The bytes of a block, checked against its CID and its size, read as JSON.
 * Throws a CollectionError.
 *
 * @param {CID} cid
 * @param {Uint8Array} bytes
 * @param {number} max the most bytes it may have
 */
export async function readBlock(cid, bytes, max) {
    const checked = designCidOf(cid)
    if (!checked) throw new CollectionError('cid')
    if (!(bytes instanceof Uint8Array)) throw new CollectionError('not-found')
    if (bytes.byteLength > max) throw new CollectionError('too-large')
    const digest = await sha256.digest(bytes)
    if (!sameBytes(digest.digest, checked.multihash.digest)) throw new CollectionError('cid', 'the bytes are not those of the CID')
    try {
        return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes))
    } catch {
        throw new CollectionError('not-json')
    }
}

/** the SVGs of a design's side, each cleaned as an import is; undefined for none, throws for a bad one */
function sideOf(value) {
    if (!Array.isArray(value) || value.length === 0 || value.length > MAX_VARIANTS) return undefined
    return value.map((svg) => importDesign(svg).svg)
}

/**
 * A design as it came from a collection: every SVG cleaned again, the melody checked, names
 * and description cut. Throws a CollectionError for anything that is no design.
 *
 * @param {unknown} value the design's file, read (readBlock)
 * @returns {{ name: string, description: string, variants: string[], cover?: string[], melody?: { v: 1, bpm: number, notes: string, transpose: number }, fonts?: { family: string, data: string }[] }}
 */
export function collectionDesignOf(value) {
    if (!isRecord(value) || value.v !== 1 || value.kind !== 'design') throw new CollectionError('not-a-design')
    let variants
    let cover
    try {
        variants = sideOf(value.variants)
        cover = value.cover === undefined ? undefined : sideOf(value.cover)
    } catch (error) {
        throw new CollectionError(error?.message === 'too large' ? 'too-large' : 'not-a-design', error?.message)
    }
    if (!variants || (value.cover !== undefined && (!cover || cover.length !== variants.length))) throw new CollectionError('not-a-design')
    let melody
    if (value.melody !== undefined) {
        const { bpm, notes, transpose = 0 } = isRecord(value.melody) ? value.melody : {}
        try {
            scheduleOf({ bpm, notes, transpose })
        } catch {
            throw new CollectionError('not-a-design', 'no melody')
        }
        melody = { v: 1, bpm, notes, transpose }
    }
    // a font without the form of a template's goes; where the whole font lies never comes along
    const fonts = fontsOf(value.fonts).map(({ family, data }) => ({ family, data }))
    return {
        name: cut(value.name, MAX_DESIGN_NAME),
        description: cut(value.description, MAX_DESCRIPTION),
        variants,
        ...(cover ? { cover } : {}),
        ...(melody ? { melody } : {}),
        ...(fonts.length > 0 ? { fonts } : {})
    }
}

/**
 * A collection as it came from IPFS: each design's CID checked, each once, at most
 * MAX_COLLECTION_DESIGNS; names and descriptions cut. Throws a CollectionError for anything
 * that is no collection.
 *
 * @param {unknown} value the collection's file, read (readBlock)
 * @returns {{ name: string, description: string, designs: { cid: string, name: string, description: string, size?: number }[] }}
 */
export function collectionOf(value) {
    if (!isRecord(value) || value.v !== 1 || value.kind !== 'collection' || !Array.isArray(value.designs)) throw new CollectionError('not-a-collection')
    const designs = []
    for (const entry of value.designs) {
        if (designs.length === MAX_COLLECTION_DESIGNS) break
        if (!isRecord(entry)) continue
        const cid = designCidOf(entry.cid)
        if (!cid || designs.some((it) => it.cid === cid.toString())) continue
        const size = Number.isSafeInteger(entry.size) && entry.size > 0 ? entry.size : undefined
        designs.push({ cid: cid.toString(), name: cut(entry.name, MAX_DESIGN_NAME), description: cut(entry.description, MAX_DESCRIPTION), ...(size ? { size } : {}) })
    }
    return { name: cut(value.name, MAX_COLLECTION_NAME), description: cut(value.description, MAX_DESCRIPTION), designs }
}

/**
 * A design's file, as a collection's maker writes it.
 *
 * @param {{ name?: string, description?: string, variants: readonly string[], cover?: readonly string[], melody?: { bpm: number, notes: string, transpose?: number }, fonts?: { family: string, data: string }[] }} design
 */
export function designFile({ name, description, variants, cover, melody, fonts }) {
    return {
        v: 1,
        kind: 'design',
        name: cut(name, MAX_DESIGN_NAME),
        description: cut(description, MAX_DESCRIPTION),
        variants: [...variants],
        ...(cover ? { cover: [...cover] } : {}),
        ...(melody ? { melody: { v: 1, bpm: melody.bpm, notes: melody.notes, transpose: melody.transpose ?? 0 } } : {}),
        ...(fonts?.length ? { fonts: fonts.map(({ family, data }) => ({ family, data })) } : {})
    }
}

/**
 * A collection's file and the files of its designs, with their CIDs: what a maker puts into
 * the blockstore. Throws a CollectionError when a design is no design, is too large, or there
 * are too many.
 *
 * @param {{ name?: string, description?: string, designs: Parameters<typeof designFile>[0][] }} collection
 * @returns {Promise<{ collection: { cid: CID, bytes: Uint8Array }, designs: { cid: CID, bytes: Uint8Array }[] }>}
 */
export async function collectionBlocks({ name, description, designs }) {
    if (!Array.isArray(designs) || designs.length === 0 || designs.length > MAX_COLLECTION_DESIGNS) throw new CollectionError('not-a-collection')
    const blocks = []
    for (const design of designs) {
        const file = designFile(design)
        collectionDesignOf(file)
        const block = await blockOf(file)
        if (block.bytes.byteLength > MAX_DESIGN_BYTES) throw new CollectionError('too-large')
        blocks.push({ ...block, file })
    }
    const collection = await blockOf({
        v: 1,
        kind: 'collection',
        name: cut(name, MAX_COLLECTION_NAME),
        description: cut(description, MAX_DESCRIPTION),
        designs: blocks.map(({ cid, bytes, file }) => ({ cid: cid.toString(), name: file.name, description: file.description, size: bytes.byteLength }))
    })
    if (collection.bytes.byteLength > MAX_COLLECTION_BYTES) throw new CollectionError('too-large')
    return { collection, designs: blocks.map(({ cid, bytes }) => ({ cid, bytes })) }
}

/**
 * The template a design of a collection becomes when it is taken: its card's variants and its
 * fonts, as a design of one's own (card/template.js). Cover and melody stay behind for now:
 * a card carries them only for the app's own designs.
 *
 * @param {ReturnType<typeof collectionDesignOf>} design
 */
export const templateOfDesign = (design) => ({ v: 1, variants: design.variants, ...(design.fonts?.length ? { fonts: design.fonts } : {}) })
