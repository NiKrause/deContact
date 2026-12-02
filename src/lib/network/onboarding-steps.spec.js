import { describe, expect, it } from 'vitest'
import { ONBOARDING_STEPS, onboardingSteps } from './onboarding-steps.js'

const doneOf = (state) => onboardingSteps(state).steps.map(({ done }) => done)

describe('where an invitation link waits', () => {
    it('at the identity, before anything else', () => {
        expect(onboardingSteps({})).toEqual({ steps: ONBOARDING_STEPS.map((step) => ({ step, done: false })), stuck: 'identity' })
        // a node that runs without an identity counts for nothing yet
        expect(onboardingSteps({ started: true, relays: 2 }).stuck).toBe('identity')
    })

    it('at the node, the relay and the request, in this order', () => {
        expect(onboardingSteps({ me: 'did:me' }).stuck).toBe('node')
        expect(onboardingSteps({ me: 'did:me', started: true }).stuck).toBe('relay')
        expect(onboardingSteps({ me: 'did:me', started: true, relays: 1 }).stuck).toBe('request')
        expect(doneOf({ me: 'did:me', started: true, relays: 1 })).toEqual([true, true, true, false, false])
    })

    it('at the card once the other phone got the request, and nowhere once the card is here', () => {
        expect(onboardingSteps({ me: 'did:me', started: true, relays: 3, delivered: true }).stuck).toBe('card')
        expect(onboardingSteps({ me: 'did:me', started: true, relays: 3, delivered: true, cardArrived: true }).stuck).toBeUndefined()
        // the card counts for every step before it
        expect(doneOf({ me: 'did:me', cardArrived: true })).toEqual([true, true, true, true, true])
    })
})
