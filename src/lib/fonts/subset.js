/**
 * Cutting a font down to the characters a card shows, in the browser: the worker
 * (subset.worker.js) starts with the first font and stays for the next.
 *
 * The page requires Trusted Types for script addresses (src/lib/csp.js), a worker's too: the
 * policy `decontact-font-worker` lets the address of this one worker of the app's own origin
 * through, nothing else.
 */
import workerUrl from './subset.worker.js?worker&url'

/** the worker's address as Trusted Types want it; created once, as a policy may be */
let trustedUrl
function trustedWorkerUrl() {
    if (trustedUrl) return trustedUrl
    const expected = new URL(workerUrl, globalThis.location.href)
    const policy = globalThis.trustedTypes?.createPolicy('decontact-font-worker', {
        createScriptURL: (url) => {
            const asked = new URL(url, globalThis.location.href)
            if (asked.href !== expected.href || asked.origin !== globalThis.location.origin) throw new TypeError('only the font worker')
            return asked.href
        }
    })
    trustedUrl = policy ? policy.createScriptURL(expected.href) : expected.href
    return trustedUrl
}

let worker
let next = 0
const waiting = new Map()

function workerOf() {
    if (worker) return worker
    worker = new Worker(trustedWorkerUrl(), { type: 'module' })
    worker.addEventListener('message', ({ data }) => {
        const pending = waiting.get(data?.id)
        if (!pending) return
        waiting.delete(data.id)
        if (data.error) pending.reject(new Error(data.error))
        else pending.resolve(data.subset)
    })
    worker.addEventListener('error', (event) => {
        for (const pending of waiting.values()) pending.reject(new Error(event.message || 'the font subsetter failed'))
        waiting.clear()
        worker = undefined
    })
    return worker
}

/**
 * @param {Uint8Array} font a TTF or OTF font
 * @param {Iterable<number>} codePoints
 * @returns {Promise<Uint8Array>}
 */
export function subsetInWorker(font, codePoints) {
    const id = ++next
    return new Promise((resolve, reject) => {
        waiting.set(id, { resolve, reject })
        workerOf().postMessage({ id, font: font.slice().buffer, codePoints: [...codePoints] })
    })
}
