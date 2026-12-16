<script>
    /**
     * @component Settings → Network: the relays of the person's own (#228). Each one kept on
     * this device with what became of it last and a way to give it up, and a field for a new
     * one, with a link to the guide for running one: whatever the relay prints may be pasted,
     * the address a browser can dial is taken (lib/network/own-relays.js), and the relay itself
     * is asked before it is saved (p2p-operations.js addOwnRelay), which takes up to half a
     * minute and says what it does.
     *
     * Above the field, "Copy my DID": a relay of one's own is told whom it is run for
     * (RELAY_OWNER_DIDS, src/relay-circle.js), and the guide's first step is this button. One's
     * own code would not do: by default it copies an invitation link, with a one-time token.
     *
     * In an instance that starts relays (`relayStart`, lib/network/relay-start.js), "Start a
     * relay" comes first (RelayStart.svelte), and a relay started from this device says so, with
     * how long the credits of the account that pays for it last.
     */
    import { Button, InlineLoading, TextArea } from "carbon-components-svelte";
    import { _ } from "#lib/i18n/index.js";
    import { MAX_OWN_RELAYS, relayIn } from "#lib/network/own-relays.js";
    import { connectionOf, shortHost, shortId } from "#lib/network/peer-list.js";
    import { relaySearch } from "#lib/network/relay-search.js";
    import { addOwnRelay, removeOwnRelay } from "#lib/network/p2p-operations.js";
    import { myRelays, orbitdb, peerList } from "../../stores.js";
    import { RELAY_GUIDE } from "#lib/guides.js";
    import { notify } from "../../utils/utils.js";
    import ArrowRight from "carbon-icons-svelte/lib/ArrowRight.svelte";
    import { openRelayStart, runwayOf, started, startsRelays } from "#lib/network/relay-start.js";

    const offer = startsRelays();
    /** how many days the credits of each relay started here last, by its id */
    let runway = $state(/** @type {Record<string, number | null>} */ ({}));
    /** the relays already asked about: not state, so the effect does not run again for them */
    const asked = new Set();
    $effect(() => {
        for (const relay of $started) {
            if (asked.has(relay.id)) continue;
            asked.add(relay.id);
            runwayOf(relay).then((days) => (runway[relay.id] = days));
        }
    });
    const startedHere = (/** @type {string} */ id) => $started.some((relay) => relay.id === id);

    let text = $state("");
    /** @type {'dialling' | 'asking' | undefined} what is being asked of the relay now */
    let step = $state(undefined);
    /** @type {string | undefined} why the last one was not saved */
    let error = $state(undefined);
    /** @type {string | undefined} the relay saved last */
    let saved = $state(undefined);

    const full = $derived($myRelays.length >= MAX_OWN_RELAYS);

    async function add() {
        if (step) return;
        saved = undefined;
        // what is wrong with the text is said at once, before anything is dialled
        const read = relayIn(text);
        if ("error" in read) {
            error = read.error;
            return;
        }
        error = undefined;
        step = "dialling";
        try {
            const result = await addOwnRelay(text, { onStep: (now) => (step = now) });
            if ("error" in result) {
                error = result.error;
            } else {
                saved = result.relay.id;
                text = "";
            }
        } finally {
            step = undefined;
        }
    }

    /** our DID, for the relay's settings */
    const did = $derived($orbitdb?.identity?.id ?? "");
    async function copyDid() {
        await navigator.clipboard.writeText(did);
        notify($_("notify.didCopied"));
    }

    /** @param {string} id */
    async function remove(id) {
        if (saved === id) saved = undefined;
        await removeOwnRelay(id);
    }

    /** the relay's DNS name, if its first address has one @param {import('#lib/network/own-relays.js').OwnRelay} relay */
    const hostOf = (relay) => connectionOf({ remoteAddr: relay.addresses[0] }).host;

    /** what became of the relay last: as the search for relays noted it, else whether it is connected */
    const stateOf = (/** @type {string} */ id) => $relaySearch.relays[id]?.state ?? ($peerList.some((peer) => peer.id === id) ? "connected" : "waiting");
    const isProblem = (/** @type {string} */ state) => state === "unreachable" || state === "refused" || state === "no-hop";
</script>

<div class="own-relays" data-testid="own-relays">
    <h4>{$_("settings.ownRelay.title")}</h4>
    <p class="hint">
        {$_("settings.ownRelay.help")}
        <a href={RELAY_GUIDE} target="_blank" rel="noopener noreferrer" data-testid="own-relay-guide">{$_("settings.ownRelay.guide")}</a>
    </p>
    {#if offer && $myRelays.length === 0}
        <!-- the relay deContact sets up, first; entering one's own address stays below -->
        <div class="start" data-testid="own-relay-start">
            <Button kind="primary" size="field" icon={ArrowRight} on:click={openRelayStart} data-testid="own-relay-start-button">{$_("relayStart.start")}</Button>
            <p class="hint">{$_("relayStart.settingsEnter")}</p>
        </div>
    {/if}
    <!-- the guide's first step: the relay is told whom it is run for -->
    <div class="did">
        <p class="hint">{$_("settings.ownRelay.did")}</p>
        <Button kind="ghost" size="small" class="flush" disabled={!did} on:click={copyDid} data-testid="own-relay-copy-did">{$_("settings.ownRelay.copyDid")}</Button>
    </div>

    {#if $myRelays.length > 0}
        <ul class="relays">
            {#each $myRelays as relay (relay.id)}
                {@const state = stateOf(relay.id)}
                {@const host = hostOf(relay)}
                <li data-testid="own-relay" data-relay={relay.id} data-state={state}>
                    <div class="who">
                        <span class="kind">{$_("peers.kind.relay")}</span>
                        <code class="id">{shortId(relay.id)}</code>
                        {#if host}<span class="host" title={host}>{shortHost(host)}</span>{/if}
                        {#if startedHere(relay.id)}<span class="origin" data-testid="own-relay-started">{$_("relayStart.started")}</span>{/if}
                    </div>
                    <div class="state" class:problem={isProblem(state)}>
                        {state === "waiting" ? $_("settings.ownRelay.waiting") : $_(`relaySearch.state.${state}`)}
                        {#if $relaySearch.relays[relay.id]?.error}<span class="reason">{$relaySearch.relays[relay.id].error}</span>{/if}
                    </div>
                    {#if typeof runway[relay.id] === "number"}
                        <div class="state" data-testid="own-relay-runway">{$_("relayStart.days", { count: runway[relay.id] })}</div>
                    {/if}
                    <Button
                        kind="ghost"
                        size="small"
                        class="flush"
                        data-testid="own-relay-remove"
                        aria-label={$_("settings.ownRelay.removeOf", { id: shortId(relay.id) })}
                        on:click={() => remove(relay.id)}>
                        {$_("settings.ownRelay.remove")}
                    </Button>
                </li>
            {/each}
        </ul>
    {/if}

    {#if full}
        <p class="hint" data-testid="own-relay-full">{$_("settings.ownRelay.full", { max: MAX_OWN_RELAYS })}</p>
    {:else}
        <form
            class="new"
            onsubmit={(event) => {
                event.preventDefault();
                add();
            }}>
            <TextArea
                id="own-relay-address"
                rows={3}
                labelText={$_("settings.ownRelay.address")}
                helperText={$_("settings.ownRelay.addressHelp")}
                placeholder="/dns4/…/tcp/443/tls/ws/p2p/12D3Koo…"
                autocomplete="off"
                autocapitalize="off"
                spellcheck="false"
                disabled={Boolean(step)}
                invalid={Boolean(error)}
                invalidText={error ? $_(`settings.ownRelay.error.${error}`, { max: MAX_OWN_RELAYS }) : ""}
                bind:value={text} />
            <div class="settings-actions">
                <Button type="submit" kind="tertiary" size="small" disabled={Boolean(step) || text.trim() === ""} data-testid="own-relay-add">
                    {$_("settings.ownRelay.add")}
                </Button>
            </div>
        </form>
    {/if}
    <!-- in the page before it says anything, so that a screen reader reads what it says then -->
    <div class="status" role="status" data-testid="own-relay-status">
        {#if step}
            <InlineLoading description={$_(`settings.ownRelay.step.${step}`)} />
        {:else if saved}
            <p>{$_("settings.ownRelay.saved")}</p>
        {/if}
    </div>
</div>

<style>
    .own-relays,
    .new {
        display: flex;
        flex-direction: column;
        gap: 0.75rem;
        min-width: 0;
    }
    /* the sentence and its button, close together */
    .start,
    .did {
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        gap: 0.25rem;
    }
    /* set apart from WebRTC below it, as the peers above are from this */
    .own-relays {
        margin-bottom: 1.5rem;
    }
    h4 {
        font-size: 1rem;
        font-weight: 600;
    }
    .hint,
    .status p,
    .state {
        font-size: 0.875rem;
    }
    .hint {
        color: var(--cds-text-secondary, #c6c6c6);
    }
    .relays {
        display: flex;
        flex-direction: column;
        gap: 0.75rem;
    }
    .relays li {
        display: flex;
        flex-direction: column;
        gap: 0.125rem;
        padding-top: 0.75rem;
        border-top: 1px solid var(--cds-border-subtle, #e0e0e0);
        min-width: 0;
    }
    .who {
        display: flex;
        flex-wrap: wrap;
        align-items: baseline;
        gap: 0.5rem;
        font-size: 0.875rem;
    }
    .kind {
        font-weight: 600;
    }
    .id {
        font-family: var(--cds-code-01-font-family, "IBM Plex Mono", monospace);
    }
    .host {
        overflow-wrap: anywhere;
    }
    .origin {
        color: var(--cds-text-secondary, #525252);
    }
    .problem {
        color: var(--cds-text-error, #da1e28);
    }
    .reason {
        display: block;
        color: var(--cds-text-secondary, #525252);
        overflow-wrap: anywhere;
    }
    /* the pasted addresses are long and have no spaces */
    .new :global(textarea) {
        font-family: var(--cds-code-01-font-family, "IBM Plex Mono", monospace);
        font-size: 0.875rem;
        overflow-wrap: anywhere;
        max-width: 100%;
    }
    .status:empty {
        display: none;
    }
</style>
