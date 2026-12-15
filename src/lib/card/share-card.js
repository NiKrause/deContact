/**
 * Sharing a business card (docs/business-card-templates.md, Screens): the card as a picture
 * (PNG) and as a vCard, through the phone's share sheet (Web Share), to a messenger, mail,
 * AirDrop. Where a browser cannot share files, the picture is downloaded instead.
 *
 * The picture is the card's SVG drawn on a canvas (card-template/render.js gives its data
 * URL): an SVG shown as an image loads nothing, so the canvas stays clean and can be read.
 */
import { download } from './save-vcard.js'

/**
 * The longer side of a shared card's picture, in pixels: sharp in a chat and in a mail, and
 * small enough not to fill a mail at its actual size (a template of 850 × 550 at twice its
 * size made 1700 pixels and about 500 KB). An imported design of any size comes out the same.
 */
export const PICTURE_LONG_SIDE = 1080

/**
 * A rendered card as a PNG whose longer side is `longSide` pixels.
 *
 * @param {{ url: string, width: number, height: number }} rendered
 * @param {string} name the file's name, without its extension
 * @returns {Promise<File>}
 */
export async function cardPng({ url, width, height }, name, { longSide = PICTURE_LONG_SIDE } = {}) {
    const scale = longSide / Math.max(width, height)
    const image = new Image()
    image.src = url
    await image.decode()
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(width * scale)
    canvas.height = Math.round(height * scale)
    canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height)
    const blob = await new Promise((resolve, reject) => canvas.toBlob((it) => (it ? resolve(it) : reject(new Error('no PNG'))), 'image/png'))
    return new File([blob], `${name}.png`, { type: 'image/png' })
}

/**
 * Shares the files through the share sheet: both, or the first alone where both cannot go
 * together; downloads the first where no file can be shared.
 *
 * @param {File[]} files the picture first, then the vCard
 * @param {{ title?: string, text?: string, navigator?: any }} [options]
 * @returns {Promise<'shared' | 'cancelled' | 'downloaded'>}
 */
export async function shareFiles(files, { title, text, navigator = globalThis.navigator } = {}) {
    const canShare = (some) => typeof navigator?.canShare === 'function' && navigator.canShare({ files: some })
    const shareable = canShare(files) ? files : canShare(files.slice(0, 1)) ? files.slice(0, 1) : undefined
    if (!shareable) {
        download(files[0])
        return 'downloaded'
    }
    try {
        await navigator.share({ files: shareable, title, text })
        return 'shared'
    } catch (error) {
        // the person closed the share sheet
        if (error?.name === 'AbortError') return 'cancelled'
        throw error
    }
}

/**
 * Whether this browser's share sheet takes a picture (Web Share with files): a phone's does,
 * a desktop browser's often not.
 *
 * @param {any} [navigator]
 */
export function canSharePictures(navigator = globalThis.navigator) {
    try {
        return typeof navigator?.share === 'function' && typeof navigator?.canShare === 'function' && navigator.canShare({ files: [new File(['png'], 'card.png', { type: 'image/png' })] })
    } catch {
        return false
    }
}
