<script>
    /**
     * @component The entries of a card or of one of its other business cards (#109,
     * business-cards.js), in the card form: each kind with entries (phones, emails, addresses,
     * social profiles), each entry with its label, and "Add …" for more. A kind without
     * entries is only its "Add …" button.
     *
     * An address has its fields in each of the card's other languages below it
     * (languages.js), for a bilingual card: folded, and open from the start where they hold
     * something, so that a second language does not double every address on screen. Its
     * country is picked from a list (CountryPicker.svelte), once: the app names it in every
     * language.
     *
     * `record` is bound: the form's card, or one of its other business cards. Field ids start
     * with `prefix`, so that the card's and each business card's are distinct (the card's have
     * none).
     */
    import { tick } from "svelte";
    import { Button, Select, SelectItem, TextInput } from "carbon-components-svelte";
    import Add from "carbon-icons-svelte/lib/Add.svelte";
    import Close from "carbon-icons-svelte/lib/Close.svelte";
    import { ADDRESS_FIELDS, ADDRESS_LABELS, EMAIL_LABELS, MAX_ENTRIES, MAX_LENGTH, NETWORKS, PHONE_LABELS, handleHintKey, newEntry, profileLink } from "#lib/card/entries.js";
    import { lengthOf } from "#lib/card/text.js";
    import { isCountryCode } from "#lib/card/countries.js";
    import CountryPicker from "./CountryPicker.svelte";
    import { _ } from "#lib/i18n/index.js";

    /**
     * @type {{ record: Record<string, any>, prefix?: string, fill?: (token: string) => string,
     *   languages?: string[], languageName?: (tag: string) => string }}
     */
    let { record = $bindable(), prefix = "", fill = () => "off", languages = [], languageName = (tag) => tag } = $props();

    /** the kinds in the order of the form, each with its labels and its texts */
    const KINDS = [
        { kind: "phones", one: "phone", labels: PHONE_LABELS },
        { kind: "emails", one: "email", labels: EMAIL_LABELS },
        { kind: "addresses", one: "address", labels: ADDRESS_LABELS },
        { kind: "social", one: "profile", labels: NETWORKS }
    ];
    const entriesOfKind = (card, kind) => (Array.isArray(card?.[kind]) ? card[kind] : []);
    const withEntries = $derived(KINDS.filter(({ kind }) => entriesOfKind(record, kind).length > 0));
    const withoutEntries = $derived(KINDS.filter(({ kind }) => entriesOfKind(record, kind).length === 0));

    /** a new, empty entry at the end, with its default label; its first field gets the focus */
    async function add(kind) {
        const entries = entriesOfKind(record, kind);
        if (entries.length >= MAX_ENTRIES) return;
        record = { ...record, [kind]: [...entries, newEntry(kind, entries.length)] };
        await tick();
        document.getElementById(`${prefix}${kind}-${entries.length}`)?.focus();
    }
    function remove(kind, index) {
        record = { ...record, [kind]: entriesOfKind(record, kind).filter((_, i) => i !== index) };
    }

    /**
     * A field of an entry, changed: a new entry in a new list in a new record, never the old
     * ones changed in place, so that everything that shows them (a warning, the parent form)
     * sees the change.
     */
    function setEntry(kind, index, field, value) {
        record = { ...record, [kind]: entriesOfKind(record, kind).map((entry, i) => (i === index ? { ...entry, [field]: value } : entry)) };
    }
    /** the two halves of a binding of one field of an entry: `bind:value={getter(…), setter(…)}` */
    const getter = (kind, index, field) => () => entriesOfKind(record, kind)[index]?.[field] ?? "";
    const setter = (kind, index, field) => (value) => setEntry(kind, index, field, value);

    /** an address field in another language, typed: the address gets it under `alt` */
    function setAlt(index, language, field, value) {
        const addresses = entriesOfKind(record, "addresses").map((address, i) => {
            if (i !== index) return address;
            const alt = { ...(address.alt ?? {}) };
            alt[language] = { ...(alt[language] ?? {}), [field]: value ?? "" };
            return { ...address, alt };
        });
        record = { ...record, addresses };
    }
    const altValue = (address, language, field) => address?.alt?.[language]?.[field] ?? "";
    /** open from the start where it holds something; after that the person decides */
    const openIfFilled = (node, filled) => {
        if (filled) node.open = true;
    };
    const hasAlt = (address, language) => ADDRESS_FIELDS.some((field) => altValue(address, language, field).trim() !== "");
    /**
     * The fields of an address in another language: no country where the address has a code,
     * whose name the app gives in every language; a country kept as text, from before, has it.
     *
     * @param {{ countryRegion?: string } | undefined} address
     */
    const altFields = (address) => (isCountryCode(address?.countryRegion) ? ADDRESS_FIELDS.filter((field) => field !== "countryRegion") : ADDRESS_FIELDS);

    const tooLong = (value, max) => lengthOf(value) > max;
    /** a label or a network in words */
    const labelText = (tr, label) => tr(`card.labels.${label}`);
    const networkText = (tr, network) => tr(`card.networks.${network}`);
    /** what a handle of the network looks like, as the field's placeholder */
    const handleHint = (tr, network) => tr(handleHintKey(network));
    /** a handle that is no profile of its network: it shows as text, and the form says so */
    const notALink = (profile) => profile.network !== "other" && profile.handle.trim() !== "" && !profileLink(profile);
    /** the label of an address field, and its key in MAX_LENGTH */
    const ADDRESS_TEXTS = { street: "form.street", postalCode: "form.zipCode", city: "form.city", countryRegion: "form.country" };
</script>

{#each withEntries as { kind, one, labels } (kind)}
    <fieldset class="kind" data-testid="{prefix}kind-{kind}">
        <legend class="bx--label">{$_(`form.kinds.${kind}`)}</legend>
        {#each record[kind] as entry, i (i)}
            <div class="entry" class:address={kind === "addresses"} data-testid="{prefix}entry-{kind}">
                {#if kind === "social"}
                    <Select size="xl" hideLabel labelText={$_("form.networkOf", { n: i + 1 })} bind:selected={getter("social", i, "network"), setter("social", i, "network")}>
                        {#each labels as network (network)}<SelectItem value={network} text={networkText($_, network)} />{/each}
                    </Select>
                {:else}
                    <Select size="xl" hideLabel labelText={$_(`form.labelOf.${one}`, { n: i + 1 })} bind:selected={getter(kind, i, "label"), setter(kind, i, "label")}>
                        {#each labels as label (label)}<SelectItem value={label} text={labelText($_, label)} />{/each}
                    </Select>
                {/if}

                {#if kind === "phones"}
                    <TextInput id="{prefix}phones-{i}" size="xl" hideLabel labelText={$_("form.entryOf.phone", { n: i + 1 })} placeholder={$_("form.phonePlaceholder")}
                               type="tel" inputmode="tel" autocomplete={fill("tel")}
                               invalid={tooLong(entry.value, MAX_LENGTH.phone)} invalidText={$_("form.tooLong", { max: MAX_LENGTH.phone })}
                               bind:value={getter("phones", i, "value"), setter("phones", i, "value")} />
                {:else if kind === "emails"}
                    <TextInput id="{prefix}emails-{i}" size="xl" hideLabel labelText={$_("form.entryOf.email", { n: i + 1 })} placeholder={$_("form.emailPlaceholder")}
                               type="email" inputmode="email" autocomplete={fill("email")}
                               invalid={tooLong(entry.value, MAX_LENGTH.email)} invalidText={$_("form.tooLong", { max: MAX_LENGTH.email })}
                               bind:value={getter("emails", i, "value"), setter("emails", i, "value")} />
                {:else if kind === "social"}
                    <TextInput id="{prefix}social-{i}" size="xl" hideLabel labelText={$_("form.entryOf.profile", { n: i + 1 })} placeholder={handleHint($_, entry.network)}
                               inputmode={entry.network === "website" ? "url" : undefined} autocapitalize="off" spellcheck="false"
                               invalid={tooLong(entry.handle, MAX_LENGTH.handle)} invalidText={$_("form.tooLong", { max: MAX_LENGTH.handle })}
                               warn={notALink(entry)} warnText={$_("form.notALink", { network: networkText($_, entry.network) })}
                               bind:value={getter("social", i, "handle"), setter("social", i, "handle")} />
                {/if}

                <span class="remove">
                    <Button kind="ghost" icon={Close} iconDescription={$_(`form.removeEntry.${one}`, { n: i + 1 })} tooltipPosition="left" on:click={() => remove(kind, i)} />
                </span>

                {#if kind === "addresses"}
                    <div class="address-fields">
                        <TextInput id="{prefix}addresses-{i}" data-cy="txtStreet" size="xl" labelText={$_("form.street")} placeholder={$_("form.streetPlaceholder")} autocomplete={fill("street-address")}
                                   invalid={tooLong(entry.street, MAX_LENGTH.street)} invalidText={$_("form.tooLong", { max: MAX_LENGTH.street })}
                                   bind:value={getter("addresses", i, "street"), setter("addresses", i, "street")} />
                        <div class="pair postal">
                            <TextInput data-cy="txtZipCode" size="xl" labelText={$_("form.zipCode")} placeholder={$_("form.zipCodePlaceholder")} autocomplete={fill("postal-code")}
                                       invalid={tooLong(entry.postalCode, MAX_LENGTH.postalCode)} invalidText={$_("form.tooLong", { max: MAX_LENGTH.postalCode })}
                                       bind:value={getter("addresses", i, "postalCode"), setter("addresses", i, "postalCode")} />
                            <TextInput data-cy="txtCity" size="xl" labelText={$_("form.city")} placeholder={$_("form.cityPlaceholder")} autocomplete={fill("address-level2")}
                                       invalid={tooLong(entry.city, MAX_LENGTH.city)} invalidText={$_("form.tooLong", { max: MAX_LENGTH.city })}
                                       bind:value={getter("addresses", i, "city"), setter("addresses", i, "city")} />
                        </div>
                        <!-- picked from a list: a code, its name in every language (card/countries.js) -->
                        <CountryPicker size="xl" labelText={$_("form.country")} placeholder={$_("form.countryPlaceholder")} autocomplete={fill("country-name")}
                                       bind:value={getter("addresses", i, "countryRegion"), setter("addresses", i, "countryRegion")} />
                        {#each languages as language (language)}
                            <!-- the address in another language: what a bilingual card shows on its other side; the country's name comes with its code -->
                            <details class="in-language" use:openIfFilled={hasAlt(entry, language)} data-testid="{prefix}address-{i}-in-{language}">
                                <summary>{$_("form.addressIn", { language: languageName(language) })}</summary>
                                <div class="pair">
                                    {#each altFields(entry) as field (field)}
                                        <TextInput size="xl" labelText={$_(ADDRESS_TEXTS[field])} lang={language} dir="auto" autocomplete="off"
                                                   value={altValue(entry, language, field)}
                                                   invalid={tooLong(altValue(entry, language, field), MAX_LENGTH[field])} invalidText={$_("form.tooLong", { max: MAX_LENGTH[field] })}
                                                   on:input={(event) => setAlt(i, language, field, event.detail)} />
                                    {/each}
                                </div>
                            </details>
                        {/each}
                    </div>
                {/if}
            </div>
        {/each}
        {#if record[kind].length < MAX_ENTRIES}
            <div class="add"><Button kind="ghost" icon={Add} on:click={() => add(kind)}>{$_(`form.more.${one}`)}</Button></div>
        {/if}
    </fieldset>
{/each}

{#if withoutEntries.length}
    <div class="add more" data-testid="{prefix}add-entries">
        {#each withoutEntries as { kind, one } (kind)}
            <Button kind="ghost" icon={Add} on:click={() => add(kind)}>{$_(`form.more.${one}`)}</Button>
        {/each}
    </div>
{/if}

<style>
    .kind {
        display: flex;
        flex-direction: column;
        gap: 0.5rem;
        margin: 0;
        padding: 0;
        border: 0;
        min-width: 0;
    }
    .in-language {
        padding-inline-start: 1rem;
        border-inline-start: 2px solid var(--cds-border-subtle-01, #c6c6c6);
    }
    .in-language summary {
        min-height: 2.5rem;
        padding: 0.625rem 0;
        color: var(--cds-link-primary, #78a9ff);
        font-size: 0.875rem;
        cursor: pointer;
    }
    .in-language summary:focus-visible {
        outline: 2px solid var(--cds-focus, #fff);
        outline-offset: 2px;
    }
    .in-language[open] summary {
        margin-bottom: 0.5rem;
    }
    /* one column on a phone, two side by side from about 600 px (#109) */
    .pair {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(15rem, 1fr));
        gap: 1rem;
    }
    /* the postal code beside its city, on a phone too */
    .pair.postal {
        grid-template-columns: minmax(6rem, 1fr) minmax(0, 2fr);
    }
    /* the label, the field, the remove button; an address has its fields below */
    .entry {
        display: grid;
        grid-template-columns: minmax(6.5rem, 9rem) minmax(0, 1fr) auto;
        gap: 0.5rem;
        align-items: start;
    }
    .entry.address .remove {
        grid-column: 3;
    }
    .address-fields {
        grid-column: 1 / -1;
        display: flex;
        flex-direction: column;
        gap: 1rem;
        padding-bottom: 0.5rem;
    }
    .add {
        display: flex;
        flex-wrap: wrap;
        gap: 0.5rem;
    }
    .add :global(.bx--btn),
    .entry :global(.bx--btn) {
        margin: 0;
    }
</style>
