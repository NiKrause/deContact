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
     *
     * Without a CID this is the page "Designs" (#324), reached from the form's Design tab:
     * Discover (the app's collections, those opened lately, one opened by its link), Yours
     * (the collections we published, and importing a design of our own), and Share (Share
     * designs, which asks for whom: one person, a link, or everybody). My business card no
     * longer leads here; somebody who only wants a card meets none of it on the way.
     */
    import { Button, InlineLoading, TextInput } from "carbon-components-svelte";
    import Copy from "carbon-icons-svelte/lib/Copy.svelte";
    import Close from "carbon-icons-svelte/lib/Close.svelte";
    import ArrowLeft from "carbon-icons-svelte/lib/ArrowLeft.svelte";
    import DesignChoices from "./DesignChoices.svelte";
    import ShareDesigns from "./ShareDesigns.svelte";
    import { editMyDesign } from "../../operations.js";
    import { forgetOpenedCollection, rememberOpenedCollection, watchDesignCollection } from "#lib/network/p2p-operations.js";
    import { publishedOf } from "#lib/card/published-collections.js";
    import { openedOf } from "#lib/card/opened-collections.js";
    import { ownCardOf } from "#lib/card/own.js";
    import { cidIn, templateOfDesign } from "#lib/card/design-collection.js";
    import { COLLECTION_PLACE, collectionCidOf, collectionLink } from "#lib/card/design-link.js";
    import { CHRISTMAS_COLLECTION } from "#lib/card-template/collections.js";
    import { appUrlIn } from "#lib/app-url.js";
    import { helia, myAddressBook, orbitdb } from "../../stores.js";
    import { query } from "../../routes/router.js";
    import { _, formatDate, language } from "#lib/i18n/index.js";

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
    /** the collections we published, and those we opened lately: both on our own card */
    const published = $derived(publishedOf(card?.collections));
    const opened = $derived(openedOf(card?.openedCollections).filter((entry) => !published.some((it) => it.cid === entry.cid)));
    // a collection found is kept as opened (rememberOpenedCollection): not one of ours, not the app's own
    $effect(() => {
        const found = state?.collection;
        if (!cid || !found || !card || published.some((it) => it.cid === cid)) return;
        void rememberOpenedCollection({ cid, name: found.name }).catch((error) => console.log("could not keep the collection as opened:", error?.message));
    });
    /** a CID to show where a collection has no name */
    const shortCid = (value) => `${value.slice(0, 12)}…${value.slice(-6)}`;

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

    /**
     * A link to a collection, or its CID, pasted anywhere on the page but into a field: its
     * collection opens. A field keeps what is pasted into it.
     * @param {ClipboardEvent} event
     */
    function pasted(event) {
        const target = /** @type {HTMLElement | null} */ (event.target);
        if (target?.closest?.("input, textarea, [contenteditable]")) return;
        const found = cidIn(event.clipboardData?.getData("text") ?? "");
        if (!found || found === cid) return;
        event.preventDefault();
        location.hash = `${COLLECTION_PLACE}?cid=${found}`;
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

<svelte:window onpaste={pasted} />

<section class="design-collection" data-testid="design-collection">
    <!-- the page has no navigation of its own: back to the card (what the form held waits
         there, operations.js backToMyCard), or from a collection to the page Designs -->
    {#if !cid}
        <a class="back" href="#/card" data-testid="designs-back"><ArrowLeft size={16} />{$_("collection.backToCard")}</a>
    {:else}
        <a class="back" href="#{COLLECTION_PLACE}" data-testid="designs-back"><ArrowLeft size={16} />{$_("collection.backToDesigns")}</a>
    {/if}
    <h2>{!cid ? $_("collection.designsTitle") : state?.collection?.name ? $_("collection.titleNamed", { name: state.collection.name }) : $_("collection.title")}</h2>
    {#if !cid}
        <!-- the page "Designs" (#324): discover, yours, share. Reached from the form's Design tab -->
        <p class="lead">{$_("collection.designsLead")}</p>

        <section class="part" aria-labelledby="designs-discover" data-testid="designs-discover">
            <h3 id="designs-discover">{$_("collection.discover")}</h3>
            <h4>{$_("collection.appCollections")}</h4>
            <p><a href="#{COLLECTION_PLACE}?cid={CHRISTMAS_COLLECTION}" data-testid="design-collection-christmas">{$_("collection.christmas")}</a></p>
            {#if opened.length}
                <h4>{$_("collection.opened")}</h4>
                <ul class="collections" data-testid="design-collection-opened">
                    {#each opened as entry (entry.cid)}
                        <li>
                            <a href="#{COLLECTION_PLACE}?cid={entry.cid}">{entry.name || shortCid(entry.cid)}</a>
                            {#if entry.at}<span class="when">{$_("collection.openedAt", { date: formatDate(entry.at) })}</span>{/if}
                            <Button kind="ghost" size="small" icon={Close} hasIconOnly tooltipPosition="left"
                                    iconDescription={$_("collection.forget", { name: entry.name || shortCid(entry.cid) })}
                                    on:click={() => void forgetOpenedCollection(entry.cid)} data-testid="design-collection-forget" />
                        </li>
                    {/each}
                </ul>
                <p class="hint">{$_("collection.openedPrivate")}</p>
            {/if}
            <!-- a link pasted anywhere on the page opens its collection (pasted below); the CID
                 field and how a collection travels are folded (#324 step 5) -->
            <p class="hint" data-testid="designs-paste-hint">{$_("collection.pasteHint")}</p>
            <details class="details" data-testid="designs-details">
                <summary>{$_("collection.cidDetails")}</summary>
                <form class="open" onsubmit={open}>
                    <TextInput labelText={$_("collection.cid")} placeholder="bagaaiera…" bind:value={typed} invalid={typedWrong} invalidText={$_("collection.notACid")}
                               on:input={() => (typedWrong = false)} data-testid="design-collection-cid" />
                    <Button type="submit" size="field" disabled={!typed.trim()} data-testid="design-collection-open">{$_("collection.open")}</Button>
                </form>
                <p class="hint">{$_("collection.noGateway")}</p>
            </details>
        </section>

        <section class="part" aria-labelledby="designs-mine" data-testid="designs-mine">
            <h3 id="designs-mine">{$_("collection.yours")}</h3>
            {#if published.length}
                <h4>{$_("collection.mine")}</h4>
                <ul class="collections" data-testid="design-collection-mine">
                    {#each published as entry (entry.cid)}
                        <li>
                            <a href="#{COLLECTION_PLACE}?cid={entry.cid}">{entry.name || shortCid(entry.cid)}</a>
                            {#if entry.at}<span class="when">{$_("collection.publishedAt", { date: formatDate(entry.at) })}</span>{/if}
                        </li>
                    {/each}
                </ul>
            {:else}
                <p class="hint" data-testid="designs-mine-none">{$_("collection.yoursNone")}</p>
            {/if}
            {#if card}
                <div class="actions">
                    <Button kind="tertiary" on:click={editMyDesign} data-testid="design-collection-import">{$_("collection.toImport")}</Button>
                </div>
            {/if}
        </section>

        <!-- sharing: with one person, by a link, or a collection for everybody; the dialog asks for whom -->
        <section class="part publish" aria-labelledby="designs-share" data-testid="design-collection-publish">
            <h3 id="designs-share">{$_("collection.shareTitle")}</h3>
            <p>{$_("collection.shareLead")}</p>
            {#if card}
                <div class="actions">
                    <Button on:click={() => (sharing = true)} data-testid="design-collection-share">{$_("designs.share")}</Button>
                </div>
            {/if}
            <h4>{$_("collection.publishTitle")}</h4>
            <ol>
                <li>{$_("collection.publishStep1", { share: $_("designs.share"), add: $_("designs.addFiles"), where: $_("form.design.import") })}</li>
                <li>{$_("collection.publishStep2", { share: $_("designs.share"), to: $_("designs.toPublic") })}</li>
                <li>{$_("collection.publishStep3")}</li>
            </ol>
            <p class="hint">{$_("collection.publishFinal")}</p>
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
            <details class="details" data-testid="design-collection-details">
                <summary>{$_("collection.details")}</summary>
                <p class="hint cid">{$_("collection.cidIs", { cid })}</p>
                <p class="hint">{$_("collection.noGateway")}</p>
            </details>
        </div>
        <p><a href="#{COLLECTION_PLACE}">{$_("collection.another")}</a></p>
    {/if}
</section>

{#if card}<ShareDesigns bind:open={sharing} {card} />{/if}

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
    /* what a designer needs and others need not: folded */
    .details {
        margin-top: 0.75rem;
    }
    .details summary {
        min-height: 2.75rem;
        display: flex;
        align-items: center;
        cursor: pointer;
        color: var(--cds-link-primary, #0f62fe);
    }
    .back {
        display: inline-flex;
        align-items: center;
        gap: 0.5rem;
        min-height: 2.75rem;
        margin-bottom: 0.5rem;
    }
    .back :global(svg) {
        fill: currentColor;
    }
    h4 {
        margin: 1rem 0 0.5rem;
        font-size: 1rem;
        font-weight: 600;
    }
    /* the three parts of the page Designs, each under a line */
    .part {
        margin-top: 2rem;
        padding-top: 0.5rem;
        border-top: 1px solid var(--cds-border-subtle, #e0e0e0);
    }
    .part > h3 {
        margin-top: 0.5rem;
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
    .collections {
        display: flex;
        flex-direction: column;
        gap: 0.25rem;
        margin-bottom: 0.75rem;
    }
    .collections li {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 0 0.75rem;
        min-height: 2rem;
    }
    .collections a {
        overflow-wrap: anywhere;
    }
    .when {
        color: var(--cds-text-secondary, #525252);
        font-size: 0.875rem;
    }
</style>
