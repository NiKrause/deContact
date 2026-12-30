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
     * Without a peer and without a network, as the browser says it (lib/network/wake.js), the
     * sum line says that.
     */
    import { CopyButton } from 'carbon-components-svelte'
    import { _ } from '#lib/i18n/index.js'
    import { connectionText, shortHost, summaryOf, summaryText } from '#lib/network/peer-list.js'
    import { browserOnline, peerList } from '../../stores.js'

    const summary = $derived($peerList.length === 0 && !$browserOnline ? $_('peers.offline') : summaryText(summaryOf($peerList), $_))

    /**
     * the other ways a peer is still connected, such as the relayed circuit after the upgrade to WebRTC
     * @param {import('#lib/network/peer-list.js').ConnectionInfo[]} connections
     */
    const alsoOpen = (connections) => connections.slice(1).map((c) => connectionText(c, $_)).join('; ')
</script>

<div class="peer-list">
    <p class="summary" data-testid="peer-summary" data-online={$browserOnline}>{summary}</p>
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
