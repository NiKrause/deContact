<script>
    /**
     * @component The business card a contact gets (business-cards.js), on their page: "Standard"
     * (the one of their circle, else our main card: circles.js businessCardOfContact), our main
     * card, or one of our other business cards, by the names we gave them. Only when we have
     * other business cards. A change saves at once and writes our card into their book again,
     * as that business card makes it (p2p-operations.js setBusinessCard). A business card we no
     * longer have shows as such: they get the main card until given another.
     */
    import { Select, SelectItem } from "carbon-components-svelte";
    import { aboutContact, circles, myAddressBook, orbitdb } from "../../stores.js";
    import { businessCardOfContact } from "#lib/card/circles.js";
    import { setBusinessCard } from "#lib/network/p2p-operations.js";
    import { ownCardOf } from "#lib/card/own.js";
    import { businessCardsOf } from "#lib/card/business-cards.js";
    import { entriesOf } from "#lib/card/entries.js";
    import { _ } from "#lib/i18n/index.js";

    /** @type {{ did: string }} */
    let { did } = $props();

    /** the values of the choice: none chosen (their circle's, else the main card), the main card chosen, or an id */
    const FOLLOW = "__follow";
    const MAIN = "__main";
    const own = $derived(ownCardOf($myAddressBook, $orbitdb?.identity?.id));
    const businessCards = $derived(businessCardsOf(own));
    const about = $derived($aboutContact.get(did));
    const current = $derived(about?.businessCard === undefined ? FOLLOW : about.businessCard === "" ? MAIN : about.businessCard);
    const gone = $derived(![FOLLOW, MAIN].includes(current) && !businessCards.some((businessCard) => businessCard.id === current));
    const defaultName = $derived(entriesOf(own).organization || $_("contacts.businessCard.default"));
    const nameOf = (businessCard, i) => businessCard.name || businessCard.organization || $_("form.businessCards.untitled", { n: i + 1 });
    /** what "Standard" gives them now: their circle's business card, else the main one */
    const standardName = $derived.by(() => {
        const id = businessCardOfContact({ circle: about?.circle }, $circles);
        const i = businessCards.findIndex((businessCard) => businessCard.id === id);
        return i >= 0 ? nameOf(businessCards[i], i) : defaultName;
    });
    let saving = $state(false);

    async function change(event) {
        const next = event.currentTarget.value;
        if (next === current) return;
        saving = true;
        try {
            await setBusinessCard(did, next === FOLLOW ? undefined : next === MAIN ? "" : next);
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
            <SelectItem value={FOLLOW} text={$_("contacts.businessCard.follow", { name: standardName })} />
            <SelectItem value={MAIN} text={defaultName} />
            {#each businessCards as businessCard, i (businessCard.id)}
                <SelectItem value={businessCard.id} text={nameOf(businessCard, i)} />
            {/each}
            {#if gone}<SelectItem value={current} text={$_("contacts.businessCard.gone")} />{/if}
        </Select>
    </section>
{/if}
