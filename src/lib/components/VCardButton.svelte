<script>
    /**
     * @component A card out of deContact, on its details (a contact's page, My business
     * card): saved as a vCard for the phone's own address book (#146), and, with `share`,
     * handed on as a picture and a vCard through the phone's share sheet (card/share-card.js).
     * The vCard carries the way back into deContact, the person's contact address on one of
     * their devices, where one is known (lib/card/vcard.js).
     *
     * The business card on the whole screen (CardViewer.svelte) has neither: it is for
     * looking at the card.
     */
    import { Button } from "carbon-components-svelte";
    import Download from "carbon-icons-svelte/lib/Download.svelte";
    import Share from "carbon-icons-svelte/lib/Share.svelte";
    import { saveVCard, vCardFileOf } from "#lib/card/save-vcard.js";
    import { cardPng, shareFiles } from "#lib/card/share-card.js";
    import { vCardFileName } from "#lib/card/vcard.js";
    import { vCardExtraOf } from "#lib/card/vcard-link.js";
    import { canvasMeasure } from "#lib/card-template/render.js";
    import { renderBusinessCard } from "#lib/card-template/builtins.js";
    import { fullNameOf } from "#lib/card-template/fields.js";
    import { templateOf } from "#lib/card/template.js";
    import { entriesOf } from "#lib/card/entries.js";
    import { addDocumentFonts } from "#lib/fonts/document-fonts.js";
    import { _, language } from "#lib/i18n/index.js";

    /**
     * @type {{ card: any, peer?: string, label: string, help?: string, share?: boolean, testid?: string }}
     *   help: the line under the buttons; share: also the button that shares the card as a
     *   picture and a vCard
     */
    let { card, peer = undefined, label, help = undefined, share = false, testid = "save-vcard" } = $props();

    let working = $state(false);
    const extra = () => vCardExtraOf(card, { peer, language: $language, tr: $_ });

    async function save() {
        working = true;
        try {
            await saveVCard(card, extra());
        } finally {
            working = false;
        }
    }

    /** the card as a picture, standing still whatever its template does on the screen, and as a vCard */
    async function shareCard() {
        working = true;
        try {
            // the card's own fonts in the page first: its texts are fitted by measuring them
            const fonts = templateOf(card?.template)?.fonts;
            if (fonts?.length) await addDocumentFonts(fonts);
            const picture = renderBusinessCard(card, { locale: $language, measure: canvasMeasure(), still: true });
            const name = fullNameOf(entriesOf(card));
            const files = [await cardPng(picture, vCardFileName(card).replace(/\.vcf$/, "")), await vCardFileOf(card, extra())];
            await shareFiles(files, { title: name ? $_("card.businessCardOf", { name }) : $_("card.businessCard") });
        } catch (error) {
            console.log("could not share the card:", error?.message);
        } finally {
            working = false;
        }
    }
</script>

<div class="vcard">
    <div class="buttons">
        <Button kind="tertiary" size="field" icon={Download} disabled={working} data-testid={testid} on:click={save}>{label}</Button>
        {#if share}
            <Button kind="tertiary" size="field" icon={Share} disabled={working} data-testid="{testid}-share" on:click={shareCard}>{$_("vcard.share")}</Button>
        {/if}
    </div>
    <p class="help">{help ?? $_("vcard.help")}</p>
</div>

<style>
    .vcard {
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        gap: 0.25rem;
    }
    .buttons {
        display: flex;
        flex-wrap: wrap;
        gap: 0.5rem;
    }
    .buttons :global(.bx--btn) {
        margin: 0;
    }
    .help {
        color: var(--cds-text-secondary, #c6c6c6);
        font-size: 0.75rem;
    }
</style>
