<script>
    /**
     * @component The list of Settings (#110): one row per section, a link to its address
     * (#/settings/circles), with where it stands below its name, so the list says it before a
     * section is opened. On a phone it is the page itself; from the open Fold on, it stays
     * beside the section shown, which it marks.
     */
    import ColorPalette from "carbon-icons-svelte/lib/ColorPalette.svelte";
    import Password from "carbon-icons-svelte/lib/Password.svelte";
    import Events from "carbon-icons-svelte/lib/Events.svelte";
    import Connect from "carbon-icons-svelte/lib/Connect.svelte";
    import Network from "carbon-icons-svelte/lib/Network_3.svelte";
    import Code from "carbon-icons-svelte/lib/Code.svelte";
    import Document from "carbon-icons-svelte/lib/Document.svelte";
    import { formLinks, formTemplates } from "#lib/forms/forms-state.js";
    import ChevronRight from "carbon-icons-svelte/lib/ChevronRight.svelte";
    import { _ } from "#lib/i18n/index.js";
    import { accent, theme } from "#lib/theme.js";
    import { session } from "#lib/identity/session.js";
    import { SECTIONS, sectionStates } from "#lib/settings-sections.js";
    import { circles, peerList, useWebRTC } from "../../stores.js";
    import { connectedApps } from "#lib/apps/apps.js";
    import { browserHasWebRTC } from "#lib/network/webrtc-support.js";

    /** @type {{ current?: string }} the section shown beside the list, if any */
    let { current } = $props();

    const ICONS = { appearance: ColorPalette, security: Password, circles: Events, apps: Connect, forms: Document, network: Network, developer: Code };

    const states = $derived(
        sectionStates(
            {
                theme: $theme, accent: $accent, session: $session, circles: $circles, peers: $peerList, webRTC: $useWebRTC && browserHasWebRTC(),
                apps: $connectedApps.length,
                forms: { templates: $formTemplates.length, open: $formLinks.filter((link) => link.state === 'open' && link.expiresAt > Date.now()).length }
            },
            $_
        )
    );
</script>

<nav class="settings-list" aria-label={$_("settings.sectionsLabel")} data-testid="settings-list">
    <ul>
        {#each SECTIONS as id (id)}
            {@const Icon = ICONS[id]}
            <li>
                <a href="#/settings/{id}" class:current={current === id} aria-current={current === id ? "page" : undefined} data-testid="settings-row-{id}">
                    <Icon size={20} aria-hidden="true" />
                    <span class="what">
                        <span class="name">{$_(`settings.sections.${id}`)}</span>
                        <span class="state" class:attention={states[id].attention} data-testid="settings-state-{id}">{states[id].text}</span>
                    </span>
                    <ChevronRight class="chevron" size={16} aria-hidden="true" />
                </a>
            </li>
        {/each}
    </ul>
</nav>

<style>
    ul {
        margin: 0;
        padding: 0;
        list-style: none;
        border-top: 1px solid var(--cds-border-subtle-01, #6f6f6f);
    }
    a {
        display: flex;
        align-items: center;
        gap: 1rem;
        min-height: 4.5rem;
        padding: 0.75rem 1rem 0.75rem 0.75rem;
        color: var(--cds-text-primary, #f4f4f4);
        text-decoration: none;
        border-bottom: 1px solid var(--cds-border-subtle-01, #6f6f6f);
        border-left: 3px solid transparent;
    }
    a:hover {
        background: var(--cds-layer-hover-01, #4c4c4c);
    }
    a:focus-visible {
        outline: 2px solid var(--cds-focus, #ffffff);
        outline-offset: -2px;
    }
    /* the section beside the list, as Contacts marks the contact open */
    a.current {
        border-left-color: var(--cds-border-interactive, #4589ff);
        background: var(--cds-layer-01, #393939);
    }
    .what {
        display: flex;
        flex: 1;
        flex-direction: column;
        gap: 0.125rem;
        min-width: 0;
    }
    .name {
        font-size: 1rem;
        line-height: 1.375;
    }
    .state {
        font-size: 0.875rem;
        line-height: 1.29;
        color: var(--cds-text-secondary, #c6c6c6);
        overflow-wrap: anywhere;
    }
    /* the one line that asks for something: a temporary identity, not kept yet */
    .state.attention {
        color: var(--cds-text-primary, #f4f4f4);
        font-weight: 600;
    }
    a :global(svg) {
        flex: none;
        fill: currentColor;
    }
    a :global(.chevron) {
        fill: var(--cds-icon-secondary, #c6c6c6);
    }
    /* beside the section, the arrow points nowhere new */
    @media (min-width: 52.5rem) {
        a :global(.chevron) {
            display: none;
        }
    }
</style>
