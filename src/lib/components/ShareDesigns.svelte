<script>
    /**
     * @component Designs of ours, handed to somebody (#215, card/design-set.js): which of our
     * own designs go into the set, what each is called, and who gets them. Anybody: a link to
     * pass on. A contact: nothing to pass on, the offer goes with our card into their book
     * and shows on their business card page (card/design-offer.js).
     * Below them the app's own designs, to recommend: none chosen until one is ticked. They
     * go by their id alone (card/design-set.js builtinDesigns). Without a design of our own
     * it says so, leads to the form of our card on Design, and offers the app's.
     *
     * Designs from SVG files go along too, without a business card of ours to lie on
     * (#321, card/design-files.js): several files at once, each a design, named after its
     * file. They live in this dialog only and are gone when it closes. A public collection
     * takes up to MAX_COLLECTION_DESIGNS designs, a set as many as a card has business cards.
     *
     * Everybody: a public collection on IPFS (#240, card/design-collection.js), by its CID and a
     * link with it; it cannot be taken back, and our devices hand it out while they are online.
     *
     * Only the designs go along, nothing of our card. Their fonts are cut to Latin letters,
     * digits and punctuation instead of the letters of our card (fonts/embed.js templateForSet),
     * as the receiver's name is not ours.
     */
    import { tick } from "svelte";
    import { Button, Checkbox, ComposedModal, InlineLoading, ModalBody, ModalFooter, ModalHeader, Select, SelectItem, TextInput } from "carbon-components-svelte";
    import Add from "carbon-icons-svelte/lib/Add.svelte";
    import Copy from "carbon-icons-svelte/lib/Copy.svelte";
    import Share from "carbon-icons-svelte/lib/Share.svelte";
    import BusinessCard from "./BusinessCard.svelte";
    import { offerDesignsTo, publishDesignCollection, shareDesignSet } from "#lib/network/p2p-operations.js";
    import { MAX_DESIGN_NAME, MAX_SET_DESIGNS, MAX_SET_NAME, builtinDesigns, designsOfCard } from "#lib/card/design-set.js";
    import { designsFromFiles } from "#lib/card/design-files.js";
    import { MAX_COLLECTION_DESIGNS } from "#lib/card/design-collection.js";
    import { contactsToOffer } from "#lib/card/design-offer.js";
    import { aboutContact, myAddressBook, orbitdb } from "../../stores.js";
    import { editMyDesign } from "../../operations.js";
    import { collectionLink, designLink } from "#lib/card/design-link.js";
    import { templateForSet } from "#lib/fonts/embed.js";
    import { appUrlIn } from "#lib/app-url.js";
    import { _, language } from "#lib/i18n/index.js";

    /**
     * @type {{ open: boolean, card: any, contact?: string, audience?: string, onclose?: () => void }}
     *   contact: the DID of the contact chosen as it opens (their page);
     *   audience: "public" to start on Everybody, a public collection (the page of collections)
     */
    let { open = $bindable(false), card, contact, audience, onclose } = $props();

    /** our own designs, each going along unless left out */
    const own = $derived(designsOfCard(card));
    /** the app's own, each going along only once ticked; named as the app names it, without what the picker adds in brackets */
    const app = builtinDesigns();
    const appName = (design) => $_(`form.design.templates.${design.id}`).replace(/\s*\([^)]*\)$/, "");
    /** designs from files, added here: they lie on no business card (card/design-files.js) */
    let fromFiles = $state([]);
    /** the names of the files that were no design */
    let fileProblems = $state([]);
    let filesInput = $state();
    /** our own and the ones from files: what the list above the app's designs shows */
    const mine = $derived([...own, ...fromFiles]);
    const designs = $derived([...mine, ...app]);
    const withFonts = $derived(own.some((design) => design.template.fonts?.length));
    let setName = $state("");
    /** by the business card a design is of (`app:<id>` for the app's): whether it goes along, and its name in the set */
    let along = $state({});
    let names = $state({});
    const goesAlong = (design) => along[design.of] ?? !design.id;
    const nameOf = (design, i) => names[design.of] ?? (design.id ? appName(design) : design.name || $_("designs.untitled", { n: i + 1 }));
    const chosen = $derived(designs.filter(goesAlong));

    /** who gets the set: the DID of a contact, '' anybody with the link, PUBLIC everybody, as a collection on IPFS */
    const PUBLIC = "public";
    let to = $state("");
    const toContact = $derived(Boolean(to) && to !== PUBLIC);
    /** a collection takes more designs than a set, which goes design by design into a mailbox */
    const most = $derived(to === PUBLIC ? MAX_COLLECTION_DESIGNS : MAX_SET_DESIGNS);
    const tooMany = $derived(chosen.length > most);
    const contacts = $derived(contactsToOffer($myAddressBook, $aboutContact, $orbitdb?.identity?.id));
    const toName = $derived(contacts.find((it) => it.did === to)?.name ?? "");
    /** the CID of the collection we published */
    let published = $state();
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
            published = undefined;
            sentTo = undefined;
            to = contacts.some((it) => it.did === contact) ? contact : audience === PUBLIC ? PUBLIC : "";
            held = undefined;
            problem = undefined;
            narrow = false;
            copied = false;
            fromFiles = [];
            fileProblems = [];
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
            narrow = !wide;
            if (to === PUBLIC) {
                published = await publishDesignCollection({ name: setName, designs: out });
                link = collectionLink(appUrlIn($language), published);
            } else {
                const shared = toContact ? await offerDesignsTo(to, { name: setName, designs: out }) : await shareDesignSet({ name: setName, designs: out });
                if (toContact) sentTo = toName;
                else link = designLink(appUrlIn($language), shared.key);
                shared.held.then((value) => (held = value));
            }
            // the link is at the top of what was a longer list
            await tick();
            const body = document.querySelector(".share-designs .bx--modal-content");
            if (body) body.scrollTop = 0;
        } catch (error) {
            console.log("could not share the designs:", error?.name, error?.message);
            problem = error?.name === "MailTooLarge" || error?.reason === "too-large" ? "designs.tooLarge" : "designs.createProblem";
        } finally {
            busy = false;
        }
    }
    /** SVG files chosen: each a design in the list, the ones that are none named */
    async function addFiles(event) {
        const input = event.currentTarget;
        const files = [...(input.files ?? [])];
        input.value = "";
        if (files.length === 0) return;
        const read = await Promise.all(files.map(async (file) => ({ name: file.name, text: await file.text().catch(() => "") })));
        const { designs: added, problems } = designsFromFiles(read, card, { taken: fromFiles.map((design) => design.of) });
        // a drawing that is in the list already is not added again
        const have = new Set(mine.map((design) => JSON.stringify(design.template.variants)));
        fromFiles = [...fromFiles, ...added.filter((design) => !have.has(JSON.stringify(design.template.variants)))];
        fileProblems = problems;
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
    <ModalBody hasForm hasScrollingContent={!done}>
        {#if !done}
            {#if mine.length === 0}
                <!-- nothing of our own yet: what is missing, the way there, and the app's designs below -->
                <p class="lead" data-testid="share-designs-none">{$_("designs.noDesigns", { where: $_("form.design.more") })}</p>
                <Button kind="ghost" size="small" on:click={toDesign} data-testid="share-designs-to-design">{$_("designs.toDesign")}</Button>
            {/if}
            <p class="lead">{toContact ? $_("designs.shareLeadContact", { name: toName }) : $_(mine.length ? "designs.shareLead" : "designs.shareLeadApp")}</p>
            <div class="to">
                <Select labelText={$_("designs.to")} helperText={$_(to === PUBLIC ? "designs.toPublicHelp" : to ? "designs.toContactHelp" : "designs.toAnybodyHelp")} selected={to}
                        on:update={(event) => (to = event.detail)} data-testid="share-designs-to">
                    <SelectItem value="" text={$_("designs.toAnybody")} />
                    <SelectItem value={PUBLIC} text={$_("designs.toPublic")} />
                    {#each contacts as it (it.did)}<SelectItem value={it.did} text={it.name} />{/each}
                </Select>
            </div>
            <TextInput labelText={$_("designs.setName")} placeholder={$_("designs.setNamePlaceholder")} maxlength={MAX_SET_NAME} bind:value={setName} data-testid="share-designs-set-name" />
            <div class="files">
                <input bind:this={filesInput} type="file" accept=".svg,image/svg+xml" multiple hidden onchange={addFiles} data-testid="share-designs-files" />
                <Button kind="tertiary" size="small" icon={Add} on:click={() => filesInput?.click()} data-testid="share-designs-add-files">{$_("designs.addFiles")}</Button>
                <p class="hint">{$_("designs.addFilesHelp")}</p>
                {#if fileProblems.length}<p class="problem" role="alert" data-testid="share-designs-file-problems">{$_("designs.fileProblems", { names: fileProblems.join(", ") })}</p>{/if}
            </div>
            {#if mine.length}
                <ul class="designs">
                    {#each mine as design, i (design.of)}
                        <li data-testid="share-designs-design">
                            <BusinessCard card={{ ...card, template: design.template }} size="small" testid="share-designs-card" />
                            <div class="fields">
                                <Checkbox labelText={$_("designs.include", { name: nameOf(design, i) })} checked={goesAlong(design)}
                                          on:check={(event) => (along = { ...along, [design.of]: event.detail })} />
                                <TextInput size="sm" labelText={$_("designs.designName")} maxlength={MAX_DESIGN_NAME} value={nameOf(design, i)} disabled={!goesAlong(design)}
                                           on:input={(event) => (names = { ...names, [design.of]: event.detail ?? "" })} data-testid="share-designs-name" />
                            </div>
                        </li>
                    {/each}
                </ul>
            {/if}
            <!-- the app's own designs, to recommend: every app has them, so only their id goes along -->
            <details class="app-designs" open={mine.length === 0} data-testid="share-designs-app">
                <summary>{$_("designs.appDesigns")}</summary>
                <p class="hint">{$_("designs.appLead")}</p>
                <ul class="designs">
                    {#each app as design (design.of)}
                        <li data-testid="share-designs-app-design">
                            <BusinessCard card={{ ...card, template: design.template }} size="small" testid="share-designs-app-card-{design.id}" />
                            <div class="fields">
                                <Checkbox labelText={$_("designs.recommend", { name: appName(design) })} checked={goesAlong(design)}
                                          on:check={(event) => (along = { ...along, [design.of]: event.detail })} data-testid="share-designs-app-{design.id}" />
                                {#if goesAlong(design)}
                                    <TextInput size="sm" labelText={$_("designs.designName")} maxlength={MAX_DESIGN_NAME} value={nameOf(design, 0)}
                                               on:input={(event) => (names = { ...names, [design.of]: event.detail ?? "" })} />
                                {/if}
                            </div>
                        </li>
                    {/each}
                </ul>
            </details>
            {#if withFonts}<p class="hint" data-testid="share-designs-fonts">{$_("designs.fonts")}</p>{/if}
            {#if tooMany}<p class="problem" role="alert" data-testid="share-designs-too-many">{$_(to === PUBLIC ? "designs.tooManyPublic" : "designs.tooMany", { count: most })}</p>{/if}
            {#if problem}<p class="problem" role="alert">{$_(problem)}</p>{/if}
        {:else}
            {#if link}
                <TextInput labelText={$_(published ? "collection.link" : "designs.link")} value={link} readonly data-testid="share-designs-link" />
                <div class="actions">
                    <Button kind="tertiary" size="small" icon={Copy} on:click={copy} data-testid="share-designs-copy">{$_(copied ? "designs.copied" : "designs.copy")}</Button>
                    {#if canShare}<Button kind="tertiary" size="small" icon={Share} on:click={send}>{$_("designs.send")}</Button>{/if}
                </div>
            {:else}
                <p class="lead" role="status" data-testid="share-designs-sent">{$_("designs.sentTo", { name: sentTo })}</p>
            {/if}
            <div role="status" data-testid="share-designs-held">
                {#if published}
                    <p class="hint cid" data-testid="share-designs-cid">{$_("collection.cidIs", { cid: published })}</p>
                    <p class="hint">{$_("collection.publishedHeld")}</p>
                {:else if held === undefined}
                    <InlineLoading description={$_("designs.handing")} />
                {:else}
                    <p class="hint">{sentTo !== undefined ? $_(held ? "designs.heldFor" : "designs.notHeldFor", { name: sentTo }) : $_(held ? "designs.held" : "designs.notHeld")}</p>
                {/if}
            </div>
            {#if narrow}<p class="hint">{$_("designs.fontsNarrow")}</p>{/if}
        {/if}
    </ModalBody>
    <ModalFooter>
        {#if !done}
            <Button kind="secondary" on:click={close}>{$_("common.cancel")}</Button>
            <Button disabled={busy || chosen.length === 0 || tooMany} on:click={create} data-testid="share-designs-create">
                {to === PUBLIC ? $_(busy ? "designs.publishing" : "designs.publish") : toContact ? $_(busy ? "designs.sending" : "designs.sendTo", { name: toName }) : $_(busy ? "designs.creating" : "designs.create")}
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
    .files {
        margin: 1rem 0;
    }
    .files .hint {
        margin-top: 0.5rem;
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
    .cid {
        overflow-wrap: anywhere;
        font-family: var(--cds-code-01-font-family, monospace);
    }
    .app-designs {
        margin: 1rem 0;
    }
    .app-designs summary {
        color: var(--cds-link-primary, #0f62fe);
        font-size: 0.875rem;
        cursor: pointer;
    }
    .app-designs summary:focus-visible {
        outline: 2px solid var(--cds-focus, #0f62fe);
        outline-offset: 2px;
    }
</style>
