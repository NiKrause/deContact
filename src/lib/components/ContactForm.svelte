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
     *
     * Our own card has three parts, each behind a tab, all of them in the page so that nothing
     * typed is lost by looking at another: Details · Design · Other cards. Its other languages
     * are among the details, folded behind one line until asked for. The
     * other cards are a list; one of them at a time is open to edit. A phone and an email
     * field are there from the start.
     *
     * A bar stays at the lower edge of the screen: Save or Update, the preview (the card on
     * the whole screen, as a contact will see it: CardViewer.svelte), Cancel where the form
     * can be left (`oncancel`), and a line while something is not saved yet (card/draft.js).
     * Saving with a field over its length opens the part that field is in.
     * Cancel asks before it drops changes. Delete is at the end of the details, away from
     * Update. On a wide screen the card shows beside the form while it is typed.
     */
    import { tick, untrack } from "svelte";
    import { MediaQuery } from "svelte/reactivity";
    import { formBaseline, selectedAddr, orbitdb, unsavedCard } from "../../stores.js";
    import { addContact, deleteContact, updateContact } from "../../operations.js";
    import { Button, ConfirmModal, Select, SelectItem, TextInput } from "carbon-components-svelte";
    import Add from "carbon-icons-svelte/lib/Add.svelte";
    import ArrowLeft from "carbon-icons-svelte/lib/ArrowLeft.svelte";
    import ArrowRight from "carbon-icons-svelte/lib/ArrowRight.svelte";
    import { COLLECTION_PLACE } from "#lib/card/design-link.js";
    import ChevronRight from "carbon-icons-svelte/lib/ChevronRight.svelte";
    import Close from "carbon-icons-svelte/lib/Close.svelte";
    import Translate from "carbon-icons-svelte/lib/Translate.svelte";
    import TrashCan from "carbon-icons-svelte/lib/TrashCan.svelte";
    import View from "carbon-icons-svelte/lib/View.svelte";
    import BusinessCard from "./BusinessCard.svelte";
    import CardViewer from "./CardViewer.svelte";
    import ContactPhoto from "./ContactPhoto.svelte";
    import EntriesEditor from "./EntriesEditor.svelte";
    import DesignPicker from "./DesignPicker.svelte";
    import PhotoCrop from "./PhotoCrop.svelte";
    import { MAX_LENGTH, newEntry } from "#lib/card/entries.js";
    import { baselineOf, formIdOf, isChanged, placeOfProblem } from "#lib/card/draft.js";
    import { LANGUAGE_CHOICES, MAX_LANGUAGES, languageName, languagesIn } from "#lib/card/languages.js";
    import { MAX_BUSINESS_CARD_NAME, MAX_BUSINESS_CARDS, cardToStore, cardWithBusinessCard, newBusinessCard, problemsOfCard } from "#lib/card/business-cards.js";
    import { lengthOf } from "#lib/card/text.js";
    import { _, language } from "#lib/i18n/index.js";
    import { earlierOwnBusinessCards } from "#lib/network/p2p-operations.js";

    /**
     * @type {{ oncancel?: () => void, start?: string }}
     *   oncancel: the form can be left without saving (Edit on My card);
     *   start: the part of our own card that shows first (MyCard.svelte), the details without it
     */
    let { oncancel, start } = $props();

    /** our own business card: its parts are behind tabs */
    const own = $derived(Boolean($selectedAddr.own));
    const TABS = ["details", "design", "cards"];
    let tab = $state(untrack(() => (TABS.includes(start) ? start : "details")));
    /** @type {HTMLFormElement | undefined} */
    let formElement = $state();
    /** another part, or another card, takes the place of a longer one: its top comes into view */
    async function settle() {
        await tick();
        if (formElement && formElement.getBoundingClientRect().top < 48) formElement.scrollIntoView({ block: "start" });
    }
    function show(which) {
        tab = which;
        settle();
    }
    /** the arrow keys move between the tabs, as a tab list does */
    function tabKey(event) {
        if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
        event.preventDefault();
        const next = TABS[(TABS.indexOf(tab) + (event.key === "ArrowRight" ? 1 : TABS.length - 1)) % TABS.length];
        show(next);
        document.getElementById(`form-tab-${next}`)?.focus();
    }

    /**
     * The form starts on a card: what it holds now is what "not saved yet" is measured
     * against, unless that is known already (Edit, and changes that waited: operations.js).
     * Our own card gets an empty phone and an empty email field where it has none: they are
     * what a business card is asked for first, and an entry left empty is not saved.
     */
    let startedFor;
    $effect(() => {
        const id = formIdOf($selectedAddr);
        if (startedFor === id) return;
        startedFor = id;
        untrack(() => {
            if ($formBaseline?.id !== id) formBaseline.set(baselineOf($selectedAddr));
            if (!$selectedAddr.own) return;
            const empty = {};
            for (const kind of ["phones", "emails"]) {
                if (!Array.isArray($selectedAddr[kind]) || $selectedAddr[kind].length === 0) empty[kind] = [newEntry(kind, 0)];
            }
            if (Object.keys(empty).length) $selectedAddr = { ...$selectedAddr, ...empty };
        });
    });
    /** something here is not saved yet */
    const dirty = $derived($formBaseline?.id === formIdOf($selectedAddr) && isChanged($selectedAddr, $formBaseline.key));
    $effect(() => {
        if (own) unsavedCard.set(dirty);
    });

    /**
     * Save and Update. A field over its length is not saved and is marked in the form
     * (operations.js cardToSave): the part it is in comes on screen, since a marked field
     * behind another tab is not seen.
     */
    function save(action) {
        if (own) {
            let problem;
            try {
                [problem] = problemsOfCard(cardToStore($selectedAddr));
            } catch {
                problem = undefined;
            }
            if (problem) {
                const place = placeOfProblem(problem);
                if (place.tab === "cards") openId = place.index === undefined ? undefined : businessCards[place.index]?.id;
                if (place.tab !== tab) show(place.tab);
            }
        }
        return action();
    }

    /** Cancel asks before it drops changes */
    let confirmDiscard = $state(false);
    function cancel() {
        if (dirty) confirmDiscard = true;
        else oncancel?.();
    }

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
    /**
     * Few cards need another language: the part stays folded behind one line until somebody
     * asks for it, or the card has a language. Its first field then has the focus.
     */
    let languagesAsked = $state(false);
    const languagesShown = $derived(languages.length > 0 || languagesAsked);
    async function askLanguages() {
        languagesAsked = true;
        await tick();
        document.getElementById("add-language-choice")?.focus();
    }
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
    /** the one open to edit, by its id; none: the list of them */
    let openId = $state();
    const openIndex = $derived(businessCards.findIndex((it) => it.id === openId));
    const nameOfBusinessCard = (tr, businessCard, index) => businessCard.name || businessCard.organization || tr("form.businessCards.untitled", { n: index + 1 });
    /** a new one opens at once, with the focus on its name */
    async function addBusinessCard() {
        if (businessCards.length >= MAX_BUSINESS_CARDS) return;
        const added = newBusinessCard(businessCards);
        $selectedAddr = { ...$selectedAddr, businessCards: [...businessCards, added] };
        openId = added.id;
        await tick();
        document.getElementById(`business-card-${businessCards.length - 1}-name`)?.focus();
    }
    function openBusinessCard(id) {
        openId = id;
        settle();
    }
    /**
     * Business cards an earlier version of our card had (card/earlier-business-cards.js): read
     * from our book's log when the tab opens, and offered until the form's card has them again.
     */
    let earlier = $state([]);
    const missing = $derived(earlier.filter(({ businessCard }) => !businessCards.some((it) => it.id === businessCard.id)));
    $effect(() => {
        if (tab !== "cards" || !own) return;
        let current = true;
        earlierOwnBusinessCards(untrack(() => $selectedAddr))
            .then((found) => current && (earlier = found))
            .catch((error) => console.log("could not read the earlier versions of our card:", error?.message));
        return () => (current = false);
    });
    /** one of them back into the form: saved with the rest by Update */
    function bringBack(businessCard) {
        if (businessCards.length >= MAX_BUSINESS_CARDS || businessCards.some((it) => it.id === businessCard.id)) return;
        $selectedAddr = { ...$selectedAddr, businessCards: [...businessCards, structuredClone($state.snapshot(businessCard))] };
    }
    const dateOf = (at, lang) => (at ? new Date(at).toLocaleString(lang, { dateStyle: "medium", timeStyle: "short" }) : "");
    function removeBusinessCard(index) {
        openId = undefined;
        $selectedAddr = { ...$selectedAddr, businessCards: businessCards.filter((_, i) => i !== index) };
        settle();
    }
    /**
     * A field of one of them, typed, or its entries changed: a new card in a new list in a
     * new record, never the old ones changed in place, so that its row in the list and its
     * preview show the change.
     */
    function setBusinessCard(index, changed) {
        $selectedAddr = { ...$selectedAddr, businessCards: businessCards.map((it, i) => (i === index ? changed(it) : it)) };
    }
    const setBusinessCardField = (index, field, value) => setBusinessCard(index, (it) => ({ ...it, [field]: value ?? "" }));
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

    /**
     * The card as a contact will see it: the open one of the other cards, or the main one.
     * Asked for where it is shown: a field of the main card is typed into the card the store
     * holds, which stays the same object.
     */
    const previewCard = () => (tab === "cards" && openIndex >= 0 ? cardWithBusinessCard($selectedAddr, businessCards[openIndex]) : $selectedAddr);
    /** on the whole screen (CardViewer.svelte) */
    let previewing = $state(false);
    /** room beside the form: the card shows there while it is typed */
    const roomBeside = new MediaQuery("(min-width: 80rem)");
</script>

{#snippet languagesPart()}
    <!-- a bilingual card (languages.js): the name, organisation and title in other languages,
         each typed by the owner; folded until asked for -->
    {#if !languagesShown}
        <div class="languages-ask">
            <Button kind="ghost" size="sm" icon={Translate} on:click={askLanguages} data-testid="languages-ask">{$_("form.languages.ask")}</Button>
        </div>
    {:else}
    <fieldset class="section" data-testid="card-languages">
        <legend class="bx--label">{$_("form.languages.legend")}</legend>
        <p class="help">{$_("form.languages.help")}</p>
        <!-- which language the fields above are in matters only once there is another -->
        {#if languages.length > 0}
            <Select size="xl" labelText={$_("form.languages.default")} helperText={$_("form.languages.defaultHelp")} bind:selected={$selectedAddr.lang} data-testid="card-language">
                <SelectItem value="" text={$_("form.languages.notSet")} />
                {#each defaultChoices as tag (tag)}<SelectItem value={tag} text={nameOf(tag)} />{/each}
            </Select>
        {/if}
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
                <!-- the first language offered is chosen until another is -->
                <Select id="add-language-choice" size="xl" labelText={$_("form.languages.another")} selected={addable.includes(adding) ? adding : addable[0]}
                        on:change={(event) => (adding = event.currentTarget.value)} data-testid="add-language-choice">
                    {#each addable as tag (tag)}<SelectItem value={tag} text={nameOf(tag)} />{/each}
                </Select>
                <Button kind="ghost" icon={Add} on:click={addLanguage} data-testid="add-language">{$_("form.languages.add")}</Button>
            </div>
        {/if}
        {#if languages.length === 0}
            <Button kind="ghost" size="sm" on:click={() => (languagesAsked = false)} data-testid="languages-fold">{$_("form.languages.fold")}</Button>
        {/if}
    </fieldset>
    {/if}
{/snippet}

<div class="form-layout">
<form class="card-form" data-testid="card-form" bind:this={formElement} onsubmit={(event) => event.preventDefault()}>
    {#if own}
        <div class="tabs" role="tablist" aria-label={$_("form.tabs.label")} data-testid="form-tabs">
            {#each TABS as which (which)}
                {@const count = which === "cards" ? businessCards.length : 0}
                <button type="button" role="tab" id="form-tab-{which}" class:selected={tab === which}
                        aria-selected={tab === which} aria-controls="form-panel-{which}" tabindex={tab === which ? 0 : -1}
                        onclick={() => show(which)} onkeydown={tabKey} data-testid="form-tab-{which}">{$_(`form.tabs.${which}`)}{#if count}<span class="count">{count}</span>{/if}</button>
            {/each}
        </div>
    {/if}

    <div class="panel" id="form-panel-details" role={own ? "tabpanel" : undefined} aria-labelledby={own ? "form-tab-details" : undefined} hidden={own && tab !== "details"}>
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

        <!-- our own card: its other languages right under the fields they translate -->
        {#if own}{@render languagesPart()}{/if}

        <EntriesEditor bind:record={$selectedAddr} {fill} {languages} languageName={nameOf} />

        <!-- a contact added by hand has no tabs: its languages follow its entries -->
        {#if ours && !own}{@render languagesPart()}{/if}

        {#if $selectedAddr._id}
            <!-- away from Update, and asked before it happens (#110) -->
            <div class="danger">
                <Button data-cy="deleteContact" kind="danger-tertiary" size="field" icon={TrashCan} on:click={() => (confirmDelete = true)}>{$_("form.delete")}</Button>
            </div>
        {/if}
    </div>

    {#if own}
        <div class="panel" id="form-panel-design" role="tabpanel" aria-labelledby="form-tab-design" hidden={tab !== "design"}>
            <!-- the design of the business card (card/template.js), previewed with what the form holds -->
            <DesignPicker card={$selectedAddr} template={$selectedAddr.template} name="design-card" testid="card-design"
                          onchange={(template) => ($selectedAddr = { ...$selectedAddr, template })} />
            <!-- the last entry (#324): the page "Designs", to discover more and share one's own.
                 What is typed here waits while it is open (operations.js leaveMyCard) -->
            <p class="all-designs"><a href="#{COLLECTION_PLACE}" data-testid="form-designs-page">{$_("form.design.allDesigns")}<ArrowRight size={16} /></a></p>
        </div>

        <!-- other business cards, one per company or project (business-cards.js): the list of
             them, or one of them open; each stays in the page, so that what was typed stays -->
        <div class="panel" id="form-panel-cards" role="tabpanel" aria-labelledby="form-tab-cards" hidden={tab !== "cards"} data-testid="card-business-cards">
            <div class="panel" hidden={openIndex >= 0} data-testid="business-card-list">
                <p class="help">{$_("form.businessCards.help")}</p>
                {#if businessCards.length}
                    <ul class="cards">
                        {#each businessCards as businessCard, p (businessCard.id)}
                            <li>
                                <button type="button" class="card-row" onclick={() => openBusinessCard(businessCard.id)}
                                        aria-label={$_("form.businessCards.edit", { name: nameOfBusinessCard($_, businessCard, p) })} data-testid="business-card-row">
                                    <span class="thumb"><BusinessCard card={cardWithBusinessCard($selectedAddr, businessCard)} size="small" testid="business-card-{p}-preview" /></span>
                                    <span class="card-text">
                                        <span class="card-name">{nameOfBusinessCard($_, businessCard, p)}</span>
                                        {#if [businessCard.organization, businessCard.title].some(Boolean)}
                                            <span class="card-sub">{[businessCard.organization, businessCard.title].filter(Boolean).join(" · ")}</span>
                                        {/if}
                                    </span>
                                    <ChevronRight size={20} aria-hidden="true" />
                                </button>
                            </li>
                        {/each}
                    </ul>
                {/if}
                {#if businessCards.length < MAX_BUSINESS_CARDS}
                    <div><Button kind="tertiary" size="field" icon={Add} on:click={addBusinessCard} data-testid="add-business-card">{$_("form.businessCards.add")}</Button></div>
                {/if}
                {#if missing.length}
                    <section class="earlier" aria-labelledby="earlier-business-cards" data-testid="earlier-business-cards">
                        <h3 id="earlier-business-cards">{$_("form.businessCards.earlier.title")}</h3>
                        <p class="help">{$_("form.businessCards.earlier.help")}</p>
                        <ul class="cards">
                            {#each missing as { businessCard, at } (businessCard.id)}
                                <li class="earlier-row" data-testid="earlier-business-card">
                                    <span class="thumb"><BusinessCard card={cardWithBusinessCard($selectedAddr, businessCard)} size="small" /></span>
                                    <span class="card-text">
                                        <span class="card-name">{businessCard.name || businessCard.organization || $_("form.businessCards.earlier.untitled")}</span>
                                        {#if [businessCard.organization, businessCard.title].some(Boolean)}
                                            <span class="card-sub">{[businessCard.organization, businessCard.title].filter(Boolean).join(" · ")}</span>
                                        {/if}
                                        {#if at}<span class="card-sub">{$_("form.businessCards.earlier.savedAt", { date: dateOf(at, $language) })}</span>{/if}
                                    </span>
                                    <Button kind="tertiary" size="small" disabled={businessCards.length >= MAX_BUSINESS_CARDS} on:click={() => bringBack(businessCard)}
                                            data-testid="earlier-business-card-restore">{$_("form.businessCards.earlier.restore")}</Button>
                                </li>
                            {/each}
                        </ul>
                        {#if businessCards.length >= MAX_BUSINESS_CARDS}<p class="help">{$_("form.businessCards.earlier.full", { max: MAX_BUSINESS_CARDS })}</p>{/if}
                    </section>
                {/if}
            </div>
            {#if openIndex >= 0}
                <div class="back"><Button kind="ghost" size="sm" icon={ArrowLeft} on:click={() => openBusinessCard(undefined)} data-testid="business-cards-back">{$_("form.businessCards.back")}</Button></div>
            {/if}
            {#each businessCards as businessCard, p (businessCard.id)}
                <fieldset class="businessCard" data-testid="business-card" hidden={openIndex !== p}>
                    <legend class="visually-hidden">{nameOfBusinessCard($_, businessCard, p)}</legend>
                    <TextInput id="business-card-{p}-name" size="xl" labelText={$_("form.businessCards.name")} placeholder={$_("form.businessCards.namePlaceholder")} autocomplete="off"
                               invalid={tooLong(businessCard.name, MAX_BUSINESS_CARD_NAME)} invalidText={$_("form.tooLong", { max: MAX_BUSINESS_CARD_NAME })}
                               value={businessCard.name ?? ""} on:input={(event) => setBusinessCardField(p, "name", event.detail)} />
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
                                   value={businessCard.organization ?? ""} on:input={(event) => setBusinessCardField(p, "organization", event.detail)} />
                        <TextInput size="xl" labelText={$_("form.title")} autocomplete="off"
                                   invalid={tooLong(businessCard.title, MAX_LENGTH.title)} invalidText={$_("form.tooLong", { max: MAX_LENGTH.title })}
                                   value={businessCard.title ?? ""} on:input={(event) => setBusinessCardField(p, "title", event.detail)} />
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
                    <EntriesEditor bind:record={() => businessCard, (record) => setBusinessCard(p, () => record)} prefix="business-card-{p}-" {languages} languageName={nameOf} />
                    <DesignPicker card={cardWithBusinessCard($selectedAddr, businessCard)} template={businessCard.template ?? $selectedAddr.template} name="design-business-card-{p}" testid="business-card-{p}-design"
                                  onchange={(template) => ($selectedAddr = { ...$selectedAddr, businessCards: businessCards.map((it, i) => (i === p ? { ...it, template } : it)) })} />
                    <!-- nothing leaves the saved card before Update -->
                    <div class="danger">
                        <Button kind="danger-tertiary" size="field" icon={TrashCan} on:click={() => removeBusinessCard(p)} data-testid="business-card-{p}-remove">{$_("form.businessCards.remove")}</Button>
                    </div>
                </fieldset>
            {/each}
        </div>
    {/if}

    <div class="bar" data-testid="form-bar">
        {#if dirty}<p class="unsaved" role="status" data-testid="form-unsaved">{$_("form.unsaved")}</p>{/if}
        <div class="buttons">
            {#if $selectedAddr._id}
                {#if $selectedAddr.owner === $orbitdb?.identity?.id}
                    <Button data-cy="updateContact" size="field" on:click={() => save(updateContact)}>{$_("form.update")}</Button>
                {/if}
            {:else}
                <Button data-cy="addContact" size="field" on:click={() => save(addContact)}>{$_("form.save")}</Button>
            {/if}
            {#if own}
                <Button kind="tertiary" size="field" icon={View} class="with-icon" title={$_("form.preview")} on:click={() => (previewing = true)} data-testid="form-preview-open"><span class="label">{$_("form.preview")}</span></Button>
            {/if}
            {#if oncancel}
                <Button kind="ghost" size="field" on:click={cancel} data-testid="form-cancel">{$_("common.cancel")}</Button>
            {/if}
        </div>
    </div>
</form>
{#if own && roomBeside.current}
    <!-- beside the form, where there is room: the card as it is typed -->
    <aside class="beside" aria-label={$_("form.preview")}>
        <div class="beside-inner">
            <p class="bx--label">{$_("form.preview")}</p>
            <button type="button" class="beside-open" onclick={() => (previewing = true)} aria-label={$_("form.previewOpen")}>
                <BusinessCard card={previewCard()} testid="form-preview-beside" />
            </button>
            <p class="help">{$_("form.previewHint")}</p>
        </div>
    </aside>
{/if}
</div>
{#if previewing}
    <CardViewer card={previewCard()} onclose={() => (previewing = false)} testid="form-preview" />
{/if}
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
<ConfirmModal
        bind:open={confirmDiscard}
        title={$_("form.discardTitle")}
        confirmText={$_("form.discard")}
        cancelText={$_("form.keepEditing")}
        confirm={() => oncancel?.()}>
    <p>{$_("form.discardText")}</p>
</ConfirmModal>

<style>
    /* the form's column; the card beside it hangs out of it, into the room at its right */
    .form-layout {
        position: relative;
        max-width: 40rem;
    }
    .card-form {
        display: flex;
        flex-direction: column;
        gap: 1rem;
        /* its top comes into view below Carbon's fixed header */
        scroll-margin-top: 3.5rem;
    }
    /* the parts of our own card, Carbon's line under the chosen one; they stay below the
       header while the part scrolls, and scroll sideways where they do not fit */
    .tabs {
        position: sticky;
        top: 3rem;
        z-index: 2;
        display: flex;
        overflow-x: auto;
        scrollbar-width: none;
        background: var(--cds-background, #262626);
        border-bottom: 1px solid var(--cds-border-subtle, #393939);
    }
    .tabs button {
        flex: 1 0 auto;
        min-height: 3rem;
        padding: 0.75rem 0.5rem;
        border: 0;
        border-bottom: 3px solid transparent;
        background: none;
        color: var(--cds-text-secondary, #c6c6c6);
        font: inherit;
        font-size: 0.875rem;
        white-space: nowrap;
        cursor: pointer;
    }
    .tabs button.selected {
        color: var(--cds-text-primary, #f4f4f4);
        border-bottom-color: var(--cds-border-interactive, #4589ff);
        font-weight: 600;
    }
    .tabs button:focus-visible {
        outline: 2px solid var(--cds-focus, #fff);
        outline-offset: -2px;
    }
    @media (max-width: 29.98rem) {
        .tabs button {
            padding-inline: 0.375rem;
        }
    }
    /* how many other cards */
    .count {
        display: inline-block;
        min-width: 1.25rem;
        margin-inline-start: 0.375rem;
        padding: 0 0.375rem;
        border-radius: 0.625rem;
        background: var(--cds-layer-accent-01, #525252);
        color: var(--cds-text-primary, #f4f4f4);
        font-size: 0.75rem;
        font-weight: 400;
        line-height: 1.25rem;
        text-align: center;
    }
    .panel {
        display: flex;
        flex-direction: column;
        gap: 1rem;
        min-width: 0;
    }
    .panel[hidden],
    .businessCard[hidden] {
        display: none;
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
    .in-language {
        padding-inline-start: 1rem;
        border-inline-start: 2px solid var(--cds-border-subtle-01, #c6c6c6);
    }
    .heading,
    .languages-ask {
        margin: 0.25rem 0 1rem;
    }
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
    /* the other business cards: each a row with its card small, its name and what it is for */
    .cards {
        display: flex;
        flex-direction: column;
        margin: 0;
        padding: 0;
        list-style: none;
        border-top: 1px solid var(--cds-border-subtle, #393939);
    }
    .card-row {
        display: grid;
        grid-template-columns: auto minmax(0, 1fr) auto;
        gap: 1rem;
        align-items: center;
        width: 100%;
        padding: 0.75rem 0.25rem;
        border: 0;
        border-bottom: 1px solid var(--cds-border-subtle, #393939);
        background: none;
        color: inherit;
        font: inherit;
        text-align: start;
        cursor: pointer;
    }
    .card-row:hover {
        background: var(--cds-layer-hover-01, #333333);
    }
    .card-row:focus-visible {
        outline: 2px solid var(--cds-focus, #fff);
        outline-offset: -2px;
    }
    .thumb {
        display: flex;
        justify-content: center;
        width: 6.5rem;
    }
    .thumb :global(.business-card) {
        width: auto;
        max-width: 100%;
        height: auto;
        max-height: 5rem;
        border-radius: 0.375rem;
    }
    .card-text {
        display: flex;
        flex-direction: column;
        gap: 0.125rem;
        min-width: 0;
    }
    .card-name {
        font-weight: 600;
        overflow-wrap: anywhere;
    }
    .card-sub {
        color: var(--cds-text-secondary, #c6c6c6);
        font-size: 0.875rem;
        overflow-wrap: anywhere;
    }
    .back {
        margin-inline-start: -0.75rem;
    }
    /* business cards an earlier version of our card had: under a line, each with Bring back */
    .earlier {
        display: flex;
        flex-direction: column;
        gap: 0.75rem;
        margin-top: 1rem;
        padding-top: 1rem;
        border-top: 1px solid var(--cds-border-subtle, #393939);
    }
    .earlier h3 {
        font-size: 1rem;
        font-weight: 600;
    }
    .earlier-row {
        display: grid;
        grid-template-columns: auto minmax(0, 1fr);
        gap: 0.5rem 1rem;
        align-items: center;
        padding: 0.75rem 0.25rem;
        border-bottom: 1px solid var(--cds-border-subtle, #393939);
    }
    .earlier-row :global(.bx--btn) {
        grid-column: 1 / -1;
        justify-self: start;
    }
    @media (min-width: 42rem) {
        .earlier-row {
            grid-template-columns: auto minmax(0, 1fr) auto;
        }
        .earlier-row :global(.bx--btn) {
            grid-column: auto;
        }
    }
    .visually-hidden {
        position: absolute;
        width: 1px;
        height: 1px;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
    }
    /* the way to the page Designs: the Design tab's last entry, under a line */
    .all-designs {
        margin-top: 1.5rem;
        padding-top: 1rem;
        border-top: 1px solid var(--cds-border-subtle, #393939);
    }
    .all-designs a {
        display: inline-flex;
        align-items: center;
        gap: 0.5rem;
        min-height: 2.75rem;
    }
    .all-designs :global(svg) {
        fill: currentColor;
    }
    /* Delete and Remove: at the end, under a line */
    .danger {
        margin-top: 1rem;
        padding-top: 1rem;
        border-top: 1px solid var(--cds-border-subtle, #393939);
    }
    /* Save stays in reach: at the lower edge of the screen, above the navigation where that
       is at the bottom (MainNav.svelte says how high it is) */
    .bar {
        position: sticky;
        bottom: var(--main-nav-height, calc(3.5rem + 1px + env(safe-area-inset-bottom)));
        z-index: 2;
        display: flex;
        flex-direction: column;
        gap: 0.375rem;
        margin-top: 0.5rem;
        padding: 0.75rem 0;
        background: var(--cds-background, #262626);
        border-top: 1px solid var(--cds-border-subtle, #393939);
    }
    @media (min-width: 66rem) {
        .bar {
            bottom: 0;
        }
    }
    .buttons {
        display: flex;
        flex-wrap: wrap;
        gap: 0.5rem;
    }
    /* three buttons on one line on a phone, each as high as a thumb needs (44 px): Carbon's
       room for an icon only where there is one */
    .buttons :global(.bx--btn) {
        min-height: 2.75rem;
        padding-inline: 1rem;
        align-items: center;
    }
    .buttons :global(.bx--btn.with-icon) {
        padding-inline-end: 2.75rem;
    }
    /* a narrow phone: the preview is its icon alone; its name stays for a screen reader */
    @media (max-width: 29.98rem) {
        .buttons :global(.bx--btn.with-icon) {
            flex: none;
            justify-content: center;
            width: 2.75rem;
            padding: 0;
        }
        .buttons :global(.bx--btn.with-icon .bx--btn__icon) {
            position: static;
            width: 1.25rem;
            height: 1.25rem;
        }
        .buttons :global(.bx--btn.with-icon .label) {
            position: absolute;
            width: 1px;
            height: 1px;
            overflow: hidden;
            clip-path: inset(50%);
            white-space: nowrap;
        }
    }
    .unsaved {
        margin: 0;
        color: var(--cds-text-secondary, #c6c6c6);
        font-size: 0.75rem;
    }
    .unsaved::before {
        content: "";
        display: inline-block;
        width: 0.5rem;
        height: 0.5rem;
        margin-inline-end: 0.375rem;
        border-radius: 50%;
        background: var(--cds-support-warning, #f1c21b);
    }
    .problem {
        color: var(--cds-text-error, #ff8389);
    }
    /* the card beside the form, kept in view: in the room between the place's column, 40rem
       in the middle of what the rail (12.5rem) and the shell's gaps (6rem) leave, and the
       screen's edge */
    .beside {
        position: absolute;
        top: 0;
        bottom: 0;
        left: calc(100% + 2rem);
        width: min(22rem, calc((100vw - 58.5rem) / 2));
    }
    .beside-inner {
        position: sticky;
        top: 4.5rem;
        display: flex;
        flex-direction: column;
        gap: 0.5rem;
    }
    .beside-open {
        display: block;
        padding: 0;
        border: 0;
        background: none;
        cursor: zoom-in;
    }
    .beside-open:focus-visible {
        outline: 2px solid var(--cds-focus, #fff);
        outline-offset: 4px;
    }
</style>
