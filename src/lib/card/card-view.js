import { writable } from 'svelte/store'

/**
 * How a card is shown where its photo and name would stand over its business card (the
 * invitation, My business card): 'card', the business card alone, or 'profile', the photo,
 * the name and the details. One or the other, never both: both at once said everything twice.
 * CardViewSwitch.svelte switches; the choice stays on this device.
 */
export const CARD_VIEWS = ['card', 'profile']
export const CARD_VIEW_KEY = 'decontact.card-view.v1'

/** @param {unknown} value */
export const cardViewOf = (value) => (CARD_VIEWS.includes(/** @type {string} */ (value)) ? /** @type {'card' | 'profile'} */ (value) : 'card')

/** @param {Pick<Storage, 'getItem' | 'setItem'> | undefined} storage */
export function createCardView(storage) {
    let first = 'card'
    try {
        first = cardViewOf(storage?.getItem(CARD_VIEW_KEY))
    } catch {
        // no storage (a private window may refuse it): the card
    }
    const view = writable(first)
    view.subscribe((value) => {
        try {
            storage?.setItem(CARD_VIEW_KEY, value)
        } catch {
            // not kept: the choice holds until the page closes
        }
    })
    return view
}

export const cardView = createCardView(typeof localStorage === 'undefined' ? undefined : localStorage)
