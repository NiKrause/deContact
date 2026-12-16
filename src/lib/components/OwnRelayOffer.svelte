<script>
    /**
     * @component The last part of the peers' toggletip (PeersStatus.svelte): a relay of one's
     * own. With one, how it is doing and the way to Settings → Network, where it is managed.
     * Without, in an instance that starts relays (`relayStart`, lib/network/relay-start.js),
     * "Start a relay" first, and below it the way that was there before: where an address is
     * entered and the guide to running one. Elsewhere only that way. Settings open with an
     * address book only, and only an address book can keep a relay: before there is one, the
     * guide alone.
     */
    import { Button } from 'carbon-components-svelte'
    import ArrowRight from 'carbon-icons-svelte/lib/ArrowRight.svelte'
    import { _ } from '#lib/i18n/index.js'
    import { RELAY_GUIDE } from '#lib/guides.js'
    import { session } from '#lib/identity/session.js'
    import { shortId } from '#lib/network/peer-list.js'
    import { relaySearch } from '#lib/network/relay-search.js'
    import { openRelayStart, startsRelays } from '#lib/network/relay-start.js'
    import { myRelays, peerList } from '../../stores.js'

    /** @type {{ onLeave?: () => void }} closes the toggletip, before going elsewhere */
    let { onLeave = () => {} } = $props()

    const offer = startsRelays()
    const first = $derived($myRelays[0])
    /** what became of it last: as the search for relays noted it, else whether it is connected */
    const state = $derived(first ? ($relaySearch.relays[first.id]?.state ?? ($peerList.some((peer) => peer.id === first.id) ? 'connected' : 'waiting')) : undefined)
    const up = $derived(state === 'connected' || state === 'reserved')

    function start() {
        onLeave()
        openRelayStart()
    }
</script>

<div class="own-relay" data-testid="peers-own-relay">
    {#if $session && first}
        <div class="running" data-testid="peers-own-relay-running" data-state={state}>
            <p class="head">
                <span class="dot" class:up aria-hidden="true"></span>
                <span class="title">{up ? $_('relayStart.running') : $_('relayStart.notConnected')}</span>
            </p>
            <p>
                <code>{shortId(first.id)}</code> ·
                {state === 'waiting' ? $_('settings.ownRelay.waiting') : $_(`relaySearch.state.${state}`)}
            </p>
            <p class="links"><a href="#/settings/network" onclick={onLeave} data-testid="peers-manage-relay">{$_('relayStart.manage')}</a></p>
        </div>
    {:else}
        <p class="title">{$_('settings.ownRelay.title')}</p>
        {#if $session}
            <p class="hint">{offer ? $_('relayStart.offer') : $_('relayStart.offerEnter')}</p>
            {#if offer}
                <Button kind="primary" size="field" icon={ArrowRight} class="start" on:click={start} data-testid="peers-start-relay">{$_('relayStart.start')}</Button>
            {/if}
        {/if}
        <p class="links">
            {#if $session}
                <a href="#/settings/network" onclick={onLeave} data-testid="peers-add-relay">{offer ? $_('relayStart.enter') : $_('peers.addRelay')}</a>
                <span aria-hidden="true">·</span>
            {/if}
            <a href={RELAY_GUIDE} target="_blank" rel="noopener noreferrer" data-testid="peers-relay-guide">{$_('settings.ownRelay.guide')}</a>
        </p>
    {/if}
</div>

<style>
    /* below the list and the search, set off by a line */
    .own-relay {
        display: flex;
        flex-direction: column;
        gap: 0.5rem;
        padding-top: 0.75rem;
        border-top: 1px solid var(--cds-border-subtle, #e0e0e0);
    }
    .running {
        display: flex;
        flex-direction: column;
        gap: 0.25rem;
        font-size: 0.875rem;
    }
    .head {
        display: flex;
        align-items: center;
        gap: 0.5rem;
    }
    .title {
        font-size: 0.875rem;
        font-weight: 600;
    }
    .hint {
        font-size: 0.875rem;
        color: var(--cds-text-secondary, #525252);
    }
    .dot {
        flex: none;
        width: 0.5rem;
        height: 0.5rem;
        border-radius: 50%;
        background: var(--cds-support-warning, #f1c21b);
    }
    .dot.up {
        background: var(--cds-support-success, #24a148);
    }
    code {
        font-family: var(--cds-code-01-font-family, 'IBM Plex Mono', monospace);
        font-size: 0.75rem;
    }
    /* the whole width of the toggletip, as in the design */
    .own-relay :global(.start) {
        width: 100%;
        max-width: none;
    }
    .links {
        display: flex;
        flex-wrap: wrap;
        gap: 0.25rem 0.5rem;
        font-size: 0.75rem;
    }
</style>
