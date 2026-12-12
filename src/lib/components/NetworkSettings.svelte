<script>
    /**
     * @component Settings → Network (#110): the peers and how each is connected (Statistics),
     * the relays of the person's own (OwnRelays, #228), and
     * WebRTC, which the network reads only when it starts. Once the switch says otherwise than
     * the network runs, *Reload now* applies it; while the address book lives in this tab only
     * (#97) a reload would lose it, so securing it comes first, as for an update (#121).
     */
    import { Button, Toggle } from "carbon-components-svelte";
    import Statistics from "./Statistics.svelte";
    import OwnRelays from "./OwnRelays.svelte";
    import { _ } from "#lib/i18n/index.js";
    import { session } from "#lib/identity/session.js";
    import { useWebRTC, webRTCRunning } from "../../stores.js";
    import { browserHasWebRTC } from "#lib/network/webrtc-support.js";

    /** a browser without WebRTC (webrtc-support.js): the switch has nothing to switch */
    const offered = browserHasWebRTC();

    // read when the network starts (p2p-operations.js)
    $effect(() => window.localStorage.setItem("useWebRTC", $useWebRTC.toString()));

    /** switched since the network started: it applies after a reload */
    const reloadNeeded = $derived(offered && $webRTCRunning !== undefined && $webRTCRunning !== $useWebRTC);
</script>

<div class="network">
    <Statistics />
    <OwnRelays />
    <div class="webrtc">
        <!-- off: other browsers are reached only through the relay -->
        <Toggle id="webrtc-toggle" labelText={$_("settings.webrtc")} labelA={$_("common.off")} labelB={$_("common.on")} bind:toggled={$useWebRTC} disabled={!offered} />
        <p class="hint" data-testid="webrtc-hint">{$_(offered ? "settings.webrtcHelp" : "settings.webrtcMissing")}</p>
        <!-- in the page before it says anything, so that a screen reader reads what it says then -->
        <div class="reload" role="status" data-testid="webrtc-reload">
            {#if reloadNeeded && $session?.temporary}
                <p>{$_("settings.webrtcSecureFirst")}</p>
                <div class="settings-actions">
                    <Button kind="tertiary" size="small" href="#/settings/security">{$_("update.secure")}</Button>
                </div>
            {:else if reloadNeeded}
                <p>{$_("settings.webrtcAfterReload")}</p>
                <div class="settings-actions">
                    <Button kind="tertiary" size="small" on:click={() => location.reload()}>{$_("settings.reloadNow")}</Button>
                </div>
            {/if}
        </div>
    </div>
</div>

<style>
    .webrtc,
    .reload {
        display: flex;
        flex-direction: column;
        gap: 0.5rem;
    }
    .hint,
    .reload p {
        font-size: 0.875rem;
    }
    .hint {
        color: var(--cds-text-secondary, #c6c6c6);
    }
</style>
