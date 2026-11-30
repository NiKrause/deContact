/**
 * The name of a passkey the app is about to make, for the components that make one
 * (SecureOffer, UpdateBanner, PasskeySettings, PasskeyGate): after the name on our own card,
 * if it has one, and the time, in the language on screen (lib/identity/passkey-label.js).
 */
import { get } from 'svelte/store'
import { passkeyLabel } from '#lib/identity/passkey-label.js'
import { session } from '#lib/identity/session.js'
import { ownCardOf } from '#lib/card/own.js'
import { language } from '#lib/i18n/index.js'
import { myAddressBook } from '../../stores.js'

/** @param {string} [typed] a name the person typed: it counts as it is */
export function newPasskeyLabel(typed = '') {
    if (typed.trim()) return typed.trim()
    const own = ownCardOf(get(myAddressBook), get(session)?.did)
    const name = [own?.firstName, own?.lastName].map((part) => (typeof part === 'string' ? part.trim() : '')).filter(Boolean).join(' ')
    return passkeyLabel({ name, locale: get(language) })
}
