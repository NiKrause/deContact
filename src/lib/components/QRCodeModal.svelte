<script>
    import { onMount, untrack } from 'svelte';
    import { Button, Modal, Checkbox, RadioButtonGroup, RadioButton, Select, SelectItem } from 'carbon-components-svelte';
    import Share from "carbon-icons-svelte/lib/Share.svelte";
    import QrCodeImage from "./QrCodeImage.svelte"
    import { circles, dbMyAddressBook, libp2p, myAddressBook, myRelays, networkState, orbitdb } from "../../stores.js";
    import { circleName, fieldsOf } from "#lib/card/circles.js";
    import { ownCardOf } from "#lib/card/own.js";
    import { businessCardsOf, cardForContact } from "#lib/card/business-cards.js";
    import { canSharePictures, cardPng, shareFiles } from "#lib/card/share-card.js";
    import { vCardFileName } from "#lib/card/vcard.js";
    import { entriesOf } from "#lib/card/entries.js";
    import { fullNameOf } from "#lib/card-template/fields.js";
    import { renderBusinessCard, renderCover } from "#lib/card-template/builtins.js";
    import { canvasMeasure } from "#lib/card-template/render.js";
    import { activeBusinessCardOf, keepActiveBusinessCard } from "#lib/card/active-business-card.js";
    import { deviceStorage } from "#lib/identity/held-storage.js";
    import ReadinessList from "./ReadinessList.svelte";
    import { LATE_AFTER_MS, readinessOf } from "#lib/network/readiness.js";
    import { notify } from "../../utils/utils.js";
    import { issueOnboardingToken, onLinkOutcome } from "#lib/network/p2p-operations.js";
    import { _, language } from "#lib/i18n/index.js";
    import { appUrlIn } from "#lib/app-url.js";
    import { contactAddress, relayForCode, relayPart } from "#lib/network/contact-address.js";


    /**
     * qrCodeData: our DID; qrCodeOpen: whether the dialog shows; onclose: it was closed
     * @type {{ qrCodeData: string | undefined, qrCodeOpen?: boolean, onclose: () => void }}
     */
    let { qrCodeData, qrCodeOpen = $bindable(false), onclose } = $props()

    let onBoardingToken = $state()
    /** the link's key: its mailbox on the relay holds our card while this phone is offline (#163, link-mail.js) */
    let linkKey = $state()
    /**
     * What the code does:
     * - 'now': an invitation link; the first person who opens it gets our card at once;
     * - 'ask': our contact address; whoever scans it in deContact sends us a request, and we decide.
     */
    let mode = $state('now')
    /** with 'now': whoever opens the link may share their card with us in return (#86) */
    let twoWay = $state(true)
    /**
     * with 'now': the circle whoever opens the link joins (#100), the default for a new code
     * at first (from Settings; the whole card, '', unless one was chosen there). It stays on
     * this device, not in the link.
     */
    let circle = $state($circles.defaultCircle)
    /**
     * with 'now': the business card whoever opens the link gets (business-cards.js), '' our default
     * one. It stays on this device, not in the link. The one chosen last is the one this device
     * shows (active-business-card.js): the start screen shows it, and the dialog starts with it.
     */
    let businessCard = $state('')
    // each time the dialog opens: the default circle, as Settings has it now, and the business
    // card this device shows
    let wasOpen = false
    $effect(() => {
        if (qrCodeOpen && !wasOpen) {
            circle = untrack(() => $circles.defaultCircle)
            businessCard = untrack(() => activeBusinessCardOf(deviceStorage, me, businessCards))
        }
        wasOpen = qrCodeOpen
    })
    // a circle with a business card of its own (circles.js): the code gives that one, unless
    // another is chosen here after
    let circleBefore
    $effect(() => {
        const chosenCircle = circle
        if (chosenCircle === circleBefore) return
        circleBefore = chosenCircle
        const ofCircle = untrack(() => $circles.circles.find((it) => it.id === chosenCircle)?.businessCard)
        if (ofCircle && untrack(() => businessCards).some((it) => it.id === ofCircle)) businessCard = ofCircle
    })
    // a business card chosen here is the one this device shows from now on
    $effect(() => {
        const chosen = businessCard
        if (qrCodeOpen) untrack(() => keepActiveBusinessCard(deviceStorage, me, chosen))
    })
    const shareNow = $derived(mode === 'now')
    /** one sentence that says what happens when somebody scans the code */
    const summary = $derived(!shareNow ? 'qr.summaryAsk' : twoWay ? 'qr.summaryBoth' : 'qr.summaryNow')

    // a new one-time token each time the dialog opens, the link is chosen or the checkbox
    // changes (it is signed in); the contact address needs none
    let issuing = 0
    $effect(() => {
        if (qrCodeOpen && $orbitdb && shareNow) issueToken(twoWay, circle, businessCard)
    })
    function issueToken(twoWay, circle, businessCard) {
        const issue = ++issuing
        onBoardingToken = undefined
        linkKey = undefined
        issueOnboardingToken({ twoWay, circle, businessCard })
            .then((link) => {
                if (issue !== issuing) return
                onBoardingToken = link.token
                linkKey = link.key
            })
            .catch((error) => console.log("could not create an invitation link:", error?.message))
    }
    /**
     * The code did its job (link-outcomes.js): our app took this very code from whoever
     * scanned it ('taken'), and our card is on its way to them; with "Let them ask first", a
     * request is in the request dialog, which takes over ('asked'). The dialog closes, and the
     * focus goes back to "Show my code", where the request dialog returns it too. It does not
     * wait until our card is in their book ('given'): that can take a minute on a slow
     * network, and their card can be in ours before. Any other token leaves it open: one
     * shown before a new one was issued, or a link somebody else used already (that request
     * is asked for).
     */
    onMount(() => onLinkOutcome((event) => {
        if (!qrCodeOpen) return
        const ours = event.kind === 'taken' ? shareNow && event.token === onBoardingToken
            : event.kind === 'asked' ? !shareNow && event.token === undefined
            : false
        if (!ours) return
        onclose()
        document.getElementById('show-my-code')?.focus()
    }))

    // the relay may take a while; after LATE_AFTER_MS the dialog says the code works anyway
    let late = $state(false)
    $effect(() => {
        if (!qrCodeOpen) return
        late = false
        const timer = setTimeout(() => (late = true), LATE_AFTER_MS)
        return () => clearTimeout(timer)
    })
    /**
     * The link together with a picture of the card, through the phone's share sheet (#213): in
     * a chat the card shows above the link, with nothing published anywhere. The picture is
     * the card as the code gives it (its circle, its business card), or its cover where the
     * design has one; it stands still. The link is copied too: some apps take the picture
     * and drop the text.
     */
    const canPicture = canSharePictures()
    const measure = canvasMeasure()
    let sharing = $state(false)
    async function shareWithPicture() {
        const link = linkUrl
        sharing = true
        try {
            const own = ownCardOf($myAddressBook, me)
            const card = cardForContact(own, { fields: fieldsOf($circles, circle || undefined), businessCard: businessCard ?? '' })
            const options = { measure, still: true }
            const picture = renderCover(card, options) ?? renderBusinessCard(card, options)
            const file = await cardPng(picture, vCardFileName(card).replace(/\.vcf$/, ''))
            await navigator.clipboard?.writeText(link).catch(() => {})
            const name = fullNameOf(entriesOf(card))
            await shareFiles([file], { title: name ? $_('card.businessCardOf', { name }) : $_('card.businessCard'), text: link })
        } catch (error) {
            console.log("could not share the link with the card's picture:", error?.message)
        } finally {
            sharing = false
        }
    }
    const me = $derived($orbitdb?.identity?.id)
    /** our other business cards, to choose one for the code */
    const businessCards = $derived(businessCardsOf(ownCardOf($myAddressBook, me)))
    /** the checklist (readiness.js): the code shows once book, network, link and card are there */
    const readiness = $derived(readinessOf({
        bookOpen: Boolean(me && $dbMyAddressBook?.address),
        network: $networkState,
        linkSigned: shareNow ? Boolean(onBoardingToken) : undefined,
        ownCard: ownCardOf($myAddressBook, me),
        late
    }))
    /** "Fill in my business card": to My card, the dialog closes */
    function fillCard() {
        onclose()
        window.location.hash = '#/card'
    }

    // requests go to this device, peer to peer (contact-protocol.js): the code names it
    const peer = $derived($libp2p?.peerId?.toString())
    // and our own relay, when we run one: whoever reads the code reaches this device through
    // it, also when their app uses no relay of ours (#234, contact-address.js)
    const codeRelay = $derived(relayForCode($myRelays))
    // the invitation link leads back to this app, wherever it runs, to the page of the
    // language on screen: a messenger's preview of it is in that language (app-url.js,
    // seo.js); with 'ask', the contact address for the Scan field (contact-address.js)
    const linkUrl = $derived((shareNow && onBoardingToken)
        ? `${appUrlIn($language)}#/onboarding/${qrCodeData}?onBoardingToken=${onBoardingToken}&peer=${peer}${linkKey ? `&k=${linkKey}` : ''}${relayPart(codeRelay)}`
        : contactAddress(qrCodeData, peer, codeRelay))
</script>

<!-- What the person shows: the code first and as large as the screen allows, what it does
     in one sentence, the options below -->
<Modal bind:open={ qrCodeOpen }
       passiveModal
       size="sm"
       modalHeading={$_('qr.heading')}
       iconDescription={$_('common.close')}
       on:close={() => onclose()}>
    <div class="qr-dialog">
        <ReadinessList {readiness} onfillcard={fillCard} />
        {#if qrCodeData && qrCodeOpen && readiness.codeReady}
            <!-- a tap copies what the code holds, for sending it another way -->
            <button type="button" class="qr-copy" aria-label={$_(shareNow ? 'qr.copyLink' : 'qr.copyAddress')} onclick={async () => {
                    await navigator.clipboard.writeText(linkUrl);
                    onclose()
                    notify($_(shareNow ? 'notify.invitationCopied' : 'notify.addressCopied'));
                }}>
                <!-- the code alone, on its white tile: the business card is on the start screen -->
                <span class="qr-stage" data-testid="qr-stage">
                    <span class="qr-tile"><QrCodeImage value={linkUrl} /></span>
                </span>
            </button>
            <p class="summary" data-testid="qr-summary">{$_(summary)}</p>
            <p class="hint">{$_(shareNow ? 'qr.copyLink' : 'qr.copyAddress')}</p>
            {#if shareNow && canPicture}
                <div class="share">
                    <Button kind="tertiary" size="field" icon={Share} disabled={sharing} on:click={shareWithPicture} data-testid="qr-share-picture">{$_('qr.shareWithPicture')}</Button>
                    <p class="hint">{$_('qr.shareWithPictureHint')}</p>
                </div>
            {/if}
        {:else if qrCodeOpen && readiness.steps.card !== 'problem'}
            <p class="getting-ready" role="status">{$_('readiness.gettingReady')}</p>
        {/if}
        <div class="options">
            <RadioButtonGroup legendText={$_('qr.mode')} name="qr-mode" bind:selected={mode}>
                <RadioButton value="now" labelText={$_('qr.shareNow')} />
                <RadioButton value="ask" labelText={$_('qr.letThemAsk')} />
            </RadioButtonGroup>
            {#if shareNow}
                <div>
                    <Checkbox id="two-way-exchange" labelText={$_('qr.twoWay')} bind:checked={twoWay} />
                    <div class="bx--form__helper-text">{$_('qr.twoWayHelp')}</div>
                </div>
                {#if businessCards.length > 0}
                    <!-- which of our business cards they get (business-cards.js) -->
                    <Select labelText={$_('qr.businessCardFor')} bind:selected={businessCard} data-testid="qr-business-card">
                        <SelectItem value="" text={$_('contacts.businessCard.default')} />
                        {#each businessCards as option, i (option.id)}
                            <SelectItem value={option.id} text={option.name || option.organization || $_('form.businessCards.untitled', { n: i + 1 })} />
                        {/each}
                    </Select>
                {/if}
                <!-- which fields of our card they get (#100) -->
                <Select labelText={$_('circles.codeFor')} helperText={$_('circles.codeForHelp')} bind:selected={circle}>
                    <SelectItem value="" text={$_('circles.wholeCard')} />
                    {#each $circles.circles as option (option.id)}<SelectItem value={option.id} text={circleName($_, option)} />{/each}
                </Select>
            {/if}
        </div>
    </div>
</Modal>

<style>
    .qr-dialog {
        display: flex;
        flex-direction: column;
        gap: 1rem;
    }
    .qr-copy {
        display: block;
        width: 100%;
        padding: 0;
        border: 0;
        background: none;
        cursor: pointer;
    }
    .qr-stage {
        display: flex;
        align-items: center;
        justify-content: center;
    }
    .qr-tile {
        position: relative;
        display: block;
        width: 100%;
        max-width: 18rem;
        padding: 0.75rem;
        border-radius: 0.75rem;
        background: #fff;
        box-shadow: 0 0.5rem 1.5rem rgba(0, 0, 0, 0.35);
    }
    .summary {
        text-align: center;
    }
    .getting-ready {
        text-align: center;
        color: var(--cds-text-secondary, #c6c6c6);
    }
    .hint {
        text-align: center;
        opacity: 0.75;
        font-size: 0.875rem;
    }
    .share {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 0.5rem;
    }
    .share :global(.bx--btn) {
        margin-bottom: 0;
    }
    .options {
        display: flex;
        flex-wrap: wrap;
        gap: 1rem 2rem;
    }
    .options > div {
        flex: 1 1 14rem;
    }
</style>
