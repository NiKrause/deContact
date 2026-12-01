import { describe, expect, it } from 'vitest'
import { PENDING_MERGES_KEY, createPendingMerges } from './pending-merges.js'

function memory(initial = {}) {
    const map = new Map(Object.entries(initial))
    return { getItem: (key) => (map.has(key) ? map.get(key) : null), setItem: (key, value) => map.set(key, String(value)) }
}

describe('a merge chosen in the request dialog', () => {
    it('waits until the card of the new DID is here', () => {
        const merges = createPendingMerges(memory())
        merges.note('did:new', 'did:old')
        expect(merges.waitsFor('did:new')).toBe(true)
        expect(merges.due(() => false)).toEqual([])
        expect(merges.waitsFor('did:new')).toBe(true)
        expect(merges.due((did) => did === 'did:new')).toEqual([{ keep: 'did:new', drop: 'did:old' }])
        // once: the merge is off the list
        expect(merges.due(() => true)).toEqual([])
    })

    it('outlives a reload', () => {
        const storage = memory()
        createPendingMerges(storage).note('did:new', 'did:old')
        expect(createPendingMerges(storage).due(() => true)).toEqual([{ keep: 'did:new', drop: 'did:old' }])
    })

    it('can be called off, and takes nothing that is no merge', () => {
        const merges = createPendingMerges(memory())
        merges.note('did:new', 'did:old')
        merges.forget('did:new')
        expect(merges.due(() => true)).toEqual([])
        merges.note('did:same', 'did:same')
        merges.note('', 'did:old')
        expect(merges.due(() => true)).toEqual([])
    })

    it('reads anything broken as no merge', () => {
        for (const stored of ['not json', '[]', 'null', '{"did:new": 5}']) {
            expect(createPendingMerges(memory({ [PENDING_MERGES_KEY]: stored })).due(() => true)).toEqual([])
        }
    })
})
