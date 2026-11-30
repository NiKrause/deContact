<script>
    /**
     * @component Who has our card without being in our contacts (lib/card/recipients.js):
     * somebody we answered with "Only share mine", somebody who took our link and saved their
     * card only, a contact we removed while leaving them our card. Listed under My business
     * card, each with "Stop sharing", which asks first and then takes our card out of their
     * book (p2p-operations.js stopSharing). Nothing shows while there is nobody.
     */
    import { Button, ConfirmModal } from "carbon-components-svelte";
    import { stopSharing } from "#lib/network/p2p-operations.js";
    import { shortId } from "#lib/network/peer-list.js";
    import { cardRecipients } from "../../stores.js";
    import { notify } from "../../utils/utils.js";
    import { _, t } from "#lib/i18n/index.js";

    /** the recipient asked about @type {{ did: string, name: string } | undefined} */
    let asking = $state();
    let confirmStop = $state(false);

    function ask(recipient) {
        asking = recipient;
        confirmStop = true;
    }

    async function stop() {
        if (!asking) return;
        const { did, name } = asking;
        await stopSharing(did);
        notify(name ? t("notify.sharingStopped", { name }) : t("notify.sharingStoppedNameless"));
    }
</script>

{#if $cardRecipients.length > 0}
    <section class="recipients" data-testid="card-recipients">
        <h3>{$_("card.recipients")}</h3>
        <p class="helper">{$_("card.recipientsHelp")}</p>
        <ul>
            {#each $cardRecipients as recipient (recipient.did)}
                <li data-testid="card-recipient">
                    <span class="who">{recipient.name || $_("card.recipientNameless", { id: shortId(recipient.did) })}</span>
                    <Button kind="tertiary" size="small" on:click={() => ask(recipient)}>{$_("contacts.stopSharing")}</Button>
                </li>
            {/each}
        </ul>
    </section>
{/if}

<ConfirmModal
        bind:open={confirmStop}
        title={asking?.name ? $_("contacts.stopSharingTitle", { name: asking.name }) : $_("contacts.stopSharingTitleNameless")}
        confirmText={$_("contacts.stopSharing")}
        cancelText={$_("common.cancel")}
        confirm={stop}>
    <p>{$_("contacts.stopSharingText")}</p>
</ConfirmModal>

<style>
    .recipients {
        max-width: 40rem;
        margin-top: 2rem;
    }
    h3 {
        font-size: 1.25rem;
        margin-bottom: 0.25rem;
    }
    .helper {
        color: var(--cds-text-secondary);
        font-size: 0.875rem;
        margin-bottom: 0.5rem;
    }
    ul {
        list-style: none;
        margin: 0;
        padding: 0;
    }
    li {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 1rem;
        padding: 0.5rem 0;
        border-bottom: 1px solid var(--cds-border-subtle-01);
    }
    .who {
        min-width: 0;
        overflow-wrap: anywhere;
    }
    li :global(.bx--btn) {
        margin: 0;
        flex: none;
    }
</style>
