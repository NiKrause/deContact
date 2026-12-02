/**
 * What an invitation link waits for, step by step (OnBoarding.svelte, CardArriving.svelte):
 * while the inviter's card is on its way, the screen shows the steps and ticks them off as they
 * are done, so a person sees it come instead of a spinner. When a step has not moved on for
 * STALL_AFTER_MS, a hint for that step shows and, from the relay on, the relay search
 * (RelaySearch.svelte), which says what became of Aleph and of each relay. A pure rule
 * (onboarding-steps.spec.js).
 *
 * - identity: the address book of this phone exists (the temporary identity, #97);
 * - node: this phone's libp2p runs;
 * - relay: a relay is connected;
 * - request: the inviter's phone got our request (contact-protocol.js);
 * - card: their card is in our book.
 */

export const ONBOARDING_STEPS = ['identity', 'node', 'relay', 'request', 'card']
/** how long the line may stay the same before the steps are shown */
export const STALL_AFTER_MS = 20_000

/**
 * @param {{ me?: string, started?: boolean, relays?: number, delivered?: boolean, cardArrived?: boolean }} state
 * @returns {{ steps: { step: string, done: boolean }[], stuck?: string }}
 *   stuck: the first step not done, the one it waits for
 */
export function onboardingSteps({ me, started, relays = 0, delivered, cardArrived }) {
    // the card here is everything done: it may have come while a later sign of an earlier step was missed
    if (cardArrived) return { steps: ONBOARDING_STEPS.map((step) => ({ step, done: true })), stuck: undefined }
    const done = {
        identity: Boolean(me),
        node: Boolean(me) && Boolean(started),
        relay: Boolean(me) && Boolean(started) && relays > 0,
        request: Boolean(me) && Boolean(started) && relays > 0 && Boolean(delivered),
        card: false
    }
    const steps = ONBOARDING_STEPS.map((step) => ({ step, done: done[step] }))
    return { steps, stuck: steps.find((it) => !it.done)?.step }
}
