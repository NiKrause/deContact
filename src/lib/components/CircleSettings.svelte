<script>
    /**
     * @component Circles in Settings (#100): which fields of our card each circle sees, the
     * circles' names, and the circle a new code is for. 3 to 6 circles. "Save circles" saves
     * them in our book, sealed to us, for all our devices, and writes our card again into every
     * contact's book with what their circle shows.
     *
     * - On a phone (#110) one circle at a time: the circles to choose from, then what the one
     *   chosen sees as a list of checkboxes, and renaming it, removing it or adding a circle.
     * - From the open Fold on (52.5rem, where Settings has two panes) every circle at once: the
     *   names two by two, then a matrix (fields as rows, circles as columns), which scrolls
     *   inside its box should six circles not fit.
     * - The name is always on the card: its row says so instead of offering a checkbox.
     * - While something is not saved, "Save circles" waits in a bar that stays in view, above
     *   the navigation at the bottom, and says how many changes it would save.
     *
     * Removing a circle that has members, or that new codes are for, first asks where they go:
     * a contact in a circle we no longer have gets the name only (circles.js fieldsOf).
     */
    import { tick } from "svelte";
    import { MediaQuery } from "svelte/reactivity";
    import { Button, Select, SelectItem, TextInput } from "carbon-components-svelte";
    import Add from "carbon-icons-svelte/lib/Add.svelte";
    import Close from "carbon-icons-svelte/lib/Close.svelte";
    import ChoiceSwitch from "./ChoiceSwitch.svelte";
    import { aboutContact, circles, myAddressBook, orbitdb } from "../../stores.js";
    import { ownCardOf } from "#lib/card/own.js";
    import { businessCardsOf } from "#lib/card/business-cards.js";
    import { entriesOf } from "#lib/card/entries.js";
    import { saveCircles } from "#lib/network/p2p-operations.js";
    import { adoptActiveCircle, circleForCode, keepCircleOfCard } from "#lib/card/active-circle.js";
    import { activeBusinessCardOf, keepActiveBusinessCard } from "#lib/card/active-business-card.js";
    import { deviceStorage } from "#lib/identity/held-storage.js";
    import { CIRCLE_FIELDS, MAX_CIRCLES, MAX_CIRCLE_NAME, MIN_CIRCLES, changesOf, circleName, circlesOf, fieldName, membersOf, movedMembers, newCircle } from "#lib/card/circles.js";
    import { _ } from "#lib/i18n/index.js";

    /** our other business cards: each circle may name one, which its members get (circles.js businessCard) */
    const own = $derived(ownCardOf($myAddressBook, $orbitdb?.identity?.id));
    const businessCards = $derived(businessCardsOf(own));
    const mainName = $derived(entriesOf(own).organization || $_("contacts.businessCard.default"));
    function chooseBusinessCard(circle, id) {
        if (id) circle.businessCard = id;
        else delete circle.businessCard;
    }

    /** the circles being edited: a copy, saved with "Save circles" */
    let draft = $state(structuredClone($state.snapshot($circles)));
    let base = JSON.stringify($circles);
    // the circles changed on another device: shown, as long as nothing was changed here
    $effect(() => {
        const current = JSON.stringify($circles);
        if (current !== base && JSON.stringify(draft) === base) draft = JSON.parse(current);
        base = current;
    });
    /** compared as saved: circlesOf puts the fields in their order and trims the names */
    const changes = $derived(changesOf($circles, circlesOf($state.snapshot(draft))));
    const changed = $derived(changes > 0);
    let saving = $state(false);
    /** where the members of the circles removed in this draft go: circle id -> circle id, '' for no circle */
    let moves = $state({});
    /** a circle about to be removed, while Settings asks where its members go */
    let removing = $state();

    /** every circle at once: from the open Fold on, as the two panes of Settings */
    const wide = new MediaQuery("min-width: 52.5rem");
    /** on a phone: the circle chosen, the first until another is */
    let chosen = $state();
    const shown = $derived(draft.circles.find((circle) => circle.id === chosen) ?? draft.circles[0]);
    const shownIndex = $derived(draft.circles.findIndex((circle) => circle.id === shown?.id));
    /** on a phone: the chosen circle's name being edited, and its name before, for Escape */
    let renaming = $state(false);
    let nameBefore;
    /** @type {HTMLInputElement | null} */
    let nameField = $state(null);
    /** @type {HTMLButtonElement | HTMLAnchorElement | null} */
    let renameButton = $state(null);

    function toggle(circle, field) {
        circle.fields = circle.fields.includes(field) ? circle.fields.filter((it) => it !== field) : CIRCLE_FIELDS.filter((it) => it === field || circle.fields.includes(it));
    }
    function add() {
        if (draft.circles.length >= MAX_CIRCLES) return;
        const circle = newCircle(draft.circles, $_("circles.newCircle", { n: draft.circles.length + 1 }));
        draft.circles.push(circle);
        // on a phone the new circle is the one shown
        chosen = circle.id;
        renaming = false;
    }
    function remove(index) {
        if (draft.circles.length <= MIN_CIRCLES) return;
        const circle = draft.circles[index];
        // members moved into it earlier in this draft count too
        const count = membersOf($aboutContact, circle.id) + movedMembers($aboutContact, moves).filter((member) => member.circle === circle.id).length;
        const isDefault = draft.defaultCircle === circle.id;
        if (count === 0 && !isDefault) return removeNow(circle.id, "");
        // in doubt, less: the circle that shows the fewest fields is offered first
        const others = draft.circles.filter((it) => it.id !== circle.id);
        const target = [...others].sort((a, b) => a.fields.length - b.fields.length)[0]?.id ?? "";
        removing = { id: circle.id, name: circleName($_, circle), count, isDefault, target };
    }
    function removeNow(id, target) {
        const index = draft.circles.findIndex((it) => it.id === id);
        if (index === -1) return;
        draft.circles.splice(index, 1);
        moves[id] = target;
        if (draft.defaultCircle === id) draft.defaultCircle = target;
        // on a phone the circle that took its place is shown
        if (chosen === id) chosen = draft.circles[Math.min(index, draft.circles.length - 1)]?.id;
        removing = undefined;
        renaming = false;
    }
    async function startRenaming() {
        nameBefore = shown?.name;
        renaming = true;
        await tick();
        nameField?.focus();
    }
    async function stopRenaming() {
        renaming = false;
        await tick();
        renameButton?.focus();
    }
    /** a name as typed: none, the circle's default name */
    const rename = (circle, value) => (circle.name = value?.trim() || undefined);
    /**
     * What the start screen shows after circles were saved (active-circle.js):
     * - a new default for codes is the newest choice: it is the circle of the card shown,
     *   also where another was chosen there before;
     * - a circle that gives a business card of its own from now on, being the default just
     *   saved or the circle the codes are for: that card is shown, with this circle.
     */
    function shownOnStartScreen(before, saved) {
        const me = $orbitdb?.identity?.id;
        const shown = activeBusinessCardOf(deviceStorage, me, businessCards);
        adoptActiveCircle(deviceStorage, me, shown);
        const newDefault = saved.defaultCircle !== before.defaultCircle;
        const circle = newDefault ? saved.defaultCircle : circleForCode(deviceStorage, me, saved, shown);
        const cardOf = (circles) => circles.circles.find((it) => it.id === circle)?.businessCard;
        const ofCircle = cardOf(saved);
        const card = ofCircle && businessCards.some((it) => it.id === ofCircle) && (newDefault || ofCircle !== cardOf(before)) ? ofCircle : shown;
        if (card !== shown) keepActiveBusinessCard(deviceStorage, me, card);
        if (newDefault || card !== shown) keepCircleOfCard(deviceStorage, me, card, circle);
    }
    async function save() {
        saving = true;
        const before = JSON.parse(JSON.stringify($circles));
        try {
            await saveCircles($state.snapshot(draft), { moves: $state.snapshot(moves) });
            shownOnStartScreen(before, $state.snapshot(draft));
            // as saved: the next change starts from there
            moves = {};
            draft = structuredClone($state.snapshot($circles));
            base = JSON.stringify($circles);
        } catch (error) {
            console.log("could not save the circles:", error?.message);
        } finally {
            saving = false;
        }
    }
</script>

{#snippet removingPanel()}
    {#if removing}
        <div class="removing" data-testid="circle-removing">
            {#if removing.count > 0}<p>{$_("circles.removeMembers", { count: removing.count, name: removing.name })}</p>{/if}
            {#if removing.isDefault}<p>{$_("circles.removeDefault", { name: removing.name })}</p>{/if}
            <Select size="xl" labelText={$_("circles.moveTo")} bind:selected={removing.target}>
                {#each draft.circles.filter((it) => it.id !== removing.id) as circle (circle.id)}<SelectItem value={circle.id} text={circleName($_, circle)} />{/each}
                <SelectItem value="" text={$_("circles.wholeCard")} />
            </Select>
            <div class="buttons">
                <Button kind="danger-tertiary" size="small" on:click={() => removeNow(removing.id, removing.target)}>{$_("circles.removeConfirm")}</Button>
                <Button kind="ghost" size="small" on:click={() => (removing = undefined)}>{$_("common.cancel")}</Button>
            </div>
        </div>
    {/if}
{/snippet}

<!-- under the heading of Settings → Circles (Settings.svelte) -->
<div class="circles" data-testid="circle-settings" data-layout={wide.current ? "matrix" : "one-circle"}>
    <p class="hint">{$_("circles.hint")}</p>

    {#if wide.current}
        <ul class="names">
            {#each draft.circles as circle, i (circle.id)}
                <li>
                    <TextInput size="sm" hideLabel labelText={$_("circles.nameOf", { n: i + 1 })} placeholder={circleName($_, { id: circle.id })} maxlength={MAX_CIRCLE_NAME}
                               value={circle.name ?? ""} on:input={(event) => rename(circle, event.detail)} />
                    {#if draft.circles.length > MIN_CIRCLES}
                        <Button kind="ghost" size="small" icon={Close} iconDescription={$_("circles.remove", { name: circleName($_, circle) })} tooltipPosition="left" on:click={() => remove(i)} />
                    {/if}
                </li>
            {/each}
        </ul>
        {@render removingPanel()}
        {#if draft.circles.length < MAX_CIRCLES}
            <div><Button kind="ghost" size="small" class="flush" icon={Add} on:click={add}>{$_("circles.add")}</Button></div>
        {/if}

        <div class="matrix" role="region" aria-label={$_("circles.matrix")} tabindex="0">
            <table>
                <caption class="bx--visually-hidden">{$_("circles.matrix")}</caption>
                <thead>
                    <tr>
                        <th scope="col">{$_("circles.field")}</th>
                        {#each draft.circles as circle (circle.id)}<th scope="col">{circleName($_, circle)}</th>{/each}
                    </tr>
                </thead>
                <tbody>
                    <!-- the name is always on the card -->
                    <tr>
                        <th scope="row">{$_("circles.name")}</th>
                        {#each draft.circles as circle (circle.id)}<td class="always">{$_("circles.always")}</td>{/each}
                    </tr>
                    {#each CIRCLE_FIELDS as field (field)}
                        <tr>
                            <th scope="row">{fieldName($_, field)}</th>
                            {#each draft.circles as circle (circle.id)}
                                <td>
                                    <input type="checkbox" checked={circle.fields.includes(field)} onchange={() => toggle(circle, field)}
                                           aria-label={$_("circles.shows", { circle: circleName($_, circle), field: fieldName($_, field) })} />
                                </td>
                            {/each}
                        </tr>
                    {/each}
                </tbody>
            </table>
        </div>
    {:else if shown}
        <ChoiceSwitch id="circle-choice" label={$_("circles.circleOf")} choices={draft.circles.map((circle) => ({ value: circle.id, text: circleName($_, circle) }))}
                      value={shown.id} onchoose={(id) => ((chosen = id), (renaming = false))} />

        <div class="one-circle" data-testid="circle-shown" data-circle={shown.id}>
            <h4 class="sees" id="circle-sees">{$_("circles.sees", { name: circleName($_, shown) })}</h4>
            {#if renaming}
                <div class="renaming">
                    <TextInput size="sm" labelText={$_("circles.nameOf", { n: shownIndex + 1 })} placeholder={circleName($_, { id: shown.id })} maxlength={MAX_CIRCLE_NAME}
                               value={shown.name ?? ""} bind:ref={nameField} on:input={(event) => rename(shown, event.detail)}
                               on:keydown={(event) => {
                                   if (event.key !== "Enter" && event.key !== "Escape") return;
                                   // else the key reaches the Rename button, which has the focus by then, and opens the field again
                                   event.preventDefault();
                                   if (event.key === "Escape") shown.name = nameBefore;
                                   stopRenaming();
                               }} />
                    <Button kind="tertiary" size="small" on:click={stopRenaming}>{$_("circles.renameDone")}</Button>
                </div>
            {/if}
            <ul class="checks" aria-labelledby="circle-sees">
                <li class="always-row"><span>{$_("circles.name")}</span><span class="always">{$_("circles.always")}</span></li>
                {#each CIRCLE_FIELDS as field (field)}
                    <li>
                        <label>
                            <input type="checkbox" checked={shown.fields.includes(field)} onchange={() => toggle(shown, field)}
                                   aria-label={$_("circles.shows", { circle: circleName($_, shown), field: fieldName($_, field) })} />
                            <span>{fieldName($_, field)}</span>
                        </label>
                    </li>
                {/each}
            </ul>
            <div class="circle-actions">
                {#if !renaming}
                    <Button kind="ghost" size="small" class="flush" bind:ref={renameButton} on:click={startRenaming}>{$_("circles.rename", { name: circleName($_, shown) })}</Button>
                {/if}
                {#if draft.circles.length > MIN_CIRCLES}
                    <Button kind="ghost" size="small" aria-label={$_("circles.remove", { name: circleName($_, shown) })} on:click={() => remove(shownIndex)}>{$_("circles.removeShort")}</Button>
                {/if}
                {#if draft.circles.length < MAX_CIRCLES}
                    <Button kind="ghost" size="small" icon={Add} on:click={add}>{$_("circles.add")}</Button>
                {/if}
            </div>
            {@render removingPanel()}
        </div>
    {/if}

    {#if businessCards.length > 0}
        <!-- which business card each circle's members get, unless one was chosen for them -->
        <fieldset class="circle-cards" data-testid="circle-business-cards">
            <legend class="bx--label">{$_("circles.businessCards")}</legend>
            <p class="bx--form__helper-text">{$_("circles.businessCardsHelp")}</p>
            {#each draft.circles as circle (circle.id)}
                <Select size="sm" labelText={$_("circles.businessCardFor", { circle: circleName($_, circle) })} selected={circle.businessCard ?? ""}
                        on:change={(event) => chooseBusinessCard(circle, event.currentTarget.value)} data-testid="circle-business-card-{circle.id}">
                    <SelectItem value="" text={mainName} />
                    {#each businessCards as businessCard, i (businessCard.id)}
                        <SelectItem value={businessCard.id} text={businessCard.name || businessCard.organization || $_("form.businessCards.untitled", { n: i + 1 })} />
                    {/each}
                </Select>
            {/each}
        </fieldset>
    {/if}

    <Select size="xl" labelText={$_("circles.defaultCircle")} helperText={$_("circles.defaultCircleHelp")} bind:selected={draft.defaultCircle}>
        <SelectItem value="" text={$_("circles.wholeCard")} />
        {#each draft.circles as circle (circle.id)}<SelectItem value={circle.id} text={circleName($_, circle)} />{/each}
    </Select>

    {#if changed}
        <div class="save-bar" data-testid="circles-save-bar">
            <span class="unsaved">{$_("circles.unsaved", { count: changes })}</span>
            <Button size="small" disabled={saving} on:click={save}>{$_("circles.save")}</Button>
        </div>
    {/if}
</div>

<style>
    .circle-cards {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(min(100%, 14rem), 1fr));
        gap: 0.75rem 1rem;
        margin: 0;
        padding: 0;
        border: 0;
    }
    .circle-cards legend,
    .circle-cards > p {
        grid-column: 1 / -1;
    }
    .circles {
        display: flex;
        flex-direction: column;
        gap: 1rem;
        min-width: 0;
    }
    .hint {
        color: var(--cds-text-secondary, #c6c6c6);
    }
    .circles :global(.bx--btn) {
        margin: 0;
    }
    /* the names two by two, each with its remove button */
    .names {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 0.5rem 1rem;
        margin: 0;
        padding: 0;
        list-style: none;
    }
    .names li {
        display: flex;
        align-items: center;
        gap: 0.25rem;
        min-width: 0;
    }
    .names li :global(.bx--form-item) {
        flex: 1;
        min-width: 0;
    }
    .names :global(input) {
        margin: 0;
    }
    .removing {
        display: flex;
        flex-direction: column;
        gap: 0.75rem;
        max-width: 32rem;
    }
    .buttons {
        display: flex;
        gap: 0.5rem;
        flex-wrap: wrap;
    }
    .matrix {
        max-width: 100%;
        overflow-x: auto;
        border: 1px solid var(--cds-border-subtle-01, #393939);
    }
    table {
        border-collapse: collapse;
        width: 100%;
    }
    th,
    td {
        padding: 0.5rem;
        border-bottom: 1px solid var(--cds-border-subtle-01, #393939);
        text-align: center;
        vertical-align: middle;
        white-space: nowrap;
    }
    th[scope="row"],
    thead th:first-child {
        text-align: left;
        position: sticky;
        left: 0;
        background: var(--cds-layer-01, #262626);
    }
    thead th {
        font-weight: 600;
    }
    input[type="checkbox"] {
        width: 1.5rem;
        height: 1.5rem;
        margin: 0;
        accent-color: var(--cds-interactive, #4589ff);
    }
    .always {
        color: var(--cds-text-secondary, #c6c6c6);
        font-size: 0.75rem;
    }
    /* a phone: one circle, its fields one under the other */
    .one-circle {
        display: flex;
        flex-direction: column;
        gap: 0.5rem;
    }
    .sees {
        font-size: 1rem;
        font-weight: 600;
        line-height: 1.375;
    }
    .renaming {
        display: flex;
        align-items: flex-end;
        gap: 0.5rem;
    }
    .renaming :global(.bx--form-item) {
        flex: 1;
        min-width: 0;
    }
    .renaming :global(input) {
        margin: 0;
    }
    .checks {
        margin: 0;
        padding: 0;
        list-style: none;
        border-top: 1px solid var(--cds-border-subtle-01, #393939);
    }
    .checks li {
        border-bottom: 1px solid var(--cds-border-subtle-01, #393939);
    }
    .checks label,
    .always-row {
        display: flex;
        align-items: center;
        gap: 0.75rem;
        min-height: 3rem;
    }
    .always-row .always {
        margin-left: auto;
    }
    /* links rather than buttons: flush with the list above, and with each other where they wrap */
    .circle-actions {
        display: flex;
        flex-wrap: wrap;
        gap: 0 1.5rem;
    }
    .circle-actions :global(.bx--btn--ghost) {
        padding-left: 0;
        padding-right: 0;
    }
    /* "Save circles" stays in view while something is not saved: above the navigation at the
       bottom (Contacts and the body keep 4.5rem for it), the page's background below the bar
       down to the navigation; on a phone across the whole width */
    .save-bar {
        position: sticky;
        bottom: calc(4.5rem + env(safe-area-inset-bottom));
        z-index: 1;
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 0.5rem 1rem;
        margin: 0 -1rem;
        padding: 0.75rem 1rem;
        background: var(--cds-layer-01, #393939);
        border-top: 1px solid var(--cds-border-subtle-01, #6f6f6f);
        box-shadow: 0 1rem 0 0 var(--cds-background, #262626);
    }
    .unsaved {
        font-size: 0.875rem;
    }
    /* Carbon keeps room on the right for an icon this button has not: beside the text at 344 px */
    .save-bar :global(.bx--btn) {
        padding-right: 0.75rem;
    }
    @media (min-width: 52.5rem) {
        .save-bar {
            margin: 0;
        }
    }
    /* a desktop: the rail on the left, nothing at the bottom */
    @media (min-width: 66rem) {
        .save-bar {
            bottom: 0;
            box-shadow: none;
        }
    }
</style>
