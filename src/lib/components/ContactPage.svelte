<script>
    /**
     * @component A contact's page (#110): their card as they share it, read-only, with every
     * entry of #109: a phone number calls, an email writes, an address reads in lines and can be
     * copied (CardEntries.svelte). Their DID and the address of their book sit under a
     * collapsed "Technical details". Two wishes have a button each. "Remove contact" asks
     * first, then removes them from our list; a checkbox, checked, also takes our card out of
     * their book (operations.js deleteContact). "Stop sharing" takes our card out of their book
     * and keeps them (p2p-operations.js stopSharing); their page then says that they do not
     * get our card.
     *
     * Two tabs: "Card", their business card large (a tap: the whole screen, to look at it),
     * and "Details", everything else, with their card as a vCard and to share. The tab chosen stays while leafing through the contacts (contactTab).
     * A contact without a card yet (a placeholder) shows the details alone.
     *
     * Designs (#215, card/design-offer.js): where their card offers us designs, a line leads to
     * them. "Send designs" opens the dialog with them chosen (ShareDesigns.svelte); without a
     * design of our own the dialog says so, leads to our card's design and offers the app's
     * designs to recommend. What we sent has a
     * line with "Take them back".
     */
    import { Accordion, AccordionItem, Button, Checkbox, ConfirmModal, InlineNotification } from "carbon-components-svelte";
    import TrashCan from "carbon-icons-svelte/lib/TrashCan.svelte";
    import CardEntries from "./CardEntries.svelte";
    import ContactCircle from "./ContactCircle.svelte";
    import ContactApps from "./ContactApps.svelte";
    import ContactBusinessCard from "./ContactBusinessCard.svelte";
    import BusinessCard from "./BusinessCard.svelte";
    import CardViewer from "./CardViewer.svelte";
    import ContactNotes from "./ContactNotes.svelte";
    import ContactPhoto from "./ContactPhoto.svelte";
    import MergeDialog from "./MergeDialog.svelte";
    import { duplicatesOf } from "#lib/card/duplicates.js";
    import VCardButton from "./VCardButton.svelte";
    import { entriesOf } from "#lib/card/entries.js";
    import { languageFor, languagesIn } from "#lib/card/languages.js";
    import { offerOf } from "#lib/card/design-offer.js";
    import { designLink } from "#lib/card/design-link.js";
    import { ownCardOf } from "#lib/card/own.js";
    import ShareDesigns from "./ShareDesigns.svelte";
    import { isPhoto } from "#lib/photo/photo.js";
    import { isWithheld } from "#lib/card/about.js";
    import { stopSharing, withdrawDesigns } from "#lib/network/p2p-operations.js";
    import { aboutContact, cardArrivedAt, contactTab, myAddressBook, orbitdb, selectedAddr, selectedRowIds } from "../../stores.js";
    import { updatedAtOf } from "#lib/card/updated.js";
    import { textIn as formTextIn } from "#lib/forms/form-template.js";
    import { deleteContact } from "../../operations.js";
    import { notify } from "../../utils/utils.js";
    import { _, t, formatDateTime, language, readerLanguages } from "#lib/i18n/index.js";

    /** the card as the book has it now: a change of theirs shows while the page is open */
    const card = $derived(($myAddressBook ?? []).find((row) => row.id === $selectedRowIds[0]) ?? $selectedAddr ?? {});
    const text = (value) => (typeof value === "string" ? value.trim() : "");
    /** a placeholder for a request: its last name is the DID it waits for, which is no name */
    const placeholder = $derived(text(card.lastName) !== "" && card.lastName === card.owner);
    const name = $derived(placeholder ? "" : [text(card.firstName), text(card.lastName)].filter(Boolean).join(" "));
    const initials = $derived(placeholder ? "?" : [text(card.firstName)[0] ?? "", text(card.lastName)[0] ?? ""].join("").toUpperCase() || "?");
    /** under the name: their organisation and the city of their first address */
    const entries = $derived(entriesOf(card));
    const sub = $derived([entries.title, entries.organization, entries.addresses[0]?.city].filter(Boolean).join(" · "));

    let confirmRemove = $state(false);
    /** we stopped sharing our card with them: they are a contact, and get nothing of ours */
    const withheld = $derived(isWithheld($aboutContact.get(text(card.owner))));
    /** our card may be with them: not for a placeholder (removing it takes back whatever went), not once withheld */
    const shares = $derived(Boolean(text(card.owner)) && !placeholder && !withheld);
    /** the checkbox of the remove dialog: our card leaves their book too */
    let withdrawCard = $state(true);
    let confirmStop = $state(false);

    function askToRemove() {
        withdrawCard = true;
        confirmRemove = true;
    }

    async function stop() {
        await stopSharing(text(card.owner));
        notify(name ? t("notify.sharingStopped", { name }) : t("notify.sharingStoppedNameless"));
    }
    /**
     * Designs between us and them (card/design-offer.js): what their card offers us, what we
     * offered them, and whether we have designs of our own to send.
     */
    const theirDesigns = $derived(placeholder ? undefined : offerOf(card.designs));
    const ourDesigns = $derived(offerOf($aboutContact.get(text(card.owner))?.designs));
    const ownCard = $derived(ownCardOf($myAddressBook, $orbitdb?.identity?.id));
    // offered also without a design of our own: the dialog then says what is missing and leads there
    const canSendDesigns = $derived(shares && card.owner !== $orbitdb?.identity?.id);
    let sendingDesigns = $state(false);
    /** the designs we offered them, taken back: their page and their business card page drop the line */
    const takeBack = () => withdrawDesigns(text(card.owner)).catch((error) => console.warn("the designs could not be taken back", error));

    /** the same person under another DID, likely (duplicates.js): an email in common or the same name */
    const duplicates = $derived(placeholder ? [] : duplicatesOf($myAddressBook, card.owner, $orbitdb?.identity?.id));
    let merging = $state(false);
    /** their business card on the whole screen (CardViewer.svelte) */
    let viewing = $state(false);
    /**
     * The language their card shows in (card/languages.js): ours where their card has it,
     * else its default; a language button of the whole-screen view chooses another, for this
     * contact, while their page is open.
     */
    let chosenLanguage = $state({ of: "", tag: "" });
    const cardLanguage = $derived.by(() => {
        const chosen = chosenLanguage.of === card.id && (chosenLanguage.tag === "" || languagesIn(entries.alt).includes(chosenLanguage.tag));
        return chosen ? chosenLanguage.tag : languageFor(entries, readerLanguages({ current: $language }));
    });

    /**
     * When they changed their card (their clock, card/updated.js) and when it arrived on this
     * device (ours, contacts/card-times.js); either may not be known: a card from an older app
     * says no time, and the first look of this device learned the cards without their times.
     */
    const changedAt = $derived(placeholder ? undefined : updatedAtOf(card));
    const arrivedAt = $derived(placeholder ? undefined : $cardArrivedAt.get(card.owner));
    /** a card made from what somebody entered in a form link of ours (lib/forms): the link and its template */
    const fromForm = $derived.by(() => {
        const form = card?.form;
        if (!form || typeof form !== "object") return undefined;
        const names = form.template && typeof form.template === "object" ? form.template : {};
        const template = formTextIn(names, $language, Object.keys(names)[0] ?? "");
        return { template, label: typeof form.label === "string" ? form.label : "" };
    });
    /** a card a connected app added (lib/apps, `add`): the app's name as the person saw it when connecting it */
    const fromApp = $derived(card?.app && typeof card.app === "object" && typeof card.app.label === "string" ? card.app.label : undefined);

    /** a card to show: the two tabs; a placeholder has none, only the details */
    const hasCard = $derived(!placeholder && Boolean(name));
    const tab = $derived(hasCard ? $contactTab : "details");
    const TABS = ["card", "details"];
    /** the arrow keys move between the tabs, as a tab list does; they leaf through contacts elsewhere */
    function tabKey(event) {
        if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
        event.preventDefault();
        event.stopPropagation();
        const next = TABS[(TABS.indexOf(tab) + (event.key === "ArrowRight" ? 1 : TABS.length - 1)) % TABS.length];
        contactTab.set(next);
        document.getElementById(`contact-tab-${next}`)?.focus();
    }
</script>

{#snippet times()}
    {#if changedAt !== undefined || arrivedAt !== undefined || fromForm || fromApp !== undefined}
        <p class="times" data-testid="contact-times">
            {#if fromApp !== undefined}<span data-testid="contact-from-app">{$_("contacts.fromApp", { app: fromApp || $_("formLink.question.anApp") })}</span>{/if}
            {#if fromForm}<span data-testid="contact-from-form">{fromForm.label ? $_("contacts.fromFormLink", fromForm) : $_("contacts.fromForm", fromForm)}</span>{/if}
            {#if changedAt !== undefined}<span data-testid="contact-changed">{$_("contacts.changedAt", { time: formatDateTime(changedAt) })}</span>{/if}
            {#if arrivedAt !== undefined}<span data-testid="contact-arrived">{$_("contacts.arrivedAt", { time: formatDateTime(arrivedAt) })}</span>{/if}
        </p>
    {/if}
{/snippet}

<!-- one person under two DIDs (duplicates.js): said on both tabs, as a notice of an arrival
     leads to the card (#263, ExchangeNotices.svelte) -->
{#snippet twice()}
    {#if duplicates.length > 0}
        <div class="duplicate" data-testid="contact-duplicate">
            <InlineNotification lowContrast hideCloseButton kind="info"
                subtitle={name ? $_("contacts.duplicate", { name }) : $_("contacts.duplicateNameless")} />
            <Button kind="tertiary" size="field" on:click={() => (merging = true)}>{$_("contacts.merge")}</Button>
        </div>
    {/if}
{/snippet}

<article class="contact-page" data-testid="contact-page">
    {#if merging && duplicates.length > 0}<MergeDialog bind:open={merging} cards={[card, ...duplicates]} />{/if}
    {#if hasCard}
        <div class="tabs" role="tablist" aria-label={$_("contacts.tabs.label", { name })} data-testid="contact-tabs">
            {#each TABS as which (which)}
                <button type="button" role="tab" id="contact-tab-{which}" class:selected={tab === which}
                        aria-selected={tab === which} aria-controls="contact-panel-{which}" tabindex={tab === which ? 0 : -1}
                        onclick={() => contactTab.set(which)} onkeydown={tabKey} data-testid="contact-tab-{which}">{$_(`contacts.tabs.${which}`)}</button>
            {/each}
        </div>
    {/if}

    {#if tab === "card"}
        <div class="panel" role="tabpanel" id="contact-panel-card" aria-labelledby="contact-tab-card">
            {@render twice()}
            <!-- their business card, as their template shows it (docs/business-card-templates.md); a tap: the whole screen -->
            <button type="button" class="business-card" onclick={() => (viewing = true)} aria-label={$_("viewer.open", { name })} data-testid="contact-business-card">
                <BusinessCard {card} language={cardLanguage} testid="contact-business-card-image" />
            </button>
            <p class="hint">{$_("contacts.tabs.cardHint")}</p>
            {@render times()}
        </div>
    {:else}
    <div class="panel" role={hasCard ? "tabpanel" : undefined} id="contact-panel-details" aria-labelledby={hasCard ? "contact-tab-details" : undefined}>
    <header class="who">
        {#if isPhoto(card.photo)}
            <ContactPhoto photo={card.photo} size={96} testid="contact-details-photo" />
        {:else}
            <span class="initials" aria-hidden="true">{initials}</span>
        {/if}
        <div>
            <h3 class="name" data-testid="contact-name">{name || $_(placeholder ? "contacts.invited" : "contacts.nameless")}</h3>
            {#if sub}<p class="sub" data-testid="contact-sub">{sub}</p>{/if}
        </div>
    </header>
    {@render times()}

    {@render twice()}

    <CardEntries {card} reach testid="contact-details" />

    <!-- the apps they show us (#341): an offer in words, nothing connects by itself -->
    <ContactApps {card} name={text(card.firstName) || name} />

    {#if theirDesigns}
        <!-- designs they made for us (#215): their card carries where they lie -->
        <p class="designs" data-testid="contact-designs">
            {theirDesigns.name ? $_("designs.offeredNamed", { name: text(card.firstName) || name, set: theirDesigns.name }) : $_("designs.offered", { name: text(card.firstName) || name })}
            <a href={designLink("", theirDesigns.k)}>{$_("designs.look")}</a>
        </p>
    {/if}
    {#if ourDesigns}
        <p class="designs" data-testid="contact-designs-sent">
            {ourDesigns.name ? $_("designs.sentNamed", { set: ourDesigns.name }) : $_("designs.sent")}
            <Button kind="ghost" size="small" on:click={takeBack} data-testid="contact-designs-withdraw">{$_("designs.withdraw")}</Button>
        </p>
    {/if}

    {#if withheld}
        <div class="withheld" data-testid="contact-withheld">
            <p>{name ? $_("contacts.withheld", { name }) : $_("contacts.withheldNameless")}</p>
            <p class="helper">{$_("contacts.withheldHelp")}</p>
        </div>
    {/if}
    {#if text(card.owner)}
        {#if !withheld}
            <!-- which of our business cards they get (business-cards.js), and which fields of it (#100) -->
            <ContactBusinessCard did={text(card.owner)} />
            <ContactCircle did={text(card.owner)} name={placeholder ? "" : text(card.firstName) || name} />
        {/if}
        <!-- ours alone, never part of their card (#109) -->
        <ContactNotes did={text(card.owner)} name={placeholder ? "" : text(card.firstName) || name} />
    {/if}

    {#if text(card.owner) || text(card.sharedAddress)}
        <Accordion>
            <AccordionItem title={$_("contacts.details.technical")}>
                <dl class="technical">
                    {#if text(card.owner)}<dt>{$_("contacts.details.did")}</dt><dd>{text(card.owner)}</dd>{/if}
                    {#if text(card.sharedAddress)}<dt>{$_("contacts.details.book")}</dt><dd>{text(card.sharedAddress)}</dd>{/if}
                </dl>
            </AccordionItem>
        </Accordion>
    {/if}

    <div class="actions">
        {#if !placeholder && name}
            <!-- a copy for the phone's own address book (#146), and the card handed on as a picture and a
                 vCard: the first of what can be done with the contact -->
            <div class="export"><VCardButton {card} share label={$_("vcard.export")} testid="export-vcard" /></div>
        {/if}
        {#if canSendDesigns}
            <Button kind="tertiary" on:click={() => (sendingDesigns = true)} data-testid="contact-send-designs">{$_("designs.sendDesigns")}</Button>
        {/if}
        {#if shares}
            <Button kind="tertiary" on:click={() => (confirmStop = true)}>{$_("contacts.stopSharing")}</Button>
        {/if}
        <Button kind="danger-tertiary" icon={TrashCan} on:click={askToRemove}>{$_("contacts.remove")}</Button>
    </div>
    </div>
    {/if}
</article>

{#if canSendDesigns}
    <ShareDesigns bind:open={sendingDesigns} card={ownCard} contact={text(card.owner)} />
{/if}
{#if viewing}
    <CardViewer {card} bind:language={() => cardLanguage, (tag) => (chosenLanguage = { of: card.id, tag })} onclose={() => (viewing = false)} />
{/if}

<ConfirmModal
        bind:open={confirmRemove}
        title={name ? $_("form.removeTitle", { name }) : $_("form.removeTitleNameless")}
        confirmText={$_("form.remove")}
        cancelText={$_("common.cancel")}
        confirm={() => deleteContact({ withdrawCard: shares ? withdrawCard : true })}>
    {#if shares}
        <!-- two wishes: they go from our list, and our card leaves their book -->
        <p>{$_("contacts.removeLead")}</p>
        <div class="withdraw" data-testid="remove-withdraw">
            <Checkbox bind:checked={withdrawCard} labelText={name ? $_("contacts.removeWithdraw", { name }) : $_("contacts.removeWithdrawNameless")} />
            <p class="helper">{$_("contacts.removeWithdrawHelp")}</p>
        </div>
    {:else if withheld}
        <p>{$_("contacts.removeLead")}</p>
    {:else}
        <p>{$_("form.removeText")}</p>
    {/if}
</ConfirmModal>

<ConfirmModal
        bind:open={confirmStop}
        title={name ? $_("contacts.stopSharingTitle", { name }) : $_("contacts.stopSharingTitleNameless")}
        confirmText={$_("contacts.stopSharing")}
        cancelText={$_("common.cancel")}
        confirm={stop}>
    <p>{$_("contacts.stopSharingText")}</p>
    <p>{$_("contacts.stopSharingKept")}</p>
</ConfirmModal>

<style>
    /* two tabs, Carbon's line under the chosen one */
    .tabs {
        display: flex;
        border-bottom: 1px solid var(--cds-border-subtle, #393939);
    }
    .tabs button {
        flex: 0 0 auto;
        min-width: 7rem;
        min-height: 3rem;
        padding: 0.75rem 1rem;
        border: 0;
        border-bottom: 3px solid transparent;
        background: none;
        color: var(--cds-text-secondary, #c6c6c6);
        font: inherit;
        font-size: 0.875rem;
        cursor: pointer;
    }
    .tabs button.selected {
        color: var(--cds-text-primary, #f4f4f4);
        border-bottom-color: var(--cds-border-interactive, #4589ff);
        font-weight: 600;
    }
    .tabs button:focus-visible {
        outline: 2px solid var(--cds-focus, #fff);
        outline-offset: -2px;
    }
    .panel {
        display: flex;
        flex-direction: column;
        gap: inherit;
    }
    .hint {
        color: var(--cds-text-secondary, #c6c6c6);
        font-size: 0.875rem;
        text-align: center;
    }
    /* a desktop: the page is wider than the card, which stands on the left; the hint starts
       where the card does, as the times under it, not in the middle of the empty room */
    @media (min-width: 66rem) {
        .hint {
            text-align: start;
        }
    }
    /* designs between us and them: a notice, like the one on My business card */
    .designs {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 0.25rem 0.75rem;
        padding: 0.75rem 1rem;
        background: var(--cds-layer-01, #262626);
        border-left: 3px solid var(--cds-interactive-01, #0f62fe);
    }
    /* "Take them back" begins where the text does, also on a line of its own */
    .designs :global(.bx--btn--ghost) {
        margin-left: -1rem;
    }
    .business-card {
        align-self: flex-start;
        width: 100%;
        max-width: 34rem;
        padding: 0;
        border: 0;
        background: none;
        cursor: zoom-in;
    }
    .business-card:focus-visible {
        outline: 2px solid var(--cds-focus, #0f62fe);
        outline-offset: 4px;
        border-radius: 0.75rem;
    }
    .contact-page {
        display: flex;
        flex-direction: column;
        gap: 1.5rem;
        max-width: 40rem;
    }
    .who {
        display: flex;
        align-items: center;
        gap: 1rem;
    }
    .who > div {
        min-width: 0;
        overflow-wrap: anywhere;
    }
    .initials {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 6rem;
        height: 6rem;
        flex: none;
        border-radius: 50%;
        background: var(--cds-layer-accent-01, #525252);
        font-size: 2rem;
        font-weight: 600;
    }
    .name {
        font-size: 1.75rem;
        overflow-wrap: anywhere;
    }
    .sub {
        color: var(--cds-text-secondary, #c6c6c6);
    }
    /* when the card was changed and when it arrived here: small, one after the other */
    .times {
        display: flex;
        flex-wrap: wrap;
        gap: 0 1rem;
        color: var(--cds-text-secondary, #c6c6c6);
        font-size: 0.75rem;
    }
    dl {
        display: grid;
        grid-template-columns: max-content 1fr;
        gap: 0.75rem 1.5rem;
        margin: 0;
    }
    dt {
        color: var(--cds-text-secondary, #c6c6c6);
    }
    dd {
        margin: 0;
        min-width: 0;
        overflow-wrap: anywhere;
    }
    .duplicate {
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        gap: 0.5rem;
    }
    .duplicate :global(.bx--inline-notification) {
        margin: 0;
        max-width: none;
    }
    .actions {
        display: flex;
        flex-wrap: wrap;
        gap: 0.5rem 1rem;
    }
    .actions :global(.bx--btn) {
        margin: 0;
    }
    /* its line of help under it, the other buttons below */
    .export {
        flex: 1 1 100%;
    }
    .withdraw {
        margin-top: 1rem;
    }
    .helper {
        color: var(--cds-text-secondary);
        font-size: 0.875rem;
    }
</style>
