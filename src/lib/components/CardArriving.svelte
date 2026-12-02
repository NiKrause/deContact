<script>
    /**
     * @component The inviter's card on its way (OnBoarding.svelte): the shape of a business
     * card, still empty, and under it the steps it takes, ticked off one by one as they are done
     * (onboarding-steps.js), so the person sees it come instead of a form and a spinner.
     *
     * - The step it is at pulses; a done one gets its tick drawn; the ones ahead wait as dots.
     * - The line under the steps says the same in a sentence, with what the steps leave out
     *   (how many relays, how often the other phone was asked), and is what a screen reader hears.
     * - A step that has not moved on for a while (`stalled`): a hint for that step and, from
     *   the relay on, the relay search (RelaySearch.svelte).
     * - Where the system asks for less motion nothing moves: the shape stands still, the step it
     *   is at shows a ring, a tick is simply there.
     */
    import RelaySearch from './RelaySearch.svelte'
    import { _, formatTime } from '#lib/i18n/index.js'

    /**
     * @type {{ steps: { step: string, done: boolean }[], stuck?: string, stalled?: boolean, stuckSince?: number,
     *   reach: { key: string, values?: Record<string, unknown> } }}
     *   steps, stuck: onboardingSteps; stalled: the step it is at took too long, since stuckSince;
     *   reach: the sentence for the state it is in
     */
    let { steps, stuck, stalled = false, stuckSince, reach } = $props()
</script>

<div class="arriving" data-testid="card-arriving">
    <div class="shape" aria-hidden="true">
        <span class="bar name"></span>
        <span class="bar title"></span>
        <span class="photo"></span>
        <span class="bar line one"></span>
        <span class="bar line two"></span>
        <span class="bar line three"></span>
    </div>

    <div class="status">
        <h3 data-testid="waiting-for-phone">{$_('onboarding.onTheWay')}</h3>
        <ol class="steps" aria-label={$_('onboarding.stall.title')}>
            {#each steps as { step, done } (step)}
                <li class:done class:current={step === stuck} data-testid="onboarding-step-{step}" data-done={done}>
                    <span class="mark" aria-hidden="true">
                        {#if done}
                            <svg class="tick" viewBox="0 0 16 16" width="16" height="16"><path d="M3 8.5l3.2 3.2L13 5" /></svg>
                        {:else if step === stuck}
                            <span class="pulse"></span>
                        {:else}
                            <span class="dot"></span>
                        {/if}
                    </span>
                    <span>
                        {$_(`onboarding.stall.${step}`)}
                        {#if stalled && step === stuck && stuckSince}<span class="since">{$_('onboarding.stall.since', { time: formatTime(stuckSince) })}</span>{/if}
                    </span>
                </li>
            {/each}
        </ol>
        <p class="reach" role="status" data-testid="onboarding-reach">{$_(reach.key, reach.values)}</p>
        {#if stalled && stuck}
            <div class="stall" data-testid="onboarding-stall" data-stuck={stuck}>
                <p>{$_(`onboarding.stall.hint.${stuck}`)}</p>
                {#if stuck !== 'identity' && stuck !== 'node'}
                    <RelaySearch />
                {/if}
            </div>
        {/if}
    </div>
</div>

<style>
    .arriving {
        display: flex;
        flex-direction: column;
        gap: 1.5rem;
    }
    /* a business card, 85 × 55 mm, still empty: what will be on it as soft bars */
    .shape {
        position: relative;
        width: 100%;
        max-width: 34rem;
        aspect-ratio: 85 / 55;
        border-radius: 0.75rem;
        overflow: hidden;
        background: var(--cds-layer-01, var(--cds-ui-01, #f4f4f4));
        box-shadow: 0 0.5rem 2rem rgba(0, 0, 0, 0.2);
    }
    /* a light passing over it, while it waits */
    .shape::after {
        content: '';
        position: absolute;
        inset: 0;
        background: linear-gradient(100deg, transparent 30%, rgba(255, 255, 255, 0.18) 50%, transparent 70%);
        transform: translateX(-100%);
        animation: pass 1.8s ease-in-out infinite;
    }
    .bar,
    .photo {
        position: absolute;
        border-radius: 0.25rem;
        background: var(--cds-skeleton-02, var(--cds-layer-accent-01, var(--cds-ui-03, #c6c6c6)));
        opacity: 0.6;
    }
    .name {
        left: 8%;
        top: 16%;
        width: 46%;
        height: 9%;
    }
    .title {
        left: 8%;
        top: 30%;
        width: 30%;
        height: 5%;
    }
    .photo {
        right: 8%;
        top: 12%;
        width: 16%;
        aspect-ratio: 1;
        border-radius: 50%;
    }
    .line {
        left: 8%;
        height: 4%;
    }
    .one {
        top: 58%;
        width: 40%;
    }
    .two {
        top: 68%;
        width: 52%;
    }
    .three {
        top: 78%;
        width: 34%;
    }
    .status {
        display: flex;
        flex-direction: column;
        gap: 0.75rem;
    }
    /* a status line, not a title */
    h3 {
        font-size: 1.25rem;
        line-height: 1.4;
    }
    .steps {
        list-style: none;
        margin: 0;
        padding: 0;
        display: grid;
        gap: 0.5rem;
    }
    .steps li {
        display: flex;
        align-items: center;
        gap: 0.75rem;
        color: var(--cds-text-secondary);
        transition: color 300ms ease;
    }
    .steps li.done,
    .steps li.current {
        color: var(--cds-text-primary);
    }
    .steps li.current {
        font-weight: 600;
    }
    .mark {
        flex: none;
        display: grid;
        place-items: center;
        width: 1.25rem;
        height: 1.25rem;
    }
    .dot {
        width: 0.375rem;
        height: 0.375rem;
        border-radius: 50%;
        background: currentColor;
        opacity: 0.5;
    }
    /* the step it is at: a point that breathes */
    .pulse {
        width: 0.625rem;
        height: 0.625rem;
        border-radius: 50%;
        background: var(--cds-interactive-01, #0f62fe);
        box-shadow: 0 0 0 0 var(--cds-interactive-01, #0f62fe);
        animation: breathe 1.4s ease-out infinite;
    }
    /* done: the tick drawn, once */
    .tick {
        fill: none;
        stroke: var(--cds-support-success, #24a148);
        stroke-width: 2;
        stroke-linecap: round;
        stroke-linejoin: round;
        stroke-dasharray: 16;
        stroke-dashoffset: 16;
        animation: draw 350ms ease-out forwards;
    }
    .since {
        font-weight: 400;
        color: var(--cds-text-secondary);
    }
    .reach {
        color: var(--cds-text-secondary);
        font-size: 0.875rem;
    }
    /* where it waits too long: quiet, under the steps */
    .stall {
        display: flex;
        flex-direction: column;
        gap: 0.5rem;
        padding: 0.75rem 1rem;
        border-left: 3px solid var(--cds-support-warning, #f1c21b);
        background: var(--cds-layer-01, var(--cds-ui-01, #262626));
        font-size: 0.875rem;
    }
    @keyframes pass {
        to {
            transform: translateX(100%);
        }
    }
    @keyframes breathe {
        to {
            box-shadow: 0 0 0 0.5rem transparent;
        }
    }
    @keyframes draw {
        to {
            stroke-dashoffset: 0;
        }
    }
    @media (prefers-reduced-motion: reduce) {
        .shape::after {
            animation: none;
            display: none;
        }
        .pulse {
            animation: none;
            box-shadow: 0 0 0 0.2rem color-mix(in srgb, var(--cds-interactive-01, #0f62fe) 35%, transparent);
        }
        .tick {
            animation: none;
            stroke-dashoffset: 0;
        }
    }
</style>
