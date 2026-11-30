/**
 * Installing deContact (#146): Chrome and Edge fire `beforeinstallprompt` when the app can
 * be installed. The layout keeps that event here, so a button can open Chrome's own install
 * dialog (with the manifest's screenshots) when the person asks. iOS Safari has no such
 * event: there the button explains Share → Add to Home Screen. Once the app runs installed,
 * there is no button.
 */
import { readable, writable } from 'svelte/store'

/** Chrome's install prompt, once it offered one @type {import('svelte/store').Writable<any>} */
export const installPrompt = writable(undefined)

/** whether the app runs installed (a window of its own) */
export const installed = readable(false, (set) => {
    if (typeof window === 'undefined') return
    const standalone = window.matchMedia?.('(display-mode: standalone)')
    const update = () => set(Boolean(standalone?.matches || /** @type {any} */ (navigator).standalone))
    update()
    standalone?.addEventListener?.('change', update)
    window.addEventListener('appinstalled', update)
    return () => {
        standalone?.removeEventListener?.('change', update)
        window.removeEventListener('appinstalled', update)
    }
})

/** keeps Chrome's prompt for our button instead of its own banner */
export function keepInstallPrompt(event) {
    event.preventDefault()
    installPrompt.set(event)
}

/** an iPhone or iPad, where Safari installs through Share → Add to Home Screen */
export function isIos(nav = globalThis.navigator) {
    if (!nav) return false
    return /iPhone|iPad|iPod/.test(nav.userAgent ?? '') || (nav.platform === 'MacIntel' && nav.maxTouchPoints > 1)
}

/** opens Chrome's install dialog; the prompt can be used once */
export async function install(prompt) {
    if (!prompt) return false
    installPrompt.set(undefined)
    await prompt.prompt()
    const choice = await prompt.userChoice
    return choice?.outcome === 'accepted'
}

/**
 * What to offer about installing (#146, #181):
 * - 'none': the app runs installed, or this browser cannot install it;
 * - 'install': Chrome's own dialog;
 * - 'guide': an iPhone or iPad, Share → Add to Home Screen;
 * - 'secure-first' and 'wait': on an iPhone or iPad the app on the Home Screen has a storage
 *   of its own and starts empty. It opens with a passkey and gets the address book from a
 *   relay. So no installing while the identity is temporary (it lives in this tab only), nor
 *   before a relay holds the address book and the vault record.
 * A browser whose installed app shares its storage (Chrome) keeps the dialog throughout.
 *
 * @param {{ installed?: boolean, prompt?: unknown, ios?: boolean, temporary?: boolean, onRelay?: boolean }} state
 *   temporary: the identity is temporary, or about to be; onRelay: a relay holds our book and vault record
 * @returns {'none' | 'install' | 'guide' | 'secure-first' | 'wait'}
 */
export function installOffer({ installed, prompt, ios, temporary, onRelay }) {
    if (installed) return 'none'
    if (prompt) return 'install'
    if (!ios) return 'none'
    if (temporary) return 'secure-first'
    return onRelay ? 'guide' : 'wait'
}
