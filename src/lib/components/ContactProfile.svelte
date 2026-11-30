<script>
    /**
     * @component The business card a contact gets (profiles.js), on their page: our default
     * card or one of our other business cards, by the names we gave them. Only when we have
     * other business cards. A change saves at once and writes our card into their book again,
     * as that business card makes it (p2p-operations.js setProfile). A business card we no
     * longer have shows as such: they get the default card until given another.
     */
    import { Select, SelectItem } from "carbon-components-svelte";
    import { aboutContact, myAddressBook, orbitdb } from "../../stores.js";
    import { setProfile } from "#lib/network/p2p-operations.js";
    import { ownCardOf } from "#lib/card/own.js";
    import { profilesOf } from "#lib/card/profiles.js";
    import { entriesOf } from "#lib/card/entries.js";
    import { _ } from "#lib/i18n/index.js";

    /** @type {{ did: string }} */
    let { did } = $props();

    const DEFAULT = "";
    const own = $derived(ownCardOf($myAddressBook, $orbitdb?.identity?.id));
    const profiles = $derived(profilesOf(own));
    const current = $derived($aboutContact.get(did)?.profile ?? DEFAULT);
    const gone = $derived(current !== DEFAULT && !profiles.some((profile) => profile.id === current));
    const defaultName = $derived(entriesOf(own).organization || $_("contacts.profile.default"));
    let saving = $state(false);

    async function change(event) {
        const next = event.currentTarget.value;
        if (next === current) return;
        saving = true;
        try {
            await setProfile(did, next || undefined);
        } catch (error) {
            console.log("could not change the business card:", error?.message);
        } finally {
            saving = false;
        }
    }
</script>

{#if profiles.length > 0}
    <section class="profile" data-testid="contact-profile">
        <Select size="xl" labelText={$_("contacts.profile.label")} helperText={$_("contacts.profile.help")} selected={current} disabled={saving} on:change={change}>
            <SelectItem value={DEFAULT} text={defaultName} />
            {#each profiles as profile, i (profile.id)}
                <SelectItem value={profile.id} text={profile.name || profile.organization || $_("form.profiles.untitled", { n: i + 1 })} />
            {/each}
            {#if gone}<SelectItem value={current} text={$_("contacts.profile.gone")} />{/if}
        </Select>
    </section>
{/if}
