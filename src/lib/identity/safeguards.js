/**
 * The other ways back into the address book (recovery words, a second passkey), offered once
 * the address book has grown, not on the way in. Right after the passkey the person installs
 * the app (SecureOffer.svelte); a field test showed that recovery words and a second passkey
 * at that moment stop people who were about to finish. With the second contact, then the
 * third and the fourth, there is more to lose: the offer comes then (SafeguardsOffer.svelte),
 * and stays in Settings → Passkeys and recovery for good.
 */

/** where "Later" is remembered: how many contacts there were, and how often it was put away */
export const SAFEGUARDS_KEY = 'decontact.safeguardsOffer.v1'
/** the offer comes with this many contacts */
export const SAFEGUARDS_FROM = 2
/** put away this often (the second, third and fourth contact), it stays in Settings only */
export const SAFEGUARDS_TIMES = 3

/**
 * Whether to offer recovery words and a second passkey now.
 *
 * @param {{ temporary?: boolean, contacts: number, slots?: { words?: boolean }[],
 *   dismissed?: { contacts: number, times: number } }} state slots: the vault's (session.js)
 */
export function offerSafeguards({ temporary, contacts, slots = [], dismissed }) {
    if (temporary || contacts < SAFEGUARDS_FROM) return false
    // one other way back in is enough: the words, or a passkey besides the first
    if (slots.some((slot) => slot.words) || slots.filter((slot) => !slot.words).length >= 2) return false
    if (!dismissed) return true
    return dismissed.times < SAFEGUARDS_TIMES && contacts > dismissed.contacts
}

/** "Later", as this device remembers it @returns {{ contacts: number, times: number } | undefined} */
export function dismissedSafeguards(storage = globalThis.localStorage) {
    try {
        const value = JSON.parse(storage?.getItem(SAFEGUARDS_KEY) ?? 'null')
        return Number.isInteger(value?.contacts) && Number.isInteger(value?.times) ? value : undefined
    } catch {
        return undefined
    }
}

/** "Later" with this many contacts: one time more @returns {{ contacts: number, times: number }} */
export function dismissSafeguards(contacts, storage = globalThis.localStorage) {
    const next = { contacts, times: (dismissedSafeguards(storage)?.times ?? 0) + 1 }
    try {
        storage?.setItem(SAFEGUARDS_KEY, JSON.stringify(next))
    } catch {
        // a full or blocked storage: put away for this page only
    }
    return next
}
