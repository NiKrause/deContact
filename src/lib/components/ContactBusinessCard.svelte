<script>
    /**
     * @component The business card a contact gets (business-cards.js), on their page: our default
     * card or one of our other business cards, by the names we gave them. Only when we have
     * other business cards. A change saves at once and writes our card into their book again,
     * as that business card makes it (p2p-operations.js setBusinessCard). A business card we no
     * longer have shows as such: they get the default card until given another.
     */
    import { Select, SelectItem } from "carbon-components-svelte";
    import { aboutContact, myAddressBook, orbitdb } from "../../stores.js";
    import { setBusinessCard } from "#lib/network/p2p-operations.js";
    import { ownCardOf } from "#lib/card/own.js";
    import { businessCardsOf } from "#lib/card/business-cards.js";
    import { entriesOf } from "#lib/card/entries.js";
    import { _ } from "#lib/i18n/index.js";

    /** @type {{ did: string }} */
    let { did } = $props();

    const DEFAULT = "";
    const own = $derived(ownCardOf($myAddressBook, $orbitdb?.identity?.id));
    const businessCards = $derived(businessCardsOf(own));
    const current = $derived($aboutContact.get(did)?.businessCard ?? DEFAULT);
    const gone = $derived(current !== DEFAULT && !businessCards.some((businessCard) => businessCard.id === current));
    const defaultName = $derived(entriesOf(own).organization || $_("contacts.businessCard.default"));
    let saving = $state(false);

    async function change(event) {
        const next = event.currentTarget.value;
        if (next === current) return;
        saving = true;
        try {
            await setBusinessCard(did, next || undefined);
        } catch (error) {
            console.log("could not change the business card:", error?.message);
        } finally {
            saving = false;
        }
    }
</script>

{#if businessCards.length > 0}
    <section class="businessCard" data-testid="contact-business-card-choice">
        <Select size="xl" labelText={$_("contacts.businessCard.label")} helperText={$_("contacts.businessCard.help")} selected={current} disabled={saving} on:change={change}>
            <SelectItem value={DEFAULT} text={defaultName} />
            {#each businessCards as businessCard, i (businessCard.id)}
                <SelectItem value={businessCard.id} text={businessCard.name || businessCard.organization || $_("form.businessCards.untitled", { n: i + 1 })} />
            {/each}
            {#if gone}<SelectItem value={current} text={$_("contacts.businessCard.gone")} />{/if}
        </Select>
    </section>
{/if}
