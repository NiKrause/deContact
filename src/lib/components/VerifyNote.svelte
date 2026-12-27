<script>
    /**
     * @component How anybody checks that the site serves the published app: a few lines on the
     * first screen (PasskeyGate.svelte) and a link to the guide (docs/verify.md). Whether it is
     * the published app is not for the app to say, as a forged one would say so too; that is why
     * the note asks to open the guide on GitHub oneself.
     */
    import { VERIFY_GUIDES } from '#lib/guides.js'
    import { _, language } from '#lib/i18n/index.js'
    import { INSTANCE } from '#lib/instance.js'

    const guide = $derived(VERIFY_GUIDES[$language] ?? VERIFY_GUIDES.en)
    const repository = INSTANCE.source.replace('https://github.com/', '')
</script>

<section class="verify" aria-labelledby="verify-title" data-testid="verify-note">
    <h2 id="verify-title">{$_('verify.title')}</h2>
    <p>
        {$_('verify.text')}
        <a href={guide} target="_blank" rel="noopener noreferrer" data-testid="verify-link">{$_('verify.link')}</a>
    </p>
    <p class="note">{$_('verify.forged', { repository })}</p>
</section>

<style>
    .verify {
        display: flex;
        flex-direction: column;
        gap: 0.5rem;
        padding: 0.75rem 1rem;
        border: 1px solid var(--cds-border-subtle-01, #525252);
        border-left: 3px solid var(--cds-support-success, #42be65);
        font-size: 0.875rem;
        line-height: 1.4;
    }
    h2 {
        font-size: 1rem;
        font-weight: 600;
    }
    .note {
        color: var(--cds-text-secondary, #c6c6c6);
        font-size: 0.75rem;
    }
</style>
