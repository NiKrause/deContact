<script>
    /**
     * @component A new version of deContact is out while this one runs (#121, lib/pwa/update.js).
     * A small banner at the bottom, above the navigation, not a dialog: "A new version of
     * deContact is ready. Reload". It never reloads on its own:
     * - while an exchange is under way (the invitee's form, a request dialog, Show my code,
     *   "Waiting for …") it waits until it is over;
     * - while the address book lives in this tab only (#97) it asks to secure it first, with
     *   the passkey step right there: a reload would lose it;
     * - "Not now" puts it away for an hour, or until the next start.
     * Reload keeps the address, so the person stays where they were. While it is up, the
     * version line under the screen says old → new (AppInfo.svelte).
     */
    import { InlineNotification, NotificationActionButton } from "carbon-components-svelte";
    import { updated } from "$app/state";
    import { asset } from "$app/paths";
    import { hash } from "../../routes/router.js";
    import { exchangesWaiting, qrCodeOpen } from "../../stores.js";
    import { requestDialogsOpen } from "./addressModal.js";
    import { secureWithPasskey, session } from "#lib/identity/session.js";
    import { passkeyProblem } from "#lib/identity/passkeys.js";
    import { fetchNextVersion, nextVersion, updateOffer } from "#lib/pwa/update.js";
    import { notify } from "../../utils/utils.js";
    import { _, t } from "#lib/i18n/index.js";
    import { newPasskeyLabel } from "./passkey-name.js";

    /** when "Not now" was chosen, in this run of the app */
    let dismissedAt = $state();
    let now = $state(Date.now());
    let busy = $state(false);

    const exchanging = $derived(
        $hash === "/onboarding" || $qrCodeOpen || $requestDialogsOpen > 0 || ($exchangesWaiting?.length ?? 0) > 0
    );
    const offer = $derived(
        updateOffer({ updated: updated.current, dismissedAt, now, temporary: Boolean($session?.temporary), exchanging })
    );

    // the new build's version, for the version line: old → new
    $effect(() => {
        if (!updated.current) return;
        fetchNextVersion(asset("/_app/version.json")).then((version) => {
            if (version) nextVersion.set(version);
        });
    });

    const shown = $derived(offer === "reload" || offer === "secure");
    /** how far up from the bottom: above the navigation where it is a bar at the bottom */
    let bottom = $state(16);
    // the bar's height, measured: on the narrowest phones its labels take two lines
    $effect(() => {
        // the navigation is there once the address book is open
        if (!shown || !$session) return;
        const nav = document.querySelector('[data-testid="main-nav"]');
        const measure = () => {
            const bar = nav?.isConnected && getComputedStyle(nav).position === "fixed";
            bottom = bar ? Math.ceil(nav.getBoundingClientRect().height) + 8 : 16;
        };
        measure();
        const observer = nav ? new ResizeObserver(measure) : undefined;
        observer?.observe(nav);
        addEventListener("resize", measure);
        return () => {
            observer?.disconnect();
            removeEventListener("resize", measure);
        };
    });

    // put away: it comes back by itself after an hour
    $effect(() => {
        if (dismissedAt === undefined) return;
        const timer = setInterval(() => (now = Date.now()), 60_000);
        return () => clearInterval(timer);
    });

    function notNow() {
        dismissedAt = Date.now();
        now = dismissedAt;
    }

    /** the same address: hash and all, so the person stays where they were */
    const reload = () => location.reload();

    async function secure() {
        busy = true;
        try {
            await secureWithPasskey({ label: newPasskeyLabel() });
            notify(t("notify.secured"));
        } catch (error) {
            console.log("securing failed:", error?.code ?? error?.name, error?.message);
            notify(passkeyProblem(error), "warning");
        } finally {
            busy = false;
        }
    }
</script>

{#if shown}
    <div class="update-banner" style:bottom="{bottom}px" data-testid="update-banner">
        <InlineNotification
            kind="info"
            title={$_("update.ready")}
            subtitle={offer === "secure" ? $_("update.secureFirst") : ""}
            focusOnOpen={false}
            closeButtonDescription={$_("update.notNow")}
            on:close={notNow}>
            <svelte:fragment slot="actions">
                {#if offer === "reload"}
                    <NotificationActionButton on:click={reload} data-testid="update-reload">{$_("update.reload")}</NotificationActionButton>
                {:else}
                    <NotificationActionButton on:click={secure} disabled={busy} data-testid="update-secure">
                        {busy ? $_("update.busy") : $_("update.secure")}
                    </NotificationActionButton>
                {/if}
            </svelte:fragment>
        </InlineNotification>
    </div>
{/if}

<style>
    /* at the bottom, above the navigation on a phone (its height is measured: `bottom`);
       beside the rail on a desktop. Under a dialog and under the notices at the top */
    .update-banner {
        position: fixed;
        left: 1rem;
        right: 1rem;
        bottom: 1rem;
        z-index: 6500;
        display: flex;
        justify-content: center;
    }
    .update-banner :global(.bx--inline-notification) {
        margin: 0;
        width: 100%;
        max-width: 40rem;
    }
    @media (min-width: 66rem) {
        .update-banner {
            left: 13.5rem;
        }
    }
</style>
