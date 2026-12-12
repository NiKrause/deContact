/**
 * What an invitation link waits for, step by step (OnBoarding.svelte, CardArriving.svelte):
 * while the inviter's card is on its way, the screen says in one line which step it is at
 * and how far that is; a tap opens the steps, ticked off as they are done. When a step has
 * not moved on for STALL_AFTER_MS, the line says that it takes long, a hint for that step
 * shows and, from the relay on, the opened steps hold the relay search (RelaySearch.svelte),
 * which says what became of Aleph and of each relay. A pure rule (onboarding-steps.spec.js).
 *
 * - link: the invitation link is the inviter's and has not expired (checked on this device,
 *   against the DID in the link). One that expired, or lost a part on its way, is said so:
 *   the inviter is then asked as for any request, and their device has to be open;
 * - identity: the address book of this device exists (the temporary identity, #97);
 * - node: this device's libp2p runs;
 * - relay: a relay is connected;
 * - request: the inviter's device got our request (contact-protocol.js);
 * - card: their card is in our book.
 */

export const ONBOARDING_STEPS = ['link', 'identity', 'node', 'relay', 'request', 'card']
/** how long the line may stay the same before it says that it takes long */
export const STALL_AFTER_MS = 20_000

/**
 * @param {{ link?: 'valid' | 'expired' | 'invalid', me?: string, started?: boolean, relays?: number, delivered?: boolean, cardArrived?: boolean }} state
 *   link: what the check of the link said (p2p-operations.js openInvitationLink); undefined until it did
 * @returns {{ steps: { step: string, done: boolean, state: 'done' | 'doing' | 'waiting' | 'problem' }[], stuck?: string, problem?: 'expired' | 'invalid' }}
 *   stuck: the first step on the way not done, the one it waits for; problem: what is wrong with the link
 */
export function onboardingSteps({ link, me, started, relays = 0, delivered, cardArrived }) {
    // the card here is everything done: it may have come while a later sign of an earlier step was missed,
    // and by a link that expired once the inviter said yes
    if (cardArrived) return { steps: ONBOARDING_STEPS.map((step) => ({ step, done: true, state: 'done' })), stuck: undefined }
    const problem = link === 'expired' || link === 'invalid' ? link : undefined
    const done = {
        link: link === 'valid',
        identity: Boolean(me),
        node: Boolean(me) && Boolean(started),
        relay: Boolean(me) && Boolean(started) && relays > 0,
        request: Boolean(me) && Boolean(started) && relays > 0 && Boolean(delivered),
        card: false
    }
    // the link is checked beside the way the card takes: the way does not wait for it
    const stuck = ONBOARDING_STEPS.find((step) => step !== 'link' && !done[step])
    const stateOf = (step) => {
        if (done[step]) return 'done'
        if (step === 'link') return problem ? 'problem' : 'doing'
        return step === stuck ? 'doing' : 'waiting'
    }
    return { steps: ONBOARDING_STEPS.map((step) => ({ step, done: done[step], state: stateOf(step) })), stuck, ...(problem ? { problem } : {}) }
}

/**
 * The steps in one line (CardArriving.svelte), as the code dialog has it (readiness.js
 * headlineOf): the step it is at and how far that is.
 *
 * @param {ReturnType<typeof onboardingSteps>} steps
 * @param {boolean} [stalled] the step it is at has not moved on for STALL_AFTER_MS
 * @returns {{ step: string | undefined, state: 'done' | 'doing' | 'late', done: number, total: number }}
 */
export function onboardingHeadline({ steps, stuck }, stalled = false) {
    const done = steps.filter((it) => it.done).length
    const total = steps.length
    if (!stuck) return { step: undefined, state: 'done', done, total }
    return { step: stuck, state: stalled ? 'late' : 'doing', done, total }
}
