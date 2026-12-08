<script>
    import { INSTANCE } from '#lib/instance.js'
    import { invitationIn } from '#lib/instance-config.js'
    import { LOCALE_PAGES } from '#lib/seo.js'
    import { _, language } from '#lib/i18n/index.js'

    /**
     * @component An invitation that a phone's camera opened in the instance of whoever invited
     * (instance-config.js): whoever uses another instance of deContact opens it there, or copies
     * the link and pastes it into that app's "Scan a code". The instances understand each
     * other's invitations and exchange cards with each other; only the passkey and the address
     * book belong to one address.
     * @type {{ hash: string, href: string }}
     */
    let { hash, href } = $props()

    const links = $derived(
        INSTANCE.others
            .map((other) => ({ name: other.name, href: invitationIn(other, hash, LOCALE_PAGES[$language] ?? '') }))
            .filter((it) => it.href)
    )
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

{#if links.length}
    <section class="elsewhere" data-testid="open-elsewhere">
        <p>{$_('elsewhere.lead')}</p>
        <div class="buttons">
            {#each links as link (link.href)}
                <a class="bx--btn bx--btn--tertiary bx--btn--sm" href={link.href} data-testid="open-elsewhere-link">{$_('elsewhere.open', { name: link.name })}</a>
            {/each}
            <button type="button" class="bx--btn bx--btn--ghost bx--btn--sm" onclick={copy} data-testid="open-elsewhere-copy">{$_('elsewhere.copy')}</button>
        </div>
        <p class="status" class:said={Boolean(copied)} role="status" data-testid="open-elsewhere-copied">
            {#if copied === 'copied'}{$_('elsewhere.copied')}{/if}
            {#if copied === 'show'}{$_('elsewhere.copyByHand')}{/if}
        </p>
        {#if copied === 'show'}
            <input class="bx--text-input" readonly value={href} aria-label={$_('elsewhere.link')} onfocus={(event) => event.currentTarget.select()} />
        {/if}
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
    /* there from the start, so that a screen reader hears what it says later; no room until then */
    .status:not(.said) {
        position: absolute;
        width: 1px;
        height: 1px;
        overflow: hidden;
        clip-path: inset(50%);
    }
</style>
