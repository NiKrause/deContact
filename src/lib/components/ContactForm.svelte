<script>
    /**
     * @component The card form (#109): our own card under My card, and a contact added by hand
     * under Contacts. It shows what is filled in, plus a button to add more: the name, an
     * optional organisation, then each kind with entries (phones, emails, addresses, social
     * business cards), each entry with its label, and "Add …" for more. A kind without entries is
     * only its "Add …" button. Nothing is deleted before saving.
     *
     * The form edits `selectedAddr`, a copy with the entries of #109 (business-cards.js
     * editableCard); saving writes them, and the first email and address again for older app
     * versions (entries.js withEntries). A field over its length is marked, and a card over
     * the limits is not saved.
     *
     * Our own card also has a job title, other languages for a bilingual business card
     * (languages.js) and other business cards, one per company or project (business-cards.js), each
     * with its own organisation, title, photo and work entries (EntriesEditor.svelte).
     */
    import { tick } from "svelte";
    import { selectedAddr, orbitdb } from "../../stores.js";
    import { addContact, deleteContact, updateContact } from "../../operations.js";
    import { Button, ConfirmModal, Select, SelectItem, TextInput } from "carbon-components-svelte";
    import Add from "carbon-icons-svelte/lib/Add.svelte";
    import Close from "carbon-icons-svelte/lib/Close.svelte";
    import ContactPhoto from "./ContactPhoto.svelte";
    import EntriesEditor from "./EntriesEditor.svelte";
    import DesignPicker from "./DesignPicker.svelte";
    import PhotoCrop from "./PhotoCrop.svelte";
    import { MAX_LENGTH } from "#lib/card/entries.js";
    import { LANGUAGE_CHOICES, MAX_LANGUAGES, languageName, languagesIn } from "#lib/card/languages.js";
    import { MAX_BUSINESS_CARD_NAME, MAX_BUSINESS_CARDS, cardWithBusinessCard, newBusinessCard } from "#lib/card/business-cards.js";
    import { lengthOf } from "#lib/card/text.js";
    import { _, language } from "#lib/i18n/index.js";

    /** our own card, or a new one: it may get a photo (#87), and the browser may fill in our own data */
    const ours = $derived($selectedAddr.owner === $orbitdb?.identity?.id || !$selectedAddr._id);
    /** our own card: the browser offers our own data; on a contact's card it would be wrong */
    const fill = (token) => ($selectedAddr.own ? token : "off");

    /** Delete waits for its confirmation (#110) */
    let confirmDelete = $state(false);
    /** somebody else's card: deleting it removes them (operations.js deleteContact) */
    const theirs = $derived(Boolean($selectedAddr.owner) && $selectedAddr.owner !== $orbitdb?.identity?.id);
    /** the name for the question; a placeholder's last name is their DID, which is no name */
    const nameOfCard = $derived($selectedAddr.lastName === $selectedAddr.owner ? "" : [$selectedAddr.firstName, $selectedAddr.lastName].filter(Boolean).join(" "));
    const deleteTitle = (tr) =>
        theirs
            ? nameOfCard ? tr("form.removeTitle", { name: nameOfCard }) : tr("form.removeTitleNameless")
            : nameOfCard ? tr("form.deleteTitle", { name: nameOfCard }) : tr("form.deleteTitleNameless");

    /** @type {HTMLInputElement | undefined} */
    let photoInput = $state();
    /** what went wrong with the photo: a key of the catalogue @type {string | undefined} */
    let photoProblem = $state();
    /** the picked or taken image, while the crop dialog is open @type {File | undefined} */
    let cropping = $state();
    /** whose photo is being chosen: the card's (-1), or that of one of its business cards */
    let photoFor = $state(-1);

    /** the picked or taken image goes to the crop dialog (PhotoCrop.svelte) */
    function choosePhoto(event) {
        const input = event.currentTarget;
        const file = input.files?.[0];
        input.value = ""; // the same file can be chosen again
        if (!file) return;
        photoProblem = undefined;
        cropping = file;
    }
    function pickPhoto(index) {
        photoFor = index;
        photoInput?.click();
    }
    /** its section, made small and without its metadata (photo.js); saved with the card */
    function usePhoto(photo) {
        cropping = undefined;
        if (photoFor < 0) $selectedAddr = { ...$selectedAddr, photo };
        else $selectedAddr = { ...$selectedAddr, businessCards: $selectedAddr.businessCards.map((businessCard, i) => (i === photoFor ? { ...businessCard, photo } : businessCard)) };
    }
    function photoFailed(error) {
        console.log("could not use the photo:", error?.message);
        cropping = undefined;
        photoProblem = "form.photoProblem";
    }

    function removePhoto() {
        // eslint-disable-next-line no-unused-vars
        const { photo, ...card } = $selectedAddr;
        $selectedAddr = card;
    }

    /** the card's other languages (languages.js), in the form: those it has, and those just added */
    const languages = $derived(languagesIn($selectedAddr.alt));
    const nameOf = (tag) => languageName(tag, $language);
    /** the default language, and the languages offered to add: not the default, not one there already */
    const defaultChoices = $derived([...new Set([...LANGUAGE_CHOICES, ...($selectedAddr.lang ? [$selectedAddr.lang] : [])])]);
    const addable = $derived(LANGUAGE_CHOICES.filter((tag) => tag !== $selectedAddr.lang && !languages.includes(tag)));
    let adding = $state("");
    function addLanguage() {
        const tag = adding || addable[0];
        if (!tag || languages.length >= MAX_LANGUAGES) return;
        $selectedAddr = { ...$selectedAddr, alt: { ...($selectedAddr.alt ?? {}), [tag]: {} } };
        adding = "";
    }
    /** a language removed: from the card, its addresses, its other business cards and theirs */
    function removeLanguage(tag) {
        const without = (alt) => {
            if (!alt) return alt;
            // eslint-disable-next-line no-unused-vars
            const { [tag]: _gone, ...rest } = alt;
            return rest;
        };
        const addresses = (list) => (Array.isArray(list) ? list.map((address) => ({ ...address, alt: without(address.alt) })) : list);
        $selectedAddr = {
            ...$selectedAddr,
            alt: without($selectedAddr.alt),
            addresses: addresses($selectedAddr.addresses),
            businessCards: ($selectedAddr.businessCards ?? []).map((businessCard) => ({ ...businessCard, alt: without(businessCard.alt), addresses: addresses(businessCard.addresses) }))
        };
    }
    /** a field of the card or of one of its business cards in another language, typed */
    function altOfRecord(record, tag, field, value) {
        const alt = { ...(record.alt ?? {}) };
        alt[tag] = { ...(alt[tag] ?? {}), [field]: value ?? "" };
        return { ...record, alt };
    }
    const setCardAlt = (tag, field, value) => ($selectedAddr = altOfRecord($selectedAddr, tag, field, value));
    function setBusinessCardAlt(index, tag, field, value) {
        $selectedAddr = { ...$selectedAddr, businessCards: $selectedAddr.businessCards.map((businessCard, i) => (i === index ? altOfRecord(businessCard, tag, field, value) : businessCard)) };
    }
    const altValue = (record, tag, field) => record?.alt?.[tag]?.[field] ?? "";

    /** other business cards: only on our own card (business-cards.js) */
    const businessCards = $derived(Array.isArray($selectedAddr.businessCards) ? $selectedAddr.businessCards : []);
    async function addBusinessCard() {
        if (businessCards.length >= MAX_BUSINESS_CARDS) return;
        $selectedAddr = { ...$selectedAddr, businessCards: [...businessCards, newBusinessCard(businessCards)] };
        await tick();
        document.getElementById(`business-card-${businessCards.length - 1}-name`)?.focus();
    }
    function removeBusinessCard(index) {
        $selectedAddr = { ...$selectedAddr, businessCards: businessCards.filter((_, i) => i !== index) };
    }
    function removeBusinessCardPhoto(index) {
        $selectedAddr = {
            ...$selectedAddr,
            businessCards: businessCards.map((businessCard, i) => {
                if (i !== index) return businessCard;
                // eslint-disable-next-line no-unused-vars
                const { photo, ...rest } = businessCard;
                return rest;
            })
        };
    }

    const tooLong = (value, max) => lengthOf(value) > max;
</script>

<form class="card-form" data-testid="card-form" onsubmit={(event) => event.preventDefault()}>
    <div class="photo">
        <ContactPhoto photo={$selectedAddr.photo} size={96} alt={$_("form.photo")} testid="form-photo" />
        {#if ours}
            <!-- no capture attribute: on a phone the system then offers the camera and the gallery -->
            <input bind:this={photoInput} type="file" accept="image/*" hidden onchange={choosePhoto} />
            <Button kind="tertiary" size="sm" disabled={Boolean(cropping)} on:click={() => pickPhoto(-1)}>{$_("form.choosePhoto")}</Button>
            {#if $selectedAddr.photo}
                <Button kind="ghost" size="sm" on:click={removePhoto}>{$_("form.removePhoto")}</Button>
            {/if}
        {/if}
    </div>
    {#if photoProblem}<p class="problem" role="alert">{$_(photoProblem)}</p>{/if}

    <div class="pair">
        <TextInput data-cy="txtFirstname" size="xl" labelText={$_("form.firstName")} placeholder={$_("form.firstNamePlaceholder")} autocomplete={fill("given-name")}
                   invalid={tooLong($selectedAddr.firstName, MAX_LENGTH.firstName)} invalidText={$_("form.tooLong", { max: MAX_LENGTH.firstName })}
                   bind:value={$selectedAddr.firstName} />
        <TextInput data-cy="txtLastname" size="xl" labelText={$_("form.lastName")} placeholder={$_("form.lastNamePlaceholder")} autocomplete={fill("family-name")}
                   invalid={tooLong($selectedAddr.lastName, MAX_LENGTH.lastName)} invalidText={$_("form.tooLong", { max: MAX_LENGTH.lastName })}
                   bind:value={$selectedAddr.lastName} />
    </div>
    <div class="pair">
        <TextInput size="xl" labelText={$_("form.organization")} autocomplete={fill("organization")}
                   invalid={tooLong($selectedAddr.organization, MAX_LENGTH.organization)} invalidText={$_("form.tooLong", { max: MAX_LENGTH.organization })}
                   bind:value={$selectedAddr.organization} />
        <TextInput data-testid="form-title" size="xl" labelText={$_("form.title")} autocomplete={fill("organization-title")}
                   invalid={tooLong($selectedAddr.title, MAX_LENGTH.title)} invalidText={$_("form.tooLong", { max: MAX_LENGTH.title })}
                   bind:value={$selectedAddr.title} />
    </div>

    <EntriesEditor bind:record={$selectedAddr} {fill} {languages} languageName={nameOf} />

    {#if $selectedAddr.own}
        <!-- the design of the business card (card/template.js), previewed with what the form holds -->
        <DesignPicker card={$selectedAddr} template={$selectedAddr.template} name="design-card" testid="card-design"
                      onchange={(template) => ($selectedAddr = { ...$selectedAddr, template })} />
    {/if}

    {#if ours}
        <!-- a bilingual card (languages.js): the name, organisation and title in other languages -->
        <fieldset class="section" data-testid="card-languages">
            <legend class="bx--label">{$_("form.languages.legend")}</legend>
            <p class="help">{$_("form.languages.help")}</p>
            <Select size="xl" labelText={$_("form.languages.default")} bind:selected={$selectedAddr.lang} data-testid="card-language">
                <SelectItem value="" text={$_("form.languages.notSet")} />
                {#each defaultChoices as tag (tag)}<SelectItem value={tag} text={nameOf(tag)} />{/each}
            </Select>
            {#each languages as tag (tag)}
                <fieldset class="in-language" data-testid="card-in-{tag}">
                    <div class="heading">
                        <legend class="bx--label">{$_("form.inLanguage", { language: nameOf(tag) })}</legend>
                        <Button kind="ghost" size="sm" icon={Close} iconDescription={$_("form.languages.remove", { language: nameOf(tag) })} tooltipPosition="left" on:click={() => removeLanguage(tag)} />
                    </div>
                    <div class="pair">
                        {#each [["firstName", "form.firstName"], ["lastName", "form.lastName"], ["organization", "form.organization"], ["title", "form.title"]] as [field, text] (field)}
                            <TextInput size="xl" labelText={$_(text)} lang={tag} dir="auto" autocomplete="off"
                                       value={altValue($selectedAddr, tag, field)}
                                       invalid={tooLong(altValue($selectedAddr, tag, field), MAX_LENGTH[field])} invalidText={$_("form.tooLong", { max: MAX_LENGTH[field] })}
                                       on:input={(event) => setCardAlt(tag, field, event.detail)} />
                        {/each}
                    </div>
                </fieldset>
            {/each}
            {#if languages.length < MAX_LANGUAGES && addable.length > 0}
                <div class="add-language">
                    <Select size="xl" labelText={$_("form.languages.another")} bind:selected={adding} data-testid="add-language-choice">
                        {#each addable as tag (tag)}<SelectItem value={tag} text={nameOf(tag)} />{/each}
                    </Select>
                    <Button kind="ghost" icon={Add} on:click={addLanguage} data-testid="add-language">{$_("form.languages.add")}</Button>
                </div>
            {/if}
        </fieldset>
    {/if}

    {#if $selectedAddr.own}
        <!-- other business cards, one per company or project (business-cards.js) -->
        <fieldset class="section" data-testid="card-business-cards">
            <legend class="bx--label">{$_("form.businessCards.legend")}</legend>
            <p class="help">{$_("form.businessCards.help")}</p>
            {#each businessCards as businessCard, p (businessCard.id)}
                <fieldset class="businessCard" data-testid="business-card">
                    <legend class="businessCard-name">{businessCard.name || $_("form.businessCards.untitled", { n: p + 1 })}</legend>
                    <div class="heading">
                        <TextInput id="business-card-{p}-name" size="xl" labelText={$_("form.businessCards.name")} placeholder={$_("form.businessCards.namePlaceholder")} autocomplete="off"
                                   invalid={tooLong(businessCard.name, MAX_BUSINESS_CARD_NAME)} invalidText={$_("form.tooLong", { max: MAX_BUSINESS_CARD_NAME })}
                                   bind:value={$selectedAddr.businessCards[p].name} />
                        <Button kind="ghost" icon={Close} iconDescription={$_("form.businessCards.remove")} tooltipPosition="left" on:click={() => removeBusinessCard(p)} />
                    </div>
                    <div class="photo">
                        <ContactPhoto photo={businessCard.photo ?? $selectedAddr.photo} size={64} alt={$_("form.photo")} testid="business-card-{p}-photo" />
                        <Button kind="tertiary" size="sm" disabled={Boolean(cropping)} on:click={() => pickPhoto(p)}>{$_("form.choosePhoto")}</Button>
                        {#if businessCard.photo}
                            <Button kind="ghost" size="sm" on:click={() => removeBusinessCardPhoto(p)}>{$_("form.removePhoto")}</Button>
                        {/if}
                    </div>
                    <div class="pair">
                        <TextInput size="xl" labelText={$_("form.organization")} autocomplete="off"
                                   invalid={tooLong(businessCard.organization, MAX_LENGTH.organization)} invalidText={$_("form.tooLong", { max: MAX_LENGTH.organization })}
                                   bind:value={$selectedAddr.businessCards[p].organization} />
                        <TextInput size="xl" labelText={$_("form.title")} autocomplete="off"
                                   invalid={tooLong(businessCard.title, MAX_LENGTH.title)} invalidText={$_("form.tooLong", { max: MAX_LENGTH.title })}
                                   bind:value={$selectedAddr.businessCards[p].title} />
                    </div>
                    {#each languages as tag (tag)}
                        <fieldset class="in-language">
                            <legend class="bx--label">{$_("form.inLanguage", { language: nameOf(tag) })}</legend>
                            <div class="pair">
                                {#each [["organization", "form.organization"], ["title", "form.title"]] as [field, text] (field)}
                                    <TextInput size="xl" labelText={$_(text)} lang={tag} dir="auto" autocomplete="off"
                                               value={altValue(businessCard, tag, field)}
                                               invalid={tooLong(altValue(businessCard, tag, field), MAX_LENGTH[field])} invalidText={$_("form.tooLong", { max: MAX_LENGTH[field] })}
                                               on:input={(event) => setBusinessCardAlt(p, tag, field, event.detail)} />
                                {/each}
                            </div>
                        </fieldset>
                    {/each}
                    <EntriesEditor bind:record={$selectedAddr.businessCards[p]} prefix="business-card-{p}-" {languages} languageName={nameOf} />
                    <DesignPicker card={cardWithBusinessCard($selectedAddr, businessCard)} template={businessCard.template ?? $selectedAddr.template} name="design-business-card-{p}" testid="business-card-{p}-design"
                                  onchange={(template) => ($selectedAddr = { ...$selectedAddr, businessCards: businessCards.map((it, i) => (i === p ? { ...it, template } : it)) })} />
                </fieldset>
            {/each}
            {#if businessCards.length < MAX_BUSINESS_CARDS}
                <div><Button kind="ghost" icon={Add} on:click={addBusinessCard} data-testid="add-business-card">{$_("form.businessCards.add")}</Button></div>
            {/if}
        </fieldset>
    {/if}

    <div class="buttons">
        {#if $selectedAddr._id}
            {#if $selectedAddr.owner === $orbitdb?.identity?.id}
                <Button data-cy="updateContact" on:click={() => updateContact()}>{$_("form.update")}</Button>
            {/if}
            <Button data-cy="deleteContact" kind="danger-tertiary" on:click={() => (confirmDelete = true)}>{$_("form.delete")}</Button>
        {:else}
            <Button data-cy="addContact" on:click={() => addContact()}>{$_("form.save")}</Button>
        {/if}
    </div>
</form>
{#if cropping}
    <PhotoCrop file={cropping} onapply={usePhoto} oncancel={() => (cropping = undefined)} onproblem={photoFailed} />
{/if}
<ConfirmModal
        bind:open={confirmDelete}
        title={deleteTitle($_)}
        confirmText={$_(theirs ? "form.remove" : "form.delete")}
        cancelText={$_("common.cancel")}
        confirm={deleteContact}>
    <p>{$_(theirs ? "form.removeText" : "form.deleteText")}</p>
</ConfirmModal>

<style>
    .card-form {
        display: flex;
        flex-direction: column;
        gap: 1rem;
        max-width: 40rem;
    }
    .photo {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 0.5rem 1rem;
    }
    .photo :global(.bx--btn),
    .card-form :global(.bx--btn) {
        margin: 0;
    }
    /* one column on a phone, two side by side from about 600 px (#109) */
    .pair {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(15rem, 1fr));
        gap: 1rem;
    }
    .section,
    .in-language,
    .businessCard {
        display: flex;
        flex-direction: column;
        gap: 1rem;
        margin: 0;
        padding: 0;
        border: 0;
        min-width: 0;
    }
    .section {
        margin-top: 1rem;
    }
    .in-language {
        padding-inline-start: 1rem;
        border-inline-start: 2px solid var(--cds-border-subtle-01, #c6c6c6);
    }
    .businessCard {
        padding: 1rem;
        background: var(--cds-layer-01, #f4f4f4);
    }
    .businessCard-name {
        font-weight: 600;
        padding: 0;
    }
    .heading,
    .add-language {
        display: grid;
        grid-template-columns: minmax(0, 1fr) auto;
        gap: 0.5rem;
        align-items: end;
    }
    .help {
        color: var(--cds-text-secondary, #525252);
        margin: 0;
    }
    .buttons {
        display: flex;
        flex-wrap: wrap;
        gap: 0.5rem;
        margin-top: 0.5rem;
    }
    .problem {
        color: var(--cds-text-error, #ff8389);
    }
</style>
