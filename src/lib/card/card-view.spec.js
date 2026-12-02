import { get } from 'svelte/store'
import { describe, expect, it } from 'vitest'
import { CARD_VIEW_KEY, cardViewOf, createCardView } from './card-view.js'

const memory = (initial = {}) => {
    const map = new Map(Object.entries(initial))
    return { getItem: (key) => map.get(key) ?? null, setItem: (key, value) => map.set(key, String(value)), map }
}

describe('the card or the profile', () => {
    it('is the card at first, and anything unknown is the card', () => {
        expect(get(createCardView(memory()))).toBe('card')
        expect(cardViewOf('nonsense')).toBe('card')
        expect(cardViewOf('profile')).toBe('profile')
    })

    it('stays as chosen on this device', () => {
        const storage = memory()
        createCardView(storage).set('profile')
        expect(storage.map.get(CARD_VIEW_KEY)).toBe('profile')
        expect(get(createCardView(storage))).toBe('profile')
    })

    it('works without a storage that answers', () => {
        const refusing = { getItem: () => { throw new Error('no') }, setItem: () => { throw new Error('no') } }
        const view = createCardView(refusing)
        view.set('profile')
        expect(get(view)).toBe('profile')
    })
})
