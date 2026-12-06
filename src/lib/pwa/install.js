/**
 * Installing deContact (#146): Chrome, Edge and Samsung Internet fire `beforeinstallprompt`
 * when the app can be installed. The layout keeps that event here, so a button can open the
 * browser's own install dialog (with the manifest's screenshots) when the person asks. iOS
 * Safari has no such event: there the button explains Share → Add to Home Screen. On Android
 * a browser that offers no dialog (yet) installs from its menu: the button says where, for
 * the browser it is (androidBrowser). An app's own browser installs nothing: the phone's
 * browser does. Once the app runs installed, or was installed from this page, there is no
 * button.
 */
import { derived, readable, writable } from 'svelte/store'

/** Chrome's install prompt, once it offered one @type {import('svelte/store').Writable<any>} */
export const installPrompt = writable(undefined)

/** the app was installed from this page: the browser's dialog accepted, or `appinstalled` */
const installedFromHere = writable(false)

/** whether the app runs installed (a window of its own) */
const runsInstalled = readable(false, (set) => {
    if (typeof window === 'undefined') return
    const standalone = window.matchMedia?.('(display-mode: standalone)')
    const update = () => set(Boolean(standalone?.matches || /** @type {any} */ (navigator).standalone))
    const done = () => installedFromHere.set(true)
    update()
    standalone?.addEventListener?.('change', update)
    window.addEventListener('appinstalled', done)
    return () => {
        standalone?.removeEventListener?.('change', update)
        window.removeEventListener('appinstalled', done)
    }
})

/**
 * Whether there is nothing to install: the app runs installed, or was installed from this
 * page. The browser's tab stays a tab after installing, and offers nothing any more.
 */
export const installed = derived([runsInstalled, installedFromHere], ([runs, fromHere]) => runs || fromHere)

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

/**
 * How Safari on this iPhone or iPad installs: 'menu' from Safari 26 on, whose Share sits in the
 * menu behind the button with three dots or lines by the address; 'share' before, with Share
 * (the square with the arrow) in the bar; 'unknown' where the browser does not say its Safari
 * version (Chrome, Firefox and other browsers on iOS). The version is Safari's `Version/…`:
 * from iOS 26 the system version in the user agent stays at 18 and says nothing.
 *
 * @returns {'menu' | 'share' | 'unknown'}
 */
export function iosInstallSteps(nav = globalThis.navigator) {
    const agent = nav?.userAgent ?? ''
    if (/CriOS|FxiOS|EdgiOS|OPiOS/.test(agent)) return 'unknown'
    const version = Number(/Version\/(\d+)/.exec(agent)?.[1])
    if (!Number.isFinite(version) || version === 0) return 'unknown'
    return version >= 26 ? 'menu' : 'share'
}

/**
 * The browser on an Android phone, for the way it installs from its menu where it offers no
 * dialog: undefined off Android. The phone's model is not to be told (Chrome's user agent
 * says "Android 10; K"), and not needed: the browser is what installs.
 *
 * @param {{ userAgent?: string }} [nav]
 * @returns {'samsung' | 'firefox' | 'chrome' | 'other' | undefined}
 */
export function androidBrowser(nav = globalThis.navigator) {
    const agent = nav?.userAgent ?? ''
    if (!/Android/.test(agent)) return undefined
    if (/SamsungBrowser\//.test(agent)) return 'samsung'
    if (/Firefox\//.test(agent)) return 'firefox'
    // Edge, Opera and others say Chrome as well, and have menus of their own
    if (/EdgA\/|OPR\/|YaBrowser\/|DuckDuckGo\/|Vivaldi\//.test(agent)) return 'other'
    if (/Chrome\//.test(agent)) return 'chrome'
    return 'other'
}

/** opens the browser's install dialog; the prompt can be used once */
export async function install(prompt) {
    if (!prompt) return false
    installPrompt.set(undefined)
    await prompt.prompt()
    const choice = await prompt.userChoice
    const accepted = choice?.outcome === 'accepted'
    if (accepted) installedFromHere.set(true)
    return accepted
}

/**
 * What to offer about installing (#146, #181):
 * - 'none': the app runs installed, or this browser cannot install it;
 * - 'browser': an app's own browser (in-app-browser.js), which installs nothing: the phone's
 *   browser does, where the person signs in with their passkey;
 * - 'install': the browser's own dialog;
 * - 'guide': an iPhone or iPad, Share → Add to Home Screen; on Android, where the browser
 *   offered no dialog, its menu;
 * - 'secure-first': the identity is temporary. It lives in this tab only, and the installed
 *   app is a new start: on an iPhone or iPad with a storage of its own, on Android with
 *   Chrome's storage but in a window of its own, where the tab's memory is not. Either way
 *   it would open without the address book just made. So securing comes first everywhere.
 * - 'wait': on an iPhone or iPad the installed app starts empty and gets the address book
 *   from a relay, so no installing before a relay holds it and the vault record. A browser
 *   whose installed app shares its storage (Chrome) needs no relay for that.
 *
 * @param {{ installed?: boolean, prompt?: unknown, ios?: boolean, android?: boolean, inApp?: boolean, temporary?: boolean, onRelay?: boolean }} state
 *   android: an Android phone; inApp: an app's own browser; temporary: the identity is
 *   temporary, or about to be; onRelay: a relay holds our book and vault record
 * @returns {'none' | 'browser' | 'install' | 'guide' | 'secure-first' | 'wait'}
 */
export function installOffer({ installed, prompt, ios, android, inApp, temporary, onRelay }) {
    if (installed) return 'none'
    if (inApp) return 'browser'
    if (!prompt && !ios && !android) return 'none'
    if (temporary) return 'secure-first'
    if (prompt) return 'install'
    if (ios) return onRelay ? 'guide' : 'wait'
    // Android: the installed app shares the browser's storage, no relay needed
    return 'guide'
}
