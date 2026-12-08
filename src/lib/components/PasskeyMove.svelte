<script>
    /**
     * @component The vault was opened with a passkey of a former passkey domain
     * (passkey-domains.js, session.js `passkeyMove`): a passkey of the current one is offered,
     * two prompts, and opens the vault from then on. "Later" puts it away until the next
     * sign-in with the old passkey.
     */
    import { movePasskey, passkeyMove } from '#lib/identity/session.js'
    import { passkeyDomains, passkeyProblem } from '#lib/identity/passkeys.js'
    import { refusedDomain } from '#lib/identity/passkey-domains.js'
    import { notify } from '../../utils/utils.js'
    import { _, t } from '#lib/i18n/index.js'

    let busy = $state(false)
    /** what went wrong, read in the language on screen @type {(() => string) | undefined} */
    let problem = $state()

    async function move() {
        busy = true
        problem = undefined
        try {
            await movePasskey()
            notify(t('passkeyMove.done'))
        } catch (error) {
            console.log('passkey move failed:', error?.code ?? error?.name, error?.message)
            // the offer is gone then (session.js): the notice says why
            if (refusedDomain(error)) notify(t('passkeyMove.refused'))
            else problem = () => passkeyProblem(error)
        } finally {
            busy = false
        }
    }
</script>

{#if $passkeyMove}
    <section class="move" data-testid="passkey-move">
        <p>{$_('passkeyMove.text', { domain: $passkeyMove, current: passkeyDomains().current })}</p>
        <div class="buttons">
            <button type="button" class="bx--btn bx--btn--primary bx--btn--sm" disabled={busy} onclick={move} data-testid="passkey-move-now">{$_('passkeyMove.move')}</button>
            <button type="button" class="bx--btn bx--btn--ghost bx--btn--sm" disabled={busy} onclick={() => passkeyMove.set(undefined)}>{$_('passkeyMove.later')}</button>
        </div>
        {#if problem}<p class="problem" role="alert">{problem()}</p>{/if}
    </section>
{/if}

<style>
    .move {
        display: flex;
        flex-direction: column;
        gap: 0.5rem;
        max-width: 40rem;
        margin: 1rem auto;
        padding: 0.75rem 1rem;
        border-left: 3px solid var(--cds-interactive-01);
        background: var(--cds-layer-01);
        font-size: 0.875rem;
    }
    .buttons {
        display: flex;
        flex-wrap: wrap;
        gap: 0.5rem;
    }
    .problem {
        color: var(--cds-text-error);
    }
</style>
