/**
 * What an invitation link waits for, step by step (OnBoarding.svelte): when the line under
 * "on its way" has not moved for STALL_AFTER_MS, the screen lists the steps and marks the one
 * it hangs at, so a person (or whoever helps them) sees where it stopped instead of a spinner.
 * Under the list, the relay search (RelaySearch.svelte) says what became of Aleph and of each
 * relay. A pure rule (onboarding-steps.spec.js).
 *
 * - identity: the address book of this phone exists (the temporary identity, #97);
 * - node: this phone's libp2p runs;
 * - relay: a relay is connected;
 * - request: the inviter's phone got our request (contact-protocol.js).
 */

export const ONBOARDING_STEPS = ['identity', 'node', 'relay', 'request']
/** how long the line may stay the same before the steps are shown */
export const STALL_AFTER_MS = 20_000

/**
 * @param {{ me?: string, started?: boolean, relays?: number, delivered?: boolean }} state
 * @returns {{ steps: { step: string, done: boolean }[], stuck?: string }}
 *   stuck: the first step not done, the one it waits for
 */
export function onboardingSteps({ me, started, relays = 0, delivered }) {
    const done = {
        identity: Boolean(me),
        node: Boolean(me) && Boolean(started),
        relay: Boolean(me) && Boolean(started) && relays > 0,
        request: Boolean(me) && Boolean(started) && relays > 0 && Boolean(delivered)
    }
    const steps = ONBOARDING_STEPS.map((step) => ({ step, done: done[step] }))
    return { steps, stuck: steps.find((it) => !it.done)?.step }
}
