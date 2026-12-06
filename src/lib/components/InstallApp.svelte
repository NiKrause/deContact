<script>
    /**
     * @component Offers to install deContact (#146): Chrome's own install dialog where the
     * browser offered one (lib/pwa/install.js), a short guide on an iPhone or iPad, nothing
     * once the app runs installed or where the browser cannot install it.
     *
     * A temporary identity is secured first, everywhere: it lives in the tab, and the
     * installed app is a new start that would open without it. Until then a line says so.
     *
     * On an iPhone or iPad the app on the Home Screen has a storage of its own and starts
     * empty (#181). So there the guide comes only once a relay holds the address book and the
     * vault record too; until then a line says what is missing. The guide names the passkey
     * the installed app is opened with.
     *
     * On Android a browser that offered no dialog installs from its menu: the guide says
     * where, for Samsung Internet, Chrome, Firefox, or any other. An app's own browser
     * (Telegram's, Instagram's) installs nothing: a line says so, with the way into the
     * phone's browser once a passkey keeps the address book.
     */
    import { Button } from "carbon-components-svelte";
    import { androidBrowser, install, installOffer, installPrompt, installed, iosInstallSteps, isIos } from "#lib/pwa/install.js";
    import { browserLink, inAppBrowser } from "#lib/pwa/in-app-browser.js";
    import { session, temporaryAhead } from "#lib/identity/session.js";
    import { checkOnRelay } from "#lib/network/p2p-operations.js";
    import { onRelay } from "../../stores.js";
    import { _ } from "#lib/i18n/index.js";

    /** how often a relay is asked while installing waits for it */
    const ASK_RELAY_EVERY_MS = 10_000;

    /** @type {{ testid?: string }} */
    let { testid = "install-app" } = $props();

    const ios = isIos();
    /** where Share is in this Safari: in a menu from Safari 26 on (iosInstallSteps) */
    const steps = iosInstallSteps();
    /** the browser on an Android phone, whose menu installs: 'samsung', 'chrome', 'firefox' or 'other' */
    const android = androidBrowser();
    /** an app's own browser, which installs nothing */
    const inApp = inAppBrowser();
    /** into the phone's browser, at the start: Safari's link on an iPhone, an intent on Android */
    const outOfApp = inApp ? browserLink(new URL("/", location.href).href, inApp) : undefined;
    let guide = $state(false);
    const temporary = $derived(Boolean($session?.temporary) || $temporaryAhead);
    const offer = $derived(installOffer({ installed: $installed, prompt: $installPrompt, ios, android: Boolean(android), inApp: Boolean(inApp), temporary, onRelay: $onRelay }));
    /** the passkey that opened this session: the one the installed app is opened with */
    const passkey = $derived($session?.slots?.find((slot) => slot.current && !slot.words)?.label ?? "");

    // waiting for a relay: ask now and then, until one holds our address book and vault record
    $effect(() => {
        if (offer !== "wait") return;
        const ask = () => void checkOnRelay().catch((error) => console.log("could not ask the relays:", error?.message));
        ask();
        const timer = setInterval(ask, ASK_RELAY_EVERY_MS);
        return () => clearInterval(timer);
    });

    // the browser offers its dialog now: the button opens that, not the way through the menu
    $effect(() => {
        if ($installPrompt) guide = false;
    });

    function act() {
        if ($installPrompt) install($installPrompt);
        else guide = !guide;
    }
</script>

{#if offer === "install" || offer === "guide"}
    <div class="install" data-testid={testid}>
        <Button kind="tertiary" size="field" on:click={act}>{$_("install.button")}</Button>
        <p class="help">{$_("install.why")}</p>
        {#if guide}
            <div class="guide" role="status" data-testid="{testid}-guide" data-browser={android ?? "safari"}>
                {#if android}
                    <p>{$_(`install.android.${android}`)}</p>
                {:else}
                    <p>{$_(steps === "menu" ? "install.iosMenu" : steps === "share" ? "install.iosShare" : "install.ios")}</p>
                    <p>{passkey ? $_("install.iosAfter", { passkey }) : $_("install.iosAfterNameless")}</p>
                {/if}
            </div>
        {/if}
    </div>
{:else if offer === "browser"}
    <!-- an app's own browser: the phone's browser installs, and opens the address book with the passkey -->
    <div class="install" data-testid={testid}>
        <p class="help" role="status" data-testid="{testid}-browser">{$_(temporary ? "install.browserSecureFirst" : "install.browser")}</p>
        {#if outOfApp && !temporary}
            <a class="bx--btn bx--btn--tertiary bx--btn--field" href={outOfApp} data-testid="{testid}-open-browser">
                {inApp?.platform === "ios" ? $_("inApp.open", { browser: "Safari" }) : $_("inApp.openBrowser")}
            </a>
        {/if}
    </div>
{:else if offer === "secure-first" || offer === "wait"}
    <div class="install" data-testid={testid}>
        <p class="help" role="status" data-testid="{testid}-{offer}">{$_(offer === "wait" ? "install.wait" : ios ? "install.secureFirst" : "install.secureFirstHere")}</p>
    </div>
{/if}

<style>
    .install {
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        gap: 0.25rem;
    }
    .help {
        color: var(--cds-text-secondary);
        font-size: 0.75rem;
    }
    .guide {
        display: flex;
        flex-direction: column;
        gap: 0.25rem;
    }
</style>
