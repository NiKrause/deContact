<script>
    /**
     * @component Two icons that switch between a card's business card and its profile (photo,
     * name, details): lib/card/card-view.js. A group of two toggle buttons, the one shown
     * pressed; each says in words what it shows (its title and its name).
     */
    import Identification from 'carbon-icons-svelte/lib/Identification.svelte'
    import UserAvatar from 'carbon-icons-svelte/lib/UserAvatar.svelte'
    import { cardView } from '#lib/card/card-view.js'
    import { _ } from '#lib/i18n/index.js'

    const VIEWS = [
        { view: 'card', icon: Identification },
        { view: 'profile', icon: UserAvatar }
    ]
</script>

<div class="switch" role="group" aria-label={$_('cardView.label')} data-testid="card-view-switch">
    {#each VIEWS as { view, icon: Icon } (view)}
        <button type="button" class:pressed={$cardView === view} aria-pressed={$cardView === view}
                aria-label={$_(`cardView.${view}`)} title={$_(`cardView.${view}`)}
                onclick={() => cardView.set(view)} data-testid="card-view-{view}">
            <Icon size={20} aria-hidden="true" />
        </button>
    {/each}
</div>

<style>
    .switch {
        flex: none;
        display: inline-flex;
        border: 1px solid var(--cds-border-strong, var(--cds-ui-04, #8d8d8d));
        border-radius: 0.25rem;
        overflow: hidden;
    }
    button {
        display: grid;
        place-items: center;
        width: 2.75rem;
        height: 2.75rem;
        padding: 0;
        border: 0;
        background: transparent;
        color: var(--cds-icon-secondary, var(--cds-text-secondary));
        cursor: pointer;
    }
    button + button {
        border-left: 1px solid var(--cds-border-strong, var(--cds-ui-04, #8d8d8d));
    }
    button.pressed {
        background: var(--cds-layer-selected, var(--cds-ui-03, #393939));
        color: var(--cds-icon-primary, var(--cds-text-primary));
    }
    button:focus-visible {
        outline: 2px solid var(--cds-focus, #0f62fe);
        outline-offset: -2px;
    }
</style>
