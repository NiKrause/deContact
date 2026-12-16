/**
 * The invitation links we opened, as the invitee (#86). Pure functions and a small store
 * without app state (exchanges.spec.js); p2p-operations.js sends and answers.
 *
 * Bob opens Alice's link. His app asks Alice's device for her card with the link's token,
 * and, when the token allows a two-way exchange, for an invitation into her book as well
 * (contact-messages.js). Then Bob saves his card and chooses:
 * - 'share' ("Save and share with Alice"): his card goes into her book with her invitation,
 *   now or when the invitation arrives;
 * - 'only' ("Save only"): nothing of his goes into her book; a request of hers is declined,
 *   as Cancel does in the request dialog;
 * - 'save' (the token allows no two-way exchange, or could not be checked): no choice was
 *   offered; a request of hers is asked for in the dialog, as anybody else's.
 *
 * Until Bob chooses, a request of Alice's waits (no dialog during onboarding). His app
 * resends with the same token until it has what it needs (exchangeNeeds), every
 * EXCHANGE_RETRY_MS until the token expires. The choice outlives a reload: an invitation
 * that arrives later is used, or declined, without asking him again.
 */

/** how often the invitee resends while the inviter's phone does not answer */
export const EXCHANGE_RETRY_MS = 15_000

export const CHOICES = ['share', 'only', 'save']

const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value)

/**
 * What the invitee still needs from the inviter, and whether to tell the person.
 *
 * Before the choice, an invitation is asked for together with the card, in case the
 * person shares: the inviter's phone answers once, while it is in their hand. After
 * "Save and share", it is asked for until it arrives.
 *
 * The inviter's card may be here as a copy from the link's mailbox, taken while their phone
 * did not answer (#163). The person has a card to look at and waits for nothing. But the
 * copy is not the card their phone writes: it does not update itself, and their phone has
 * not heard of us, so their code is still on their screen. Their phone is asked on, as if no
 * card had come, until its own card replaces the copy.
 *
 * An inviter whose card we had when the link was opened (`known`, #263) is asked once all
 * the same, until their phone took the request (`heard`): that is how they learn that the
 * link was opened, and by whom.
 *
 * @param {{ twoWay: boolean, choice?: string, shared?: boolean, known?: boolean, heard?: boolean }} exchange
 * @param {{ cardArrived: boolean, cardIsCopy?: boolean, invitationHeld?: boolean, declinedByInviter?: boolean }} state
 *   cardArrived: the inviter's card is in our book; cardIsCopy: it is the copy from the
 *   link's mailbox, not written by their phone; invitationHeld: an invitation of theirs
 *   waits for our choice; declinedByInviter: they canceled our request instead
 * @returns {{ send: boolean, twoWay: boolean, waiting: boolean }}
 *   send: resend the request; twoWay: ask for an invitation in it;
 *   waiting: show "Waiting for <name>'s phone…"
 */
export function exchangeNeeds(exchange, { cardArrived, cardIsCopy = false, invitationHeld = false, declinedByInviter = false }) {
    if (declinedByInviter) return { send: false, twoWay: false, waiting: false }
    const sharing = exchange.choice === 'share'
    const undecided = exchange.choice === undefined
    // the card their phone wrote into our book
    const theirOwn = cardArrived && !cardIsCopy
    const wantsInvitation =
        exchange.twoWay && !exchange.shared && !invitationHeld && (sharing || (undecided && !theirOwn))
    // somebody we had already (#263): nothing is needed of them, but their phone is told once
    // that the link was opened, so that their code closes and says who it was
    const toTell = exchange.known === true && exchange.heard !== true
    return {
        send: !theirOwn || wantsInvitation || toTell,
        twoWay: wantsInvitation,
        // he waits for what he asked for himself, not for an invitation he may not use
        waiting: !cardArrived || (sharing && wantsInvitation)
    }
}

/**
 * The exchanges of this device, by inviter DID, until their tokens expire.
 *
 * @param {{ getItem: (key: string) => string | null, setItem: (key: string, value: string) => void }} storage e.g. localStorage
 */
export function createExchangeStore(storage, key = 'decontact.exchanges.v1') {
    const load = () => {
        try {
            const exchanges = JSON.parse(storage.getItem(key) ?? '{}')
            return isObject(exchanges) ? exchanges : {}
        } catch {
            return {}
        }
    }
    const save = (exchanges, now) => {
        for (const inviter of Object.keys(exchanges)) {
            if (!(exchanges[inviter]?.expiresAt > now)) delete exchanges[inviter]
        }
        storage.setItem(key, JSON.stringify(exchanges))
    }
    const current = (exchanges, inviter, now) => {
        const exchange = Object.hasOwn(exchanges, inviter) ? exchanges[inviter] : undefined
        return isObject(exchange) && exchange.expiresAt > now ? exchange : undefined
    }
    return {
        /**
         * We opened a verified link of `inviter`. Opening it again (a reload) keeps the
         * choice; another link of theirs starts over.
         *
         * @param {{ inviter: string, token: string, expiresAt: number, twoWay: boolean, peer?: string, key?: string }} link
         *   peer: the inviter's device the link names, where requests go (contact-protocol.js);
         *   key: the link's key, which leads to its mailbox on the relay (link-mail.js, #163)
         */
        opened({ inviter, token, expiresAt, twoWay, peer, key, relay, pairwise }, now = Date.now()) {
            const exchanges = load()
            const known = current(exchanges, inviter, now)
            exchanges[inviter] = known?.token === token ? known : { inviter, token, expiresAt, twoWay: Boolean(twoWay) }
            if (typeof peer === 'string') exchanges[inviter].peer = peer
            if (typeof key === 'string') exchanges[inviter].key = key
            // the address of the relay the link names (#234, contact-address.js)
            if (typeof relay === 'string') exchanges[inviter].relay = relay
            // their link says their app uses a DID per relationship (#273, contact-address.js)
            if (pairwise === true) exchanges[inviter].pairwise = true
            save(exchanges, now)
            return { ...exchanges[inviter] }
        },
        /** the exchange with `inviter`, while its token is valid */
        get(inviter, now = Date.now()) {
            const exchange = current(load(), inviter, now)
            return exchange ? { ...exchange } : undefined
        },
        /** every exchange whose token is valid */
        all(now = Date.now()) {
            const exchanges = load()
            return Object.keys(exchanges).map((inviter) => current(exchanges, inviter, now)).filter(Boolean).map((it) => ({ ...it }))
        },
        /** the person chose (CHOICES); opening the link again lets them choose again */
        chose(inviter, choice, now = Date.now()) {
            if (!CHOICES.includes(choice)) throw new Error(`no such choice: ${choice}`)
            const exchanges = load()
            const exchange = current(exchanges, inviter, now)
            if (!exchange) return undefined
            // another choice: the answer in the link's mailbox no longer says it
            if (exchange.choice !== choice) delete exchange.mailed
            exchange.choice = choice
            save(exchanges, now)
            return { ...exchange }
        },
        /**
         * Our answer for `choice` lies in the link's mailbox (#163): the inviter finds it there
         * when their phone is back. Choosing again leaves a new one.
         */
        mailed(inviter, choice, now = Date.now()) {
            const exchanges = load()
            const exchange = current(exchanges, inviter, now)
            if (!exchange) return
            exchange.mailed = choice
            save(exchanges, now)
        },
        /**
         * Notes a mail of the link's mailbox as taken (by the hash of its entry).
         *
         * @returns {boolean} whether it is the first time
         */
        takeMail(inviter, hash, now = Date.now()) {
            const exchanges = load()
            const exchange = current(exchanges, inviter, now)
            if (!exchange || typeof hash !== 'string') return false
            const taken = Array.isArray(exchange.mail) ? exchange.mail.filter((it) => typeof it === 'string') : []
            if (taken.includes(hash)) return false
            exchange.mail = [...taken, hash].slice(-20)
            save(exchanges, now)
            return true
        },
        /**
         * Whether we had the inviter's card when this link was opened first (#263): they come
         * again. Kept as it was said first: the link opened again finds the card this exchange
         * brought. Another identity on this device (`by`) has a book of its own, and looks anew.
         *
         * @param {boolean} known their card is in our book now
         * @param {string} [by] the DID whose book was looked into
         * @returns {boolean | undefined} what is kept; undefined without an exchange
         */
        knew(inviter, known, by, now = Date.now()) {
            const exchanges = load()
            const exchange = current(exchanges, inviter, now)
            if (!exchange) return undefined
            if (typeof exchange.known !== 'boolean' || exchange.knownBy !== by) {
                exchange.known = Boolean(known)
                if (by === undefined) delete exchange.knownBy
                else exchange.knownBy = by
                // what their phone heard was of the other identity
                delete exchange.heard
                save(exchanges, now)
            }
            return exchange.known
        },
        /**
         * The phone of an inviter we had already took our request (#263): their code did its
         * job and they read that we opened it. Nothing more is asked of them until we choose.
         */
        heard(inviter, now = Date.now()) {
            const exchanges = load()
            const exchange = current(exchanges, inviter, now)
            if (!exchange || exchange.heard === true) return
            exchange.heard = true
            save(exchanges, now)
        },
        /**
         * The link is a link for a post (#298), as the inviter's offer in its mailbox says: its
         * inviter may answer us days after we opened it.
         */
        forPost(inviter, now = Date.now()) {
            const exchanges = load()
            const exchange = current(exchanges, inviter, now)
            if (!exchange || exchange.post === true) return
            exchange.post = true
            save(exchanges, now)
        },
        /** our card went into the inviter's book */
        shared(inviter, now = Date.now()) {
            const exchanges = load()
            const exchange = current(exchanges, inviter, now)
            if (!exchange) return
            exchange.shared = true
            save(exchanges, now)
        },
        /**
         * We removed the inviter (#82): nothing is resent to them. Every resend carries an
         * invitation, and inviting them again would lift the revocation.
         *
         * @returns {boolean} whether there was an exchange with them
         */
        forget(inviter, now = Date.now()) {
            const exchanges = load()
            const known = Object.hasOwn(exchanges, inviter)
            delete exchanges[inviter]
            save(exchanges, now)
            return known
        }
    }
}
