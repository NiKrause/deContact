<script>
    /**
     * @component Designs of ours, handed to somebody (#215, card/design-set.js): which of our
     * own designs go into the set, what each is called, and who gets them. Anybody: a link to
     * pass on. A contact: nothing to pass on, the offer goes with our card into their book
     * and shows on their business card page (card/design-offer.js).
     * Without a design of our own it says so, and leads to the form of our card, on Design.
     *
     * Only the designs go along, nothing of our card. Their fonts are cut to Latin letters,
     * digits and punctuation instead of the letters of our card (fonts/embed.js templateForSet),
     * as the receiver's name is not ours.
     */
    import { tick } from "svelte";
    import { Button, Checkbox, ComposedModal, InlineLoading, ModalBody, ModalFooter, ModalHeader, Select, SelectItem, TextInput } from "carbon-components-svelte";
    import Copy from "carbon-icons-svelte/lib/Copy.svelte";
    import Share from "carbon-icons-svelte/lib/Share.svelte";
    import BusinessCard from "./BusinessCard.svelte";
    import { offerDesignsTo, shareDesignSet } from "#lib/network/p2p-operations.js";
    import { MAX_DESIGN_NAME, MAX_SET_NAME, designsOfCard } from "#lib/card/design-set.js";
    import { contactsToOffer } from "#lib/card/design-offer.js";
    import { aboutContact, myAddressBook, orbitdb } from "../../stores.js";
    import { editMyDesign } from "../../operations.js";
    import { designLink } from "#lib/card/design-link.js";
    import { templateForSet } from "#lib/fonts/embed.js";
    import { appUrlIn } from "#lib/app-url.js";
    import { _, language } from "#lib/i18n/index.js";

    /**
     * @type {{ open: boolean, card: any, contact?: string, onclose?: () => void }}
     *   contact: the DID of the contact chosen as it opens (their page)
     */
    let { open = $bindable(false), card, contact, onclose } = $props();

    const designs = $derived(designsOfCard(card));
    const withFonts = $derived(designs.some((design) => design.template.fonts?.length));
    let setName = $state("");
    /** by the business card a design is of: whether it goes along, and its name in the set */
    let left = $state({});
    let names = $state({});
    const nameOf = (design, i) => names[design.of] ?? (design.name || $_("designs.untitled", { n: i + 1 }));
    const chosen = $derived(designs.filter((design) => !left[design.of]));

    /** who gets the set: the DID of a contact, '' anybody with the link */
    let to = $state("");
    const contacts = $derived(contactsToOffer($myAddressBook, $aboutContact, $orbitdb?.identity?.id));
    const toName = $derived(contacts.find((it) => it.did === to)?.name ?? "");
    /** the contact the set went to, by name */
    let sentTo = $state();
    const done = $derived(Boolean(link) || sentTo !== undefined);

    let busy = $state(false);
    /** a key of the catalogue @type {string | undefined} */
    let problem = $state();
    /** a font that went along with the cut of our own card only */
    let narrow = $state(false);
    /** @type {string | undefined} */
    let link = $state();
    /** whether a relay holds the set: undefined while that is not known */
    let held = $state();
    let copied = $state(false);
    const canShare = typeof navigator !== "undefined" && typeof navigator.share === "function";

    // each time it opens: a new set
    let wasOpen = false;
    $effect(() => {
        if (open && !wasOpen) {
            link = undefined;
            sentTo = undefined;
            to = contacts.some((it) => it.did === contact) ? contact : "";
            held = undefined;
            problem = undefined;
            narrow = false;
            copied = false;
        }
        wasOpen = open;
    });

    async function create() {
        busy = true;
        problem = undefined;
        try {
            const out = [];
            let wide = true;
            for (const design of chosen) {
                const cut = await templateForSet(design.template);
                wide &&= cut.wide;
                out.push({ name: nameOf(design, designs.indexOf(design)), template: cut.template });
            }
            const shared = to ? await offerDesignsTo(to, { name: setName, designs: out }) : await shareDesignSet({ name: setName, designs: out });
            narrow = !wide;
            if (to) sentTo = toName;
            else link = designLink(appUrlIn($language), shared.key);
            shared.held.then((value) => (held = value));
            // the link is at the top of what was a longer list
            await tick();
            const body = document.querySelector(".share-designs .bx--modal-content");
            if (body) body.scrollTop = 0;
        } catch (error) {
            console.log("could not share the designs:", error?.name, error?.message);
            problem = error?.name === "MailTooLarge" ? "designs.tooLarge" : "designs.createProblem";
        } finally {
            busy = false;
        }
    }
    async function copy() {
        await navigator.clipboard?.writeText(link).catch(() => {});
        copied = true;
    }
    const send = () => navigator.share({ title: $_("designs.shareText"), text: $_("designs.shareText"), url: link }).catch(() => {});
    function close() {
        open = false;
        onclose?.();
    }
    /** no design of our own yet: to where one is made, the form of our card on Design */
    function toDesign() {
        close();
        editMyDesign();
    }
</script>

<ComposedModal bind:open class="share-designs" data-testid="share-designs" on:close={() => onclose?.()}>
    <ModalHeader title={$_("designs.shareTitle")} iconDescription={$_("common.close")} />
    <ModalBody hasForm hasScrollingContent={!done && designs.length > 1}>
        {#if designs.length === 0}
            <!-- nothing to send yet (a contact's page offers "Send designs" all the same): what is missing, and the way there -->
            <p class="lead" data-testid="share-designs-none">{$_("designs.noDesigns", { where: $_("form.design.more") })}</p>
        {:else if !done}
            <p class="lead">{to ? $_("designs.shareLeadContact", { name: toName }) : $_("designs.shareLead")}</p>
            {#if contacts.length}
                <div class="to">
                    <Select labelText={$_("designs.to")} helperText={$_(to ? "designs.toContactHelp" : "designs.toAnybodyHelp")} selected={to}
                            on:update={(event) => (to = event.detail)} data-testid="share-designs-to">
                        <SelectItem value="" text={$_("designs.toAnybody")} />
                        {#each contacts as it (it.did)}<SelectItem value={it.did} text={it.name} />{/each}
                    </Select>
                </div>
            {/if}
            <TextInput labelText={$_("designs.setName")} placeholder={$_("designs.setNamePlaceholder")} maxlength={MAX_SET_NAME} bind:value={setName} data-testid="share-designs-set-name" />
            <ul class="designs">
                {#each designs as design, i (design.of)}
                    <li data-testid="share-designs-design">
                        <BusinessCard card={{ ...card, template: design.template }} size="small" testid="share-designs-card" />
                        <div class="fields">
                            <Checkbox labelText={$_("designs.include", { name: nameOf(design, i) })} checked={!left[design.of]}
                                      on:check={(event) => (left = { ...left, [design.of]: !event.detail })} />
                            <TextInput size="sm" labelText={$_("designs.designName")} maxlength={MAX_DESIGN_NAME} value={nameOf(design, i)} disabled={Boolean(left[design.of])}
                                       on:input={(event) => (names = { ...names, [design.of]: event.detail ?? "" })} data-testid="share-designs-name" />
                        </div>
                    </li>
                {/each}
            </ul>
            {#if withFonts}<p class="hint" data-testid="share-designs-fonts">{$_("designs.fonts")}</p>{/if}
            {#if problem}<p class="problem" role="alert">{$_(problem)}</p>{/if}
        {:else}
            {#if link}
                <TextInput labelText={$_("designs.link")} value={link} readonly data-testid="share-designs-link" />
                <div class="actions">
                    <Button kind="tertiary" size="small" icon={Copy} on:click={copy} data-testid="share-designs-copy">{$_(copied ? "designs.copied" : "designs.copy")}</Button>
                    {#if canShare}<Button kind="tertiary" size="small" icon={Share} on:click={send}>{$_("designs.send")}</Button>{/if}
                </div>
            {:else}
                <p class="lead" role="status" data-testid="share-designs-sent">{$_("designs.sentTo", { name: sentTo })}</p>
            {/if}
            <div role="status" data-testid="share-designs-held">
                {#if held === undefined}
                    <InlineLoading description={$_("designs.handing")} />
                {:else}
                    <p class="hint">{sentTo !== undefined ? $_(held ? "designs.heldFor" : "designs.notHeldFor", { name: sentTo }) : $_(held ? "designs.held" : "designs.notHeld")}</p>
                {/if}
            </div>
            {#if narrow}<p class="hint">{$_("designs.fontsNarrow")}</p>{/if}
        {/if}
    </ModalBody>
    <ModalFooter>
        {#if designs.length === 0}
            <Button kind="secondary" on:click={close}>{$_("common.cancel")}</Button>
            <Button on:click={toDesign} data-testid="share-designs-to-design">{$_("designs.toDesign")}</Button>
        {:else if !done}
            <Button kind="secondary" on:click={close}>{$_("common.cancel")}</Button>
            <Button disabled={busy || chosen.length === 0} on:click={create} data-testid="share-designs-create">
                {to ? $_(busy ? "designs.sending" : "designs.sendTo", { name: toName }) : $_(busy ? "designs.creating" : "designs.create")}
            </Button>
        {:else}
            <Button on:click={close} data-testid="share-designs-done">{$_("designs.done")}</Button>
        {/if}
    </ModalFooter>
</ComposedModal>

<style>
    .lead,
    .to {
        margin-bottom: 1rem;
    }
    .designs {
        display: flex;
        flex-direction: column;
        gap: 1rem;
        margin: 1rem 0;
        padding: 0;
        list-style: none;
    }
    .designs li {
        display: flex;
        flex-wrap: wrap;
        align-items: flex-start;
        gap: 1rem;
    }
    .fields {
        display: flex;
        flex: 1 1 12rem;
        flex-direction: column;
        gap: 0.5rem;
    }
    .actions {
        display: flex;
        flex-wrap: wrap;
        gap: 0.5rem;
        margin: 0.75rem 0;
    }
    .hint {
        color: var(--cds-text-secondary, #525252);
        font-size: 0.875rem;
    }
    .problem {
        color: var(--cds-text-error, #da1e28);
    }
</style>
