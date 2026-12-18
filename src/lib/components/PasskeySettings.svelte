<script>
    /**
     * @component The passkeys and recovery words of the vault (#60): add and remove
     * passkeys (a new one's name is asked once *Add a passkey* is chosen, #110), set up the
     * recovery words, and hand the vault record to another device (link, QR code, file). Every
     * slot opens the same root, so every passkey writes as the same DID. Whether a relay holds
     * the address book and the vault record under every slot's lookup id is asked on opening,
     * after each change and on request: what an empty device finds with a passkey or the words.
     */
    import QrCodeImage from './QrCodeImage.svelte'
    import {
        addNewPasskey,
        draftRecoveryWords,
        keepRecoveryWords,
        removeVaultSlot,
        session,
        vaultRecordText
    } from '#lib/identity/session.js'
    import { domainOfPasskey, newPasskeyDomain, passkeyProblem } from '#lib/identity/passkeys.js'
    import { fromBase64url } from '#lib/identity/vault.js'
    import { notify } from '../../utils/utils.js'
    import { _, formatDate, t } from '#lib/i18n/index.js'
    import { appUrl } from '#lib/app-url.js'
    import { downloadVaultRecord } from '#lib/identity/vault-file.js'
    import RecoveryWordsDraft from './RecoveryWordsDraft.svelte'
    import { newPasskeyLabel } from './passkey-name.js'
    import { onMount, tick } from 'svelte'
    import { checkOnRelay } from '#lib/network/p2p-operations.js'

    let busy = $state(false)
    /** what went wrong, read in the language on screen @type {(() => string) | undefined} */
    let problem = $state()
    /** the name of a new passkey: asked only after "Add a passkey" */
    let adding = $state(false)
    let label = $state('')
    /** @type {HTMLInputElement | undefined} */
    let nameField = $state()
    /** @type {HTMLButtonElement | undefined} */
    let addButton = $state()
    /** the slot whose removal waits for a second click */
    let removing = $state()
    /** new words on screen, not kept yet */
    let draft = $state()
    let link = $state('')
    /** whether a relay holds the address book and the vault record: undefined while asking */
    let held = $state()

    /** the relays asked once more; a record published a moment ago may take a few seconds */
    async function askRelays({ after = 0 } = {}) {
        held = undefined
        if (after) await new Promise((resolve) => setTimeout(resolve, after))
        try {
            held = await checkOnRelay()
        } catch (error) {
            console.log('could not ask the relays:', error?.message)
            held = false
        }
    }
    onMount(() => void askRelays())

    const hasWords = $derived($session?.slots.some((slot) => slot.words) ?? false)
    /** the slot of the recovery words has a stored English label (vault.js WORDS_LABEL): shown in the language on screen */
    const labelOf = (slot) => (slot.words ? t('passkeys.recoveryWords') : slot.label)
    /** the domain of a passkey that is not one of the current passkey domain (passkey-domains.js), else nothing */
    function otherDomainOf(slot) {
        if (slot.words || !slot.credentialId) return undefined
        const domain = domainOfPasskey(fromBase64url(slot.credentialId))
        return domain === newPasskeyDomain() ? undefined : domain
    }

    async function run(action) {
        busy = true
        problem = undefined
        try {
            await action()
        } catch (error) {
            console.log('vault change failed:', error?.code ?? error?.name, error?.message)
            problem = () => passkeyProblem(error)
        } finally {
            busy = false
        }
    }

    /** the name field, with the focus in it */
    async function startAdding() {
        adding = true
        problem = undefined
        await tick()
        nameField?.focus()
    }
    /** back to the button, with the focus on it */
    async function stopAdding() {
        adding = false
        label = ''
        await tick()
        addButton?.focus()
    }

    async function add() {
        let added = false
        await run(async () => {
            await addNewPasskey({ label: newPasskeyLabel(label) })
            added = true
            notify(t('notify.passkeyAdded'))
            void askRelays({ after: 3_000 })
        })
        // once the buttons are enabled again, so that the focus can go back to it
        if (added) await stopAdding()
    }

    const remove = (kid) =>
        run(async () => {
            removing = undefined
            await removeVaultSlot(kid)
            notify(t('notify.slotRemoved'))
            void askRelays({ after: 3_000 })
        })

    function startWords() {
        draft = draftRecoveryWords()
    }
    const keepWords = () =>
        run(async () => {
            await keepRecoveryWords(draft)
            draft = undefined
            notify(t('notify.wordsKept'))
            void askRelays({ after: 3_000 })
        })

    const base64url = (text) =>
        btoa(String.fromCharCode(...new TextEncoder().encode(text))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')

    function showLink() {
        // in the fragment: it never leaves the browser that opens the link
        link = `${appUrl()}#/link?vault=${base64url(vaultRecordText())}`
    }
</script>

<!-- under the heading of Settings → Passkeys and recovery (Settings.svelte) -->
<div class="passkeys" data-testid="passkey-settings">
    <p class="hint">{$_('passkeys.hint')}</p>

    <ul class="slots">
        {#each $session?.slots ?? [] as slot (slot.kid)}
            <li data-testid="vault-slot" data-kid={slot.kid}>
                <span>{slot.current ? $_('passkeys.openedNow', { label: labelOf(slot) }) : labelOf(slot)}</span>
                {#if otherDomainOf(slot)}<span class="when" data-testid="vault-slot-domain">{$_('passkeys.domain', { domain: otherDomainOf(slot) })}</span>{/if}
                {#if slot.addedAt}<span class="when">{$_('passkeys.added', { date: formatDate(slot.addedAt) })}</span>{/if}
                {#if !slot.current}
                    {#if removing === slot.kid}
                        <button class="bx--btn bx--btn--danger bx--btn--sm" disabled={busy} onclick={() => remove(slot.kid)}>{$_('passkeys.reallyRemove', { label: labelOf(slot) })}</button>
                        <button class="bx--btn bx--btn--ghost bx--btn--sm" onclick={() => (removing = undefined)}>{$_('passkeys.keep')}</button>
                    {:else}
                        <button class="bx--btn bx--btn--ghost bx--btn--sm" disabled={busy} onclick={() => (removing = slot.kid)}>{$_('passkeys.remove', { label: labelOf(slot) })}</button>
                    {/if}
                {/if}
            </li>
        {/each}
    </ul>

    <!-- the name only once a passkey is being added: Continue starts the passkey's prompts -->
    {#if adding}
        <form class="new-passkey" data-testid="new-passkey" onsubmit={(event) => (event.preventDefault(), add())}>
            <label class="bx--label" for="new-passkey-label">{$_('passkeys.name')}</label>
            <input id="new-passkey-label" class="bx--text-input" placeholder={$_('passkeys.namePlaceholder')} bind:value={label} bind:this={nameField}
                   onkeydown={(event) => event.key === 'Escape' && !busy && stopAdding()} />
            <div class="buttons">
                <button type="submit" class="bx--btn bx--btn--primary bx--btn--sm" disabled={busy}>{$_('common.continue')}</button>
                <button type="button" class="bx--btn bx--btn--ghost bx--btn--sm" disabled={busy} onclick={stopAdding}>{$_('common.cancel')}</button>
            </div>
        </form>
    {:else}
        <div class="settings-actions">
            <button class="bx--btn bx--btn--primary bx--btn--sm" disabled={busy} onclick={startAdding} bind:this={addButton}>{$_('passkeys.add')}</button>
        </div>
    {/if}

    {#if draft}
        <RecoveryWordsDraft words={draft} {busy} replacing={hasWords} onkeep={keepWords} oncancel={() => (draft = undefined)} />
    {:else}
        <div class="settings-actions">
            <button class="bx--btn bx--btn--tertiary bx--btn--sm" disabled={busy} onclick={startWords}>
                {hasWords ? $_('passkeys.replaceWords') : $_('passkeys.setUpWords')}
            </button>
        </div>
    {/if}

    <!-- what an empty device finds with a passkey or the words: only what a relay holds -->
    <p class="on-relay" role="status" data-testid="vault-on-relay" data-held={held === undefined ? 'asking' : String(held)}>
        {#if held === undefined}
            {$_('passkeys.onRelay.asking')}
        {:else if held}
            {$_('passkeys.onRelay.held')}
        {:else}
            {$_('passkeys.onRelay.notHeld')}
        {/if}
    </p>
    {#if held !== undefined}
        <div class="settings-actions">
            <button class="bx--btn bx--btn--ghost bx--btn--sm flush" onclick={() => askRelays()} data-testid="vault-on-relay-again">{$_('passkeys.onRelay.again')}</button>
        </div>
    {/if}

    <div class="settings-actions">
        <button class="bx--btn bx--btn--tertiary bx--btn--sm" disabled={busy} onclick={showLink}>{$_('passkeys.linkDevice')}</button>
        <button class="bx--btn bx--btn--ghost bx--btn--sm flush" disabled={busy} onclick={downloadVaultRecord}>{$_('passkeys.download')}</button>
    </div>
    {#if link}
        <p class="hint">{$_('passkeys.linkHint')}</p>
        <input class="bx--text-input" readonly value={link} aria-label={$_('passkeys.deviceLink')} data-testid="device-link" />
        {#if link.length < 2900}<QrCodeImage value={link} label={$_('passkeys.deviceLinkQr')} />{/if}
    {/if}

    {#if problem}<p class="problem" role="alert">{problem()}</p>{/if}
</div>

<style>
    .passkeys {
        display: flex;
        flex-direction: column;
        gap: 0.75rem;
    }
    .slots li {
        display: flex;
        gap: 1rem;
        align-items: center;
    }
    .when,
    .hint {
        opacity: 0.75;
    }
    /* the name of a new passkey, set apart from the list above it */
    .new-passkey {
        display: flex;
        flex-direction: column;
        gap: 0.75rem;
        max-width: 28rem;
        padding: 1rem;
        background: var(--cds-layer-01, #262626);
    }
    .new-passkey .buttons {
        display: flex;
        flex-wrap: wrap;
        gap: 0.5rem;
    }
    .new-passkey input,
    .new-passkey .bx--btn {
        margin: 0;
    }
    /* a field on a layer: Carbon's colour for that, else it would not stand out */
    .new-passkey input {
        background: var(--cds-field-02, #393939);
    }
    .problem {
        color: var(--cds-text-error, #ff8389);
    }
</style>
