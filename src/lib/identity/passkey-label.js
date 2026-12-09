/**
 * The name of a new passkey when none was typed (passkey-label.spec.js).
 *
 * Every passkey was called "deContact". A phone that held two of them, an older one and the
 * one just made, offered two of the same name, and the wrong one opened another address
 * book (#181): on an iPhone the app on the Home Screen starts empty, without the vault that
 * says which passkey is its own. A name says whose address book it opens and when it was
 * made: "deContact · Bob Stromwerk · 30 Nov, 14:05".
 */
import { APP_NAME } from '../instance.js'

/** the longest name of a person in a passkey's name: the phone's passkey list is narrow */
const MAX_NAME_LENGTH = 30

/**
 * @param {{ name?: string, now?: number | Date, locale?: string }} options name: the name on
 *   our own card, if it has one yet
 * @returns {string}
 */
export function passkeyLabel({ name, now = Date.now(), locale } = {}) {
    const who = typeof name === 'string' ? name.trim().replace(/\s+/g, ' ').slice(0, MAX_NAME_LENGTH).trim() : ''
    const when = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(now))
    return [APP_NAME, who, when].filter(Boolean).join(' · ')
}
