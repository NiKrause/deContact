<script>
    /**
     * @component Settings → Network: the peers, and how each is connected, as the header's
     * toggletip lists them (PeerList.svelte), with the antenna in its colour, Reconnect
     * (ReconnectButton.svelte), and what the search for relays did (RelaySearch.svelte).
     */
    import ConnectionSignalOff from "carbon-icons-svelte/lib/ConnectionSignalOff.svelte";
    import ConnectionSignal from "carbon-icons-svelte/lib/ConnectionSignal.svelte";
    import { connectedPeers } from "../../stores.js";
    import PeerList from "./PeerList.svelte";
    import ReconnectButton from "./ReconnectButton.svelte";
    import RelaySearch from "./RelaySearch.svelte";
</script>

<div class="statistics" data-testid="network-peers">
    <span class="antenna" aria-hidden="true">
        {#if $connectedPeers === 0}
            <ConnectionSignalOff class="statusRed" />
        {:else}
            <ConnectionSignal class={$connectedPeers === 1 ? 'statusYellow' : 'statusGreen'} />
        {/if}
    </span>
    <div class="lists">
        <PeerList />
        <div><ReconnectButton kind="tertiary" /></div>
        <RelaySearch />
    </div>
</div>

<style>
    .statistics {
        display: flex;
        align-items: flex-start;
        gap: 0.5rem;
        margin-bottom: 1.5rem;
    }
    .antenna {
        display: flex;
        padding-top: 0.0625rem;
    }
    .lists {
        display: flex;
        flex-direction: column;
        gap: 0.75rem;
        flex: 1;
        min-width: 0;
    }
</style>
