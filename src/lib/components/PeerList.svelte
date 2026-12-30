<script>
    /**
     * @component The connected peers and how each is reached, in the header's toggletip
     * (PeersStatus.svelte) and in Settings → Network: a sum line, then each peer as relay or
     * browser (a relay with the orbitdb-relay version it runs in brackets, when it names one), its
     * short id with a button that copies the whole one, and its transport,
     * direct or relayed (lib/network/peer-list.js). Never another browser's address; a
     * relay's DNS name may show, on a line of its own, shortened in the middle like the peer id
     * (the whole name in its title).
     *
     * Without a peer and without a network, as the browser says it, the sum line says that.
     * Under it, Reconnect: the app connects again by itself when its network, its page or its
     * device is back (lib/network/wake.js), and this tries at once for whoever does not want to
     * wait, or whose browser gave no sign.
     */
    import { Button, CopyButton } from 'carbon-components-svelte'
    import Renew from 'carbon-icons-svelte/lib/Renew.svelte'
    import { _ } from '#lib/i18n/index.js'
    import { connectionText, shortHost, summaryOf, summaryText } from '#lib/network/peer-list.js'
    import { reconnectNetwork } from '#lib/network/p2p-operations.js'
    import { browserOnline, networkState, peerList } from '../../stores.js'

    /** how long the button says that it is trying, at least: a try may be over at once */
    const TRYING_MS = 1_500

    const summary = $derived($peerList.length === 0 && !$browserOnline ? $_('peers.offline') : summaryText(summaryOf($peerList), $_))

    let reconnecting = $state(false)
    async function reconnect() {
        if (reconnecting) return
        reconnecting = true
        try {
            await Promise.all([reconnectNetwork('asked'), new Promise((resolve) => setTimeout(resolve, TRYING_MS))])
        } finally {
            reconnecting = false
        }
    }

    /**
     * the other ways a peer is still connected, such as the relayed circuit after the upgrade to WebRTC
     * @param {import('#lib/network/peer-list.js').ConnectionInfo[]} connections
     */
    const alsoOpen = (connections) => connections.slice(1).map((c) => connectionText(c, $_)).join('; ')
</script>

<div class="peer-list">
    <p class="summary" data-testid="peer-summary" data-online={$browserOnline}>{summary}</p>
    {#if $networkState.started}
        <div class="again">
            <!-- not disabled while it tries: a disabled button would drop the keyboard's focus -->
            <Button kind="tertiary" size="small" icon={Renew} aria-busy={reconnecting} on:click={reconnect} data-testid="peers-reconnect">
                {$_(reconnecting ? 'peers.reconnecting' : 'peers.reconnect')}
            </Button>
        </div>
    {/if}
    {#if $peerList.length > 0}
        <ul class="peers">
            {#each $peerList as peer (peer.id)}
                <li
                    class="peer"
                    data-testid="peer"
                    data-kind={peer.kind}
                    data-transport={peer.best.transport}
                    data-relayed={peer.best.relayed}>
                    <div class="who">
                        <span class="kind">{$_(`peers.kind.${peer.kind}`)}</span>
                        {#if peer.version}<span class="version" data-testid="peer-version" title={$_('peers.version', { version: peer.version })}>({peer.version})</span>{/if}
                        <code class="id">{peer.short}</code>
                        <CopyButton
                            kind="ghost"
                            size="sm"
                            text={peer.id}
                            iconDescription={$_('peers.copy', { id: peer.short })}
                            feedback={$_('peers.copied')}
                            errorFeedback={$_('peers.copyFailed')} />
                    </div>
                    <div class="how">{connectionText(peer.best, $_)}</div>
                    {#if peer.host}<div class="host" title={peer.host} data-testid="peer-host">{shortHost(peer.host)}</div>{/if}
                    {#if peer.connections.length > 1}
                        <div class="also">
                            {$_('peers.also', { ways: alsoOpen(peer.connections) })}
                        </div>
                    {/if}
                </li>
            {/each}
        </ul>
    {/if}
</div>

<style>
    .peer-list {
        display: flex;
        flex-direction: column;
        gap: 0.75rem;
        min-width: 0;
    }
    .summary {
        font-size: 0.875rem;
        line-height: 1.29;
    }
    .peers {
        display: flex;
        flex-direction: column;
        gap: 0.5rem;
    }
    .peer {
        display: flex;
        flex-direction: column;
        gap: 0.125rem;
        min-width: 0;
        padding-top: 0.5rem;
        border-top: 1px solid var(--cds-border-subtle, #e0e0e0);
    }
    .who {
        display: flex;
        align-items: center;
        gap: 0.5rem;
        min-width: 0;
    }
    .kind {
        font-size: 0.875rem;
        font-weight: 600;
    }
    .version {
        font-size: 0.75rem;
        color: var(--cds-text-secondary, #525252);
        white-space: nowrap;
    }
    .id {
        font-family: var(--cds-code-01-font-family, 'IBM Plex Mono', monospace);
        font-size: 0.75rem;
        overflow-wrap: anywhere;
    }
    .how,
    .also {
        font-size: 0.75rem;
        line-height: 1.34;
        overflow-wrap: anywhere;
    }
    .also,
    .host {
        color: var(--cds-text-secondary, #525252);
    }
    /* a relay's DNS name (a libp2p.direct one is long): one line, cut at its end should even
       its short form not fit */
    .host {
        font-size: 0.75rem;
        line-height: 1.34;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
    }
</style>
