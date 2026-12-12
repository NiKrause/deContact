<script>
    /**
     * @component The language of the app (#89), in the header: on every screen, also on the
     * first one and on an invitation, which come before anything else can be reached, and
     * which have no buttons of their own for it. A
     * globe-and-letters icon and the language's code (DE, EN); a tap opens the system's own
     * list with the languages by their names. At once, kept in this browser, offline (both
     * catalogues are in the bundle).
     *
     * The list is a native select, laid over what shows: a phone opens its own picker, and a
     * keyboard and a screen reader have a select named "Language".
     *
     * Its last entry is not a language: "Your language is missing?" opens a dialog that says
     * how to add one (LanguageMissing.svelte), and the list shows the language on screen again.
     */
    import Language from "carbon-icons-svelte/lib/Language.svelte";
    import ChevronDown from "carbon-icons-svelte/lib/ChevronDown.svelte";
    import { LOCALES, _, language, setLocale } from "#lib/i18n/index.js";
    import LanguageMissing from "./LanguageMissing.svelte";

    /** the value of the list's last entry: no language has this code */
    const MISSING = "missing";
    let missingOpen = $state(false);

    /** @param {Event & { currentTarget: HTMLSelectElement }} event */
    function choose(event) {
        const select = event.currentTarget;
        if (select.value !== MISSING) return setLocale(select.value);
        // not a language: the list goes back to the one on screen
        select.value = $language;
        missingOpen = true;
    }
</script>

<label class="language" data-testid="header-language-switch">
    <Language size={20} aria-hidden="true" />
    <span class="code" aria-hidden="true">{$language.toUpperCase()}</span>
    <ChevronDown size={16} aria-hidden="true" />
    <span class="visually-hidden">{$_("language.label")}</span>
    <select value={$language} onchange={choose} data-testid="header-language">
        {#each LOCALES as code (code)}
            <option value={code} lang={code}>{$_(`language.${code}`)}</option>
        {/each}
        <option value={MISSING}>{$_("language.missing.ask")}</option>
    </select>
</label>
<LanguageMissing bind:open={missingOpen} />

<style>
    .language {
        position: relative;
        display: flex;
        align-items: center;
        gap: 0.25rem;
        height: 100%;
        padding: 0 0.75rem;
        color: var(--cds-text-secondary, #525252);
        font-size: 0.875rem;
        cursor: pointer;
    }
    .language:hover {
        background-color: var(--cds-background-hover, #8d8d8d1f);
        color: var(--cds-text-primary, #161616);
    }
    .language:focus-within {
        outline: 2px solid var(--cds-focus, #0f62fe);
        outline-offset: -2px;
    }
    .code {
        font-weight: 600;
        letter-spacing: 0.02em;
    }
    /* over all of it, unseen: a tap anywhere on the control opens the list */
    select {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        margin: 0;
        border: 0;
        opacity: 0;
        font: inherit;
        /* 16 px: iOS Safari zooms into a smaller field */
        font-size: 1rem;
        cursor: pointer;
        appearance: none;
    }
    /* the list itself is the system's: dark on light, whatever the theme of the page */
    option {
        color: #161616;
        background: #ffffff;
    }
    .visually-hidden {
        position: absolute;
        width: 1px;
        height: 1px;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
    }
</style>
