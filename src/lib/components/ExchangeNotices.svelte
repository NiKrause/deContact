<script>
    /**
     * @component What became of the code we showed (link-outcomes.js), said at the top of the
     * screen, where the person looks once the QR dialog closed by itself:
     * - "Bob Stromwerk has your business card" once their app took the code (until the name
     *   is known: "Your business card was received"); it goes after GIVEN_MS;
     * - for a two-way code, a second one, "Bob Stromwerk's business card is in your contacts",
     *   once theirs arrived, with a link to it. It stays until it is closed or followed (the
     *   link, or their page opened from the list): a notice with something to do has no timer
     *   (WCAG 2.2.1).
     * - the same notice for any other contact whose card arrived (arrivals.js, #99): their
     *   answer to our request, their card from a relay.
     * - somebody we had already took the code (#263, link-outcomes.js `again`): one notice,
     *   "Bob Stromwerk opened your invitation. Their business card is in your contacts
     *   already.", with the link to it, in place of the two above.
     * - a card that arrived belongs to somebody new whose name or email a contact of ours has
     *   (duplicates.js): likely that contact under a new identity, from a browser that had
     *   nothing of theirs (#263). The notice says "is in your contacts twice now" and why; the
     *   link leads to their card, which offers to merge.
     * A phone with a vibration motor gives a short buzz. A screen reader hears them through
     * the live region they are in. No more than MAX at a time, the newest on top.
     *
     * The notices lie over the page, and one with something to do stays. The page keeps as
     * much room free as they are tall (`--exchange-notices-space`, +page.svelte): at its top
     * where they are at the top, at its end where they are at the bottom. So a control at
     * the start or the end of a page is never under a notice for good.
     */
    import { onMount } from "svelte";
    import { ToastNotification } from "carbon-components-svelte";
    import { onContactArrived, onLinkOutcome } from "#lib/network/p2p-operations.js";
    import { myAddressBook, orbitdb, selectedRowIds } from "../../stores.js";
    import { duplicatesOf } from "#lib/card/duplicates.js";
    import { hash } from "../../routes/router.js";
    import { _ } from "#lib/i18n/index.js";

    const GIVEN_MS = 8000;
    const MAX = 3;
    /** what each event feels like in the hand: one buzz when the code worked, two when theirs arrived */
    const VIBRATION = { given: 200, complete: [100, 80, 100] };

    /**
     * kind 'again': somebody we had took our code; `twice`: the card that arrived is likely a
     * contact's we have, under a new identity
     * @type {Array<{ key: number, kind: 'given' | 'complete' | 'again', token?: string, name?: string, id?: string, twice?: boolean }>}
     */
    let notices = $state([]);
    let next = 0;
    /** how tall the notices are together, in px */
    let height = $state(0);
    /** what the page keeps free for them (+page.svelte): their height and the gap to them */
    const SPACE = "--exchange-notices-space";
    $effect(() => {
        const root = document.documentElement;
        if (notices.length && height) root.style.setProperty(SPACE, `${height}px`);
        else root.style.removeProperty(SPACE);
        return () => root.style.removeProperty(SPACE);
    });

    /** @param {'given' | 'complete' | 'again'} kind */
    function show(kind, { token, name, id }, { twice = false } = {}) {
        notices = [{ key: ++next, kind, token, name, id, twice }, ...notices].slice(0, MAX);
        vibrate(VIBRATION[kind] ?? VIBRATION.given);
    }
    /** a card arrived: whether another contact is likely the same person (duplicates.js) */
    const arrived = (event) => show("complete", event, { twice: duplicatesOf($myAddressBook, event.did, $orbitdb?.identity?.id).length > 0 });

    onMount(() => {
        const stopOutcomes = onLinkOutcome((event) => {
            if (event.kind === "given") show(event.again ? "again" : "given", event);
            else if (event.kind === "complete") arrived(event);
        });
        // a card that came some other way says the same as one a code of ours brought back
        const stopArrivals = onContactArrived(arrived);
        return () => {
            stopOutcomes();
            stopArrivals();
        };
    });

    /** where the device can (a phone's browser, mostly) and is allowed to */
    function vibrate(pattern) {
        try {
            navigator.vibrate?.(pattern);
        } catch {
            // no vibration here: the notice says it
        }
    }

    const remove = (key) => (notices = notices.filter((notice) => notice.key !== key));

    // a contact opened from the list is the notice followed too: it would lie over their page.
    // Only while Contacts shows: the selection stays when the person goes elsewhere, and a
    // notice about that contact which comes then is news (#263)
    $effect(() => {
        const opened = $hash === "/contacts" ? $selectedRowIds[0] : undefined;
        if (opened && notices.some((notice) => notice.kind !== "given" && notice.id === opened)) {
            notices = notices.filter((notice) => !(notice.kind !== "given" && notice.id === opened));
        }
    });
    /** the link: their card, on Contacts */
    function open(notice) {
        if (notice.id) selectedRowIds.set([notice.id]);
        remove(notice.key);
    }

    /** @param {{ kind: string, name?: string, twice?: boolean }} notice */
    const title = (tr, notice) => {
        if (notice.kind === "given") return notice.name ? tr("exchangeDone.given", { name: notice.name }) : tr("exchangeDone.givenNameless");
        if (notice.kind === "again") return notice.name ? tr("exchangeDone.again", { name: notice.name }) : tr("exchangeDone.againNameless");
        // without a name there is none to have twice
        if (notice.twice && notice.name) return tr("exchangeDone.twice", { name: notice.name });
        return notice.name ? tr("exchangeDone.complete", { name: notice.name }) : tr("exchangeDone.completeNameless");
    };
</script>

<!-- the live region is there before anything is said in it; each notice in it is no region of its own -->
<div class="exchange-notices" role="status" data-testid="exchange-notices" bind:clientHeight={height}>
    {#each notices as notice (notice.key)}
        <ToastNotification
            role="none"
            kind={notice.twice && notice.name ? "info" : "success"}
            timeout={notice.kind === "given" ? GIVEN_MS : 0}
            pauseOnHover
            title={title($_, notice)}
            closeButtonDescription={$_("toast.close")}
            data-testid="exchange-notice-{notice.kind}"
            data-twice={notice.twice && notice.name ? "true" : undefined}
            on:close={() => remove(notice.key)}>
            {#if notice.twice && notice.name}<p class="why" data-testid="exchange-notice-twice">{$_("exchangeDone.twiceWhy")}</p>{/if}
            {#if notice.kind !== "given" && notice.id}
                <a class="open" href="#/contacts" data-testid="exchange-notice-open" onclick={() => open(notice)}>{$_("exchangeDone.open")}</a>
            {/if}
        </ToastNotification>
    {/each}
</div>

<style>
    /* below the header, at the right (on a desktop at the bottom); under a dialog, which a notice must not cover.
       The page keeps their height free there (+page.svelte, --exchange-notices-space) */
    .exchange-notices {
        position: fixed;
        top: 3.5rem;
        right: 1rem;
        z-index: 7000;
        display: flex;
        flex-direction: column;
        gap: 0.5rem;
        max-width: calc(100% - 2rem);
    }
    .exchange-notices :global(.bx--toast-notification) {
        margin: 0;
    }
    .open {
        display: inline-block;
        margin-bottom: 1rem;
    }
    .why {
        margin: 0.25rem 0 0.5rem;
        font-size: 0.875rem;
    }
    /* a desktop: at the bottom right, away from the tabs and buttons at the top of a contact's
       page; what a page ends with is scrolled out from under them */
    @media (min-width: 66rem) {
        .exchange-notices {
            top: auto;
            bottom: 1rem;
            flex-direction: column-reverse;
        }
    }
    /* a phone: across the screen, 16 px in from its edges */
    @media (max-width: 41.98rem) {
        .exchange-notices {
            left: 1rem;
        }
        .exchange-notices :global(.bx--toast-notification) {
            width: 100%;
            max-width: none;
        }
    }
</style>
