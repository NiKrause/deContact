<script>
    /**
     * @component What the app and the network do before "Show my code" can work (#110), in
     * one line: the step being worked on, with how far it is, the one that needs attention
     * (amber), or "Ready to scan". The line moves on by itself. A tap opens the checklist
     * under it: every step waiting (a small spinner), done (a tick) or a problem (amber, with
     * what to do). A business card without a name opens it by itself: its step has a button.
     */
    import { InlineLoading } from "carbon-components-svelte";
    import CheckmarkFilled from "carbon-icons-svelte/lib/CheckmarkFilled.svelte";
    import ChevronDown from "carbon-icons-svelte/lib/ChevronDown.svelte";
    import WarningAltFilled from "carbon-icons-svelte/lib/WarningAltFilled.svelte";
    import { STEPS, headlineOf } from "#lib/network/readiness.js";
    import { _ } from "#lib/i18n/index.js";

    /**
     * readiness: readinessOf (readiness.js); onfillcard: "Fill in my business card" was chosen
     * @type {{ readiness: ReturnType<typeof import('#lib/network/readiness.js').readinessOf>, onfillcard: () => void }}
     */
    let { readiness, onfillcard } = $props();

    const headline = $derived(headlineOf(readiness));
    /** what the line says: ready, the step under way, or the one that needs attention */
    const now = $derived(
        headline.state === "done" ? $_("readiness.ready")
            : $_(`readiness.${headline.state === "problem" ? "problem" : "doing"}.${headline.step}`)
    );
    let opened = $state(false);
    const open = $derived(opened || readiness.steps.card === "problem");
</script>

<div class="readiness">
    <button type="button" class="line" aria-expanded={open} aria-controls="readiness-steps" data-state={headline.state} data-testid="readiness-line"
            onclick={() => (opened = !open)}>
        <span class="mark" aria-hidden="true">
            {#if headline.state === "done"}
                <CheckmarkFilled size={20} class="done" />
            {:else if headline.state === "problem"}
                <WarningAltFilled size={20} class="problem" />
            {:else}
                <InlineLoading />
            {/if}
        </span>
        <span class="now" data-testid={readiness.allDone ? "readiness-summary" : "readiness-now"}>{now}</span>
        {#if headline.state !== "done"}
            <span class="count">{$_("readiness.count", { n: Math.min(headline.done + 1, headline.total), total: headline.total })}</span>
        {/if}
        <ChevronDown size={16} class={open ? "chevron turned" : "chevron"} aria-hidden="true" />
    </button>
    <span class="bar" data-state={headline.state} aria-hidden="true"><span style:width="{(headline.done / headline.total) * 100}%"></span></span>
    <!-- a screen reader hears the line as it moves on, without the button being read again -->
    <p class="bx--visually-hidden" role="status">{now}</p>
    <ol class="steps" id="readiness-steps" hidden={!open} aria-label={$_("readiness.title")} data-testid="readiness">
        {#each STEPS as step (step)}
            {@const state = readiness.steps[step]}
            <li class={state} data-testid="readiness-{step}" data-state={state}>
                <span class="mark" aria-hidden="true">
                    {#if state === "done"}
                        <CheckmarkFilled size={20} class="done" />
                    {:else if state === "problem"}
                        <WarningAltFilled size={20} class="problem" />
                    {:else}
                        <InlineLoading />
                    {/if}
                </span>
                <span class="label">
                    {$_(`readiness.${step}`)}
                    <span class="bx--visually-hidden">: {$_(`readiness.state.${state}`)}</span>
                </span>
                {#if step === "card" && state === "problem"}
                    <button type="button" class="bx--btn bx--btn--tertiary bx--btn--sm fill" onclick={onfillcard}>{$_("readiness.fillCard")}</button>
                {/if}
            </li>
        {/each}
    </ol>
</div>
{#if readiness.notReachable}
    <p class="late" role="status" data-testid="readiness-not-reachable">{$_("readiness.notReachable")}</p>
{/if}

<style>
    .readiness {
        background: var(--cds-layer-01, #393939);
    }
    .line {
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
    .line:focus-visible {
        outline: 2px solid var(--cds-focus, #fff);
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
        color: var(--cds-text-secondary, #c6c6c6);
    }
    .line :global(.chevron) {
        flex: none;
        transition: transform 150ms ease;
    }
    .line :global(.chevron.turned) {
        transform: rotate(180deg);
    }
    /* how far it is, under the line: grey while under way, amber on a problem, green when ready */
    .bar {
        display: block;
        height: 2px;
        background: var(--cds-border-subtle-01, #525252);
    }
    .bar span {
        display: block;
        height: 100%;
        background: var(--cds-text-primary, #f4f4f4);
        transition: width 300ms ease;
    }
    .bar[data-state="problem"] span {
        background: var(--cds-support-warning, #f1c21b);
    }
    .bar[data-state="done"] span {
        background: var(--cds-support-success, #42be65);
    }
    .steps {
        display: flex;
        flex-direction: column;
        gap: 0.5rem;
        margin: 0;
        padding: 0.75rem 0.875rem;
        list-style: none;
    }
    .steps[hidden] {
        display: none;
    }
    @media (prefers-reduced-motion: reduce) {
        .line :global(.chevron),
        .bar span {
            transition: none;
        }
    }
    .steps li {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 0.25rem 0.75rem;
        min-height: 2rem;
    }
    .mark {
        display: inline-flex;
        width: 1.5rem;
        justify-content: center;
        flex: none;
    }
    .mark :global(.bx--inline-loading) {
        width: auto;
        min-height: 0;
    }
    .steps li.waiting .label {
        color: var(--cds-text-secondary, #c6c6c6);
    }
    :global(svg.done) {
        fill: var(--cds-support-success, #42be65);
    }
    :global(svg.problem) {
        fill: var(--cds-support-warning, #f1c21b);
    }
    /* the mark inside the yellow triangle, dark on it in either theme, as in Carbon's notices */
    :global(svg.problem [data-icon-path="inner-path"]) {
        fill: #000;
        opacity: 1;
    }
    .fill {
        margin: 0 0 0 2.25rem;
    }
    .late {
        padding: 0.75rem 1rem;
        border-left: 3px solid var(--cds-support-warning, #f1c21b);
        background: var(--cds-layer-01, #393939);
    }
</style>
