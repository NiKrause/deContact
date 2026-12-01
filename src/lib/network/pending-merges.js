/**
 * Merges chosen in the request dialog that wait for a card (#97, duplicates.js): somebody we
 * know opened our link again under a new DID, and "Merge with …" was ticked. The earlier DID
 * goes only once the card of the new one is in our book. Until then the earlier card is all we
 * have of them: merging at once took it away, and when the new card did not come (their phone
 * reached no relay, or the tab closed before a passkey secured the new identity), the contact
 * was gone.
 *
 * Kept in deviceStorage (held-storage.js), so a merge chosen before a reload still happens.
 */

export const PENDING_MERGES_KEY = 'decontact.pending-merges.v1'

/**
 * @param {Pick<Storage, 'getItem' | 'setItem'>} storage
 * @param {string} [key]
 */
export function createPendingMerges(storage, key = PENDING_MERGES_KEY) {
    /** @returns {Record<string, string>} keep → drop */
    const read = () => {
        try {
            const all = JSON.parse(storage.getItem(key) ?? '{}')
            if (all === null || typeof all !== 'object' || Array.isArray(all)) return {}
            return Object.fromEntries(Object.entries(all).filter(([keep, drop]) => typeof drop === 'string' && drop !== keep))
        } catch {
            return {}
        }
    }
    const write = (all) => storage.setItem(key, JSON.stringify(all))
    return {
        /** `drop` is to go into `keep` once the card of `keep` is here */
        note(keep, drop) {
            if (!keep || !drop || keep === drop) return
            write({ ...read(), [keep]: drop })
        },
        /**
         * The merges whose card is here now, taken off the list: the caller merges them.
         *
         * @param {(did: string) => boolean} cardArrived
         * @returns {{ keep: string, drop: string }[]}
         */
        due(cardArrived) {
            const all = read()
            const due = Object.entries(all).filter(([keep]) => cardArrived(keep))
            if (due.length === 0) return []
            for (const [keep] of due) delete all[keep]
            write(all)
            return due.map(([keep, drop]) => ({ keep, drop }))
        },
        /** a merge waits for `did`'s card */
        waitsFor: (did) => did in read(),
        /** the merge waiting for `did` is off: they were removed, or the earlier card is kept */
        forget(did) {
            const all = read()
            if (!(did in all)) return
            delete all[did]
            write(all)
        }
    }
}
