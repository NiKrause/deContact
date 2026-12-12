import { describe, expect, it } from 'vitest'
import { ONBOARDING_STEPS, onboardingHeadline, onboardingSteps } from './onboarding-steps.js'

const doneOf = (state) => onboardingSteps(state).steps.map(({ done }) => done)
const statesOf = (state) => Object.fromEntries(onboardingSteps(state).steps.map(({ step, state }) => [step, state]))
const here = { link: 'valid', me: 'did:me' }

describe('where an invitation link waits', () => {
    it('at the identity, before anything else', () => {
        expect(onboardingSteps({})).toEqual({
            steps: ONBOARDING_STEPS.map((step) => ({ step, done: false, state: step === 'link' || step === 'identity' ? 'doing' : 'waiting' })),
            stuck: 'identity'
        })
        // a node that runs without an identity counts for nothing yet
        expect(onboardingSteps({ link: 'valid', started: true, relays: 2 }).stuck).toBe('identity')
    })

    it('at the node, the relay and the request, in this order', () => {
        expect(onboardingSteps(here).stuck).toBe('node')
        expect(onboardingSteps({ ...here, started: true }).stuck).toBe('relay')
        expect(onboardingSteps({ ...here, started: true, relays: 1 }).stuck).toBe('request')
        expect(doneOf({ ...here, started: true, relays: 1 })).toEqual([true, true, true, true, false, false])
        expect(statesOf({ ...here, started: true, relays: 1 })).toEqual({ link: 'done', identity: 'done', node: 'done', relay: 'done', request: 'doing', card: 'waiting' })
    })

    it('at the card once the other device got the request, and nowhere once the card is here', () => {
        expect(onboardingSteps({ ...here, started: true, relays: 3, delivered: true }).stuck).toBe('card')
        expect(onboardingSteps({ ...here, started: true, relays: 3, delivered: true, cardArrived: true }).stuck).toBeUndefined()
        // the card counts for every step before it
        expect(doneOf({ me: 'did:me', cardArrived: true })).toEqual([true, true, true, true, true, true])
    })
})

describe('a link that expired, or lost a part', () => {
    it('is the problem, and the way goes on beside it: the inviter is asked', () => {
        for (const link of ['expired', 'invalid']) {
            const waiting = onboardingSteps({ link, me: 'did:me', started: true, relays: 1 })
            expect(waiting.problem).toBe(link)
            expect(waiting.stuck).toBe('request')
            expect(statesOf({ link, me: 'did:me', started: true, relays: 1 })).toMatchObject({ link: 'problem', relay: 'done', request: 'doing' })
        }
        expect(onboardingSteps(here).problem).toBeUndefined()
    })

    it('is no problem any more once the card is here: the inviter said yes', () => {
        const arrived = onboardingSteps({ link: 'expired', me: 'did:me', cardArrived: true })
        expect(arrived.problem).toBeUndefined()
        expect(arrived.steps.every((it) => it.state === 'done')).toBe(true)
    })
})

describe('the steps in one line', () => {
    it('names the step it is at and counts the ones done', () => {
        expect(onboardingHeadline(onboardingSteps({}))).toEqual({ step: 'identity', state: 'doing', done: 0, total: 6 })
        expect(onboardingHeadline(onboardingSteps({ ...here, started: true, relays: 1 }))).toEqual({ step: 'request', state: 'doing', done: 4, total: 6 })
    })

    it('says that it takes long, at the same step', () => {
        expect(onboardingHeadline(onboardingSteps({ ...here, started: true }), true)).toEqual({ step: 'relay', state: 'late', done: 3, total: 6 })
    })

    it('is done once the card is here', () => {
        expect(onboardingHeadline(onboardingSteps({ cardArrived: true }), true)).toEqual({ step: undefined, state: 'done', done: 6, total: 6 })
    })
})
