import { describe, expect, it } from 'vitest'
import { encodeProviderLink, wrapInLink } from '@le-space/ucep'
import { MAX_APPS, NO_CIRCLE, appFromInput, appLabelOf, appLinkOf, appsFor, appsOf, ownAppsOf, withApp, withAudience, withoutApp } from './card-apps.js'
import { circlesOf, DEFAULT_CIRCLES } from './circles.js'

// made-up peers, as the spec's examples have them (extensions/contacts.md, "Apps on a card")
const PEER = '12D3KooWNwxuvbxdgRfVHKgGBXjfEc6VMVT2pKZoKzsqAvNT5jie'
const RELAY = '12D3KooWRRTABGpNfhK6AsTtgKunE3UDqZD4wTt7S7kheKr3kXtL'
const ADDR = `/dns4/relay.example.org/tcp/443/wss/p2p/${RELAY}/p2p-circuit`
const linkOf = (ext = 'invoice', { addrs = [] } = {}) => encodeProviderLink({ peerId: PEER, addrs, extensionIds: [].concat(ext) })
const INVOICES = { link: linkOf('invoice', { addrs: [ADDR] }), label: 'Invoices' }
const CALENDAR = { link: linkOf('calendar'), label: 'Calendar' }

describe('a provider link on a card', () => {
    it('is the web+ucep:peer form with a PeerId and at least one extension', () => {
        expect(appLinkOf(INVOICES.link)).toEqual({ peerId: PEER, addrs: [ADDR], extensionIds: ['invoice'] })
        expect(appLinkOf(linkOf(['invoice', 'sheet', 'invoice']))).toMatchObject({ extensionIds: ['invoice', 'sheet'] })
    })
    it('is nothing else: no other scheme, no wrapping, no secret, no bare PeerId', () => {
        for (const [why, link] of [
            ['wrapped in an https link', wrapInLink('https://app.example.com/', INVOICES.link)],
            ['an invitation, which grants pairing', 'web+ucep:pair?v=1&peer=' + PEER],
            ['a bare PeerId', PEER],
            ['no extension', encodeProviderLink({ peerId: PEER })],
            ['an extension that is no extension id', `web+ucep:peer?v=1&peer=${PEER}&ext=Invoice`],
            ['an extension that is empty', `web+ucep:peer?v=1&peer=${PEER}&ext=`],
            ['a PeerId that is none', 'web+ucep:peer?v=1&peer=12D3KooWnothing&ext=invoice'],
            ['another version', `web+ucep:peer?v=2&peer=${PEER}&ext=invoice`],
            ['an address that is none', `web+ucep:peer?v=1&peer=${PEER}&addr=nowhere&ext=invoice`],
            ['a space', `${INVOICES.link} `],
            ['a letter outside ASCII', `${INVOICES.link}&ext=café`],
            ['a line break', `${INVOICES.link}\n`],
            ['longer than 1000 characters', linkOf('invoice', { addrs: Array.from({ length: 12 }, () => ADDR) })],
            ['no string', { link: INVOICES.link }],
            ['nothing', undefined]
        ]) {
            expect(appLinkOf(link), why).toBe(undefined)
        }
        // the long one is long, and valid but for its length
        expect(linkOf('invoice', { addrs: Array.from({ length: 12 }, () => ADDR) }).length).toBeGreaterThan(1000)
    })
})

describe("an app's name on a card", () => {
    it('is 1 to 60 characters, trimmed, in NFC, without control characters', () => {
        expect(appLabelOf('  Invoices ')).toBe('Invoices')
        expect(appLabelOf('Cafe\u0301 bills')).toBe('Café bills')
        expect(appLabelOf('é'.repeat(60))).toBe('é'.repeat(60))
        // 60 characters that take two UTF-16 units each are 60 still
        expect(appLabelOf('𝒜'.repeat(60))).toBe('𝒜'.repeat(60))
        for (const label of ['', '   ', 'x'.repeat(61), 'In\u0000voices', 'two\nlines', 'a\u2028b', 5, null, undefined]) expect(appLabelOf(label)).toBe('')
    })
})

describe('the apps a card shows, checked as read', () => {
    it('keeps the entries that keep to the rules, in their order, with what the link says', () => {
        expect(appsOf([INVOICES, CALENDAR])).toEqual([
            { ...INVOICES, peerId: PEER, extensionIds: ['invoice'] },
            { ...CALENDAR, peerId: PEER, extensionIds: ['calendar'] }
        ])
    })
    it('leaves out an entry that breaks a rule, without an error, and a link that came before', () => {
        const apps = [
            { link: 'https://example.org/app', label: 'A web page' },
            { link: INVOICES.link, label: '' },
            { link: INVOICES.link },
            'web+ucep:peer?…',
            null,
            INVOICES,
            { ...INVOICES, label: 'The same again' },
            { ...CALENDAR, label: ' Calendar ', more: 'ignored' }
        ]
        expect(appsOf(apps).map(({ link, label }) => ({ link, label }))).toEqual([INVOICES, CALENDAR])
    })
    it('reads the first eight entries, no more', () => {
        const nine = Array.from({ length: MAX_APPS + 1 }, (_, i) => ({ link: linkOf(`ext-${i}`), label: `App ${i}` }))
        expect(appsOf(nine).map((it) => it.label)).toEqual(nine.slice(0, MAX_APPS).map((it) => it.label))
        // a bad entry among the first eight is not made up for by the ninth
        expect(appsOf([{ link: 'nothing', label: 'x' }, ...nine.slice(0, MAX_APPS)]).length).toBe(MAX_APPS - 1)
    })
    it('is nothing for a card without apps, or with something else there', () => {
        for (const apps of [undefined, null, 'apps', {}, 7]) expect(appsOf(apps)).toEqual([])
    })
})

describe('our own apps, with the circles', () => {
    const circleIds = DEFAULT_CIRCLES.circles.map((it) => it.id)
    it('are kept in the circles document, each with the circles that see it', () => {
        const doc = { ...structuredClone(DEFAULT_CIRCLES), apps: [{ ...INVOICES, to: ['business', NO_CIRCLE] }, { ...CALENDAR, to: [] }] }
        expect(circlesOf(doc).apps).toEqual([
            { ...INVOICES, to: [NO_CIRCLE, 'business'] },
            { ...CALENDAR, to: [] }
        ])
    })
    it('a document without apps has none: its shape is as before', () => {
        expect(circlesOf(structuredClone(DEFAULT_CIRCLES))).toEqual(DEFAULT_CIRCLES)
        expect(circlesOf({ ...structuredClone(DEFAULT_CIRCLES), apps: [{ link: 'nothing', label: 'x', to: ['family'] }] })).toEqual(DEFAULT_CIRCLES)
    })
    it('a circle we no longer have is dropped from an app, and what is no app is left out', () => {
        expect(ownAppsOf([{ ...INVOICES, to: ['family', 'gone', 7] }, { link: 'nothing', label: 'x', to: ['family'] }, { ...CALENDAR, to: 'family' }], circleIds)).toEqual([
            { ...INVOICES, to: ['family'] },
            { ...CALENDAR, to: [] }
        ])
    })
    it('a contact gets the apps shown to their circle, as link and label alone', () => {
        const circles = circlesOf({ ...structuredClone(DEFAULT_CIRCLES), apps: [{ ...INVOICES, to: ['business'] }, { ...CALENDAR, to: ['business', 'family', NO_CIRCLE] }] })
        expect(appsFor(circles, 'business')).toEqual([INVOICES, CALENDAR])
        expect(appsFor(circles, 'family')).toEqual([CALENDAR])
        expect(appsFor(circles, 'friends')).toEqual([])
    })
    it('a contact in no circle gets an app only when that was chosen; a circle that is gone gets none', () => {
        const circles = circlesOf({ ...structuredClone(DEFAULT_CIRCLES), apps: [{ ...INVOICES, to: ['business', 'family', 'friends', 'acquaintances'] }, { ...CALENDAR, to: [NO_CIRCLE] }] })
        expect(appsFor(circles, undefined)).toEqual([CALENDAR])
        expect(appsFor(circles, '')).toEqual([CALENDAR])
        expect(appsFor(circles, 'gone')).toEqual([])
        expect(appsFor(undefined, 'business')).toEqual([])
        expect(appsFor(circlesOf(undefined), undefined)).toEqual([])
    })
})

describe('adding an app by its link', () => {
    it('takes the link an app shows to be shared, as it is or wrapped in an https link, and a name', () => {
        expect(appFromInput(` ${INVOICES.link} `, ' Invoices ')).toEqual({ ok: true, app: INVOICES })
        expect(appFromInput(wrapInLink('https://app.example.com/', CALENDAR.link), 'Calendar')).toEqual({ ok: true, app: CALENDAR })
    })
    it('refuses an invitation: it grants pairing and must not go onto a card', () => {
        const invitation = `web+ucep:pair?v=1&peer=${PEER}&ext=invoice&secret=abc`
        expect(appFromInput(invitation, 'Invoices')).toEqual({ ok: false, problem: 'invitation' })
        expect(appFromInput(wrapInLink('https://app.example.com/', invitation), 'Invoices')).toEqual({ ok: false, problem: 'invitation' })
    })
    it('says what is wrong otherwise', () => {
        expect(appFromInput(PEER, 'Invoices')).toEqual({ ok: false, problem: 'extension' })
        expect(appFromInput(`/dns4/relay.example.org/tcp/443/wss/p2p/${RELAY}/p2p-circuit/p2p/${PEER}`, 'Invoices')).toEqual({ ok: false, problem: 'extension' })
        for (const input of ['', '   ', 'https://example.org/', 'web+ucep:peer?v=1&peer=nobody&ext=invoice', undefined]) expect(appFromInput(input, 'Invoices')).toEqual({ ok: false, problem: 'link' })
        expect(appFromInput(`web+ucep:peer?v=1&peer=${PEER}&ext=Invoice`, 'Invoices')).toEqual({ ok: false, problem: 'link' })
        expect(appFromInput(INVOICES.link, '  ')).toEqual({ ok: false, problem: 'label' })
        expect(appFromInput(INVOICES.link, 'x'.repeat(61))).toEqual({ ok: false, problem: 'label' })
    })
    it('joins the list, shown to nobody yet; a link once; eight at most', () => {
        const one = withApp([], INVOICES)
        expect(one).toEqual({ ok: true, apps: [{ ...INVOICES, to: [] }] })
        expect(withApp(one.apps, { ...INVOICES, label: 'Again' })).toEqual({ ok: false, problem: 'known' })
        const eight = Array.from({ length: MAX_APPS }, (_, i) => ({ link: linkOf(`ext-${i}`), label: `App ${i}`, to: [] }))
        expect(withApp(eight, CALENDAR)).toEqual({ ok: false, problem: 'full' })
    })
    it('is shown to a circle, or no longer, and removed', () => {
        let apps = withApp([], INVOICES).apps
        apps = withAudience(apps, INVOICES.link, 'business', true)
        apps = withAudience(apps, INVOICES.link, 'business', true)
        apps = withAudience(apps, INVOICES.link, NO_CIRCLE, true)
        expect(apps).toEqual([{ ...INVOICES, to: ['business', NO_CIRCLE] }])
        expect(withAudience(apps, INVOICES.link, 'business', false)).toEqual([{ ...INVOICES, to: [NO_CIRCLE] }])
        expect(withAudience(apps, CALENDAR.link, 'business', true)).toEqual(apps)
        expect(withoutApp(apps, INVOICES.link)).toEqual([])
    })
})
