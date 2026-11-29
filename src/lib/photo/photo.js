/**
 * A contact's photo (#87): a small square image inside the sealed part of the card.
 *
 * - The card carries it as a data URL, `data:image/webp;base64,…` (or `image/jpeg`), under
 *   `photo`. It is sealed with the name and the address (encryption/cards.js), so it
 *   travels through the relays and arrives while its owner is offline, and only the
 *   card's reader opens it. Nothing new stands in the clear.
 * - The picked image opens in the crop dialog (PhotoCrop.svelte), upright and at most
 *   CROP_IMAGE_SIDE pixels long (imageToCrop). The square its round section shows
 *   (sectionOf), or the centre square (squareCrop), is scaled to PHOTO_SIDE × PHOTO_SIDE on a
 *   canvas and encoded again: WebP, or JPEG where the browser does not encode WebP (Safari
 *   gives a PNG instead). The quality goes down until it fits MAX_PHOTO_BYTES.
 * - Encoding a canvas again writes the pixels and nothing else: the EXIF block of the
 *   original file, with any location, does not survive.
 * - Every change of the card writes the photo into the log again; the cap keeps that small.
 *   A card with a photo of MAX_PHOTO_BYTES stays below 60 KB sealed, far from the 4 MiB
 *   that libp2p streams, gossipsub and bitswap accept for one message.
 */

/** width and height of a photo, in pixels */
export const PHOTO_SIDE = 256
/** the most bytes a photo we make may have, before the data URL (base64 adds a third) */
export const MAX_PHOTO_BYTES = 30 * 1024
/**
 * The most bytes a photo on a card may have to be shown. A contact's app may encode a
 * little differently; anything bigger, or anything but a WebP or JPEG data URL (a link that
 * would load from elsewhere, an SVG), is not shown.
 */
export const MAX_SHOWN_PHOTO_BYTES = 64 * 1024
/**
 * the longest side of the image the crop dialog shows and cuts the photo from, in pixels: a
 * phone's photo is ten times that; at MAX_ZOOM a section of a 4:3 image is still 400 pixels
 */
export const CROP_IMAGE_SIDE = 1600
/** how far the crop dialog zooms in: its section then shows a third of the image's short side */
export const MAX_ZOOM = 3
/** the side of the photo a contact request carries, in pixels (#110) */
export const THUMBNAIL_SIDE = 64
/**
 * the most a request's photo may hold: as a data URL about 8 KiB, so the signed request
 * stays well below MAX_MESSAGE_LENGTH (16 KiB) and older apps still accept it
 */
export const MAX_THUMBNAIL_BYTES = 6 * 1024

/** what we encode to, in this order */
const TYPES = ['image/webp', 'image/jpeg']
/** tried from the first to the last until the photo fits */
const QUALITIES = [0.85, 0.75, 0.65, 0.55, 0.45, 0.35, 0.25, 0.15]
const PHOTO_URL = /^data:image\/(?:webp|jpeg);base64,([A-Za-z0-9+/]+={0,2})$/

/**
 * The centre square of an image.
 *
 * @param {number} width
 * @param {number} height
 * @returns {{ x: number, y: number, side: number }}
 */
export function squareCrop(width, height) {
    if (!(width > 0 && height > 0)) throw new RangeError('An image has a width and a height')
    const side = Math.min(width, height)
    return { x: Math.floor((width - side) / 2), y: Math.floor((height - side) / 2), side }
}

/**
 * The first encoding that fits: each type in turn, each quality from high to low. A type
 * the browser does not encode (it hands back another type, or nothing) is skipped.
 *
 * @param {(type: string, quality: number) => Promise<Blob | null>} encode
 * @param {{ types?: string[], qualities?: number[], maxBytes?: number }} options
 * @returns {Promise<Blob>}
 */
export async function fitPhoto(encode, { types = TYPES, qualities = QUALITIES, maxBytes = MAX_PHOTO_BYTES } = {}) {
    for (const type of types) {
        for (const quality of qualities) {
            const blob = await encode(type, quality)
            if (!blob || blob.type !== type) break
            if (blob.size <= maxBytes) return blob
        }
    }
    throw new Error(`the photo does not fit into ${maxBytes} bytes`)
}

/**
 * Where the crop dialog may put the image: its centre at most this far from the middle, in
 * pixels of the screen, so that the round section stays on the image. svelte-easy-crop holds
 * a drag and a pinch within the same bounds; the slider and the keys go through here.
 *
 * @param {{ x: number, y: number }} offset where the image's centre is, from the middle
 * @param {{ width: number, height: number }} shown the image's size on the screen at zoom 1
 * @param {number} zoom from 1 to MAX_ZOOM
 * @returns {{ x: number, y: number }}
 */
export function clampOffset(offset, shown, zoom) {
    const side = Math.min(shown.width, shown.height)
    const limit = (length) => Math.max(0, (length * zoom - side) / 2)
    const within = (value, max) => Math.min(max, Math.max(-max, value))
    return { x: within(offset.x, limit(shown.width)), y: within(offset.y, limit(shown.height)) }
}

/**
 * The square of the image that the crop dialog's round section shows, in the image's own
 * pixels. At zoom 1, the image in the middle, it is the centre square (squareCrop). Computed
 * as svelte-easy-crop computes its cropped area, from the same numbers.
 *
 * @param {{
 *   offset: { x: number, y: number },
 *   zoom: number,
 *   shown: { width: number, height: number },
 *   natural: { width: number, height: number }
 * }} view where the image is, how far it is zoomed, its size on the screen at zoom 1 and
 *   its own size
 * @returns {{ x: number, y: number, side: number }}
 */
export function sectionOf({ offset, zoom, shown, natural }) {
    if (!(shown.width > 0 && shown.height > 0)) throw new RangeError('The image is not on the screen')
    const { x, y } = clampOffset(offset, shown, zoom)
    // the image is scaled alike in both directions; the longer side gives the scale best
    const scale = shown.width >= shown.height ? natural.width / shown.width : natural.height / shown.height
    const sideShown = Math.min(shown.width, shown.height) / zoom
    const side = Math.max(1, Math.min(natural.width, natural.height, Math.round(sideShown * scale)))
    const within = (value, max) => Math.min(max, Math.max(0, Math.round(value)))
    return {
        x: within(((shown.width - sideShown) / 2 - x / zoom) * scale, natural.width - side),
        y: within(((shown.height - sideShown) / 2 - y / zoom) * scale, natural.height - side),
        side
    }
}

/**
 * An image file the person picked or took, for the crop dialog: upright as its EXIF
 * orientation says, at most CROP_IMAGE_SIDE pixels on its longest side, on white. A canvas
 * to cut the photo from, and a data URL of it to show: the page shows images from `data:`
 * URLs only (src/lib/csp.js). It stays in memory. Runs in the browser.
 *
 * @param {Blob} file
 * @returns {Promise<{ canvas: HTMLCanvasElement, url: string, width: number, height: number }>}
 */
export async function imageToCrop(file) {
    const image = await createImageBitmap(file, { imageOrientation: 'from-image' })
    let canvas
    try {
        const scale = Math.min(1, CROP_IMAGE_SIDE / Math.max(image.width, image.height))
        canvas = whiteCanvas(Math.max(1, Math.round(image.width * scale)), Math.max(1, Math.round(image.height * scale)))
        canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height)
    } finally {
        image.close()
    }
    return { canvas, url: canvas.toDataURL('image/jpeg', 0.92), width: canvas.width, height: canvas.height }
}

/**
 * A photo for a card from a square of an image: the crop dialog's section of imageToCrop's
 * canvas. PHOTO_SIDE pixels wide, WebP or JPEG, at most MAX_PHOTO_BYTES, without metadata.
 * Runs in the browser.
 *
 * @param {CanvasImageSource} source
 * @param {{ x: number, y: number, side: number }} square in the source's pixels
 * @param {{ types?: string[], qualities?: number[], maxBytes?: number }} [options] for the tests
 * @returns {Promise<string>} a data URL
 */
export function photoOfSquare(source, square, options) {
    return encodePhoto(squareCanvas(source, square), options)
}

/**
 * A photo for a card from an image file, without the crop dialog: its centre square,
 * PHOTO_SIDE pixels wide, WebP or JPEG, at most MAX_PHOTO_BYTES, without the file's
 * metadata. Runs in the browser.
 *
 * @param {Blob} file
 * @param {{ types?: string[], qualities?: number[], maxBytes?: number }} options for the tests
 * @returns {Promise<string>} a data URL
 */
export async function photoFromFile(file, options) {
    // the browser turns the image upright as its EXIF orientation says
    const image = await createImageBitmap(file, { imageOrientation: 'from-image' })
    let canvas
    try {
        canvas = squareCanvas(image, squareCrop(image.width, image.height))
    } finally {
        image.close()
    }
    return encodePhoto(canvas, options)
}

/** a canvas of this size, white: a transparent image goes on white, not on black (JPEG has no transparency) */
function whiteCanvas(width, height = width) {
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const context = canvas.getContext('2d')
    context.fillStyle = '#fff'
    context.fillRect(0, 0, width, height)
    context.imageSmoothingEnabled = true
    context.imageSmoothingQuality = 'high'
    return canvas
}

/** the square of `source`, scaled to PHOTO_SIDE × PHOTO_SIDE */
function squareCanvas(source, { x, y, side }) {
    const canvas = whiteCanvas(PHOTO_SIDE)
    canvas.getContext('2d').drawImage(source, x, y, side, side, 0, 0, PHOTO_SIDE, PHOTO_SIDE)
    return canvas
}

/** the canvas as a photo: the first encoding that fits (fitPhoto), as a data URL */
async function encodePhoto(canvas, options) {
    const blob = await fitPhoto((type, quality) => new Promise((resolve) => canvas.toBlob(resolve, type, quality)), options)
    return dataUrlOf(blob)
}

/** @param {Blob} blob */
function dataUrlOf(blob) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(/** @type {string} */ (reader.result))
        reader.onerror = () => reject(reader.error)
        reader.readAsDataURL(blob)
    })
}

/**
 * Whether a card's `photo` may be shown: a WebP or JPEG data URL of at most
 * MAX_SHOWN_PHOTO_BYTES. A card comes from its owner's app, which may be any app.
 *
 * @param {unknown} value
 * @returns {value is string}
 */
export function isPhoto(value) {
    return isImageUrl(value, MAX_SHOWN_PHOTO_BYTES)
}

/**
 * Whether a contact request's `photo` may be shown (#110): a WebP or JPEG data URL of at most
 * MAX_THUMBNAIL_BYTES. Anything else is dropped; the request itself still counts.
 *
 * @param {unknown} value
 * @returns {value is string}
 */
export function isThumbnail(value) {
    return isImageUrl(value, MAX_THUMBNAIL_BYTES)
}

/** a WebP or JPEG data URL of at most `maxBytes`, nothing else (no SVG, no link) */
function isImageUrl(value, maxBytes) {
    if (typeof value !== 'string' || value.length > 32 + Math.ceil(maxBytes / 3) * 4) return false
    const base64 = PHOTO_URL.exec(value)?.[1]
    return base64 !== undefined && base64.length % 4 === 0 && bytesOfBase64(base64) <= maxBytes
}

/**
 * A small copy of a card's photo for a contact request (#110): THUMBNAIL_SIDE pixels wide,
 * WebP or JPEG, at most MAX_THUMBNAIL_BYTES. Undefined without a photo. Runs in the browser.
 *
 * @param {unknown} photo the card's photo, as isPhoto accepts it
 * @param {{ types?: string[], qualities?: number[], maxBytes?: number }} options for the tests
 * @returns {Promise<string | undefined>} a data URL
 */
export async function thumbnailOf(photo, options) {
    if (!isPhoto(photo)) return undefined
    const [head, base64] = photo.split(',')
    const type = head.slice('data:'.length, head.indexOf(';'))
    const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0))
    const image = await createImageBitmap(new Blob([bytes], { type }))
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = THUMBNAIL_SIDE
    try {
        const context = canvas.getContext('2d')
        context.fillStyle = '#fff'
        context.fillRect(0, 0, THUMBNAIL_SIDE, THUMBNAIL_SIDE)
        context.imageSmoothingEnabled = true
        context.imageSmoothingQuality = 'high'
        context.drawImage(image, 0, 0, THUMBNAIL_SIDE, THUMBNAIL_SIDE)
    } finally {
        image.close()
    }
    const blob = await fitPhoto((type, quality) => new Promise((resolve) => canvas.toBlob(resolve, type, quality)), {
        maxBytes: MAX_THUMBNAIL_BYTES,
        ...options
    })
    return dataUrlOf(blob)
}

/** how many bytes a base64 text decodes to */
const bytesOfBase64 = (base64) => (base64.length / 4) * 3 - (base64.endsWith('==') ? 2 : base64.endsWith('=') ? 1 : 0)
