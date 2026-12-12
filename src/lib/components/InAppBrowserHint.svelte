<script>
    import { browserLink } from '#lib/pwa/in-app-browser.js'
    import { _ } from '#lib/i18n/index.js'

    /**
     * @component An invitation that opened in an app's own browser (in-app-browser.js): what
     * that means, and the ways out of it, before anything of the link is used. "Open in
     * Safari" (or the phone's browser) where a link can do that; the link to copy; the app's
     * own menu; and "Continue here", for whoever wants the card all the same.
     * @type {{
     *   where: { platform: 'ios' | 'android' | 'other', app?: string },
     *   href: string,
     *   oncontinue: () => void
     * }}
     */
    let { where, href, oncontinue } = $props()

    // svelte-ignore state_referenced_locally
    const link = browserLink(href, where)
    // svelte-ignore state_referenced_locally
    const browser = where.platform === 'ios' ? 'Safari' : undefined
    /** 'copied', or 'show': the clipboard is out of reach, the link is shown to be copied by hand */
    let copied = $state()
    async function copy() {
        try {
            await navigator.clipboard.writeText(href)
            copied = 'copied'
        } catch {
            copied = 'show'
        }
    }
</script>

<section class="in-app" aria-labelledby="in-app-title" data-testid="in-app-browser" data-app={where.app ?? ''}>
    <h3 id="in-app-title">{browser ? $_('inApp.title', { browser }) : $_('inApp.titleBrowser')}</h3>
    <p>{where.app ? $_('inApp.where', { app: where.app }) : $_('inApp.whereNameless')} {browser ? $_('inApp.why', { browser }) : $_('inApp.whyBrowser')}</p>
    <div class="buttons">
        {#if link}
            <a class="bx--btn bx--btn--primary" href={link} data-testid="in-app-open">{browser ? $_('inApp.open', { browser }) : $_('inApp.openBrowser')}</a>
        {/if}
        <button type="button" class="bx--btn {link ? 'bx--btn--tertiary' : 'bx--btn--primary'}" onclick={copy} data-testid="in-app-copy">{$_('inApp.copy')}</button>
    </div>
    <p class="status" class:said={Boolean(copied)} role="status" data-testid="in-app-copied">
        {#if copied === 'copied'}{browser ? $_('inApp.copied', { browser }) : $_('inApp.copiedBrowser')}{/if}
        {#if copied === 'show'}{$_('inApp.copyByHand')}{/if}
    </p>
    {#if copied === 'show'}
        <input class="bx--text-input" readonly value={href} aria-label={$_('inApp.link')} onfocus={(event) => event.currentTarget.select()} data-testid="in-app-link" />
    {/if}
    <p class="helper">{$_('inApp.menu')}</p>
    <button type="button" class="bx--btn bx--btn--ghost bx--btn--sm stay" onclick={oncontinue} data-testid="in-app-continue">{$_('inApp.continue')}</button>
</section>

<style>
    .in-app {
        display: flex;
        flex-direction: column;
        gap: 0.75rem;
        max-width: 32rem;
    }
    h3 {
        font-size: 1.25rem;
        line-height: 1.3;
    }
    .buttons {
        display: flex;
        flex-wrap: wrap;
        gap: 0.5rem;
    }
    /* there from the start, so that a screen reader hears what it says later; no room until then */
    .status:not(.said) {
        position: absolute;
        width: 1px;
        height: 1px;
        overflow: hidden;
        clip-path: inset(50%);
    }
    .helper {
        font-size: 0.875rem;
        color: var(--cds-text-02);
    }
    .stay {
        align-self: flex-start;
    }
</style>
