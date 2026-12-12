/**
 * The circle this device's codes are for: the one chosen last on the start screen, per
 * identity, so that at a conference it is chosen once and not for every code. '' is the
 * whole card. Until one was chosen, the default for a new code from Settings stands
 * (circles.js `defaultCircle`). Kept in deviceStorage (held-storage.js): while the identity
 * is temporary, in memory only.
 */
import { writable } from 'svelte/store'

export const ACTIVE_CIRCLE_KEY = 'decontact.active-circle.v1'

/** goes up with each change, for views that read the choice (Exchange.svelte, QRCodeModal.svelte) */
export const activeCircleChanged = writable(0)

/** @param {Pick<Storage, 'getItem'>} storage */
function allOf(storage) {
    try {
        const all = JSON.parse(storage.getItem(ACTIVE_CIRCLE_KEY) ?? '{}')
        return all !== null && typeof all === 'object' && !Array.isArray(all) ? all : {}
    } catch {
        return {}
    }
}

/**
 * The circle `did` chose last on this device.
 *
 * @param {Pick<Storage, 'getItem'>} storage
 * @param {string | undefined} did
 * @param {{ circles: { id: string }[] } | undefined} [circles] the identity's circles now: a
 *   choice of one that is gone counts as none
 * @returns {string | undefined} its id, '' for the whole card, undefined when none was chosen
 */
export function activeCircleOf(storage, did, circles) {
    if (!did) return undefined
    const id = allOf(storage)[did]
    if (typeof id !== 'string') return undefined
    if (id !== '' && circles && !circles.circles?.some((circle) => circle?.id === id)) return undefined
    return id
}

/**
 * The circle a new code is for: the one chosen last here, else the default from Settings.
 *
 * @param {Pick<Storage, 'getItem'>} storage
 * @param {string | undefined} did
 * @param {{ circles: { id: string }[], defaultCircle: string } | undefined} circles
 * @returns {string} a circle's id, or '' for the whole card
 */
export const circleForCode = (storage, did, circles) => activeCircleOf(storage, did, circles) ?? circles?.defaultCircle ?? ''

/**
 * Remembers `id` ('' the whole card) as the circle `did`'s codes are for on this device.
 *
 * @param {Pick<Storage, 'getItem' | 'setItem'>} storage
 * @param {string | undefined} did
 * @param {string} id
 */
export function keepActiveCircle(storage, did, id) {
    if (!did || typeof id !== 'string') return
    const all = allOf(storage)
    if (all[did] === id) return
    all[did] = id
    storage.setItem(ACTIVE_CIRCLE_KEY, JSON.stringify(all))
    activeCircleChanged.update((n) => n + 1)
}
