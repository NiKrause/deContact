<script>
    /**
     * @component A card as its business card: its template (card/template.js), or the app's
     * default, filled with the card and shown as an image (card-template/render.js). A
     * template that cannot be rendered (from a newer app, broken) shows the default instead.
     *
     * The card is the one the reader has: our own on My card, a contact's as their copy in
     * our book holds it.
     *
     * A template may move (CSS animation, docs/business-card-templates.md): it does at its
     * full size only, and not where the system asks for less motion.
     */
    import { canvasMeasure, lessMotion } from "#lib/card-template/render.js";
    import { templateOf } from "#lib/card/template.js";
    import { addDocumentFonts } from "#lib/fonts/document-fonts.js";
    import { renderBusinessCard } from "#lib/card-template/builtins.js";
    import { entriesOf } from "#lib/card/entries.js";
    import { fullNameOf } from "#lib/card-template/fields.js";
    import { _, language as uiLanguage } from "#lib/i18n/index.js";

    /**
     * @type {{ card: any, variants?: readonly string[], orientation?: 'landscape' | 'portrait',
     *   language?: string, size?: 'full' | 'small' | 'cover', testid?: string }}
     *   size cover: the card fills the box around it, behind something (the QR code)
     *   variants: a template other than the card's (the form's preview of a design)
     */
    let { card, variants, orientation, language = "", size = "full", testid = "business-card" } = $props();

    const measure = canvasMeasure();
    const still = $derived(size !== "full" || lessMotion());
    /** the card's own fonts in the page, for measuring: once they are, the card is fitted again */
    let fontsAdded = $state(0);
    $effect(() => {
        const fonts = templateOf(card?.template)?.fonts;
        if (fonts?.length) addDocumentFonts(fonts).then((changed) => changed && fontsAdded++);
    });
    const rendered = $derived.by(() => {
        void fontsAdded;
        return renderBusinessCard(card, { variants, orientation, language, locale: $uiLanguage, measure, still });
    });
    const name = $derived(fullNameOf(entriesOf(card)));
</script>

<img class="business-card {size} {rendered.orientation}" data-testid={testid} src={rendered.url}
     width={rendered.width} height={rendered.height}
     alt={name ? $_("card.businessCardOf", { name }) : $_("card.businessCard")} />

<style>
    .business-card {
        display: block;
        height: auto;
        border-radius: 0.75rem;
        box-shadow: 0 0.25rem 1rem rgba(0, 0, 0, 0.2);
        background: #fff;
    }
    .full.landscape {
        width: 100%;
        max-width: 34rem;
    }
    .full.portrait,
    .full.square {
        width: 100%;
        max-width: 22rem;
    }
    .cover {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        object-fit: cover;
        border-radius: 0;
        box-shadow: none;
    }
    .small.landscape {
        width: 10rem;
    }
    .small.portrait,
    .small.square {
        height: 10rem;
        width: auto;
    }
</style>
