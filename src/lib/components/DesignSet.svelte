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
     * - Without a card of our own there is nothing to show the designs with: the page says so,
     *   and My business card says that designs wait, once the card is saved (design-link.js).
     */
    import { Button, InlineLoading, Select, SelectItem, TextInput } from "carbon-components-svelte";
    import BusinessCard from "./BusinessCard.svelte";
    import { designsSeen, takeDesign, watchDesignSet } from "#lib/network/p2p-operations.js";
    import { ownCardOf } from "#lib/card/own.js";
    import { businessCardsOf, cardWithBusinessCard } from "#lib/card/business-cards.js";
    import { MAX_DESIGN_NAME, roomFor, withDesignAsBusinessCard, withDesignFor } from "#lib/card/design-set.js";
    import { designKeyOf, waitingDesigns } from "#lib/card/design-link.js";
    import { formatsOf } from "#lib/card-template/builtins.js";
    import { myAddressBook, orbitdb } from "../../stores.js";
    import { query } from "../../routes/router.js";
    import { _ } from "#lib/i18n/index.js";

    const NEW = "+";
    const key = $derived(designKeyOf($query));
    const me = $derived($orbitdb?.identity?.id);
    const card = $derived(ownCardOf($myAddressBook, me));
    const businessCards = $derived(businessCardsOf(card));
    const room = $derived(card ? roomFor(card) : 0);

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
        return name ? { name } : {};
    });

    /** what we chose for each design, by its number: where it goes, and the new card's name */
    let where = $state({});
    let names = $state({});
    /** what became of each design, by its number: `{ into, name }`, or a problem */
    let taken = $state({});
    let busy = $state();
    const nameOfDesign = (design) => design.name || $_("designs.untitled", { n: design.n + 1 });
    const whereOf = (design) => where[design.n] ?? (room > 0 ? NEW : "");
    const nameFor = (design) => names[design.n] ?? nameOfDesign(design);
    const nameOfCard = (id) => {
        const i = businessCards.findIndex((it) => it.id === id);
        return businessCards[i]?.name || businessCards[i]?.organization || $_("form.businessCards.untitled", { n: i + 1 });
    };

    /** our card as it would be with this design, where we chose to use it */
    function shownWith(design) {
        const into = whereOf(design);
        const changed = into === NEW ? withDesignAsBusinessCard(card, design)?.card : withDesignFor(card, into, design);
        if (!changed) return { ...card, template: design.template };
        if (into === "") return changed;
        const all = businessCardsOf(changed);
        return cardWithBusinessCard(changed, into === NEW ? all[all.length - 1] : all.find((it) => it.id === into));
    }

    async function take(design) {
        const into = whereOf(design);
        busy = design.n;
        try {
            const id = await takeDesign({ name: text(nameFor(design)), template: design.template }, into === NEW ? {} : { into });
            if (id === undefined) throw new Error("not taken");
            taken = { ...taken, [design.n]: into === NEW ? { added: text(nameFor(design)) || nameOfDesign(design) } : { into, name: into ? nameOfCard(into) : "" } };
        } catch (error) {
            console.log("could not take the design:", error?.message);
            taken = { ...taken, [design.n]: { problem: true } };
        } finally {
            busy = undefined;
        }
    }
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
            <ul class="designs">
                {#each set.designs as design (design.n)}
                    {@const shown = shownWith(design)}
                    {@const formats = formatsOf(shown)}
                    {@const done = taken[design.n]}
                    <li class="design" data-testid="design-set-design">
                        <h3>{nameOfDesign(design)}</h3>
                        <div class="formats">
                            {#each formats as orientation (orientation)}
                                <figure class={orientation}>
                                    <BusinessCard card={shown} {orientation} testid="design-set-card" />
                                    {#if formats.length > 1}<figcaption>{$_(`designs.${orientation === "portrait" ? "portrait" : "landscape"}`)}</figcaption>{/if}
                                </figure>
                            {/each}
                        </div>
                        {#if done && !done.problem}
                            <p class="done" role="status" data-testid="design-set-taken">
                                {done.added !== undefined ? $_("designs.taken", { name: done.added }) : done.into === "" ? $_("designs.takenForMain") : $_("designs.takenFor", { name: done.name })}
                                <a href="#/card">{$_("designs.show")}</a>
                            </p>
                        {:else}
                            <div class="take">
                                <Select labelText={$_("designs.where")} selected={whereOf(design)} on:update={(event) => (where = { ...where, [design.n]: event.detail })} data-testid="design-set-where">
                                    {#if room > 0}<SelectItem value={NEW} text={$_("designs.newCard")} />{/if}
                                    <SelectItem value="" text={$_("designs.mainCard")} />
                                    {#each businessCards as businessCard (businessCard.id)}
                                        <SelectItem value={businessCard.id} text={nameOfCard(businessCard.id)} />
                                    {/each}
                                </Select>
                                {#if whereOf(design) === NEW}
                                    <TextInput labelText={$_("designs.name")} maxlength={MAX_DESIGN_NAME} value={nameFor(design)}
                                               on:input={(event) => (names = { ...names, [design.n]: event.detail ?? "" })} data-testid="design-set-name" />
                                {/if}
                                <Button size="field" disabled={busy !== undefined} on:click={() => take(design)} data-testid="design-set-take">{$_("designs.take")}</Button>
                            </div>
                            {#if done?.problem}<p class="problem" role="alert">{$_("designs.problem")}</p>{/if}
                        {/if}
                    </li>
                {/each}
            </ul>
            <p class="hint" data-testid="design-set-room">{room > 0 ? $_("designs.room", { count: room }) : $_("designs.noRoom")}</p>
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
    h3 {
        font-size: 1.25rem;
        overflow-wrap: anywhere;
    }
    .lead,
    .note {
        max-width: 40rem;
        margin-bottom: 0.75rem;
    }
    .hint,
    figcaption {
        color: var(--cds-text-secondary, #525252);
        font-size: 0.875rem;
    }
    .designs {
        display: flex;
        flex-direction: column;
        gap: 2.5rem;
        margin: 1.5rem 0;
        padding: 0;
        list-style: none;
    }
    .design {
        display: flex;
        flex-direction: column;
        gap: 1rem;
    }
    .formats {
        display: flex;
        flex-wrap: wrap;
        align-items: flex-end;
        gap: 1rem;
    }
    figure {
        display: flex;
        flex-direction: column;
        gap: 0.25rem;
        margin: 0;
        width: 100%;
        max-width: 26rem;
    }
    figure.portrait {
        max-width: 14rem;
    }
    figure :global(img) {
        width: 100%;
    }
    .take {
        display: flex;
        flex-wrap: wrap;
        align-items: flex-start;
        gap: 1rem;
    }
    .take :global(.bx--form-item) {
        flex: 1 1 14rem;
    }
    .take :global(.bx--select),
    .take :global(.bx--select-input__wrapper),
    .take :global(.bx--select-input) {
        width: 100%;
        max-width: none;
    }
    /* beside the fields, under their labels' line */
    .take :global(.bx--btn) {
        flex: none;
        margin-top: 1.5rem;
    }
    @media (max-width: 41.98rem) {
        .take :global(.bx--btn) {
            margin-top: 0;
        }
    }
    .done a {
        margin-left: 0.5rem;
    }
    .problem {
        color: var(--cds-text-error, #da1e28);
    }
</style>
