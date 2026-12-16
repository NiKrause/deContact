<script>
    /**
     * @component A collection of business card designs on IPFS (#240, card/design-collection.js),
     * opened by its CID: typed in here, or by its link (#/collection?cid=<cid>). Each design is
     * shown filled with our own card, to take or not (DesignChoices.svelte).
     *
     * - The collection and its designs come through our own Helia over bitswap, from our
     *   blockstore or the relays and devices we are connected to: no HTTP gateway, every block
     *   checked against its CID (network/design-blocks.js). Looking shares nothing of ours.
     * - A design that is too large, or no design, is not shown: the page says which and why.
     *   Names and descriptions are text, shown as text.
     * - A design taken is a design of our own, inside our card, without its cover and melody
     *   for now (#240 step 2).
     * - The app's own collection of Christmas designs is one tap away: every app holds it.
     */
    import { Button, InlineLoading, TextInput } from "carbon-components-svelte";
    import Copy from "carbon-icons-svelte/lib/Copy.svelte";
    import DesignChoices from "./DesignChoices.svelte";
    import ShareDesigns from "./ShareDesigns.svelte";
    import { editMyDesign } from "../../operations.js";
    import { watchDesignCollection } from "#lib/network/p2p-operations.js";
    import { ownCardOf } from "#lib/card/own.js";
    import { cidIn, templateOfDesign } from "#lib/card/design-collection.js";
    import { COLLECTION_PLACE, collectionCidOf, collectionLink } from "#lib/card/design-link.js";
    import { CHRISTMAS_COLLECTION } from "#lib/card-template/collections.js";
    import { appUrlIn } from "#lib/app-url.js";
    import { helia, myAddressBook, orbitdb } from "../../stores.js";
    import { query } from "../../routes/router.js";
    import { _, language } from "#lib/i18n/index.js";

    const cid = $derived(collectionCidOf($query));
    const me = $derived($orbitdb?.identity?.id);
    const card = $derived(ownCardOf($myAddressBook, me));

    /** the collection as far as it is here */
    let state = $state.raw();
    $effect(() => {
        if (!cid || !$helia) return;
        state = undefined;
        return watchDesignCollection(cid, (next) => (state = next));
    });
    const looking = $derived(!state || state.looking);
    const designs = $derived(
        (state?.collection?.designs ?? [])
            .filter((entry) => state.designs[entry.cid])
            .map((entry) => {
                const design = state.designs[entry.cid];
                return { key: entry.cid, name: design.name || entry.name, description: design.description || entry.description, template: templateOfDesign(design) };
            })
    );
    const refused = $derived((state?.collection?.designs ?? []).filter((entry) => state.refused[entry.cid]));
    const missing = $derived((state?.collection?.designs.length ?? 0) - designs.length - refused.length);

    /** what was typed: a CID or a link with one */
    let typed = $state("");
    let typedWrong = $state(false);
    function open(event) {
        event?.preventDefault();
        const found = cidIn(typed);
        typedWrong = !found;
        if (found) location.hash = `${COLLECTION_PLACE}?cid=${found}`;
    }

    const link = $derived(cid ? collectionLink(appUrlIn($language), cid) : "");
    let copied = $state(false);
    /** Share designs, opened from here on Everybody: a public collection */
    let sharing = $state(false);
    async function copy() {
        await navigator.clipboard?.writeText(link).catch(() => {});
        copied = true;
    }
</script>

<section class="design-collection" data-testid="design-collection">
    <h2>{state?.collection?.name ? $_("collection.titleNamed", { name: state.collection.name }) : $_("collection.title")}</h2>
    {#if !cid}
        <p class="lead">{$_("collection.lead")}</p>
        <form class="open" onsubmit={open}>
            <TextInput labelText={$_("collection.cid")} placeholder="bagaaiera…" bind:value={typed} invalid={typedWrong} invalidText={$_("collection.notACid")}
                       on:input={() => (typedWrong = false)} data-testid="design-collection-cid" />
            <Button type="submit" size="field" disabled={!typed.trim()} data-testid="design-collection-open">{$_("collection.open")}</Button>
        </form>
        <p class="hint">{$_("collection.noGateway")}</p>
        <h3>{$_("collection.appCollections")}</h3>
        <p><a href="#{COLLECTION_PLACE}?cid={CHRISTMAS_COLLECTION}" data-testid="design-collection-christmas">{$_("collection.christmas")}</a></p>

        <!-- how a collection of one's own comes about, and how it is passed on -->
        <section class="publish" aria-labelledby="collection-publish" data-testid="design-collection-publish">
            <h3 id="collection-publish">{$_("collection.publishTitle")}</h3>
            <ol>
                <li>{$_("collection.publishStep1", { where: $_("form.design.import") })}</li>
                <li>{$_("collection.publishStep2", { share: $_("designs.share"), to: $_("designs.toPublic") })}</li>
                <li>{$_("collection.publishStep3")}</li>
            </ol>
            <p class="hint">{$_("collection.publishFinal")}</p>
            {#if card}
                <div class="actions">
                    <Button on:click={() => (sharing = true)} data-testid="design-collection-share">{$_("designs.share")}</Button>
                    <Button kind="ghost" on:click={editMyDesign} data-testid="design-collection-import">{$_("collection.toImport")}</Button>
                </div>
            {/if}
        </section>
    {:else if !card && me && $myAddressBook}
        <p class="note" data-testid="design-collection-no-card">{$_("designs.noCard")}</p>
        <Button href="#/card">{$_("designs.fillIn")}</Button>
    {:else}
        {#if state?.collection?.description}<p class="lead description" data-testid="design-collection-description">{state.collection.description}</p>{/if}
        {#if state?.collection}<p class="lead">{$_("designs.lead")}</p>{/if}
        <div role="status" data-testid="design-collection-state">
            {#if looking && !state?.collection}
                <InlineLoading description={$_("collection.looking")} />
            {:else if state?.problem}
                <p class="note" data-testid="design-collection-problem">{$_(`collection.problem.${state.problem}`)}</p>
            {:else if looking && missing > 0}
                <InlineLoading description={$_("designs.some", { count: designs.length, of: state.collection.designs.length })} />
            {:else if missing > 0}
                <p class="note">{$_("collection.incomplete", { count: missing })}</p>
            {:else if state?.collection?.designs.length === 0}
                <p class="note">{$_("collection.empty")}</p>
            {/if}
        </div>
        {#if refused.length}
            <ul class="refused" data-testid="design-collection-refused">
                {#each refused as entry (entry.cid)}
                    <li>{$_(`collection.refused.${state.refused[entry.cid]}`, { name: entry.name || entry.cid.slice(0, 16) + "…" })}</li>
                {/each}
            </ul>
        {/if}
        {#if card && designs.length}
            <DesignChoices {card} {designs} testid="design-collection" />
        {/if}
        <!-- to pass on: the link, and the CID it carries -->
        <div class="pass-on">
            <TextInput labelText={$_("collection.link")} value={link} readonly data-testid="design-collection-link" />
            <Button kind="tertiary" size="small" icon={Copy} on:click={copy}>{$_(copied ? "designs.copied" : "designs.copy")}</Button>
            <p class="hint cid">{$_("collection.cidIs", { cid })}</p>
        </div>
        <p><a href="#{COLLECTION_PLACE}">{$_("collection.another")}</a></p>
    {/if}
</section>

{#if card}<ShareDesigns bind:open={sharing} {card} audience="public" />{/if}

<style>
    .design-collection {
        max-width: 44rem;
        margin: 0 auto;
        padding: 4.5rem 1rem 2rem;
    }
    h2 {
        margin-bottom: 1rem;
        font-size: 1.75rem;
        overflow-wrap: anywhere;
    }
    h3 {
        margin: 1.5rem 0 0.5rem;
        font-size: 1.25rem;
    }
    .lead,
    .note {
        max-width: 40rem;
        margin-bottom: 0.75rem;
    }
    .description {
        overflow-wrap: anywhere;
        white-space: pre-line;
    }
    .hint {
        color: var(--cds-text-secondary, #525252);
        font-size: 0.875rem;
    }
    .publish {
        margin-top: 2rem;
        padding-top: 0.5rem;
        border-top: 1px solid var(--cds-ui-03, #e0e0e0);
    }
    .publish ol {
        max-width: 40rem;
        margin: 0 0 0.75rem 1.25rem;
        list-style: decimal;
    }
    .publish li {
        margin-bottom: 0.5rem;
        line-height: 1.5;
    }
    .publish .actions {
        display: flex;
        flex-wrap: wrap;
        gap: 0.5rem;
        margin-top: 1rem;
    }
    .cid {
        overflow-wrap: anywhere;
        font-family: var(--cds-code-01-font-family, monospace);
    }
    .open {
        display: flex;
        flex-wrap: wrap;
        align-items: flex-start;
        gap: 1rem;
        margin: 1rem 0 0.5rem;
    }
    .open :global(.bx--form-item) {
        flex: 1 1 16rem;
    }
    .open :global(.bx--btn) {
        flex: none;
        margin-top: 1.5rem;
    }
    .refused {
        margin: 1rem 0;
        padding-left: 1.25rem;
        list-style: disc;
        color: var(--cds-text-secondary, #525252);
    }
    .pass-on {
        display: flex;
        flex-direction: column;
        gap: 0.5rem;
        margin: 2rem 0 1rem;
    }
    .pass-on :global(.bx--btn) {
        align-self: flex-start;
    }
</style>
