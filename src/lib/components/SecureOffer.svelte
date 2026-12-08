<script>
    /**
     * @component The passkey, offered after the exchange (#97). While the identity is
     * temporary:
     * - as a banner, once a contact's card has arrived: "Keep this contact? Secure it with
     *   a passkey." "Not now" puts it away until another contact arrives or a few minutes
     *   pass (temporary.js offerSecuring); nothing is written meanwhile;
     * - in Settings (`inSettings`), always.
     * Right after securing, the banner offers the other ways back in, short and skippable:
     * recovery words (if the passkey is lost) and the vault file (if the network does not
     * have the vault record). Then, as the last step, it offers to install the app
     * (InstallApp.svelte): securing comes first, as on an iPhone the installed app starts
     * empty and opens with the passkey (#181).
     *
     * The banner shows where the person is on the way that began with the invitation: the
     * card saved, then the passkey, then installing (where this browser can), so that each
     * step reads as the next one and not as a new question.
     */
    import { keepRecoveryWords, draftRecoveryWords, secureWithPasskey, securedNow, session } from '#lib/identity/session.js'
    import { passkeyProblem } from '#lib/identity/passkeys.js'
    import { downloadVaultRecord } from '#lib/identity/vault-file.js'
    import { contactCount, offerSecuring } from '#lib/identity/temporary.js'
    import { myAddressBook } from '../../stores.js'
    import { notify } from '../../utils/utils.js'
    import { newPasskeyLabel } from './passkey-name.js'
    import { _, t } from '#lib/i18n/index.js'
    import RecoveryWordsDraft from './RecoveryWordsDraft.svelte'
    import InstallApp from './InstallApp.svelte'
    import { androidBrowser, installOffer, installPrompt, installed, isIos } from '#lib/pwa/install.js'
    import { inAppBrowser } from '#lib/pwa/in-app-browser.js'

    /** inSettings: the offer in Settings, without "Not now"; the banner alone offers the other ways back in */
    let { inSettings = false } = $props()

    let busy = $state(false)
    /** what went wrong, read in the language on screen @type {(() => string) | undefined} */
    let problem = $state()
    /** "Not now": when, and how many contacts there were @type {{ at: number, contacts: number } | undefined} */
    let dismissed = $state()
    let now = $state(Date.now())
    /** new recovery words on screen, not kept yet */
    let draft = $state()
    let wordsKept = $state(false)
    let downloaded = $state(false)

    const temporary = $derived(Boolean($session?.temporary))
    const contacts = $derived(contactCount($myAddressBook, $session?.did))
    const offered = $derived(inSettings ? temporary : offerSecuring({ temporary, contacts, dismissed, now }))
    const safeguards = $derived(!inSettings && $securedNow)
    /** the last step, once the ways back in are done with: installing, where this browser can */
    let installStep = $state(false)
    const ios = isIos()
    /** Android: its browsers install from the menu where they offer no dialog; an app's own browser: the phone's browser installs */
    const where = { ios, android: Boolean(androidBrowser()), inApp: Boolean(inAppBrowser()) }
    const installing = $derived(!inSettings && installStep && !temporary && installOffer({ installed: $installed, prompt: $installPrompt, ...where, temporary, onRelay: true }) !== 'none')
    /** whether there is a way to install at all, once secured: then the way has a third step */
    const canInstall = $derived(installOffer({ installed: $installed, prompt: $installPrompt, ...where, temporary: false, onRelay: true }) !== 'none')
    /** the way, for the banner: what is done, and the step the person is at */
    const way = $derived([
        { id: 'saved', done: true },
        { id: 'secure', done: !temporary, current: temporary || safeguards },
        ...(canInstall ? [{ id: 'install', done: false, current: installing }] : [])
    ])
    function waysBackDone() {
        securedNow.set(false)
        installStep = true
    }

    // the offer comes back by itself: look again now and then while it is put away
    $effect(() => {
        if (!dismissed) return
        const timer = setInterval(() => (now = Date.now()), 10_000)
        return () => clearInterval(timer)
    })

    async function run(action) {
        busy = true
        problem = undefined
        try {
            await action()
        } catch (error) {
            console.log('securing failed:', error?.code ?? error?.name, error?.message)
            problem = () => passkeyProblem(error)
        } finally {
            busy = false
        }
    }

    const secure = () =>
        run(async () => {
            await secureWithPasskey({ label: newPasskeyLabel() })
            notify(t('notify.secured'))
        })

    function notNow() {
        dismissed = { at: Date.now(), contacts }
        now = Date.now()
        problem = undefined
    }

    const keepWords = () =>
        run(async () => {
            await keepRecoveryWords(draft)
            draft = undefined
            wordsKept = true
            notify(t('notify.wordsKept'))
        })

    function download() {
        downloadVaultRecord()
        downloaded = true
    }
</script>

{#snippet path()}
    <ol class="way" aria-label={$_('secure.way.label')} data-testid="secure-way">
        {#each way as { id, done, current } (id)}
            <li class:done class:current aria-current={current ? 'step' : undefined} data-testid="secure-way-{id}" data-done={done}>
                <span class="mark" aria-hidden="true">{done ? '✓' : ''}</span>{$_(`secure.way.${id}`)}
            </li>
        {/each}
    </ol>
{/snippet}

{#if offered}
    <section class="secure" class:banner={!inSettings} aria-labelledby="secure-title" data-testid={inSettings ? 'secure-settings' : 'secure-offer'}>
        {#if inSettings}
            <h4 id="secure-title">{$_('secure.settingsTitle')}</h4>
            <p class="hint">{$_('secure.settingsText')}</p>
        {:else}
            {@render path()}
            <h4 id="secure-title">{$_('secure.title', { count: contacts })}</h4>
            <p>{$_('secure.text')}</p>
        {/if}
        <div class="buttons">
            <button class="bx--btn bx--btn--primary bx--btn--sm" disabled={busy} onclick={secure}>{$_('secure.button')}</button>
            {#if !inSettings}
                <button class="bx--btn bx--btn--ghost bx--btn--sm" disabled={busy} onclick={notNow}>{$_('secure.notNow')}</button>
            {/if}
        </div>
        {#if busy}<p role="status">{$_('secure.busy')}</p>{/if}
        {#if problem}<p class="problem" role="alert" data-testid="secure-problem">{problem()}</p>{/if}
    </section>
{:else if safeguards}
    <section class="secure banner" aria-labelledby="secured-title" data-testid="secure-safeguards">
        {@render path()}
        <h4 id="secured-title">{$_('secure.securedTitle')}</h4>
        <p>{$_('secure.safeguards')}</p>
        {#if draft}
            <RecoveryWordsDraft words={draft} {busy} onkeep={keepWords} oncancel={() => (draft = undefined)} />
        {:else}
            <div class="buttons">
                {#if !wordsKept}
                    <button class="bx--btn bx--btn--tertiary bx--btn--sm" disabled={busy} onclick={() => (draft = draftRecoveryWords())}>{$_('secure.words')}</button>
                {/if}
                <button class="bx--btn bx--btn--tertiary bx--btn--sm" disabled={busy} onclick={download}>{$_('passkeys.download')}</button>
                <button class="bx--btn bx--btn--ghost bx--btn--sm" disabled={busy} onclick={waysBackDone}>
                    {wordsKept || downloaded ? $_('secure.done') : $_('secure.skip')}
                </button>
            </div>
        {/if}
        {#if wordsKept}<p role="status">{$_('secure.wordsKept')}</p>{/if}
        {#if downloaded}<p role="status">{$_('secure.downloaded')}</p>{/if}
        {#if problem}<p class="problem" role="alert">{problem()}</p>{/if}
    </section>
{:else if installing}
    <section class="secure banner" aria-labelledby="install-title" data-testid="secure-install">
        {@render path()}
        <h4 id="install-title">{$_('secure.installTitle')}</h4>
        <InstallApp testid="secure-install-offer" />
        <div class="buttons">
            <button class="bx--btn bx--btn--ghost bx--btn--sm" onclick={() => (installStep = false)}>{$_('secure.notNow')}</button>
        </div>
    </section>
{/if}

<style>
    .secure {
        display: flex;
        flex-direction: column;
        gap: 0.5rem;
        max-width: 40rem;
    }
    /* in the place's column (+page.svelte), flush with it */
    .banner {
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
    /* the way: the card saved, the passkey, installing; the step the person is at stands out */
    .way {
        display: flex;
        flex-wrap: wrap;
        gap: 0.25rem 1rem;
        margin: 0 0 0.25rem;
        padding: 0;
        list-style: none;
        font-size: 0.75rem;
        color: var(--cds-text-secondary);
    }
    .way li {
        display: flex;
        align-items: center;
        gap: 0.375rem;
    }
    .way .mark {
        display: grid;
        place-items: center;
        width: 1rem;
        height: 1rem;
        border: 1px solid currentColor;
        border-radius: 50%;
        font-size: 0.625rem;
        line-height: 1;
    }
    .way li.done .mark {
        border-color: var(--cds-support-success, #24a148);
        background: var(--cds-support-success, #24a148);
        color: #fff;
    }
    .way li.current {
        color: var(--cds-text-primary);
        font-weight: 600;
    }
    .way li.current .mark {
        border-color: var(--cds-interactive-01, #0f62fe);
        box-shadow: 0 0 0 2px color-mix(in srgb, var(--cds-interactive-01, #0f62fe) 30%, transparent);
    }
    .hint {
        opacity: 0.75;
    }
    .problem {
        color: var(--cds-text-error, #ff8389);
    }
</style>
