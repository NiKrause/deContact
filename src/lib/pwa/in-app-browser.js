/**
 * The browser an app opens links in by itself: Instagram's, Telegram's, a QR scanner's
 * (in-app-browser.spec.js). It has a storage of its own, and passkeys usually do not work in
 * it: an address book that starts there cannot be secured, and is not the one of the phone's
 * browser or of the installed app. So an invitation that opens there says so first, and
 * offers the way into the phone's browser (InAppBrowserHint.svelte).
 *
 * Told from the user agent, and from what an app puts into the page:
 * - the apps that name themselves (APPS);
 * - Telegram, which says nothing in the user agent but gives the page `TelegramWebviewProxy`;
 * - any other Android WebView: `; wv)`;
 * - any other web view on an iPhone or iPad: no `Safari/` in the user agent, which Safari, the
 *   Safari view inside an app and the other browsers there all carry. The app on the Home
 *   Screen carries none either: it is no in-app browser (`navigator.standalone`).
 */
import { isIos } from './install.js'

/** the apps that name themselves in the user agent of their browser */
const APPS = [
    ['Instagram', /Instagram/],
    ['Threads', /Barcelona/],
    ['Messenger', /FBAN\/Messenger|MessengerForiOS|FB_IAB\/MESSENGER|Orca-Android/i],
    ['Facebook', /FBAN|FBAV|FB_IAB|FB4A|FBIOS/],
    ['LinkedIn', /LinkedInApp/],
    ['TikTok', /musical_ly|BytedanceWebview|TikTok|trill_/i],
    ['Snapchat', /Snapchat/],
    ['X', /Twitter/],
    ['WeChat', /MicroMessenger/],
    ['LINE', /\bLine\//],
    ['KakaoTalk', /KAKAOTALK/],
    ['Pinterest', /Pinterest/],
    ['Google', /\bGSA\//]
]

/**
 * @param {Navigator} [nav]
 * @param {any} [win]
 * @returns {{ platform: 'ios' | 'android' | 'other', app?: string } | undefined} the in-app browser
 *   this page runs in, with the app's name where it says it; undefined in a browser, and in the
 *   installed app
 */
export function inAppBrowser(nav = globalThis.navigator, win = globalThis.window) {
    const agent = nav?.userAgent ?? ''
    if (!agent) return undefined
    const ios = isIos(nav)
    const android = /Android/.test(agent)
    const platform = ios ? 'ios' : android ? 'android' : 'other'
    // the app on the Home Screen, and an installed app anywhere
    if (/** @type {any} */ (nav).standalone === true || win?.matchMedia?.('(display-mode: standalone)')?.matches) return undefined
    const named = APPS.find(([, pattern]) => pattern.test(agent))?.[0]
    if (named) return { platform, app: named }
    if (win?.TelegramWebviewProxy !== undefined || win?.TelegramWebview !== undefined) return { platform, app: 'Telegram' }
    if (android && /; wv\)/.test(agent)) return { platform }
    if (ios && /AppleWebKit/.test(agent) && !/Safari\//.test(agent)) return { platform }
    return undefined
}

/** the iOS version the user agent names (from iOS 26 it stays at 18), or 0 */
const iosVersion = (agent) => Number(/OS (\d+)[_.]/.exec(agent)?.[1]) || 0

/**
 * A link that opens `href` in the phone's own browser, out of an in-app browser:
 * - Android: an `intent:` link, which the app hands to the system; the page's own fragment
 *   stays in front of `#Intent;` (Android reads the intent from the last `#`);
 * - iPhone and iPad from iOS 17: `x-safari-https:`, which opens Safari (not documented by
 *   Apple; where an app does not pass it on, the copied link and the app's menu remain).
 * Elsewhere there is none: the person copies the link, or takes the app's own menu.
 *
 * @param {string} href an http(s) address
 * @param {{ platform: string }} where from `inAppBrowser`
 * @param {Navigator} [nav]
 * @returns {string | undefined}
 */
export function browserLink(href, { platform }, nav = globalThis.navigator) {
    const [, scheme, rest] = /^(https?):\/\/(.+)$/s.exec(typeof href === 'string' ? href : '') ?? []
    if (!scheme) return undefined
    if (platform === 'android') return `intent://${rest}#Intent;scheme=${scheme};action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;end`
    if (platform === 'ios' && iosVersion(nav?.userAgent ?? '') >= 17) return `x-safari-${scheme}://${rest}`
    return undefined
}
