import { describe, expect, it } from 'vitest'
import deContact from '../../instances/decontact.json'
import p2pKontakt from '../../instances/p2p-kontakt.json'
import leSpaceKontakte from '../../instances/le-space-kontakte.json'
import known from '../../instances/known.json'
import { branded, instanceOf, invitationIn, webauthnFile } from './instance-config.js'
import { documentText } from './legal/texts.js'
import { webManifest } from './web-manifest.js'

/** an instance run by a company: its imprint names a representative and the register */
const company = {
    name: 'Example Contacts',
    url: 'https://contacts.example.org/',
    hosting: 'aleph',
    operator: {
        kind: 'company',
        name: 'Example GmbH',
        street: 'Example Street 1',
        place: '12345 Example Town',
        country: { de: 'Deutschland', en: 'Germany' },
        email: 'hello@example.org',
        representative: 'Erika Example',
        register: 'HRB 12345',
        registerCourt: 'Amtsgericht Example',
        vatId: 'DE123456789'
    }
}

describe('an instance', () => {
    it('starts relays only where its settings name a deployer: Le Space Kontakte, not deContact or P2P-Kontakt', () => {
        expect(instanceOf(deContact).relayStart).toBeNull()
        expect(instanceOf(p2pKontakt).relayStart).toBeNull()
        expect(instanceOf(leSpaceKontakte).relayStart).toEqual({ deployer: '0x2bd014B41FEa490320187b5FAdf413dab88f7628', vmName: 'orbitdb-relay' })
        // the VM's name may be left out
        expect(instanceOf({ ...deContact, relayStart: { deployer: '0x' + 'ab'.repeat(20) } }).relayStart).toEqual({ deployer: '0x' + 'ab'.repeat(20), vmName: 'orbitdb-relay' })
        expect(() => instanceOf({ ...deContact, relayStart: { deployer: 'me' } })).toThrow('relayStart.deployer me is no 0x address')
        expect(() => instanceOf({ ...deContact, relayStart: { deployer: '0x' + 'ab'.repeat(20), vmName: 'Not A Name' } })).toThrow('relayStart.vmName Not A Name is no VM name')
        expect(() => instanceOf({ ...deContact, relayStart: 'yes' })).toThrow('relayStart is no object')
    })
    it('is deContact at GitHub Pages unless told otherwise', () => {
        const it = instanceOf(deContact, known)
        expect(it.name).toBe('deContact')
        expect(it.url).toBe('https://nikrause.github.io/deContact/')
        expect(it.basePath).toBe('/deContact')
        expect(it.hosting).toBe('github-pages')
        expect(it.operator.kind).toBe('person')
    })

    it('at the root of its own domain has no base path', () => {
        const it = instanceOf(p2pKontakt, known)
        expect(it.name).toBe('P2P-Kontakt')
        expect(it.basePath).toBe('')
        expect(it.hosting).toBe('aleph')
    })

    it('knows the other instances, itself left out', () => {
        expect(instanceOf(deContact, known).others.map((other) => other.name)).toEqual(['P2P-Kontakt', 'Le Space Kontakte'])
        expect(instanceOf(p2pKontakt, known).others.map((other) => other.name)).toEqual(['deContact', 'Le Space Kontakte'])
        expect(instanceOf(deContact).others).toEqual([])
    })

    it('known.json names every instance in instances/, by its own name and address', () => {
        for (const instance of [deContact, p2pKontakt, leSpaceKontakte])
            expect(known).toContainEqual({ name: instance.name, url: instance.url })
    })

    it('takes the short name and colours, or the name and dark grey', () => {
        const it = instanceOf({ ...deContact, shortName: 'dC', colors: { theme: '#112233' } })
        expect(it.shortName).toBe('dC')
        expect(it.colors).toEqual({ theme: '#112233', background: '#262626' })
        expect(instanceOf(deContact).colors).toEqual({ theme: '#262626', background: '#262626' })
    })

    it('names every setting that is missing or wrong, at once', () => {
        let error
        try {
            instanceOf({ name: '', url: 'http://example.org/app', hosting: 'ftp', colors: { theme: 'red' }, operator: { kind: 'club' } })
        } catch (thrown) {
            error = thrown.message
        }
        for (const part of ['name is missing', 'is not https', 'does not end with /', 'hosting is ftp', 'colors.theme red', 'operator.kind is club', 'operator.street is missing', 'operator.country.en is missing'])
            expect(error).toContain(part)
    })

    it('makes its passkeys for its own address, or for the passkey domain it shares', () => {
        // each of the three is on its own: one operator, one passkey domain
        expect(instanceOf(deContact).passkeyDomain).toBe('nikrause.github.io')
        expect(instanceOf({ ...p2pKontakt, passkeyDomain: undefined }).passkeyDomain).toBe('kontakt.nicokrause.com')
        expect(instanceOf(p2pKontakt).passkeyDomain).toBe('kontakt.nicokrause.com')
        expect(instanceOf(leSpaceKontakte).passkeyDomain).toBe('kontakte.le-space.de')
        // none of them names a passkey domain it had before
        expect(instanceOf(leSpaceKontakte).formerPasskeyDomains).toEqual([])
        expect(instanceOf(deContact).formerPasskeyDomains).toEqual([])
        // an instance may still share another one's
        expect(instanceOf({ ...leSpaceKontakte, passkeyDomain: 'kontakt.nicokrause.com', passkeyDomainOperator: 'Nico Krause, Lichtenberg 44, 84307 Eggenfelden' }).passkeyDomain).toBe('kontakt.nicokrause.com')
        expect(instanceOf(p2pKontakt).formerPasskeyDomains).toEqual([])
        expect(instanceOf({ ...p2pKontakt, formerPasskeyDomains: ['old.example.org'], passkeyDomainOperator: 'Erika Example, Example Town' }).formerPasskeyDomains).toEqual(['old.example.org'])
        expect(() => instanceOf({ ...p2pKontakt, passkeyDomain: 'https://nikrause.github.io/' })).toThrow(/passkey domain https/)
        expect(() => instanceOf({ ...p2pKontakt, formerPasskeyDomains: 'old.example.org' })).toThrow(/passkey domain null/)
    })

    it("the passkey domain's own instance serves the others in /.well-known/webauthn", () => {
        // P2P-Kontakt shares its passkey domain with nobody: it serves no list
        expect(webauthnFile(instanceOf(p2pKontakt))).toBeUndefined()
        expect(JSON.parse(webauthnFile(instanceOf({ ...p2pKontakt, relatedOrigins: ['https://kontakte.le-space.de'] })))).toEqual({
            origins: ['https://kontakte.le-space.de']
        })
        // every instance whose passkeys belong to the domain, or did and have yet to move, is
        // listed there, and no other: an origin is a whole host
        const domain = instanceOf(p2pKontakt).passkeyDomain
        const using = [deContact, leSpaceKontakte].map((raw) => instanceOf(raw)).filter((it) => [it.passkeyDomain, ...it.formerPasskeyDomains].includes(domain))
        expect([...instanceOf(p2pKontakt).relatedOrigins].sort()).toEqual(using.map((it) => new URL(it.url).origin).sort())
        expect(instanceOf(p2pKontakt).relatedOrigins).not.toContain('https://nikrause.github.io')
        expect(webauthnFile(instanceOf(deContact))).toBeUndefined()
        expect(webauthnFile(instanceOf(leSpaceKontakte))).toBeUndefined()
        expect(() => instanceOf({ ...p2pKontakt, relatedOrigins: ['https://example.org/app/'] })).toThrow(/no https origin/)
        expect(() => instanceOf({ ...p2pKontakt, relatedOrigins: ['http://example.org'] })).toThrow(/no https origin/)
        expect(() => instanceOf({ ...deContact, passkeyDomain: 'kontakt.nicokrause.com', passkeyDomainOperator: 'Nico Krause', relatedOrigins: ['https://example.org'] })).toThrow(/passkey domain's own instance/)
    })

    it('Le Space Kontakte is run by the Le Space UG, its imprint complete', () => {
        const it = instanceOf(leSpaceKontakte, known)
        expect(it.name).toBe('Le Space Kontakte')
        expect(it.url).toBe('https://kontakte.le-space.de/')
        expect(it.operator).toMatchObject({ kind: 'company', register: 'HRB 25885', registerCourt: 'Amtsgericht Leipzig' })
        expect(it.source).toBe('https://github.com/Le-Space/kontakte')
    })

    it('run by a company names its representative and register', () => {
        expect(() => instanceOf({ ...company, operator: { ...company.operator, register: undefined } })).toThrow(/operator.register/)
        expect(instanceOf(company).operator.kind).toBe('company')
    })
})

describe('the texts of an instance', () => {
    it('say its name where deContact says deContact, through and through', () => {
        const catalogue = { app: 'deContact', nested: { list: ['Install deContact', 3], none: null } }
        expect(branded(catalogue, 'P2P-Kontakt')).toEqual({ app: 'P2P-Kontakt', nested: { list: ['Install P2P-Kontakt', 3], none: null } })
        expect(branded(catalogue, 'deContact')).toBe(catalogue)
    })

    it('give its web app manifest its name and colours', () => {
        const it = instanceOf({ ...p2pKontakt, colors: { theme: '#123456', background: '#654321' } })
        const manifest = webManifest('de', { root: '/', instance: it })
        expect(manifest.name).toBe('P2P-Kontakt')
        expect(manifest.theme_color).toBe('#123456')
        expect(manifest.background_color).toBe('#654321')
    })
})

describe('the legal texts of an instance', () => {
    const all = (instance, id, language) => JSON.stringify(documentText(id, language, instance))

    it('name its operator and its address, and say the software is deContact', () => {
        const it = instanceOf(p2pKontakt, known)
        for (const language of ['de', 'en']) {
            expect(all(it, 'privacy', language)).toContain('kontakt.nicokrause.com')
            expect(all(it, 'imprint', language)).toContain(it.operator.name)
            expect(all(it, 'terms', language)).toContain('P2P-Kontakt')
            expect(all(it, 'terms', language)).toContain('deContact')
        }
    })

    it('of an instance on Aleph say where it is served from, not GitHub Pages', () => {
        const privacy = all(instanceOf({ ...p2pKontakt, passkeyDomain: undefined }), 'privacy', 'de')
        expect(privacy).toContain('ipfs.public.aleph.sh')
        expect(privacy).not.toContain('GitHub Pages')
        expect(all(instanceOf(deContact), 'privacy', 'de')).toContain('GitHub Pages')
    })

    it('of an instance that starts relays say what starting one does and whom it asks, and only there', () => {
        for (const language of ['de', 'en']) {
            const starts = all(instanceOf(leSpaceKontakte, known), 'privacy', language)
            // every outside service the start talks to, the rate for the euros among them
            for (const host of ['api.aleph.im', 'api.frankfurter.dev', 'scheduler.api.aleph.cloud', 'crns-list.aleph.sh', 'MetaMask']) expect(starts, host).toContain(host)
            // what becomes public, and who answers for the relay
            expect(starts).toMatch(language === 'de' ? /öffentlich und dauerhaft lesbar/ : /public there and stays readable/)
            expect(starts).toMatch(language === 'de' ? /du bist sein Betreiber/ : /you are its operator/)
            expect(starts).toContain(leSpaceKontakte.name)
            for (const without of [deContact, p2pKontakt]) {
                const privacy = all(instanceOf(without, known), 'privacy', language)
                for (const word of ['api.frankfurter.dev', 'MetaMask', 'scheduler.api.aleph.cloud']) expect(privacy, word).not.toContain(word)
            }
        }
    })

    it('say where the passkeys belong when they are shared with other instances, and only then', () => {
        const shared = { passkeyDomain: 'kontakt.nicokrause.com', passkeyDomainOperator: 'Nico Krause, Lichtenberg 44, 84307 Eggenfelden', formerPasskeyDomains: [] }
        for (const language of ['de', 'en']) {
            for (const sharing of [{ ...leSpaceKontakte, ...shared }, { ...deContact, ...shared }]) {
                const privacy = all(instanceOf(sharing), 'privacy', language)
                expect(privacy).toContain('kontakt.nicokrause.com')
                expect(privacy).toContain('Nico Krause, Lichtenberg 44')
            }
            const onGitHub = all(instanceOf({ ...p2pKontakt, passkeyDomain: 'nikrause.github.io', relatedOrigins: [] }), 'privacy', language)
            expect(onGitHub).toContain('GitHub Pages')
        }
        // the passkey domain's own instance, and one without a shared domain, say nothing of it
        expect(all(instanceOf(p2pKontakt), 'privacy', 'en')).not.toContain('Passkeys of this app belong to')
        expect(all(instanceOf(deContact), 'privacy', 'en')).not.toContain('Passkeys of this app belong to')
        for (const raw of [deContact, leSpaceKontakte]) expect(all(instanceOf(raw), 'privacy', 'en')).not.toContain('kontakt.nicokrause.com')
        expect(() => instanceOf({ ...leSpaceKontakte, ...shared, passkeyDomainOperator: undefined })).toThrow(/passkeyDomainOperator/)
        expect(() => instanceOf({ ...deContact, ...shared, passkeyDomainOperator: undefined })).toThrow(/passkeyDomainOperator/)
    })

    it('say where passkeys belonged before, and who serves that domain, while they have yet to move', () => {
        const moving = { ...leSpaceKontakte, formerPasskeyDomains: ['kontakt.nicokrause.com'], passkeyDomainOperator: 'Nico Krause, Lichtenberg 44, 84307 Eggenfelden' }
        const it = instanceOf(moving)
        for (const [language, before, own] of [['de', 'gehörten früher zu kontakt.nicokrause.com', 'einen Passkey für kontakte.le-space.de'], ['en', 'belonged to kontakt.nicokrause.com before', 'a passkey for kontakte.le-space.de']]) {
            const privacy = all(it, 'privacy', language)
            expect(privacy).toContain(before)
            expect(privacy).toContain(own)
            expect(privacy).toContain('Nico Krause, Lichtenberg 44')
        }
        expect(all(it, 'privacy', 'en')).not.toContain('Passkeys of this app belong to')
        // who serves a former domain at another address is named like the one of a shared domain
        expect(() => instanceOf({ ...moving, passkeyDomainOperator: undefined })).toThrow(/passkeyDomainOperator \(who serves kontakt.nicokrause.com\)/)
        // the page's own address as a former domain asks nobody else
        const moved = instanceOf({ ...p2pKontakt, formerPasskeyDomains: ['kontakt.nicokrause.com'] })
        expect(all(moved, 'privacy', 'en')).not.toContain('belonged to')
    })

    it('of a company name its representative, register and VAT id, and say nothing of a private person', () => {
        const it = instanceOf(company)
        for (const language of ['de', 'en']) {
            const imprint = all(it, 'imprint', language)
            for (const part of ['Example GmbH', 'Erika Example', 'HRB 12345', 'Amtsgericht Example', 'DE123456789']) expect(imprint).toContain(part)
        }
        expect(all(it, 'imprint', 'de')).not.toContain('privat')
        expect(all(instanceOf(deContact), 'imprint', 'de')).toContain('privat')
    })
})

describe('an invitation opened in another instance', () => {
    const other = { name: 'P2P-Kontakt', url: 'https://kontakt.nicokrause.com/' }
    const hash = '#/onboarding/did:key:z6Mkexample?token=abc'

    it('is the same invitation at the other address, on the page of the language', () => {
        expect(invitationIn(other, hash)).toBe(`https://kontakt.nicokrause.com/${hash}`)
        expect(invitationIn(other, hash, 'de/')).toBe(`https://kontakt.nicokrause.com/de/${hash}`)
        expect(invitationIn({ url: 'https://nikrause.github.io/deContact/' }, hash)).toBe(`https://nikrause.github.io/deContact/${hash}`)
    })

    it('is nothing for any other page', () => {
        expect(invitationIn(other, '#/contacts')).toBeNull()
        expect(invitationIn(other, '')).toBeNull()
        expect(invitationIn(other, undefined)).toBeNull()
    })
})
