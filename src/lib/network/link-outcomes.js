/**
 * What became of the codes we showed: the side of the person who shows "Show my code" (the
 * inviter). Without app state (link-outcomes.spec.js): p2p-operations.js reports, the QR
 * dialog, the notices and Exchange listen (QRCodeModal.svelte, ExchangeNotices.svelte,
 * Exchange.svelte).
 *
 * Alice shows her code, Bob opens the link (contact-messages.js, exchanges.js):
 * - 'taken': Bob's app asked with the code's token, from his phone or with an answer in the
 *   link's mailbox, and Alice's app took it. The code did its job: the dialog that still
 *   shows this token closes. Nothing has gone to him yet: sending him her invitation and
 *   writing her card into his book can take a minute on a slow network, and his card can be
 *   in her book before that. Once per token.
 * - 'given': her card is in his book now. Once per token: his app resends until her card
 *   has arrived, and each resend is taken again.
 * - 'complete': the token allowed a two-way exchange, Alice's app sent Bob an invitation,
 *   and his card arrived in her book: one that was not there when the token was taken, or
 *   one that changed since.
 * - Somebody we had already (their card was in our book when the token was taken, #263):
 *   'taken' and 'given' say `again`, with the `id` of their card, and nothing is waited for:
 *   no 'complete', and they are not among those whose card may still come. The notice then
 *   says that the two have each other already, not that somebody new has our card.
 * - 'asked': somebody's request is in the request dialog. With "Let them ask first" the
 *   request dialog takes over from the code.
 *
 * The name comes from Bob's signed request (`from`, contact-messages.js FROM_FIELDS): his
 * app may ask before he typed it, and then it is known only once his card arrives.
 */

/** "Bob Stromwerk": the first and the last name a request or a card carries, or '' */
export function nameOf(card) {
    return [card?.firstName, card?.lastName]
        .map((part) => (typeof part === 'string' ? part.trim() : ''))
        .filter(Boolean)
        .join(' ')
}

/** a card of `did`, not our placeholder for it nor an answer of "request canceled" */
export function isCardOf(card, did) {
    if (card?.owner !== did) return false
    if (card.firstName === 'invited' && card.lastName === did) return false
    return card.firstName !== 'request canceled'
}

/** what tells a card that arrived from the one that was there before */
const fingerprint = (card) => (card ? JSON.stringify(card) : undefined)

/**
 * @typedef {{ kind: 'taken', token: string, did: string, name?: string, twoWay: boolean, again?: true, id?: string }
 *   | { kind: 'given', token: string, did: string, name?: string, twoWay: boolean, again?: true, id?: string }
 *   | { kind: 'complete', token: string, did: string, name?: string, id?: string }
 *   | { kind: 'asked', did: string, token?: string }} LinkEvent
 */

export function createLinkOutcomes() {
    /** token -> { did, twoWay, name, before, expiresAt, given, complete, again, id } */
    const links = new Map()
    /** @type {Set<(event: LinkEvent) => void>} */
    const listeners = new Set()

    const emit = (event) => {
        for (const listener of listeners) {
            try {
                listener(event)
            } catch (error) {
                console.log(`a listener of ${event.kind} failed:`, error?.message)
            }
        }
        return event
    }
    const current = (entry, now) => !(entry.expiresAt <= now)
    /** what an event says of somebody we had already */
    const known = (entry) => (entry.again ? { again: true, ...(entry.id ? { id: entry.id } : {}) } : {})

    return {
        /** @param {(event: LinkEvent) => void} listener @returns {() => void} unsubscribes */
        subscribe(listener) {
            listeners.add(listener)
            return () => listeners.delete(listener)
        },
        /**
         * We took the token of `did`'s request, before anything went to them: 'taken', the
         * first time. Again for each resend: a name or a two-way exchange it brings is kept.
         *
         * @param {string} token the token as the link carries it
         * @param {string} did the person who opened the link
         * @param {{ name?: string, twoWay?: boolean, card?: object, expiresAt?: number }} options
         *   name: the one their request carries; twoWay: we sent them an invitation into our
         *   book; card: the card of theirs our book holds now, if any: with one, they come
         *   again; expiresAt: the token's
         * @returns {boolean} whether it is the first time
         */
        accepted(token, did, { name, twoWay = false, card, expiresAt } = {}) {
            const earlier = links.get(token)
            if (earlier) {
                if (name && !earlier.name) earlier.name = name
                if (twoWay && !earlier.twoWay) {
                    earlier.twoWay = true
                    earlier.complete = earlier.again
                }
                return false
            }
            const again = Boolean(card)
            const entry = {
                did,
                twoWay: Boolean(twoWay),
                // somebody we have: by the name on their card, which their request may not carry
                name: name || (again ? nameOf(card) : '') || undefined,
                before: fingerprint(card),
                expiresAt,
                given: false,
                // their card is here already: nothing to wait for
                complete: !twoWay || again,
                again,
                id: again ? (card.id ?? card._id) : undefined
            }
            links.set(token, entry)
            emit({ kind: 'taken', token, did, name: entry.name, twoWay: entry.twoWay, ...known(entry) })
            return true
        },
        /**
         * Our card went into their book: 'given', once per token.
         *
         * @returns {LinkEvent | undefined}
         */
        given(token) {
            const entry = links.get(token)
            if (!entry || entry.given) return undefined
            entry.given = true
            return emit({ kind: 'given', token, did: entry.did, name: entry.name, twoWay: entry.twoWay, ...known(entry) })
        },
        /**
         * Our book as it is now (its cards with their `id`): 'complete' for each two-way
         * exchange whose card arrived.
         *
         * @param {Array<any>} cards
         * @returns {LinkEvent[]}
         */
        bookChanged(cards, now = Date.now()) {
            const events = []
            for (const [token, entry] of links) {
                if (!entry.given || entry.complete || !current(entry, now)) continue
                const card = (cards ?? []).find((it) => isCardOf(it, entry.did))
                if (!card || fingerprint(card) === entry.before) continue
                entry.complete = true
                const name = nameOf(card) || entry.name
                if (name) entry.name = name
                events.push({ kind: 'complete', token, did: entry.did, name, id: card.id ?? card._id })
            }
            return events.map(emit)
        },
        /**
         * A request of `did` goes into the request dialog.
         *
         * @param {string} did
         * @param {string} [token] the invitation link token it came with, if any
         */
        asked(did, token) {
            return emit({ kind: 'asked', did, token })
        },
        /**
         * Whether a code we showed still waits for the card of `did`: its 'complete' will say
         * that it arrived (arrivals.js leaves it to that).
         *
         * @param {string} did
         */
        expects(did, now = Date.now()) {
            for (const entry of links.values()) {
                if (entry.did === did && entry.twoWay && !entry.complete && current(entry, now)) return true
            }
            return false
        },
        /**
         * The two-way exchanges given and not complete yet, newest first: Exchange says whose
         * card may still come.
         *
         * @returns {Array<{ token: string, did: string, name?: string }>}
         */
        waiting(now = Date.now()) {
            return [...links]
                .filter(([, entry]) => entry.given && !entry.complete && current(entry, now))
                .map(([token, entry]) => ({ token, did: entry.did, name: entry.name }))
                .reverse()
        }
    }
}
