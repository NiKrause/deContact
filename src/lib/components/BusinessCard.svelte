<script>
    /**
     * @component A card as its business card: its template (card/template.js), or the app's
     * default, filled with the card and shown as an image (card-template/render.js). A
     * template that cannot be rendered (from a newer app, broken) shows the default instead.
     *
     * The card is the one the reader has: our own on My card, a contact's as their copy in
     * our book holds it.
     */
    import { renderCard, canvasMeasure } from "#lib/card-template/render.js";
    import { BUILTINS, DEFAULT_TEMPLATE, variantsOf } from "#lib/card-template/builtins.js";
    import { entriesOf } from "#lib/card/entries.js";
    import { fullNameOf } from "#lib/card-template/fields.js";
    import { _ } from "#lib/i18n/index.js";

    /**
     * @type {{ card: any, variants?: readonly string[], orientation?: 'landscape' | 'portrait',
     *   language?: string, size?: 'full' | 'small', testid?: string }}
     *   variants: a template other than the card's (the form's preview of a design)
     */
    let { card, variants, orientation, language = "", size = "full", testid = "business-card" } = $props();

    const measure = canvasMeasure();
    const rendered = $derived.by(() => {
        const chosen = variants ?? variantsOf(card?.template);
        try {
            return renderCard(chosen, card ?? {}, { orientation, language, measure });
        } catch (error) {
            console.log("could not render the business card, showing the default:", error?.message);
            return renderCard(BUILTINS[DEFAULT_TEMPLATE], card ?? {}, { orientation, language, measure });
        }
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
    .small.landscape {
        width: 10rem;
    }
    .small.portrait,
    .small.square {
        height: 10rem;
        width: auto;
    }
</style>
