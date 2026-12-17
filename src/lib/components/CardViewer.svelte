<script>
    /**
     * @component A business card on the whole screen (docs/business-card-templates.md,
     * Screens): right after an invitation and from a contact's page.
     *
     * - Orientation (decision 8, builtins.js viewOf): the card in its template's format; a
     *   template with a variant for each format follows the device. Held the other way, the
     *   screen is locked to the format where the browser can (Android, in full screen), else the
     *   whole view, its buttons included, is turned 90°, and the person turns the phone.
     * - Nothing but the card: the view is for looking at it and showing it to somebody.
     *   Saving it as a vCard and sharing it are on the details, of a contact and of our own
     *   card (VCardButton.svelte). Escape, or the close button that is always there, closes
     *   the view.
     * - Two sides (builtins.js coverOf): a template with a cover shows it first, a greeting
     *   say. A tap on the card turns it over, every time, and so does the button with the two
     *   arrows: that one is the control for a keyboard and a screen reader, the tap its
     *   shortcut for a finger.
     * - Languages (card/languages.js): a card in more than one has a button for each, by its
     *   code, beside the others at the top.
     * - A melody (builtins.js melodyOf): the button with the note plays it once, like a music
     *   box (music-box.js), and stops it. Never by itself: a phone that starts to play in a
     *   meeting is no gift.
     * - A sound and a film of the owner's (card/media.js, #236): a button each, with the size
     *   the file has. Nothing is fetched before a tap: then the app's own Helia fetches it by its
     *   CID (network/media-blocks.js), never over an HTTP gateway, checks every block and the
     *   first bytes, and an `<audio>` or `<video>` element plays it from a `blob:` URL of the
     *   type the app chose. The bytes are never anything else: no frame, no tab, no link, no
     *   download (the film's own controls offer none). Not found, the button says so.
     * - Moving is softened, and only fades where the system asks for less motion; a template
     *   that moves by itself stands still then.
     */
    import { onMount, tick } from "svelte";
    import Close from "carbon-icons-svelte/lib/Close.svelte";
    import Music from "carbon-icons-svelte/lib/Music.svelte";
    import MusicRemove from "carbon-icons-svelte/lib/MusicRemove.svelte";
    import Renew from "carbon-icons-svelte/lib/Renew.svelte";
    import VolumeUp from "carbon-icons-svelte/lib/VolumeUp.svelte";
    import VolumeMute from "carbon-icons-svelte/lib/VolumeMute.svelte";
    import Video from "carbon-icons-svelte/lib/Video.svelte";
    import VideoOff from "carbon-icons-svelte/lib/VideoOff.svelte";
    import { helia } from "../../stores.js";
    import { sizeInWords } from "#lib/card/media.js";
    import { fetchMedium, mediaUrlOf } from "#lib/network/media-blocks.js";
    import { canvasMeasure, lessMotion } from "#lib/card-template/render.js";
    import { playMelody } from "#lib/card-template/music-box.js";
    import { templateOf } from "#lib/card/template.js";
    import { addDocumentFonts } from "#lib/fonts/document-fonts.js";
    import { formatsOf, melodyOf, renderBusinessCard, renderCover, viewOf } from "#lib/card-template/builtins.js";
    import { fullNameOf } from "#lib/card-template/fields.js";
    import { entriesOf } from "#lib/card/entries.js";
    import { languageName, languagesIn } from "#lib/card/languages.js";
    import { _, language as uiLanguage } from "#lib/i18n/index.js";

    /**
     * @type {{ card: any, onclose: () => void, cta?: import('svelte').Snippet<[() => void]>,
     *   testid?: string, tapped?: boolean, language?: string }}
     *   cta: the one thing to do next, under the card, given a function that closes the view.
     *   It comes in by itself a moment after the card, so somebody here for the first time
     *   sees a way on (OnBoarding.svelte);
     *   tapped: opened by a tap. A view that opened by itself (the inviter's card as it
     *   arrives, OnBoarding.svelte) asks for no full screen: it would take the screen from
     *   whatever the person is doing, the form they type in;
     *   language: the language the card is shown in, '' its default. A contact's card comes
     *   in the reader's language where it has it (languages.js languageFor); a button here
     *   chooses another, and whoever opened the view hears of it (bindable)
     */
    let { card, onclose, cta, testid = "card-viewer", tapped = true, language: shownLanguage = $bindable("") } = $props();
    /** how tall what stands under the card is (`cta`), in px: the card keeps clear of it */
    let ctaHeight = $state(0);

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
    /** @type {HTMLButtonElement | undefined} */
    let turnButton = $state();
    /** @type {HTMLButtonElement | undefined} */
    let closeButton = $state();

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
        return renderBusinessCard(card, { orientation: view.shown === "square" ? undefined : view.shown, language: shownLanguage, locale: $uiLanguage, measure, still });
    });
    /** the other side of the card, shown first: a template's cover, if it has one */
    const cover = $derived.by(() => {
        void fontsAdded;
        return renderCover(card, { orientation: view.shown === "square" ? undefined : view.shown, language: shownLanguage, locale: $uiLanguage, measure, still });
    });
    /** which side is up, where there are two: the cover first */
    let side = $state("cover");
    function turnOver() {
        side = side === "cover" ? "card" : "cover";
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
    /** the card's sound and film (card/media.js), checked: nothing of them is fetched yet */
    const media = $derived(templateOf(card?.template)?.media ?? []);
    /**
     * What became of each, by role, once tapped: fetching (with how much came), here (a `blob:`
     * URL), or why not.
     *
     * @type {Record<string, { state: 'fetching', percent: number } | { state: 'here', url: string } | { state: 'problem', reason: string }>}
     */
    let fetched = $state({});
    /** which is playing: the sound, the film, or nothing */
    let mediaOn = $state({ sound: false, film: false });
    /** @type {HTMLAudioElement | undefined} */
    let soundElement = $state();
    /** @type {HTMLVideoElement | undefined} */
    let filmElement = $state();
    /** stops whatever is being fetched when the view closes */
    const closing = new AbortController();
    /** the `blob:` URLs made, revoked when the view closes */
    const urls = [];

    async function tapMedium(medium) {
        const role = medium.role;
        const now = fetched[role];
        if (now?.state === "fetching") return;
        if (now?.state === "here") return toggle(role);
        fetched[role] = { state: "fetching", percent: 0 };
        try {
            const bytes = await fetchMedium(medium, {
                helia: $helia,
                signal: closing.signal,
                onProgress: (received) => (fetched[role] = { state: "fetching", percent: Math.floor((received / medium.size) * 100) })
            });
            // of the type the app chose from its list, never one the file or the card would say
            const url = mediaUrlOf(bytes, medium.type);
            urls.push(url);
            fetched[role] = { state: "here", url };
            await tick();
            toggle(role);
        } catch (error) {
            if (closing.signal.aborted) return;
            console.log(`could not fetch the card's ${role}:`, error?.message);
            fetched[role] = { state: "problem", reason: error?.reason === "not-found" || !error?.reason ? "not-found" : "refused" };
        }
    }
    function toggle(role) {
        const element = role === "sound" ? soundElement : filmElement;
        if (!element) return;
        if (mediaOn[role]) {
            element.pause();
            mediaOn[role] = false;
            return;
        }
        mediaOn[role] = true;
        element.play().catch((error) => {
            console.log(`could not play the card's ${role}:`, error?.message);
            mediaOn[role] = false;
        });
    }
    const labelOf = (medium) => {
        if (medium.role === "sound") return mediaOn.sound ? $_("viewer.stopSound") : $_("viewer.playSound", { size: sizeInWords(medium.size, $uiLanguage) });
        return mediaOn.film ? $_("viewer.closeFilm") : $_("viewer.playFilm", { size: sizeInWords(medium.size, $uiLanguage) });
    };
    const entries = $derived(entriesOf(card));
    const name = $derived(fullNameOf(entries));
    /** the card's languages: its default first, then the others */
    const languages = $derived(languagesIn(entries.alt).length > 0 ? ["", ...languagesIn(entries.alt)] : []);
    const nameOfLanguage = (tag) => (tag ? languageName(tag, $uiLanguage) : entries.lang ? languageName(entries.lang, $uiLanguage) : $_("viewer.defaultLanguage"));
    /**
     * What a language's button says: its code (DE, EN), the whole tag where two of the card's
     * languages share a code (ZH-HANS, ZH-HANT), "Aa" for a default the owner gave no language.
     */
    const codeOfLanguage = (tag) => {
        const whole = tag || entries.lang;
        if (!whole) return "Aa";
        const code = (it) => it.split("-")[0];
        const shared = languages.filter((it) => code(it || entries.lang) === code(whole)).length > 1;
        return (shared ? whole : code(whole)).toUpperCase();
    };

    onMount(() => {
        const media = typeof matchMedia === "function" ? matchMedia("(orientation: portrait)") : undefined;
        const turned = () => (device = portraitNow() ? "portrait" : "landscape");
        media?.addEventListener("change", turned);
        const opener = document.activeElement;
        tick().then(() => (turnButton ?? closeButton)?.focus());
        if (tapped) lockToFormat();
        return () => {
            media?.removeEventListener("change", turned);
            playing?.stop();
            closing.abort();
            soundElement?.pause();
            filmElement?.pause();
            for (const url of urls) URL.revokeObjectURL(url);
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

    function keydown(event) {
        if (event.key !== "Escape") return;
        event.preventDefault();
        onclose();
    }
</script>

<svelte:window onkeydown={keydown} />

<div class="viewer" class:with-cta={Boolean(cta)} style:--cta={ctaHeight ? `${ctaHeight}px` : undefined} role="dialog" aria-modal="true" aria-label={name ? $_("card.businessCardOf", { name }) : $_("card.businessCard")} data-testid={testid}>
    <div class="stage" class:turned={view.turned} data-shown={view.shown} data-turned={view.turned} data-side={cover ? side : undefined}>
        {#if cover}
            <!-- two sides, back to back: the cover up first, the card behind it. A tap turns the
                 card over, a shortcut for a finger: the button with the arrows does the same. -->
            <!-- svelte-ignore a11y_click_events_have_key_events -->
            <!-- svelte-ignore a11y_no_static_element_interactions -->
            <div class="card two-sided" onclick={turnOver} data-testid="{testid}-card">
                <span class="sides" class:over={side === "card"}>
                    <img src={cover.url} width={cover.width} height={cover.height} alt={name ? $_("viewer.coverOf", { name }) : $_("viewer.cover")}
                         class="front {cover.orientation}" aria-hidden={side === "card"} data-testid="{testid}-cover" />
                    <img src={rendered.url} width={rendered.width} height={rendered.height} alt={name ? $_("card.businessCardOf", { name }) : $_("card.businessCard")}
                         class="back {rendered.orientation}" aria-hidden={side === "cover"} data-testid="{testid}-image" />
                </span>
            </div>
        {:else}
            <div class="card" data-testid="{testid}-card">
                <img src={rendered.url} width={rendered.width} height={rendered.height} alt={name ? $_("card.businessCardOf", { name }) : $_("card.businessCard")}
                     class={rendered.orientation} data-testid="{testid}-image" />
            </div>
        {/if}

        {#if fetched.film?.state === "here"}
            <!-- the film, over the card while it plays: its source a blob: URL of the app's type,
                 nothing else; its controls offer no download and no picture-in-picture -->
            <!-- svelte-ignore a11y_media_has_caption -->
            <video class="film" class:shown={mediaOn.film} src={fetched.film.url} bind:this={filmElement} controls playsinline disablepictureinpicture
                   controlslist="nodownload noremoteplayback noplaybackrate" preload="auto" aria-label={$_("viewer.film")}
                   oncontextmenu={(event) => event.preventDefault()} onended={() => (mediaOn.film = false)} data-testid="{testid}-film"></video>
        {/if}
        {#if fetched.sound?.state === "here"}
            <audio src={fetched.sound.url} bind:this={soundElement} preload="auto" onended={() => (mediaOn.sound = false)} data-testid="{testid}-sound"></audio>
        {/if}

        {#if cover || melody || languages.length || media.length}
            <div class="extras">
                {#if cover}
                    <button type="button" class="round" bind:this={turnButton} onclick={turnOver} aria-label={$_(side === "cover" ? "viewer.turnToCard" : "viewer.turnToCover")} data-testid="{testid}-turn">
                        <Renew size={24} />
                    </button>
                {/if}
                {#if melody}
                    <button type="button" class="round" class:on={Boolean(playing)} onclick={toggleMelody} aria-pressed={Boolean(playing)} aria-label={$_(playing ? "viewer.stopMelody" : "viewer.playMelody")} data-testid="{testid}-melody">
                        {#if playing}<MusicRemove size={24} />{:else}<Music size={24} />{/if}
                    </button>
                {/if}
                {#each media as medium (medium.role)}
                    {@const now = fetched[medium.role]}
                    <button type="button" class="medium" class:on={mediaOn[medium.role]} onclick={() => tapMedium(medium)} aria-pressed={mediaOn[medium.role]}
                            aria-busy={now?.state === "fetching"} aria-label={labelOf(medium)} title={labelOf(medium)} data-testid="{testid}-{medium.role}-button" data-state={now?.state ?? "idle"}>
                        {#if medium.role === "sound"}
                            {#if mediaOn.sound}<VolumeMute size={24} />{:else}<VolumeUp size={24} />{/if}
                        {:else if mediaOn.film}<VideoOff size={24} />{:else}<Video size={24} />{/if}
                        <span aria-hidden="true">{now?.state === "fetching" ? `${now.percent} %` : sizeInWords(medium.size, $uiLanguage)}</span>
                    </button>
                {/each}
                {#if languages.length}
                    <div class="languages" role="group" aria-label={$_("viewer.languages")} data-testid="{testid}-languages">
                        {#each languages as tag (tag)}
                            <button type="button" aria-pressed={shownLanguage === tag} title={nameOfLanguage(tag)} onclick={() => (shownLanguage = tag)}>
                                <span aria-hidden="true">{codeOfLanguage(tag)}</span>
                                <span class="name">{nameOfLanguage(tag)}</span>
                            </button>
                        {/each}
                    </div>
                {/if}
            </div>
        {/if}

        {#if media.some((medium) => fetched[medium.role]?.state === "problem" || fetched[medium.role]?.state === "fetching")}
            <div class="media-notes">
                {#each media as medium (medium.role)}
                    {#if fetched[medium.role]?.state === "problem"}
                        <p role="alert" data-testid="{testid}-{medium.role}-problem">{$_(`viewer.${medium.role}${fetched[medium.role].reason === "refused" ? "Refused" : "NotFound"}`)}</p>
                    {:else if fetched[medium.role]?.state === "fetching"}
                        <p role="status">{$_(`viewer.fetching${medium.role === "sound" ? "Sound" : "Film"}`, { percent: fetched[medium.role].percent })}</p>
                    {/if}
                {/each}
            </div>
        {/if}

        <button type="button" class="close" bind:this={closeButton} onclick={onclose} aria-label={$_("viewer.close")} data-testid="{testid}-close">
            <Close size={24} />
        </button>
    </div>
    {#if cta}
        <!-- outside the stage: upright at the bottom of the screen, also when the view is turned -->
        <div class="cta" bind:clientHeight={ctaHeight} data-testid="{testid}-cta">
            {@render cta(onclose)}
            {#if cover}<p>{$_("viewer.tapToTurn")}</p>{/if}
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
    }
    .card.two-sided {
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
    /* what a card has beside its picture: turning it over, its melody, its languages */
    .extras {
        position: absolute;
        top: max(0.75rem, env(safe-area-inset-top));
        left: max(0.75rem, env(safe-area-inset-left));
        /* the close button has the other corner */
        max-width: calc(100% - 5rem);
        display: flex;
        flex-wrap: wrap;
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
    /* a sound or a film: its icon and its size, said before anything is fetched */
    .medium {
        display: flex;
        align-items: center;
        gap: 0.375rem;
        height: 2.5rem;
        padding: 0 0.75rem 0 0.5rem;
        border: 0;
        border-radius: 1.25rem;
        color: #fff;
        background: rgba(255, 255, 255, 0.15);
        font-size: 0.875rem;
        font-weight: 600;
        cursor: pointer;
    }
    .medium.on {
        color: #161616;
        background: #fff;
    }
    .medium:focus-visible {
        outline: 2px solid #fff;
        outline-offset: 2px;
    }
    .medium[aria-busy="true"] {
        cursor: progress;
    }
    /* the film, over the card while it plays */
    .film {
        position: absolute;
        inset: 4rem 4% 4%;
        width: 92%;
        height: calc(100% - 4rem - 4%);
        object-fit: contain;
        background: #000;
        border-radius: 1rem;
        visibility: hidden;
    }
    .film.shown {
        visibility: visible;
    }
    /* what became of a tap on a sound or a film: on its way, or why it does not play */
    .media-notes {
        position: absolute;
        left: 50%;
        bottom: max(1rem, env(safe-area-inset-bottom));
        transform: translateX(-50%);
        width: max-content;
        max-width: min(32rem, calc(100% - 2rem));
        display: flex;
        flex-direction: column;
        gap: 0.5rem;
    }
    .media-notes p {
        margin: 0;
        padding: 0.5rem 0.875rem;
        border-radius: 0.5rem;
        color: #fff;
        background: rgba(0, 0, 0, 0.75);
        font-size: 0.875rem;
        text-align: center;
    }
    /* the card's languages: one pill, a part for each, by its code */
    .languages {
        display: flex;
        overflow: hidden;
        border-radius: 1.25rem;
        background: rgba(255, 255, 255, 0.15);
    }
    .languages button {
        min-width: 2.5rem;
        height: 2.5rem;
        padding: 0 0.625rem;
        border: 0;
        color: #fff;
        background: none;
        font-size: 0.875rem;
        font-weight: 600;
        letter-spacing: 0.02em;
        cursor: pointer;
    }
    .languages button[aria-pressed="true"] {
        color: #161616;
        background: #fff;
    }
    .languages button:focus-visible {
        outline: 2px solid #fff;
        outline-offset: -4px;
    }
    .languages button[aria-pressed="true"]:focus-visible {
        outline-color: #161616;
    }
    /* a language's name, for a screen reader: its code is what shows */
    .languages .name {
        position: absolute;
        width: 1px;
        height: 1px;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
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
    /* the card stands above what is under it (--cta: its height, measured; one button until
       then), with the room that keeps it off the screen's edge */
    .with-cta .card {
        padding-bottom: calc(4% + max(5rem, var(--cta, 0px) + 2rem));
    }
    .with-cta .turned .card {
        padding-bottom: 4%;
        padding-right: calc(4% + max(5rem, var(--cta, 0px) + 2rem));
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
        padding-inline: 1rem;
        /* the row itself takes no taps */
        pointer-events: none;
        animation: cta-in 500ms cubic-bezier(0.2, 0.8, 0.2, 1) 1200ms both;
    }
    /* where the view is turned, the close button stands beside it, in the corner below */
    .stage.turned ~ .cta {
        padding-inline: 4rem;
    }
    .cta :global(.bx--btn) {
        pointer-events: auto;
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
        /* the card is not turned: one side fades into the other */
        .sides,
        .sides.over,
        .sides .back {
            transform: none;
            transition: none;
        }
        .sides img {
            backface-visibility: visible;
            -webkit-backface-visibility: visible;
            transition: opacity 200ms linear;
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
