/**
 * The end-to-end tests' stand-in for relay-button's controller (relay-start.js): it plays
 * Aleph's and MetaMask's part, so that tests/RelayStart.spec.js walks the whole start without
 * an account or credits. Loaded only in a build for the tests, where the test asks for it under
 * `decontact.e2e.relayStart`; a production build has neither (scripts/test-hooks.js).
 *
 * What the test says: `wallet` (false: no account in this browser), `address` (the address the
 * "started" relay answers at: one of the tests' relays), `perHour` and `balance` (credits),
 * `days` (what Settings says the credits last).
 */

/** @param {{ wallet?: boolean, address?: string, perHour?: number, balance?: number }} test */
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
            patch({ pricingSummary: { ...state.pricingSummary, requiredCredits: test.perHour ?? 14250, vcpus: 1, memoryMiB: 2048 } })
        },
        async connectWallet() {
            await pause(200)
            patch({
                wallet: { connected: true, address: '0x' + 'e2'.repeat(20), chainId: '0x1', isMetaMask: true },
                pricingSummary: { ...state.pricingSummary, availableCredits: test.balance ?? 10_000_000 }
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
