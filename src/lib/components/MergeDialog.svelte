<script>
    /**
     * @component One person under two DIDs (duplicates.js): which entry stays. The one seen
     * last on one of its devices is chosen first. What only the others say is listed, and goes
     * into our note; ours about them (note, circle) moves to the one that stays, and the
     * others are removed as any contact is (p2p-operations.js mergeContacts).
     */
    import { untrack } from "svelte";
    import { ComposedModal, InlineNotification, ModalBody, ModalFooter, ModalHeader, RadioButton, RadioButtonGroup } from "carbon-components-svelte";
    import { lastSeen, onlyOn, toKeep } from "#lib/card/duplicates.js";
    import { mergeContacts } from "#lib/network/p2p-operations.js";
    import { selectedRowIds } from "../../stores.js";
    import { notify } from "../../utils/utils.js";
    import { _, formatDateTime, language, t } from "#lib/i18n/index.js";

    /** @type {{ open: boolean, cards: Array<Record<string, any>>, onclose?: () => void }} */
    let { open = $bindable(false), cards, onclose } = $props();

    const nameOf = (card) => [card.firstName, card.lastName].map((part) => (typeof part === "string" ? part.trim() : "")).filter(Boolean).join(" ");
    const shortDid = (did) => (typeof did === "string" && did.length > 20 ? `${did.slice(0, 12)}…${did.slice(-6)}` : did);

    let keep = $state("");
    let merging = $state(false);
    // when it opens: the one seen last. Not again while it is open: the book changes underneath
    let wasOpen = false;
    $effect(() => {
        if (open && !wasOpen) keep = untrack(() => cards.reduce((a, b) => toKeep(a, b)).owner);
        wasOpen = open;
    });
    const kept = $derived(cards.find((card) => card.owner === keep));
    const others = $derived(cards.filter((card) => card.owner !== keep));
    /** what only the others say, as lines for our note */
    const carried = $derived(kept ? [...new Set(others.flatMap((card) => onlyOn(card, kept, $language)))] : []);

    async function merge() {
        if (!kept) return;
        merging = true;
        try {
            const note = carried.length > 0 ? [t("merge.noteHeader"), ...carried].join("\n") : "";
            for (const [index, other] of others.entries()) {
                await mergeContacts(kept.owner, other.owner, { carried: index === 0 ? note : "" });
            }
            selectedRowIds.set([kept.id]);
            const name = nameOf(kept);
            notify(name ? t("notify.merged", { name }) : t("notify.mergedNameless"));
            open = false;
            onclose?.();
        } catch (error) {
            console.log("could not merge the contacts:", error?.message);
        } finally {
            merging = false;
        }
    }
</script>

<!-- Carbon's footer sends its primary button as the modal's submit -->
<ComposedModal bind:open size="sm" class="merge-dialog" data-testid="merge-dialog" on:submit={merge} on:close={() => onclose?.()}>
    <ModalHeader title={$_("merge.title")} iconDescription={$_("common.close")} />
    <ModalBody hasForm>
        <RadioButtonGroup legendText={$_("merge.lead")} orientation="vertical" bind:selected={keep}>
            {#each cards as card (card.owner)}
                {@const seen = lastSeen(card)}
                <RadioButton value={card.owner} data-testid="merge-keep"
                    labelText={`${nameOf(card) || card.owner} · ${seen ? $_("merge.seen", { value: formatDateTime(seen) }) : $_("merge.neverSeen")} · ${shortDid(card.owner)}`} />
            {/each}
        </RadioButtonGroup>
        <div class="carried" data-testid="merge-carried">
            {#if carried.length > 0}
                <p>{$_("merge.carried")}</p>
                <ul>{#each carried as line (line)}<li>{line}</li>{/each}</ul>
            {:else}
                <p>{$_("merge.nothingCarried")}</p>
            {/if}
        </div>
        <InlineNotification lowContrast hideCloseButton kind="warning" subtitle={$_("merge.warning")} />
    </ModalBody>
    <ModalFooter
        primaryButtonText={$_("merge.confirm")}
        primaryButtonDisabled={merging || !kept}
        secondaryButtonText={$_("common.cancel")}
        on:click:button--secondary={() => { open = false; onclose?.(); }} />
</ComposedModal>

<style>
    .carried {
        margin: 1rem 0;
    }
    .carried ul {
        list-style: disc;
        padding-left: 1.25rem;
    }
    :global(.merge-dialog .bx--inline-notification) {
        max-width: none;
    }
</style>
