<script>
    /**
     * @component Settings → Network (#110): the peers and how each is connected (Statistics), and
     * WebRTC, which the network reads when it starts.
     */
    import { Toggle } from "carbon-components-svelte";
    import Statistics from "./Statistics.svelte";
    import { _ } from "#lib/i18n/index.js";
    import { useWebRTC } from "../../stores.js";

    // read when the network starts (p2p-operations.js)
    $effect(() => window.localStorage.setItem("useWebRTC", $useWebRTC.toString()));
</script>

<div class="network">
    <Statistics />
    <!-- off: other browsers are reached only through the relay -->
    <Toggle id="webrtc-toggle" labelText={$_("settings.webrtc")} labelA={$_("common.off")} labelB={$_("common.on")} bind:toggled={$useWebRTC} />
</div>
