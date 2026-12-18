<script>
    import { onDestroy, onMount } from "svelte";
    import { get } from "svelte/store";
    import { APP_NAME } from "#lib/instance.js";
    import "carbon-components-svelte/css/all.css";
    // IBM Plex from the app's own files: Carbon's @font-face rules are taken out (lib/fonts.css)
    import "#lib/fonts.css";
    // the accent colour chosen in Settings, over Carbon's blue (lib/theme.js)
    import "#lib/accent.css";
    import { Header, HeaderUtilities } from "carbon-components-svelte";
    import { connectPasskeyStepDialog } from "@le-space/orbitdb-identity-provider-webauthn-did/elements";
    import { hash, query } from './router.js'
    import QRCodeModal from "#lib/components/QRCodeModal.svelte";
    import PairingRequest from "#lib/components/PairingRequest.svelte";
    import TemplateQuestion from "#lib/components/TemplateQuestion.svelte";
    import PasskeyGate from "#lib/components/PasskeyGate.svelte";
    import LegalPage from "#lib/components/LegalPage.svelte";
    import { documentOf } from "#lib/legal/legal.js";
    import { keepInstallPrompt } from "#lib/pwa/install.js";
    import AppInfo from "#lib/components/AppInfo.svelte";
    import PeersStatus from "#lib/components/PeersStatus.svelte";
    import RelayStart from "#lib/components/RelayStart.svelte";
    import { startsRelays } from "#lib/network/relay-start.js";
    import HeaderLanguage from "#lib/components/HeaderLanguage.svelte";
    import { qrCodeOpen, qrCodeData, helia, orbitdb, myAddressBook, unsavedCard } from "../stores.js";

    import { startNetwork, startAddressBook, close } from "../lib/network/p2p-operations.js"
    import {
        attachOrbitDB,
        currentEncryptionKeys,
        expectTemporary,
        handRecord,
        initVault,
        movedToOtherTab,
        ready,
        session,
        temporaryAhead,
        vaultKeptHere
    } from "#lib/identity/session.js"
    import { parseVaultRecord } from "#lib/identity/vault.js"
    import { somethingToLose, wantsSignIn } from "#lib/identity/temporary.js"
    import Home from './+page.svelte'
    import OnBoarding from "#lib/components/OnBoarding.svelte";
    import DesignSet from "#lib/components/DesignSet.svelte";
    import DesignCollection from "#lib/components/DesignCollection.svelte";
    import FormPage from "#lib/components/FormPage.svelte";
    import { FORM_PLACE } from "#lib/forms/form-link.js";
    import { COLLECTION_PLACE, DESIGNS_PLACE, designKeyOf, waitingDesigns } from "#lib/card/design-link.js";
    import UpdateBanner from "#lib/components/UpdateBanner.svelte";
    import PasskeyMove from "#lib/components/PasskeyMove.svelte";
    import { _, language, passkeyStepStrings, startLocale } from "#lib/i18n/index.js";
    import { followTheme } from "#lib/theme.js";
    import { onInvitationPage } from "#lib/app-url.js";

    // the language before the first screen: a choice made earlier, else the browser's (#89)
    startLocale()
    // light or dark: a choice made in Settings, else the system's, and its changes (#110)
    onDestroy(followTheme())

    // the vault comes first: the gate below asks it whether this browser keeps one
    let networkStarted
    initVault({ helia: new Promise((resolve) => (networkStarted = resolve)) })
    const handedOver = takeDeviceLink()

    /**
     * A device without deContact opens an invitation link (#97): the form shows at once,
     * and the passkey comes after the exchange. A device that keeps a vault unlocks as
     * before, and so does a link opened with "Already have a deContact passkey?".
     */
    const temporary = get(hash) === '/onboarding' && !handedOver && !wantsSignIn(get(query)) && !keptHere()
    if (temporary) expectTemporary()

    /**
     * A form link (lib/forms): whoever opens it adds their card to the inviter's book, with no
     * address book and no passkey of their own here. Its network keeps everything in memory.
     */
    const formPage = get(hash) === FORM_PLACE

    // a link to designs somebody made for us (#215): a new address book fills in its card
    // first, and My business card then says that they wait
    if (get(hash) === DESIGNS_PLACE) waitingDesigns.set(designKeyOf(get(query)))

    /** whether this browser keeps a vault; one it cannot read is the passkey screen's to explain */
    function keptHere() {
        try {
            return vaultKeptHere()
        } catch {
            return true
        }
    }

    // one tab at a time under the identity: this one stops its network once it handed it over
    onDestroy(movedToOtherTab.subscribe((moved) => {
        if (moved) close().catch((error) => console.log('could not stop the network:', error?.message))
    }))

    /** until a passkey secures it, closing the tab loses this side of the exchange (#97) */
    function warnBeforeLeaving(event) {
        // handed to another tab: nothing is lost here
        if ($movedToOtherTab) return
        // changes of our own card that are not saved yet are lost with the tab as well
        if (!$unsavedCard && !somethingToLose({ temporary: $session?.temporary, documents: $myAddressBook })) return
        event.preventDefault()
        event.returnValue = '' // what older browsers look for
    }

    /**
     * A device link (#/link?vault=...) brings the public vault record of another device:
     * unlocking here looks in it too. The record leaves the address bar at once.
     */
    function takeDeviceLink() {
        if (!location.hash.startsWith('#/link?')) return false
        const encoded = new URLSearchParams(location.hash.slice('#/link?'.length)).get('vault') ?? ''
        history.replaceState(null, '', `${location.pathname}${location.search}#/`)
        try {
            const text = new TextDecoder().decode(
                Uint8Array.from(atob(encoded.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))
            )
            const record = parseVaultRecord(text)
            if (record) handRecord(record)
            return Boolean(record)
        } catch {
            return false
        }
    }

    /** @type {any} */
    let stepDialog = $state()
    onMount( async () => {
        // every passkey prompt after the first of an action says what it is for, in the
        // language on screen (its lang attribute) and in deContact's words
        stepDialog.strings = passkeyStepStrings()
        connectPasskeyStepDialog(stepDialog)

        // a form link: the network, in memory, and nothing else (FormPage.svelte)
        if (formPage) {
            await startNetwork({ memory: true }).catch((error) => console.error('the network did not start:', error))
            return
        }

        // the network starts while the person unlocks; the address book once both are done
        const network = startNetwork().then(
            () => networkStarted(get(helia)),
            (error) => {
                console.error('the network did not start:', error)
                networkStarted(undefined) // the unlock goes on without looking anything up
            }
        )
        const signer = await ready
        await network
        await startAddressBook(signer, currentEncryptionKeys());
        await attachOrbitDB(get(orbitdb))
    } )

    onDestroy(close)

    const routes = {
        '/': Home,
        '': Home,
        '/contacts': Home,
        '/card': Home,
        '/settings': Home,
        '/onboarding': OnBoarding,
        [DESIGNS_PLACE]: DesignSet,
        [COLLECTION_PLACE]: DesignCollection
    }
    const View = $derived(routes[$hash] ?? Home)
    /**
     * #/legal/terms, #/legal/privacy, #/legal/imprint: shown over everything, with or without an
     * identity. Read from the address as `hash` changes, not through router.js's `did`: a store
     * the layout keeps open is read stale by a view that opens on the same change (a scanned
     * invitation link would find no inviter).
     */
    let address = $state(typeof location === 'undefined' ? '' : location.hash)
    // the page an invitation leads over has the invitation's title (lib/seo.js). Once the app
    // shows something else there, the tab says what the app is
    $effect(() => {
        if ($hash !== '/onboarding' && onInvitationPage(location)) document.title = $_('meta.title')
    })
    const legalDocument = $derived($hash === '/legal' ? documentOf($hash, address.replace(/^#/, '').split('/')[2]) : undefined)

        //    const urlParams = new URLSearchParams(window.location.search); //TODO url params we need when we "onboard" a new user via scanning a URL
</script>
<svelte:window onbeforeinstallprompt={ keepInstallPrompt } onbeforeunload={ warnBeforeLeaving } onhashchange={ () => (address = location.hash) } />

    <!-- the name only (#110): the start screen says what deContact is -->
    <Header
        class="header-title"
        companyName={APP_NAME}
        href="./#/">

        <HeaderUtilities>
            <!-- the language of the app, on every screen -->
            <HeaderLanguage />
            <!-- the peers, and how each is connected, in a toggletip -->
            <PeersStatus />
        </HeaderUtilities>
</Header>
<QRCodeModal
        onclose={ () => $qrCodeOpen = false }
        bind:qrCodeOpen={ $qrCodeOpen }
        qrCodeData={ $qrCodeData } />
{#if startsRelays()}
    <!-- starting a relay of one's own, in an instance that offers it (lib/network/relay-start.js) -->
    <RelayStart />
{/if}
<!--<slot></slot>-->
{#if legalDocument}
    <!-- the terms, the privacy policy, the imprint: readable before any identity (lib/legal/) -->
    <LegalPage id={ legalDocument } />
    <AppInfo />
{:else if formPage}
    <!-- a form link: somebody without an address book here adds their card to the inviter's (lib/forms) -->
    <FormPage />
    <AppInfo />
{:else if $movedToOtherTab}
    <!-- the invitation goes on in another tab of this browser, under the same identity (tab-handover.js) -->
    <div class="start-screen" data-testid="moved-to-other-tab">
        <h2>{$_('moved.title')}</h2>
        <p>{$_('moved.text')}</p>
    </div>
{:else if $session || ($temporaryAhead && $hash==='/onboarding')}
    <!-- opened with a passkey of a former passkey domain: one of the current domain is offered (passkey-domains.js) -->
    <PasskeyMove />
    <!-- one branch for both: the form stays as it is while its temporary identity starts (OnBoarding.svelte, #97) -->
    <View />
    <!-- an app asks to connect to this address book, on whatever screen is open (lib/apps) -->
    <PairingRequest />
    <!-- an app asks for a form link from a template not added yet (lib/apps/form-link-requests.js) -->
    <TemplateQuestion />
    <!-- the four places show it in Settings only, in their own column (+page.svelte) -->
    {#if View !== Home}<AppInfo />{/if}
{:else}
    <!-- the start screen (#110): one column below the header, the version line flush with it -->
    <div class="start-screen">
        <PasskeyGate onboarding={ $hash==='/onboarding' } { handedOver } />
        <AppInfo />
    </div>
{/if}
<!-- a newer build is out: said at the bottom, reloaded only when the person asks (#121) -->
<UpdateBanner />
<passkey-step-dialog bind:this={ stepDialog } lang={ $language }></passkey-step-dialog>
<style>
    /* the element the app is rendered into (src/app.html): in the layout as if it were not
       there. Here, not in a style attribute, which the Content-Security-Policy refuses. */
    :global(body > .app) {
        display: contents;
    }
    .start-screen {
        padding: clamp(4.5rem, 12vh, 8rem) 1rem 0;
    }
    .start-screen :global(.app-info) {
        max-width: 30rem;
        margin: 1.5rem auto 1rem;
    }
    /* a phone: the column is the screen's width, 16 px in from its edges */
    @media (max-width: 41.98rem) {
        .start-screen {
            padding-top: 4.5rem;
        }
        .start-screen :global(.app-info) {
            max-width: none;
            margin: 2rem 0 1rem;
        }
    }
    /* the installed app: pulling down at the top of the page does not reload it, as it does a
       website in Chrome and Samsung Internet on Android. A reload locks the address book again
       and drops what was open, and some pull down out of habit. In a browser tab the gesture
       stays the browser's. */
    @media (display-mode: standalone), (display-mode: fullscreen), (display-mode: minimal-ui) {
        :global(html),
        :global(body) {
            overscroll-behavior-y: none;
        }
    }
    /* a touch screen: iOS Safari zooms into a field whose text is smaller than 16 px as it
       gets the focus, and stays zoomed: the page then reaches past the screen's right edge,
       the header's peers with it. Carbon's fields are 14 px. */
    @media (pointer: coarse) {
        :global(:is(input, select, textarea, .bx--text-input, .bx--select-input, .bx--text-area, .bx--search-input)) {
            font-size: max(16px, 1em) !important;
        }
    }
    :global(.bx--toast-notification) {
        z-index: 1;
        margin: 5rem;
    }
    /* a phone: Carbon's 18rem toast and 5rem on each side would reach past the screen's edge (#98) */
    @media (max-width: 41.98rem) {
        :global(.bx--toast-notification) {
            margin: 1rem;
            max-width: calc(100% - 2rem);
        }
    }
    /* the peers' state, in the header and in Settings; Carbon's status colours, of which the
       yellow is a darker one on a light background */
    :global(.statusRed) {
        color: var(--cds-status-red, #fa4d56);
        width: 16px;
        height: 16px;
    }
    :global(.statusYellow) {
        color: var(--cds-status-yellow-outline, #f1c21b);
        width: 16px;
        height: 16px;
    }
    :global(.statusGreen) {
        color: var(--cds-status-green, #42be65);
        width: 16px;
        height: 16px;
    }
</style>