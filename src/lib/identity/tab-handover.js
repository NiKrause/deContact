/**
 * One temporary identity per browser, not per tab (#97, tab-handover.spec.js).
 *
 * A temporary identity's root is in its tab's memory only (session.js). An invitation link
 * opened a second time, in another tab of the same browser, made a second root: a second
 * DID, a second card at the inviter's, the same person twice. Now a tab that is about to
 * make a temporary identity asks the other tabs of this origin first, over a
 * BroadcastChannel, and takes over the identity of one that has it: its root and what it
 * holds instead of localStorage (held-storage.js). The tab that gave it away steps back,
 * so that one tab at a time works under the identity.
 *
 * - Nothing is written anywhere: the root goes from one tab's memory into another's.
 *   A BroadcastChannel reaches only pages of the same origin.
 * - The question and the new root are made under a Web Lock, so that two tabs starting at
 *   once do not both make one.
 * - A tab whose identity a passkey secured serves no more: a vault is kept, and a new tab
 *   unlocks it.
 */

export const CHANNEL = 'decontact-temporary-identity'
export const LOCK = 'decontact-temporary-identity'
/** how long a tab waits for another to say it has an identity */
export const ANSWER_MS = 400
/** how long it waits for the identity itself, once it asked for it */
export const GIVE_MS = 3000

const randomId = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), (byte) => byte.toString(16).padStart(2, '0')).join('')

/**
 * @param {{
 *   channel?: { postMessage: (message: any) => void, addEventListener: Function, close?: () => void },
 *   locks?: { request: (name: string, callback: () => Promise<any>) => Promise<any> },
 *   id?: string,
 *   answerMs?: number,
 *   giveMs?: number
 * }} options channel: a BroadcastChannel; locks: navigator.locks, where there are any
 */
export function createTabHandover({
    channel = typeof BroadcastChannel === 'function' ? new BroadcastChannel(CHANNEL) : undefined,
    locks = globalThis.navigator?.locks,
    id = randomId(),
    answerMs = ANSWER_MS,
    giveMs = GIVE_MS
} = {}) {
    /** what this tab serves: `{ did, give: () => ({ root, held }), onGiven: () => void }` */
    let serving
    /** the answers this tab waits for, by kind */
    const waiting = { here: undefined, given: undefined }

    channel?.addEventListener('message', (event) => {
        const message = event?.data
        if (!message || typeof message !== 'object' || message.from === id) return
        if (message.kind === 'ask' && serving) {
            channel.postMessage({ kind: 'here', from: id, to: message.from, did: serving.did })
        } else if (message.kind === 'take' && message.to === id && serving) {
            const { root, held } = serving.give()
            const onGiven = serving.onGiven
            serving = undefined
            channel.postMessage({ kind: 'given', from: id, to: message.from, root, held })
            onGiven?.()
        } else if ((message.kind === 'here' || message.kind === 'given') && message.to === id) {
            waiting[message.kind]?.(message)
        }
    })

    /** the first answer of `kind` to this tab within `ms`, or undefined */
    function answer(kind, ms) {
        return new Promise((resolve) => {
            const timer = setTimeout(() => {
                waiting[kind] = undefined
                resolve(undefined)
            }, ms)
            waiting[kind] = (message) => {
                clearTimeout(timer)
                waiting[kind] = undefined
                resolve(message)
            }
        })
    }

    return {
        id,
        /**
         * `make` under the lock, with what another tab handed over: `{ did, root, held }`,
         * or undefined when no other tab has a temporary identity.
         *
         * @template T
         * @param {(adopted: { did: string, root: Uint8Array, held: Array<[string, string | null]> } | undefined) => Promise<T>} make
         * @returns {Promise<T>}
         */
        async start(make) {
            const run = async () => {
                if (!channel) return make(undefined)
                const here = answer('here', answerMs)
                channel.postMessage({ kind: 'ask', from: id })
                const found = await here
                if (!found) return make(undefined)
                const given = answer('given', giveMs)
                channel.postMessage({ kind: 'take', from: id, to: found.from })
                const handed = await given
                if (!(handed?.root instanceof Uint8Array)) return make(undefined)
                return make({ did: found.did, root: handed.root, held: Array.isArray(handed.held) ? handed.held : [] })
            }
            return typeof locks?.request === 'function' ? locks.request(LOCK, run) : run()
        },
        /**
         * This tab has a temporary identity: other tabs that ask get it. `give` hands over its
         * root and what is held; `onGiven` runs once it went to another tab.
         */
        serve({ did, give, onGiven }) {
            serving = { did, give, onGiven }
        },
        /** this tab serves no more: its identity is secured, or gone */
        stop() {
            serving = undefined
        }
    }
}
