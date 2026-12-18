<script>
    /**
     * The app's four places (#110), each at its own address: Exchange (#/), Contacts
     * (#/contacts), My card (#/card) and Settings (#/settings, a section at
     * #/settings/<section>), reached through MainNav.
     */
    import { Button, ToastNotification } from "carbon-components-svelte";
    import ArrowLeft from "carbon-icons-svelte/lib/ArrowLeft.svelte";
    import UserFollow from "carbon-icons-svelte/lib/UserFollow.svelte";
    import ContactForm from "#lib/components/ContactForm.svelte";
    import ContactList from "#lib/components/ContactList.svelte";
    import ContactPage from "#lib/components/ContactPage.svelte";
    import Settings from "#lib/components/Settings.svelte";
    import Exchange from "#lib/components/Exchange.svelte";
    import SecureOffer from "#lib/components/SecureOffer.svelte";
    import SafeguardsOffer from "#lib/components/SafeguardsOffer.svelte";
    import ExchangeNotices from "#lib/components/ExchangeNotices.svelte";
    import MainNav from "#lib/components/MainNav.svelte";
    import MyCard from "#lib/components/MyCard.svelte";
    import AppInfo from "#lib/components/AppInfo.svelte";
    import { hash } from "./router.js";
    import {
        addingContact,
        editingCard,
        showNotification,
        notificationMessage,
        notificationKind,
        selectedRowIds,
        selectedAddr,
        orbitdb,
        contactOrder
    } from "../stores.js";
    import { backToMyCard, closeContact, leaveMyCard, loadContact, newContact } from "../operations.js";
    import { untrack } from "svelte";
    import { fly } from "svelte/transition";
    import { neighbourOf, swipeOf } from "#lib/contacts/browse.js";
    import { _ } from "#lib/i18n/index.js";

    /** the place on screen, from the address */
    const PLACES = { "/contacts": "contacts", "/card": "card", "/settings": "settings" };
    const place = $derived(PLACES[$hash] ?? "exchange");

    // a row picked in the list: its contact goes into the form. Again when Contacts comes
    // back: My card puts our own card into the same form meanwhile, and the contact stays open
    $effect(() => {
        if (place === "contacts" && $selectedRowIds.length > 0) loadContact($selectedRowIds[0])
    })
    // My card shows our own card, or before its first save the empty form for it; only when
    // the place turns to it, so the book changing under an open form leaves it alone
    $effect(() => {
        if (place === "card") untrack(backToMyCard)
        // leaving My card closes its form; changes not saved wait for it to come back
        else untrack(leaveMyCard)
    })
    /** a contact picked from the list, or one being added by hand: the form instead of the list */
    const contactOpen = $derived($selectedRowIds.length > 0 || $addingContact);
    /** how many contacts the list shows: with none, the pane beside it has nothing to offer */
    let contactCount = $state(0);
    /**
     * Leafing through the address book on a contact's page (lib/contacts/browse.js): a swipe
     * to the left is the next contact, one to the right the one before; the arrow keys too,
     * outside a field. The page slides in from the side it comes from.
     */
    let leafedBy = $state(0);
    function leaf(step) {
        const next = neighbourOf($contactOrder, $selectedRowIds[0], step);
        if (!next) return;
        leafedBy = step;
        selectedRowIds.set([next]);
    }
    /** where a finger touched the contact's page, and when @type {{ x: number, y: number, at: number } | undefined} */
    let touchedAt;
    /** a field, a button or a link keeps its own gestures */
    const ownGesture = (target) => target instanceof Element && Boolean(target.closest("input, textarea, select, [contenteditable], [role='tab'], [role='radio'], .bx--modal"));
    function pointerDown(event) {
        touchedAt = event.pointerType !== "mouse" && !ownGesture(event.target) ? { x: event.clientX, y: event.clientY, at: Date.now() } : undefined;
    }
    function pointerUp(event) {
        if (!touchedAt) return;
        const step = swipeOf({ dx: event.clientX - touchedAt.x, dy: event.clientY - touchedAt.y, ms: Date.now() - touchedAt.at });
        touchedAt = undefined;
        if (step) leaf(step);
    }
    /** an open dialog (Carbon keeps its closed ones in the page, so: the visible one) or the card on the whole screen keeps the keys */
    function keydown(event) {
        if (place !== "contacts" || $selectedRowIds.length === 0 || event.altKey || event.ctrlKey || event.metaKey) return;
        if (ownGesture(event.target) || document.querySelector(".bx--modal.is-visible, [data-testid='card-viewer']")) return;
        if (event.key === "ArrowRight") leaf(1);
        else if (event.key === "ArrowLeft") leaf(-1);
    }
    const reducedMotion = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

    /** a contact we keep by hand is ours to edit; anybody else's card is theirs, read-only */
    const editable = $derived($addingContact || ($selectedAddr?.owner && $selectedAddr.owner === $orbitdb?.identity?.id));
</script>

<svelte:window onkeydown={keydown} />

<div class="shell">
    <!-- Contacts in the navigation: its list, also from a contact's page -->
    <MainNav {place} onchoose={(chosen) => chosen === "contacts" && closeContact()} />
    <main class="content place" class:wide={place === "contacts" || place === "settings"} class:start={place === "exchange"} data-testid="place-{place}">
        <!-- a temporary identity with a contact: the offer to secure it, at the top of every place.
             Inside the column: before it, it lay under Carbon's fixed header -->
        <SecureOffer />
        <!-- with the second contact: recovery words and a second passkey (safeguards.js) -->
        <SafeguardsOffer />
        {#if place === "exchange"}
            <Exchange />
        {:else if place === "contacts"}
            <!-- a phone: the list, or a contact's page instead of it; the open Fold and a
                 desktop: the list on the left and the contact's page beside it (#110) -->
            <div class="contacts" class:open={contactOpen} data-testid="contacts">
                <div class="list-pane" data-testid="contacts-list-pane">
                    <!-- the heading and "Add contact" on one line: where the pane is narrow, the
                         button is its icon alone, until there is a first contact with its words -->
                    <div class="place-head contacts-head" class:wordy={contactCount === 0}>
                        <h2>{$_("nav.contacts")}</h2>
                        <Button kind="tertiary" size="sm" icon={UserFollow} class="add-contact" title={$_("contacts.add")} on:click={newContact}><span class="label">{$_("contacts.add")}</span></Button>
                    </div>
                    <ContactList bind:count={contactCount} />
                </div>
                <!-- a swipe leafs through the contacts; every contact is also on the list -->
                <!-- svelte-ignore a11y_no_static_element_interactions -->
                <div class="contact-pane" data-testid="contacts-contact-pane"
                     onpointerdown={pointerDown} onpointerup={pointerUp} onpointercancel={() => (touchedAt = undefined)}>
                    {#if contactOpen}
                        <!-- back to the list, where it is not beside the page -->
                        <div class="back"><Button kind="ghost" size="sm" icon={ArrowLeft} on:click={closeContact}>{$_("contacts.back")}</Button></div>
                        {#key $selectedRowIds[0]}
                            <div in:fly={{ x: leafedBy * 48, duration: leafedBy && !reducedMotion ? 220 : 0 }} onintroend={() => (leafedBy = 0)} data-testid="contact-leaf">
                                {#if editable}<ContactForm />{:else}<ContactPage />{/if}
                            </div>
                        {/key}
                    {:else if contactCount > 0}
                        <p class="choose" data-testid="contacts-choose">{$_("contacts.choose")}</p>
                    {/if}
                </div>
            </div>
        {:else if place === "card"}
            <div class="place-head"><h2 data-testid="card-heading">{$_($editingCard ? "card.editing" : "nav.card")}</h2></div>
            <MyCard />
        {:else}
            <!-- a list of sections, each at its own address (#/settings/circles): on a phone the
                 list or a section, from the open Fold on side by side, as Contacts (#110) -->
            <Settings />
        {/if}
        {#if $showNotification}
            <ToastNotification class="toast"
                               kind={$notificationKind}
                               title={$_(`toast.${$notificationKind}`)}
                               subtitle={$notificationMessage}
                               closeButtonDescription={$_('toast.close')} />
        {/if}
        <!-- whoever scanned our code has our card, theirs arrived: on every place, at the top -->
        <ExchangeNotices />
        <!-- which build runs and the legal texts: in Settings only, flush with its column. The
             imprint is two taps away from every place: Settings, then Imprint -->
        {#if place === "settings"}<AppInfo />{/if}
    </main>
</div>

<style>
    /* a finger moving sideways on a contact's page is a swipe through the contacts, not a scroll */
    .contact-pane {
        touch-action: pan-y;
    }
    /* below Carbon's fixed header, 3rem tall */
    .shell {
        display: flex;
        align-items: flex-start;
        padding-top: 3rem;
    }
    /* a desktop: the place a column of 40rem (Contacts: its two panes) in the middle of the
       room beside the rail, at least 3rem from the rail and from the screen's edge */
    .shell {
        column-gap: 3rem;
        padding-right: 3rem;
    }
    .place {
        flex: 1 1 auto;
        min-width: 0;
        max-width: 40rem;
        margin: 1.5rem auto;
    }
    .place.wide {
        max-width: 62rem;
    }
    /* room for the notices that lie over the page (ExchangeNotices.svelte): below the header,
       so that the page starts under them; on a desktop, where they are at the bottom, after
       the page's end, so that its last control can be scrolled out from under them */
    .place {
        padding-top: var(--exchange-notices-space, 0px);
    }
    @media (min-width: 66rem) {
        .place {
            padding-top: 0;
            padding-bottom: var(--exchange-notices-space, 0px);
        }
        /* Exchange: room for a large card (Exchange.svelte); its controls, and the offers
           above it, stay a column of 40rem in the middle */
        .place.start {
            max-width: 64rem;
        }
        .place.start > :global(:not(.exchange)) {
            max-width: 40rem;
            margin-inline: auto;
        }
    }
    .place :global(.app-info) {
        margin: 2rem 0 1rem;
    }
    /* a phone: one pane at a time */
    @media (max-width: 52.49rem) {
        .contacts.open .list-pane,
        .contacts:not(.open) .contact-pane {
            display: none;
        }
    }
    .choose {
        color: var(--cds-text-secondary, #c6c6c6);
    }
    /* a desktop, beside the list: a frame where the business card will be, the words in its middle */
    @media (min-width: 66rem) {
        .choose {
            display: grid;
            place-items: center;
            min-height: 16rem;
            margin: 0;
            padding: 2rem;
            border: 1px dashed var(--cds-border-strong-01, #8d8d8d);
            border-radius: 0.75rem;
            text-align: center;
        }
    }
    /* from the open Fold on (840 px, where Material's "expanded" width starts): the list on
       the left, kept in view while the page beside it scrolls (above the navigation at the
       bottom on the Fold); the contact's page beside it, as wide as it is elsewhere */
    @media (min-width: 52.5rem) {
        .contacts {
            display: flex;
            align-items: flex-start;
            gap: 1.5rem;
        }
        .list-pane {
            /* the pane scrolls itself: the search and the chips stay at its top (ContactList) */
            --contacts-sticky-top: 0;
            flex: 0 0 18rem;
            position: sticky;
            top: 4rem;
            max-height: calc(100dvh - 9.5rem - env(safe-area-inset-bottom));
            overflow-y: auto;
        }
        .contact-pane {
            flex: 1 1 auto;
            min-width: 0;
            max-width: 40rem;
            /* level with the list's heading */
            padding-top: 0.25rem;
        }
        .back {
            display: none;
        }
    }
    /* a desktop: the rail on the left instead of the navigation at the bottom */
    @media (min-width: 66rem) {
        .contacts {
            gap: 2rem;
        }
        .list-pane {
            flex-basis: 20rem;
            top: 4.5rem;
            max-height: calc(100dvh - 6rem);
        }
    }
    .place-head {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 0.5rem 1rem;
        margin-bottom: 1.5rem;
    }
    .place-head h2 {
        font-size: 1.75rem;
    }
    :global(.bx--btn, input) {
        margin-bottom: 1rem;
    }
    :global(.place-head .bx--btn) {
        margin-bottom: 0;
    }
    /* Contacts: the pane's width decides, not the screen's: the list is as narrow beside a
       contact's page on a desktop as on a phone */
    .contacts-head {
        container-type: inline-size;
        margin-bottom: 1rem;
    }
    @container (max-width: 28rem) {
        /* the icon alone, a square a thumb finds (44 px); its name stays for a screen reader */
        .contacts-head:not(.wordy) :global(.add-contact) {
            flex: none;
            justify-content: center;
            width: 2.75rem;
            height: 2.75rem;
            min-height: 2.75rem;
            padding: 0;
        }
        .contacts-head:not(.wordy) :global(.add-contact .bx--btn__icon) {
            position: static;
            width: 1.25rem;
            height: 1.25rem;
        }
        .contacts-head:not(.wordy) :global(.add-contact .label) {
            position: absolute;
            width: 1px;
            height: 1px;
            overflow: hidden;
            clip-path: inset(50%);
            white-space: nowrap;
        }
    }
    /* a phone and the open Fold: one column, a 16 px gutter, room for the navigation below */
    @media (max-width: 65.98rem) {
        .shell {
            display: block;
            padding-right: 0;
        }
        .place,
        .place.wide {
            margin: 1rem;
            max-width: none;
        }
        :global(body:has(.main-nav)) {
            padding-bottom: calc(4.5rem + env(safe-area-inset-bottom));
        }
        /* the start screen ends where the room for the navigation begins (Exchange.svelte):
           it keeps no room for the notices, which lie over its top (below) */
        .place.start {
            margin-bottom: 0;
            padding-top: 0;
        }
        /* the start screen reaches down to the navigation: a notice lies over its top, under
           the header, where it neither pushes the buttons away nor ends up under the navigation */
        .place.start > :global(.toast) {
            position: fixed;
            top: 3.5rem;
            left: 50%;
            translate: -50% 0;
            width: min(24rem, calc(100% - 2rem));
            max-width: none;
            margin: 0;
            z-index: 6000;
        }
    }
    /* the open Fold: wide like a tablet, held like a phone (#110). The navigation stays at the
       bottom, under the thumbs; a place is a column in the middle, Contacts its two panes
       across the screen */
    @media (min-width: 52.5rem) and (max-width: 65.98rem) {
        .place {
            max-width: 40rem;
            margin: 1.5rem auto;
        }
        .place.wide {
            max-width: none;
            margin: 1.5rem;
        }
    }
</style>
