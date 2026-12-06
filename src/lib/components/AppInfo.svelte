<script>
    /**
     * @component Which build runs: its version, when it was published (built, for GitHub
     * Pages), its commit and the source, then the links to the legal texts. With an address
     * book open, in Settings only (+page.svelte); the other places stay free of it. Under the
     * screens that come before an address book (the start screen, an invitation's form, a
     * design shared by link, a legal text: +layout.svelte), where there are no Settings to
     * reach it from. The values come from the build (vite.config.js). While a newer build is
     * out and the banner says so, old → new (#121).
     */
    import { _, formatDateTime } from '#lib/i18n/index.js'
    import { nextVersion } from '#lib/pwa/update.js'

    const REPOSITORY = 'https://github.com/NiKrause/deContact'
    const version = import.meta.env.VITE_APP_VERSION
    const commit = import.meta.env.VITE_COMMIT ?? ''
    const builtAt = import.meta.env.VITE_BUILT_AT
</script>

<footer class="app-info" data-testid="app-info">
    {#if $nextVersion && $nextVersion !== version}
        <span data-testid="app-version">{$_('about.versionNext', { version, next: $nextVersion })}</span>
    {:else}
        <span data-testid="app-version">{$_('about.version', { version })}</span>
    {/if}
    {#if builtAt}<span>· {$_('about.published', { date: formatDateTime(builtAt) })}</span>{/if}
    {#if commit}
        <span>· <a href="{REPOSITORY}/commit/{commit}" target="_blank" rel="noopener noreferrer" data-testid="app-commit">{$_('about.commit', { commit: commit.slice(0, 7) })}</a></span>
    {/if}
    <span>· <a href={REPOSITORY} target="_blank" rel="noopener noreferrer">{$_('about.source')}</a></span>
    <!-- the legal texts (lib/legal/): the imprint must be reachable from every screen, in
         Settings with an address book, here under the screens before one -->
    <span class="legal" data-testid="legal-links">
        <a href="./#/legal/terms">{$_('legal.terms')}</a> · <a href="./#/legal/privacy">{$_('legal.privacy')}</a> · <a href="./#/legal/imprint">{$_('legal.imprint')}</a>
    </span>
</footer>

<style>
    .app-info {
        display: flex;
        flex-wrap: wrap;
        gap: 0.25rem 0.5rem;
        margin: 2rem 1rem 1rem;
        font-size: 0.75rem;
        opacity: 0.7;
    }
    .app-info a {
        color: inherit;
    }
    /* on a line of its own */
    .legal {
        flex-basis: 100%;
    }
</style>
