<script>
    /**
     * @component The terms of use, the privacy policy or the imprint (lib/legal/texts.js), at
     * #/legal/<id>, also before any identity: the first screen links to them. In the language on
     * screen; German is the binding version.
     */
    import { documentText } from '#lib/legal/texts.js'
    import { _, language } from '#lib/i18n/index.js'

    /** @type {{ id: 'terms' | 'privacy' | 'imprint' }} */
    let { id } = $props()

    const text = $derived(documentText(id, $language))
    /** back where the person came from, else the start */
    function back(event) {
        if (history.length > 1) {
            event.preventDefault()
            history.back()
        }
    }
</script>

<article class="legal" lang={$language === 'de' ? 'de' : 'en'} data-testid="legal-{id}">
    <a class="back" href="./#/" onclick={back}>← {$_('legal.back')}</a>
    <h2>{text.title}</h2>
    <p class="updated">{$_('legal.updated', { date: text.updated })}</p>
    {#each text.sections as section (section.heading)}
        <section>
            <h3>{section.heading}</h3>
            {#each section.body as part, i (i)}
                {#if Array.isArray(part)}
                    <ul>{#each part as item, j (j)}<li>{item}</li>{/each}</ul>
                {:else}
                    <p>{part}</p>
                {/if}
            {/each}
        </section>
    {/each}
    <nav class="others" aria-label={$_('legal.others')}>
        {#each ['terms', 'privacy', 'imprint'] as other (other)}
            {#if other !== id}<a href="./#/legal/{other}">{$_(`legal.${other}`)}</a>{/if}
        {/each}
    </nav>
</article>

<style>
    .legal {
        max-width: 40rem;
        margin: 4.5rem auto 2rem;
        padding-inline: 1rem;
        display: flex;
        flex-direction: column;
        gap: 1rem;
        overflow-wrap: anywhere;
    }
    h2 {
        font-size: 1.75rem;
    }
    h3 {
        font-size: 1.125rem;
        margin-bottom: 0.5rem;
    }
    .updated,
    .back {
        font-size: 0.875rem;
    }
    .updated {
        color: var(--cds-text-secondary, #c6c6c6);
    }
    section p + p,
    section ul {
        margin-top: 0.5rem;
    }
    ul {
        list-style: disc;
        padding-left: 1.25rem;
    }
    li + li {
        margin-top: 0.25rem;
    }
    .others {
        display: flex;
        gap: 1.5rem;
        margin-top: 1rem;
    }
</style>
