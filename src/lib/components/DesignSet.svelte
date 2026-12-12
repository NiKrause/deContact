<script>
    /**
     * @component A set of business card designs somebody made for us (#215,
     * card/design-set.js), opened by its link (#/designs?k=<key>): each design filled with our
     * own card, and what we do with it.
     *
     * - Looking takes nothing and shares nothing: the set is read from its link's mailbox, on
     *   the relay or the maker's device. Nothing is on our card until we take a design.
     * - A design taken becomes a new business card of ours (like the main one, in this
     *   design), or the design of one we have. The picture shows the card it would be: a
     *   business card puts its work entries first.
     * - Designs a contact offered us without a link (design-offer.js) open here too, by the
     *   key their card carries; once they are on screen, the offer counts as looked at.
     * - A design taken as a new business card asks at once what it is for: our main card, the
     *   maker only (when they are a contact of ours), or kept for later (DesignChoices.svelte).
     * - Without a card of our own there is nothing to show the designs with: the page says so,
     *   and My business card says that designs wait, once the card is saved (design-link.js).
     */
    import { Button, InlineLoading } from "carbon-components-svelte";
    import DesignChoices from "./DesignChoices.svelte";
    import { designsSeen, watchDesignSet } from "#lib/network/p2p-operations.js";
    import { ownCardOf } from "#lib/card/own.js";
    import { designKeyOf, waitingDesigns } from "#lib/card/design-link.js";
    import { myAddressBook, orbitdb } from "../../stores.js";
    import { query } from "../../routes/router.js";
    import { _ } from "#lib/i18n/index.js";

    const key = $derived(designKeyOf($query));
    const me = $derived($orbitdb?.identity?.id);
    const card = $derived(ownCardOf($myAddressBook, me));

    /** the set as far as it is here @type {ReturnType<typeof import("#lib/card/design-set.js").setOf>} */
    let set = $state.raw();
    let looking = $state(true);
    $effect(() => {
        if (!key || !me) return;
        set = undefined;
        looking = true;
        return watchDesignSet(key, (next, state) => {
            set = next;
            looking = state.looking;
        });
    });
    // designs wait for a card; with one, they are on screen
    $effect(() => {
        if (key) waitingDesigns.set(card ? undefined : key);
    });

    // designs a contact offered us (design-offer.js), on screen now: looked at
    $effect(() => {
        if (key && set && card) void designsSeen(key).catch((error) => console.log("could not note the designs as seen:", error?.message));
    });

    const text = (value) => (typeof value === "string" ? value.trim() : "");
    /** who made the set: a contact by name, we ourselves, or somebody we do not know */
    const maker = $derived.by(() => {
        if (!set) return undefined;
        if (set.maker === me) return { own: true };
        const theirs = ($myAddressBook ?? []).find((it) => it?.owner === set.maker && it.own !== true);
        const name = [text(theirs?.firstName), text(theirs?.lastName)].filter(Boolean).join(" ");
        return name ? { name, did: set.maker } : {};
    });
    /** the maker, when they are a contact of ours: a new business card can go to them only (DesignChoices.svelte) */
    const contact = $derived(maker?.name && maker.did ? { did: maker.did, name: maker.name } : undefined);
</script>

<section class="design-set" data-testid="design-set">
    <h2>{set?.name ? $_("designs.titleNamed", { name: set.name }) : $_("designs.title")}</h2>
    {#if !key}
        <p class="note" role="alert" data-testid="design-set-bad-link">{$_("designs.badLink")}</p>
    {:else if !card && me && $myAddressBook}
        <p class="note" data-testid="design-set-no-card">{$_("designs.noCard")}</p>
        <Button href="#/card">{$_("designs.fillIn")}</Button>
    {:else}
        {#if set}
            <p class="lead" data-testid="design-set-from">
                {maker?.own ? $_("designs.fromYou") : maker?.name ? $_("designs.from", { name: maker.name }) : $_("designs.fromUnknown")}
            </p>
            {#if !maker?.own}<p class="lead">{$_("designs.lead")}</p>{/if}
        {/if}
        <div role="status" data-testid="design-set-state">
            {#if looking && !set}
                <InlineLoading description={$_("designs.looking")} />
            {:else if looking && set && set.designs.length < set.of}
                <InlineLoading description={$_("designs.some", { count: set.designs.length, of: set.of })} />
            {:else if !set}
                <p class="note">{$_("designs.none")}</p>
            {:else if set.designs.length < set.of}
                <p class="note">{$_("designs.incomplete", { count: set.designs.length, of: set.of })}</p>
            {/if}
        </div>
        {#if set && card}
            <DesignChoices {card} {contact} designs={set.designs.map((design) => ({ key: String(design.n), name: design.name, template: design.template }))} />
        {/if}
    {/if}
</section>

<style>
    .design-set {
        max-width: 44rem;
        margin: 0 auto;
        padding: 4.5rem 1rem 2rem;
    }
    h2 {
        margin-bottom: 1rem;
        font-size: 1.75rem;
        overflow-wrap: anywhere;
    }
    .lead,
    .note {
        max-width: 40rem;
        margin-bottom: 0.75rem;
    }
</style>
