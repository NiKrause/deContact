/**
 * Starting a relay of one's own from the app (RelayStart.svelte), in an instance whose settings
 * name a deployer (`relayStart`, instance-config.js). relay-button's controller (@le-space/ui)
 * does the work: it reads the newest image recorded under that deployer on Aleph, what a server
 * costs, the person's credits, and starts the server, paid from their Aleph account through
 * MetaMask. This module only drives it, step by step as the dialog shows them, and when the new
 * relay answers it enters it as the person's own relay (p2p-operations.js addOwnRelay): from then
 * on deContact dials it first and the business card names it.
 *
 * The controller is loaded when the dialog opens, not with the app: it brings its own crypto and
 * Aleph clients. Each relay started here is remembered on this device (`startedRelays`), with
 * the account that pays for it, so that Settings can say how long its credits last.
 *
 * The costs are shown in credits and in money (#320, moneyOf): Aleph prices in credits, and the
 * controller says what they are in US dollars and in euros, and where each figure is from.
 *
 * The pure parts (stepOf, costsOf, moneyOf, moneyText, partOf, addressesOf, daysLeft) are checked by
 * relay-start.spec.js; the whole flow by tests/RelayStart.spec.js against a controller that plays
 * Aleph's part (relay-start-fake.js, only in a build for the end-to-end tests).
 */
import { get, writable } from 'svelte/store'
import { INSTANCE } from '#lib/instance.js'
import { ALEPH_API } from '#lib/csp.js'

/** the parts of the start, as the dialog lists them */
export const PARTS = ['server', 'relay', 'dial', 'books']

/** how long the new relay may take to answer once Aleph confirmed the server */
export const ANSWER_WITHIN_MS = 15 * 60 * 1000
/** how often its addresses are looked for, and it is asked again, until it answers */
export const RETRY_MS = 15 * 1000
const HOURS_PER_DAY = 24
/** the month the dialog counts with: Aleph bills by the hour, a month has no fixed length */
export const DAYS_PER_MONTH = 30
const SECONDS_PER_DAY = 24 * 60 * 60

/** where the relays started on this device are remembered */
const STARTED_KEY = 'decontact.startedRelays'

/**
 * @typedef {'connect' | 'noWallet' | 'costs' | 'starting' | 'done' | 'failed'} Step
 * @typedef {{ perDay: number | null, balance: number | null, days: number | null, vcpus: number | null, memoryGiB: number | null, enough: boolean }} Costs
 * @typedef {{ id: string, instance: string, account: string, at: number }} StartedRelay
 * @typedef {{ usd: number, eur: number | null }} Amount
 * @typedef {{
 *   perDay: Amount | null, perMonth: Amount | null, balance: Amount | null,
 *   rate: { eurPerUsd: number, date: string, source: string } | null,
 *   creditsPerUsd: number | null, creditsPerUsdSource: string | null, pricingSource: string | null
 * }} Money
 */

/**
 * The step of the dialog: what the person does next.
 *
 * @param {{ wallet?: { connected?: boolean } } | null | undefined} state the controller's
 * @param {{ phase: string }} flow ours
 * @returns {Step}
 */
export function stepOf(state, flow) {
    if (flow.phase === 'noWallet' || flow.phase === 'starting' || flow.phase === 'done' || flow.phase === 'failed') return flow.phase
    return state?.wallet?.connected ? 'costs' : 'connect'
}

/**
 * What a server costs, what the person has and how long that lasts, from the controller's
 * pricing summary: Aleph prices a compute unit per hour, and the controller multiplies it by
 * the units of the tier it chose.
 *
 * @param {any} state the controller's
 * @returns {Costs}
 */
export function costsOf(state) {
    const summary = state?.pricingSummary ?? {}
    const perHour = finite(summary.requiredCredits)
    const balance = finite(summary.availableCredits)
    const perDay = perHour === null ? null : perHour * HOURS_PER_DAY
    const days = daysLeft(balance, perDay)
    return {
        perDay,
        balance,
        days,
        vcpus: finite(summary.vcpus),
        memoryGiB: finite(summary.memoryMiB) === null ? null : summary.memoryMiB / 1024,
        // a day at least: the start itself takes a few minutes of it
        enough: days !== null && days >= 1
    }
}

/**
 * The costs in money (#320), from what the controller says (@le-space/ui 0.13.2,
 * `pricingSummary.money`): the credits in US dollars, at Aleph's fixed ratio, and in euros where
 * a rate of the day was read. With the place each figure is from, for the dialog to link to:
 * Aleph's pricing, the line of Aleph's command-line tool that states the ratio, and the address
 * the euro rate was read at. Nothing is worked out here but the day and the month from the hour.
 *
 * Without a rate there are no euros: dollars only, nothing is guessed. A source that is no
 * https address is left out, so that the dialog links nowhere else.
 *
 * @param {any} state the controller's
 * @returns {Money}
 */
export function moneyOf(state) {
    const money = state?.pricingSummary?.money ?? {}
    const rate = rateOf(money.eurRate)
    /** @param {unknown} usd @param {unknown} eur @param {number} times */
    const amount = (usd, eur, times) => {
        const dollars = finite(usd)
        if (dollars === null) return null
        const euros = rate ? finite(eur) : null
        return { usd: dollars * times, eur: euros === null ? null : euros * times }
    }
    const ratio = finite(money.creditsPerUsd)
    return {
        perDay: amount(money.requiredUsd, money.requiredEur, HOURS_PER_DAY),
        perMonth: amount(money.requiredUsd, money.requiredEur, HOURS_PER_DAY * DAYS_PER_MONTH),
        balance: amount(money.availableUsd, money.availableEur, 1),
        rate,
        creditsPerUsd: ratio !== null && ratio > 0 ? ratio : null,
        creditsPerUsdSource: httpsAddress(money.creditsPerUsdSource),
        pricingSource: httpsAddress(money.pricingSource)
    }
}

/** the euro rate the controller read, where it is whole: a rate, its day, the address it is from */
function rateOf(/** @type {any} */ raw) {
    const eurPerUsd = finite(raw?.eurPerUsd)
    const source = httpsAddress(raw?.source)
    if (eurPerUsd === null || !(eurPerUsd > 0) || !source || !/^\d{4}-\d{2}-\d{2}$/.test(String(raw?.date ?? ''))) return null
    return { eurPerUsd, date: String(raw.date), source }
}

/** an address to link to: https only @param {unknown} value @returns {string | null} */
function httpsAddress(value) {
    if (typeof value !== 'string') return null
    try {
        return new URL(value).protocol === 'https:' ? value : null
    } catch {
        return null
    }
}

/**
 * An amount of money as people write it in a language: "$0.34", "0,34 $". Cents, and four
 * places under ten cents, where cents would say nothing.
 *
 * @param {number} value @param {'USD' | 'EUR'} currency @param {string} locale
 */
export function moneyText(value, currency, locale) {
    return new Intl.NumberFormat(locale, {
        style: 'currency',
        currency,
        minimumFractionDigits: 2,
        maximumFractionDigits: Math.abs(value) < 0.1 ? 4 : 2
    }).format(value)
}

/**
 * An amount beside its credits: "≈ $0.34 (≈ €0.29)", dollars only without a euro rate. Always
 * "about": Aleph bills by the hour, and a rate moves.
 *
 * @param {Amount | null} amount @param {string} locale @returns {string} '' where it is unknown
 */
export function amountText(amount, locale) {
    if (!amount) return ''
    const euros = amount.eur === null ? '' : ` (≈ ${moneyText(amount.eur, 'EUR', locale)})`
    return `≈ ${moneyText(amount.usd, 'USD', locale)}${euros}`
}

/**
 * How many days credits last at a rate, rounded down; null where either is unknown.
 * @param {number | null} balance @param {number | null} perDay
 */
export function daysLeft(balance, perDay) {
    if (balance === null || perDay === null || !(perDay > 0)) return null
    return Math.max(0, Math.floor(balance / perDay))
}

/** the controller's stages that come before Aleph confirmed the server */
const BEFORE_CONFIRMED = new Set([
    'idle', 'validating', 'loading-manifest', 'verifying-rootfs', 'loading-pricing', 'loading-balance',
    'selecting-crn', 'building-message', 'signing-message', 'broadcasting', 'notifying-crn', 'waiting-for-aleph'
])

/**
 * Which part of the start is under way (PARTS): the server while Aleph has not confirmed it,
 * then the relay until it answers, then ours: dialling it and asking it to keep the address book.
 *
 * @param {{ stage?: string } | null | undefined} progress the controller's deploymentProgress
 * @param {'dialling' | 'asking' | undefined} asking what addOwnRelay is doing, once it is called
 * @returns {number} an index into PARTS
 */
export function partOf(progress, asking) {
    if (asking === 'asking') return 3
    if (asking === 'dialling') return 2
    return BEFORE_CONFIRMED.has(progress?.stage ?? 'idle') ? 0 : 1
}

/**
 * The WebSocket addresses of the relay started as `instance`: what it says itself at /multiaddrs,
 * and what its registration on Aleph lists. With its peer id: addOwnRelay takes no other.
 *
 * @param {any} state the controller's
 * @param {string} instance the INSTANCE message's hash
 * @returns {string[]}
 */
export function addressesOf(state, instance) {
    const own = state?.instanceAddresses?.[instance]
    const said = (own?.groups ?? []).flatMap((group) => group?.addresses ?? [])
    const registered = (state?.bootstrapRegistrations ?? [])
        .filter((record) => record?.instanceItemHash === instance)
        .flatMap((record) => [...(record?.content?.browserMultiaddrs ?? []), ...(record?.content?.multiaddrs ?? [])])
    // a WebSocket address with the peer id; which of them a browser may dial (TLS, or this
    // machine in the tests' build) is addOwnRelay's to say (own-relays.js relayIn)
    const dialable = (/** @type {unknown} */ address) =>
        typeof address === 'string' && /\/(ws|wss)\/p2p\/[1-9A-HJ-NP-Za-km-z]+$/.test(address)
    return [...new Set([...said, ...registered].filter(dialable))]
}

/** @param {unknown} value */
const finite = (value) => (typeof value === 'number' && Number.isFinite(value) ? value : null)

/* ---------------------------------------------------------------------------------------- */

/** whether this instance lets people start a relay of their own */
export function startsRelays() {
    return Boolean(INSTANCE.relayStart) || Boolean(testStart())
}

/**
 * The tests' controller (relay-start-fake.js), where a build for them asks for it; never in
 * production (scripts/test-hooks.js).
 */
function testStart() {
    if (import.meta.env.VITE_E2E !== 'true') return null
    try {
        return JSON.parse(localStorage.getItem('decontact.e2e.relayStart') ?? 'null')
    } catch {
        return null
    }
}

/** relay-button's controller for this instance, loaded on first use */
async function loadController() {
    const test = testStart()
    if (import.meta.env.VITE_E2E === 'true' && test) {
        const { createFakeController } = await import('./relay-start-fake.js')
        return createFakeController(test)
    }
    const { createSponsorRelayController } = await import('@le-space/ui')
    const start = /** @type {{ deployer: string, vmName: string }} */ (INSTANCE.relayStart)
    return createSponsorRelayController({
        latestDeploymentFrom: { address: start.deployer, vmName: start.vmName },
        launcherMode: 'inline',
        showInstances: true,
        instanceName: start.vmName
    })
}

/**
 * The flow, shared by the dialog and the places that open it: it goes on when the dialog is
 * closed, and enters the relay once it answers.
 *
 * @type {import('svelte/store').Writable<{
 *   open: boolean,
 *   phase: 'idle' | 'noWallet' | 'starting' | 'done' | 'failed',
 *   state: any, asking: 'dialling' | 'asking' | undefined,
 *   error: string | null, relayId: string | null
 * }>}
 */
export const relayStart = writable({ open: false, phase: 'idle', state: null, asking: undefined, error: null, relayId: null })

/** @type {any} */
let controller = null
/** @type {Promise<any> | null} */
let loading = null

/** @param {Partial<ReturnType<typeof get<typeof relayStart>>>} change */
const patch = (change) => relayStart.update((now) => ({ ...now, ...change }))

async function ensureController() {
    if (controller) return controller
    loading ??= (async () => {
        const made = await loadController()
        made.subscribe((/** @type {any} */ state) => patch({ state }))
        patch({ state: made.getState() })
        controller = made
        // what a server costs and which image is the newest: read before the person connects
        made.init().catch((/** @type {any} */ error) => console.log('relay start: the controller did not start:', error?.message))
        return made
    })()
    try {
        return await loading
    } catch (error) {
        loading = null
        throw error
    }
}

/** opens the dialog; a start under way is shown where it is */
export async function openRelayStart() {
    const now = get(relayStart)
    patch({ open: true, ...(now.phase === 'done' || now.phase === 'failed' ? { phase: 'idle', error: null, relayId: null } : {}) })
    try {
        await ensureController()
    } catch (error) {
        patch({ phase: 'failed', error: String(/** @type {any} */ (error)?.message ?? error) })
    }
}

export function closeRelayStart() {
    patch({ open: false })
}

/** whether the browser offers an account to sign with (MetaMask or another EIP-1193 provider) */
function hasProvider() {
    const test = testStart()
    if (import.meta.env.VITE_E2E === 'true' && test) return test.wallet !== false
    return Boolean(/** @type {any} */ (globalThis).ethereum)
}

/** step 1: the person connects their account */
export async function connectAccount() {
    if (!hasProvider()) {
        patch({ phase: 'noWallet' })
        return
    }
    patch({ phase: 'idle' })
    const made = await ensureController()
    await made.connectWallet()
}

/** "Search again", where no account was found */
export function searchAgain() {
    patch({ phase: 'idle' })
}

/**
 * step 3: start the relay, then wait for it to answer and enter it as the person's own.
 *
 * @param {(text: string, options: { onStep: (step: 'dialling' | 'asking') => void }) => Promise<{ error: string } | { relay: { id: string } }>} enter
 *   p2p-operations.js addOwnRelay
 */
export async function startRelay(enter) {
    const made = await ensureController()
    patch({ phase: 'starting', asking: undefined, error: null })
    await made.deploy()
    const after = made.getState()
    const instance = after.lastDeploymentHash
    if (!instance || after.deploymentProgress?.stage === 'error' || after.deploymentProgress?.stage === 'deployment-rejected') {
        patch({ phase: 'failed', error: after.errorText ?? after.deploymentProgress?.error ?? null })
        return
    }

    const deadline = Date.now() + ANSWER_WITHIN_MS
    /** @type {string | null} */
    let lastError = null
    while (Date.now() < deadline) {
        await made.refresh().catch(() => {})
        await made.loadInstanceAddresses(instance, { force: true }).catch(() => {})
        const addresses = addressesOf(made.getState(), instance)
        if (addresses.length) {
            const result = await enter(addresses.join('\n'), { onStep: (step) => patch({ asking: step }) })
            if ('relay' in result) {
                remember({ id: result.relay.id, instance, account: made.getState().wallet?.address ?? '', at: Date.now() })
                patch({ phase: 'done', relayId: result.relay.id, asking: undefined })
                return
            }
            lastError = result.error
            patch({ asking: undefined })
            // nothing a retry changes
            if (result.error === 'full' || result.error === 'notStarted') break
        }
        await new Promise((resolve) => setTimeout(resolve, RETRY_MS))
    }
    patch({ phase: 'failed', error: lastError, asking: undefined })
}

/* ---------------------------------------------------------------------------------------- */

/** the relays started on this device, newest first @returns {StartedRelay[]} */
export function startedRelays() {
    try {
        const list = JSON.parse(localStorage.getItem(STARTED_KEY) ?? '[]')
        return Array.isArray(list) ? list.filter((it) => it && typeof it.id === 'string') : []
    } catch {
        return []
    }
}

/** @param {StartedRelay} relay */
function remember(relay) {
    const list = [relay, ...startedRelays().filter((it) => it.id !== relay.id)].slice(0, 10)
    try {
        localStorage.setItem(STARTED_KEY, JSON.stringify(list))
    } catch {
        // a private window: the relay is entered all the same, only "started from here" is not kept
    }
    started.set(list)
}

/** the relays started on this device, for the places that show them */
export const started = writable(typeof localStorage === 'undefined' ? [] : startedRelays())

/**
 * How many days the credits of the account that pays for a started relay last at what that relay
 * costs, from Aleph's API; null where it does not say. Other servers of the same account draw on
 * the same credits, so this is the most it lasts.
 *
 * @param {StartedRelay} relay
 * @param {typeof fetch} [fetchFn]
 * @returns {Promise<number | null>}
 */
export async function runwayOf(relay, fetchFn = fetch) {
    const test = testStart()
    if (import.meta.env.VITE_E2E === 'true' && test) return typeof test.days === 'number' ? test.days : null
    if (!/^0x[0-9a-f]{40}$/i.test(relay.account) || !/^[0-9a-f]{64}$/i.test(relay.instance)) return null
    try {
        const [balance, price] = await Promise.all([
            fetchFn(`${ALEPH_API}/api/v0/addresses/${relay.account}/balance`).then((response) => response.json()),
            fetchFn(`${ALEPH_API}/api/v0/price/${relay.instance}`).then((response) => response.json())
        ])
        const perSecond = price?.payment_type === 'credit' ? Number(price.cost) : NaN
        return daysLeft(finite(balance?.credit_balance), Number.isFinite(perSecond) ? perSecond * SECONDS_PER_DAY : null)
    } catch {
        return null
    }
}
