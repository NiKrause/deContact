/**
 * Fonts of one's own, whole, on this device only (docs/business-card-templates.md, Fonts):
 * a card carries only the cut it needs (template.js `fonts`); the whole font stays here, in
 * IndexedDB, to be cut again when the card changes. Another device of the same person keeps
 * the last cut until the font is added there too.
 *
 * A font is kept under the SHA-256 of its bytes: the same font added twice is kept once.
 */
import { writable } from 'svelte/store'

const DB = 'decontact-fonts'
const STORE = 'fonts'

function open() {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open(DB, 1)
        request.onupgradeneeded = () => request.result.createObjectStore(STORE, { keyPath: 'id' })
        request.onsuccess = () => resolve(request.result)
        request.onerror = () => reject(request.error)
    })
}

function inStore(mode, work) {
    return open().then(
        (db) =>
            new Promise((resolve, reject) => {
                const transaction = db.transaction(STORE, mode)
                const result = work(transaction.objectStore(STORE))
                transaction.oncomplete = () => {
                    db.close()
                    resolve(result.result)
                }
                transaction.onerror = () => reject(transaction.error)
            })
    )
}

/** the hex SHA-256 of bytes */
export async function idOf(bytes) {
    const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))
    return [...digest].map((byte) => byte.toString(16).padStart(2, '0')).join('')
}

/**
 * @param {{ family: string, kind: 'ttf' | 'otf', bytes: Uint8Array }} font
 * @returns {Promise<string>} its id
 */
export async function keepFont({ family, kind, bytes }) {
    const id = await idOf(bytes)
    await inStore('readwrite', (store) => store.put({ id, family, kind, bytes, addedAt: Date.now() }))
    return id
}

/** @returns {Promise<{ id: string, family: string, kind: 'ttf' | 'otf', bytes: Uint8Array } | undefined>} */
export const fontById = (id) => inStore('readonly', (store) => store.get(id))

/** the fonts kept on this device, without their bytes, newest first */
export async function keptFonts() {
    const all = (await inStore('readonly', (store) => store.getAll())) ?? []
    return all.map(({ id, family, kind, addedAt }) => ({ id, family, kind, addedAt })).sort((a, b) => b.addedAt - a.addedAt)
}


/** the fonts on this device (keptFonts), for the forms; refreshFonts reads them again */
export const fontsOnDevice = writable(/** @type {{ id: string, family: string, kind: string }[]} */ ([]))

export async function refreshFonts() {
    try {
        fontsOnDevice.set(await keptFonts())
    } catch (error) {
        console.log('could not read the fonts on this device:', error?.message)
    }
}
