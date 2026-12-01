<script>
    /**
     * @component The checkbox for the terms of use, before an address book starts: on the first
     * screen (PasskeyGate.svelte) and on an invitation's form (OnBoarding.svelte). The privacy
     * policy is linked beside it: it is information, not something to agree to. Ticked, it stays
     * ticked on this screen; once the terms as they are now were accepted on this device, the
     * next screen shows nothing.
     */
    import { termsAccepted } from '#lib/legal/accepted.js'
    import { _ } from '#lib/i18n/index.js'

    let { testid = 'accept-terms' } = $props()
    /** asked on this screen: the box stays, ticked, until the screen goes; next time nothing shows */
    const asked = !$termsAccepted
    let checked = $state(false)
</script>

{#if asked}
    <div class="accept" data-testid={testid}>
        <label class="bx--checkbox-label">
            <input type="checkbox" class="box" bind:checked disabled={$termsAccepted} onchange={() => checked && termsAccepted.accept()} data-testid="{testid}-box" />
            <span>
                {$_('legal.accept.before')}<a href="./#/legal/terms">{$_('legal.terms')}</a>{$_('legal.accept.after')}
            </span>
        </label>
        <p class="note">{$_('legal.accept.privacyBefore')}<a href="./#/legal/privacy">{$_('legal.privacy')}</a>{$_('legal.accept.privacyAfter')}</p>
    </div>
{/if}

<style>
    .accept {
        display: flex;
        flex-direction: column;
        gap: 0.25rem;
    }
    label {
        display: flex;
        align-items: flex-start;
        gap: 0.75rem;
        font-size: 0.875rem;
        line-height: 1.4;
        cursor: pointer;
    }
    .box {
        width: 1.125rem;
        height: 1.125rem;
        margin-top: 0.1rem;
        flex: none;
        accent-color: var(--cds-interactive, #0f62fe);
    }
    .note {
        margin-left: 1.875rem;
        font-size: 0.75rem;
        color: var(--cds-text-secondary, #c6c6c6);
    }
</style>
