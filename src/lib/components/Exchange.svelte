<script>
    /**
     * @component The start screen (#110): what deContact is used for at a stand. One status
     * line, the exchanges still waiting, and two big buttons at the bottom, under the thumb:
     * "Show my code" and "Scan a code", each one tap from opening the app. The text of a code
     * can still be pasted ("Paste a copied code instead"), as somebody sends it who tapped their
     * own code to copy it: the camera's dialog belongs to <qr-scanner> and has no room for it.
     *
     * Once our card is ready, the screen is our business card: the one this device shows
     * (active-business-card.js), as large as the room between the header and the navigation
     * allows. On a phone it turns with the device as the full-screen view does (viewOf): a
     * template with both formats follows the device, one with a single format is turned 90° to
     * fill the screen. A tap, the mouse over it or the keyboard's focus brings the status line
     * and the buttons in, softly; they go again after a while.
     */
    import { Button, TextInput } from "carbon-components-svelte";
    import QrCode from "carbon-icons-svelte/lib/QrCode.svelte";
    import Scan from "carbon-icons-svelte/lib/Scan.svelte";
    import QrScanner from "./QrScanner.svelte";
    import { dbMyAddressBook, exchangesGiven, exchangesWaiting, myAddressBook, networkState, orbitdb, qrCodeData, qrCodeOpen } from "../../stores.js";
    import { LATE_AFTER_MS, readinessOf } from "#lib/network/readiness.js";
    import { requestAddress } from "#lib/network/p2p-operations.js";
    import { parseContactAddress } from "#lib/network/contact-address.js";
    import { notify } from "../../utils/utils.js";
    import { SHORTCUTS } from "#lib/web-manifest.js";
    import { ownCardOf } from "#lib/card/own.js";
    import { businessCardsOf, cardForContact } from "#lib/card/business-cards.js";
    import { activeBusinessCardChanged, activeBusinessCardOf } from "#lib/card/active-business-card.js";
    import { deviceStorage } from "#lib/identity/held-storage.js";
    import { formatsOf, renderBusinessCard, viewOf } from "#lib/card-template/builtins.js";
    import { canvasMeasure, lessMotion } from "#lib/card-template/render.js";
    import { fullNameOf } from "#lib/card-template/fields.js";
    import { entriesOf } from "#lib/card/entries.js";
    import { templateOf } from "#lib/card/template.js";
    import { addDocumentFonts } from "#lib/fonts/document-fonts.js";
    import { _ } from "#lib/i18n/index.js";

    /** @type {any} */
    let scanner = $state();
    let pasting = $state(false);
    let pasted = $state("");

    const me = $derived($orbitdb?.identity?.id);
    // the relay may take a while: "Connecting…" first, "not reachable" only after LATE_AFTER_MS
    let late = $state(false);
    $effect(() => {
        const timer = setTimeout(() => (late = true), LATE_AFTER_MS);
        return () => clearTimeout(timer);
    });
    /** the states of Show my code's checklist (readiness.js), in one line */
    const readiness = $derived(readinessOf({
        bookOpen: Boolean(me && $dbMyAddressBook?.address),
        network: $networkState,
        ownCard: ownCardOf($myAddressBook, me),
        late
    }));
    const ready = $derived(readiness.allDone);
    /** what the status line says: ready, a card without a name, not reachable yet, or still starting */
    const status = $derived(
        readiness.allDone ? "exchange.ready"
            : readiness.steps.card === "problem" ? "exchange.fillCard"
            : readiness.steps.network === "done" && late ? "exchange.notReachable"
            : "exchange.connecting"
    );

    /** our card as the people we exchange with get it: the business card this device shows */
    const own = $derived(ownCardOf($myAddressBook, me));
    const shownCard = $derived.by(() => {
        void $activeBusinessCardChanged;
        if (!own || status === "exchange.fillCard") return undefined;
        const active = activeBusinessCardOf(deviceStorage, me, businessCardsOf(own));
        return cardForContact(own, { businessCard: active || undefined });
    });

    const matches = (query) => typeof matchMedia === "function" && matchMedia(query).matches;
    /** the device, as it is held now; only a touch screen is turned, a monitor is not */
    let device = $state(matches("(orientation: portrait)") ? "portrait" : "landscape");
    const turnable = matches("(pointer: coarse)");
    $effect(() => {
        if (typeof matchMedia !== "function") return;
        const media = matchMedia("(orientation: portrait)");
        const turned = () => (device = media.matches ? "portrait" : "landscape");
        media.addEventListener("change", turned);
        return () => media.removeEventListener("change", turned);
    });
    const measure = canvasMeasure();
    /** the card's own fonts in the page, for measuring: once they are, the card is fitted again */
    let fontsAdded = $state(0);
    $effect(() => {
        const fonts = templateOf(shownCard?.template)?.fonts;
        if (fonts?.length) addDocumentFonts(fonts).then((changed) => changed && fontsAdded++);
    });
    const view = $derived(viewOf(shownCard ? formatsOf(shownCard) : [], device, { locked: !turnable }));
    const rendered = $derived.by(() => {
        void fontsAdded;
        if (!shownCard) return undefined;
        return renderBusinessCard(shownCard, { orientation: view.shown === "square" ? undefined : view.shown, measure, still: lessMotion() });
    });
    const shownName = $derived(shownCard ? fullNameOf(entriesOf(shownCard)) : "");

    /**
     * The status line and the buttons over the card: in on a tap, the mouse over it or the
     * focus; out again a while after the last touch, or once the mouse left.
     */
    const QUIET_AFTER_MS = 8000;
    const QUIET_AFTER_LEAVING_MS = 1500;
    let revealed = $state(false);
    /** @type {ReturnType<typeof setTimeout> | undefined} */
    let quietTimer;
    /** @type {HTMLElement | undefined} */
    let section = $state();
    function reveal(quietAfter = QUIET_AFTER_MS) {
        revealed = true;
        clearTimeout(quietTimer);
        if (quietAfter) quietTimer = setTimeout(quiet, quietAfter);
    }
    function quiet() {
        // not while something is typed or chosen in it, nor while its code or camera is open:
        // they fade out only once the screen is the card's again
        if (pasting || section?.contains(document.activeElement)) return;
        if ($qrCodeOpen || document.querySelector(".bx--modal.is-visible")) {
            quietTimer = setTimeout(quiet, QUIET_AFTER_LEAVING_MS);
            return;
        }
        revealed = false;
    }
    $effect(() => () => clearTimeout(quietTimer));
    /** a tap: brings them in; a tap on the card while they are in takes them out again */
    function pointerDown(event) {
        if (event.pointerType === "mouse") return;
        const onCard = event.target instanceof Element && event.target.closest(".stage");
        if (revealed && onCard) {
            clearTimeout(quietTimer);
            revealed = false;
        } else reveal();
    }
    function pointerMove(event) {
        if (event.pointerType === "mouse") reveal(0);
    }
    function pointerLeave(event) {
        if (event.pointerType === "mouse") {
            clearTimeout(quietTimer);
            quietTimer = setTimeout(quiet, QUIET_AFTER_LEAVING_MS);
        }
    }
    const controlsShown = $derived(!rendered || revealed || pasting);

    function showCode() {
        $qrCodeData = $orbitdb?.identity?.id;
        $qrCodeOpen = true;
    }

    // the installed app's shortcuts (lib/web-manifest.js): #/?open=code or #/?open=scan opens
    // the code or the camera once the address book is open; #/?ask=<contact address> fills
    // the paste field. The address drops the request, so that a reload does not open it
    // again. Anything else is ignored.
    // A shortcut starts the app, so the address is read once, as Exchange is ready, and not
    // through router.js's `query`: a store this view keeps open would be read stale by the
    // next view when a scanned invitation link changes the hash (each store has its own
    // listener, and the view changes between them).
    let shortcutTaken = false;
    $effect(() => {
        if (shortcutTaken || !me || !scanner) return;
        shortcutTaken = true;
        const at = location.hash.indexOf("?");
        const params = new URLSearchParams(at === -1 ? "" : location.hash.slice(at + 1));
        const open = params.get("open");
        // the way back from a saved vCard (#146, lib/card/vcard.js): the contact address goes
        // into the paste field, and the person decides with Ask; nothing is sent by itself
        const ask = params.get("ask");
        if (!open && !ask) return;
        history.replaceState(null, "", `${location.pathname}${location.search}#/`);
        if (open === SHORTCUTS.code) showCode();
        else if (open === SHORTCUTS.scan) scanner.open();
        else if (ask && parseContactAddress(ask)) {
            pasting = true;
            pasted = ask;
        }
    });

    /** what the camera read: an invitation link opens here, a contact address is asked */
    function scanned(target) {
        if (target.kind === "link") {
            window.location.hash = target.hash;
            return;
        }
        return requestAddress(target.did, false, target.onBoardingToken, target.peer, target.relay);
    }

    /** a pasted contact address or invitation link: whom to ask, on which device (contact-address.js) */
    function ask() {
        const address = parseContactAddress(pasted);
        if (!address) {
            notify($_("notify.noContactAddress"), "warning");
            return;
        }
        pasted = "";
        return requestAddress(address.did, false, address.onBoardingToken, address.peer, address.relay);
    }
</script>

<!-- the pointer and focus only bring the controls in; every control is a button of its own -->
<!-- svelte-ignore a11y_no_static_element_interactions -->
<section class="exchange" class:with-card={rendered} bind:this={section} data-testid="exchange"
         onpointerdown={pointerDown} onpointermove={pointerMove} onpointerleave={pointerLeave} onfocusin={() => reveal(0)} onfocusout={() => reveal()}>
    <h2 class="bx--visually-hidden">{$_("nav.exchange")}</h2>
    {#if rendered}
        <div class="stage" class:turned={view.turned} data-shown={view.shown} data-turned={view.turned} data-testid="exchange-card-stage">
            <img src={rendered.url} width={rendered.width} height={rendered.height} style:--ratio={rendered.width / rendered.height}
                 alt={shownName ? $_("card.businessCardOf", { name: shownName }) : $_("card.businessCard")} data-testid="exchange-card" />
        </div>
    {/if}

    <!-- an invitation link we opened: its inviter's phone has not answered yet (#86) -->
    {#each $exchangesWaiting as waiting (waiting.inviter)}
        <p class="waiting" role="status" data-testid="waiting-for-phone">{waiting.name ? $_("home.waiting", { name: waiting.name }) : $_("home.waitingNameless")}</p>
    {/each}
    <!-- the other side: somebody opened our code with a two-way exchange; their card may come
         back (link-outcomes.js), and the line goes once it has -->
    {#each $exchangesGiven as given (given.token)}
        <p class="waiting" role="status" data-testid="card-given">{given.name ? $_("home.given", { name: given.name }) : $_("home.givenNameless")}</p>
    {/each}

    <div class="controls" class:shown={controlsShown} data-shown={controlsShown} data-testid="exchange-controls">
    <p class="status" class:ready role="status" data-testid="exchange-status">
        <span class="dot" aria-hidden="true"></span>
        {$_(status)}
    </p>
    {#if status === "exchange.fillCard"}
        <a class="fill-card" href="#/card" data-testid="fill-card">{$_("exchange.fillCardNow")}</a>
    {/if}

    <div class="spacer"></div>

    {#if pasting}
        <!-- what goes in, said under the row: as Carbon's helper text it would push Ask down -->
        <form class="paste" onsubmit={(event) => { event.preventDefault(); ask(); }}>
            <div class="paste-row">
                <TextInput data-testid="scan-field" labelText={$_("exchange.pasteLabel")} placeholder={$_("exchange.pastePlaceholder")} aria-describedby="paste-help" bind:value={pasted} />
                <Button type="submit" kind="secondary" disabled={!pasted.trim()}>{$_("exchange.ask")}</Button>
            </div>
            <p class="bx--form__helper-text" id="paste-help">{$_("exchange.pasteHelp")}</p>
        </form>
    {/if}

    <div class="actions">
        <!-- the QR dialog gives the focus back here when it closes by itself (QRCodeModal.svelte) -->
        <Button id="show-my-code" class="big" kind="primary" on:click={showCode}>
            <span class="big-label"><QrCode size={32} aria-hidden="true" />{$_("exchange.showCode")}</span>
        </Button>
        <Button class="big" kind="secondary" on:click={() => scanner.open()}>
            <span class="big-label"><Scan size={32} aria-hidden="true" />{$_("exchange.scan")}</span>
        </Button>
    </div>
    {#if !pasting}
        <Button kind="ghost" size="sm" class="paste-instead" on:click={() => (pasting = true)}>{$_("exchange.paste")}</Button>
    {/if}
    </div>
    <QrScanner bind:this={scanner} onscan={scanned} />
</section>

<style>
    .exchange {
        display: flex;
        flex-direction: column;
        gap: 1rem;
        max-width: 40rem;
    }
    /* a phone and the open Fold: the buttons at the bottom, under the thumb */
    @media (max-width: 65.98rem) {
        .exchange {
            min-height: calc(100dvh - 14rem);
        }
    }
    /* a desktop: the buttons right under the status line, and the whole block in the middle of
       the room between the header and the version line, so the screen is not top-heavy */
    @media (min-width: 66rem) {
        .exchange {
            min-height: calc(100dvh - 11rem);
            justify-content: center;
        }
        .spacer {
            display: none;
        }
    }
    .status {
        display: flex;
        align-items: center;
        gap: 0.5rem;
        font-size: 1.125rem;
    }
    .dot {
        width: 0.75rem;
        height: 0.75rem;
        border-radius: 50%;
        background: var(--cds-status-yellow, #f1c21b);
        /* a yellow dot needs its edge on a light background */
        box-shadow: inset 0 0 0 1px var(--cds-status-yellow-outline, #f1c21b);
        flex: none;
    }
    .status.ready .dot {
        background: var(--cds-status-green, #42be65);
        box-shadow: none;
    }
    .waiting {
        overflow-wrap: anywhere;
    }
    .fill-card {
        align-self: flex-start;
    }
    .spacer {
        flex: 1 1 auto;
    }
    .paste-row {
        display: flex;
        align-items: flex-end;
        gap: 0.5rem;
    }
    .paste :global(.bx--form-item) {
        flex: 1 1 auto;
        min-width: 0;
    }
    .paste :global(.bx--btn) {
        margin: 0;
    }
    .actions {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 0.5rem;
    }
    .actions :global(.bx--btn.big) {
        max-width: none;
        width: 100%;
        min-height: 6rem;
        margin: 0;
        padding: 0.75rem;
        justify-content: center;
        align-items: center;
    }
    .big-label {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 0.5rem;
        font-size: 1rem;
        text-align: center;
    }
    :global(.bx--btn.paste-instead) {
        align-self: center;
    }
    /* what is under the card once it shows; without a card, the screen as before */
    .controls {
        display: flex;
        flex-direction: column;
        gap: 1rem;
        flex: 1 1 auto;
        transition:
            opacity 300ms ease,
            transform 300ms cubic-bezier(0.2, 0.8, 0.2, 1);
    }
    /* our card: the room between the header and the navigation, the controls over it */
    .exchange.with-card {
        position: relative;
        height: calc(100dvh - 14rem);
        min-height: 16rem;
    }
    @media (min-width: 66rem) {
        .exchange.with-card {
            height: calc(100dvh - 11rem);
        }
    }
    /* the room under the waiting lines, if any: they do not cover the card */
    .stage {
        position: relative;
        flex: 1 1 auto;
        min-height: 0;
        display: grid;
        place-items: center;
        overflow: hidden;
        container-type: size;
    }
    /* as large as the room allows, in the card's proportions (--ratio: width / height) */
    .stage img {
        width: min(100cqw, 100cqh * var(--ratio));
        height: auto;
        border-radius: 0.75rem;
        background: #fff;
        box-shadow: 0 0.5rem 2rem rgba(0, 0, 0, 0.35);
    }
    /* a phone held the other way than the card's only format: the card turned to fill it */
    /* out of the grid's flow and centred by hand: wider than the room before it is turned, the
       image would widen the grid's column and sit to the right of the middle, half off the screen */
    .stage.turned img {
        position: absolute;
        left: 50%;
        top: 50%;
        width: min(100cqh, 100cqw * var(--ratio));
        transform: translate(-50%, -50%) rotate(90deg);
    }
    .with-card .waiting {
        order: -1;
        flex: none;
        align-self: flex-start;
        margin: 0;
        padding: 0.5rem 0.75rem;
        border-radius: 0.5rem;
        background: var(--cds-layer-01, var(--cds-ui-01, #262626));
    }
    .with-card .controls {
        position: absolute;
        left: 0;
        right: 0;
        bottom: 0;
        z-index: 1;
        flex: none;
        padding-top: 2rem;
        background: linear-gradient(to top, var(--cds-background, #161616) 65%, transparent);
    }
    .with-card .spacer {
        display: none;
    }
    .with-card .controls:not(.shown) {
        opacity: 0;
        transform: translateY(1.5rem);
    }
    /* a touch screen: the first tap brings them in, it does not press a button it cannot see.
       A mouse brings them in as it moves over them, before it can click */
    @media (hover: none) {
        .with-card .controls:not(.shown) {
            pointer-events: none;
        }
    }
    @media (prefers-reduced-motion: reduce) {
        .controls {
            transition: opacity 150ms linear;
        }
        .with-card .controls:not(.shown) {
            transform: none;
        }
    }
</style>
