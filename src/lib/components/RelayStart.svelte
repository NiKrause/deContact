<script>
    /**
     * @component Starting a relay of one's own (lib/network/relay-start.js), opened from the
     * peers' toggletip (OwnRelayOffer.svelte) or Settings → Network (OwnRelays.svelte). Three
     * steps, each ticked off when done: connect the account that pays (MetaMask), check what the
     * server costs and how long the credits last, start. The start goes on when the dialog is
     * closed; once the relay answers, deContact enters it as the person's own and the business
     * card names it.
     *
     * The costs stand in credits, as Aleph prices them, and beside each figure in US dollars and
     * euros (#320, relay-start.js moneyOf), with a line that says where the figures are from.
     */
    import { Button, ComposedModal, InlineLoading, ModalBody, ModalFooter, ModalHeader } from 'carbon-components-svelte'
    import { _, currentLocale } from '#lib/i18n/index.js'
    import { shortId } from '#lib/network/peer-list.js'
    import { addOwnRelay } from '#lib/network/p2p-operations.js'
    import {
        PARTS,
        amountText,
        closeRelayStart,
        connectAccount,
        costsOf,
        moneyOf,
        partOf,
        relayStart,
        searchAgain,
        startRelay,
        stepOf
    } from '#lib/network/relay-start.js'

    const step = $derived(stepOf($relayStart.state, $relayStart))
    const costs = $derived(costsOf($relayStart.state))
    const money = $derived(moneyOf($relayStart.state))
    const part = $derived(partOf($relayStart.state?.deploymentProgress, $relayStart.asking))
    const connecting = $derived(Boolean($relayStart.state?.busy?.connectingWallet))
    const account = $derived($relayStart.state?.wallet?.address ?? '')
    /** what the controller said went wrong, while connecting or checking */
    const problem = $derived(step === 'connect' || step === 'costs' ? ($relayStart.state?.errorText ?? null) : null)
    /** how far along: 1 connect, 2 costs, 3 starting, 4 done */
    const stage = $derived({ connect: 1, noWallet: 1, costs: 2, starting: 3, failed: 3, done: 4 }[step])

    const number = (/** @type {number | null} */ value) =>
        value === null ? '–' : new Intl.NumberFormat(currentLocale(), { maximumFractionDigits: 0 }).format(value)
    const shortAccount = (/** @type {string} */ address) => (address.length > 12 ? `${address.slice(0, 6)}…${address.slice(-4)}` : address)
    const about = (/** @type {import('#lib/network/relay-start.js').Amount | null} */ amount) => amountText(amount, currentLocale())
    /** the day the euro rate is of, as people write a date */
    const rateDay = $derived(
        money.rate ? new Intl.DateTimeFormat(currentLocale(), { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(`${money.rate.date}T00:00:00Z`)) : ''
    )
    const hostOf = (/** @type {string} */ address) => new URL(address).host
    const days = $derived(costs.days === null ? '–' : $_('relayStart.costs.lastsValue', { count: costs.days }))

    /** a step's mark: done, now, or still to come */
    const markOf = (/** @type {number} */ n) => (stage > n ? 'done' : stage === n ? 'now' : 'later')
</script>

{#snippet check()}
    <svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M2 5.2l2 2 4-4.4"></path></svg>
{/snippet}

{#if $relayStart.open}
    <ComposedModal open size="sm" class="relay-start" data-testid="relay-start" on:close={closeRelayStart}>
        <ModalHeader label={$_('relayStart.dialog.eyebrow')} title={$_('relayStart.dialog.title')} iconDescription={$_('relayStart.dialog.close')} />
        <ModalBody>
            <p class="intro">{$_('relayStart.dialog.intro')}</p>
            <ol class="steps">
                <li data-testid="relay-start-step" data-step="connect" data-mark={markOf(1)}>
                    <span class="mark {markOf(1)}" aria-hidden="true">{#if markOf(1) === 'done'}{@render check()}{/if}</span>
                    <div class="body">
                        <h3>{$_('relayStart.connect.title')}</h3>
                        {#if step === 'connect'}
                            <p>{$_('relayStart.connect.text')}</p>
                        {:else if step === 'noWallet'}
                            <p class="error" data-testid="relay-start-no-wallet">{$_('relayStart.connect.none')}</p>
                            <Button kind="ghost" size="small" class="flush" on:click={searchAgain}>{$_('relayStart.connect.again')}</Button>
                        {:else if account}
                            <p data-testid="relay-start-account">{$_('relayStart.connect.connected', { account: shortAccount(account) })}</p>
                        {/if}
                    </div>
                </li>
                <li data-testid="relay-start-step" data-step="costs" data-mark={markOf(2)}>
                    <span class="mark {markOf(2)}" aria-hidden="true">{#if markOf(2) === 'done'}{@render check()}{/if}</span>
                    <div class="body">
                        <h3>{$_('relayStart.costs.title')}</h3>
                        {#if step === 'costs'}
                            {#if costs.perDay === null || costs.balance === null}
                                <InlineLoading description={$_('relayStart.costs.loading')} />
                            {:else}
                                <dl class="costs" data-testid="relay-start-costs">
                                    {#if costs.vcpus !== null && costs.memoryGiB !== null}
                                        <div><dt>{$_('relayStart.costs.server')}</dt><dd>{$_('relayStart.costs.serverSpec', { vcpus: costs.vcpus, memory: costs.memoryGiB })}</dd></div>
                                    {/if}
                                    <div>
                                        <dt>{$_('relayStart.costs.perDay')}</dt>
                                        <dd>
                                            <span>{$_('relayStart.costs.perDayValue', { credits: number(costs.perDay) })}</span>
                                            {#if money.perDay}<span class="money" data-testid="relay-start-per-day-money">{about(money.perDay)}</span>{/if}
                                        </dd>
                                    </div>
                                    {#if money.perMonth}
                                        <div><dt>{$_('relayStart.costs.perMonth')}</dt><dd data-testid="relay-start-per-month">{about(money.perMonth)}</dd></div>
                                    {/if}
                                    <div>
                                        <dt>{$_('relayStart.costs.balance')}</dt>
                                        <dd>
                                            <span>{$_('relayStart.costs.balanceValue', { credits: number(costs.balance) })}</span>
                                            {#if money.balance}<span class="money" data-testid="relay-start-balance-money">{about(money.balance)}</span>{/if}
                                        </dd>
                                    </div>
                                    <div><dt>{$_('relayStart.costs.lasts')}</dt><dd data-testid="relay-start-days">{days}</dd></div>
                                </dl>
                                {#if money.perDay}
                                    <!-- where the figures are from: the ratio, the price, the rate of the day -->
                                    <p class="note sources" data-testid="relay-start-sources">
                                        {#if money.creditsPerUsd}
                                            <span>{$_('relayStart.costs.sources.ratio', { credits: number(money.creditsPerUsd) })}{#if money.creditsPerUsdSource}{' '}(<a href={money.creditsPerUsdSource} target="_blank" rel="noopener noreferrer" data-testid="relay-start-source-ratio">{$_('relayStart.costs.sources.ratioLink')}</a>){/if}.</span>
                                        {/if}
                                        {#if money.pricingSource}
                                            <span>{$_('relayStart.costs.sources.price')}{' '}<a href={money.pricingSource} target="_blank" rel="noopener noreferrer" data-testid="relay-start-source-price">{$_('relayStart.costs.sources.priceLink')}</a>.</span>
                                        {/if}
                                        {#if money.rate}
                                            <span>{$_('relayStart.costs.sources.rate', { date: rateDay })}{' '}(<a href={money.rate.source} target="_blank" rel="noopener noreferrer" data-testid="relay-start-source-rate">{hostOf(money.rate.source)}</a>).</span>
                                        {:else}
                                            <span data-testid="relay-start-no-rate">{$_('relayStart.costs.sources.noRate')}</span>
                                        {/if}
                                    </p>
                                {/if}
                                <p class="note">{costs.enough ? $_('relayStart.costs.end') : $_('relayStart.costs.short')}</p>
                            {/if}
                        {:else if stage > 2}
                            <p>{$_('relayStart.costs.summary', { credits: number(costs.perDay), days })}</p>
                        {/if}
                    </div>
                </li>
                <li data-testid="relay-start-step" data-step="start" data-mark={markOf(3)}>
                    <span class="mark {markOf(3)}" aria-hidden="true">{#if markOf(3) === 'done'}{@render check()}{/if}</span>
                    <div class="body">
                        <h3>{$_('relayStart.run.title')}</h3>
                        {#if step === 'starting'}
                            <ul class="parts" data-testid="relay-start-parts">
                                {#each PARTS as name, i (name)}
                                    <li class={i < part ? 'done' : i === part ? 'now' : 'later'} data-part={name} aria-current={i === part ? 'step' : undefined}>
                                        <span class="dot" aria-hidden="true"></span>
                                        {$_(`relayStart.run.parts.${name}`)}{i === part ? ' …' : ''}
                                    </li>
                                {/each}
                            </ul>
                            <p class="note">{$_('relayStart.run.wait')}</p>
                        {:else if step === 'done'}
                            <div class="finished" data-testid="relay-start-done">
                                <p class="head"><span class="ok" aria-hidden="true"></span><strong>{$_('relayStart.running')}</strong></p>
                                <code>{shortId($relayStart.relayId ?? '')}</code>
                                <p>{$_('relayStart.run.done')}</p>
                            </div>
                        {:else if step === 'failed'}
                            <p class="error" data-testid="relay-start-failed">
                                {$relayStart.state?.lastDeploymentHash ? $_('relayStart.run.noAnswer') : $_('relayStart.run.failed')}
                                {#if $relayStart.error}<span class="reason">{$relayStart.error}</span>{/if}
                            </p>
                        {/if}
                    </div>
                </li>
            </ol>
            {#if problem}<p class="error" role="alert">{problem}</p>{/if}
        </ModalBody>
        <ModalFooter>
            {#if step === 'connect'}
                <Button kind="secondary" on:click={closeRelayStart}>{$_('relayStart.dialog.cancel')}</Button>
                <Button kind="primary" disabled={connecting} on:click={connectAccount} data-testid="relay-start-connect">
                    {connecting ? $_('relayStart.connect.connecting') : $_('relayStart.connect.button')}
                </Button>
            {:else if step === 'noWallet'}
                <Button kind="secondary" on:click={closeRelayStart}>{$_('relayStart.dialog.cancel')}</Button>
                <Button kind="primary" href="#/settings/network" on:click={closeRelayStart} data-testid="relay-start-enter">{$_('relayStart.enter')}</Button>
            {:else if step === 'costs'}
                <Button kind="secondary" on:click={closeRelayStart}>{$_('relayStart.dialog.cancel')}</Button>
                <Button kind="primary" disabled={!costs.enough} on:click={() => startRelay(addOwnRelay)} data-testid="relay-start-go">{$_('relayStart.start')}</Button>
            {:else if step === 'starting'}
                <Button kind="secondary" on:click={closeRelayStart} data-testid="relay-start-close">{$_('relayStart.run.closeRunning')}</Button>
            {:else if step === 'failed'}
                <Button kind="secondary" on:click={closeRelayStart}>{$_('relayStart.dialog.close')}</Button>
            {:else}
                <Button kind="secondary" on:click={closeRelayStart}>{$_('relayStart.dialog.close')}</Button>
                <Button kind="primary" href="#/settings/network" on:click={closeRelayStart} data-testid="relay-start-view">{$_('relayStart.run.view')}</Button>
            {/if}
        </ModalFooter>
    </ComposedModal>
{/if}

<style>
    .intro {
        margin-bottom: 1.5rem;
        color: var(--cds-text-secondary, #525252);
    }
    .steps {
        display: flex;
        flex-direction: column;
        gap: 1.25rem;
        padding-right: 0;
    }
    .steps > li {
        display: flex;
        gap: 0.75rem;
    }
    .mark {
        flex: none;
        display: flex;
        align-items: center;
        justify-content: center;
        width: 1rem;
        min-width: 1rem;
        height: 1rem;
        margin-top: 0.0625rem;
        padding: 0;
        border-radius: 50%;
        box-sizing: border-box;
        border: 2px solid var(--cds-icon-secondary, #a8a8a8);
        color: var(--cds-background, #262626);
    }
    .mark.now {
        border-color: var(--cds-text-primary, #f4f4f4);
    }
    .mark.done {
        border-color: var(--cds-interactive-04, #08bdba);
        background: var(--cds-interactive-04, #08bdba);
    }
    .body {
        flex: 1;
        min-width: 0;
        display: flex;
        flex-direction: column;
        gap: 0.5rem;
    }
    h3 {
        font-size: 0.875rem;
        font-weight: 600;
    }
    .body p,
    .parts li {
        font-size: 0.875rem;
        line-height: 1.25rem;
        padding-right: 0;
    }
    .body .note {
        font-size: 0.75rem;
        line-height: 1rem;
    }
    li[data-mark='later'] h3 {
        color: var(--cds-text-secondary, #c6c6c6);
    }
    .costs {
        display: flex;
        flex-direction: column;
        background: var(--cds-layer-accent, #525252);
    }
    .costs div {
        display: flex;
        justify-content: space-between;
        gap: 0.75rem;
        padding: 0.5rem 0.75rem;
    }
    .costs div + div {
        border-top: 1px solid var(--cds-border-subtle, #6f6f6f);
    }
    .costs dt {
        color: var(--cds-text-secondary, #e0e0e0);
    }
    .costs dd {
        display: flex;
        flex-direction: column;
        align-items: flex-end;
        text-align: right;
    }
    .money {
        font-size: 0.75rem;
        line-height: 1rem;
        color: var(--cds-text-secondary, #e0e0e0);
    }
    .sources a {
        color: inherit;
        text-decoration: underline;
    }
    .note {
        color: var(--cds-text-secondary, #c6c6c6);
    }
    .parts {
        display: flex;
        flex-direction: column;
        gap: 0.5rem;
    }
    .parts li {
        display: flex;
        align-items: center;
        gap: 0.625rem;
    }
    .parts li.later {
        color: var(--cds-text-secondary, #c6c6c6);
    }
    .parts li.now {
        font-weight: 600;
    }
    .dot {
        flex: none;
        width: 0.5rem;
        height: 0.5rem;
        border-radius: 50%;
        box-sizing: border-box;
        border: 2px solid var(--cds-icon-secondary, #a8a8a8);
    }
    .parts li.now .dot {
        border-color: var(--cds-text-primary, #f4f4f4);
    }
    .parts li.done .dot {
        border-color: var(--cds-interactive-04, #08bdba);
        background: var(--cds-interactive-04, #08bdba);
    }
    .finished {
        display: flex;
        flex-direction: column;
        gap: 0.375rem;
        padding: 0.75rem;
        background: var(--cds-layer-accent, #525252);
    }
    .head {
        display: flex;
        align-items: center;
        gap: 0.5rem;
    }
    .ok {
        width: 0.5rem;
        height: 0.5rem;
        border-radius: 50%;
        background: var(--cds-support-success, #42be65);
    }
    code {
        font-family: var(--cds-code-01-font-family, 'IBM Plex Mono', monospace);
        font-size: 0.75rem;
    }
    .error {
        color: var(--cds-text-error, #ff8389);
    }
    .reason {
        display: block;
        color: var(--cds-text-secondary, #c6c6c6);
        overflow-wrap: anywhere;
    }
</style>
