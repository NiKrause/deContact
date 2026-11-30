<script>
    /**
     * @component Saves a card as a vCard for the phone's own address book (#146): on the
     * invitee's form once the inviter's card is here, and on a contact's page. The vCard
     * carries the way back into deContact, the person's contact address on one of their
     * devices, where one is known (lib/card/vcard.js).
     */
    import { Button } from "carbon-components-svelte";
    import Download from "carbon-icons-svelte/lib/Download.svelte";
    import { saveVCard } from "#lib/card/save-vcard.js";
    import { vCardExtraOf } from "#lib/card/vcard-link.js";
    import { _, language } from "#lib/i18n/index.js";

    /** @type {{ card: any, peer?: string, label: string, testid?: string }} */
    let { card, peer = undefined, label, testid = "save-vcard" } = $props();

    let saving = $state(false);

    async function save() {
        saving = true;
        try {
            await saveVCard(card, vCardExtraOf(card, { peer, language: $language, tr: $_ }));
        } finally {
            saving = false;
        }
    }
</script>

<div class="vcard">
    <Button kind="tertiary" size="field" icon={Download} disabled={saving} data-testid={testid} on:click={save}>{label}</Button>
    <p class="help">{$_("vcard.help")}</p>
</div>

<style>
    .vcard {
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        gap: 0.25rem;
    }
    .help {
        color: var(--cds-text-secondary, #c6c6c6);
        font-size: 0.75rem;
    }
</style>
