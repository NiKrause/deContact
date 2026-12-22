<script>
    /**
     * @component The design of a business card, in the card form: the app's own templates
     * (card-template/builtins.js), each as a small preview of the card with what the form
     * holds now, and whether it is landscape, portrait or turns with the phone. A design of
     * the owner's own (phase 6) stays as a choice of its own.
     *
     * Below, its font (docs/business-card-templates.md, Fonts): the system's, or one of the
     * owner's own on this device (fonts/store.js). A font is added as a TTF or OTF file once its
     * licence allows embedding it; chosen, it is cut at once to what the card shows
     * (fonts/embed.js), so that the previews show it, and cut again when the card is saved.
     *
     * And a design of one's own (card-template/import.js): an SVG file from a design tool,
     * cleaned; its texts that say what the card says are bound at once, every text can be given
     * a field below or stay fixed text. A second file of the other format makes it turn with
     * the phone.
     *
     * Under the import: where designs to import are, and how one is built, both in the app's
     * repository (docs/templates). They are links to GitHub, which open in a new tab.
     *
     * And a sound and a film of one's own (card/media.js, #236), for any design: a file is
     * checked by its first bytes and its size, put into this device's blockstore
     * (network/media-blocks.js), and named on the template by its CID; a contact's app fetches
     * it from there, or from a relay that keeps it, only when they tap.
     *
     * A shorter tab (#324 step 3): the app's designs of all year first; its Christmas designs
     * are tiles in their season only (card-template/seasons.js), and "More designs" opens the
     * app's collection, where they are all year. The import of a design of one's own is in
     * sight. What each text shows is open when a text of it shows nothing of the card, else
     * folded. Font, sound and film are folded until the card has one of them.
     *
     * "Meine Designs" (#321, card/my-designs.js): every design of one's own imported here is
     * kept in the address book, as a tile after the app's designs. Importing adds, several
     * files at once (card/design-files.js: two formats of one design by their names), and
     * does not change which design the card has; choosing a tile does. A design removed from
     * "Meine Designs" stays on the business cards that use it until another one is chosen.
     */
    import { BINDABLE_FIELDS, bindByValue, bindText, importDesign, textsOf } from "#lib/card-template/import.js";
    import { EMAIL_LABELS, PHONE_LABELS, ADDRESS_LABELS } from "#lib/card/entries.js";
    import { onMount, untrack } from "svelte";
    import { Button, Checkbox, Modal, Select, SelectItem } from "carbon-components-svelte";
    import Add from "carbon-icons-svelte/lib/Add.svelte";
    import ArrowRight from "carbon-icons-svelte/lib/ArrowRight.svelte";
    import { fontsOnDevice, keepFont, refreshFonts } from "#lib/fonts/store.js";
    import { fontKindOf } from "#lib/fonts/harfbuzz.js";
    import { codePointsOf } from "#lib/fonts/characters.js";
    import { templateWithFonts } from "#lib/fonts/embed.js";
    import { isFamily } from "#lib/card/template.js";
    import BusinessCard from "./BusinessCard.svelte";
    import { BUILTINS, builtinOf } from "#lib/card-template/builtins.js";
    import { offeredBuiltins } from "#lib/card-template/seasons.js";
    import { CHRISTMAS_COLLECTION } from "#lib/card-template/collections.js";
    import { COLLECTION_PLACE } from "#lib/card/design-link.js";
    import { variantFor } from "#lib/card-template/render.js";
    import { templateOf } from "#lib/card/template.js";
    import { MAX_MEDIA_BYTES, mediaOf, mediaProblem, sizeInWords, typeFor } from "#lib/card/media.js";
    import { keepMedium } from "#lib/network/media-blocks.js";
    import { helia, myDesigns } from "../../stores.js";
    import { addMyDesigns, removeMyDesign } from "#lib/network/p2p-operations.js";
    import { designsFromFiles } from "#lib/card/design-files.js";
    import { MAX_MY_DESIGNS, sameDrawing } from "#lib/card/my-designs.js";
    import { _, language } from "#lib/i18n/index.js";

    /** designs to import, and how a design is built: in the app's repository */
    const DESIGNS = "https://github.com/NiKrause/deContact/tree/main/docs/templates#readme";
    const GUIDE = "https://github.com/NiKrause/deContact/blob/main/docs/templates/CONTRIBUTING.md";

    /**
     * @type {{ card: any, template: any, onchange: (template: any) => void, name: string, testid?: string }}
     *   card: the card as the preview shows it; template: the one chosen now; name: the radio
     *   group's, one per card in the form
     */
    let { card, template, onchange, name, testid = "design" } = $props();

    /** the entry of "Meine Designs" the card's design is: by the key it names, else by its drawing */
    const entry = $derived.by(() => {
        if (!own) return undefined;
        return $myDesigns.find((it) => it._id === own.design) ?? $myDesigns.find((it) => sameDrawing(it.template, own));
    });
    const chosen = $derived(builtinOf(template) ?? entry?._id ?? "own");
    /** the app's designs as tiles: of all year, in their season, and the one the card had when the form opened */
    const firstBuiltin = untrack(() => builtinOf(template));
    const offered = $derived(offeredBuiltins([firstBuiltin, builtinOf(template)]));
    const entryName = (design, i) => design.name || $_("form.design.mineUntitled", { n: i + 1 });
    /** the template without its design: its fonts, its sound and its film, kept when another design is chosen */
    const fontsPart = $derived({
        ...(Array.isArray(template?.fonts) && template.fonts.length ? { fonts: template.fonts } : {}),
        ...(mediaOf(template?.media).length ? { media: mediaOf(template.media) } : {})
    });
    /** the sound and the film of the template */
    const media = $derived(mediaOf(template?.media));
    /** what went wrong with a sound or a film: a key of the catalogue and its values */
    let mediaNote = $state();
    let keeping = $state(false);
    /** @type {Record<string, HTMLInputElement | undefined>} */
    const mediaInputs = $state({});
    async function pickMedium(event, role) {
        const input = event.currentTarget;
        const file = input.files?.[0];
        input.value = "";
        mediaNote = undefined;
        if (!file) return;
        showMore();
        // never more than the limit is read
        if (file.size > MAX_MEDIA_BYTES[role]) return (mediaNote = { key: "form.media.tooLarge", values: { size: sizeInWords(MAX_MEDIA_BYTES[role], $language) } });
        const bytes = new Uint8Array(await file.arrayBuffer());
        const problem = mediaProblem(bytes, role);
        if (problem === "type") return (mediaNote = { key: role === "sound" ? "form.media.notSound" : "form.media.notFilm" });
        if (problem) return (mediaNote = { key: "form.media.tooLarge", values: { size: sizeInWords(MAX_MEDIA_BYTES[role], $language) } });
        if (!$helia) return (mediaNote = { key: "form.media.notReady" });
        keeping = true;
        try {
            const cid = await keepMedium(bytes, { helia: $helia });
            // the type from the file's first bytes, never from its name or what the browser says
            const medium = { cid, type: typeFor(bytes, role), size: bytes.length, role };
            // on the design chosen now, or the default's, with its fonts
            onchange({ ...design(), ...fontsPart, media: [...media.filter((it) => it.role !== role), medium] });
        } catch (error) {
            console.log("could not keep the file:", error?.message);
            mediaNote = { key: "form.media.problem" };
        } finally {
            keeping = false;
        }
    }
    function removeMedium(role) {
        mediaNote = undefined;
        // eslint-disable-next-line no-unused-vars
        const { media: _media, ...rest } = { ...design(), ...fontsPart };
        const left = media.filter((it) => it.role !== role);
        onchange(left.length ? { ...rest, media: left } : rest);
    }

    onMount(refreshFonts);
    /** the font chosen now: the id of the whole font here, or the family of one added elsewhere */
    const font = $derived(Array.isArray(template?.fonts) ? template.fonts[0] : undefined);
    const fontChoice = $derived(font ? (font.source && $fontsOnDevice.some((it) => it.id === font.source) ? font.source : "elsewhere") : "");
    /** what went wrong with a font: a key of the catalogue */
    let fontProblem = $state();
    let cutting = $state(false);
    /** @type {HTMLInputElement | undefined} */
    let fontInput = $state();
    /** a font file waiting for the licence question @type {{ family: string, kind: 'ttf' | 'otf', bytes: Uint8Array } | undefined} */
    let pending = $state();
    let allowed = $state(false);

    /** the base of the template: the design chosen now, or the default's */
    const design = () => ({
        ...(template?.variants ? { v: 1, variants: template.variants, ...(own?.design ? { design: own.design } : {}) } : { v: 1, builtin: builtinOf(template) ?? "classic" }),
        ...(media.length ? { media } : {})
    });

    async function chooseFont(event) {
        const id = event.currentTarget.value;
        fontProblem = undefined;
        if (id === "elsewhere") return;
        if (!id) return onchange(design());
        const kept = $fontsOnDevice.find((it) => it.id === id);
        if (!kept) return;
        cutting = true;
        try {
            onchange(await templateWithFonts({ ...design(), fonts: [{ family: kept.family, source: id }] }, codePointsOf(card)));
        } catch (error) {
            console.log("could not use the font:", error?.message);
            fontProblem = "form.font.problem";
        } finally {
            cutting = false;
        }
    }

    /** a family from a file's name: "Inter-Regular.ttf" is "Inter Regular" */
    function familyOf(name) {
        const family = name.replace(/\.[^.]*$/, "").replace(/[^\p{L}\p{N} _-]+/gu, " ").replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 40).trim();
        return isFamily(family) ? family : "Font";
    }
    async function picked(event) {
        const input = event.currentTarget;
        const file = input.files?.[0];
        input.value = "";
        fontProblem = undefined;
        if (!file) return;
        showMore();
        const bytes = new Uint8Array(await file.arrayBuffer());
        const kind = fontKindOf(bytes);
        if (kind === "woff") return (fontProblem = "form.font.woff");
        if (!kind) return (fontProblem = "form.font.notAFont");
        allowed = false;
        pending = { family: familyOf(file.name), kind, bytes };
    }
    async function addFont() {
        const font = pending;
        pending = undefined;
        if (!font || !allowed) return;
        const id = await keepFont(font);
        await refreshFonts();
        await chooseFont({ currentTarget: { value: id } });
    }
    /** what the import did or why it did not: a key of the catalogue and its values */
    let designNote = $state();
    /** font, sound and film: folded until the card has one, or the person opens it @type {HTMLDetailsElement | undefined} */
    let more = $state();
    /** opens a folded part when `there` is or becomes true; the person can fold it again */
    const openIfThere = (node, there) => {
        if (there) node.open = true;
        return {
            update(now) {
                if (now && !there) node.open = true;
                there = now;
            }
        };
    };
    const showMore = () => more && (more.open = true);
    /** @type {HTMLInputElement | undefined} */
    let designInput = $state();
    /** whether the next file is the other format of the design of one's own */
    let addingFormat = false;

    function pickDesign(otherFormat) {
        addingFormat = otherFormat;
        designInput?.click();
    }
    async function importFile(event) {
        const input = event.currentTarget;
        const files = [...(input.files ?? [])];
        input.value = "";
        designNote = undefined;
        if (files.length === 0) return;
        if (addingFormat && own) return importFormat(files[0]);
        const read = await Promise.all(files.map(async (file) => ({ name: file.name, text: await file.text() })));
        const { designs, problems } = designsFromFiles(read, card);
        if (designs.length === 0) return (designNote = { key: "form.design.problem" });
        try {
            const { added, full } = await addMyDesigns(designs.map(({ name, template }) => ({ name, template })));
            const known = designs.length - added - full;
            designNote = {
                parts: [
                    added > 0 ? ["form.design.added", { count: added }] : ["form.design.addedNone"],
                    ...(known > 0 ? [["form.design.addedKnown", { count: known }]] : []),
                    ...(full > 0 ? [["form.design.addedFull", { count: full, most: MAX_MY_DESIGNS }]] : []),
                    ...(problems.length > 0 ? [["form.design.notDesigns", { problems: problems.join(", ") }]] : []),
                    ...(added > 0 ? [["form.design.addedUse"]] : [])
                ]
            };
        } catch (error) {
            console.log("could not keep the designs:", error?.message);
            designNote = { key: "form.design.notKept" };
        }
    }
    /** the other format of the card's design, from a file: onto the card, and so into its entry when saved */
    async function importFormat(file) {
        let imported;
        try {
            imported = importDesign(await file.text());
        } catch (error) {
            console.log("could not import the design:", error?.message);
            designNote = { key: "form.design.problem" };
            return;
        }
        const { svg } = bindByValue(imported.svg, card);
        const bound = textsOf(svg).filter((text) => text.field);
        const kept = own.variants.filter((variant) => formatOf([variant]) !== imported.orientation);
        onchange({ v: 1, variants: [...kept, svg], ...(own.design ? { design: own.design } : {}), ...fontsPart });
        designNote = bound.length ? { key: "form.design.bound", values: { count: bound.length } } : { key: "form.design.noneBound" };
    }
    /** an entry of "Meine Designs" chosen: its design on the card, naming the entry; the card's font and sound stay unless it brings its own */
    function chooseEntry(design) {
        designNote = undefined;
        onchange({ ...fontsPart, ...design.template, design: design._id });
    }
    /** the entry asked about before it is removed */
    let removing = $state();
    async function removeEntry() {
        const design = removing;
        removing = undefined;
        if (!design) return;
        await removeMyDesign(design._id);
        designNote = { key: "form.design.removed", values: { name: design.name || "" } };
    }
    function bind(variant, index, field) {
        const variants = own.variants.map((svg, i) => (i === variant ? bindText(svg, index, field) : svg));
        onchange({ ...own, variants, ...fontsPart });
    }
    function removeOwn() {
        designNote = undefined;
        onchange({ v: 1, builtin: "classic", ...fontsPart });
    }
    /** a field in words, as the form names it elsewhere */
    function fieldName(tr, field) {
        const [kind, ...rest] = field.split("-");
        const label = rest.join("-");
        const entry = (kindKey, labelKey) => tr("card.entryLabel", { kind: tr(`card.kinds.${kindKey}`), label: tr(`card.labels.${labelKey}`) });
        if (field === "fn") return tr("form.design.fields.fn");
        if (field === "n-given") return tr("form.firstName");
        if (field === "n-family") return tr("form.lastName");
        if (field === "title") return tr("form.title");
        if (field === "org") return tr("form.organization");
        if (field === "tel") return tr("form.design.fields.phone");
        if (field === "email") return tr("form.design.fields.email");
        if (field === "adr") return tr("form.design.fields.address");
        if (kind === "tel" && PHONE_LABELS.includes(label)) return entry("phone", label);
        if (kind === "email" && EMAIL_LABELS.includes(label)) return entry("email", label);
        if (kind === "adr" && ADDRESS_LABELS.includes(label)) return entry("address", label);
        if (field === "adr-street") return tr("form.street");
        if (field === "adr-postalcode") return tr("form.zipCode");
        if (field === "adr-city") return tr("form.city");
        if (field === "adr-country") return tr("form.country");
        if (kind === "social") return tr(`card.networks.${label}`);
        return field;
    }
    const own = $derived.by(() => {
        const checked = templateOf(template);
        return checked && "variants" in checked ? checked : undefined;
    });
    /** whether a text of the design of one's own shows nothing of the card: then what each shows is asked */
    const unbound = $derived(Boolean(own?.variants.some((variant) => textsOf(variant).some((text) => !text.field))));
    /** how a design is shown: in its one format, or turning with the phone */
    const formatOf = (variants) => (variants.length > 1 ? "turns" : variantFor(variants).orientation === "portrait" ? "portrait" : "landscape");
</script>

<fieldset class="design" data-testid={testid}>
    <legend class="bx--label">{$_("form.design.legend")}</legend>
    <div class="choices">
        {#each offered as id (id)}
            <label class="choice" class:chosen={chosen === id}>
                <input type="radio" {name} value={id} checked={chosen === id} onchange={() => onchange({ v: 1, builtin: id, ...fontsPart })} />
                <span class="thumb"><BusinessCard {card} variants={BUILTINS[id]} size="small" testid="{testid}-{id}" /></span>
                <span class="text">
                    <span class="name">{$_(`form.design.templates.${id}`)}</span>
                    <span class="format">{$_(`form.design.${formatOf(BUILTINS[id])}`)}</span>
                </span>
            </label>
        {/each}
        <!-- "Meine Designs" (#321): the designs of one's own the address book keeps -->
        {#each $myDesigns as design, i (design._id)}
            <label class="choice mine" class:chosen={chosen === design._id}>
                <input type="radio" {name} value={design._id} checked={chosen === design._id} onchange={() => chooseEntry(design)} />
                <span class="thumb"><BusinessCard {card} variants={design.template.variants} size="small" testid="{testid}-mine-{i}" /></span>
                <span class="text">
                    <span class="name">{entryName(design, i)}</span>
                    <span class="format">{$_(`form.design.${formatOf(design.template.variants)}`)}</span>
                </span>
            </label>
        {/each}
        {#if own && !entry}
            <label class="choice" class:chosen={chosen === "own"}>
                <input type="radio" {name} value="own" checked={chosen === "own"} onchange={() => onchange({ ...own, ...fontsPart })} />
                <span class="thumb"><BusinessCard {card} variants={own.variants} size="small" testid="{testid}-own" /></span>
                <span class="text">
                    <span class="name">{$_("form.design.own")}</span>
                    <span class="format">{$_(`form.design.${formatOf(own.variants)}`)}</span>
                </span>
            </label>
        {/if}
    </div>
    <!-- more of the app's designs: its collection, where the seasonal ones are all year -->
    <p class="more-designs"><a href="#{COLLECTION_PLACE}?cid={CHRISTMAS_COLLECTION}" data-testid="{testid}-more-designs">{$_("form.design.moreDesigns")}<ArrowRight size={16} /></a></p>
    <!-- a design of one's own (card-template/import.js), into "Meine Designs" -->
    <div class="own-design">
        <input bind:this={designInput} type="file" accept=".svg,image/svg+xml" multiple hidden onchange={importFile} data-testid="{testid}-import-file" />
        <Button kind="tertiary" size="field" on:click={() => pickDesign(false)}>{$_("form.design.import")}</Button>
        {#if own && own.variants.length === 1}
            <Button kind="ghost" size="field" on:click={() => pickDesign(true)}>{$_(formatOf(own.variants) === "portrait" ? "form.design.addLandscape" : "form.design.addPortrait")}</Button>
        {/if}
        {#if entry}
            <Button kind="ghost" size="field" on:click={() => (removing = entry)} data-testid="{testid}-remove-mine">{$_("form.design.removeMine")}</Button>
        {:else if own}
            <Button kind="ghost" size="field" on:click={removeOwn}>{$_("form.design.removeOwn")}</Button>
        {/if}
    </div>
    <p class="where" data-testid="{testid}-where">
        {$_("form.design.where")}
        <a href={DESIGNS} target="_blank" rel="noopener noreferrer" data-testid="{testid}-designs-link">{$_("form.design.whereDesigns")}</a>
        ·
        <a href={GUIDE} target="_blank" rel="noopener noreferrer" data-testid="{testid}-guide-link">{$_("form.design.whereGuide")}</a>
    </p>
    {#if designNote}
        <p class:problem={designNote.key === "form.design.problem" || designNote.key === "form.design.notKept"} role="status" data-testid="{testid}-import-note">
            {#if designNote.parts}{designNote.parts.map(([key, values]) => $_(key, values)).join(" ")}{:else}{$_(designNote.key, designNote.values)}{/if}
        </p>
    {/if}
    {#if own && !builtinOf(template)}
        <details class="fold" use:openIfThere={unbound} data-testid="{testid}-bindings-fold">
            <summary>{$_("form.design.bindings")}</summary>
            <fieldset class="bindings" data-testid="{testid}-bindings">
                <legend class="bx--assistive-text">{$_("form.design.bindings")}</legend>
                {#each own.variants as variant, v (v)}
                    {#each textsOf(variant) as text (text.index)}
                        <Select size="sm" labelText={text.text || "…"} selected={text.field} on:change={(event) => bind(v, text.index, event.currentTarget.value)}>
                            <SelectItem value="" text={$_("form.design.fixedText")} />
                            {#each BINDABLE_FIELDS as field (field)}<SelectItem value={field} text={fieldName($_, field)} />{/each}
                        </Select>
                    {/each}
                {/each}
            </fieldset>
        </details>
    {/if}
    <details class="more" bind:this={more} use:openIfThere={Boolean(font || media.length)} data-testid="{testid}-more">
    <summary>{$_("form.design.more")}</summary>
    <div class="font">
        <Select labelText={$_("form.font.label")} helperText={$_("form.font.help")} selected={fontChoice} disabled={cutting} on:change={chooseFont} data-testid="{testid}-font">
            <SelectItem value="" text={$_("form.font.system")} />
            {#each $fontsOnDevice as kept (kept.id)}<SelectItem value={kept.id} text={kept.family} />{/each}
            {#if fontChoice === "elsewhere"}<SelectItem value="elsewhere" text={$_("form.font.elsewhere", { family: font.family })} />{/if}
        </Select>
        <input bind:this={fontInput} type="file" accept=".ttf,.otf,font/ttf,font/otf" hidden onchange={picked} data-testid="{testid}-font-file" />
        <Button kind="ghost" icon={Add} disabled={cutting} on:click={() => fontInput?.click()}>{$_("form.font.add")}</Button>
    </div>
    {#if fontProblem}<p class="problem" role="alert">{$_(fontProblem)}</p>{/if}
    <!-- a sound and a film of one's own (card/media.js): by IPFS address, fetched only after a tap -->
    <fieldset class="media" data-testid="{testid}-media">
        <legend class="bx--label">{$_("form.media.label")}</legend>
        <p class="bx--form__helper-text">{$_("form.media.help")}</p>
        {#each ["sound", "film"] as role (role)}
            {@const medium = media.find((it) => it.role === role)}
            <input bind:this={mediaInputs[role]} type="file" hidden onchange={(event) => pickMedium(event, role)}
                   accept={role === "sound" ? ".mp3,.ogg,.oga,.m4a,audio/mpeg,audio/ogg,audio/mp4" : ".mp4,.webm,video/mp4,video/webm"} data-testid="{testid}-{role}-file" />
            <div class="medium">
                {#if medium}
                    <span data-testid="{testid}-{role}">{$_(role === "sound" ? "form.media.sound" : "form.media.film", { size: sizeInWords(medium.size, $language) })}</span>
                    <Button kind="ghost" size="small" on:click={() => removeMedium(role)}>{$_("form.media.remove")}</Button>
                {:else}
                    <Button kind="ghost" size="field" icon={Add} disabled={keeping} on:click={() => mediaInputs[role]?.click()}>{$_(role === "sound" ? "form.media.addSound" : "form.media.addFilm")}</Button>
                {/if}
            </div>
        {/each}
        {#if mediaNote}<p class="problem" role="alert" data-testid="{testid}-media-note">{$_(mediaNote.key, mediaNote.values)}</p>{/if}
    </fieldset>
    </details>
</fieldset>

<Modal open={Boolean(removing)} danger modalHeading={$_("form.design.removeMineTitle")} primaryButtonText={$_("form.design.removeMineConfirm")}
       secondaryButtonText={$_("common.cancel")} on:click:button--secondary={() => (removing = undefined)} on:close={() => (removing = undefined)}
       on:submit={removeEntry} data-testid="{testid}-remove-mine-dialog">
    <p>{$_("form.design.removeMineText", { name: removing ? removing.name || $_("form.design.own") : "" })}</p>
</Modal>

<Modal open={Boolean(pending)} modalHeading={$_("form.font.licenceTitle")} primaryButtonText={$_("form.font.addFont")} primaryButtonDisabled={!allowed}
       secondaryButtonText={$_("common.cancel")} on:click:button--secondary={() => (pending = undefined)} on:close={() => (pending = undefined)}
       on:submit={addFont} data-testid="{testid}-font-licence">
    <p>{$_("form.font.licence", { family: pending?.family ?? "" })}</p>
    <Checkbox labelText={$_("form.font.licenceConfirm")} bind:checked={allowed} />
</Modal>

<style>
    .design {
        margin: 0;
        padding: 0;
        border: 0;
        min-width: 0;
    }
    /* tiles of one size, two beside each other on a phone: the card small in the middle of
       its tile, landscape or portrait, its name below */
    .choices {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(9.5rem, 1fr));
        gap: 0.5rem;
    }
    .choice {
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        gap: 0.5rem;
        min-width: 0;
        padding: 0.5rem;
        border: 2px solid transparent;
        border-radius: 1rem;
        cursor: pointer;
    }
    .choice.chosen {
        border-color: var(--cds-interactive-01, #0f62fe);
    }
    .choice:focus-within {
        outline: 2px solid var(--cds-focus, #0f62fe);
        outline-offset: 2px;
    }
    /* the radio button is the whole choice; the native one is there for keyboards and screen readers */
    .choice input {
        position: absolute;
        opacity: 0;
        width: 1px;
        height: 1px;
    }
    .thumb {
        display: flex;
        align-items: center;
        justify-content: center;
        height: 7rem;
    }
    .thumb :global(.business-card) {
        width: auto;
        max-width: 100%;
        height: auto;
        max-height: 100%;
    }
    .text {
        display: flex;
        flex-direction: column;
        font-size: 0.875rem;
    }
    .more,
    .fold {
        margin-top: 1rem;
    }
    .more-designs {
        margin: 1rem 0;
    }
    .more-designs a {
        display: inline-flex;
        align-items: center;
        gap: 0.5rem;
        color: var(--cds-link-primary, #78a9ff);
    }
    .more summary,
    .fold summary {
        min-height: 2.5rem;
        padding: 0.625rem 0;
        color: var(--cds-link-primary, #78a9ff);
        font-size: 0.875rem;
        cursor: pointer;
    }
    .more summary:focus-visible,
    .fold summary:focus-visible {
        outline: 2px solid var(--cds-focus, #fff);
        outline-offset: 2px;
    }
    .own-design {
        display: flex;
        flex-wrap: wrap;
        gap: 0.5rem;
    }
    .own-design :global(.bx--btn) {
        margin: 0;
    }
    .where {
        margin: 0.5rem 0 0;
        font-size: 0.75rem;
        color: var(--cds-text-secondary, #c6c6c6);
    }
    .where a {
        color: var(--cds-link-primary, #78a9ff);
    }
    .bindings {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(14rem, 1fr));
        gap: 0.75rem 1rem;
        margin: 0.5rem 0 0;
        padding: 0;
        border: 0;
        min-width: 0;
    }
    .font {
        display: grid;
        grid-template-columns: minmax(0, 1fr) auto;
        gap: 0.5rem;
        align-items: end;
        margin-top: 1rem;
    }
    .problem {
        color: var(--cds-text-error, #da1e28);
    }
    .media {
        margin-top: 1rem;
        min-width: 0;
    }
    .media .medium {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 0.5rem;
        min-height: 2.5rem;
    }
    .format {
        color: var(--cds-text-secondary, #525252);
        font-size: 0.875rem;
    }
</style>
