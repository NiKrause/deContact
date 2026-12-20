<script>
    /**
     * @component My card (#110): our own card as others see it, and Edit, which opens the form.
     * Before the first save the form shows at once, under three lines on why: what the card is,
     * who can read it, and that changes reach everybody by themselves. "Later" leaves it for
     * now; Exchange then says to fill it in.
     *
     * The photo, or the initials, is a button with a camera on it: a tap chooses a photo (the
     * phone offers the camera and the gallery), the crop dialog (PhotoCrop.svelte) chooses its
     * section, and "Use photo" saves the card at once, without the form. With a photo the tap
     * opens a menu first: Change photo, Remove photo.
     *
     * A tap on the business card shows it on the whole screen (CardViewer.svelte), as a
     * contact sees it: with its cover first and its melody, where its template has them.
     * The details have the card as a vCard and to share (VCardButton.svelte).
     *
     * Designs (#215, card/design-set.js): "Share designs" hands our own designs, and the app's
     * own recommended, to somebody by a link (ShareDesigns.svelte). And where
     * a link to designs was opened before there was a card to show them with, a line says that
     * they wait. So does a line for each contact who offered us designs we have not looked at
     * (card/design-offer.js).
     *
     * The actions (#322) stay in sight: Edit, Share designs and Design collections are a bar at
     * the lower edge of the screen, above the navigation where that is at the bottom, as the
     * form's Update bar is (ContactForm.svelte). The bar is the last part of the card, so the
     * keyboard and a screen reader reach it after what it acts on, where it is seen. On a narrow
     * phone the two lesser actions are their icons; their names stay for a screen reader. The
     * further business cards are one row to swipe through, so that the page stays short.
     */
    import { Button, OverflowMenu, OverflowMenuItem } from "carbon-components-svelte";
    import { makeMainBusinessCard } from "#lib/network/p2p-operations.js";
    import Camera from "carbon-icons-svelte/lib/Camera.svelte";
    import Edit from "carbon-icons-svelte/lib/Edit.svelte";
    import ColorPalette from "carbon-icons-svelte/lib/ColorPalette.svelte";
    import Catalog from "carbon-icons-svelte/lib/Catalog.svelte";
    import ShareDesigns from "./ShareDesigns.svelte";
    import { COLLECTION_PLACE, designLink, waitingDesigns } from "#lib/card/design-link.js";
    import CardEntries from "./CardEntries.svelte";
    import ContactForm from "./ContactForm.svelte";
    import CardRecipients from "./CardRecipients.svelte";
    import ContactPhoto from "./ContactPhoto.svelte";
    import PhotoCrop from "./PhotoCrop.svelte";
    import { entriesOf } from "#lib/card/entries.js";
    import { ownCardOf } from "#lib/card/own.js";
    import { cardWithBusinessCard, businessCardsOf } from "#lib/card/business-cards.js";
    import BusinessCard from "./BusinessCard.svelte";
    import CardViewer from "./CardViewer.svelte";
    import CardViewSwitch from "./CardViewSwitch.svelte";
    import VCardButton from "./VCardButton.svelte";
    import { cardView } from "#lib/card/card-view.js";
    import { isPhoto } from "#lib/photo/photo.js";
    import { offersFor } from "#lib/card/design-offer.js";
    import { get } from "svelte/store";
    import { aboutContact, editingCard, formStartTab, myAddressBook, orbitdb } from "../../stores.js";

    /** the part of the form something led to (operations.js editMyDesign): once, then the details again */
    function startTab() {
        const tab = get(formStartTab);
        formStartTab.set("details");
        return tab;
    }
    import { cancelCardEdit, editMyCard, saveMyPhoto } from "../../operations.js";
    import { _ } from "#lib/i18n/index.js";

    const me = $derived($orbitdb?.identity?.id);
    /** our card as the book has it now */
    const card = $derived(ownCardOf($myAddressBook, me));
    const text = (value) => (typeof value === "string" ? value.trim() : "");
    const name = $derived([text(card?.firstName), text(card?.lastName)].filter(Boolean).join(" "));
    const initials = $derived([text(card?.firstName)[0] ?? "", text(card?.lastName)[0] ?? ""].join("").toUpperCase() || "?");
    const entries = $derived(entriesOf(card));
    /** under the name: the job title, the organisation and the city of the first address */
    const sub = $derived([entries.title, entries.organization, entries.addresses[0]?.city].filter(Boolean).join(" · "));
    /** our other business cards (business-cards.js), by the names we gave them */
    const others = $derived(businessCardsOf(card).map((businessCard, i) => businessCard.name || businessCard.organization || $_("form.businessCards.untitled", { n: i + 1 })));

    /** whether a business card of ours has a design of our own: those can be handed to somebody */
    let sharingDesigns = $state(false);
    /** designs our contacts offer us and we have not looked at (design-offer.js) */
    const offered = $derived(offersFor($myAddressBook, $aboutContact, me).filter((it) => !it.seen));

    /** our business card on the whole screen (CardViewer.svelte) */
    let viewing = $state(false);
    /** @type {HTMLInputElement | undefined} */
    let photoInput = $state();
    /** the picked or taken image, while the crop dialog is open @type {File | undefined} */
    let cropping = $state();
    /** what went wrong with the photo: a key of the catalogue @type {string | undefined} */
    let photoProblem = $state();
    /** another business card about to become the main one: asked first, it changes what most contacts get */
    let makingMain = $state();
    let busyMain = $state(false);
    async function makeMain(id) {
        busyMain = true;
        try {
            await makeMainBusinessCard(id, { name: entriesOf(card).organization || $_("card.previousMain") });
            makingMain = undefined;
        } catch (error) {
            console.log("could not make it the main business card:", error?.message);
        } finally {
            busyMain = false;
        }
    }

    const choosePhoto = () => photoInput?.click();
    function chosen(event) {
        const input = event.currentTarget;
        const file = input.files?.[0];
        input.value = ""; // the same file can be chosen again
        if (!file) return;
        photoProblem = undefined;
        cropping = file;
    }
    async function usePhoto(photo) {
        cropping = undefined;
        await saveMyPhoto(photo);
    }
    function photoFailed(error) {
        console.log("could not use the photo:", error?.message);
        cropping = undefined;
        photoProblem = "form.photoProblem";
    }
</script>

{#if !card}
    <!-- the first card: why, then the form -->
    <ul class="why" data-testid="card-why">
        <li>{$_("card.whyWhat")}</li>
        <li>{$_("card.whyWho")}</li>
        <li>{$_("card.whyUpdates")}</li>
    </ul>
    <ContactForm />
    <a class="later" href="#/" data-testid="card-later">{$_("card.later")}</a>
{:else if $editingCard}
    <!-- Cancel is in the form's bar, beside Update -->
    <ContactForm oncancel={cancelCardEdit} start={startTab()} />
{:else}
    <article class="my-card" data-testid="my-card">
        {#if $waitingDesigns}
            <p class="waiting" role="status" data-testid="designs-waiting">
                {$_("designs.waiting")}
                <a href={designLink("", $waitingDesigns)}>{$_("designs.look")}</a>
            </p>
        {/if}
        {#each offered as it (it.offer.k)}
            <p class="waiting" role="status" data-testid="designs-offered">
                {it.name ? $_("designs.offered", { name: it.name }) : $_("designs.offeredNameless")}
                <a href={designLink("", it.offer.k)}>{$_("designs.look")}</a>
            </p>
        {/each}
        <!-- the business card, or the photo, name and details: one of them (card-view.js) -->
        <div class="top">
            <p class="hint">{$_("card.asOthersSeeIt")}</p>
            <CardViewSwitch />
        </div>
        {#if $cardView === "card"}
        <button type="button" class="business-card" onclick={() => (viewing = true)} aria-label={$_("viewer.openMine")} data-testid="my-business-card-open">
            <BusinessCard {card} testid="my-business-card" />
        </button>
        {#if others.length}
            <p class="hint" data-testid="my-other-cards">{$_("card.otherCards", { names: others.join(", ") })}</p>
            <!-- one row to swipe through (#322): a grid made the page long, and the actions far -->
            <div class="other-cards" data-testid="my-other-cards-row">
                {#each businessCardsOf(card) as businessCard, i (businessCard.id)}
                    <div class="other-card" class:asking={makingMain === businessCard.id}>
                        <BusinessCard card={cardWithBusinessCard(card, businessCard)} size="small" testid="my-other-business-card" />
                        {#if makingMain === businessCard.id}
                            <div class="make-main" role="group" data-testid="make-main-confirm">
                                <p>{$_("card.makeMainConfirm", { name: others[i] })}</p>
                                <div class="make-main-actions">
                                    <Button size="small" disabled={busyMain} on:click={() => makeMain(businessCard.id)}>{$_("card.makeMainYes")}</Button>
                                    <Button size="small" kind="ghost" disabled={busyMain} on:click={() => (makingMain = undefined)}>{$_("common.cancel")}</Button>
                                </div>
                            </div>
                        {:else}
                            <Button size="small" kind="ghost" class="flush" on:click={() => (makingMain = businessCard.id)} data-testid="make-main">{$_("card.makeMain")}</Button>
                        {/if}
                    </div>
                {/each}
            </div>
        {/if}
        {:else}
        <header class="who">
            <!-- no capture attribute: on a phone the system then offers the camera and the gallery -->
            <input bind:this={photoInput} type="file" accept="image/*" hidden onchange={chosen} />
            {#if isPhoto(card.photo)}
                <OverflowMenu class="photo-button" aria-label={$_("card.photoMenu")} data-testid="my-card-photo-button">
                    <span slot="menu" class="avatar">
                        <ContactPhoto photo={card.photo} size={96} testid="my-card-photo" />
                        <span class="badge" aria-hidden="true"><Camera size={16} /></span>
                    </span>
                    <OverflowMenuItem text={$_("card.changePhoto")} on:click={choosePhoto} />
                    <OverflowMenuItem danger text={$_("card.removePhoto")} on:click={() => saveMyPhoto(undefined)} />
                </OverflowMenu>
            {:else}
                <!-- the button lies over the initials, without text of its own: its name is what it does -->
                <span class="avatar">
                    <span class="initials" aria-hidden="true">{initials}</span>
                    <button type="button" class="photo-button over" aria-label={$_("card.addPhoto")} onclick={choosePhoto} data-testid="my-card-photo-button">
                        <span class="badge" aria-hidden="true"><Camera size={16} /></span>
                    </button>
                </span>
            {/if}
            <div>
                <h3 class="name" data-testid="my-card-name">{name || entries.emails[0]?.value || ""}</h3>
                {#if sub}<p class="sub">{sub}</p>{/if}
            </div>
        </header>
        {#if photoProblem}<p class="problem" role="alert">{$_(photoProblem)}</p>{/if}
        <CardEntries {card} testid="my-card-details" />
        {/if}
        {#if $cardView !== "card"}
            <!-- for somebody without deContact: our card as a vCard, and as a picture and a vCard to share -->
            <div class="export"><VCardButton {card} share label={$_("vcard.export")} help={$_("vcard.helpMine")} testid="my-card-vcard" /></div>
        {/if}
        <!-- in sight at the lower edge (#322); the last part, so it is reached after the card -->
        <div class="actions" data-testid="my-card-actions">
            <Button kind="primary" size="field" icon={Edit} on:click={editMyCard} data-testid="my-card-edit">{$_("card.edit")}</Button>
            <Button kind="tertiary" size="field" icon={ColorPalette} class="lesser" title={$_("designs.share")} on:click={() => (sharingDesigns = true)} data-testid="share-designs-open"><span class="label">{$_("designs.share")}</span></Button>
            <!-- collections of designs on IPFS (#240): a CID typed in, or the app's own -->
            <Button kind="ghost" size="field" icon={Catalog} class="lesser" title={$_("collection.openPage")} href="#{COLLECTION_PLACE}" data-testid="design-collections-open"><span class="label">{$_("collection.openPage")}</span></Button>
        </div>
    </article>
    <!-- who has this card without being in our contacts, and the way to stop sharing with them -->
    <CardRecipients />
    {#if cropping}
        <PhotoCrop file={cropping} onapply={usePhoto} oncancel={() => (cropping = undefined)} onproblem={photoFailed} />
    {/if}
{/if}

{#if card}
    <ShareDesigns bind:open={sharingDesigns} {card} />
{/if}

{#if viewing && card}
    <CardViewer {card} onclose={() => (viewing = false)} testid="my-card-viewer" />
{/if}

<style>
    .business-card {
        display: block;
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
    .why {
        display: flex;
        flex-direction: column;
        gap: 0.75rem;
        max-width: 40rem;
        margin: 0 0 1.5rem;
        padding: 1rem;
        list-style: none;
        background: var(--cds-layer-01, #262626);
    }
    .waiting {
        padding: 0.75rem 1rem;
        background: var(--cds-layer-01, #262626);
        border-left: 3px solid var(--cds-interactive-01, #0f62fe);
    }
    .waiting a {
        margin-left: 0.5rem;
    }
    .later {
        display: inline-block;
        margin: 0.5rem 0 1rem;
    }
    .my-card {
        display: flex;
        flex-direction: column;
        gap: 1.5rem;
        max-width: 40rem;
    }
    /* the line over the card, the switch at its end */
    .top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 1rem;
    }
    /* one row, swiped or scrolled sideways, each card snapping to the row's start; the row
       reaches to the screen's edge on a phone, so that the next card shows that there is more */
    .other-cards {
        display: flex;
        gap: 1rem;
        align-items: flex-start;
        overflow-x: auto;
        overscroll-behavior-x: contain;
        scroll-snap-type: x mandatory;
        scroll-padding-inline: 0;
        padding-bottom: 0.5rem;
    }
    /* a smaller business card, and what makes it the main one under it */
    .other-card {
        display: flex;
        flex: none;
        flex-direction: column;
        align-items: flex-start;
        gap: 0.25rem;
        width: 10rem;
        scroll-snap-align: start;
    }
    /* the question whether it becomes the main one needs more room than the card */
    .other-card.asking {
        width: 16rem;
    }
    .make-main {
        display: flex;
        flex-direction: column;
        gap: 0.5rem;
        padding: 0.75rem;
        background: var(--cds-layer-01, #262626);
        font-size: 0.875rem;
    }
    .make-main-actions {
        display: flex;
        flex-wrap: wrap;
        gap: 0.5rem;
    }
    .hint,
    .sub {
        color: var(--cds-text-secondary, #525252);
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
        background: var(--cds-layer-accent-01, #393939);
        color: var(--cds-text-primary, #f4f4f4);
        font-size: 2rem;
        font-weight: 600;
    }
    /* the photo or the initials as a button, round, with a camera at its lower right */
    .avatar {
        position: relative;
        display: inline-flex;
        flex: none;
        border-radius: 50%;
    }
    button.over {
        position: absolute;
        inset: 0;
        padding: 0;
        border: 0;
        border-radius: 50%;
        background: none;
        color: inherit;
        cursor: pointer;
    }
    button.over:focus {
        outline: 2px solid var(--cds-focus, #0f62fe);
        outline-offset: 2px;
    }
    /* the photo keeps its size, the name and the line under it wrap beside it: else a long
       line squeezed the button, and the photo slipped out of it to the left */
    .who > :global(.photo-button),
    .who > .avatar {
        flex: none;
    }
    .who > div {
        min-width: 0;
        overflow-wrap: anywhere;
    }
    .who :global(.photo-button.bx--overflow-menu) {
        width: auto;
        height: auto;
        padding: 0;
        border-radius: 50%;
        background: none;
        box-shadow: none;
    }
    .who :global(.photo-button:focus),
    .who :global(.photo-button:focus-visible) {
        outline: 2px solid var(--cds-focus, #0f62fe);
        outline-offset: 2px;
    }
    .badge {
        position: absolute;
        right: 0;
        bottom: 0;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 2rem;
        height: 2rem;
        border-radius: 50%;
        border: 2px solid var(--cds-ui-background, #ffffff);
        background: var(--cds-interactive-01, #0f62fe);
        color: var(--cds-text-on-color, #ffffff);
    }
    .badge :global(svg) {
        fill: currentColor;
    }
    .problem {
        color: var(--cds-text-error, #da1e28);
    }
    .name {
        font-size: 1.75rem;
        overflow-wrap: anywhere;
    }
    /* the actions stay in reach: at the lower edge of the screen, above the navigation where
       that is at the bottom (MainNav.svelte says how high it is), as the form's bar does */
    .actions {
        position: sticky;
        bottom: var(--main-nav-height, calc(3.5rem + 1px + env(safe-area-inset-bottom)));
        z-index: 2;
        display: flex;
        flex-wrap: wrap;
        gap: 0.5rem;
        margin-top: -0.75rem;
        padding: 0.75rem 0;
        background: var(--cds-background, #ffffff);
        border-top: 1px solid var(--cds-border-subtle, #e0e0e0);
    }
    @media (min-width: 66rem) {
        .actions {
            bottom: 0;
        }
    }
    /* as high as a thumb needs (44 px); Carbon's room for an icon at the end */
    .actions :global(.bx--btn) {
        min-height: 2.75rem;
        margin: 0;
        padding-inline-start: 1rem;
        align-items: center;
    }
    /* a narrow phone: the two lesser actions are their icons; their names stay for a screen reader */
    @media (max-width: 29.98rem) {
        .actions :global(.bx--btn.lesser) {
            flex: none;
            justify-content: center;
            width: 2.75rem;
            padding: 0;
        }
        .actions :global(.bx--btn.lesser .bx--btn__icon) {
            position: static;
            width: 1.25rem;
            height: 1.25rem;
        }
        .actions :global(.bx--btn.lesser .label) {
            position: absolute;
            width: 1px;
            height: 1px;
            overflow: hidden;
            clip-path: inset(50%);
            white-space: nowrap;
        }
    }
</style>
