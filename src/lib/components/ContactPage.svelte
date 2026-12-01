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
     */
    import { Accordion, AccordionItem, Button, Checkbox, ConfirmModal, InlineNotification } from "carbon-components-svelte";
    import TrashCan from "carbon-icons-svelte/lib/TrashCan.svelte";
    import CardEntries from "./CardEntries.svelte";
    import ContactCircle from "./ContactCircle.svelte";
    import ContactBusinessCard from "./ContactBusinessCard.svelte";
    import BusinessCard from "./BusinessCard.svelte";
    import CardViewer from "./CardViewer.svelte";
    import { vCardExtraOf } from "#lib/card/vcard-link.js";
    import ContactNotes from "./ContactNotes.svelte";
    import ContactPhoto from "./ContactPhoto.svelte";
    import MergeDialog from "./MergeDialog.svelte";
    import { duplicatesOf } from "#lib/card/duplicates.js";
    import VCardButton from "./VCardButton.svelte";
    import { entriesOf } from "#lib/card/entries.js";
    import { isPhoto } from "#lib/photo/photo.js";
    import { isWithheld } from "#lib/card/about.js";
    import { stopSharing } from "#lib/network/p2p-operations.js";
    import { aboutContact, myAddressBook, orbitdb, selectedAddr, selectedRowIds } from "../../stores.js";
    import { deleteContact } from "../../operations.js";
    import { notify } from "../../utils/utils.js";
    import { _, t, language } from "#lib/i18n/index.js";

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
    /** the same person under another DID, likely (duplicates.js): an email in common or the same name */
    const duplicates = $derived(placeholder ? [] : duplicatesOf($myAddressBook, card.owner, $orbitdb?.identity?.id));
    let merging = $state(false);
    /** their business card on the whole screen (CardViewer.svelte) */
    let viewing = $state(false);
</script>

<article class="contact-page" data-testid="contact-page">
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

    {#if !placeholder && name}
        <!-- their business card, as their template shows it (docs/business-card-templates.md); a tap: the whole screen -->
        <button type="button" class="business-card" onclick={() => (viewing = true)} aria-label={$_("viewer.open", { name })} data-testid="contact-business-card">
            <BusinessCard {card} testid="contact-business-card-image" />
        </button>
    {/if}

    {#if duplicates.length > 0}
        <div class="duplicate" data-testid="contact-duplicate">
            <InlineNotification lowContrast hideCloseButton kind="info"
                subtitle={name ? $_("contacts.duplicate", { name }) : $_("contacts.duplicateNameless")} />
            <Button kind="tertiary" size="field" on:click={() => (merging = true)}>{$_("contacts.merge")}</Button>
        </div>
        {#if merging}<MergeDialog bind:open={merging} cards={[card, ...duplicates]} />{/if}
    {/if}

    <CardEntries {card} reach testid="contact-details" />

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
            <!-- a copy for the phone's own address book (#146): the first of what can be done with the contact -->
            <div class="export"><VCardButton {card} label={$_("vcard.export")} testid="export-vcard" /></div>
        {/if}
        {#if shares}
            <Button kind="tertiary" on:click={() => (confirmStop = true)}>{$_("contacts.stopSharing")}</Button>
        {/if}
        <Button kind="danger-tertiary" icon={TrashCan} on:click={askToRemove}>{$_("contacts.remove")}</Button>
    </div>
</article>

{#if viewing}
    <CardViewer {card} vcard={vCardExtraOf(card, { language: $language, tr: $_ })} onclose={() => (viewing = false)} />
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
