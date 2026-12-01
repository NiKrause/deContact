/**
 * The business card this device shows (#189 follow-up): the one chosen last for a code in
 * "Show my code", per identity. The start screen shows it large, and "Show my code" starts
 * with it. '' is the default card. Kept in deviceStorage (held-storage.js): while the
 * identity is temporary, in memory only.
 */
import { writable } from 'svelte/store'

export const ACTIVE_BUSINESS_CARD_KEY = 'decontact.active-business-card.v1'

/** goes up with each change, for views that read the choice (Exchange.svelte, QRCodeModal.svelte) */
export const activeBusinessCardChanged = writable(0)

/** @param {Pick<Storage, 'getItem'>} storage */
function allOf(storage) {
    try {
        const all = JSON.parse(storage.getItem(ACTIVE_BUSINESS_CARD_KEY) ?? '{}')
        return all !== null && typeof all === 'object' && !Array.isArray(all) ? all : {}
    } catch {
        return {}
    }
}

/**
 * The business card `did` chose last on this device, if it still has it.
 *
 * @param {Pick<Storage, 'getItem'>} storage
 * @param {string | undefined} did
 * @param {{ id: string }[]} [businessCards] the identity's business cards now: a choice of one
 *   that is gone is the default
 * @returns {string} its id, or '' for the default card
 */
export function activeBusinessCardOf(storage, did, businessCards) {
    if (!did) return ''
    const id = allOf(storage)[did]
    if (typeof id !== 'string' || id === '') return ''
    if (businessCards && !businessCards.some((card) => card?.id === id)) return ''
    return id
}

/**
 * Remembers `id` ('' the default card) as the business card `did` shows on this device.
 *
 * @param {Pick<Storage, 'getItem' | 'setItem'>} storage
 * @param {string | undefined} did
 * @param {string} id
 */
export function keepActiveBusinessCard(storage, did, id) {
    if (!did) return
    const all = allOf(storage)
    const next = typeof id === 'string' ? id : ''
    if ((all[did] ?? '') === next) return
    if (next === '') delete all[did]
    else all[did] = next
    storage.setItem(ACTIVE_BUSINESS_CARD_KEY, JSON.stringify(all))
    activeBusinessCardChanged.update((n) => n + 1)
}
