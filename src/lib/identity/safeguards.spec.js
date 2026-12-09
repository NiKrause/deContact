import { describe, expect, it } from 'vitest'
import { SAFEGUARDS_KEY, dismissSafeguards, dismissedSafeguards, offerSafeguards } from './safeguards.js'

function memory(initial = {}) {
    const map = new Map(Object.entries(initial))
    return { getItem: (key) => (map.has(key) ? map.get(key) : null), setItem: (key, value) => map.set(key, String(value)) }
}

const passkey = { words: false }
const words = { words: true }

describe('recovery words and a second passkey', () => {
    it('are not offered on the way in: before the second contact, or while the address book is in this tab only', () => {
        expect(offerSafeguards({ contacts: 0, slots: [passkey] })).toBe(false)
        expect(offerSafeguards({ contacts: 1, slots: [passkey] })).toBe(false)
        expect(offerSafeguards({ temporary: true, contacts: 3, slots: [] })).toBe(false)
    })

    it('are offered with the second contact', () => {
        expect(offerSafeguards({ contacts: 2, slots: [passkey] })).toBe(true)
    })

    it('are not offered once there is another way back in', () => {
        expect(offerSafeguards({ contacts: 5, slots: [passkey, words] })).toBe(false)
        expect(offerSafeguards({ contacts: 5, slots: [passkey, passkey] })).toBe(false)
    })

    it('put away, come back with the third and the fourth contact, and then stay in Settings', () => {
        const storage = memory()
        let dismissed = dismissSafeguards(2, storage)
        expect(offerSafeguards({ contacts: 2, slots: [passkey], dismissed })).toBe(false)
        expect(offerSafeguards({ contacts: 3, slots: [passkey], dismissed })).toBe(true)
        dismissed = dismissSafeguards(3, storage)
        expect(offerSafeguards({ contacts: 4, slots: [passkey], dismissed })).toBe(true)
        dismissed = dismissSafeguards(4, storage)
        expect(dismissed).toEqual({ contacts: 4, times: 3 })
        expect(offerSafeguards({ contacts: 9, slots: [passkey], dismissed })).toBe(false)
    })

    it('"Later" survives a reload, and a broken record counts as none', () => {
        const storage = memory()
        dismissSafeguards(2, storage)
        expect(dismissedSafeguards(storage)).toEqual({ contacts: 2, times: 1 })
        expect(dismissedSafeguards(memory({ [SAFEGUARDS_KEY]: 'not json' }))).toBeUndefined()
        expect(dismissedSafeguards(memory({ [SAFEGUARDS_KEY]: '{"contacts":"2"}' }))).toBeUndefined()
        expect(dismissSafeguards(3, undefined)).toEqual({ contacts: 3, times: 1 })
    })
})
