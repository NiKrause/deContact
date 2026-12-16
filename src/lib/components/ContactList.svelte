<script>
    /**
     * @component The contacts (#110): a list with a photo or initials, the name, and the
     * organisation or the city of the first address (#109).
     * A tap opens the contact page; the contact open is marked (`aria-current`), for the open
     * Fold and the desktop, where the page shows beside the list. Search appears from SEARCH_FROM contacts on; no
     * paging, no radio buttons. Our own card is under My card, not here (#123); the records that only
     * remember somebody's book (`subscriber`) are no contacts.
     *
     * Right above the list, below the search, once a contact is in a circle, a row of chips: All, each circle with
     * contacts, No circle, with their counts (lib/contacts/circle-filter.js). A chip shows its
     * contacts only; the search and the swipe on a contact's page keep to it. Too many for the
     * width, the row scrolls sideways on a touch screen and wraps with a mouse. The chip chosen
     * stays on this device. Search and chips stay in view while the list scrolls; a search that
     * finds nobody says so.
     */
    import { Search } from "carbon-components-svelte";
    import ContactPhoto from "./ContactPhoto.svelte";
    import { entriesOf, subtitleOf } from "#lib/card/entries.js";
    import { isPhoto } from "#lib/photo/photo.js";
    import { aboutContact, circles, contactOrder, myAddressBook, orbitdb, selectedRowIds } from "../../stores.js";
    import { ALL, chosenChip, circleChips, rowsInCircle } from "#lib/contacts/circle-filter.js";
    import { circleName } from "#lib/card/circles.js";
    import { deviceStorage } from "#lib/identity/held-storage.js";
    import { _ } from "#lib/i18n/index.js";

    /** @type {{ count?: number }} how many contacts there are, for the page around the list */
    let { count = $bindable(0) } = $props();

    /** from how many contacts on the list can be searched */
    const SEARCH_FROM = 10;
    let query = $state("");

    const me = $derived($orbitdb?.identity?.id);
    /** a placeholder for a request (its last name is the DID it waits for), or one they declined */
    const isPlaceholder = (row) => row.lastName === row.owner;
    /** the name a row shows: never a DID */
    const nameOf = (row, tr) => {
        if (isPlaceholder(row)) return row.firstName === "request canceled" ? tr("contacts.canceled") : tr("contacts.invited");
        return [row.firstName, row.lastName].filter((part) => typeof part === "string" && part.trim()).join(" ") || row.email || tr("contacts.nameless");
    };
    const initialsOf = (row) =>
        isPlaceholder(row) ? "?" : [row.firstName, row.lastName].map((part) => (typeof part === "string" ? part.trim()[0] ?? "" : "")).join("").toUpperCase() || "?";
    /** the second line: the organisation, else the city of the first address (#109) */
    const subOf = (row) => subtitleOf(row);
    /** what a search finds a contact by: the name and every entry of their card */
    const wordsOf = (row, tr) => {
        const { organization, title, phones, emails, addresses, social } = entriesOf(row);
        return [nameOf(row, tr), organization, title, ...phones.map((it) => it.value), ...emails.map((it) => it.value), ...addresses.flatMap((it) => [it.street, it.city]), ...social.map((it) => it.handle)];
    };

    const contacts = $derived(
        ($myAddressBook ?? [])
            .filter((row) => !row.subscriber && !(row.own && row.owner === me))
            .sort((a, b) => nameOf(a, $_).localeCompare(nameOf(b, $_)))
    );
    /** the chip chosen above the list, kept on this device */
    const CIRCLE_KEY = "decontact.contacts-circle";
    let chosen = $state(readChosen());
    function readChosen() {
        try {
            return deviceStorage.getItem(CIRCLE_KEY) ?? ALL;
        } catch {
            return ALL;
        }
    }
    function choose(id) {
        chosen = id;
        try {
            deviceStorage.setItem(CIRCLE_KEY, id);
        } catch {
            // kept for this visit only
        }
    }
    const chips = $derived(circleChips(contacts, $aboutContact, $circles));
    const chosenNow = $derived(chosenChip(chips, chosen));
    /** the arrow keys move between the chips, as in a group of radio buttons */
    function chipKey(event, index) {
        if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
        event.preventDefault();
        event.stopPropagation();
        const next = chips[(index + (event.key === "ArrowRight" ? 1 : chips.length - 1)) % chips.length];
        choose(next.id);
        document.getElementById(`circle-chip-${next.id || "none"}`)?.focus();
    }
    /** the width of the fade at the row's end, in px (2rem, as in the style below) */
    const FADE = 32;
    /** the row of chips; the chip chosen is brought into it, also the one remembered from last time */
    let chipRow = $state();
    $effect(() => {
        const chip = chipRow?.querySelector(`#circle-chip-${CSS.escape(chosenNow || "none")}`);
        if (!chip) return;
        const row = chipRow.getBoundingClientRect();
        const box = chip.getBoundingClientRect();
        // the row's own scrolling only: the page stays where it is
        if (box.left < row.left || box.right > row.right - FADE) chipRow.scrollLeft += box.left - row.left - (row.width - box.width) / 2;
    });
    const label = (tr, chip) => (chip.id === ALL ? tr("contacts.circles.all") : chip.circle ? circleName(tr, chip.circle) : tr("contacts.circles.none"));

    const shown = $derived.by(() => {
        const inCircle = rowsInCircle(contacts, chosenNow, $aboutContact, $circles);
        const words = query.trim().toLowerCase();
        if (!words) return inCircle;
        return inCircle.filter((row) =>
            wordsOf(row, $_).some((text) => text.toLowerCase().includes(words))
        );
    });

    /** the name of the chip chosen, unless it is All: for what the search says when it finds nobody */
    const chosenCircle = $derived.by(() => {
        const chip = chips.find((it) => it.id === chosenNow);
        return chip && chip.id !== ALL ? label($_, chip) : "";
    });

    $effect(() => {
        count = contacts.length;
    });
    // what a swipe on a contact's page leafs through: the list as it shows now
    $effect(() => {
        contactOrder.set(shown.map((row) => row.id));
    });

    /** the contact page of `row` */
    const open = (row) => selectedRowIds.set([row.id]);
</script>

<!-- the search and the circles stay in view while the list scrolls under them -->
<div class="filters" class:some={contacts.length >= SEARCH_FROM || chips.length > 0}>
{#if contacts.length >= SEARCH_FROM}
    <div class="search">
        <Search size="lg" labelText={$_("contacts.searchLabel")} placeholder={$_("contacts.search")} closeButtonLabelText={$_("contacts.clearSearch")} bind:value={query} />
    </div>
{/if}
{#if chips.length > 0}
    <!-- the circles: a group of radio buttons, right above what they filter; the row scrolls
         sideways when it is wider than the list -->
    <div class="circles">
        <div class="chips" role="radiogroup" aria-label={$_("contacts.circles.label")} data-testid="circle-chips" bind:this={chipRow}>
            {#each chips as chip, index (chip.id)}
                <button type="button" role="radio" id="circle-chip-{chip.id || 'none'}" class="chip" class:chosen={chip.id === chosenNow}
                        aria-checked={chip.id === chosenNow} tabindex={chip.id === chosenNow ? 0 : -1}
                        onclick={() => choose(chip.id)} onkeydown={(event) => chipKey(event, index)} data-testid="circle-chip">
                    {label($_, chip)} <span class="count">{chip.count}</span>
                </button>
            {/each}
            <a class="edit" href="#/settings/circles">{$_("contacts.circles.edit")}</a>
        </div>
    </div>
{/if}
</div>
{#if contacts.length === 0}
    <p class="empty" data-testid="contacts-empty">{$_("contacts.empty")}</p>
{/if}
{#if contacts.length > 0 && shown.length === 0}
    <!-- the search found nobody: said, and with a circle chosen, a way to look in all of them -->
    <div class="no-match" role="status" data-testid="contacts-no-match">
        <p>{chosenCircle ? $_("contacts.noMatchInCircle", { query: query.trim(), circle: chosenCircle }) : $_("contacts.noMatch", { query: query.trim() })}</p>
        {#if chosenCircle}<button type="button" class="all" onclick={() => choose(ALL)}>{$_("contacts.searchAll")}</button>{/if}
    </div>
{/if}
<ul class="contact-list" data-testid="contact-list">
    {#each shown as row (row.id)}
        <li>
            <button
                type="button"
                class="contact"
                class:current={row.id === $selectedRowIds[0]}
                aria-current={row.id === $selectedRowIds[0] ? "true" : undefined}
                data-testid="contact-row"
                onclick={() => open(row)}>
                <span class="avatar" aria-hidden="true">
                    {#if isPhoto(row.photo)}
                        <ContactPhoto photo={row.photo} size={48} />
                    {:else}
                        <span class="initials">{initialsOf(row)}</span>
                    {/if}
                </span>
                <span class="text">
                    <span class="name">{nameOf(row, $_)}</span>
                    {#if subOf(row)}<span class="sub">{subOf(row)}</span>{/if}
                </span>
            </button>
        </li>
    {/each}
</ul>

<style>
    .contact-list {
        margin: 0;
        padding: 0;
        list-style: none;
    }
    .contact {
        display: flex;
        align-items: center;
        gap: 1rem;
        width: 100%;
        min-height: 4rem;
        padding: 0.5rem 0.25rem;
        border: 0;
        border-bottom: 1px solid var(--cds-border-subtle-01, #6f6f6f);
        background: none;
        color: inherit;
        font: inherit;
        text-align: left;
        cursor: pointer;
    }
    .contact:hover {
        background: var(--cds-background-hover, rgba(141, 141, 141, 0.16));
    }
    .contact:focus-visible {
        outline: 2px solid var(--cds-focus, #ffffff);
        outline-offset: -2px;
    }
    .avatar {
        display: inline-flex;
        flex: none;
    }
    .initials {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 3rem;
        height: 3rem;
        border-radius: 50%;
        background: var(--cds-layer-accent-01, #525252);
        color: var(--cds-text-primary, #f4f4f4);
        font-weight: 600;
    }
    .text {
        display: flex;
        flex-direction: column;
        min-width: 0;
    }
    .name {
        font-size: 1rem;
        overflow-wrap: anywhere;
    }
    .sub {
        color: var(--cds-text-secondary, #c6c6c6);
        font-size: 0.875rem;
    }
    /* the contact open beside the list (the open Fold, a desktop): a layer, so the initials'
       circle still shows */
    .contact.current {
        background: var(--cds-layer-01, #393939);
        box-shadow: inset 3px 0 0 var(--cds-border-interactive, #4589ff);
    }
    .empty {
        color: var(--cds-text-secondary, #c6c6c6);
        margin-bottom: 1rem;
    }
    /* the search and the chips stay under the header while the list scrolls (the list's own
       pane beside a contact's page: at its top; routes/+page.svelte sets where). Not on a
       screen too low for it, a phone on its side. */
    .filters.some {
        margin: 0 -0.25rem;
        padding: 0.25rem 0.25rem 0;
        background: var(--cds-background, #262626);
    }
    @media (min-height: 34rem) {
        .filters.some {
            position: sticky;
            top: var(--contacts-sticky-top, 3rem);
            z-index: 1;
        }
    }
    .no-match {
        padding: 1rem 0.25rem;
        color: var(--cds-text-secondary, #c6c6c6);
    }
    .no-match .all {
        margin-top: 0.5rem;
        padding: 0;
        border: 0;
        background: none;
        color: var(--cds-link-primary, #78a9ff);
        font: inherit;
        text-decoration: underline;
        cursor: pointer;
    }
    .no-match .all:focus-visible {
        outline: 2px solid var(--cds-focus, #ffffff);
        outline-offset: 2px;
    }
    /* the search: the page gives every input a margin below (routes/+page.svelte), which
       would push Carbon's magnifier off the middle of the field */
    .search {
        margin-bottom: 0.75rem;
    }
    .search :global(input) {
        margin-bottom: 0;
    }
    /* the chips: one row, scrolling sideways when it is wider than the list, its end faded;
       room after the last chip, so that it can leave the fade. With a mouse they wrap (below) */
    .circles {
        margin: 0 -0.25rem;
        padding-bottom: 0.5rem;
    }
    .chips {
        display: flex;
        align-items: center;
        gap: 0.5rem;
        padding: 0.25rem 2rem 0.25rem 0.25rem;
        overflow-x: auto;
        scroll-snap-type: x proximity;
        scrollbar-width: thin;
        mask-image: linear-gradient(to right, #000 calc(100% - 2rem), transparent);
    }
    /* a mouse or a trackpad: the chips wrap onto a second line, none cut off at the list's
       edge (a bar to drag is hidden on many systems until the row is scrolled) */
    @media (hover: hover) and (pointer: fine) {
        .chips {
            flex-wrap: wrap;
            padding-right: 0.25rem;
            overflow-x: visible;
            mask-image: none;
        }
    }
    /* a finger scrolls the row itself: no bar under it */
    @media (hover: none) {
        .chips {
            scrollbar-width: none;
        }
        .chips::-webkit-scrollbar {
            display: none;
        }
    }
    .chip {
        flex: none;
        display: inline-flex;
        align-items: center;
        gap: 0.375rem;
        min-height: 2.25rem;
        padding: 0 0.875rem;
        border: 1px solid var(--cds-border-strong-01, #8d8d8d);
        border-radius: 1.125rem;
        background: none;
        color: var(--cds-text-primary, #f4f4f4);
        font: inherit;
        font-size: 0.875rem;
        white-space: nowrap;
        cursor: pointer;
        scroll-snap-align: start;
    }
    .chip:hover {
        background: var(--cds-background-hover, rgba(141, 141, 141, 0.16));
    }
    .chip.chosen {
        border-color: var(--cds-interactive, #0f62fe);
        background: var(--cds-interactive, #0f62fe);
        color: var(--cds-text-on-color, #ffffff);
    }
    .chip:focus-visible {
        outline: 2px solid var(--cds-focus, #ffffff);
        outline-offset: 2px;
    }
    .count {
        opacity: 0.8;
        font-variant-numeric: tabular-nums;
    }
    .edit {
        flex: none;
        padding: 0 0.5rem 0 0.25rem;
        font-size: 0.875rem;
        white-space: nowrap;
    }
</style>
