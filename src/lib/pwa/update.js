/**
 * A new version of the app is out (#121): an installed PWA or a tab left open keeps running
 * the code it started with, on Android for days. SvelteKit compares `_app/version.json` with
 * the running build (`updated` from `$app/state`): every POLL_INTERVAL_MS, and whenever the
 * page comes back to the foreground or gets the focus. The banner (UpdateBanner.svelte) says
 * so and reloads only when the person asks, and only when nothing is lost by it.
 */
import { writable } from 'svelte/store'

/** how often the running app asks for `_app/version.json` (vite.config.js, kit.version) */
export const POLL_INTERVAL_MS = 5 * 60 * 1000

/** "Not now" puts the banner away for this long, or until the next start */
export const DISMISS_MS = 60 * 60 * 1000

/** the version of the build that is out, once it is known: shown as old → new (AppInfo.svelte) */
export const nextVersion = writable(undefined)

/**
 * What the banner offers, if anything:
 * - 'none': nothing new, or put away less than DISMISS_MS ago;
 * - 'later': an exchange is under way (the invitee's form, a request dialog, Show my code,
 *   "Waiting for …"): a reload would break it off, so the banner waits until it is over;
 * - 'secure': the address book lives in this tab only (#97), and a reload would lose it:
 *   secure it with a passkey first;
 * - 'reload': a reload starts the new version where the person is.
 *
 * @param {{ updated: boolean, dismissedAt?: number, now: number, temporary: boolean, exchanging: boolean }} state
 * @returns {'none' | 'later' | 'secure' | 'reload'}
 */
export function updateOffer({ updated, dismissedAt, now, temporary, exchanging }) {
    if (!updated) return 'none'
    if (dismissedAt !== undefined && now - dismissedAt < DISMISS_MS) return 'none'
    if (exchanging) return 'later'
    if (temporary) return 'secure'
    return 'reload'
}

/**
 * The version a build's `version.json` names, as the app shows its own ("0.5.78"): the build
 * names itself `<version>+<commit>` (vite.config.js).
 *
 * @param {unknown} name
 * @returns {string | undefined}
 */
export function shownVersion(name) {
    if (typeof name !== 'string' || name === '') return undefined
    return name.split('+')[0] || undefined
}

/**
 * The version of the build that is out, from its `version.json`, or undefined.
 *
 * @param {string} url where the build's `version.json` is (`${assets}/_app/version.json`)
 */
export async function fetchNextVersion(url, fetchImpl = fetch) {
    try {
        const response = await fetchImpl(url, { headers: { 'cache-control': 'no-cache' } })
        if (!response.ok) return undefined
        return shownVersion((await response.json())?.version)
    } catch {
        return undefined
    }
}
