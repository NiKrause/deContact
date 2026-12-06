/**
 * Sound and film of a business card design (#236, docs/business-card-templates.md, "Sound,
 * video and links"): named by CID beside the SVG, `template.media: [{ cid, type, size, role }]`,
 * never by a web address. Fetched by the app's own Helia after a tap (network/media-blocks.js)
 * and played by the viewer through an `<audio>` or `<video>` element from a `blob:` URL
 * (CardViewer.svelte).
 *
 * The file under a CID is anybody's making. It is only ever played, never run:
 * 1. its bytes are only ever the source of an `<audio>` or `<video>` element: never a frame,
 *    a new tab, a link or a download the app starts;
 * 2. the app sets the type of the `blob:`, from MEDIA_TYPES, and refuses a file whose first
 *    bytes are not of that type (`isOfType`): neither the card nor the file chooses it;
 * 3. the page's policy allows `blob:` for media alone (csp.js `media-src`).
 *
 * A file is kept as IPFS keeps it (`mediaBlocks`): one raw block, or UnixFS in dag-pb with raw
 * leaves of CHUNK_BYTES, as `ipfs add --cid-version=1 --raw-leaves` makes a file of this size;
 * so the same file has the same CID here and in any IPFS node. Pure functions (media.spec.js).
 */
import { CID } from 'multiformats/cid'
import { sha256 } from 'multiformats/hashes/sha2'
import * as raw from 'multiformats/codecs/raw'
import * as dagPb from '@ipld/dag-pb'
import { UnixFS } from 'ipfs-unixfs'

/** what a card may play, by its role: the sound of the card, a film */
export const MEDIA_ROLES = /** @type {const} */ (['sound', 'film'])

/** the types the app plays, by role: these and no other; a `blob:` gets one of these */
export const MEDIA_TYPES = Object.freeze({
    sound: Object.freeze(['audio/mpeg', 'audio/ogg', 'audio/mp4']),
    film: Object.freeze(['video/mp4', 'video/webm'])
})

/** the most bytes of a file, by role */
export const MAX_MEDIA_BYTES = Object.freeze({ sound: 2 * 1024 * 1024, film: 10 * 1024 * 1024 })

/** the size of a leaf: IPFS's default chunk */
export const CHUNK_BYTES = 256 * 1024
/** the most links of a node, as IPFS's balanced layout has them; a file of ours has one level */
export const MAX_LINKS = 174
/** how deep a file's tree may be: IPFS needs one level up to 43 MB, more than any file here */
export const MAX_DEPTH = 3

const isRecord = (value) => value !== null && typeof value === 'object' && !Array.isArray(value)

/** a CID a card may name for a file: CIDv1, raw or dag-pb, SHA-256; its string, or undefined */
export function mediaCidOf(value) {
    if (typeof value !== 'string' || value.length > 100) return undefined
    try {
        const cid = CID.parse(value)
        if (cid.version !== 1 || (cid.code !== raw.code && cid.code !== dagPb.code) || cid.multihash.code !== sha256.code) return undefined
        return cid.toString()
    } catch {
        return undefined
    }
}

/**
 * The media of a template, checked: a CID of the allowed form, a type of the role's list, a
 * size within the role's limit, one of each role. An `http(s):` address, or anything else
 * that is no CID, is no medium here.
 *
 * @param {unknown} value a template's `media`
 * @returns {{ cid: string, type: string, size: number, role: 'sound' | 'film' }[]}
 */
export function mediaOf(value) {
    const media = []
    for (const medium of Array.isArray(value) ? value : []) {
        if (!isRecord(medium) || !MEDIA_ROLES.includes(medium.role)) continue
        const role = /** @type {'sound' | 'film'} */ (medium.role)
        if (media.some((it) => it.role === role)) continue
        const cid = mediaCidOf(medium.cid)
        if (!cid || !MEDIA_TYPES[role].includes(medium.type)) continue
        if (!Number.isSafeInteger(medium.size) || medium.size < 1 || medium.size > MAX_MEDIA_BYTES[role]) continue
        media.push({ cid, type: medium.type, size: medium.size, role })
    }
    return media.sort((a, b) => MEDIA_ROLES.indexOf(a.role) - MEDIA_ROLES.indexOf(b.role))
}

const startsWith = (bytes, ...expected) => expected.every((byte, i) => bytes[i] === byte)
const ascii = (bytes, at, text) => [...text].every((char, i) => bytes[at + i] === char.charCodeAt(0))

/**
 * What the first bytes of a file say it is, of the kinds the app plays; undefined for
 * anything else (an HTML page, an SVG, a script, a WAV).
 *
 * @param {Uint8Array} bytes
 * @returns {'mpeg' | 'ogg' | 'mp4' | 'webm' | undefined}
 */
export function kindOfBytes(bytes) {
    if (!(bytes instanceof Uint8Array) || bytes.length < 12) return undefined
    // MP3: an ID3 tag, or an MPEG audio frame (eleven bits of sync, a layer, not a free bitrate)
    if (ascii(bytes, 0, 'ID3')) return 'mpeg'
    if (bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0 && (bytes[1] & 0x06) !== 0 && (bytes[2] & 0xf0) !== 0xf0) return 'mpeg'
    if (ascii(bytes, 0, 'OggS')) return 'ogg'
    // ISO media (MP4, M4A): a box `ftyp` first
    if (ascii(bytes, 4, 'ftyp')) return 'mp4'
    // Matroska and WebM: EBML
    if (startsWith(bytes, 0x1a, 0x45, 0xdf, 0xa3)) return 'webm'
    return undefined
}

/** the kind of bytes each type must have */
const KIND_OF_TYPE = { 'audio/mpeg': 'mpeg', 'audio/ogg': 'ogg', 'audio/mp4': 'mp4', 'video/mp4': 'mp4', 'video/webm': 'webm' }

/** whether a file's first bytes are of `type`, one of MEDIA_TYPES */
export const isOfType = (bytes, type) => KIND_OF_TYPE[type] !== undefined && kindOfBytes(bytes) === KIND_OF_TYPE[type]

/**
 * The type a file is played as, from its first bytes and the role; undefined if the app does
 * not play it in that role. An MP4 is a film, or a sound in the role of the sound.
 *
 * @param {Uint8Array} bytes
 * @param {'sound' | 'film'} role
 */
export function typeFor(bytes, role) {
    const kind = kindOfBytes(bytes)
    return MEDIA_TYPES[role]?.find((type) => KIND_OF_TYPE[type] === kind)
}

/**
 * Why a file cannot be a card's sound or film; undefined if it can.
 *
 * @param {Uint8Array} bytes
 * @param {'sound' | 'film'} role
 * @returns {'type' | 'size' | undefined}
 */
export function mediaProblem(bytes, role) {
    if (!typeFor(bytes, role)) return 'type'
    if (bytes.length > MAX_MEDIA_BYTES[role]) return 'size'
    return undefined
}

/**
 * A file as IPFS keeps it: raw leaves of CHUNK_BYTES, under one dag-pb node with UnixFS's
 * sizes if there is more than one. The CID is that of `ipfs add --cid-version=1 --raw-leaves`
 * for a file of up to MAX_LINKS leaves.
 *
 * @param {Uint8Array} bytes
 * @returns {Promise<{ cid: CID, blocks: { cid: CID, bytes: Uint8Array }[] }>} the root's CID, and every block, the root last
 */
export async function mediaBlocks(bytes) {
    if (bytes.length === 0) throw new RangeError('An empty file')
    const leaves = []
    for (let at = 0; at < bytes.length; at += CHUNK_BYTES) {
        const chunk = bytes.subarray(at, at + CHUNK_BYTES)
        leaves.push({ cid: CID.createV1(raw.code, await sha256.digest(chunk)), bytes: chunk })
    }
    if (leaves.length === 1) return { cid: leaves[0].cid, blocks: leaves }
    if (leaves.length > MAX_LINKS) throw new RangeError('A file too large for one level')
    const data = new UnixFS({ type: 'file', blockSizes: leaves.map((leaf) => BigInt(leaf.bytes.length)) })
    const root = dagPb.encode(dagPb.prepare({ Data: data.marshal(), Links: leaves.map((leaf) => ({ Hash: leaf.cid, Name: '', Tsize: leaf.bytes.length })) }))
    const cid = CID.createV1(dagPb.code, await sha256.digest(root))
    return { cid, blocks: [...leaves, { cid, bytes: root }] }
}

/** why a file could not be read: `not-found`, `size`, `type`, `not-a-file` */
export class MediaError extends Error {
    /** @param {'not-found' | 'size' | 'type' | 'not-a-file'} reason */
    constructor(reason, message = reason) {
        super(message)
        this.reason = reason
    }
}

/**
 * The bytes of a card's medium: its blocks, each checked against its CID, read in order, never
 * more than the size the card says; then checked to be of the card's type. Throws a MediaError.
 *
 * @param {(cid: CID) => Promise<Uint8Array>} getBlock a block by its CID (network/media-blocks.js)
 * @param {{ cid: string, type: string, size: number }} medium one of `mediaOf`
 * @param {{ onProgress?: (received: number) => void }} [options]
 * @returns {Promise<Uint8Array>}
 */
export async function readMedium(getBlock, medium, { onProgress } = {}) {
    const parts = []
    let received = 0
    const checked = async (cid) => {
        const bytes = await getBlock(cid)
        const digest = await sha256.digest(bytes)
        if (cid.multihash.code !== sha256.code || !equal(digest.digest, cid.multihash.digest)) throw new MediaError('not-a-file', 'a block not of its CID')
        return bytes
    }
    const take = (bytes) => {
        received += bytes.length
        if (received > medium.size) throw new MediaError('size')
        parts.push(bytes)
        onProgress?.(received)
    }
    const read = async (cid, depth) => {
        const bytes = await checked(cid)
        if (cid.code === raw.code) return take(bytes)
        if (cid.code !== dagPb.code || depth >= MAX_DEPTH) throw new MediaError('not-a-file')
        let node, data
        try {
            node = dagPb.decode(bytes)
            data = node.Data ? UnixFS.unmarshal(node.Data) : undefined
        } catch {
            throw new MediaError('not-a-file')
        }
        if (!data || (data.type !== 'file' && data.type !== 'raw') || node.Links.length > MAX_LINKS) throw new MediaError('not-a-file')
        // the size the file says it has, before any of it is fetched
        if (data.fileSize() > BigInt(medium.size)) throw new MediaError('size')
        if (data.data?.length) take(data.data)
        for (const link of node.Links) await read(link.Hash, depth + 1)
    }
    const root = CID.parse(medium.cid)
    await read(root, 0)
    if (received !== medium.size) throw new MediaError('size')
    const bytes = parts.length === 1 ? parts[0] : concat(parts, received)
    if (!isOfType(bytes, medium.type)) throw new MediaError('type')
    return bytes
}

function equal(a, b) {
    return a.length === b.length && a.every((byte, i) => byte === b[i])
}

function concat(parts, length) {
    const bytes = new Uint8Array(length)
    let at = 0
    for (const part of parts) {
        bytes.set(part, at)
        at += part.length
    }
    return bytes
}

/** a size in words for the reader: "1.4 MB", "820 KB" */
export function sizeInWords(size, locale) {
    const format = (value, digits) => new Intl.NumberFormat(locale, { maximumFractionDigits: digits }).format(value)
    if (size >= 1024 * 1024) return `${format(size / (1024 * 1024), 1)} MB`
    return `${format(Math.max(1, Math.round(size / 1024)), 0)} KB`
}
