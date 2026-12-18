import { describe, expect, it } from 'vitest'
import { moneyOf as controllersMoney } from '@le-space/ui'
import { DAYS_PER_MONTH, PARTS, addressesOf, amountText, costsOf, daysLeft, moneyOf, moneyText, partOf, runwayOf, stepOf } from './relay-start.js'
import { fakeMoney } from './relay-start-fake.js'

const RELAY = '12D3KooWAJSLehgfdX2ChjdSWpbYrhjgD7n5LmNR2DYYHUzAGYBe'
const INSTANCE = '2661cdad5c92b98889d4110ee8f1604e736dc84eb260f16292c269c73eebb847'

describe('starting a relay of one\'s own', () => {
    it('shows the step the person is at: connect, then the costs, then the start and how it ended', () => {
        const unconnected = { wallet: { connected: false } }
        const connected = { wallet: { connected: true } }
        expect(stepOf(null, { phase: 'idle' })).toBe('connect')
        expect(stepOf(unconnected, { phase: 'idle' })).toBe('connect')
        expect(stepOf(connected, { phase: 'idle' })).toBe('costs')
        expect(stepOf(unconnected, { phase: 'noWallet' })).toBe('noWallet')
        for (const phase of ['starting', 'done', 'failed']) expect(stepOf(connected, { phase })).toBe(phase)
    })

    it('reads the costs per day from the price per hour Aleph gives, and how many whole days the credits last', () => {
        // Aleph's price of tier 1 (1 compute unit) on 2026-12-15: 14250 credits an hour
        const costs = costsOf({ pricingSummary: { requiredCredits: 14250, availableCredits: 914128, vcpus: 1, memoryMiB: 2048 } })
        expect(costs).toEqual({ perDay: 342000, balance: 914128, days: 2, vcpus: 1, memoryGiB: 2, enough: true })
        // less than a day's credits: not enough to start
        expect(costsOf({ pricingSummary: { requiredCredits: 14250, availableCredits: 300000 } })).toMatchObject({ days: 0, enough: false })
        // not read yet: nothing is claimed
        expect(costsOf({ pricingSummary: { requiredCredits: null, availableCredits: null } })).toMatchObject({ perDay: null, balance: null, days: null, enough: false })
        expect(costsOf(null)).toMatchObject({ perDay: null, days: null, enough: false })
    })

    describe('the costs in money (#320)', () => {
        const PRICING = 'https://api.aleph.im/api/v0/aggregates/0xFba561a84A537fCaa567bb7A2257e7142701ae2A.json?keys=pricing'
        const RATE = { eurPerUsd: 0.85, date: '2026-12-17', source: 'https://api.frankfurter.dev/v1/latest?base=USD&symbols=EUR' }
        // Aleph's price of one compute unit, 14250 credits an hour, and the credits of an account
        const withRate = { pricingSummary: { money: controllersMoney(14250, 3_428_026, RATE, PRICING) } }
        const withoutRate = { pricingSummary: { money: controllersMoney(14250, 3_428_026, null, PRICING) } }

        it('says a day, 30 days and the credits in dollars and euros, from what relay-button\'s controller gives', () => {
            const money = moneyOf(withRate)
            expect(DAYS_PER_MONTH).toBe(30)
            expect(money.perDay?.usd).toBeCloseTo(0.342, 10)
            expect(money.perDay?.eur).toBeCloseTo(0.2907, 10)
            expect(money.perMonth?.usd).toBeCloseTo(10.26, 10)
            expect(money.perMonth?.eur).toBeCloseTo(8.721, 10)
            expect(money.balance?.usd).toBeCloseTo(3.428026, 10)
            expect(money.balance?.eur).toBeCloseTo(2.9138221, 10)
            expect(money.rate).toEqual(RATE)
        })

        it('names where each figure is from: the ratio in Aleph\'s command-line tool, Aleph\'s pricing, the rate', () => {
            const money = moneyOf(withRate)
            expect(money.creditsPerUsd).toBe(1_000_000)
            expect(money.creditsPerUsdSource).toMatch(/^https:\/\/github\.com\/aleph-im\/aleph-rs\/blob\/[0-9a-f]{40}\/.+account\.rs#L\d+/)
            expect(money.pricingSource).toBe(PRICING)
            expect(money.rate?.source).toBe(RATE.source)
        })

        it('shows dollars only without a euro rate, and guesses nothing', () => {
            const money = moneyOf(withoutRate)
            expect(money.rate).toBeNull()
            expect(money.perDay).toEqual({ usd: expect.closeTo(0.342, 10), eur: null })
            expect(money.perMonth?.eur).toBeNull()
            expect(money.balance?.eur).toBeNull()
            expect(amountText(money.perDay, 'en')).toBe('≈ $0.34')
            // a rate that is not whole is none: no day, no number, no address
            for (const eurRate of [{ ...RATE, date: 'yesterday' }, { ...RATE, eurPerUsd: 0 }, { ...RATE, eurPerUsd: '0.85' }, { ...RATE, source: 'javascript:alert(1)' }]) {
                const broken = moneyOf({ pricingSummary: { money: { ...withRate.pricingSummary.money, eurRate } } })
                expect(broken.rate, JSON.stringify(eurRate)).toBeNull()
                expect(broken.perDay?.eur).toBeNull()
            }
        })

        it('claims nothing before the costs are read', () => {
            const empty = { perDay: null, perMonth: null, balance: null, rate: null, creditsPerUsd: null, creditsPerUsdSource: null, pricingSource: null }
            expect(moneyOf(null)).toEqual(empty)
            expect(moneyOf({ pricingSummary: { requiredCredits: 14250 } })).toEqual(empty)
            // the price is read before the person connects: the costs are there, the credits not yet
            const before = moneyOf({ pricingSummary: { money: controllersMoney(14250, null, RATE, PRICING) } })
            expect(before.perDay?.usd).toBeCloseTo(0.342, 10)
            expect(before.balance).toBeNull()
            expect(amountText(null, 'en')).toBe('')
        })

        it('links to https addresses only', () => {
            const money = moneyOf({
                pricingSummary: { money: { ...withRate.pricingSummary.money, creditsPerUsdSource: 'javascript:alert(1)', pricingSource: 'http://api.aleph.im/pricing' } }
            })
            expect(money.creditsPerUsdSource).toBeNull()
            expect(money.pricingSource).toBeNull()
            expect(money.perDay?.usd).toBeCloseTo(0.342, 10)
        })

        it('writes an amount as its language does, to the cent, and finer under ten cents', () => {
            const plain = (/** @type {string} */ text) => text.replace(/\s/g, ' ')
            expect(moneyText(0.342, 'USD', 'en')).toBe('$0.34')
            expect(moneyText(10.26, 'USD', 'en')).toBe('$10.26')
            expect(moneyText(0.2907, 'EUR', 'en')).toBe('€0.29')
            expect(plain(moneyText(0.342, 'USD', 'de'))).toBe('0,34 $')
            expect(plain(moneyText(8.721, 'EUR', 'de'))).toBe('8,72 €')
            // an hour of one compute unit: cents would say "$0.01"
            expect(moneyText(0.01425, 'USD', 'en')).toBe('$0.0143')
            expect(amountText(moneyOf(withRate).perDay, 'en')).toBe('≈ $0.34 (≈ €0.29)')
            expect(plain(amountText(moneyOf(withRate).perMonth, 'de'))).toBe('≈ 10,26 $ (≈ 8,72 €)')
        })

        it('plays the controller\'s part in the tests with the same figures', () => {
            expect(fakeMoney(14250, 3_428_026, 0.85)).toEqual(controllersMoney(14250, 3_428_026, RATE, PRICING))
            expect(fakeMoney(14250, null, undefined)).toEqual(controllersMoney(14250, null, null, PRICING))
        })
    })

    it('counts days only from numbers it has', () => {
        expect(daysLeft(1000, 100)).toBe(10)
        expect(daysLeft(1050, 100)).toBe(10)
        expect(daysLeft(null, 100)).toBeNull()
        expect(daysLeft(1000, null)).toBeNull()
        expect(daysLeft(1000, 0)).toBeNull()
        expect(daysLeft(-5, 100)).toBe(0)
    })

    it('says which part of the start is under way: the server until Aleph confirms it, the relay until it answers, then ours', () => {
        expect(PARTS).toEqual(['server', 'relay', 'dial', 'books'])
        for (const stage of ['idle', 'validating', 'signing-message', 'broadcasting', 'notifying-crn', 'waiting-for-aleph']) expect(partOf({ stage }), stage).toBe(0)
        expect(partOf(undefined)).toBe(0)
        for (const stage of ['deployment-confirmed', 'publishing-bootstrap', 'refreshing-instances', 'completed']) expect(partOf({ stage }), stage).toBe(1)
        expect(partOf({ stage: 'completed' }, 'dialling')).toBe(2)
        expect(partOf({ stage: 'completed' }, 'asking')).toBe(3)
    })

    it('takes the new relay\'s WebSocket addresses, from what it says and from its registration, each once', () => {
        const wss = `/dns4/chapter-attack-hero-rice.2n6.me/tcp/443/tls/ws/p2p/${RELAY}`
        const sni = `/ip4/45.11.229.162/tcp/24624/tls/sni/45-11-229-162.k51.libp2p.direct/ws/p2p/${RELAY}`
        const state = {
            instanceAddresses: {
                [INSTANCE]: { groups: [{ addresses: [wss, `/ip4/45.11.229.162/tcp/24623/p2p/${RELAY}`] }, { addresses: [sni] }] },
                other: { groups: [{ addresses: [`/dns4/someone-else.2n6.me/tcp/443/tls/ws/p2p/${RELAY}`] }] }
            },
            bootstrapRegistrations: [
                { instanceItemHash: INSTANCE, content: { browserMultiaddrs: [wss, `/dns6/chapter-attack-hero-rice.2n6.me/tcp/443/tls/ws/p2p/${RELAY}`], multiaddrs: [`/ip4/45.11.229.162/udp/24625/quic-v1/p2p/${RELAY}`] } },
                { instanceItemHash: 'another', content: { browserMultiaddrs: [`/dns4/x.2n6.me/tcp/443/tls/ws/p2p/${RELAY}`] } }
            ]
        }
        expect(addressesOf(state, INSTANCE)).toEqual([wss, sni, `/dns6/chapter-attack-hero-rice.2n6.me/tcp/443/tls/ws/p2p/${RELAY}`])
        // a WebSocket address without the peer id says nothing addOwnRelay could check
        expect(addressesOf({ instanceAddresses: { [INSTANCE]: { groups: [{ addresses: ['/dns4/a.2n6.me/tcp/443/tls/ws'] }] } } }, INSTANCE)).toEqual([])
        expect(addressesOf(null, INSTANCE)).toEqual([])
    })

    it('reads from Aleph how many days the paying account lasts at what the relay costs', async () => {
        /** @type {string[]} */
        const asked = []
        const fetchFn = /** @type {any} */ (async (/** @type {string} */ url) => {
            asked.push(url)
            const body = url.includes('/balance') ? { credit_balance: 914128 } : { payment_type: 'credit', cost: '3.958333333333333333' }
            return { json: async () => body }
        })
        const relay = { id: RELAY, instance: INSTANCE, account: '0x2bd014B41FEa490320187b5FAdf413dab88f7628', at: 0 }
        expect(await runwayOf(relay, fetchFn)).toBe(2)
        expect(asked).toEqual([
            'https://api.aleph.im/api/v0/addresses/0x2bd014B41FEa490320187b5FAdf413dab88f7628/balance',
            `https://api.aleph.im/api/v0/price/${INSTANCE}`
        ])
        // nothing is asked about what is not an account or an instance
        expect(await runwayOf({ ...relay, account: '' }, fetchFn)).toBeNull()
        expect(await runwayOf({ ...relay, instance: 'x' }, fetchFn)).toBeNull()
        // a server paid otherwise, or an answer that fails: no number
        expect(await runwayOf(relay, /** @type {any} */ (async (/** @type {string} */ url) => ({ json: async () => (url.includes('/balance') ? { credit_balance: 1 } : { payment_type: 'hold' }) })))).toBeNull()
        expect(await runwayOf(relay, /** @type {any} */ (async () => { throw new Error('offline') }))).toBeNull()
    })
})
