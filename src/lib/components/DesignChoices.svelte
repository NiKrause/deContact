<script>
    /**
     * @component Designs offered to us, each filled with our own card, and what we do with it:
     * take one as a new business card of ours (like the main one, in this design) or for one we
     * have. A design set's (#215, DesignSet.svelte) and a collection's on IPFS (#240,
     * DesignCollection.svelte). Nothing is on our card until we take a design.
     *
     * One button per design (#324 step 4): where it goes, a new business card (its name filled in)
     * or one we have, is asked after the tap, in a dialog that shows the card it would be.
     *
     * The picture shows the card it would be: a business card puts its work entries first.
     *
     * A design taken as a new business card changes nothing anybody gets: so we are asked at
     * once what it is for. Our main business card (p2p-operations.js makeMainBusinessCard),
     * the contact who made the designs only (setBusinessCard, when they are a contact of ours),
     * or another business card, kept for later. Never made the main card without asking: that
     * changes what most of our contacts get.
     */
    import { Button, Modal, RadioButton, RadioButtonGroup, TextInput } from "carbon-components-svelte";
    import BusinessCard from "./BusinessCard.svelte";
    import { makeMainBusinessCard, setBusinessCard, takeDesign } from "#lib/network/p2p-operations.js";
    import { entriesOf } from "#lib/card/entries.js";
    import { businessCardsOf, cardWithBusinessCard } from "#lib/card/business-cards.js";
    import { MAX_DESIGN_NAME, roomFor, withDesignAsBusinessCard, withDesignFor } from "#lib/card/design-set.js";
    import { formatsOf } from "#lib/card-template/builtins.js";
    import { _ } from "#lib/i18n/index.js";

    /**
     * @type {{ card: any, designs: { key: string, name: string, description?: string, template: object }[], contact?: { did: string, name: string }, testid?: string }}
     *   key: the design's, apart from the others; name: '' when it has none; contact: who made
     *   the designs, when they are a contact of ours; testid: the prefix of the test ids
     */
    let { card, designs, contact, testid = "design-set" } = $props();

    const NEW = "+";
    const businessCards = $derived(businessCardsOf(card));
    const room = $derived(card ? roomFor(card) : 0);

    /** the design being taken, while the dialog asks where it goes: `{ design, into, name }` */
    let asking = $state();
    /** what became of each design, by its key: `{ into, name }`, `{ added, id }`, or a problem */
    let taken = $state({});
    /** what a new business card is for, by the design's key: 'main', 'contact' or 'kept'; a problem */
    let answered = $state({});
    let busy = $state();
    const text = (value) => (typeof value === "string" ? value.trim() : "");
    const nameOfDesign = (design) => design.name || $_("designs.untitled", { n: designs.indexOf(design) + 1 });
    const firstPlace = () => (room > 0 ? NEW : "");
    const nameOfCard = (id) => {
        const i = businessCards.findIndex((it) => it.id === id);
        return businessCards[i]?.name || businessCards[i]?.organization || $_("form.businessCards.untitled", { n: i + 1 });
    };

    /** our card as it would be with this design, used where `into` says */
    function shownWith(design, into = firstPlace()) {
        const changed = into === NEW ? withDesignAsBusinessCard(card, design)?.card : withDesignFor(card, into, design);
        if (!changed) return { ...card, template: design.template };
        if (into === "") return changed;
        const all = businessCardsOf(changed);
        return cardWithBusinessCard(changed, into === NEW ? all[all.length - 1] : all.find((it) => it.id === into));
    }

    /** the tap: ask where the design goes, a new business card first while there is room */
    function ask(design) {
        asking = { design, into: firstPlace(), name: nameOfDesign(design) };
    }

    async function take() {
        if (!asking || busy !== undefined) return;
        const { design, into } = asking;
        const name = text(asking.name);
        busy = design.key;
        try {
            const id = await takeDesign({ name, template: design.template }, into === NEW ? {} : { into });
            if (id === undefined) throw new Error("not taken");
            taken = { ...taken, [design.key]: into === NEW ? { added: name || nameOfDesign(design), id } : { into, name: into ? nameOfCard(into) : "" } };
        } catch (error) {
            console.log("could not take the design:", error?.message);
            taken = { ...taken, [design.key]: { problem: true } };
        } finally {
            busy = undefined;
            asking = undefined;
        }
    }

    /** a design taken as a new business card: what it is for */
    async function answer(design, what) {
        const { id } = taken[design.key];
        busy = design.key;
        try {
            if (what === "main") {
                if (!(await makeMainBusinessCard(id, { name: entriesOf(card).organization || $_("card.previousMain") }))) throw new Error("not made the main card");
            } else if (what === "contact") {
                await setBusinessCard(contact.did, id);
            }
            answered = { ...answered, [design.key]: what };
        } catch (error) {
            console.log("could not use the new business card:", error?.message);
            answered = { ...answered, [design.key]: "problem" };
        } finally {
            busy = undefined;
        }
    }
</script>

<ul class="designs">
    {#each designs as design (design.key)}
        {@const shown = shownWith(design)}
        {@const formats = formatsOf(shown)}
        {@const done = taken[design.key]}
        <li class="design" data-testid="{testid}-design">
            <h3>{nameOfDesign(design)}</h3>
            {#if design.description}<p class="description">{design.description}</p>{/if}
            <div class="formats">
                {#each formats as orientation (orientation)}
                    <figure class={orientation}>
                        <BusinessCard card={shown} {orientation} testid="{testid}-card" />
                        {#if formats.length > 1}<figcaption>{$_(`designs.${orientation === "portrait" ? "portrait" : "landscape"}`)}</figcaption>{/if}
                    </figure>
                {/each}
            </div>
            {#if done && !done.problem}
                <p class="done" role="status" data-testid="{testid}-taken">
                    {done.added !== undefined ? $_("designs.taken", { name: done.added }) : done.into === "" ? $_("designs.takenForMain") : $_("designs.takenFor", { name: done.name })}
                    <a href="#/card">{$_("designs.show")}</a>
                </p>
                {#if done.added !== undefined}
                    {@const what = answered[design.key]}
                    {#if what === "main" || what === "contact" || what === "kept"}
                        <p class="done" role="status" data-testid="{testid}-answered">
                            {what === "main" ? $_("designs.madeMain", { name: done.added }) : what === "contact" ? $_("designs.givenTo", { contact: contact.name, name: done.added }) : $_("designs.kept", { name: done.added })}
                        </p>
                    {:else}
                        <div class="ask" role="group" aria-label={$_("designs.makeMain")} data-testid="{testid}-ask-main">
                            <p>{contact ? $_("designs.askMainContact", { name: done.added, contact: contact.name }) : $_("designs.askMain", { name: done.added })}</p>
                            <div class="ask-actions">
                                <Button size="small" disabled={busy !== undefined} on:click={() => answer(design, "main")}>{$_("designs.makeMain")}</Button>
                                {#if contact}
                                    <Button size="small" kind="secondary" disabled={busy !== undefined} on:click={() => answer(design, "contact")}>{$_("designs.onlyFor", { name: contact.name })}</Button>
                                {/if}
                                <Button size="small" kind="ghost" disabled={busy !== undefined} on:click={() => answer(design, "kept")}>{$_("designs.keepOther")}</Button>
                            </div>
                            {#if what === "problem"}<p class="problem" role="alert">{$_("designs.answerProblem")}</p>{/if}
                        </div>
                    {/if}
                {/if}
            {:else}
                <Button size="field" disabled={busy !== undefined} on:click={() => ask(design)} data-testid="{testid}-take">{$_("designs.take")}</Button>
                {#if done?.problem}<p class="problem" role="alert">{$_("designs.problem")}</p>{/if}
            {/if}
        </li>
    {/each}
</ul>
<p class="hint" data-testid="{testid}-room">{room > 0 ? $_("designs.room", { count: room }) : $_("designs.noRoom")}</p>

<Modal open={Boolean(asking)} modalHeading={asking ? $_("designs.takeTitle", { name: nameOfDesign(asking.design) }) : ""}
       primaryButtonText={$_("designs.takeConfirm")} primaryButtonDisabled={busy !== undefined} secondaryButtonText={$_("common.cancel")}
       on:click:button--secondary={() => (asking = undefined)} on:close={() => (asking = undefined)} on:submit={take}
       data-testid="{testid}-take-dialog">
    {#if asking}
        {@const shown = shownWith(asking.design, asking.into)}
        <div class="asking">
            <RadioButtonGroup legendText={$_("designs.where")} name="{testid}-where" orientation="vertical" selected={asking.into}
                              on:change={(event) => (asking = { ...asking, into: event.detail })} data-testid="{testid}-where">
                {#if room > 0}<RadioButton value={NEW} labelText={$_("designs.newCard")} />{/if}
                <RadioButton value="" labelText={$_("designs.mainCard")} />
                {#each businessCards as businessCard (businessCard.id)}
                    <RadioButton value={businessCard.id} labelText={nameOfCard(businessCard.id)} />
                {/each}
            </RadioButtonGroup>
            {#if room === 0}<p class="hint">{$_("designs.noRoom")}</p>{/if}
            {#if asking.into === NEW}
                <TextInput labelText={$_("designs.name")} maxlength={MAX_DESIGN_NAME} value={asking.name}
                           on:input={(event) => (asking = { ...asking, name: event.detail ?? "" })} data-testid="{testid}-name" />
            {/if}
            <figure class="preview {formatsOf(shown)[0]}">
                <BusinessCard card={shown} orientation={formatsOf(shown)[0]} testid="{testid}-preview" />
            </figure>
        </div>
    {/if}
</Modal>

<style>
    h3 {
        font-size: 1.25rem;
        overflow-wrap: anywhere;
    }
    .description {
        max-width: 40rem;
        overflow-wrap: anywhere;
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
    .design > :global(.bx--btn) {
        align-self: flex-start;
    }
    .asking {
        display: flex;
        flex-direction: column;
        gap: 1.25rem;
    }
    figure.preview {
        max-width: 20rem;
    }
    figure.preview.portrait {
        max-width: 11rem;
    }
    .ask {
        display: flex;
        flex-direction: column;
        gap: 0.75rem;
        max-width: 40rem;
    }
    .ask-actions {
        display: flex;
        flex-wrap: wrap;
        gap: 0.5rem;
    }
    .done a {
        margin-left: 0.5rem;
    }
    .problem {
        color: var(--cds-text-error, #da1e28);
    }
</style>
