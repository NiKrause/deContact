<script>
    /**
     * @component The design of a business card, in the card form: the app's own templates
     * (card-template/builtins.js), each as a small preview of the card with what the form
     * holds now, and whether it is landscape, portrait or turns with the phone. A design of
     * the owner's own (phase 6) stays as a choice of its own.
     */
    import BusinessCard from "./BusinessCard.svelte";
    import { BUILTINS, BUILTIN_IDS, builtinOf } from "#lib/card-template/builtins.js";
    import { variantFor } from "#lib/card-template/render.js";
    import { templateOf } from "#lib/card/template.js";
    import { _ } from "#lib/i18n/index.js";

    /**
     * @type {{ card: any, template: any, onchange: (template: any) => void, name: string, testid?: string }}
     *   card: the card as the preview shows it; template: the one chosen now; name: the radio
     *   group's, one per card in the form
     */
    let { card, template, onchange, name, testid = "design" } = $props();

    const chosen = $derived(builtinOf(template) ?? "own");
    const own = $derived.by(() => {
        const checked = templateOf(template);
        return checked && "variants" in checked ? checked : undefined;
    });
    /** how a design is shown: in its one format, or turning with the phone */
    const formatOf = (variants) => (variants.length > 1 ? "turns" : variantFor(variants).orientation === "portrait" ? "portrait" : "landscape");
</script>

<fieldset class="design" data-testid={testid}>
    <legend class="bx--label">{$_("form.design.legend")}</legend>
    <div class="choices">
        {#each BUILTIN_IDS as id (id)}
            <label class="choice" class:chosen={chosen === id}>
                <input type="radio" {name} value={id} checked={chosen === id} onchange={() => onchange({ v: 1, builtin: id })} />
                <BusinessCard {card} variants={BUILTINS[id]} size="small" testid="{testid}-{id}" />
                <span class="text">
                    <span class="name">{$_(`form.design.templates.${id}`)}</span>
                    <span class="format">{$_(`form.design.${formatOf(BUILTINS[id])}`)}</span>
                </span>
            </label>
        {/each}
        {#if own}
            <label class="choice" class:chosen={chosen === "own"}>
                <input type="radio" {name} value="own" checked={chosen === "own"} onchange={() => onchange(own)} />
                <BusinessCard {card} variants={own.variants} size="small" testid="{testid}-own" />
                <span class="text">
                    <span class="name">{$_("form.design.own")}</span>
                    <span class="format">{$_(`form.design.${formatOf(own.variants)}`)}</span>
                </span>
            </label>
        {/if}
    </div>
</fieldset>

<style>
    .design {
        margin: 0;
        padding: 0;
        border: 0;
        min-width: 0;
    }
    .choices {
        display: flex;
        flex-wrap: wrap;
        gap: 1rem;
        align-items: flex-end;
    }
    .choice {
        display: flex;
        flex-direction: column;
        gap: 0.5rem;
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
    .text {
        display: flex;
        flex-direction: column;
    }
    .format {
        color: var(--cds-text-secondary, #525252);
        font-size: 0.875rem;
    }
</style>
