/**
 * The end-to-end tests' stand-in for relay-button's controller (relay-start.js): it plays
 * Aleph's and MetaMask's part, so that tests/RelayStart.spec.js walks the whole start without
 * an account or credits. Loaded only in a build for the tests, where the test asks for it under
 * `decontact.e2e.relayStart`; a production build has neither (scripts/test-hooks.js).
 *
 * What the test says: `wallet` (false: no account in this browser), `address` (the address the
 * "started" relay answers at: one of the tests' relays), `perHour` and `balance` (credits),
 * `days` (what Settings says the credits last), `eurPerUsd` (the euro rate of the day; without
 * it the money is in dollars only, as when the rate could not be read).
 */

/** as @le-space/ui's controller fills `pricingSummary.money` (its moneyOf; relay-start.spec.js compares the two) */
export function fakeMoney(/** @type {number | null} */ required, /** @type {number | null} */ available, /** @type {number | undefined} */ eurPerUsd) {
    const CREDITS_PER_USD = 1_000_000
    const usd = (/** @type {number | null} */ credits) => (credits === null ? null : credits / CREDITS_PER_USD)
    const eur = (/** @type {number | null} */ credits) => (credits === null || !eurPerUsd ? null : (credits / CREDITS_PER_USD) * eurPerUsd)
    return {
        requiredUsd: usd(required),
        availableUsd: usd(available),
        requiredEur: eur(required),
        availableEur: eur(available),
        eurRate: eurPerUsd ? { eurPerUsd, date: '2026-12-17', source: 'https://api.frankfurter.dev/v1/latest?base=USD&symbols=EUR' } : null,
        creditsPerUsd: CREDITS_PER_USD,
        creditsPerUsdSource:
            'https://github.com/aleph-im/aleph-rs/blob/ef2127de76426a634455b36603fc5b76fd80748f/crates/aleph-cli/src/commands/account.rs#L429-L430',
        pricingSource: 'https://api.aleph.im/api/v0/aggregates/0xFba561a84A537fCaa567bb7A2257e7142701ae2A.json?keys=pricing'
    }
}

/** @param {{ wallet?: boolean, address?: string, perHour?: number, balance?: number, eurPerUsd?: number }} test */
export function createFakeController(test) {
    const instance = 'e2e0'.padEnd(64, '0')
    /** @type {Set<(state: any) => void>} */
    const subscribers = new Set()
    let state = {
        wallet: { connected: false, address: null, chainId: null, isMetaMask: false },
        pricingSummary: { requiredCredits: null, availableCredits: null, vcpus: null, memoryMiB: null },
        deploymentProgress: { stage: 'idle', label: '', progress: 0, status: 'info', timestamp: Date.now() },
        lastDeploymentHash: null,
        instanceAddresses: {},
        bootstrapRegistrations: [],
        errorText: null,
        manifestVersionLabel: 'orbitdb-relay v0.12.0'
    }
    const patch = (/** @type {any} */ change) => {
        state = { ...state, ...change }
        for (const subscriber of subscribers) subscriber(state)
    }
    const pause = (/** @type {number} */ ms) => new Promise((resolve) => setTimeout(resolve, ms))
    const stage = (/** @type {string} */ name) => patch({ deploymentProgress: { stage: name, label: name, progress: 0, status: 'info', timestamp: Date.now() } })

    return {
        subscribe(/** @type {(state: any) => void} */ subscriber) {
            subscribers.add(subscriber)
            return () => subscribers.delete(subscriber)
        },
        getState: () => state,
        async init() {
            const requiredCredits = test.perHour ?? 14250
            patch({
                pricingSummary: { ...state.pricingSummary, requiredCredits, vcpus: 1, memoryMiB: 2048, money: fakeMoney(requiredCredits, null, test.eurPerUsd) }
            })
        },
        async connectWallet() {
            await pause(200)
            patch({
                wallet: { connected: true, address: '0x' + 'e2'.repeat(20), chainId: '0x1', isMetaMask: true },
                pricingSummary: {
                    ...state.pricingSummary,
                    availableCredits: test.balance ?? 10_000_000,
                    money: fakeMoney(state.pricingSummary.requiredCredits, test.balance ?? 10_000_000, test.eurPerUsd)
                }
            })
        },
        async refresh() {},
        async deploy() {
            for (const name of ['validating', 'signing-message', 'broadcasting', 'waiting-for-aleph']) {
                stage(name)
                await pause(300)
            }
            stage('deployment-confirmed')
            patch({ lastDeploymentHash: instance })
            stage('completed')
        },
        async loadInstanceAddresses(/** @type {string} */ hash) {
            if (hash !== instance || !test.address) return
            patch({
                instanceAddresses: {
                    ...state.instanceAddresses,
                    [hash]: { status: 'ready', groups: [{ key: 'ws', label: 'WebSocket', addresses: [test.address] }] }
                }
            })
        },
        destroy() {}
    }
}
