import { describe, expect, it } from 'vitest'
import { PASSKEY_DOMAINS_KEY, coversHost, createDomainMemory, passkeyDomainsOf, refusedDomain } from './passkey-domains.js'

function memory(initial = {}) {
    const map = new Map(Object.entries(initial))
    return { getItem: (key) => (map.has(key) ? map.get(key) : null), setItem: (key, value) => map.set(key, String(value)) }
}

describe('the passkey domains of an instance', () => {
    it('are its own address, without a passkey domain of its own', () => {
        expect(passkeyDomainsOf({}, 'kontakt.nicokrause.com')).toEqual({ current: 'kontakt.nicokrause.com', former: [] })
    })

    it('are the shared one first, with its own address for passkeys made where the shared one is refused', () => {
        expect(passkeyDomainsOf({ passkeyDomain: 'nikrause.github.io' }, 'kontakt.nicokrause.com')).toEqual({
            current: 'nikrause.github.io',
            former: ['kontakt.nicokrause.com']
        })
        expect(passkeyDomainsOf({ passkeyDomain: 'nikrause.github.io' }, 'nikrause.github.io')).toEqual({ current: 'nikrause.github.io', former: [] })
    })

    it('after a move, name the former ones, each once', () => {
        const instance = { passkeyDomain: 'kontakt.nicokrause.com', formerPasskeyDomains: ['nikrause.github.io', 'nikrause.github.io'] }
        expect(passkeyDomainsOf(instance, 'kontakte.le-space.de')).toEqual({
            current: 'kontakt.nicokrause.com',
            former: ['nikrause.github.io', 'kontakte.le-space.de']
        })
    })

    it('cover the address itself and the addresses below a domain, nothing else', () => {
        expect(coversHost('nicokrause.com', 'kontakt.nicokrause.com')).toBe(true)
        expect(coversHost('kontakt.nicokrause.com', 'kontakt.nicokrause.com')).toBe(true)
        expect(coversHost('nikrause.github.io', 'kontakt.nicokrause.com')).toBe(false)
        expect(coversHost('krause.com', 'nicokrause.com')).toBe(false)
    })

    it('are refused by the browser with a SecurityError, also when the provider wraps it', () => {
        expect(refusedDomain(Object.assign(new Error('x'), { name: 'SecurityError' }))).toBe(true)
        expect(refusedDomain(new Error('WebAuthn error', { cause: Object.assign(new Error('y'), { name: 'SecurityError' }) }))).toBe(true)
        expect(refusedDomain(Object.assign(new Error('cancelled'), { name: 'NotAllowedError' }))).toBe(false)
        expect(refusedDomain(undefined)).toBe(false)
    })
})

describe('the domains of the passkeys this device knows', () => {
    const one = new Uint8Array([1, 2, 3, 250])
    const two = new Uint8Array([9, 9])

    it('are the page address for a passkey never noted: made before passkeys had a domain', () => {
        expect(createDomainMemory(memory(), 'nikrause.github.io').of(one)).toBe('nikrause.github.io')
    })

    it('are kept, each for its passkey', () => {
        const storage = memory()
        const domains = createDomainMemory(storage, 'kontakt.nicokrause.com')
        domains.remember(one, 'nikrause.github.io')
        domains.remember(two, 'kontakt.nicokrause.com')
        const again = createDomainMemory(storage, 'kontakt.nicokrause.com')
        expect(again.of(one)).toBe('nikrause.github.io')
        expect(again.of(two)).toBe('kontakt.nicokrause.com')
        expect(Object.keys(JSON.parse(storage.getItem(PASSKEY_DOMAINS_KEY)))).toEqual(['AQID-g', 'CQk'])
    })

    it('survive a broken or missing storage', () => {
        expect(createDomainMemory(memory({ [PASSKEY_DOMAINS_KEY]: 'not json' }), 'a.example').of(one)).toBe('a.example')
        expect(createDomainMemory(memory({ [PASSKEY_DOMAINS_KEY]: '[1]' }), 'a.example').of(one)).toBe('a.example')
        const none = createDomainMemory(undefined, 'a.example')
        none.remember(one, 'b.example')
        expect(none.of(one)).toBe('a.example')
    })
})
