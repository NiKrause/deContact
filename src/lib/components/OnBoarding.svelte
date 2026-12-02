<script>
    /**
     * @component Somebody opened an invitation link (#86). The inviter's card arrives by
     * itself (the view then shows their name and photo, #87), while the person types their own: email, first and last name, a phone
     * number behind "Add phone" and the address behind "Add address" (#109). Then they choose whether the inviter gets it: "Save and share
     * with Alice" or "Save only"; a link without a two-way exchange offers only "Save". A
     * request of the inviter waits for that choice, and no request dialog appears here
     * (p2p-operations.js openInvitationLink, exchanges.js).
     *
     * On a device without deContact the form shows without a passkey (#97): a temporary
     * identity starts once the person starts on the form, and only then is the inviter
     * asked, so "Already have a deContact passkey? Sign in" before that leaves the link's
     * one-time token unused. The passkey is offered after the exchange (SecureOffer).
     */
    import { onDestroy } from 'svelte'
    import { did, query } from '../../routes/router.js'
    import { connectedPeers, dbMyAddressBook, invitationDelivery, myAddressBook, networkState, orbitdb } from '../../stores.js'
    import {
        chooseExchange,
        leaveInvitationLink,
        openInvitationLink,
        saveOwnCard,
        sendInvitationLinkRequest
    } from '#lib/network/p2p-operations.js'
    import { sha256 } from '../../utils/utils.js'
    import { MAX_ENTRIES, MAX_LENGTH, MESSENGERS, NETWORKS, entriesOf, handleHintKey, newEntry, profileLink, withEntries } from '#lib/card/entries.js'
    import { ownCardOf } from '#lib/card/own.js'
    import { session, startTemporary, temporaryAhead } from '#lib/identity/session.js'
    import { withSignIn } from '#lib/identity/temporary.js'
    import { InlineLoading } from 'carbon-components-svelte'
    import ContactPhoto from './ContactPhoto.svelte'
    import CardViewSwitch from './CardViewSwitch.svelte'
    import { cardView } from '#lib/card/card-view.js'
    import VCardButton from './VCardButton.svelte'
    import BusinessCard from './BusinessCard.svelte'
    import CardViewer from './CardViewer.svelte'
    import { vCardExtraOf } from '#lib/card/vcard-link.js'
    import LanguageSwitch from './LanguageSwitch.svelte'
    import RelaySearch from './RelaySearch.svelte'
    import { STALL_AFTER_MS, onboardingSteps } from '#lib/network/onboarding-steps.js'
    import AcceptTerms from './AcceptTerms.svelte'
    import { termsAccepted } from '#lib/legal/accepted.js'
    import { _, t, language, formatTime } from '#lib/i18n/index.js'

    // #/onboarding/<the inviter's DID>?onBoardingToken=<their one-time token>&peer=<their device>
    const inviter = ($did ?? '').trim()
    const onBoardingToken = new URLSearchParams($query ?? '').get('onBoardingToken') ?? undefined
    // the inviter's device: where our request goes (contact-protocol.js)
    const inviterPeer = new URLSearchParams($query ?? '').get('peer') ?? undefined

    const NAME_FIELDS = ['email', 'firstName', 'lastName']
    const ADDRESS_FIELDS = ['street', 'postalCode', 'city', 'countryRegion']

    let card = $state(Object.fromEntries([...NAME_FIELDS, 'phone', ...ADDRESS_FIELDS].map((field) => [field, ''])))
    let showAddress = $state(false)
    let showPhone = $state(false)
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
    let saving = $state(false)
    /** what went wrong, read in the language on screen @type {(() => string) | undefined} */
    let problem = $state()
    let requested = false
    let prefilled = false

    const opening = openInvitationLink(inviter, onBoardingToken, inviterPeer).then((link) => {
        twoWay = link.twoWay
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
    const viewing = $derived(Boolean(inviterCard) && (viewerOpened || (!touched && !viewerClosed)))
    function closeViewer() {
        viewerOpened = false
        viewerClosed = true
    }
    /** "Your card for Alice": from the whole screen to the form */
    function toForm(close) {
        close()
        document.getElementById('onboarding-email')?.focus()
    }

    /** the person starts on the form: a temporary identity starts, if one is to (#97) */
    function engage() {
        if ($temporaryAhead) startTemporary().catch((error) => console.error('the temporary identity did not start:', error))
    }
    /** the passkey screen instead (today's flow): the page opens this link again with a passkey first */
    function signIn() {
        history.replaceState(null, '', withSignIn(window.location.href))
        window.location.reload()
    }
    const temporary = $derived($temporaryAhead || Boolean($session?.temporary))

    const me = $derived($orbitdb?.identity?.id)
    /** the inviter's card, once it arrived (our placeholder sits under its key until then) */
    const inviterCard = $derived(
        $myAddressBook?.find((it) => it.owner === inviter && !(it.firstName === 'invited' && it.lastName === inviter))
    )
    /** an address book that already has a card of ours: it is shown to be checked */
    const ownCard = $derived(ownCardOf($myAddressBook, me))
    /** the inviter's first name once their card is here; until then nobody's: the DID is no name (#110) */
    const inviterName = $derived(inviterCard?.firstName || inviterCard?.lastName || inviterCard?.email || '')
    /**
     * How far the request for the inviter's card got, under "on its way" (#86): a wait of a
     * minute says why, instead of a spinner alone.
     */
    const reach = $derived.by(() => {
        if (!me) return $temporaryAhead ? { key: 'onboarding.net.startTyping' } : { key: 'onboarding.net.connecting' }
        if (!$networkState.started) return { key: 'onboarding.net.connecting' }
        if ($networkState.relays === 0) return { key: 'onboarding.net.noRelay' }
        const delivery = $invitationDelivery[inviter]
        if (!delivery) return { key: 'onboarding.net.asking', values: { count: $networkState.relays } }
        if (delivery.delivered) return { key: 'onboarding.net.delivered' }
        return { key: 'onboarding.net.noAnswer', values: { count: delivery.tries } }
    })

    /**
     * Where it waits (onboarding-steps.js): once the step has not moved on for STALL_AFTER_MS,
     * the steps are listed under the line, the one it waits at marked, with the relay search
     * below. Not while the identity waits for the person to start on the form.
     */
    const steps = $derived(onboardingSteps({
        me,
        started: $networkState.started,
        relays: $networkState.relays,
        delivered: $invitationDelivery[inviter]?.delivered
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
        showAddress = ADDRESS_FIELDS.some((field) => card[field] !== '')
        showPhone = card.phone !== ''
        profiles = entries.social.map((profile) => ({ ...profile }))
    })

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
            const fields = Object.fromEntries(Object.entries(card).map(([field, value]) => [field, value.trim()]))
            const next = withEntries({ ...cardWith(ownCard, fields), owner: me, own: true, sharedAddress: $dbMyAddressBook.address })
            delete next.id
            next._id = ownCard?._id ?? (await sha256(JSON.stringify(next)))
            await saveOwnCard(next)
            await chooseExchange(inviter, choice)
            window.location.hash = '/'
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
    {#if inviterCard}
        <!-- the line who was added, and either their business card or their photo (card-view.js) -->
        <div class="inviter">
            {#if $cardView === 'profile'}
                <ContactPhoto photo={inviterCard.photo} size={96} testid="inviter-photo" />
            {/if}
            <h3 data-testid="inviter-card">
                {$_('onboarding.added', { name: [inviterCard.firstName, inviterCard.lastName].filter(Boolean).join(' ') || inviterCard.email || $_('onboarding.inviter') })}
            </h3>
            <CardViewSwitch />
        </div>
        {#if $cardView === 'card'}
            <!-- their business card (docs/business-card-templates.md); a tap: the whole screen -->
            <button type="button" class="business-card" onclick={() => (viewerOpened = true)} aria-label={$_('viewer.open', { name: inviterName || $_('onboarding.inviter') })} data-testid="inviter-business-card">
                <BusinessCard card={inviterCard} testid="inviter-business-card-image" />
            </button>
        {/if}
        <!-- a copy for the phone's own address book, with the way back here (#146) -->
        <VCardButton card={inviterCard} peer={inviterPeer} label={$_('vcard.save')} testid="save-inviter-vcard" />
    {:else}
        <!-- until their card is here, their name is not known: the line says whose card it is, without the DID -->
        <div class="arriving">
            <InlineLoading />
            <div>
                <h3 data-testid="waiting-for-phone">{$_('onboarding.onTheWay')}</h3>
                <p class="reach" role="status" data-testid="onboarding-reach">{$_(reach.key, reach.values)}</p>
            </div>
        </div>
        {#if stalled}
            <div class="stall" data-testid="onboarding-stall" data-stuck={stuck}>
                <p class="stall-title">{$_('onboarding.stall.title')}</p>
                <ol>
                    {#each steps.steps as { step, done } (step)}
                        <li class:done class:stuck={step === stuck} data-testid="onboarding-step-{step}" data-done={done}>
                            <span class="mark" aria-hidden="true">{done ? '✓' : step === stuck ? '…' : '·'}</span>
                            <span>
                                {$_(`onboarding.stall.${step}`)}
                                {#if step === stuck}<span class="since">{$_('onboarding.stall.since', { time: formatTime(stuckSince) })}</span>{/if}
                            </span>
                        </li>
                    {/each}
                </ol>
                <p class="stall-hint">{$_(`onboarding.stall.hint.${stuck}`)}</p>
                {#if stuck === 'relay' || stuck === 'request'}
                    <RelaySearch />
                {/if}
            </div>
        {/if}
    {/if}

    <form class="card" onsubmit={(event) => event.preventDefault()} onfocusin={engage} oninput={() => { touched = true; engage() }}>
        <h4>{$_('onboarding.yourDetails')}</h4>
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

        {#if showPhone}
            <label class="bx--label" for="onboarding-phone">{$_('onboarding.phone')}</label>
            <input id="onboarding-phone" class="bx--text-input" type="tel" inputmode="tel" autocomplete="tel" placeholder={$_('onboarding.phonePlaceholder')} bind:value={card.phone} />
        {/if}
        {#if showAddress}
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
                    <label class="bx--label" for="onboarding-country">{$_('onboarding.country')}</label>
                    <input id="onboarding-country" class="bx--text-input" autocomplete="country-name" placeholder={$_('onboarding.countryPlaceholder')} bind:value={card.countryRegion} />
                </div>
            </div>
        {/if}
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
        <!-- what the stand does not need: behind a button each (#109); a profile may be added several times (#183) -->
        <div class="more">
            {#if !showPhone}
                <button type="button" class="bx--btn bx--btn--ghost bx--btn--sm" onclick={() => { touched = true; showPhone = true }}>{$_('onboarding.addPhone')}</button>
            {/if}
            {#if profiles.length < MAX_ENTRIES}
                <button type="button" class="bx--btn bx--btn--ghost bx--btn--sm" onclick={addProfile}>{$_('form.more.profile')}</button>
            {/if}
            {#if !showAddress}
                <button type="button" class="bx--btn bx--btn--ghost bx--btn--sm" onclick={() => { touched = true; showAddress = true }}>{$_('onboarding.addAddress')}</button>
            {/if}
        </div>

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
    </form>

    {#if temporary}
        <button type="button" class="bx--btn bx--btn--ghost bx--btn--sm sign-in" data-testid="sign-in-instead" onclick={signIn}>{$_('secure.signIn')}</button>
    {/if}
    <!-- the first screen of an invitation link (#89, #97): Settings is out of reach until the card is saved -->
    <LanguageSwitch testid="onboarding-language" />
</div>

{#if viewing && inviterCard}
    <!-- opened by itself as the card arrives: no full screen over the form (CardViewer `tapped`) -->
    <CardViewer card={inviterCard} vcard={vCardExtraOf(inviterCard, { peer: inviterPeer, language: $language, tr: $_ })} onclose={closeViewer} tapped={viewerOpened}>
        {#snippet actions(close)}
            <button type="button" class="bx--btn bx--btn--primary" onclick={() => toForm(close)} data-testid="card-viewer-to-form">
                {inviterName ? $_('viewer.yourCardFor', { name: inviterName }) : $_('viewer.yourCard')}
            </button>
        {/snippet}
    </CardViewer>
{/if}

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
    .arriving {
        display: flex;
        align-items: center;
        gap: 0.5rem;
    }
    .arriving :global(.bx--inline-loading) {
        width: auto;
        flex: none;
    }
    /* a status line, not a title: it gives way to the inviter's card */
    .arriving h3 {
        font-size: 1.25rem;
        line-height: 1.4;
    }
    .reach {
        margin-top: 0.25rem;
        color: var(--cds-text-secondary);
        font-size: 0.875rem;
    }
    /* where it waits: quiet, under the line, as long as it waits */
    .stall {
        padding: 0.75rem 1rem;
        border-left: 3px solid var(--cds-support-warning, #f1c21b);
        background: var(--cds-layer-01, var(--cds-ui-01, #262626));
        font-size: 0.875rem;
    }
    .stall-title {
        font-weight: 600;
        margin-bottom: 0.5rem;
    }
    .stall ol {
        list-style: none;
        margin: 0;
        padding: 0;
        display: grid;
        gap: 0.25rem;
    }
    .stall li {
        display: flex;
        gap: 0.5rem;
        color: var(--cds-text-secondary);
    }
    .stall li.done .mark {
        color: var(--cds-support-success, #42be65);
    }
    .stall li.stuck {
        color: var(--cds-text-primary);
        font-weight: 600;
    }
    .mark {
        flex: none;
        width: 1rem;
        text-align: center;
    }
    .since {
        font-weight: 400;
        color: var(--cds-text-secondary);
    }
    .stall-hint {
        margin-top: 0.5rem;
        color: var(--cds-text-secondary);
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
    .problem {
        color: #fa4d56;
    }
</style>
