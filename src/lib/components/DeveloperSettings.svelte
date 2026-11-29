<script>
    /**
     * @component Settings → Developer (#110): what only a developer needs: the DID, the peer id
     * and peers, and the two drop actions, each behind a confirmation.
     */
    import { Button, ConfirmModal, TextInput } from "carbon-components-svelte";
    import { _ } from "#lib/i18n/index.js";
    import { libp2p, connectedPeers, orbitdb, dbMyAddressBook, selectedAddr } from "../../stores.js";

    /** which drop waits for its confirmation */
    let confirmFollowers = $state(false);
    let confirmBook = $state(false);

    /** the copies of other people's books we keep, and their cards that came from them */
    async function dropFollowers() {
        const addressRecords = await $dbMyAddressBook.all();
        console.log("dropping DropFollowerDBs db!", addressRecords);
        const me = $orbitdb?.identity?.id;
        const ourBook = String($dbMyAddressBook.address);
        for (const addressRecord of addressRecords) {
            // our own book stays: our card, and a contact added by hand, which has our DID and
            // names our book (it was dropped with the copies)
            const { own, owner, sharedAddress } = addressRecord.value;
            if (own || owner === me || String(sharedAddress) === ourBook) continue;
            // placeholders and revocations (#82) name no book of somebody else
            if (!addressRecord.value.sharedAddress) continue;
            console.log("dropping follower db", addressRecord.value.sharedAddress);
            const followerDB2DDrop = await $orbitdb.open(addressRecord.value.sharedAddress);
            await followerDB2DDrop.drop();
            if (addressRecord.value.subscriber) {
                const deleteHash = await $dbMyAddressBook.del(addressRecord.key);
                console.log("deleteHash", deleteHash);
            }
        }
        console.log("addressRecords", addressRecords);
        selectedAddr.set({});
        window.location.hash = "#/";
    }

    /** this device's copy of our address book */
    async function dropBook() {
        console.log("dropping address db!");
        await $dbMyAddressBook.drop();
        const addressRecords = await $dbMyAddressBook.all();
        console.log("addressRecords", addressRecords);
        selectedAddr.set({});
        window.location.hash = "#/";
    }
</script>

<div class="fields" data-testid="developer">
    <TextInput labelText={$_("settings.did")} helperText={$_("settings.didHelp")} size="sm" readonly value={$orbitdb?.identity?.id} />
    <TextInput labelText={$_("settings.peerId")} helperText={$_("settings.peerIdHelp")} size="sm" readonly value={$libp2p?.peerId?.toString()} />
    <TextInput labelText={$_("settings.peers")} helperText={$_("settings.peersHelp")} size="sm" readonly value={$connectedPeers} />
    <div class="drops">
        <Button data-cy="DropFollowerDBs" kind="danger-tertiary" size="sm" on:click={() => (confirmFollowers = true)}>{$_("settings.dropFollowers")}</Button>
        <Button data-cy="DropAddressDB" kind="danger-tertiary" size="sm" on:click={() => (confirmBook = true)}>{$_("settings.dropAddressBook")}</Button>
    </div>
</div>

<ConfirmModal
        bind:open={confirmFollowers}
        title={$_("settings.dropFollowersTitle")}
        confirmText={$_("settings.drop")}
        cancelText={$_("common.cancel")}
        confirm={dropFollowers}>
    <p>{$_("settings.dropFollowersText")}</p>
</ConfirmModal>
<ConfirmModal
        bind:open={confirmBook}
        title={$_("settings.dropAddressBookTitle")}
        confirmText={$_("settings.drop")}
        cancelText={$_("common.cancel")}
        confirm={dropBook}>
    <p>{$_("settings.dropAddressBookText")}</p>
</ConfirmModal>

<style>
    .fields {
        display: flex;
        flex-direction: column;
        gap: 1.5rem;
    }
    .drops {
        display: flex;
        flex-wrap: wrap;
        gap: 0.5rem;
    }
    .drops :global(.bx--btn) {
        margin: 0;
    }
</style>
