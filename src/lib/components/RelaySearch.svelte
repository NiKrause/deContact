<script>
    /**
     * @component What the search for relays did (lib/network/relay-search.js), under the
     * connected peers in the header's toggletip and in Settings → Network. When a phone finds
     * no relay, it says where it stopped:
     *
     * - how many relays were remembered from an earlier start;
     * - whether Aleph was asked, which of its hosts did not answer and why, and whether it was reached, answered with an error, or
     *   answered. With an answer, what it held, as the app sorts it out: its registrations,
     *   the current ones, deContact's own and the ones that passed the check; then how many
     *   relays were taken. A newest registration older than a day by this device's clock asks
     *   whether the clock is right;
     * - what became of each relay last, with the reason when a dial or a reservation failed.
     *
     * Plain text throughout. Error messages come as the browser or libp2p gave them.
     */
    import { _, formatTime } from '#lib/i18n/index.js'
    import { relaySearch } from '#lib/network/relay-search.js'
    import { shortId } from '#lib/network/peer-list.js'

    const HOUR_MS = 60 * 60 * 1000
    /** how old a registration may be: @le-space/aleph-bootstrap's DEFAULT_BOOTSTRAP_MAX_AGE_MS */
    const DAY_MS = 24 * HOUR_MS

    const remembered = $derived($relaySearch.remembered)
    const aleph = $derived($relaySearch.aleph)
    const funnel = $derived(aleph?.funnel)
    /** hours since the newest registration, when none of them counts as current */
    const clockHours = $derived(
        funnel && funnel.posts > 0 && funnel.current === 0 && funnel.newestAt && Date.now() - funnel.newestAt > DAY_MS
            ? Math.round((Date.now() - funnel.newestAt) / HOUR_MS)
            : undefined
    )
    const relays = $derived(Object.entries($relaySearch.relays))
    const searched = $derived(remembered !== undefined || aleph !== undefined || relays.length > 0)

    /** each host of Aleph that did not answer, and why */
    const failures = $derived((aleph?.failures ?? []).map(({ host, status, error }) => `${host}: ${status ? `HTTP ${status}` : (error ?? '')}`).join('; '))

    /** the line on Aleph */
    const alephLine = $derived.by(() => {
        if (!aleph) return remembered !== undefined ? $_('relaySearch.alephNotAsked') : undefined
        const time = formatTime(aleph.at)
        if (aleph.state === 'asking') return $_('relaySearch.alephAsking', { time })
        if (aleph.state === 'failed') return $_('relaySearch.alephFailed', { error: failures, time })
        return funnel ? $_('relaySearch.alephAnswered', { ...funnel, host: aleph.host, time }) : undefined
    })
</script>

{#if searched}
    <div class="relay-search" data-testid="relay-search">
        <p class="title">{$_('relaySearch.title')}</p>
        <ul>
            {#if remembered !== undefined}
                <li data-testid="relay-search-remembered">{$_('relaySearch.remembered', { count: remembered })}</li>
            {/if}
            {#if alephLine}
                <li data-testid="relay-search-aleph" data-state={aleph?.state ?? 'not-asked'} class:problem={aleph?.state === 'failed'}>{alephLine}</li>
            {/if}
            {#if failures && aleph?.state !== 'failed'}
                <li data-testid="relay-search-skipped">{$_('relaySearch.alephSkipped', { error: failures })}</li>
            {/if}
            {#if funnel?.checkError}
                <li class="problem" data-testid="relay-search-check">{$_('relaySearch.checkFailed', { error: funnel.checkError })}</li>
            {/if}
            {#if aleph?.found !== undefined}
                <li data-testid="relay-search-found">{$_('relaySearch.alephFound', { count: aleph.found })}</li>
            {/if}
            {#if clockHours !== undefined}
                <li class="problem" data-testid="relay-search-clock">{$_('relaySearch.clock', { hours: clockHours })}</li>
            {/if}
            {#each relays as [id, note] (id)}
                <li class="relay" data-testid="relay-search-relay" data-state={note.state} class:problem={note.state === 'unreachable' || note.state === 'refused' || note.state === 'no-hop'}>
                    <span class="kind">{$_('peers.kind.relay')}</span>
                    <code class="id">{shortId(id)}</code>
                    {$_('relaySearch.relay', { state: $_(`relaySearch.state.${note.state}`), time: formatTime(note.at) })}
                    {#if note.error}<span class="error">{note.error}</span>{/if}
                </li>
            {/each}
        </ul>
    </div>
{/if}

<style>
    .relay-search {
        display: flex;
        flex-direction: column;
        gap: 0.5rem;
        min-width: 0;
        padding-top: 0.5rem;
        border-top: 1px solid var(--cds-border-subtle, #e0e0e0);
    }
    .title {
        font-size: 0.875rem;
        font-weight: 600;
    }
    ul {
        display: flex;
        flex-direction: column;
        gap: 0.375rem;
    }
    li {
        font-size: 0.75rem;
        line-height: 1.34;
        overflow-wrap: anywhere;
    }
    .problem {
        color: var(--cds-text-error, #da1e28);
    }
    .kind {
        font-weight: 600;
    }
    .id {
        font-family: var(--cds-code-01-font-family, 'IBM Plex Mono', monospace);
    }
    .error {
        display: block;
        color: var(--cds-text-secondary, #525252);
    }
</style>
