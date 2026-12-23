import { describe, expect, it } from 'vitest'
import { get } from 'svelte/store'
import { DOCUMENTS, OPERATOR, TERMS_KEY, TERMS_VERSION, acceptTerms, documentOf, termsAcceptedIn, termsStore } from './legal.js'
import { documentText } from './texts.js'

function memory(initial = {}) {
    const map = new Map(Object.entries(initial))
    return { getItem: (key) => (map.has(key) ? map.get(key) : null), setItem: (key, value) => map.set(key, String(value)) }
}

describe('the terms of use, accepted on this device', () => {
    it('are not, until accepted, and then for this version', () => {
        const storage = memory()
        expect(termsAcceptedIn(storage)).toBe(false)
        acceptTerms(storage, new Date('2026-12-01T10:00:00Z'))
        expect(termsAcceptedIn(storage)).toBe(true)
        expect(JSON.parse(storage.getItem(TERMS_KEY))).toEqual({ version: TERMS_VERSION, at: '2026-12-01T10:00:00.000Z' })
    })

    it('are asked for again for a new version, and on anything broken', () => {
        expect(termsAcceptedIn(memory({ [TERMS_KEY]: JSON.stringify({ version: '2020-01-01' }) }))).toBe(false)
        expect(termsAcceptedIn(memory({ [TERMS_KEY]: 'not json' }))).toBe(false)
        expect(termsAcceptedIn(memory({ [TERMS_KEY]: 'null' }))).toBe(false)
    })

    it('tell the views when accepted', () => {
        const store = termsStore(memory())
        expect(get(store)).toBe(false)
        store.accept()
        expect(get(store)).toBe(true)
    })
})

describe('the legal texts', () => {
    it('are at #/legal/<id>, and nothing else is', () => {
        expect(documentOf('/legal', 'terms')).toBe('terms')
        expect(documentOf('/legal', 'privacy')).toBe('privacy')
        expect(documentOf('/legal', 'imprint')).toBe('imprint')
        expect(documentOf('/legal', 'other')).toBeUndefined()
        expect(documentOf('/legal', undefined)).toBeUndefined()
        expect(documentOf('/contacts', 'terms')).toBeUndefined()
    })

    it('exist in German and English, with the same sections', () => {
        for (const id of DOCUMENTS) {
            const de = documentText(id, 'de')
            const en = documentText(id, 'en')
            expect(de.title).not.toBe(en.title)
            expect(de.sections.length).toBe(en.sections.length)
            for (const text of [de, en]) {
                for (const section of text.sections) {
                    expect(section.heading).toBeTruthy()
                    expect(section.body.length).toBeGreaterThan(0)
                }
            }
        }
    })

    it('name whoever offers deContact, in the imprint and the privacy policy', () => {
        for (const language of ['de', 'en']) {
            for (const id of ['imprint', 'privacy']) {
                const all = JSON.stringify(documentText(id, language))
                expect(all).toContain(OPERATOR.name)
                expect(all).toContain(OPERATOR.street)
                expect(all).toContain(OPERATOR.place)
                expect(all).toContain(OPERATOR.email)
            }
        }
    })

    it('name every outside service the app talks to', () => {
        const privacy = JSON.stringify(documentText('privacy', 'de'))
        for (const host of ['GitHub', 'api.aleph.im', 'api2.aleph.im', 'api3.aleph.im', 'stun.l.google.com', 'global.stun.twilio.com', 'Le Space UG']) expect(privacy).toContain(host)
    })
})
