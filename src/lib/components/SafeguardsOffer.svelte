<script>
    /**
     * @component Recovery words and a second passkey, offered once the address book has grown
     * (safeguards.js): with the second contact, and again with the third and the fourth if put
     * away. Not on the way in: right after the passkey comes installing (SecureOffer.svelte).
     * Settings → Passkeys and recovery has both, and the vault file, for good.
     */
    import { addNewPasskey, draftRecoveryWords, keepRecoveryWords, session } from '#lib/identity/session.js'
    import { passkeyProblem } from '#lib/identity/passkeys.js'
    import { contactCount } from '#lib/identity/temporary.js'
    import { dismissSafeguards, dismissedSafeguards, offerSafeguards } from '#lib/identity/safeguards.js'
    import { myAddressBook } from '../../stores.js'
    import { notify } from '../../utils/utils.js'
    import { newPasskeyLabel } from './passkey-name.js'
    import { _, t } from '#lib/i18n/index.js'
    import RecoveryWordsDraft from './RecoveryWordsDraft.svelte'

    let busy = $state(false)
    /** what went wrong, read in the language on screen @type {(() => string) | undefined} */
    let problem = $state()
    /** new recovery words on screen, not kept yet */
    let draft = $state()
    let dismissed = $state(dismissedSafeguards())

    const contacts = $derived(contactCount($myAddressBook, $session?.did))
    const offered = $derived(
        Boolean($session) && offerSafeguards({ temporary: Boolean($session?.temporary), contacts, slots: $session?.slots, dismissed })
    )

    async function run(action) {
        busy = true
        problem = undefined
        try {
            await action()
        } catch (error) {
            console.log('safeguard failed:', error?.code ?? error?.name, error?.message)
            problem = () => passkeyProblem(error)
        } finally {
            busy = false
        }
    }

    const keepWords = () =>
        run(async () => {
            await keepRecoveryWords(draft)
            draft = undefined
            notify(t('notify.wordsKept'))
        })
    const addPasskey = () =>
        run(async () => {
            await addNewPasskey({ label: newPasskeyLabel() })
            notify(t('notify.passkeyAdded'))
        })
    function later() {
        dismissed = dismissSafeguards(contacts)
        draft = undefined
        problem = undefined
    }
</script>

{#if offered}
    <section class="safeguards" aria-labelledby="safeguards-title" data-testid="safeguards-offer">
        <h4 id="safeguards-title">{$_('safeguards.title', { count: contacts })}</h4>
        <p>{$_('safeguards.text')}</p>
        {#if draft}
            <RecoveryWordsDraft words={draft} {busy} onkeep={keepWords} oncancel={() => (draft = undefined)} />
        {:else}
            <div class="buttons">
                <button class="bx--btn bx--btn--tertiary bx--btn--sm" disabled={busy} onclick={() => (draft = draftRecoveryWords())}>{$_('secure.words')}</button>
                <button class="bx--btn bx--btn--tertiary bx--btn--sm" disabled={busy} onclick={addPasskey}>{$_('safeguards.passkey')}</button>
                <button class="bx--btn bx--btn--ghost bx--btn--sm" disabled={busy} onclick={later}>{$_('safeguards.later')}</button>
            </div>
            <p class="hint">{$_('safeguards.settings')}</p>
        {/if}
        {#if busy}<p role="status">{$_('secure.busy')}</p>{/if}
        {#if problem}<p class="problem" role="alert">{problem()}</p>{/if}
    </section>
{/if}

<style>
    .safeguards {
        display: flex;
        flex-direction: column;
        gap: 0.5rem;
        max-width: 40rem;
        margin: 0 0 1.5rem;
        padding: 1rem;
        border-left: 3px solid var(--cds-border-interactive, #4589ff);
        background: rgba(69, 137, 255, 0.1);
    }
    .buttons {
        display: flex;
        flex-wrap: wrap;
        gap: 0.5rem;
    }
    .hint {
        font-size: 0.875rem;
        opacity: 0.75;
    }
    .problem {
        color: var(--cds-text-error, #ff8389);
    }
</style>
