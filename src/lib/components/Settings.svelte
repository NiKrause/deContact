<script>
    /**
     * @component Settings (#110): a list of sections, each at an address of its own
     * (#/settings/appearance, …/security, …/circles, …/apps, …/forms, …/network, …/developer), as a phone's
     * settings are. On a phone the list is the page, and a section opens instead of it, with a
     * way back; from the open Fold on (52.5rem, as Contacts) the list stays on the left and the
     * section shows beside it, Appearance until another is chosen. The browser's back button
     * goes back to the list, and a link may name a section.
     *
     * Every section stays in the page while Settings is open, hidden unless shown: circles not
     * saved yet and recovery words on screen are still there after a look at another section.
     */
    import { tick } from "svelte";
    import { MediaQuery } from "svelte/reactivity";
    import { Button } from "carbon-components-svelte";
    import ArrowLeft from "carbon-icons-svelte/lib/ArrowLeft.svelte";
    import SettingsList from "./SettingsList.svelte";
    import AppearanceSettings from "./AppearanceSettings.svelte";
    import PasskeySettings from "./PasskeySettings.svelte";
    import SecureOffer from "./SecureOffer.svelte";
    import CircleSettings from "./CircleSettings.svelte";
    import NetworkSettings from "./NetworkSettings.svelte";
    import ConnectedAppsSettings from "./ConnectedAppsSettings.svelte";
    import CardAppsSettings from "./CardAppsSettings.svelte";
    import FormsSettings from "./FormsSettings.svelte";
    import DeveloperSettings from "./DeveloperSettings.svelte";
    import InstallApp from "./InstallApp.svelte";
    import { session } from "#lib/identity/session.js";
    import { _ } from "#lib/i18n/index.js";
    import { FIRST_SECTION, SECTIONS, sectionOf } from "#lib/settings-sections.js";
    import { subpage } from "../../routes/router.js";

    /** the section the address names; none: the list */
    const chosen = $derived(sectionOf($subpage));
    /** where the list and a section are side by side */
    const wide = new MediaQuery("min-width: 52.5rem");
    /** the section on screen: beside the list, there always is one */
    const shown = $derived(chosen ?? FIRST_SECTION);

    /** each section's heading, which takes the focus when the section is chosen @type {Record<string, HTMLElement | undefined>} */
    const headings = $state({});
    /** the section before, to give the focus back to its row in the list */
    let before = chosen;
    /** the section was opened from the list in this tab: its way back is the browser's */
    let fromList = false;

    // a section chosen: the focus to its heading, so a screen reader reads where it is; back to
    // the list: to the row of the section left. Not when Settings opens at an address.
    $effect(() => {
        const now = chosen;
        if (now === before) return;
        const left = before;
        before = now;
        fromList = Boolean(now) && !left;
        tick().then(() => {
            if (now) headings[now]?.focus();
            else if (left) /** @type {HTMLElement | null} */ (document.querySelector(`[data-testid="settings-row-${left}"]`))?.focus();
        });
    });

    /**
     * back to the list: the browser's step back when the list opened this section, else the list's address
     * @param {MouseEvent} event
     */
    function back(event) {
        if (!fromList) return;
        event.preventDefault();
        history.back();
    }
</script>

<div class="settings" class:open={Boolean(chosen)} data-testid="settings">
    <div class="list-pane" data-testid="settings-list-pane">
        <div class="place-head"><h2>{$_("nav.settings")}</h2></div>
        <SettingsList current={chosen ?? (wide.current ? FIRST_SECTION : undefined)} />
        <!-- until the app runs installed (#146) -->
        <div class="install"><InstallApp testid="settings-install" /></div>
    </div>

    <div class="section-pane" data-testid="settings-section" data-section={shown}>
        <!-- back to the list, where it is not beside the section -->
        <div class="back"><Button kind="ghost" size="sm" icon={ArrowLeft} href="#/settings" on:click={back}>{$_("settings.back")}</Button></div>
        {#each SECTIONS as id (id)}
            <section class="section" hidden={shown !== id} aria-labelledby="settings-{id}-title" data-testid="settings-{id}">
                <h3 class="section-title" id="settings-{id}-title" tabindex="-1" bind:this={headings[id]}>{$_(`settings.sections.${id}`)}</h3>
                {#if id === "appearance"}
                    <AppearanceSettings />
                {:else if id === "security"}
                    <!-- a temporary identity (#97) has no vault yet: securing it comes first -->
                    {#if $session?.temporary}<SecureOffer inSettings />{:else}<PasskeySettings />{/if}
                {:else if id === "circles"}
                    <!-- which fields of our card each circle sees (#100) -->
                    <CircleSettings />
                {:else if id === "apps"}
                    <!-- other apps paired with this address book (lib/apps) -->
                    <ConnectedAppsSettings />
                    <CardAppsSettings />
                {:else if id === "forms"}
                    <!-- form templates and the form links made from them (lib/forms) -->
                    <FormsSettings />
                {:else if id === "network"}
                    <NetworkSettings />
                {:else}
                    <DeveloperSettings />
                {/if}
            </section>
        {/each}
    </div>
</div>

<style>
    .place-head {
        margin-bottom: 1.5rem;
    }
    .place-head h2 {
        font-size: 1.75rem;
    }
    .install {
        margin-top: 1.5rem;
    }
    .install:empty {
        display: none;
    }
    .section {
        display: flex;
        flex-direction: column;
        gap: 1.5rem;
        /* the passkeys' and the developer's long values wrap or scroll inside, not the page */
        min-width: 0;
    }
    /* the actions of a group in a section (#110): one under the other and one width, the whole
       width up to 20rem; a ghost button among them, or alone, flush with the text above it */
    .section :global(.settings-actions) {
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        gap: 0.5rem;
    }
    .section :global(.settings-actions > .bx--btn) {
        width: 100%;
        max-width: 20rem;
        margin: 0;
    }
    .section :global(.bx--btn--ghost.flush) {
        padding-left: 0;
    }
    /* Carbon's reset shows every <section> as a block, the hidden ones too */
    .section[hidden] {
        display: none;
    }
    .section-title {
        font-size: 1.75rem;
        line-height: 1.29;
    }
    /* the focus comes here from the list: shown to a keyboard, not after a tap */
    .section-title:focus {
        outline: none;
    }
    .section-title:focus-visible {
        outline: 2px solid var(--cds-focus, #ffffff);
        outline-offset: 2px;
    }
    .back :global(.bx--btn) {
        margin: 0 0 0.5rem -1rem;
    }
    /* a phone: the list, or the section instead of it */
    @media (max-width: 52.49rem) {
        .settings.open .list-pane,
        .settings:not(.open) .section-pane {
            display: none;
        }
    }
    /* from the open Fold on: the list on the left, kept in view; the section beside it, as wide
       as a place is elsewhere */
    @media (min-width: 52.5rem) {
        .settings {
            display: flex;
            align-items: flex-start;
            gap: 1.5rem;
        }
        .list-pane {
            flex: 0 0 18rem;
            position: sticky;
            top: 4rem;
        }
        .section-pane {
            flex: 1 1 auto;
            min-width: 0;
            max-width: 40rem;
        }
        .back {
            display: none;
        }
    }
    /* a desktop: the rail on the left instead of the navigation at the bottom */
    @media (min-width: 66rem) {
        .settings {
            gap: 2rem;
        }
        .list-pane {
            flex-basis: 20rem;
            top: 4.5rem;
        }
    }
</style>
