<script>
    import { Accordion, AccordionItem, Button, Checkbox, ComposedModal, InlineNotification, ModalBody, ModalFooter, ModalHeader, Select, SelectItem } from "carbon-components-svelte";
    import { _, formatDateTime } from "#lib/i18n/index.js";
    import { circleName } from "#lib/card/circles.js";
    import { circles } from "../../stores.js";
    import { likelyCameBefore } from "#lib/card/duplicates.js";
    import ContactPhoto from "./ContactPhoto.svelte";

    /**
     * @component The request dialog (#110): somebody asks for our card. `data` is the request,
     * opened and verified (contact-messages.js). `onresult` gets the choice (addressModal.js):
     * `choice` true to share ours and ask for theirs, "ONLY_HANDOUT" to share ours only, false
     * to decline; `circle`, the circle they join ('' for the whole card), chosen here and set
     * beforehand to the one of our link they came with, else the default for a new code;
     * `merge`, whether the earlier DID that used the same link goes (duplicates.js; offered
     * unticked when the names differ: a link may be used by several people, #163). A request
     * that answers one of ours (`nopingpong`: they shared their card and ask for ours in
     * return) offers only "Share mine" and "Decline". A request with a code of ours whose
     * choice is known (`askedBack`: whether the code asked for theirs too) offers "Share" and
     * "Decline": the code already said whether to ask for theirs.
     * @type {{
     *   data: any,
     *   circle?: string,
     *   askedBack?: boolean,
     *   earlier?: { did: string, name?: string },
     *   onresult: (result: { choice: boolean | 'ONLY_HANDOUT', circle?: string, merge?: boolean }) => void
     * }}
     */
    let { data, circle: chosen = "", askedBack, earlier, onresult } = $props()
    // the dialog's own choices, starting from what it was given
    // svelte-ignore state_referenced_locally
    let circle = $state(chosen)
    // the link opened again by the same person, or, under another name, somebody else with the link (#163): not merged unless we say so
    // svelte-ignore state_referenced_locally
    const samePerson = likelyCameBefore(earlier?.name, data.from)
    let merge = $state(samePerson)
    const answer = (choice) => onresult({ choice, circle, merge: Boolean(earlier) && merge })

    /**
     * Who asks: the name and city their request carries. Their address book is sealed to them
     * (#59), so we cannot look their card up there; the name is inside their signed request.
     * @type {{ firstName?: string, lastName?: string, city?: string }}
     */
    const from = $derived(data.from ?? {})
    const name = $derived([from.firstName, from.lastName].filter(Boolean).join(' '))
    /** "Carol Beispiel (Beispielstadt)", in the language on screen */
    const who = (tr) => {
        if (!name) return tr('request.nameless')
        return from.city ? tr('request.nameAndCity', { name, city: from.city }) : name
    }
    const answersOurs = $derived(Boolean(data.nopingpong))
</script>

<ComposedModal open size="sm" class="request-dialog" data-testid="request-dialog" on:close={() => answer(false)}>
    <ModalHeader title={$_('request.label')} iconDescription={$_('common.close')} />
    <ModalBody>
        <div class="who-line">
            <!-- the photo the request carries, checked (contact-messages.js); none: nothing, as on a card -->
            <ContactPhoto photo={data.photo} size={64} testid="request-photo" />
            <p class="who" data-testid="request-from">{$_(answersOurs ? 'request.wantsBack' : 'request.wants', { who: who($_) })}</p>
        </div>
        <p class="what">{$_(answersOurs ? 'request.whatBack' : 'request.what')}</p>
        {#if !answersOurs && askedBack !== undefined}
            <!-- what the code they came with said: not asked again -->
            <p class="what" data-testid="request-code-choice">{$_(askedBack ? 'request.codeAskedBack' : 'request.codeOnlyMine')}</p>
        {/if}
        {#if earlier}
            <!-- our link came back from a second DID: the same person in another browser, or somebody else with the link (duplicates.js) -->
            <div class="earlier" data-testid="request-earlier">
                <InlineNotification lowContrast hideCloseButton kind="info"
                    title={$_('request.usedBefore')}
                    subtitle={earlier.name ? $_(samePerson ? 'request.usedBy' : 'request.usedByOther', { name: earlier.name }) : $_('request.usedByNameless')} />
                <Checkbox bind:checked={merge} data-testid="request-merge"
                    labelText={earlier.name ? $_('request.merge', { name: earlier.name }) : $_('request.mergeNameless')} />
                <p class="helper">{$_('request.mergeHelp')}</p>
            </div>
        {/if}
        <div data-testid="request-circle">
            <Select size="xl" labelText={$_('request.circle')} helperText={$_('circles.codeForHelp')} bind:selected={circle}>
                <SelectItem value="" text={$_('circles.wholeCard')} />
                {#each $circles.circles as option (option.id)}<SelectItem value={option.id} text={circleName($_, option)} />{/each}
            </Select>
        </div>
        <Accordion>
            <AccordionItem title={$_('request.details')}>
                {#if data.timestamp}<p>{$_('request.asked', { value: formatDateTime(data.timestamp) })}</p>{/if}
                <p>{$_('request.sealed')}</p>
            </AccordionItem>
        </Accordion>
    </ModalBody>
    <!-- three choices, one per button: stacked at full width on a phone -->
    <ModalFooter>
        <div class="choices">
            {#if answersOurs}
                <Button kind="primary" on:click={() => answer('ONLY_HANDOUT')}>{$_('request.shareMine')}</Button>
            {:else if askedBack !== undefined}
                <Button kind="primary" on:click={() => answer(askedBack ? true : 'ONLY_HANDOUT')}>{$_('request.share')}</Button>
            {:else}
                <Button kind="primary" on:click={() => answer(true)}>{$_('request.shareAndAsk')}</Button>
                <Button kind="secondary" on:click={() => answer('ONLY_HANDOUT')}>{$_('request.onlyShare')}</Button>
            {/if}
            <Button kind="ghost" on:click={() => answer(false)}>{$_('request.decline')}</Button>
        </div>
    </ModalFooter>
</ComposedModal>

<style>
    .earlier {
        display: flex;
        flex-direction: column;
        gap: 0.5rem;
        margin-bottom: 1rem;
    }
    .earlier :global(.bx--inline-notification) {
        margin: 0;
        max-width: none;
    }
    .helper {
        color: var(--cds-text-secondary, #c6c6c6);
        font-size: 0.875rem;
    }
    .who-line {
        display: flex;
        align-items: center;
        gap: 1rem;
        margin-bottom: 0.5rem;
    }
    .who-line .who {
        margin-bottom: 0;
    }
    .who {
        font-size: 1.25rem;
        line-height: 1.4;
        margin-bottom: 0.5rem;
    }
    .what {
        margin-bottom: 1rem;
    }
    /* the buttons in a row, each as wide as its words; Carbon's footer has room for two */
    :global(.request-dialog .bx--modal-footer) {
        height: auto;
        padding: 1rem;
    }
    .choices {
        display: flex;
        flex-wrap: wrap;
        justify-content: flex-end;
        gap: 0.5rem;
        width: 100%;
    }
    .choices :global(.bx--btn) {
        flex: 1 1 auto;
        max-width: none;
        margin: 0;
    }
    /* a phone: one below the other, at full width, the main one first */
    @media (max-width: 41.98rem) {
        .choices {
            flex-direction: column;
        }
        .choices :global(.bx--btn) {
            width: 100%;
        }
    }
</style>
