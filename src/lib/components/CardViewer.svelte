<script>
    /**
     * @component A business card on the whole screen (docs/business-card-templates.md,
     * Screens): right after an invitation and from a contact's page.
     *
     * - Orientation (decision 8, builtins.js viewOf): the card in its template's format; a
     *   template with a variant for each format follows the device. Held the other way, the
     *   screen is locked to the format where the browser can (Android, in full screen), else the
     *   whole view, its sheet included, is turned 90°, and the person turns the phone.
     * - A tap on the card brings up the sheet from below, the card blurred behind it: save as
     *   vCard, share (the picture and the vCard), the card's other languages, and what the
     *   place adds (`actions`). A tap on the card again, or Escape, puts it away; Escape again,
     *   or the close button that is always there, closes the view.
     * - Two sides (builtins.js coverOf): a template with a cover shows it first, a greeting
     *   say. A tap turns the card over to the card itself; from there a tap brings the sheet
     *   as always. The button with the two arrows turns it back and forth at any time.
     * - A melody (builtins.js melodyOf): the button with the note plays it once, like a music
     *   box (music-box.js), and stops it. Never by itself: a phone that starts to play in a
     *   meeting is no gift.
     * - Moving is softened, and only fades where the system asks for less motion; a template
     *   that moves by itself stands still then.
     */
    import { onMount, tick } from "svelte";
    import Close from "carbon-icons-svelte/lib/Close.svelte";
    import Share from "carbon-icons-svelte/lib/Share.svelte";
    import Download from "carbon-icons-svelte/lib/Download.svelte";
    import Music from "carbon-icons-svelte/lib/Music.svelte";
    import MusicRemove from "carbon-icons-svelte/lib/MusicRemove.svelte";
    import Renew from "carbon-icons-svelte/lib/Renew.svelte";
    import { canvasMeasure, lessMotion } from "#lib/card-template/render.js";
    import { playMelody } from "#lib/card-template/music-box.js";
    import { templateOf } from "#lib/card/template.js";
    import { addDocumentFonts } from "#lib/fonts/document-fonts.js";
    import { formatsOf, melodyOf, renderBusinessCard, renderCover, viewOf } from "#lib/card-template/builtins.js";
    import { fullNameOf } from "#lib/card-template/fields.js";
    import { entriesOf } from "#lib/card/entries.js";
    import { languageName, languagesIn } from "#lib/card/languages.js";
    import { vCardFileOf, download } from "#lib/card/save-vcard.js";
    import { cardPng, shareFiles } from "#lib/card/share-card.js";
    import { vCardFileName } from "#lib/card/vcard.js";
    import { _, language as uiLanguage } from "#lib/i18n/index.js";

    /**
     * @type {{ card: any, onclose: () => void, vcard?: { link?: string, note?: string },
     *   actions?: import('svelte').Snippet<[() => void]>, cta?: import('svelte').Snippet<[() => void]>,
     *   testid?: string, tapped?: boolean, saveable?: boolean }}
     *   vcard: the way back into deContact for the vCard (VCardButton.svelte);
     *   saveable: whether the sheet offers the vCard. Not in an invitation: there the person
     *   came for the card itself, and a copy for the phone's address book is offered later, on
     *   the contact's page;
     *   actions: more buttons for the sheet, given a function that closes the view;
     *   cta: the one thing to do next, under the card, given the same function. It comes in by
     *   itself a moment after the card, so somebody here for the first time sees a way on
     *   without knowing that a tap brings the sheet (OnBoarding.svelte); it goes while the
     *   sheet is up;
     *   tapped: opened by a tap. A view that opened by itself (the inviter's card as it
     *   arrives, OnBoarding.svelte) asks for no full screen: it would take the screen from
     *   whatever the person is doing, the form they type in
     */
    let { card, onclose, vcard = {}, actions, cta, testid = "card-viewer", tapped = true, saveable = true } = $props();

    const measure = canvasMeasure();
    /** the card's own fonts in the page, for measuring: once they are, the card is fitted again */
    let fontsAdded = $state(0);
    $effect(() => {
        const fonts = templateOf(card?.template)?.fonts;
        if (fonts?.length) addDocumentFonts(fonts).then((changed) => changed && fontsAdded++);
    });
    /** the device, as it is held now */
    let device = $state(portraitNow() ? "portrait" : "landscape");
    let locked = $state(false);
    let sheet = $state(false);
    /** the language the card is shown in: '' its default */
    let shownLanguage = $state("");
    let working = $state(false);
    /** @type {HTMLButtonElement | undefined} */
    let cardButton = $state();

    function portraitNow() {
        return typeof matchMedia === "function" ? matchMedia("(orientation: portrait)").matches : false;
    }

    const formats = $derived(formatsOf(card));
    /**
     * Only a screen one can turn in the hand is turned for the card: on a monitor a portrait
     * card stands upright and a landscape card lies, as they are, never on their side.
     */
    const turnable = typeof matchMedia === "function" && matchMedia("(pointer: coarse)").matches;
    const view = $derived(viewOf(formats, device, { locked: locked || !turnable }));
    const still = lessMotion();
    const rendered = $derived.by(() => {
        void fontsAdded;
        return renderBusinessCard(card, { orientation: view.shown === "square" ? undefined : view.shown, language: shownLanguage, measure, still });
    });
    /** the other side of the card, shown first: a template's cover, if it has one */
    const cover = $derived.by(() => {
        void fontsAdded;
        return renderCover(card, { orientation: view.shown === "square" ? undefined : view.shown, language: shownLanguage, measure, still });
    });
    /** which side is up, where there are two: the cover first */
    let side = $state("cover");
    const onCover = $derived(Boolean(cover) && side === "cover");
    function turnOver() {
        sheet = false;
        side = side === "cover" ? "card" : "cover";
    }
    /** a tap on the card: the cover turns over; the card brings its sheet, or puts it away */
    function tapCard() {
        if (onCover) turnOver();
        else sheet = !sheet;
    }

    const melody = $derived(melodyOf(card?.template));
    /** the music box while it plays @type {{ stop: () => void } | undefined} */
    let playing = $state();
    function toggleMelody() {
        if (playing) {
            playing.stop();
            playing = undefined;
            return;
        }
        try {
            playing = playMelody(melody, { onended: () => (playing = undefined) });
        } catch (error) {
            console.log("could not play the melody:", error?.message);
        }
    }
    const entries = $derived(entriesOf(card));
    const name = $derived(fullNameOf(entries));
    /** the card's languages: its default first, then the others */
    const languages = $derived(languagesIn(entries.alt).length > 0 ? ["", ...languagesIn(entries.alt)] : []);
    const nameOfLanguage = (tag) => (tag ? languageName(tag, $uiLanguage) : entries.lang ? languageName(entries.lang, $uiLanguage) : $_("viewer.defaultLanguage"));

    onMount(() => {
        const media = typeof matchMedia === "function" ? matchMedia("(orientation: portrait)") : undefined;
        const turned = () => (device = portraitNow() ? "portrait" : "landscape");
        media?.addEventListener("change", turned);
        const opener = document.activeElement;
        tick().then(() => cardButton?.focus());
        if (tapped) lockToFormat();
        return () => {
            media?.removeEventListener("change", turned);
            playing?.stop();
            unlock();
            if (opener instanceof HTMLElement) opener.focus();
        };
    });

    /**
     * Full screen, locked to the card's format: only where the browser allows it, after a tap
     * (an Android phone). Anything else turns the view in CSS.
     *
     * Only a view opened by a tap asks (`tapped`). Full screen that we asked for stays only
     * with the lock: where the lock fails (a desktop), the window is left as it was.
     */
    async function lockToFormat() {
        const format = formats.length === 1 && formats[0] !== "square" ? formats[0] : undefined;
        if (!format || typeof screen === "undefined" || typeof screen.orientation?.lock !== "function") return;
        let enteredFullscreen = false;
        try {
            if (!document.fullscreenElement) {
                await document.documentElement.requestFullscreen?.({ navigationUI: "hide" });
                enteredFullscreen = Boolean(document.fullscreenElement);
            }
            await screen.orientation.lock(format);
            locked = true;
        } catch {
            locked = false;
            if (enteredFullscreen && document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
        }
    }
    function unlock() {
        try {
            if (locked) screen.orientation.unlock();
        } catch {
            // nothing was locked
        }
        if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
        locked = false;
    }

    function close() {
        sheet = false;
        onclose();
    }
    function keydown(event) {
        if (event.key !== "Escape") return;
        event.preventDefault();
        if (sheet) sheet = false;
        else close();
    }

    const fileName = $derived(vCardFileName(card).replace(/\.vcf$/, ""));
    async function saveVCard() {
        working = true;
        try {
            download(await vCardFileOf(card, { ...vcard, language: shownLanguage }));
        } finally {
            working = false;
        }
    }
    async function share() {
        working = true;
        try {
            // the picture stands still, whatever the template does on the screen
            const picture = renderBusinessCard(card, { orientation: view.shown === "square" ? undefined : view.shown, language: shownLanguage, measure, still: true });
            const files = [await cardPng(picture, fileName), await vCardFileOf(card, { ...vcard, language: shownLanguage })];
            await shareFiles(files, { title: name ? $_("card.businessCardOf", { name }) : $_("card.businessCard") });
        } catch (error) {
            console.log("could not share the card:", error?.message);
        } finally {
            working = false;
        }
    }
</script>

<svelte:window onkeydown={keydown} />

<div class="viewer" class:with-cta={Boolean(cta)} role="dialog" aria-modal="true" aria-label={name ? $_("card.businessCardOf", { name }) : $_("card.businessCard")} data-testid={testid}>
    <div class="stage" class:turned={view.turned} class:with-sheet={sheet} data-shown={view.shown} data-turned={view.turned} data-side={cover ? side : undefined}>
        <button type="button" class="card" bind:this={cardButton} onclick={tapCard}
                aria-expanded={onCover ? undefined : sheet} aria-label={$_(onCover ? "viewer.turnToCard" : sheet ? "viewer.hideOptions" : "viewer.showOptions")} data-testid="{testid}-card">
            {#if cover}
                <!-- two sides, back to back: the cover up first, the card behind it -->
                <span class="sides" class:over={side === "card"}>
                    <img src={cover.url} width={cover.width} height={cover.height} alt={name ? $_("viewer.coverOf", { name }) : $_("viewer.cover")}
                         class="front {cover.orientation}" aria-hidden={side === "card"} data-testid="{testid}-cover" />
                    <img src={rendered.url} width={rendered.width} height={rendered.height} alt={name ? $_("card.businessCardOf", { name }) : $_("card.businessCard")}
                         class="back {rendered.orientation}" aria-hidden={side === "cover"} data-testid="{testid}-image" />
                </span>
            {:else}
                <img src={rendered.url} width={rendered.width} height={rendered.height} alt={name ? $_("card.businessCardOf", { name }) : $_("card.businessCard")}
                     class={rendered.orientation} data-testid="{testid}-image" />
            {/if}
        </button>

        {#if cover || melody}
            <div class="extras">
                {#if cover}
                    <button type="button" class="round" onclick={turnOver} aria-label={$_(side === "cover" ? "viewer.turnToCard" : "viewer.turnToCover")} data-testid="{testid}-turn">
                        <Renew size={24} />
                    </button>
                {/if}
                {#if melody}
                    <button type="button" class="round" class:on={Boolean(playing)} onclick={toggleMelody} aria-pressed={Boolean(playing)} aria-label={$_(playing ? "viewer.stopMelody" : "viewer.playMelody")} data-testid="{testid}-melody">
                        {#if playing}<MusicRemove size={24} />{:else}<Music size={24} />{/if}
                    </button>
                {/if}
            </div>
        {/if}

        <button type="button" class="close" onclick={close} aria-label={$_("viewer.close")} data-testid="{testid}-close">
            <Close size={24} />
        </button>

        <div class="sheet" class:open={sheet} aria-hidden={!sheet} inert={!sheet} data-testid="{testid}-sheet">
            {#if name}<p class="who">{name}</p>{/if}
            {#if languages.length}
                <div class="languages" role="group" aria-label={$_("viewer.languages")}>
                    {#each languages as tag (tag)}
                        <button type="button" class="chip" aria-pressed={shownLanguage === tag} lang={tag || entries.lang || undefined}
                                onclick={() => (shownLanguage = tag)}>{nameOfLanguage(tag)}</button>
                    {/each}
                </div>
            {/if}
            <div class="actions">
                {@render actions?.(close)}
                <button type="button" class="bx--btn bx--btn--secondary" disabled={working} onclick={share} data-testid="{testid}-share">
                    {$_("viewer.share")}<Share class="bx--btn__icon" size={16} />
                </button>
                {#if saveable}
                    <button type="button" class="bx--btn bx--btn--tertiary" disabled={working} onclick={saveVCard} data-testid="{testid}-vcard">
                        {$_("vcard.save")}<Download class="bx--btn__icon" size={16} />
                    </button>
                {/if}
                <button type="button" class="bx--btn bx--btn--ghost" onclick={close}>{$_("viewer.close")}</button>
            </div>
        </div>
    </div>
    {#if cta}
        <!-- outside the stage: upright at the bottom of the screen, also when the view is turned -->
        <div class="cta" class:away={sheet} inert={sheet} data-testid="{testid}-cta">
            {@render cta(close)}
            <p>{$_(onCover ? "viewer.tapToTurn" : "viewer.tapForMore")}</p>
        </div>
    {/if}
</div>

<style>
    .viewer {
        position: fixed;
        inset: 0;
        z-index: 9000;
        overflow: hidden;
        background: #0b0b0c;
        animation: appear 220ms ease-out;
    }
    /* the view: the screen, or the screen turned 90° when the card's format is the other one */
    .stage {
        position: absolute;
        inset: 0;
        display: flex;
        align-items: center;
        justify-content: center;
    }
    .stage.turned {
        inset: auto;
        top: 0;
        left: 100%;
        width: 100dvh;
        height: 100dvw;
        transform: rotate(90deg);
        transform-origin: top left;
    }
    .card {
        display: flex;
        align-items: center;
        justify-content: center;
        width: 100%;
        height: 100%;
        padding: 4%;
        border: 0;
        background: none;
        cursor: pointer;
    }
    .card img {
        max-width: 100%;
        max-height: 100%;
        width: auto;
        height: auto;
        object-fit: contain;
        border-radius: 1rem;
        box-shadow: 0 1rem 3rem rgba(0, 0, 0, 0.5);
        transition:
            filter 280ms ease,
            transform 280ms cubic-bezier(0.2, 0.8, 0.2, 1);
    }
    .with-sheet .card img {
        filter: blur(4px) brightness(0.7);
        transform: scale(0.97);
    }
    /* two sides, back to back in the card's place; turning the card over turns both */
    .card {
        perspective: 1400px;
    }
    .sides {
        position: relative;
        display: block;
        width: 100%;
        height: 100%;
        transform-style: preserve-3d;
        transition: transform 800ms cubic-bezier(0.3, 0.7, 0.2, 1);
    }
    .sides.over {
        transform: rotateY(180deg);
    }
    .sides img {
        position: absolute;
        inset: 0;
        margin: auto;
        backface-visibility: hidden;
        -webkit-backface-visibility: hidden;
    }
    .sides .back {
        transform: rotateY(180deg);
    }
    .with-sheet .sides .back {
        transform: rotateY(180deg) scale(0.97);
    }
    /* what a template has beside its card: turning it over, its melody */
    .extras {
        position: absolute;
        top: max(0.75rem, env(safe-area-inset-top));
        left: max(0.75rem, env(safe-area-inset-left));
        display: flex;
        gap: 0.5rem;
    }
    .round {
        display: flex;
        padding: 0.5rem;
        border: 0;
        border-radius: 50%;
        color: #fff;
        background: rgba(255, 255, 255, 0.15);
        cursor: pointer;
    }
    .round.on {
        color: #161616;
        background: #fff;
    }
    .round:focus-visible {
        outline: 2px solid #fff;
        outline-offset: 2px;
    }
    /* the focus on the card, not around the whole screen */
    .card:focus-visible {
        outline: none;
    }
    .card:focus-visible img {
        outline: 3px solid #fff;
        outline-offset: 4px;
    }
    .close {
        position: absolute;
        top: max(0.75rem, env(safe-area-inset-top));
        right: max(0.75rem, env(safe-area-inset-right));
        display: flex;
        padding: 0.5rem;
        border: 0;
        border-radius: 50%;
        color: #fff;
        background: rgba(255, 255, 255, 0.15);
        cursor: pointer;
    }
    .close:focus-visible {
        outline: 2px solid #fff;
    }
    /* room under the card for the way on: at the bottom of the screen, which is the right end of a turned stage */
    .with-cta .card {
        padding-bottom: calc(4% + 5rem);
    }
    .with-cta .turned .card {
        padding-bottom: 4%;
        padding-right: calc(4% + 5rem);
    }
    /* the one thing to do next: under the card, in by itself a moment after it */
    .cta {
        position: absolute;
        left: 0;
        right: 0;
        bottom: max(1.25rem, env(safe-area-inset-bottom));
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 0.5rem;
        /* beside it, where the view is turned, is the close button: the row itself takes no taps */
        padding-inline: 4rem;
        pointer-events: none;
        animation: cta-in 500ms cubic-bezier(0.2, 0.8, 0.2, 1) 1200ms both;
        transition: opacity 200ms ease;
    }
    .cta :global(.bx--btn) {
        pointer-events: auto;
    }
    .cta.away {
        opacity: 0;
    }
    .cta :global(.bx--btn) {
        margin: 0;
        max-width: none;
        box-shadow: 0 0.5rem 1.5rem rgba(0, 0, 0, 0.45);
    }
    .cta p {
        margin: 0;
        color: rgba(255, 255, 255, 0.75);
        font-size: 0.75rem;
        text-shadow: 0 1px 2px rgba(0, 0, 0, 0.6);
    }
    @keyframes cta-in {
        from {
            opacity: 0;
            transform: translateY(1rem);
        }
    }
    /* the sheet: from below, softly */
    .sheet {
        position: absolute;
        left: 0;
        right: 0;
        bottom: 0;
        display: flex;
        flex-direction: column;
        gap: 0.75rem;
        max-height: 70%;
        overflow-y: auto;
        padding: 1.25rem max(1rem, env(safe-area-inset-left)) max(1.25rem, env(safe-area-inset-bottom));
        border-radius: 1rem 1rem 0 0;
        color: var(--cds-text-primary, #161616);
        background: var(--cds-background, #fff);
        box-shadow: 0 -0.5rem 2rem rgba(0, 0, 0, 0.35);
        opacity: 0;
        transform: translateY(100%);
        transition:
            transform 300ms cubic-bezier(0.2, 0.8, 0.2, 1),
            opacity 220ms ease;
    }
    .sheet.open {
        opacity: 1;
        transform: translateY(0);
    }
    .who {
        font-size: 1.125rem;
        font-weight: 600;
        margin: 0;
    }
    .languages {
        display: flex;
        flex-wrap: wrap;
        gap: 0.5rem;
    }
    .chip {
        padding: 0.375rem 0.875rem;
        border: 1px solid var(--cds-border-strong-01, #8d8d8d);
        border-radius: 1rem;
        color: inherit;
        background: none;
        cursor: pointer;
    }
    .chip[aria-pressed="true"] {
        border-color: var(--cds-interactive-01, #0f62fe);
        background: var(--cds-interactive-01, #0f62fe);
        color: #fff;
    }
    .actions {
        display: flex;
        flex-wrap: wrap;
        gap: 0.5rem;
    }
    .actions :global(.bx--btn) {
        margin: 0;
    }
    @keyframes cta-fade {
        from {
            opacity: 0;
        }
    }
    @keyframes appear {
        from {
            opacity: 0;
        }
    }
    @media (prefers-reduced-motion: reduce) {
        .viewer {
            animation-duration: 1ms;
        }
        .cta {
            animation: cta-fade 200ms linear 1200ms both;
        }
        .sheet {
            transform: none;
            transition: opacity 200ms linear;
        }
        .card img {
            transition: filter 200ms linear;
        }
        .with-sheet .card img {
            transform: none;
        }
        /* the card is not turned: one side fades into the other */
        .sides,
        .sides.over,
        .sides .back,
        .with-sheet .sides .back {
            transform: none;
            transition: none;
        }
        .sides img {
            backface-visibility: visible;
            -webkit-backface-visibility: visible;
            transition:
                opacity 200ms linear,
                filter 200ms linear;
        }
        .sides .back,
        .sides.over .front {
            opacity: 0;
        }
        .sides.over .back {
            opacity: 1;
        }
    }
</style>
