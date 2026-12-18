<script>
    import { onMount } from 'svelte';
    import { Modal, Checkbox, RadioButtonGroup, RadioButton } from 'carbon-components-svelte';
    import ChevronDown from "carbon-icons-svelte/lib/ChevronDown.svelte";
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
    import { activeBusinessCardChanged, activeBusinessCardOf } from "#lib/card/active-business-card.js";
    import { activeCircleChanged, circleForCode } from "#lib/card/active-circle.js";
    import { deviceStorage } from "#lib/identity/held-storage.js";
    import ReadinessList from "./ReadinessList.svelte";
    import { LATE_AFTER_MS, readinessOf } from "#lib/network/readiness.js";
    import { notify } from "../../utils/utils.js";
    import { issueOnboardingToken, onLinkOutcome } from "#lib/network/p2p-operations.js";
    import { ONBOARDING_TOKEN_TTL_MS, POST_LINK_DAYS } from "#lib/network/contact-messages.js";
    import { _, formatDate, language } from "#lib/i18n/index.js";
    import { appUrlIn, invitationUrlIn } from "#lib/app-url.js";
    import { PAIRWISE_PART, contactAddress, relayForCode, relayPart } from "#lib/network/contact-address.js";


    /**
     * qrCodeData: our DID; qrCodeOpen: whether the dialog shows; onclose: it was closed
     * @type {{ qrCodeData: string | undefined, qrCodeOpen?: boolean, onclose: () => void }}
     */
    let { qrCodeData, qrCodeOpen = $bindable(false), onclose } = $props()

    let onBoardingToken = $state()
    /** the link's key: its mailbox on the relay holds our card while this phone is offline (#163, link-mail.js) */
    let linkKey = $state()
    /** when the link shown expires: a link for a post is shown again while it works (#298) */
    let linkExpiresAt = $state()
    /**
     * What the code does:
     * - 'now': an invitation link; the first person who opens it gets our card at once;
     * - 'post': an invitation link for a post (#298): it works for longer (postDays), whoever has
     *   it can read our card, and we decide on everybody who answers it;
     * - 'ask': our contact address; whoever scans it in deContact sends us a request, and we decide.
     */
    let mode = $state('now')
    /** with 'post': how many days the link works, one of POST_LINK_DAYS (as text, for the radio buttons) */
    let postDays = $state(String(POST_LINK_DAYS[0]))
    /** with 'now': whoever opens the link may share their card with us in return (#86) */
    let twoWay = $state(true)
    /**
     * with 'now': the circle whoever opens the link joins (#100), and the business card they
     * get (business-cards.js, '' our main one). Both are chosen on the start screen
     * (Exchange.svelte) and kept on this device (active-circle.js, active-business-card.js),
     * not in the link, and "Change" leads back there. The dialog reads them as they are now:
     * opened before our card and circles were read (the installed app's shortcut), it has
     * the main card and the default circle first, and the chosen ones once they are there;
     * the code is issued again for them.
     */
    const businessCard = $derived.by(() => {
        void $activeBusinessCardChanged
        return activeBusinessCardOf(deviceStorage, me, businessCards)
    })
    const circle = $derived.by(() => {
        void $activeCircleChanged
        return circleForCode(deviceStorage, me, $circles, businessCard)
    })
    /** the options are folded away: the line says what is chosen */
    let optionsOpen = $state(false)
    let wasOpen = false
    $effect(() => {
        if (qrCodeOpen && !wasOpen) {
            optionsOpen = false
            shareProblem = undefined
        }
        wasOpen = qrCodeOpen
    })
    const shareNow = $derived(mode === 'now')
    const forPost = $derived(mode === 'post')
    /** an invitation link, with a token: 'now' or 'post' */
    const linkMode = $derived(shareNow || forPost)
    /** how long a link for a post works, in words */
    const postDuration = $derived($_(postDays === String(POST_LINK_DAYS[0]) ? 'qr.postWeek' : 'qr.postMonth'))
    /** until when it works: the link's own day, once it is there */
    const postUntil = $derived(formatDate(linkExpiresAt ?? Date.now() + Number(postDays) * ONBOARDING_TOKEN_TTL_MS))
    /** one sentence that says what happens when somebody scans the code */
    const summary = $derived(
        !linkMode ? $_('qr.summaryAsk')
            : forPost ? $_('qr.summaryPost', { date: postUntil })
            : $_(twoWay ? 'qr.summaryBoth' : 'qr.summaryNow')
    )

    // a new one-time token each time the dialog opens, the link is chosen or the checkbox
    // changes (it is signed in); the contact address needs none
    let issuing = 0
    $effect(() => {
        if (qrCodeOpen && $orbitdb && linkMode) issueToken(twoWay, circle, businessCard, forPost ? Number(postDays) : undefined)
    })
    function issueToken(twoWay, circle, businessCard, days) {
        const issue = ++issuing
        onBoardingToken = undefined
        linkKey = undefined
        linkExpiresAt = undefined
        issueOnboardingToken({ twoWay, circle, businessCard, ...(days ? { days } : {}) })
            .then((link) => {
                if (issue !== issuing) return
                onBoardingToken = link.token
                linkKey = link.key
                linkExpiresAt = link.expiresAt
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
            : event.kind === 'asked' ? !linkMode && event.token === undefined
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
     * design has one; it stands still. The link is copied too, and first: some apps take the
     * picture and drop the text, and a share sheet that does not open leaves the link to be
     * pasted, which the app then says. Before the link, a sentence that says whose card it is.
     *
     * On a computer (no touch screen) a click on the code copies the link, and the share sheet
     * with the picture is a button of its own under it. The share sheet of a Mac also takes
     * files, but its "Copy" puts the picture alone on the clipboard, without the sentence and
     * the link, and in place of the link copied before: pasted into a chat, only the picture
     * arrives.
     */
    const canPicture = canSharePictures()
    const touchScreen = typeof matchMedia === "function" && matchMedia("(pointer: coarse)").matches
    /** a tap on the code: the link through the share sheet on a phone that has one, else copied */
    const sharesPicture = $derived(linkMode && canPicture && touchScreen)
    /** on a computer, under the code: the link with the picture through the share sheet */
    const offersPicture = $derived(linkMode && canPicture && !touchScreen)
    async function tapped() {
        if (sharesPicture) return shareWithPicture()
        await navigator.clipboard.writeText(sentLink)
        onclose()
        notify($_(linkMode ? 'notify.invitationCopied' : 'notify.addressCopied'))
    }
    const measure = canvasMeasure()
    let sharing = $state(false)
    /**
     * The share sheet did not open: 'copied' (the link is in the clipboard) or 'notCopied'.
     * Said under the code, as the dialog covers the app's notices.
     * @type {'copied' | 'notCopied' | undefined}
     */
    let shareProblem = $state()
    async function shareWithPicture() {
        const link = sentLink
        sharing = true
        shareProblem = undefined
        const copied = (await navigator.clipboard?.writeText(link).then(() => true, () => false)) ?? false
        try {
            const own = ownCardOf($myAddressBook, me)
            const card = cardForContact(own, { fields: fieldsOf($circles, circle || undefined), businessCard: businessCard ?? '' })
            const options = { locale: $language, measure, still: true }
            const picture = renderCover(card, options) ?? renderBusinessCard(card, options)
            const file = await cardPng(picture, vCardFileName(card).replace(/\.vcf$/, ''))
            const name = fullNameOf(entriesOf(card))
            // a sentence of our own before the link: in a chat it says whose card this is and
            // what to do with the link; whoever sends it can change it there
            const words = [name ? $_('qr.shareMine', { name }) : $_('qr.shareMineNameless'), ...(twoWay ? [$_('qr.shareBack')] : [])].join(' ')
            await shareFiles([file], { title: name ? $_('card.businessCardOf', { name }) : $_('card.businessCard'), text: `${words}\n${link}` })
        } catch (error) {
            console.log("could not share the link with the card's picture:", error?.message)
            // nothing went out: without a word the tap would seem to have done nothing, and a
            // link pasted from the clipboard arrives without the picture and the sentence
            shareProblem = copied ? 'copied' : 'notCopied'
        } finally {
            sharing = false
        }
    }
    const me = $derived($orbitdb?.identity?.id)
    /** our other business cards: the code gives one of them, or the main one */
    const businessCards = $derived(businessCardsOf(ownCardOf($myAddressBook, me)))
    /** what the code gives, in words: the business card's name and the circle's */
    const cardName = $derived.by(() => {
        const index = businessCards.findIndex((it) => it.id === businessCard)
        if (index === -1) return entriesOf(ownCardOf($myAddressBook, me)).organization || $_('contacts.businessCard.default')
        const chosen = businessCards[index]
        return chosen.name || chosen.organization || $_('form.businessCards.untitled', { n: index + 1 })
    })
    const circleOfCode = $derived($circles.circles.find((it) => it.id === circle))
    /** the options in a few words, for their line */
    const optionsNow = $derived(
        [
            !linkMode ? $_('qr.optionsAsk') : forPost ? $_('qr.optionsPost', { duration: postDuration }) : $_('qr.optionsNow'),
            ...(linkMode && twoWay ? [$_('qr.optionsTwoWay')] : [])
        ].join(', ')
    )
    /** the checklist (readiness.js): the code shows once book, network, link and card are there */
    const readiness = $derived(readinessOf({
        bookOpen: Boolean(me && $dbMyAddressBook?.address),
        network: $networkState,
        linkSigned: linkMode ? Boolean(onBoardingToken) : undefined,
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
    const invitation = $derived((linkMode && onBoardingToken)
        ? `#/onboarding/${qrCodeData}?onBoardingToken=${onBoardingToken}&peer=${peer}${linkKey ? `&k=${linkKey}` : ''}${relayPart(codeRelay)}${PAIRWISE_PART}`
        : undefined)
    const linkUrl = $derived(invitation ? `${appUrlIn($language)}${invitation}` : contactAddress(qrCodeData, peer, codeRelay))
    // the link as it is sent (copied, or through the share sheet): over the page of an
    // invitation, whose preview in a messenger says what it is (seo.js INVITATION_PAGES). The
    // code itself keeps the shorter address: a camera shows no preview
    const sentLink = $derived(invitation ? `${invitationUrlIn($language)}${invitation}` : linkUrl)
</script>

<!-- What the person shows: the code first and as large as the screen allows, what it does
     in one sentence, the options below -->
<!-- the focus goes to the close button: Carbon would give it to the first input, which is in
     the options, folded away, and the dialog would be left without it (no Escape, no Tab) -->
<Modal bind:open={ qrCodeOpen }
       passiveModal
       size="sm"
       class="qr-modal"
       selectorPrimaryFocus=".bx--modal-close"
       modalHeading={$_('qr.heading')}
       iconDescription={$_('common.close')}
       on:close={() => onclose()}>
    <div class="qr-dialog">
        {#if linkMode}
            <!-- what this code gives; both are chosen on the start screen, behind the dialog -->
            <p class="for" data-testid="qr-for">
                <span>{circleOfCode ? $_('qr.cardFor', { card: cardName, circle: circleName($_, circleOfCode) }) : $_('qr.cardForAll', { card: cardName })}</span>
                <button type="button" class="bx--btn bx--btn--ghost bx--btn--sm" onclick={() => onclose()} data-testid="qr-change">{$_('qr.change')}</button>
            </p>
        {/if}
        {#if qrCodeData && qrCodeOpen && readiness.codeReady}
            <!-- a tap sends what the code holds another way: the share sheet, or the clipboard -->
            <button type="button" class="qr-copy" disabled={sharing} aria-label={$_(sharesPicture ? 'qr.shareLink' : linkMode ? 'qr.copyLink' : 'qr.copyAddress')} onclick={tapped} data-testid="qr-tap">
                <!-- the code alone, on its white tile: the business card is on the start screen -->
                <span class="qr-stage" data-testid="qr-stage">
                    <span class="qr-tile"><QrCodeImage value={linkUrl} /></span>
                </span>
            </button>
            <p class="scan">{$_(forPost ? 'qr.scanPost' : shareNow ? 'qr.scan' : 'qr.scanAsk')}</p>
            <p class="hint">{$_(sharesPicture ? 'qr.shareLinkHint' : linkMode ? 'qr.copyLinkHint' : 'qr.copyAddress')}</p>
            {#if offersPicture}
                <button type="button" class="bx--btn bx--btn--tertiary bx--btn--sm share-picture" disabled={sharing} onclick={shareWithPicture} data-testid="qr-share-picture">{$_('qr.sharePicture')}</button>
            {/if}
            {#if shareProblem}
                <p class="problem" role="status" data-testid="qr-share-problem">{$_(shareProblem === 'copied' ? 'qr.shareFailedCopied' : 'qr.shareFailed')}</p>
            {/if}
        {:else if qrCodeOpen && readiness.steps.card !== 'problem'}
            <p class="getting-ready" role="status">{$_('readiness.gettingReady')}</p>
        {/if}
        <ReadinessList {readiness} onfillcard={fillCard} />
        <div class="options">
            <button type="button" class="options-line" aria-expanded={optionsOpen} aria-controls="qr-options" onclick={() => (optionsOpen = !optionsOpen)} data-testid="qr-options-line">
                <span>{$_('qr.options')} · {optionsNow}</span>
                <ChevronDown size={16} class={optionsOpen ? 'chevron turned' : 'chevron'} aria-hidden="true" />
            </button>
            <div class="options-panel" id="qr-options" hidden={!optionsOpen}>
                <RadioButtonGroup legendText={$_('qr.mode')} name="qr-mode" bind:selected={mode}>
                    <RadioButton value="now" labelText={$_('qr.shareNow')} />
                    <RadioButton value="post" labelText={$_('qr.forPost')} />
                    <RadioButton value="ask" labelText={$_('qr.letThemAsk')} />
                </RadioButtonGroup>
                {#if forPost}
                    <RadioButtonGroup legendText={$_('qr.postFor')} name="qr-post-days" bind:selected={postDays}>
                        <RadioButton value={String(POST_LINK_DAYS[0])} labelText={$_('qr.postWeek')} />
                        <RadioButton value={String(POST_LINK_DAYS[1])} labelText={$_('qr.postMonth')} />
                    </RadioButtonGroup>
                {/if}
                {#if linkMode}
                    <div>
                        <Checkbox id="two-way-exchange" labelText={$_('qr.twoWay')} bind:checked={twoWay} />
                        <div class="bx--form__helper-text">{$_('qr.twoWayHelp')}</div>
                    </div>
                {/if}
                <!-- what the chosen options mean for whoever has the code -->
                <p class="summary" data-testid="qr-summary">{summary}</p>
            </div>
        </div>
    </div>
</Modal>

<style>
    /* from a tablet on Carbon keeps a dialog to a part of the screen's height: this one takes
       what it needs, so that the line that says whether the code is ready is in sight */
    @media (min-width: 42rem) {
        :global(.qr-modal .bx--modal-container) {
            max-height: calc(100dvh - 2rem);
        }
    }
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
    .for {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 0.5rem;
        margin: 0;
    }
    .for span {
        min-width: 0;
        overflow-wrap: anywhere;
        font-weight: 600;
    }
    .for .bx--btn {
        flex: none;
        margin: 0;
    }
    .scan {
        margin: 0;
        text-align: center;
        font-size: 1.125rem;
    }
    .summary {
        margin: 0;
        font-size: 0.875rem;
        color: var(--cds-text-secondary, #c6c6c6);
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
    .hint {
        margin: 0;
    }
    .share-picture {
        align-self: center;
        margin: 0;
    }
    /* the share sheet did not open: what became of the link, as ReadinessList says a problem */
    .problem {
        margin: 0;
        padding: 0.5rem 0.75rem;
        border-left: 3px solid var(--cds-support-warning, #f1c21b);
        font-size: 0.875rem;
    }
    .options-line {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 0.75rem;
        width: 100%;
        min-height: 2.75rem;
        padding: 0 0.875rem;
        border: 0;
        background: none;
        color: var(--cds-text-secondary, #c6c6c6);
        font: inherit;
        text-align: left;
        cursor: pointer;
    }
    .options-line:focus-visible {
        outline: 2px solid var(--cds-focus, #fff);
        outline-offset: -2px;
    }
    .options-line :global(.chevron) {
        flex: none;
        transition: transform 150ms ease;
    }
    .options-line :global(.chevron.turned) {
        transform: rotate(180deg);
    }
    .options-panel {
        display: flex;
        flex-direction: column;
        gap: 1rem;
        padding: 0.5rem 0.875rem 0;
    }
    .options-panel[hidden] {
        display: none;
    }
    @media (prefers-reduced-motion: reduce) {
        .options-line :global(.chevron) {
            transition: none;
        }
    }
</style>
