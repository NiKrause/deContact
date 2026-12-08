<script>
    /**
     * @component "Your language is missing?": what the last entry of the header's language
     * list opens (HeaderLanguage.svelte). A language is one file of texts; whoever wants the
     * app in theirs translates it and sends it, as a pull request or by email. The guide is a
     * page of the repository (lib/guides.js); the address is the one the imprint names
     * (lib/legal/legal.js).
     *
     * A dialog, not a link in the list: a native select holds no link, and a tab opened from
     * its change is a pop-up some browsers stop.
     */
    import { Modal } from "carbon-components-svelte";
    import { _ } from "#lib/i18n/index.js";
    import { LANGUAGE_GUIDE } from "#lib/guides.js";
    import { OPERATOR } from "#lib/legal/legal.js";

    /** @type {{ open?: boolean }} */
    let { open = $bindable(false) } = $props();

    const mail = $derived(`mailto:${OPERATOR.email}?subject=${encodeURIComponent($_("language.missing.subject"))}`);
</script>

<Modal
    bind:open
    passiveModal
    size="sm"
    modalHeading={$_("language.missing.ask")}
    iconDescription={$_("common.close")}
    data-testid="language-missing">
    <p>{$_("language.missing.text")}</p>
    <ul class="ways">
        <li><a href={LANGUAGE_GUIDE} target="_blank" rel="noopener noreferrer" data-testid="language-guide">{$_("language.missing.guide")}</a></li>
        <li><a href={mail} data-testid="language-mail">{$_("language.missing.mail")}</a></li>
    </ul>
</Modal>

<style>
    .ways {
        margin-top: 1rem;
        display: flex;
        flex-direction: column;
        gap: 0.5rem;
    }
</style>
