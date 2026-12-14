import { describe, expect, it } from 'vitest'
import { mergeOwnCard } from './merge-own-card.js'

const studio = { id: 'studio', name: 'Studio', organization: 'Studio' }
const club = { id: 'club', name: 'Club', organization: 'Club' }
const shop = { id: 'shop', name: 'Shop', organization: 'Shop' }
const base = { _id: 'me', own: true, firstName: 'Ada', lastName: 'Lovelace', title: 'Engineer', businessCards: [studio, club], updatedAt: 1 }

describe('the form saved over our own card that changed elsewhere meanwhile', () => {
    it('keeps a business card that was added elsewhere', () => {
        const now = { ...base, businessCards: [studio, club, shop], updatedAt: 2 }
        const ours = { ...base, title: 'Chief engineer' }
        const { card, kept } = mergeOwnCard(base, ours, now)
        expect(card.title).toBe('Chief engineer')
        expect(card.businessCards.map((it) => it.id)).toEqual(['studio', 'club', 'shop'])
        expect(card.updatedAt).toBe(2)
        expect(kept).toEqual(['businessCards.shop'])
    })

    it('takes a field changed elsewhere that the form left as it was', () => {
        const now = { ...base, lastName: 'King', updatedAt: 2 }
        const ours = { ...base, title: 'Chief engineer' }
        const { card, kept } = mergeOwnCard(base, ours, now)
        expect(card).toMatchObject({ lastName: 'King', title: 'Chief engineer' })
        expect(kept).toEqual(['lastName'])
    })

    it('the form wins on a field both changed', () => {
        const now = { ...base, title: 'Writer' }
        const ours = { ...base, title: 'Chief engineer' }
        expect(mergeOwnCard(base, ours, now).card.title).toBe('Chief engineer')
    })

    it('a business card removed in the form stays away; one removed elsewhere too, unless the form changed it', () => {
        const now = { ...base, businessCards: [studio] }
        expect(mergeOwnCard(base, { ...base, businessCards: [club] }, now).card.businessCards).toBeUndefined()
        const changed = { ...club, name: 'Rowing club' }
        expect(mergeOwnCard(base, { ...base, businessCards: [studio, changed] }, now).card.businessCards).toEqual([studio, changed])
    })

    it('a business card changed elsewhere and left as it was in the form is taken as it is now', () => {
        const renamed = { ...studio, name: 'Atelier' }
        const now = { ...base, businessCards: [renamed, club] }
        const { card, kept } = mergeOwnCard(base, { ...base }, now)
        expect(card.businessCards).toEqual([renamed, club])
        expect(kept).toEqual(['businessCards.studio'])
    })

    it('the lists the app keeps by itself are taken as they are now, and not named', () => {
        const now = { ...base, devices: [{ peer: 'p', seenAt: 3 }], relays: [{ id: 'r', addresses: [] }], updatedAt: 3 }
        const { card, kept } = mergeOwnCard(base, { ...base, title: 'Chief engineer' }, now)
        expect(card.devices).toEqual(now.devices)
        expect(card.relays).toEqual(now.relays)
        expect(kept).toEqual([])
    })

    it('a field emptied in the form stays empty, the order of keys says nothing', () => {
        const ours = { ...base }
        delete ours.title
        const now = Object.fromEntries(Object.entries(base).reverse())
        const { card, kept } = mergeOwnCard(base, ours, now)
        expect('title' in card).toBe(false)
        expect(kept).toEqual([])
    })
})
