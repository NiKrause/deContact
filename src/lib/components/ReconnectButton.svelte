<script>
    /**
     * @component Reconnect: connect again now. The app does so by itself when its network, its
     * page or its device is back (lib/network/wake.js); this is for whoever does not want to
     * wait, or whose browser gave no sign. In the title line of the header's toggletip, where
     * it adds no line (PeersStatus.svelte), and under the peers in Settings → Network
     * (Statistics.svelte). Nothing shows before the network has started.
     */
    import { Button } from 'carbon-components-svelte'
    import Renew from 'carbon-icons-svelte/lib/Renew.svelte'
    import { _ } from '#lib/i18n/index.js'
    import { reconnectNetwork } from '#lib/network/p2p-operations.js'
    import { networkState } from '../../stores.js'

    /** @type {{ kind?: 'ghost' | 'tertiary' }} */
    let { kind = 'ghost' } = $props()

    /** how long the button says that it is trying, at least: a try may be over at once */
    const TRYING_MS = 1_500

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
</script>

{#if $networkState.started}
    <!-- not disabled while it tries: a disabled button would drop the keyboard's focus -->
    <Button {kind} size="small" icon={Renew} aria-busy={reconnecting} on:click={reconnect} data-testid="peers-reconnect">
        {$_(reconnecting ? 'peers.reconnecting' : 'peers.reconnect')}
    </Button>
{/if}
