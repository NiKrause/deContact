<script>
    /**
     * @component Somebody opened an invitation link (#86). First what they came for: the
     * inviter's card. Then, gently, their own.
     *
     * 1. The card on its way (CardArriving.svelte): the shape of a card and one line that says
     *    which step it is at; a tap opens the steps. No form yet. If it takes long, the person
     *    may start on their own card meanwhile. A link that expired, or lost a part on its way,
     *    is said so here: the inviter is then asked as for any request.
     * 2. The card is here: it opens on the whole screen (CardViewer.svelte, the view then shows
     *    their name and photo, #87), and a moment later what can be done with it comes in under
     *    it, for somebody who never saw such a card: who sent it, "Send my contact details
     *    back" (the form), "Save to my contacts" (their card stays, nothing of ours goes to
     *    them) and "What is this?", a few sentences in place of the buttons. The same stands on
     *    the page once the card is closed.
     * 3. Their own card, in steps of at most four fields: email and name; a phone and profiles
     *    (#183); an address (#109), its country picked from a list (CountryPicker.svelte);
     *    then what the inviter will get, the terms, and the choice:
     *    "Save and share with Alice" or "Save only"; a link without a two-way exchange offers
     *    only "Save". Every step can be skipped, and "That's enough" goes straight to saving.
     *    A request of the inviter waits for that choice, and no request dialog appears here
     *    (p2p-operations.js openInvitationLink, exchanges.js).
     * 4. After saving, the start screen takes over: the passkey, then installing (SecureOffer).
     *
     * The link opened again where the person chose already (exchanges.js keeps the choice
     * until the token expires: a browser with their vault, or a second tab that took over
     * their temporary identity): no form and no card on the whole screen that asks for theirs,
     * but what was done, "To my contacts", and "Change what Alice gets", which opens the form
     * at its last step with their card, as before.
     *
     * A link of somebody whose card was in this address book before the link was opened (#263,
     * p2p-operations.js lookForInviters): "You already have Alice in your contacts" instead of
     * "was added", no card on the whole screen by itself and no form. That Alice has ours is
     * said where it is known; the way on is her card under Contacts, and, where it is not
     * known and the link allows it, "Send my contact details back" (the form at its last
     * step). Her phone hears once that the link was opened, so that her code closes.
     *
     * The link opened again under another identity (another browser, an app's own browser, or
     * a tab closed before a passkey kept the first one), or by somebody it was passed on to:
     * its mailbox says that it was taken (link-mail.js `taken`), and the inviter's app holds
     * our request (`quietIfTaken`, contact-messages.js). The page says that the invitation was accepted
     * already, where the address book of whoever took it is, and offers to go on here all the
     * same ("Continue here"): then the inviter is asked, and offered to merge.
     *
     * On a device without deContact all of this shows without a passkey (#97): a temporary
     * identity starts as the link opens (once the page is seen), and the inviter is asked at
     * once. Somebody who has a deContact passkey and chooses "Sign in" after that has used the
     * link's one-time token with the temporary identity: the inviter is then asked once, and
     * offered to merge the two (duplicates.js). Whoever starts on the form there reads first
     * that a passkey they have brings their contacts back ("Used deContact before?").
     */
    import { onDestroy, tick } from 'svelte'
    import { did, query } from '../../routes/router.js'
    import { connectedPeers, dbMyAddressBook, invitationDelivery, invitationTaken, invitationWithdrawn, invitersKnown, myAddressBook, networkState, orbitdb, selectedRowIds } from '../../stores.js'
    import {
        askEvenIfTaken,
        chooseExchange,
        continueTakenLink,
        earlierChoice,
        leaveInvitationLink,
        openInvitationLink,
        saveOwnCard,
        sendInvitationLinkRequest
    } from '#lib/network/p2p-operations.js'
    import { sha256 } from '../../utils/utils.js'
    import { MAX_ENTRIES, MAX_LENGTH, MESSENGERS, NETWORKS, entriesOf, handleHintKey, newEntry, profileLink, withEntries } from '#lib/card/entries.js'
    import { ownCardOf } from '#lib/card/own.js'
    import { session, startTemporary, temporaryAhead } from '#lib/identity/session.js'
    import { wantsSignIn, withSignIn } from '#lib/identity/temporary.js'
    import { InlineLoading } from 'carbon-components-svelte'
    import ContactPhoto from './ContactPhoto.svelte'
    import CardViewSwitch from './CardViewSwitch.svelte'
    import { cardView } from '#lib/card/card-view.js'
    import BusinessCard from './BusinessCard.svelte'
    import OpenElsewhere from './OpenElsewhere.svelte'
    import CardViewer from './CardViewer.svelte'
    import CardArriving from './CardArriving.svelte'
    import InAppBrowserHint from './InAppBrowserHint.svelte'
    import { browserLink, inAppBrowser } from '#lib/pwa/in-app-browser.js'
    import { isIos } from '#lib/pwa/install.js'
    import { STALL_AFTER_MS, onboardingSteps } from '#lib/network/onboarding-steps.js'
    import { saysPairwise } from '#lib/network/contact-address.js'
    import AcceptTerms from './AcceptTerms.svelte'
    import CountryPicker from './CountryPicker.svelte'
    import { termsAccepted } from '#lib/legal/accepted.js'
    import { _, t, language, readerLanguages } from '#lib/i18n/index.js'
    import { languageFor } from '#lib/card/languages.js'

    // #/onboarding/<the inviter's DID>?onBoardingToken=<their one-time token>&peer=<their device>[&k=<key>][&relay=<address>][&v=2]
    const inviter = ($did ?? '').trim()
    const onBoardingToken = new URLSearchParams($query ?? '').get('onBoardingToken') ?? undefined
    // the inviter's device: where our request goes (contact-protocol.js)
    const inviterPeer = new URLSearchParams($query ?? '').get('peer') ?? undefined
    // the link's key: its mailbox on the relay holds their card while their phone is offline (#163)
    const linkKey = new URLSearchParams($query ?? '').get('k') ?? undefined
    // the inviter's relay, when they run one: their device is reached through it (#234)
    const inviterRelay = new URLSearchParams($query ?? '').get('relay') ?? undefined
    // what the inviter's app can do: a DID per relationship (#273, contact-address.js)
    const inviterPairwise = saysPairwise($query)

    const NAME_FIELDS = ['email', 'firstName', 'lastName']
    const ADDRESS_FIELDS = ['street', 'postalCode', 'city', 'countryRegion']

    let card = $state(Object.fromEntries([...NAME_FIELDS, 'phone', ...ADDRESS_FIELDS].map((field) => [field, ''])))
    /** the profiles on the form (#183): a messenger or a network each, and the name or number there */
    let profiles = $state(/** @type {{ network: string, handle: string }[]} */ ([]))
    /** the networks to choose from: the messengers first, as many would rather give one than an email */
    const PROFILE_NETWORKS = [...MESSENGERS, ...NETWORKS.filter((network) => !MESSENGERS.includes(network))]
    const addProfile = () => {
        // a row added is the form begun: the inviter's card no longer opens over it by itself
        touched = true
        profiles.push({ network: PROFILE_NETWORKS.find((network) => !profiles.some((it) => it.network === network)) ?? PROFILE_NETWORKS[0], handle: '' })
    }
    const handleHint = (tr, network) => tr(handleHintKey(network))
    /** whether the link lets us share back, once it is checked (locally, against the DID) */
    let twoWay = $state(false)
    let linkChecked = $state(false)
    /** what the check of the link said (onboarding-steps.js): 'valid', or 'expired' or 'invalid', which the page says */
    let linkState = $state(/** @type {'valid' | 'expired' | 'invalid' | undefined} */ (undefined))
    let saving = $state(false)
    /** what went wrong, read in the language on screen @type {(() => string) | undefined} */
    let problem = $state()
    let requested = false
    let prefilled = false
    /** the person chose before, when this link was opened here earlier: 'share', 'only' or 'save', and whether our card went to the inviter */
    let earlier = $state(/** @type {{ choice: string, shared: boolean } | undefined} */ (undefined))
    /** "Change what Alice gets": the form after all */
    let changing = $state(false)

    // signed in from this link's page: a temporary identity of theirs may have taken it just before
    if (wantsSignIn($query)) askEvenIfTaken(inviter)
    const opening = openInvitationLink(inviter, onBoardingToken, inviterPeer, linkKey, inviterRelay, { pairwise: inviterPairwise }).then((link) => {
        twoWay = link.twoWay
        linkState = link.problem ?? 'valid'
        linkChecked = true
    })
    // leaving without a choice: a request of the inviter is asked for in the dialog
    onDestroy(() => leaveInvitationLink(inviter))

    // ask the inviter once our book is open and a peer is there; resent until answered
    $effect(() => {
        if (requested || !$dbMyAddressBook?.address || $connectedPeers < 1) return
        requested = true
        opening
            .then(() => sendInvitationLinkRequest(inviter, onBoardingToken))
            .catch((error) => console.log('could not send the request of the invitation link:', error?.message))
    })

    /**
     * The person typed into the form: the inviter's card no longer opens on the whole screen by
     * itself, so as not to break into what they type. A focus alone does not count: on a
     * device without deContact the inviter is asked only once the form has the focus (#97), and
     * their card arrives a moment later.
     */
    let touched = $state(false)
    /** the inviter's card on the whole screen (CardViewer.svelte): by a tap, or by itself as it arrives */
    let viewerOpened = $state(false)
    let viewerClosed = $state(false)
    function closeViewer() {
        viewerOpened = false
        viewerClosed = true
    }
    /**
     * The person's own card, in steps (see above). The form shows once they ask for it ("Your
     * card for Alice", or "Fill in my card" while the inviter's is still on its way), or at
     * once, at its last step, when they already have a card: it is shown to be checked.
     */
    const STEPS = /** @type {const} */ (['name', 'contact', 'address', 'save'])
    let formOpen = $state(false)
    /** @type {typeof STEPS[number]} */
    let step = $state('name')
    const stepIndex = $derived(STEPS.indexOf(step))
    /** @type {HTMLElement | undefined} */
    let panel = $state()
    /** to a step: its first field gets the focus, the last step its title */
    async function go(to, { byPerson = true } = {}) {
        // moving through the steps is being at the form: the inviter's card no longer opens over it
        if (byPerson) touched = true
        formOpen = true
        step = to
        await tick()
        const first = /** @type {HTMLElement | null | undefined} */ (panel?.querySelector(to === 'save' ? 'h4' : 'input, select'))
        first?.focus()
    }
    const next = () => go(STEPS[Math.min(stepIndex + 1, STEPS.length - 1)])
    const back = () => go(STEPS[Math.max(stepIndex - 1, 0)])
    /** "Your card for Alice": from the whole screen to the form */
    function toForm(close) {
        close()
        // a link somebody took before: asking for the card here is going on here (`taken`)
        if (taken) goOnHere()
        go(step, { byPerson: false })
    }

    /**
     * An app's own browser (in-app-browser.js) that keeps no vault: an address book that starts
     * here cannot be secured, and is not the one of the phone's browser. So the person hears
     * that first, with the way into the browser, and nothing of the link is used until they say
     * "Continue here": the one who opens it in the browser instead comes to the inviter once.
     */
    const inApp = inAppBrowser()
    let stayHere = $state(false)
    const askWhere = $derived(Boolean(inApp) && $temporaryAhead && !stayHere)
    /** a temporary identity starts, if one is to (#97) */
    function engage() {
        if ($temporaryAhead) startTemporary().catch((error) => console.error('the temporary identity did not start:', error))
    }
    // as the link opens: what the person came for is the inviter's card, and it is asked for at
    // once. Only on a page that is seen: a page loaded in the background, or for a preview of
    // the link, uses no one-time token
    $effect(() => {
        if (!$temporaryAhead || askWhere) return
        if (document.visibilityState === 'visible') return void engage()
        const whenSeen = () => document.visibilityState === 'visible' && engage()
        document.addEventListener('visibilitychange', whenSeen)
        return () => document.removeEventListener('visibilitychange', whenSeen)
    })
    /** the passkey screen instead (today's flow): the page opens this link again with a passkey first */
    function signIn() {
        history.replaceState(null, '', withSignIn(window.location.href))
        window.location.reload()
    }
    const temporary = $derived($temporaryAhead || Boolean($session?.temporary))
    /**
     * An iPhone or iPad: the app on the Home Screen keeps its address book apart from Safari's,
     * and the camera opens a link in Safari. Whoever has deContact there already sees the way
     * in with their passkey first, above the card on its way, with a sentence that says why.
     */
    const signInFirst = isIos()

    const me = $derived($orbitdb?.identity?.id)
    /** the inviter's card, once it arrived (our placeholder sits under its key until then) */
    const inviterCard = $derived(
        $myAddressBook?.find((it) => it.owner === inviter && !(it.firstName === 'invited' && it.lastName === inviter))
    )
    /** an address book that already has a card of ours: it is shown to be checked */
    const ownCard = $derived(ownCardOf($myAddressBook, me))
    // what the person chose before, once the identity is there (a tab that took over another's gets it then)
    $effect(() => {
        if (!me || earlier) return
        void opening.then(() => (earlier = earlierChoice(inviter, onBoardingToken)))
    })
    /**
     * Somebody else took the link (its mailbox says so): said before the form, unless the
     * person is at it already. The inviter is asked once they go on here.
     */
    const taken = $derived(Boolean($invitationTaken[inviter]) && !earlier && !touched)
    /** a link for a post that its inviter withdrew (#298): said before the form, which leads nowhere */
    const withdrawn = $derived(Boolean($invitationWithdrawn[inviter]) && !earlier)
    /** out of an app's own browser, with this link: where the address book of whoever took it may be */
    const takenElsewhere = inApp ? browserLink(window.location.href, inApp) : undefined
    function goOnHere() {
        touched = true
        void continueTakenLink(inviter).catch((error) => console.log('could not ask the inviter:', error?.message))
    }
    /** the link opened again after the person chose: what was done instead of the form */
    const done = $derived(Boolean(earlier && inviterCard && ownCard) && !changing)
    /** what was done, in a line @type {Record<string, string>} */
    const DONE_LINES = { share: 'onboarding.again.sharing', only: 'onboarding.again.only', save: 'onboarding.again.saved' }
    const doneLine = $derived(earlier?.choice === 'share' && earlier.shared ? 'onboarding.again.shared' : DONE_LINES[earlier?.choice ?? 'save'] ?? 'onboarding.again.saved')
    function change() {
        changing = true
        go('save')
    }
    const toContacts = () => (window.location.hash = '/contacts')
    /**
     * Somebody we had already when the link was opened (#263): `shared` says that our card
     * is with them, where that is known. Said in place of "was added", the card on the whole
     * screen and the form, until the person asks for the form ("Send my contact details back").
     */
    const again = $derived($invitersKnown[inviter])
    let giving = $state(false)
    const known = $derived(Boolean(again && inviterCard) && !done && !giving)
    /** their card under Contacts */
    function toInviter(close) {
        touched = true
        close?.()
        const id = inviterCard?.id ?? inviterCard?._id
        if (id) selectedRowIds.set([id])
        toContacts()
    }
    /** "Send my contact details back" to somebody we have: the form, at its last step with a card of ours */
    function give() {
        giving = true
        go(ownCard ? 'save' : step)
    }
    /** the inviter's whole name, for the sentence that says who sent the card */
    const inviterFullName = $derived(inviterCard ? [inviterCard.firstName, inviterCard.lastName].filter(Boolean).join(' ') || inviterCard.email || '' : '')
    /** "What is this?": a few sentences for somebody who never saw such a card, in place of the buttons */
    let explaining = $state(false)
    /**
     * "What is this?" and back: the focus goes along, to what took the place of the button
     * that had it (the block stands under the card on the whole screen and on the page).
     */
    async function explain(event, on) {
        const around = event.currentTarget.closest('.your-turn, .on-card')
        explaining = on
        await tick()
        around?.querySelector(on ? '.what' : '.ask-what')?.focus()
    }
    /** keeping their card without giving ours: the choice is being noted */
    let keeping = $state(false)
    /**
     * "Save to my contacts": their card is in this address book already; this is the choice
     * not to give ours ('only' declines the invitation a two-way link brings, as "Save only"
     * does at the end of the form), and the way to their page under Contacts. No card of our
     * own is needed for it.
     */
    async function keep(close) {
        if (keeping) return
        keeping = true
        touched = true
        try {
            await chooseExchange(inviter, twoWay ? 'only' : 'save')
        } catch (error) {
            console.log('could not note the choice to keep their card only:', error?.message)
        }
        close?.()
        const id = inviterCard?.id ?? inviterCard?._id
        if (id) selectedRowIds.set([id])
        toContacts()
    }
    /**
     * The inviter's card on the whole screen. Not by itself once the exchange is done, as its
     * button asks for the person's card; nor for somebody we have, whose card is no news:
     * whether we have them is known once the link is checked.
     */
    const viewing = $derived(Boolean(inviterCard) && (viewerOpened || (linkChecked && !again && !touched && !viewerClosed && !done && !taken)))
    /** the inviter's first name once their card is here; until then nobody's: the DID is no name (#110) */
    const inviterName = $derived(inviterCard?.firstName || inviterCard?.lastName || inviterCard?.email || '')
    /**
     * The language their card shows in (card/languages.js): the reader's where the card has
     * it, else its default, until a language button of the whole-screen view chooses another.
     */
    let chosenLanguage = $state(/** @type {string | undefined} */ (undefined))
    const inviterLanguage = $derived(chosenLanguage ?? (inviterCard ? languageFor(entriesOf(inviterCard), readerLanguages({ current: $language })) : ''))
    /**
     * How far the request for the inviter's card got, under "on its way" (#86): a wait of a
     * minute says why, instead of a spinner alone.
     */
    const reach = $derived.by(() => {
        if (!me || !$networkState.started) return { key: 'onboarding.net.connecting' }
        if ($networkState.relays === 0) return { key: 'onboarding.net.noRelay' }
        const delivery = $invitationDelivery[inviter]
        if (!delivery) return { key: 'onboarding.net.asking', values: { count: $networkState.relays } }
        // a link that expired: the request is one the inviter answers themselves
        const asked = linkState === 'expired' || linkState === 'invalid'
        if (delivery.delivered) return { key: asked ? 'onboarding.net.asked' : 'onboarding.net.delivered' }
        return { key: asked ? 'onboarding.net.noAnswerAsked' : 'onboarding.net.noAnswer', values: { count: delivery.tries } }
    })

    /**
     * The steps the inviter's card takes (onboarding-steps.js, CardArriving.svelte), and
     * whether the one it is at has not moved on for STALL_AFTER_MS: then a hint for it shows,
     * with the relay search. Not while the identity waits for the page to be seen.
     */
    const steps = $derived(onboardingSteps({
        link: linkState,
        me,
        started: $networkState.started,
        relays: $networkState.relays,
        delivered: $invitationDelivery[inviter]?.delivered,
        cardArrived: Boolean(inviterCard)
    }))
    const stuck = $derived(steps.stuck)
    let stalled = $state(false)
    let stuckSince = $state(Date.now())
    $effect(() => {
        const waitingAt = stuck
        stalled = false
        stuckSince = Date.now()
        if (!waitingAt || (waitingAt === 'identity' && $temporaryAhead)) return
        const timer = setTimeout(() => (stalled = true), STALL_AFTER_MS)
        return () => clearTimeout(timer)
    })
    /** what is being done after a click on save: shown while it lasts @type {'share' | 'only' | 'save' | undefined} */
    let savingAs = $state()
    // a name, an email, a phone number or a profile: any one of them is a card (#183)
    const filledIn = $derived([...NAME_FIELDS, 'phone'].some((field) => card[field].trim() !== '') || profiles.some((profile) => profile.handle.trim() !== ''))
    const canSave = $derived(linkChecked && filledIn && Boolean(me && $dbMyAddressBook?.address) && !saving && $termsAccepted)

    $effect(() => {
        if (prefilled || !ownCard) return
        prefilled = true
        // the first entry of each kind (#109): the form shows those
        const entries = entriesOf(ownCard)
        card.firstName = entries.firstName
        card.lastName = entries.lastName
        card.email = entries.emails[0]?.value ?? ''
        card.phone = entries.phones[0]?.value ?? ''
        for (const field of ADDRESS_FIELDS) card[field] = entries.addresses[0]?.[field] ?? ''
        // a card of an older version had our DID as its last name: never show or send that
        if (card.lastName === me) card.lastName = ''
        profiles = entries.social.map((profile) => ({ ...profile }))
        // a card of our own is there to be checked, not typed again: the last step
        if (!touched) {
            formOpen = true
            step = 'save'
        }
    })

    /** what the form holds, trimmed */
    const typed = () => Object.fromEntries(Object.entries(card).map(([field, value]) => [field, value.trim()]))
    /** our card as the inviter will get it, for the last step; nothing typed yet: none */
    const preview = $derived(filledIn ? withEntries({ ...cardWith(ownCard, typed()), owner: me ?? 'did:preview' }) : undefined)

    /**
     * Our card with what the form shows: the name, the first phone, email and address
     * (#109), and the profiles, all of them (#183). A field emptied takes its entry off; the
     * other phones, emails and addresses of a card we already have stay as they are.
     */
    function cardWith(ours, fields) {
        const entries = entriesOf(ours ?? {})
        /** the first entry of `kind` as typed, the rest as they were */
        const first = (kind, typed) => {
            const [old, ...rest] = entries[kind]
            return typed ? [{ ...newEntry(kind, 0), ...old, ...typed }, ...rest] : rest
        }
        const address = Object.fromEntries(ADDRESS_FIELDS.map((field) => [field, fields[field]]))
        return {
            ...ours,
            ...entries,
            firstName: fields.firstName,
            lastName: fields.lastName,
            phones: first('phones', fields.phone ? { value: fields.phone } : undefined),
            emails: first('emails', fields.email ? { value: fields.email } : undefined),
            addresses: first('addresses', ADDRESS_FIELDS.some((field) => address[field]) ? address : undefined),
            social: profiles.map((profile) => ({ network: profile.network, handle: profile.handle.trim() })).filter((profile) => profile.handle !== '')
        }
    }

    /** @param {'share' | 'only' | 'save'} choice */
    async function save(choice) {
        saving = true
        savingAs = choice
        problem = undefined
        try {
            const next = withEntries({ ...cardWith(ownCard, typed()), owner: me, own: true, sharedAddress: $dbMyAddressBook.address })
            delete next.id
            next._id = ownCard?._id ?? (await sha256(JSON.stringify(next)))
            await saveOwnCard(next)
            await chooseExchange(inviter, choice)
            window.location.hash = '/'
            // the start screen from its top: what comes next (the passkey) is offered there
            window.scrollTo(0, 0)
        } catch (error) {
            console.error('could not save the card:', error)
            problem = () => t('onboarding.problem')
        } finally {
            saving = false
            savingAs = undefined
        }
    }
</script>

<div class="content onboarding" data-testid="onboarding">
    {#if askWhere}
        <InAppBrowserHint where={inApp} href={window.location.href} oncontinue={() => (stayHere = true)} />
    {:else}
    {#if temporary && signInFirst && !done}
        <div class="sign-in-first" data-testid="sign-in-first">
            <p>{$_('secure.signInHere')}</p>
            <button type="button" class="bx--btn bx--btn--tertiary bx--btn--sm" data-testid="sign-in-instead" onclick={signIn}>{$_('secure.signInWithPasskey')}</button>
        </div>
    {/if}
    {#if inviterCard}
        <!-- the line who was added, and either their business card or their photo (card-view.js) -->
        {#if formOpen && !done && !known}
            <!-- beside the person's own card: theirs small, a tap away, so the step's fields have the screen -->
            <div class="inviter beside">
                <button type="button" class="business-card" onclick={() => (viewerOpened = true)} aria-label={$_('viewer.open', { name: inviterName || $_('onboarding.inviter') })} data-testid="inviter-business-card">
                    <BusinessCard card={inviterCard} language={inviterLanguage} size="small" testid="inviter-business-card-image" />
                </button>
                <h3 data-testid="inviter-card">
                    {$_(again ? 'onboarding.known.title' : 'onboarding.added', { name: inviterFullName || $_('onboarding.inviter') })}
                </h3>
            </div>
        {:else}
            <div class="inviter">
                {#if $cardView === 'profile'}
                    <ContactPhoto photo={inviterCard.photo} size={96} testid="inviter-photo" />
                {/if}
                <h3 data-testid="inviter-card">
                    {$_(again ? 'onboarding.known.title' : 'onboarding.added', { name: inviterFullName || $_('onboarding.inviter') })}
                </h3>
                <CardViewSwitch />
            </div>
            {#if $cardView === 'card'}
                <!-- their business card (docs/business-card-templates.md); a tap: the whole screen -->
                <button type="button" class="business-card" onclick={() => (viewerOpened = true)} aria-label={$_('viewer.open', { name: inviterName || $_('onboarding.inviter') })} data-testid="inviter-business-card">
                    <BusinessCard card={inviterCard} language={inviterLanguage} testid="inviter-business-card-image" />
                </button>
            {/if}
        {/if}
    {:else}
        <!-- until their card is here, their name is not known: the line says whose card it is, without the DID -->
        <CardArriving steps={steps.steps} {stuck} problem={steps.problem} {stalled} {stuckSince} {reach} />
    {/if}

    {#if withdrawn}
        <!-- a link for a post its inviter withdrew (#298): nothing goes to them from here -->
        <div class="done" data-testid="onboarding-withdrawn">
            <h4>{$_('onboarding.withdrawn.title')}</h4>
            <p>{inviterName ? $_('onboarding.withdrawn.text', { name: inviterName }) : $_('onboarding.withdrawn.textNameless')}</p>
        </div>
    {:else if taken}
        <!-- the link taken under another identity, or by somebody else: where that address book is, or go on here -->
        <div class="done" data-testid="onboarding-taken">
            <h4>{$_('onboarding.taken.title')}</h4>
            <p>{inviterName ? $_('onboarding.taken.you', { name: inviterName }) : $_('onboarding.taken.youNameless')}</p>
            {#if takenElsewhere}
                <a class="bx--btn bx--btn--tertiary" href={takenElsewhere} data-testid="onboarding-taken-browser">
                    {inApp?.platform === 'ios' ? $_('inApp.open', { browser: 'Safari' }) : $_('inApp.openBrowser')}
                </a>
            {/if}
            <p>{inviterName ? $_('onboarding.taken.again', { name: inviterName }) : $_('onboarding.taken.againNameless')}</p>
            <button type="button" class="bx--btn bx--btn--primary" onclick={goOnHere} data-testid="onboarding-taken-continue">{$_('onboarding.taken.continue')}</button>
        </div>
    {:else if done}
        <!-- the link again, after the person chose: what was done, and the way on -->
        <div class="done" data-testid="onboarding-done" data-choice={earlier?.choice}>
            <h4>{$_('onboarding.again.title')}</h4>
            <p role="status" data-testid="onboarding-done-line">{$_(doneLine, { name: inviterName || $_('onboarding.inviter') })}</p>
            <div class="buttons">
                <button type="button" class="bx--btn bx--btn--primary" onclick={toContacts} data-testid="onboarding-to-contacts">{$_('onboarding.again.contacts')}</button>
                {#if twoWay}
                    <button type="button" class="bx--btn bx--btn--ghost" onclick={change} data-testid="onboarding-change">{$_('onboarding.again.change', { name: inviterName || $_('onboarding.inviter') })}</button>
                {/if}
            </div>
        </div>
    {:else if known}
        <!-- somebody we had already (#263): whether they have ours, and the way on -->
        <div class="done" data-testid="onboarding-known" data-shared={again.shared}>
            {#if again.shared}
                <p role="status" data-testid="onboarding-known-line">{$_('onboarding.known.shared', { name: inviterName || $_('onboarding.inviter') })}</p>
            {:else if twoWay}
                <!-- whether they have ours is not always known here: sending it again does no harm -->
                <p role="status" data-testid="onboarding-known-line">{$_('onboarding.known.mayGive', { name: inviterName || $_('onboarding.inviter') })}</p>
            {/if}
            <div class="buttons">
                <button type="button" class="bx--btn bx--btn--primary" onclick={() => toInviter()} data-testid="onboarding-to-inviter">{inviterName ? $_('onboarding.known.open', { name: inviterName }) : $_('exchangeDone.open')}</button>
                {#if twoWay && !again.shared}
                    <button type="button" class="bx--btn bx--btn--tertiary" onclick={give} data-testid="onboarding-give">{$_('onboarding.giveBack')}</button>
                {/if}
            </div>
        </div>
    {:else if formOpen}
    {#if temporary && !signInFirst && step === 'name'}
        <!-- before everything is filled in again (#263): a passkey they have brings their contacts back -->
        <div class="sign-in-first used-before" data-testid="onboarding-used-before">
            <p>{$_('onboarding.usedBefore')}</p>
            <button type="button" class="bx--btn bx--btn--tertiary bx--btn--sm" data-testid="sign-in-instead" onclick={signIn}>{$_('secure.signIn')}</button>
        </div>
    {/if}
    <form class="card" aria-labelledby="onboarding-step-title" onsubmit={(event) => { event.preventDefault(); if (step !== 'save') next() }} oninput={() => (touched = true)} data-testid="onboarding-form" data-step={step}>
        <!-- where the person is, and the way to any step -->
        <ol class="progress" aria-label={$_('onboarding.wizard.steps')}>
            {#each STEPS as id, i (id)}
                <li>
                    <button type="button" class:current={id === step} class:done={i < stepIndex} aria-current={id === step ? 'step' : undefined}
                            onclick={() => go(id)} data-testid="onboarding-to-{id}">
                        <span class="number" aria-hidden="true">{i + 1}</span>
                        <span class="short">{$_(`onboarding.wizard.${id}.short`)}</span>
                    </button>
                </li>
            {/each}
        </ol>

        {#key step}
        <div class="panel" bind:this={panel} data-testid="onboarding-panel">
        {#if step === 'name'}
            <h4 id="onboarding-step-title">{$_('onboarding.wizard.name.title')}</h4>
            <p class="lead">{$_('onboarding.wizard.name.lead')}</p>
            <label class="bx--label" for="onboarding-email">{$_('onboarding.email')}</label>
            <input id="onboarding-email" class="bx--text-input" type="email" autocomplete="email" placeholder={$_('onboarding.emailPlaceholder')} bind:value={card.email} />
            <div class="names">
                <div>
                    <label class="bx--label" for="onboarding-first">{$_('onboarding.firstName')}</label>
                    <input id="onboarding-first" class="bx--text-input" autocomplete="given-name" placeholder={$_('onboarding.firstNamePlaceholder')} bind:value={card.firstName} />
                </div>
                <div>
                    <label class="bx--label" for="onboarding-last">{$_('onboarding.lastName')}</label>
                    <input id="onboarding-last" class="bx--text-input" autocomplete="family-name" placeholder={$_('onboarding.lastNamePlaceholder')} bind:value={card.lastName} />
                </div>
            </div>
        {:else if step === 'contact'}
            <h4 id="onboarding-step-title">{$_('onboarding.wizard.contact.title')}</h4>
            <p class="lead">{$_('onboarding.wizard.contact.lead')}</p>
            <label class="bx--label" for="onboarding-phone">{$_('onboarding.phone')}</label>
            <input id="onboarding-phone" class="bx--text-input" type="tel" inputmode="tel" autocomplete="tel" placeholder={$_('onboarding.phonePlaceholder')} bind:value={card.phone} />
            {#each profiles as profile, i (i)}
                <!-- a messenger or a network, and the name or number there (#183) -->
                <div class="profile" data-testid="onboarding-profile">
                    <div>
                        <label class="bx--label" for="onboarding-network-{i}">{$_('form.networkOf', { n: i + 1 })}</label>
                        <select id="onboarding-network-{i}" class="bx--select-input" bind:value={profile.network}>
                            {#each PROFILE_NETWORKS as network (network)}<option value={network}>{$_(`card.networks.${network}`)}</option>{/each}
                        </select>
                    </div>
                    <div>
                        <label class="bx--label" for="onboarding-handle-{i}">{$_('form.entryOf.profile', { n: i + 1 })}</label>
                        <input id="onboarding-handle-{i}" class="bx--text-input" autocomplete="off" autocapitalize="none" maxlength={MAX_LENGTH.handle} placeholder={handleHint($_, profile.network)} bind:value={profile.handle} />
                    </div>
                    <button type="button" class="bx--btn bx--btn--ghost bx--btn--sm remove" onclick={() => profiles.splice(i, 1)}>{$_('form.removeEntry.profile', { n: i + 1 })}</button>
                    {#if profile.handle.trim() !== '' && profile.network !== 'other' && !profileLink({ network: profile.network, handle: profile.handle })}
                        <p class="hint" role="status">{$_('form.notALink', { network: $_(`card.networks.${profile.network}`) })}</p>
                    {/if}
                </div>
            {/each}
            <!-- a profile may be added several times (#183): one at a time -->
            {#if profiles.length < MAX_ENTRIES}
                <div class="more">
                    <button type="button" class="bx--btn bx--btn--ghost bx--btn--sm" onclick={addProfile}>{$_('form.more.profile')}</button>
                </div>
            {/if}
        {:else if step === 'address'}
            <h4 id="onboarding-step-title">{$_('onboarding.wizard.address.title')}</h4>
            <p class="lead">{$_('onboarding.wizard.address.lead')}</p>
            <div class="names">
                <div>
                    <label class="bx--label" for="onboarding-street">{$_('onboarding.street')}</label>
                    <input id="onboarding-street" class="bx--text-input" autocomplete="street-address" placeholder={$_('onboarding.streetPlaceholder')} bind:value={card.street} />
                </div>
                <div>
                    <label class="bx--label" for="onboarding-zip">{$_('onboarding.zipCode')}</label>
                    <input id="onboarding-zip" class="bx--text-input" autocomplete="postal-code" placeholder={$_('onboarding.zipCodePlaceholder')} bind:value={card.postalCode} />
                </div>
            </div>
            <div class="names">
                <div>
                    <label class="bx--label" for="onboarding-city">{$_('onboarding.city')}</label>
                    <input id="onboarding-city" class="bx--text-input" autocomplete="address-level2" placeholder={$_('onboarding.cityPlaceholder')} bind:value={card.city} />
                </div>
                <div>
                    <!-- picked from a list: the card keeps its code (card/countries.js) -->
                    <CountryPicker id="onboarding-country" labelText={$_('onboarding.country')} autocomplete="country-name" placeholder={$_('onboarding.countryPlaceholder')} bind:value={card.countryRegion} />
                </div>
            </div>
        {:else}
            <h4 id="onboarding-step-title" tabindex="-1">{inviterName ? $_('viewer.yourCardFor', { name: inviterName }) : $_('viewer.yourCard')}</h4>
            {#if preview}
                <p class="lead">{$_('onboarding.wizard.save.lead')}</p>
                <div class="preview"><BusinessCard card={preview} testid="onboarding-preview" /></div>
            {:else}
                <p class="lead" role="status" data-testid="onboarding-nothing-yet">{$_('onboarding.wizard.save.nothingYet')}</p>
            {/if}
            <!-- the terms of use, before the card is saved (lib/legal/) -->
            <AcceptTerms testid="onboarding-accept-terms" />
            {#if linkChecked}
                <div class="buttons">
                    {#if twoWay}
                        <button type="button" class="bx--btn bx--btn--primary" disabled={!canSave} onclick={() => save('share')}>
                            {inviterName ? $_('onboarding.saveAndShare', { name: inviterName }) : $_('onboarding.saveAndShareNameless')}
                        </button>
                        <button type="button" class="bx--btn bx--btn--secondary" disabled={!canSave} onclick={() => save('only')}>{$_('onboarding.saveOnly')}</button>
                    {:else}
                        <button type="button" class="bx--btn bx--btn--primary" disabled={!canSave} onclick={() => save('save')}>{$_('onboarding.save')}</button>
                    {/if}
                </div>
            {/if}
            {#if savingAs}
                <div class="saving" role="status" data-testid="onboarding-saving">
                    <InlineLoading description={$_(savingAs === 'share' ? 'onboarding.savingAndSharing' : 'onboarding.saving')} />
                </div>
            {/if}
            {#if problem}<p class="problem" role="alert">{problem()}</p>{/if}
        {/if}
        </div>
        {/key}

        <!-- on: the next step; enough: straight to saving; back -->
        <div class="buttons way">
            {#if step !== 'save'}
                <button type="submit" class="bx--btn bx--btn--primary" data-testid="onboarding-next">{$_('onboarding.wizard.next')}</button>
                {#if filledIn && step !== 'address'}
                    <button type="button" class="bx--btn bx--btn--tertiary" onclick={() => go('save')} data-testid="onboarding-enough">{$_('onboarding.wizard.enough')}</button>
                {/if}
            {/if}
            {#if stepIndex > 0}
                <button type="button" class="bx--btn bx--btn--ghost" onclick={back} data-testid="onboarding-back">{$_('onboarding.wizard.back')}</button>
            {/if}
        </div>
    </form>
    {:else}
        <!-- their own card: asked for gently, once they want to; meanwhile, when the inviter's takes long -->
        <div class="your-turn" data-testid="onboarding-your-turn">
            {#if inviterCard}
                {@render wayOn(() => go(step, { byPerson: false }), 'onboarding')}
            {:else}
                <p>{$_('onboarding.wizard.meanwhile')}</p>
                <button type="button" class="bx--btn bx--btn--tertiary" onclick={() => go(step, { byPerson: false })} data-testid="onboarding-start-form">{$_('onboarding.wizard.fillMine')}</button>
            {/if}
        </div>
    {/if}

    {#if temporary && !signInFirst && !done && !(formOpen && step === 'name' && !taken)}
        <button type="button" class="bx--btn bx--btn--ghost bx--btn--sm sign-in" data-testid="sign-in-instead" onclick={signIn}>{$_('secure.signIn')}</button>
    {/if}
    {#if temporary && !done}
        <!-- a phone's camera opens the invitation in the inviter's instance: a passkey of the shared domain signs in here; this is the way for a browser without it -->
        <OpenElsewhere hash={window.location.hash} />
    {/if}
    {/if}
</div>

{#if viewing && inviterCard}
    <!-- opened by itself as the card arrives: no full screen over the form (CardViewer `tapped`) -->
    <CardViewer card={inviterCard} bind:language={() => inviterLanguage, (tag) => (chosenLanguage = tag)} onclose={closeViewer} tapped={viewerOpened}>
        {#snippet cta(close)}
            {#if done}
                <button type="button" class="bx--btn bx--btn--primary" onclick={toContacts} data-testid="card-viewer-next">{$_('onboarding.again.contacts')}</button>
            {:else if known}
                <button type="button" class="bx--btn bx--btn--primary" onclick={() => toInviter(close)} data-testid="card-viewer-next">{inviterName ? $_('onboarding.known.open', { name: inviterName }) : $_('exchangeDone.open')}</button>
            {:else}
                <div class="on-card">{@render wayOn(() => toForm(close), 'card-viewer', close)}</div>
            {/if}
        {/snippet}
    </CardViewer>
{/if}

<!-- What can be done with the card that arrived, under it on the whole screen and on the page:
     who sent it, the two ways on, and "What is this?". `toForm`: to the person's own card;
     `prefix`: of the test ids ('card-viewer' on the whole screen, 'onboarding' on the page);
     `close`: closes the whole-screen view before the address book opens -->
{#snippet wayOn(toForm, prefix, close)}
    {@const next = prefix === 'card-viewer' ? 'card-viewer-next' : 'onboarding-start-form'}
    {#if explaining}
        <div class="what" role="region" tabindex="-1" aria-labelledby="{prefix}-what-title" data-testid="{prefix}-what">
            <h4 id="{prefix}-what-title">{$_('onboarding.what.title')}</h4>
            <p>{inviterFullName ? $_('onboarding.what.card', { name: inviterFullName }) : $_('onboarding.what.cardNameless')}</p>
            <p>{$_('onboarding.what.updates')}</p>
            {#if twoWay}<p>{inviterName ? $_('onboarding.what.back', { name: inviterName }) : $_('onboarding.what.backNameless')}</p>{/if}
            <button type="button" class="bx--btn bx--btn--secondary bx--btn--sm" onclick={(event) => explain(event, false)} data-testid="{prefix}-what-close">{$_('onboarding.what.close')}</button>
        </div>
    {/if}
    <!-- while the sentences are read, the choices are away: gone on the page, and on the whole
         screen only out of sight, so that the card above them keeps its size -->
    <div class="choices" class:away={explaining} inert={explaining}>
        <p class="sent" data-testid="{prefix}-sent">{inviterFullName ? $_('onboarding.sent', { name: inviterFullName }) : $_('onboarding.sentNameless')}</p>
        <div class="ways">
            {#if twoWay}
                <button type="button" class="bx--btn bx--btn--primary" onclick={toForm} data-testid={next}>{$_('onboarding.giveBack')}</button>
                <button type="button" class="bx--btn bx--btn--tertiary keep" disabled={keeping} onclick={() => keep(close)} data-testid="{prefix}-keep">{$_('onboarding.keep')}</button>
            {:else}
                <!-- a link that asks for nothing back: keeping their card is the way on, a card of one's own the other -->
                <button type="button" class="bx--btn bx--btn--primary" disabled={keeping} onclick={() => keep(close)} data-testid="{prefix}-keep">{$_('onboarding.keep')}</button>
                <button type="button" class="bx--btn bx--btn--tertiary keep" onclick={toForm} data-testid={next}>{$_('onboarding.wizard.fillMine')}</button>
            {/if}
        </div>
        <button type="button" class="ask-what" onclick={(event) => explain(event, true)} data-testid="{prefix}-what-ask">{$_('onboarding.what.ask')}</button>
    </div>
{/snippet}

<style>
    /* below Carbon's fixed header, 3rem tall: the line about the inviter's card comes first */
    .onboarding {
        margin: 4.5rem 3rem 3rem;
        max-width: 40rem;
        display: flex;
        flex-direction: column;
        gap: 1rem;
    }
    /* a phone: the page has no side margin there (+page.svelte), the form keeps 16 px */
    @media (max-width: 41.98rem) {
        .onboarding {
            margin: 4rem 0 1rem;
            padding-inline: 1rem;
        }
    }
    .business-card {
        align-self: flex-start;
        width: 100%;
        max-width: 34rem;
        padding: 0;
        border: 0;
        background: none;
        cursor: zoom-in;
    }
    .inviter {
        display: flex;
        align-items: center;
        gap: 1rem;
        animation: arrive 500ms cubic-bezier(0.2, 0.8, 0.2, 1);
    }
    .business-card {
        animation: arrive 500ms cubic-bezier(0.2, 0.8, 0.2, 1);
    }
    @keyframes arrive {
        from {
            opacity: 0;
            transform: translateY(0.5rem) scale(0.98);
        }
    }
    /* beside the form: their card small, the line about it in the size of text */
    .inviter.beside .business-card {
        flex: none;
        width: auto;
        max-width: 40%;
    }
    .inviter.beside .business-card :global(img) {
        max-width: 100%;
        height: auto;
    }
    .inviter.beside h3 {
        font-size: 1rem;
        line-height: 1.4;
        color: var(--cds-text-secondary);
    }
    /* their own card, asked for: a quiet panel under the inviter's; the same for what was done */
    .your-turn,
    .done {
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        gap: 0.75rem;
        padding: 1rem;
        background: var(--cds-layer-01, var(--cds-ui-01, #f4f4f4));
    }
    /* the steps of the form: numbers in a row, the one the person is at with its name */
    .progress {
        display: flex;
        gap: 0.25rem;
        margin: 0 0 0.5rem;
        padding: 0;
        list-style: none;
    }
    .progress li {
        flex: 0 1 auto;
        min-width: 0;
    }
    .progress button {
        display: flex;
        align-items: center;
        gap: 0.375rem;
        min-height: 2.75rem;
        padding: 0 0.5rem 0 0;
        border: 0;
        background: none;
        color: var(--cds-text-secondary);
        font-size: 0.875rem;
        cursor: pointer;
    }
    .progress .number {
        flex: none;
        display: grid;
        place-items: center;
        width: 1.75rem;
        height: 1.75rem;
        border: 1px solid currentColor;
        border-radius: 50%;
        transition:
            background-color 200ms ease,
            color 200ms ease;
    }
    .progress button.done .number {
        border-color: var(--cds-support-success, #24a148);
        background: var(--cds-support-success, #24a148);
        color: #fff;
    }
    .progress button.current {
        color: var(--cds-text-primary);
        font-weight: 600;
    }
    .progress button.current .number {
        border-color: var(--cds-interactive-01, #0f62fe);
        background: var(--cds-interactive-01, #0f62fe);
        color: #fff;
    }
    .progress button:focus-visible {
        outline: 2px solid var(--cds-focus, #0f62fe);
        outline-offset: 2px;
    }
    /* a phone: only the step the person is at says its name; the others keep theirs for a screen reader */
    @media (max-width: 41.98rem) {
        .progress button:not(.current) .short {
            position: absolute;
            width: 1px;
            height: 1px;
            overflow: hidden;
            clip-path: inset(50%);
            white-space: nowrap;
        }
    }
    /* a step coming in */
    .panel {
        display: flex;
        flex-direction: column;
        gap: 0.5rem;
        animation: step-in 260ms cubic-bezier(0.2, 0.8, 0.2, 1);
    }
    .panel h4:focus {
        outline: none;
    }
    .lead {
        color: var(--cds-text-secondary);
        margin-bottom: 0.5rem;
    }
    .preview {
        max-width: 26rem;
    }
    @keyframes step-in {
        from {
            opacity: 0;
            transform: translateX(1rem);
        }
    }
    @media (prefers-reduced-motion: reduce) {
        .inviter,
        .business-card,
        .panel {
            animation: none;
        }
    }
    /* the switch at the end of the line */
    .inviter h3 {
        flex: 1 1 auto;
        min-width: 0;
    }
    .card {
        display: flex;
        flex-direction: column;
        gap: 0.5rem;
    }
    .names {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(12rem, 1fr));
        gap: 0.5rem 1rem;
    }
    .sign-in {
        align-self: flex-start;
    }
    /* on an iPhone: first, in a line of its own */
    .sign-in-first {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 0.5rem 1rem;
        padding: 0.75rem 1rem;
        border-left: 3px solid var(--cds-interactive-01);
        background: var(--cds-ui-01);
    }
    .sign-in-first p {
        flex: 1 1 14rem;
        font-size: 0.875rem;
    }
    /* its button asks a whole question: on a narrow phone it breaks rather than widen the page */
    .used-before button {
        max-width: 100%;
        height: auto;
        min-height: 2rem;
        padding-block: 0.375rem;
        white-space: normal;
        text-align: left;
    }
    .more {
        display: flex;
        flex-wrap: wrap;
        gap: 0.5rem;
    }
    /* a profile: its network, the name there, and the button that takes it off again */
    .profile {
        display: grid;
        grid-template-columns: minmax(8rem, 12rem) 1fr;
        gap: 0.25rem 1rem;
        align-items: end;
    }
    .profile .remove,
    .profile .hint {
        grid-column: 1 / -1;
        justify-self: start;
    }
    .profile .hint {
        color: var(--cds-text-secondary);
        font-size: 0.75rem;
    }
    .buttons {
        display: flex;
        flex-wrap: wrap;
        gap: 0.5rem;
        margin-top: 1rem;
    }
    .done .buttons {
        margin-top: 0;
    }
    .done h4 {
        font-size: 1.25rem;
    }
    .problem {
        color: #fa4d56;
    }
    /* what can be done with their card: a sentence, the two ways on, "What is this?" */
    /* the choices are no box of their own: they stand in the block around them */
    .choices {
        display: contents;
    }
    .choices.away {
        display: none;
    }
    .sent {
        margin: 0;
        font-size: 1rem;
        line-height: 1.4;
    }
    .ways {
        display: flex;
        flex-wrap: wrap;
        gap: 0.5rem;
    }
    .ways :global(.bx--btn) {
        max-width: none;
        min-height: 3rem;
        padding-inline: 1rem;
        justify-content: center;
        text-align: center;
    }
    .ask-what {
        align-self: flex-start;
        min-height: 2.75rem;
        padding: 0 0.25rem;
        border: 0;
        background: none;
        color: var(--cds-link-primary, #0f62fe);
        font: inherit;
        font-size: 0.875rem;
        text-decoration: underline;
        cursor: pointer;
    }
    .what {
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        gap: 0.5rem;
        max-width: 32rem;
    }
    .what h4,
    .what p {
        margin: 0;
    }
    .what:focus {
        outline: none;
    }
    .what p {
        font-size: 0.875rem;
        line-height: 1.45;
    }
    .what :global(.bx--btn) {
        margin-top: 0.5rem;
    }
    /* under the card on the whole screen: on its dark ground, in the middle, and taking taps
       (the row around it takes none, CardViewer.svelte) */
    .on-card {
        position: relative;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 0.5rem;
        width: min(100%, 26rem);
        color: #fff;
        text-align: center;
        pointer-events: auto;
    }
    .on-card .sent {
        text-shadow: 0 1px 2px rgba(0, 0, 0, 0.6);
    }
    .on-card .ways {
        flex-direction: column;
        align-self: stretch;
    }
    .on-card .ways :global(.bx--btn) {
        width: 100%;
    }
    .on-card .keep {
        border-color: #fff;
        color: #fff;
        background: rgba(11, 11, 12, 0.6);
    }
    .on-card .keep:hover,
    .on-card .keep:focus {
        background: #fff;
        color: #161616;
    }
    .on-card .ask-what {
        align-self: center;
        color: #fff;
    }
    .on-card .choices.away {
        display: contents;
        visibility: hidden;
    }
    /* over the choices and, on a small screen, over the lower part of the card: the card
       keeps its size, and the sentences have the room they need */
    .on-card .what {
        position: absolute;
        left: 0;
        right: 0;
        bottom: 0;
        z-index: 1;
        max-height: calc(100dvh - 6rem);
        overflow-y: auto;
        align-items: flex-start;
        padding: 1rem;
        box-shadow: 0 0.5rem 2rem rgba(0, 0, 0, 0.6);
        border-radius: 0.5rem;
        background: rgba(38, 38, 38, 0.96);
        text-align: left;
    }
    .on-card .what h4 {
        color: #fff;
        font-size: 1rem;
        font-weight: 600;
        line-height: 1.3;
    }
    .on-card .what p {
        color: #f4f4f4;
    }
</style>
