<script>
    /**
     * @component The four places of the app (#110): Exchange · Contacts · My card · Settings.
     * At the bottom of the screen, under the thumb, on a phone and on the open Fold; a rail
     * on the left on a desktop. Links to the places' addresses (#/, #/contacts, #/card,
     * #/settings), so the browser's back button and a reload keep the place.
     *
     * A tap on a place says so (`onchoose`), also on the place on screen: Contacts goes back to
     * its list from a contact's page, from wherever it is tapped.
     *
     * While changes of our own card wait, not saved (operations.js leaveMyCard), My card has a
     * dot. And the navigation says how high it is (`--main-nav-height`): the card form keeps
     * its Save above it (ContactForm.svelte).
     */
    import Renew from "carbon-icons-svelte/lib/Renew.svelte";
    import UserMultiple from "carbon-icons-svelte/lib/UserMultiple.svelte";
    import UserProfile from "carbon-icons-svelte/lib/UserProfile.svelte";
    import SettingsIcon from "carbon-icons-svelte/lib/Settings.svelte";
    import { unsavedCard } from "../../stores.js";
    import { _ } from "#lib/i18n/index.js";

    /** @type {{ place: string, onchoose?: (place: string) => void }} the place on screen */
    let { place, onchoose } = $props();

    let height = $state(0);
    $effect(() => {
        if (height) document.documentElement.style.setProperty("--main-nav-height", `${height}px`);
    });

    const items = [
        { place: "exchange", href: "#/", label: "nav.exchange", icon: Renew },
        { place: "contacts", href: "#/contacts", label: "nav.contacts", icon: UserMultiple },
        { place: "card", href: "#/card", label: "nav.card", icon: UserProfile },
        { place: "settings", href: "#/settings", label: "nav.settings", icon: SettingsIcon }
    ];
</script>

<nav class="main-nav" aria-label={$_("nav.label")} data-testid="main-nav" bind:offsetHeight={height}>
    <ul>
        {#each items as item (item.place)}
            <li>
                <a href={item.href} onclick={() => onchoose?.(item.place)} aria-current={place === item.place ? "page" : undefined} class:current={place === item.place}>
                    <span class="icon">
                        <item.icon size={24} aria-hidden="true" />
                        {#if item.place === "card" && $unsavedCard && place !== "card"}<span class="dot" data-testid="nav-unsaved"></span>{/if}
                    </span>
                    <span class="label">{$_(item.label)}{#if item.place === "card" && $unsavedCard && place !== "card"}<span class="visually-hidden">: {$_("nav.unsaved")}</span>{/if}</span>
                </a>
            </li>
        {/each}
    </ul>
</nav>

<style>
    .main-nav ul {
        display: flex;
        margin: 0;
        padding: 0;
        list-style: none;
    }
    /* each place as wide as its label needs, the room left shared out: a long label (Meine
       Visitenkarte) stays on one line where the four fit, and wraps where they do not */
    .main-nav li {
        flex: 1 1 auto;
        min-width: 0;
    }
    .main-nav a {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 0.25rem;
        min-height: 3.5rem;
        padding: 0.25rem;
        color: var(--cds-text-secondary, #c6c6c6);
        font-size: 0.75rem;
        line-height: 1.2;
        text-align: center;
        /* a label wider than its place takes two lines, hyphenated where a word alone is
           too wide */
        hyphens: auto;
        overflow-wrap: break-word;
        text-decoration: none;
        border-top: 3px solid transparent;
    }
    .main-nav a.current {
        color: var(--cds-text-primary, #f4f4f4);
        border-top-color: var(--cds-border-interactive, #4589ff);
    }
    .icon {
        position: relative;
        display: flex;
    }
    .dot {
        position: absolute;
        top: -0.125rem;
        right: -0.375rem;
        width: 0.625rem;
        height: 0.625rem;
        border: 2px solid var(--cds-background, #262626);
        border-radius: 50%;
        background: var(--cds-support-warning, #f1c21b);
    }
    .visually-hidden {
        position: absolute;
        width: 1px;
        height: 1px;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
    }
    .main-nav a:focus-visible {
        outline: 2px solid var(--cds-focus, #ffffff);
        outline-offset: -2px;
    }
    /* a phone and the open Fold: at the bottom, under the thumb */
    @media (max-width: 65.98rem) {
        .main-nav {
            position: fixed;
            left: 0;
            right: 0;
            bottom: 0;
            z-index: 6000;
            background: var(--cds-background, #262626);
            border-top: 1px solid var(--cds-border-subtle-01, #6f6f6f);
            padding-bottom: env(safe-area-inset-bottom);
        }
    }
    /* a desktop: a rail on the left, with the labels beside the icons */
    @media (min-width: 66rem) {
        .main-nav {
            position: sticky;
            top: 3rem;
            align-self: flex-start;
            width: 12.5rem;
            flex: none;
        }
        .main-nav ul {
            flex-direction: column;
            gap: 0.25rem;
            padding: 1rem 0;
        }
        .main-nav a {
            flex-direction: row;
            justify-content: flex-start;
            gap: 0.75rem;
            min-height: 3rem;
            padding: 0 1rem;
            font-size: 0.875rem;
            text-align: left;
            border-top: 0;
            border-left: 3px solid transparent;
        }
        .main-nav a.current {
            border-left-color: var(--cds-border-interactive, #4589ff);
            background: var(--cds-layer-01, #393939);
        }
    }
</style>
