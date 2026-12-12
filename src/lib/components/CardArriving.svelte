<script>
    /**
     * @component The inviter's card on its way (OnBoarding.svelte): the shape of a business
     * card, still empty, and under it one line that says which step it is at and how far that
     * is (onboarding-steps.js), as the code dialog does (ReadinessList.svelte). The line moves
     * on by itself, so the person sees it come instead of a form and a spinner.
     *
     * - A tap on the line opens the steps: done (a tick), the one it is at (a point that
     *   breathes), the ones ahead (dots), and under them what the steps leave out: how many
     *   relays, how often the other device was asked. Nobody has to read them.
     * - A step that has not moved on for a while (`stalled`): the line turns amber and a hint
     *   for that step shows, in plain words; from the relay on, the opened steps also hold the
     *   relay search (RelaySearch.svelte).
     * - A link that expired, or lost a part on its way (`problem`): the title and a sentence say
     *   so instead of "on its way", and the steps have it as their first line. The inviter is
     *   then asked as for any request.
     * - Where the system asks for less motion nothing moves: the shape stands still, the step it
     *   is at shows a ring, a tick is simply there.
     */
    import ChevronDown from 'carbon-icons-svelte/lib/ChevronDown.svelte'
    import WarningAltFilled from 'carbon-icons-svelte/lib/WarningAltFilled.svelte'
    import RelaySearch from './RelaySearch.svelte'
    import { onboardingHeadline } from '#lib/network/onboarding-steps.js'
    import { ONBOARDING_TOKEN_TTL_MS } from '#lib/network/contact-messages.js'
    import { _, formatTime } from '#lib/i18n/index.js'

    /**
     * @type {{ steps: { step: string, done: boolean, state: string }[], stuck?: string, problem?: 'expired' | 'invalid',
     *   stalled?: boolean, stuckSince?: number, reach: { key: string, values?: Record<string, unknown> } }}
     *   steps, stuck, problem: onboardingSteps; stalled: the step it is at took too long, since
     *   stuckSince; reach: the sentence for the state it is in
     */
    let { steps, stuck, problem, stalled = false, stuckSince, reach } = $props()

    const headline = $derived(onboardingHeadline({ steps, stuck }, stalled))
    /** the line: the step it is at, in words that need no relay; a link that expired waits for the inviter's answer */
    const now = $derived($_(`onboarding.now.${problem && headline.step === 'card' ? 'asked' : (headline.step ?? 'card')}`))
    /** amber: it takes long, or the link is not what it was */
    const amber = $derived(headline.state === 'late' || Boolean(problem))
    let open = $state(false)
    /** how long an invitation link works, for the sentence about one that expired */
    const hours = Math.round(ONBOARDING_TOKEN_TTL_MS / 3_600_000)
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
        <h3 data-testid="waiting-for-phone">{problem ? $_(`onboarding.link.${problem}.title`) : $_('onboarding.onTheWay')}</h3>
        {#if problem}
            <p class="link-problem" data-testid="onboarding-link-problem" data-problem={problem}>{$_(`onboarding.link.${problem}.text`, { hours })}</p>
        {/if}
        <div class="progress">
            <button type="button" class="now-line" aria-expanded={open} aria-controls="onboarding-steps" data-state={headline.state} data-testid="onboarding-line"
                    onclick={() => (open = !open)}>
                <span class="mark" aria-hidden="true">
                    {#if headline.state === 'late'}
                        <WarningAltFilled size={20} class="late" />
                    {:else}
                        <span class="pulse"></span>
                    {/if}
                </span>
                <span class="now" data-testid="onboarding-now">{now}</span>
                <span class="count">{$_('readiness.count', { n: Math.min(headline.done + 1, headline.total), total: headline.total })}</span>
                <ChevronDown size={16} class={open ? 'chevron turned' : 'chevron'} aria-hidden="true" />
            </button>
            <span class="track" class:amber aria-hidden="true"><span style:width="{(headline.done / headline.total) * 100}%"></span></span>
            <!-- a screen reader hears the line as it moves on, without the button being read again -->
            <p class="bx--visually-hidden" role="status">{now}</p>
            <!-- in the page before it says anything, so that a screen reader reads what it says then -->
            <div role="status">
                {#if stalled && stuck && !problem}
                    <p class="stall" data-testid="onboarding-stall" data-stuck={stuck}>{$_(`onboarding.stall.hint.${stuck}`)}</p>
                {/if}
            </div>
            <div class="details" id="onboarding-steps" hidden={!open} data-testid="onboarding-details">
                <ol class="steps" aria-label={$_('onboarding.stall.title')}>
                    {#each steps as { step, done, state } (step)}
                        <li class:done class:current={state === 'doing'} class:problem={state === 'problem'} data-testid="onboarding-step-{step}" data-done={done} data-state={state}>
                            <span class="mark" aria-hidden="true">
                                {#if done}
                                    <svg class="tick" viewBox="0 0 16 16" width="16" height="16"><path d="M3 8.5l3.2 3.2L13 5" /></svg>
                                {:else if state === 'problem'}
                                    <WarningAltFilled size={16} class="late" />
                                {:else if state === 'doing'}
                                    <span class="pulse"></span>
                                {:else}
                                    <span class="dot"></span>
                                {/if}
                            </span>
                            <span>
                                {state === 'problem' && problem ? $_(`onboarding.link.${problem}.step`) : $_(`onboarding.stall.${step}`)}
                                {#if stalled && step === stuck && stuckSince}<span class="since">{$_('onboarding.stall.since', { time: formatTime(stuckSince) })}</span>{/if}
                            </span>
                        </li>
                    {/each}
                </ol>
                <p class="reach" data-testid="onboarding-reach">{$_(reach.key, reach.values)}</p>
                {#if stalled && stuck && stuck !== 'identity' && stuck !== 'node'}
                    <RelaySearch />
                {/if}
            </div>
        </div>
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
    /* a link that expired: what that means, under the title */
    .link-problem {
        padding: 0.75rem 1rem;
        border-left: 3px solid var(--cds-support-warning, #f1c21b);
        background: var(--cds-layer-01, var(--cds-ui-01, #262626));
    }
    .progress {
        background: var(--cds-layer-01, var(--cds-ui-01, #262626));
    }
    /* the step it is at, in one line: a tap opens the steps */
    .now-line {
        display: flex;
        align-items: center;
        gap: 0.75rem;
        width: 100%;
        min-height: 3rem;
        padding: 0 0.875rem;
        border: 0;
        background: none;
        color: inherit;
        font: inherit;
        text-align: left;
        cursor: pointer;
    }
    .now-line:focus-visible {
        outline: 2px solid var(--cds-focus, #0f62fe);
        outline-offset: -2px;
    }
    .now {
        flex: 1 1 auto;
        min-width: 0;
        font-weight: 600;
    }
    .count {
        flex: none;
        font-size: 0.875rem;
        color: var(--cds-text-secondary);
    }
    .now-line :global(.chevron) {
        flex: none;
        transition: transform 150ms ease;
    }
    .now-line :global(.chevron.turned) {
        transform: rotate(180deg);
    }
    /* how far it is, under the line; amber when it takes long or the link is not what it was */
    .track {
        display: block;
        height: 2px;
        background: var(--cds-border-subtle-01, var(--cds-ui-03, #525252));
    }
    .track span {
        display: block;
        height: 100%;
        background: var(--cds-interactive-01, #0f62fe);
        transition: width 300ms ease;
    }
    .track.amber span {
        background: var(--cds-support-warning, #f1c21b);
    }
    .details {
        display: flex;
        flex-direction: column;
        gap: 0.75rem;
        padding: 0.75rem 0.875rem;
        font-size: 0.875rem;
    }
    .details[hidden] {
        display: none;
    }
    :global(svg.late) {
        fill: var(--cds-support-warning, #f1c21b);
    }
    /* the mark inside the yellow triangle, dark on it in either theme, as in Carbon's notices */
    :global(svg.late [data-icon-path="inner-path"]) {
        fill: #000;
        opacity: 1;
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
    .steps li.problem,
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
    }
    /* where it waits too long: what the person can do, under the line */
    .stall {
        padding: 0.75rem 0.875rem;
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
        .now-line :global(.chevron),
        .track span {
            transition: none;
        }
    }
</style>
