<script>
    import { INSTANCE } from '#lib/instance.js'
    import { invitationIn } from '#lib/instance-config.js'
    import { LOCALE_PAGES } from '#lib/seo.js'
    import { _, language } from '#lib/i18n/index.js'

    /**
     * @component An invitation that a phone's camera opened in the instance of whoever invited
     * (instance-config.js). The instances share one passkey domain (passkey-domains.js), so
     * whoever has a passkey signs in right here, with the offer above. This is the way for a
     * browser that cannot use the shared passkey (Firefox): the same invitation in each other
     * instance the app knows, opened with a tap.
     * @type {{ hash: string }}
     */
    let { hash } = $props()

    const links = $derived(
        INSTANCE.others
            .map((other) => ({ name: other.name, href: invitationIn(other, hash, LOCALE_PAGES[$language] ?? '') }))
            .filter((it) => it.href)
    )
</script>

{#if links.length}
    <section class="elsewhere" data-testid="open-elsewhere">
        <p>{$_('elsewhere.lead')}</p>
        <div class="buttons">
            {#each links as link (link.href)}
                <a class="bx--btn bx--btn--ghost bx--btn--sm" href={link.href} data-testid="open-elsewhere-link">{$_('elsewhere.open', { name: link.name })}</a>
            {/each}
        </div>
    </section>
{/if}

<style>
    .elsewhere {
        display: flex;
        flex-direction: column;
        gap: 0.5rem;
        max-width: 32rem;
        font-size: 0.875rem;
        color: var(--cds-text-02);
    }
    .buttons {
        display: flex;
        flex-wrap: wrap;
        gap: 0.5rem;
    }
</style>
