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
     * and the buttons in, softly; they go again after a while. While they are in, the card
     * stands whole above them.
     *
     * What a code gives is chosen here, before it is shown: the business card, by a swipe
     * over the screen (the card follows the finger and slides over to the next one), the
     * arrows or the dots under it (active-business-card.js), and the
     * circle whoever opens the code joins, by its chip (active-circle.js). Both stay on this
     * device, so that at a conference they are chosen once. Each business card keeps the
     * circle chosen while it was shown: another card comes with its own circle, not with the
     * one of the card before. The card on screen is the one the circle gets, and a line says
     * what it leaves out.
     */
    import { Button, TextInput } from "carbon-components-svelte";
    import QrCode from "carbon-icons-svelte/lib/QrCode.svelte";
    import Scan from "carbon-icons-svelte/lib/Scan.svelte";
    import ChevronLeft from "carbon-icons-svelte/lib/ChevronLeft.svelte";
    import ChevronRight from "carbon-icons-svelte/lib/ChevronRight.svelte";
    import { tick, untrack } from "svelte";
    import QrScanner from "./QrScanner.svelte";
    import ContactPhoto from "./ContactPhoto.svelte";
    import { circles, dbMyAddressBook, exchangesGiven, exchangesWaiting, myAddressBook, networkState, orbitdb, postAnswers, postLinks, qrCodeData, qrCodeOpen } from "../../stores.js";
    import { LATE_AFTER_MS, readinessOf } from "#lib/network/readiness.js";
    import { answerPostAnswer, answerPostAnswers, requestAddress, withdrawPostLink } from "#lib/network/p2p-operations.js";
    import { parseContactAddress } from "#lib/network/contact-address.js";
    import { notify } from "../../utils/utils.js";
    import { SHORTCUTS } from "#lib/web-manifest.js";
    import { ownCardOf } from "#lib/card/own.js";
    import { businessCardsOf, cardForContact } from "#lib/card/business-cards.js";
    import { activeBusinessCardChanged, activeBusinessCardOf, keepActiveBusinessCard } from "#lib/card/active-business-card.js";
    import { activeCircleChanged, adoptActiveCircle, choseHere, circleForCode, followCard, forgetCirclesOfCardsGone, keepCircleOfCard } from "#lib/card/active-circle.js";
    import { circleName, fieldName, fieldsOf, hiddenFieldsOf } from "#lib/card/circles.js";
    import { deviceStorage } from "#lib/identity/held-storage.js";
    import { formatsOf, renderBusinessCard, viewOf } from "#lib/card-template/builtins.js";
    import { canvasMeasure, lessMotion } from "#lib/card-template/render.js";
    import { fullNameOf } from "#lib/card-template/fields.js";
    import { entriesOf } from "#lib/card/entries.js";
    import { templateOf } from "#lib/card/template.js";
    import { addDocumentFonts } from "#lib/fonts/document-fonts.js";
    import { _, formatDate, language } from "#lib/i18n/index.js";

    /** who answered our link for a post (#298): the name and city their request carries, as the request dialog says it */
    const answerer = (answer) => {
        if (!answer.name) return $_("request.nameless")
        return answer.city ? $_("request.nameAndCity", { name: answer.name, city: answer.city }) : answer.name
    }
    const logFailure = (what) => (error) => console.log(`could not ${what}:`, error?.message)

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

    const own = $derived(ownCardOf($myAddressBook, me));
    /** our business cards, the main one first: '' and the ids of the others */
    const businessCards = $derived(own ? businessCardsOf(own) : []);
    const cardIds = $derived(["", ...businessCards.map((card) => card.id)]);
    /** the business card this device shows, and the circle its codes are for: chosen here, kept on the device */
    const activeCard = $derived.by(() => {
        void $activeBusinessCardChanged;
        return activeBusinessCardOf(deviceStorage, me, businessCards);
    });
    const activeCircle = $derived.by(() => {
        void $activeCircleChanged;
        return circleForCode(deviceStorage, me, $circles, activeCard);
    });
    const cardIndex = $derived(Math.max(0, cardIds.indexOf(activeCard)));
    /** a business card's name: the one its owner gave it, its organisation, or its number */
    function cardNameOf(index) {
        if (index === 0) return entriesOf(own).organization || $_("contacts.businessCard.default");
        const card = businessCards[index - 1];
        return card?.name || card?.organization || $_("form.businessCards.untitled", { n: index });
    }
    /**
     * The card before or after, round and round. `from`: the side it comes in from, 1 for the
     * right (the next one) and -1 for the left; none: it is simply there.
     */
    function showCard(index, from = 0) {
        const count = cardIds.length;
        const card = cardIds[((index % count) + count) % count];
        if (card !== activeCard) {
            // a circle kept before each card had its own was the one of the card shown till now
            adoptActiveCircle(deviceStorage, me, activeCard);
            keepActiveBusinessCard(deviceStorage, me, card);
            // the card comes with its circle: the one chosen for it, else the circle that
            // gives this card, else the default for a new code (circleForCode)
            followCard(deviceStorage, me, card);
        }
        if (from) void comeIn(from);
    }
    /** a circle chosen by its chip: the circle of the card on screen */
    const chooseCircle = (id) => keepCircleOfCard(deviceStorage, me, activeCard, id);
    // nothing chosen on this device yet: the default circle stands, and if that circle gives
    // a business card of its own (circles.js), the screen starts with that one
    $effect(() => {
        if (!me || !own || activeCard !== "") return;
        void $activeCircleChanged;
        if (choseHere(deviceStorage, me)) return;
        const ofCircle = $circles.circles.find((it) => it.id === $circles.defaultCircle)?.businessCard;
        if (ofCircle && untrack(() => businessCards).some((it) => it.id === ofCircle)) keepActiveBusinessCard(deviceStorage, me, ofCircle);
    });
    // a business card that is gone takes its circle with it; one made later under its name
    // starts without
    $effect(() => {
        if (me && own) forgetCirclesOfCardsGone(deviceStorage, me, businessCards);
    });
    /** the business card on screen as it is, and as the circle of the code gets it */
    const wholeCard = $derived(own && status !== "exchange.fillCard" ? cardForContact(own, { businessCard: activeCard || undefined }) : undefined);
    const circleFields = $derived(fieldsOf($circles, activeCircle || undefined));
    const shownCard = $derived(wholeCard && cardForContact(own, { fields: circleFields, businessCard: activeCard || undefined }));
    /** what the circle leaves out of it, in words */
    const leftOut = $derived(wholeCard ? hiddenFieldsOf(wholeCard, circleFields).map((field) => fieldName($_, field)) : []);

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
        return renderBusinessCard(shownCard, { orientation: view.shown === "square" ? undefined : view.shown, locale: $language, measure, still: lessMotion() });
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
    /**
     * A touch on the screen: a swipe to the side shows the business card before or after, a
     * tap on the card brings the controls in, or takes them out again while they are in. A
     * touch on the controls is theirs.
     *
     * With more than one business card the card follows the finger, so the person sees at once
     * that the swipe does something. Let go far enough to the side, it slides out that way and
     * the next one comes in from the other; let go earlier, it goes back. Where the system asks
     * for less motion the card stays where it is and the next one is simply there.
     */
    const SWIPE_PX = 48;
    const TAP_PX = 10;
    const SLIDE_OUT_MS = 140;
    const SLIDE_IN_MS = 220;
    /** @type {{ id: number, x: number, y: number } | undefined} */
    let touched;
    /** how far the finger has taken the card to the side, in px */
    let drag = $state(0);
    let dragging = $state(false);
    /** @type {HTMLImageElement | undefined} */
    let cardImage = $state();
    /** the card's way out, held at its end until the next one comes in @type {Animation | undefined} */
    let goingOut;
    const sideways = (dx, dy) => Math.abs(dx) > 1.5 * Math.abs(dy);
    const slides = () => !lessMotion() && typeof cardImage?.animate === "function";
    function pointerDown(event) {
        if (event.pointerType === "mouse") return;
        // a touch on a control that shows is that control's; anywhere else it may become a swipe
        const onControls = event.target instanceof Element && event.target.closest(".controls");
        if (onControls && controlsShown) reveal();
        else touched = { id: event.pointerId, x: event.clientX, y: event.clientY };
    }
    function pointerMove(event) {
        if (event.pointerType === "mouse") return reveal(0);
        if (!touched || touched.id !== event.pointerId || cardIds.length < 2 || lessMotion()) return;
        const dx = event.clientX - touched.x;
        const dy = event.clientY - touched.y;
        // to the side from the start: the card goes with the finger
        if (dragging || (Math.abs(dx) > TAP_PX && sideways(dx, dy))) {
            dragging = true;
            drag = dx;
        }
    }
    function pointerUp(event) {
        if (!touched || touched.id !== event.pointerId) return;
        const dx = event.clientX - touched.x;
        const dy = event.clientY - touched.y;
        const onCard = event.target instanceof Element && event.target.closest(".stage");
        touched = undefined;
        dragging = false;
        if (Math.abs(dx) >= SWIPE_PX && sideways(dx, dy)) {
            if (cardIds.length > 1) void swipeTo(cardIndex + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
            else drag = 0;
            reveal();
            return;
        }
        drag = 0;
        if (Math.hypot(dx, dy) > TAP_PX) return;
        if (onCard && revealed) {
            clearTimeout(quietTimer);
            revealed = false;
        } else reveal();
    }
    function pointerCancel() {
        // the browser took the touch for a scroll: the card goes back
        touched = undefined;
        dragging = false;
        drag = 0;
    }
    /** how far a card slides to be out of sight */
    const farSide = () => (section?.clientWidth ?? 400) + 32;
    /** after a swipe: the card goes on out the way the finger went, then the one before or after comes in from the other side */
    async function swipeTo(index, from) {
        if (slides()) {
            goingOut = cardImage.animate({ translate: [`${drag}px 0`, `${-from * farSide()}px 0`], opacity: [1, 0] }, { duration: SLIDE_OUT_MS, easing: "ease-in", fill: "forwards" });
            await goingOut.finished.catch(() => {});
        }
        drag = 0;
        showCard(index, from);
    }
    /** the card now shown comes in from a side: 1 from the right, -1 from the left */
    async function comeIn(from) {
        await tick();
        goingOut?.cancel();
        goingOut = undefined;
        if (slides()) cardImage.animate({ translate: [`${from * farSide()}px 0`, "0px 0"], opacity: [0, 1] }, { duration: SLIDE_IN_MS, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)" });
    }
    /** what uses the arrow keys itself: a field, a list to choose from, tabs, a slider, a menu */
    const OWN_ARROWS = "input, textarea, select, [role=tablist], [role=tab], [role=radiogroup], [role=radio], [role=slider], [role=listbox], [role=option], [role=menu], [role=menubar], [role=menuitem], [role=combobox], [role=grid], [role=tree], [role=treeitem]";
    /**
     * The arrow keys show the business card before or after, wherever the focus is (the
     * navigation link just clicked, the header, a button), unless it is in something that
     * uses them itself or a dialog is open.
     */
    function keyDown(event) {
        if (cardIds.length < 2 || !rendered || (event.key !== "ArrowLeft" && event.key !== "ArrowRight")) return;
        if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.defaultPrevented) return;
        const target = event.target;
        const ownArrows = target instanceof HTMLElement && (target.isContentEditable || Boolean(target.closest(OWN_ARROWS)));
        if (ownArrows || dialogOpen(event)) return;
        event.preventDefault();
        const from = event.key === "ArrowRight" ? 1 : -1;
        showCard(cardIndex + from, from);
        reveal();
    }
    /**
     * A dialog is open: Show my code (Carbon's modal), the camera of <qr-scanner> (a <dialog>
     * in its shadow root, where the key comes from) or any other. Its keys are its own.
     */
    function dialogOpen(event) {
        const inDialog = event.composedPath().some((node) => node instanceof HTMLDialogElement || (node instanceof Element && node.getAttribute("role") === "dialog"));
        const scannerOpen = Boolean(section?.querySelector("qr-scanner")?.shadowRoot?.querySelector("dialog[open]"));
        return inDialog || scannerOpen || Boolean(document.querySelector(".bx--modal.is-visible, dialog[open]"));
    }
    function pointerLeave(event) {
        if (event.pointerType === "mouse") {
            clearTimeout(quietTimer);
            quietTimer = setTimeout(quiet, QUIET_AFTER_LEAVING_MS);
        }
    }
    const controlsShown = $derived(!rendered || revealed || pasting);
    /**
     * Where the section starts in the page, in px: with our card it reaches from there down to
     * the navigation, so the two buttons stand at the bottom and the card has all the room
     * above the controls. Measured, as an offer above it (to secure the address book, the
     * safeguards) moves it down.
     */
    let top = $state(0);
    $effect(() => {
        if (!section || typeof ResizeObserver !== "function") return;
        const measure = () => (top = Math.round(section.getBoundingClientRect().top + window.scrollY));
        measure();
        // the column the section stands in grows and shrinks with what is above it
        const column = new ResizeObserver(measure);
        column.observe(section.parentElement ?? section);
        window.addEventListener("resize", measure);
        return () => {
            column.disconnect();
            window.removeEventListener("resize", measure);
        };
    });
    /** how tall the controls are: while they are in, the card stands above them */
    let controlsHeight = $state(0);
    /**
     * A desktop: the card is as wide as the column lets it be, so on a tall screen it needs
     * less than the screen's height. The block is then only as tall as the card and the
     * controls under it (--natural), and stands in the middle of the screen's height: no gap
     * between the card and its controls.
     */
    let sectionWidth = $state(0);
    const natural = $derived(rendered && sectionWidth && controlsHeight ? Math.ceil(sectionWidth * rendered.height / rendered.width + controlsHeight) : 0);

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
        return requestAddress(target.did, false, target.onBoardingToken, target.peer, target.relay, { pairwise: target.pairwise });
    }

    /** a pasted contact address or invitation link: whom to ask, on which device (contact-address.js) */
    function ask() {
        const address = parseContactAddress(pasted);
        if (!address) {
            notify($_("notify.noContactAddress"), "warning");
            return;
        }
        pasted = "";
        return requestAddress(address.did, false, address.onBoardingToken, address.peer, address.relay, { pairwise: address.pairwise });
    }
</script>

<svelte:window onkeydown={keyDown} />

<!-- the pointer and focus only bring the controls in; every control is a button of its own -->
<!-- svelte-ignore a11y_no_static_element_interactions -->
<section class="exchange" class:with-card={rendered} bind:this={section} data-testid="exchange" style:--under="{rendered && controlsShown ? controlsHeight : 0}px" style:--top={top ? `${top}px` : undefined} style:--natural={natural ? `${natural}px` : undefined} bind:clientWidth={sectionWidth}
         onpointerdown={pointerDown} onpointerup={pointerUp} onpointercancel={pointerCancel} onpointermove={pointerMove} onpointerleave={pointerLeave}
         onfocusin={() => reveal(0)} onfocusout={() => reveal()}>
    <h2 class="bx--visually-hidden">{$_("nav.exchange")}</h2>
    {#if rendered}
        <div class="stage" class:turned={view.turned} data-shown={view.shown} data-turned={view.turned} data-testid="exchange-card-stage">
            <!-- the room the card has: all of the stage, or what the controls leave of it -->
            <div class="frame">
                <img src={rendered.url} width={rendered.width} height={rendered.height} style:--ratio={rendered.width / rendered.height} draggable="false"
                     bind:this={cardImage} class:dragging style:translate={drag ? `${drag}px 0` : undefined}
                     alt={shownName ? $_("card.businessCardOf", { name: shownName }) : $_("card.businessCard")} data-testid="exchange-card" />
            </div>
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
    <!-- our links for a post that still work (#298): until when, and Withdraw -->
    {#each $postLinks as link (link.nonce)}
        {@const answers = $postAnswers.filter((answer) => answer.nonce === link.nonce)}
        <div class="waiting post" data-testid="post-link-block">
            <p class="post-link" data-testid="post-link">
                <span>{$_("home.postLink", { date: formatDate(link.expiresAt) })}</span>
                <button type="button" class="bx--btn bx--btn--ghost bx--btn--sm" onclick={() => void withdrawPostLink(link.nonce).catch(logFailure("withdraw the link for a post"))} data-testid="post-link-withdraw">{$_("home.withdrawPostLink")}</button>
            </p>
            {#if link.shared > 0}<p class="post-count" data-testid="post-link-shared">{$_("home.postShared", { count: link.shared })}</p>{/if}
            <!-- the answers that wait for our choice, one list instead of a dialog each -->
            {#if answers.length > 0}
                <div class="post-answers" role="group" aria-label={$_("home.postAnswersWaiting", { count: answers.length })} data-testid="post-answers">
                    <div class="post-answers-head">
                        <p class="post-count" data-testid="post-answers-count">{$_("home.postAnswersWaiting", { count: answers.length })}</p>
                        {#if answers.length > 1}
                            <button type="button" class="bx--btn bx--btn--primary bx--btn--sm" disabled={answers.some((answer) => answer.deciding)}
                                    onclick={() => void answerPostAnswers(link.nonce, "share").catch(logFailure("share with all who answered the link for a post"))} data-testid="post-answers-share-all">{$_("home.shareWithAll")}</button>
                        {/if}
                    </div>
                    <ul>
                        {#each answers as answer (answer.did)}
                            <li class="post-answer" data-testid="post-answer" data-did={answer.did}>
                                <ContactPhoto photo={answer.photo} size={32} testid="post-answer-photo" />
                                <span class="post-answer-who" data-testid="post-answer-who">{$_(answer.twoWay ? "home.postAnswerSwap" : "home.postAnswerOnlyYours", { who: answerer(answer) })}</span>
                                <span class="post-answer-choices">
                                    <button type="button" class="bx--btn bx--btn--secondary bx--btn--sm" disabled={answer.deciding} aria-label={$_("home.postAnswerShare", { who: answerer(answer) })}
                                            onclick={() => void answerPostAnswer(answer.did, "share").catch(logFailure("share with one who answered the link for a post"))} data-testid="post-answer-share">{$_("request.share")}</button>
                                    <button type="button" class="bx--btn bx--btn--ghost bx--btn--sm" disabled={answer.deciding} aria-label={$_("home.postAnswerDecline", { who: answerer(answer) })}
                                            onclick={() => void answerPostAnswer(answer.did, "decline").catch(logFailure("decline one who answered the link for a post"))} data-testid="post-answer-decline">{$_("request.decline")}</button>
                                </span>
                            </li>
                        {/each}
                    </ul>
                </div>
            {/if}
        </div>
    {/each}

    <div class="controls" class:shown={controlsShown} data-shown={controlsShown} data-testid="exchange-controls" bind:clientHeight={controlsHeight}>
    {#if rendered}
        {#if cardIds.length > 1}
            <!-- which business card the code gives: the arrows, the dots, or a swipe over the card -->
            <div class="cards" role="group" aria-label={$_("exchange.cards")} data-testid="card-switcher">
                <button type="button" class="arrow" aria-label={$_("exchange.previousCard")} onclick={() => showCard(cardIndex - 1, -1)}><ChevronLeft size={20} aria-hidden="true" /></button>
                <div class="which">
                    <span class="card-name" aria-live="polite" data-testid="card-shown">{$_("exchange.cardOf", { name: cardNameOf(cardIndex), n: cardIndex + 1, total: cardIds.length })}</span>
                    <span class="pips">
                        {#each cardIds as id, index (id)}
                            <button type="button" class="pip" aria-label={cardNameOf(index)} aria-current={index === cardIndex ? "true" : undefined} onclick={() => showCard(index, Math.sign(index - cardIndex))} data-testid="card-pip"></button>
                        {/each}
                    </span>
                </div>
                <button type="button" class="arrow" aria-label={$_("exchange.nextCard")} onclick={() => showCard(cardIndex + 1, 1)}><ChevronRight size={20} aria-hidden="true" /></button>
            </div>
        {/if}
        <!-- who the code is for: the circle whoever opens it joins (#100); the card above is what they get -->
        <fieldset class="circles" data-testid="code-circles">
            <legend>{$_("circles.codeFor")}</legend>
            <div class="chips">
                {#each [{ id: "" }, ...$circles.circles] as circle (circle.id)}
                    <label class="chip" class:on={activeCircle === circle.id} data-testid="code-circle-{circle.id || 'all'}">
                        <input type="radio" name="code-circle" value={circle.id} checked={activeCircle === circle.id} onchange={() => chooseCircle(circle.id)} />
                        <span>{circle.id ? circleName($_, circle) : $_("circles.all")}</span>
                    </label>
                {/each}
            </div>
            <p class="shows" data-testid="code-shows">{leftOut.length > 0 ? $_("circles.codeLeavesOut", { fields: leftOut.join(", ") }) : $_("circles.codeShowsAll")}</p>
        </fieldset>
    {/if}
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

    {#if !pasting}
        <Button kind="ghost" size="sm" class="paste-instead" on:click={() => (pasting = true)}>{$_("exchange.paste")}</Button>
    {/if}
    <!-- the two buttons last: at the bottom of the screen, under the thumb -->
    <div class="actions">
        <!-- the QR dialog gives the focus back here when it closes by itself (QRCodeModal.svelte) -->
        <Button id="show-my-code" class="big" kind="primary" on:click={showCode}>
            <span class="big-label"><QrCode size={32} aria-hidden="true" />{$_("exchange.showCode")}</span>
        </Button>
        <Button class="big" kind="secondary" on:click={() => scanner.open()}>
            <span class="big-label"><Scan size={32} aria-hidden="true" />{$_("exchange.scan")}</span>
        </Button>
    </div>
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
            /* wider than the column and not yet the open Fold: in the middle */
            margin-inline: auto;
        }
    }
    /* a desktop: the buttons right under the status line, and the whole block in the middle of
       the room between the header and the version line, so the screen is not top-heavy */
    @media (min-width: 66rem) {
        .exchange {
            min-height: calc(100dvh - 11rem);
            justify-content: center;
            margin-inline: auto;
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
    .post-link {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 0 0.5rem;
    }
    /* the link's line, its count and its answers: one block, a pill of its own over a card */
    .post {
        display: flex;
        flex-direction: column;
        gap: 0.25rem;
    }
    .post p {
        margin: 0;
    }
    .post-count {
        color: var(--cds-text-secondary, #525252);
        font-size: 0.875rem;
    }
    .post-answers {
        display: flex;
        flex-direction: column;
        gap: 0.25rem;
    }
    .post-answers-head {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 0.25rem 0.75rem;
    }
    .post-answers ul {
        display: flex;
        flex-direction: column;
        gap: 0.25rem;
        padding: 0;
        margin: 0;
        list-style: none;
    }
    .post-answer {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 0.25rem 0.5rem;
    }
    .post-answer-who {
        flex: 1 1 12rem;
        overflow-wrap: anywhere;
    }
    .post-answer-choices {
        display: flex;
        gap: 0.25rem;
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
    /* our card: the room between the header and the navigation, the controls over it. A phone
       and the open Fold: from where the section starts (--top, measured) down to the room the
       page keeps free for the navigation at the bottom (+page.svelte), so the buttons stand
       right above it and the page does not scroll */
    .exchange.with-card {
        position: relative;
        height: calc(100dvh - var(--top, 4rem) - 4.5rem - env(safe-area-inset-bottom));
        min-height: 16rem;
    }
    /* a desktop: the room between the header and the bottom of the screen, or less where the
       card, as wide as the column, needs less (--natural, measured); then in the middle of
       the screen below the header (6rem: the header, and the column's margins above and below). The card is wider than the controls (+page.svelte): on a large screen it is
       shown large, and the controls stay a column of 40rem, both in the middle */
    @media (min-width: 66rem) {
        .exchange.with-card {
            max-width: none;
            height: min(calc(100dvh - 11rem), var(--natural, 100dvh));
            margin-top: max(0px, calc((100dvh - 6rem - var(--natural, 100dvh)) / 2));
        }
        .with-card .controls {
            max-width: 40rem;
            margin-inline: auto;
        }
        /* the card at the top of its room: where the controls fade out, it stays where it is */
        .exchange .frame {
            place-items: start center;
        }
    }
    /* the room under the waiting lines, if any: they do not cover the card */
    .stage {
        position: relative;
        flex: 1 1 auto;
        min-height: 0;
        /* a swipe to the side changes the card; up and down the page still scrolls */
        touch-action: pan-y;
    }
    /* while the controls are in, the card stands above them (--under: their height), as long
       as that leaves it a little room: on a low screen they cover its lower part */
    .frame {
        position: absolute;
        inset: 0 0 min(var(--under, 0px), calc(100% - 9rem)) 0;
        display: grid;
        place-items: center;
        overflow: hidden;
        container-type: size;
        transition: bottom 300ms cubic-bezier(0.2, 0.8, 0.2, 1);
    }
    /* as large as the room allows, in the card's proportions (--ratio: width / height) */
    .stage img {
        width: min(100cqw, 100cqh * var(--ratio));
        height: auto;
        border-radius: 0.75rem;
        background: #fff;
        box-shadow: 0 0.5rem 2rem rgba(0, 0, 0, 0.35);
        user-select: none;
        -webkit-user-drag: none;
        /* let go before it was a swipe: back to its place */
        transition: translate 200ms cubic-bezier(0.2, 0.8, 0.2, 1);
    }
    /* under the finger: where the finger is, without a delay */
    .stage img.dragging {
        transition: none;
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
    /* close together: every line they do not take is the card's */
    .with-card .controls {
        position: absolute;
        left: 0;
        right: 0;
        bottom: 0;
        z-index: 1;
        flex: none;
        gap: 0.625rem;
        padding-top: 1rem;
        background: linear-gradient(to top, var(--cds-background, #161616) 80%, transparent);
    }
    .with-card .circles {
        gap: 0.25rem;
    }
    .with-card .actions :global(.bx--btn.big) {
        min-height: 5rem;
        padding: 0.5rem;
    }
    .with-card .big-label {
        gap: 0.25rem;
    }
    .with-card .spacer {
        display: none;
    }
    .with-card .controls:not(.shown) {
        opacity: 0;
        /* a short way down: out of sight they still take a click, and stay above the navigation */
        transform: translateY(0.75rem);
    }
    /* a touch screen: the first tap brings them in, it does not press a button it cannot see,
       and a swipe over where they will be is the card's. A mouse brings them in as it moves
       over them, before it can click. Some phones say that they can hover (a pen): the finger
       there is coarse all the same */
    @media (hover: none), (pointer: coarse) {
        .with-card .controls:not(.shown) {
            pointer-events: none;
        }
    }
    /* the business cards: before, which one, after */
    .cards {
        display: flex;
        align-items: center;
        gap: 0.5rem;
    }
    .arrow {
        display: grid;
        place-items: center;
        flex: none;
        width: 2.75rem;
        height: 2.75rem;
        padding: 0;
        border: 1px solid var(--cds-border-strong-01, #8d8d8d);
        border-radius: 50%;
        background: none;
        color: inherit;
        cursor: pointer;
    }
    .which {
        display: flex;
        flex: 1 1 auto;
        flex-direction: column;
        align-items: center;
        gap: 0.25rem;
        min-width: 0;
    }
    .card-name {
        max-width: 100%;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        font-weight: 600;
    }
    .pips {
        display: flex;
    }
    /* a dot of 8px in a button of 24px: small to look at, large enough to hit */
    .pip {
        position: relative;
        width: 1.5rem;
        height: 1.5rem;
        padding: 0;
        border: 0;
        background: none;
        cursor: pointer;
    }
    .pip::after {
        content: "";
        position: absolute;
        inset: 0.5rem;
        border-radius: 50%;
        background: var(--cds-icon-secondary, #6f6f6f);
    }
    .pip[aria-current="true"]::after {
        background: var(--cds-text-primary, #f4f4f4);
    }
    .arrow:focus-visible,
    .pip:focus-visible {
        outline: 2px solid var(--cds-focus, #fff);
        outline-offset: 2px;
    }
    /* who the code is for: a chip for each circle, in a row that scrolls to the side */
    .circles {
        display: flex;
        flex-direction: column;
        gap: 0.5rem;
        min-width: 0;
        margin: 0;
        padding: 0;
        border: 0;
    }
    .circles legend {
        padding: 0;
        font-size: 0.875rem;
        color: var(--cds-text-secondary, #c6c6c6);
    }
    .chips {
        display: flex;
        gap: 0.5rem;
        /* room for the focus ring, which the scrolling row would cut off */
        margin: 0 -0.25rem;
        padding: 0.25rem;
        overflow-x: auto;
        scrollbar-width: none;
    }
    .chips::-webkit-scrollbar {
        display: none;
    }
    .chip {
        position: relative;
        display: grid;
        place-items: center;
        flex: none;
        min-height: 2.75rem;
        padding: 0 1rem;
        border: 1px solid var(--cds-border-strong-01, #8d8d8d);
        border-radius: 1.375rem;
        font-weight: 600;
        cursor: pointer;
    }
    .chip input {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        margin: 0;
        opacity: 0;
        cursor: pointer;
    }
    .chip.on {
        border-color: var(--cds-text-primary, #f4f4f4);
        background: var(--cds-text-primary, #f4f4f4);
        color: var(--cds-background, #161616);
    }
    .chip:focus-within {
        outline: 2px solid var(--cds-focus, #fff);
        outline-offset: 2px;
    }
    .shows {
        display: -webkit-box;
        margin: 0;
        overflow: hidden;
        font-size: 0.875rem;
        color: var(--cds-text-secondary, #c6c6c6);
        -webkit-line-clamp: 2;
        line-clamp: 2;
        -webkit-box-orient: vertical;
    }
    @media (prefers-reduced-motion: reduce) {
        .frame {
            transition: none;
        }
        .controls {
            transition: opacity 150ms linear;
        }
        .with-card .controls:not(.shown) {
            transform: none;
        }
    }
</style>
