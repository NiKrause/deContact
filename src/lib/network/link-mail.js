/**
 * What an invitation link leaves on the relay, so that it works while the inviter's phone is
 * offline (#163, variant A). The link carries a random key (`k`, in the fragment, which no
 * server sees). From it both sides make the name of the link's mailbox (link-mailbox.js) and a
 * key pair to seal with. Five kinds of mail go into the mailbox, each signed by its sender's
 * did:key and sealed, so the relay and anybody without the link or the key read nothing:
 *
 * - `offer`, from the inviter, sealed to the link: her card as the code's circle and business
 *   card make it, and the link's token. Whoever has the link reads it while she is offline.
 *   So her card is no longer one-time: anybody the link is passed on to can read this copy
 *   until its token expires. Who may write a card back into her book stays one-time.
 * - `answer`, from an invitee, sealed to the inviter: the request his app would send her
 *   device (contact-messages.js), and his card if he shares. It waits there for her.
 * - `reply`, from the inviter, sealed to that invitee: her request back, with her invitation
 *   into her book, for when his app is next open.
 * - `taken`, from the inviter, sealed to the link: the link's token was taken, and a mark of
 *   who took it that only says "you" to that very DID (takenMark). A link opened again under
 *   another identity, in another browser or after its tab was closed, reads it and says that
 *   the invitation was accepted already (OnBoarding.svelte), while her app holds its request
 *   (contact-messages.js `quietIfTaken`).
 * - `withdrawn`, from the inviter, sealed to the link: she withdrew a link for a post (#298).
 *   An app that reads it no longer takes her card from the `offer`, and says so. It is a
 *   request, not a lock: the `offer` stays in the mailbox, which a relay does not delete, and
 *   whoever has the key can still open it.
 *
 * An `offer` for a link for a post (#298) says so (`post`): whoever opens such a link takes her
 * card from it at once, as her phone will ask her before anybody gets more.
 *
 * Another kind has a link of its own, with nothing of an invitation in it (#215):
 *
 * - `design`, from whoever made a set of business card designs for somebody, sealed to the
 *   link: one design of the set (card/design-set.js), a mail for each. Whoever has the link
 *   reads them. A design carries no personal data.
 *
 * Pure functions (link-mail.spec.js); p2p-operations.js writes and reads the mailbox.
 */
import { base64url } from 'multiformats/bases/base64'
import { publicKeyFromDid } from '@le-space/orbitdb-access-controller-decontact'
import { encryptionKeyOfDid, encryptionKeysFromSeed, isSeal, openJson, sealJson } from '../encryption/sealing.js'

export const MAIL_KINDS = /** @type {const} */ (['offer', 'answer', 'reply', 'design', 'taken', 'withdrawn'])
/** the largest mail, sealed: a card with a photo and a request */
export const MAX_MAIL_LENGTH = 400 * 1024
const KEY_BYTES = 16
const LINK_KEY = /^[A-Za-z0-9_-]{22}$/
const SIGNATURE = /^[A-Za-z0-9_-]{86}$/

const encode = (text) => new TextEncoder().encode(text)
const isRecord = (value) => value !== null && typeof value === 'object' && !Array.isArray(value)

/** a new key for a link: 16 random bytes, 22 characters in the link */
export const newLinkKey = () => base64url.baseEncode(crypto.getRandomValues(new Uint8Array(KEY_BYTES)))

/** whether `text` has the form of a link's key */
export const isLinkKey = (text) => typeof text === 'string' && LINK_KEY.test(text)

/** 32 bytes for one purpose, from the link's key */
async function derived(key, purpose) {
    if (!isLinkKey(key)) throw new TypeError('Not the key of a link')
    return new Uint8Array(await crypto.subtle.digest('SHA-256', encode(`decontact/link/v1/${purpose}\n${key}`)))
}

/** what the mailbox of a link is named after: not the key, and nothing that leads back to it */
export async function mailboxIdOf(key) {
    return base64url.baseEncode((await derived(key, 'mailbox')).subarray(0, 20))
}

/** the key pair of a link: what an offer is sealed to, and what opens it */
export async function linkKeysOf(key) {
    const seed = await derived(key, 'seal')
    try {
        return await encryptionKeysFromSeed(seed)
    } finally {
        seed.fill(0)
    }
}

const contextOf = (kind, recipient) => `decontact/link-mail/v1/${kind}/${recipient}`
const signedBytes = (kind, recipient, payload) => encode(`${contextOf(kind, recipient)}\n${payload}`)

/**
 * A mail for a mailbox: signed by `signer`, sealed to `recipient`.
 *
 * @param {{ did: string, sign: (bytes: Uint8Array) => Promise<Uint8Array> }} signer
 * @param {{ kind: typeof MAIL_KINDS[number], to: string, key: Uint8Array, body: object }} mail
 *   to: who it is for, as the seal's context: the link's mailbox id for an offer, a DID
 *   otherwise; key: their X25519 public key
 * @param {{ now?: number }} [options]
 * @returns {Promise<{ v: 1, kind: string, sealed: object }>}
 */
export async function sealMail(signer, { kind, to, key, body }, { now = Date.now() } = {}) {
    if (!MAIL_KINDS.includes(kind)) throw new TypeError('Not a kind of mail')
    const payload = JSON.stringify({ sender: signer.did, at: now, body })
    const sig = base64url.baseEncode(await signer.sign(signedBytes(kind, to, payload)))
    return { v: 1, kind, sealed: await sealJson(key, { payload, sig }, { context: contextOf(kind, to) }) }
}

/**
 * Opens a mail of `kind` sealed for us. Never throws.
 *
 * @param {any} mail an entry of a mailbox
 * @param {{ kind: typeof MAIL_KINDS[number], to: string, keys: { publicKey: Uint8Array, privateKey: CryptoKey } }} options
 * @returns {Promise<{ ok: true, sender: string, at: number, body: any } | { ok: false, reason: string }>}
 *   sender: the DID whose signature the mail carries
 */
export async function openMail(mail, { kind, to, keys }) {
    if (!isRecord(mail) || mail.v !== 1 || mail.kind !== kind || !isSeal(mail.sealed)) return { ok: false, reason: `not ${kind} mail` }
    if (mail.sealed.ct.length > MAX_MAIL_LENGTH) return { ok: false, reason: 'too large' }
    let opened
    try {
        opened = await openJson(keys, mail.sealed, { context: contextOf(kind, to) })
    } catch {
        return { ok: false, reason: 'not sealed for us' }
    }
    if (!isRecord(opened) || typeof opened.payload !== 'string' || typeof opened.sig !== 'string' || !SIGNATURE.test(opened.sig)) {
        return { ok: false, reason: 'not signed' }
    }
    let inner
    try {
        inner = JSON.parse(opened.payload)
    } catch {
        return { ok: false, reason: 'not signed' }
    }
    if (!isRecord(inner) || typeof inner.sender !== 'string' || !Number.isSafeInteger(inner.at) || !isRecord(inner.body)) {
        return { ok: false, reason: 'not a mail' }
    }
    const publicKey = publicKeyFromDid(inner.sender)
    let valid = false
    try {
        valid = Boolean(publicKey) && (await publicKey.verify(signedBytes(kind, to, opened.payload), base64url.baseDecode(opened.sig)))
    } catch {
        valid = false
    }
    if (!valid) return { ok: false, reason: 'signature does not match the sender' }
    return { ok: true, sender: inner.sender, at: inner.at, body: inner.body }
}

/**
 * The inviter's offer for a link: her card and the link's token, sealed to the link; post: it
 * is a link for a post (#298)
 */
export async function sealOffer(signer, linkKey, { token, card, post = false }, options) {
    const [to, keys] = await Promise.all([mailboxIdOf(linkKey), linkKeysOf(linkKey)])
    return sealMail(signer, { kind: 'offer', to, key: keys.publicKey, body: { token, card, ...(post === true ? { post: true } : {}) } }, options)
}

/**
 * The offer of a link, if `mail` is it: signed by the link's inviter, for this very token.
 *
 * @returns {Promise<{ ok: true, card: object, at: number, post: boolean } | { ok: false, reason: string }>}
 *   post: a link for a post (#298)
 */
export async function openOffer(mail, linkKey, { inviter, token }) {
    const [to, keys] = await Promise.all([mailboxIdOf(linkKey), linkKeysOf(linkKey)])
    const opened = await openMail(mail, { kind: 'offer', to, keys })
    if (!opened.ok) return opened
    if (opened.sender !== inviter) return { ok: false, reason: 'not from the inviter' }
    if (opened.body.token !== token) return { ok: false, reason: 'for another link' }
    if (!isRecord(opened.body.card)) return { ok: false, reason: 'no card' }
    return { ok: true, card: opened.body.card, at: opened.at, post: opened.body.post === true }
}

/**
 * The inviter's note that she withdrew a link for a post (#298): sealed to the link.
 *
 * @param {{ did: string, sign: (bytes: Uint8Array) => Promise<Uint8Array> }} signer
 * @param {string} linkKey
 * @param {{ token: string }} note
 * @param {{ now?: number }} [options]
 */
export async function sealWithdrawn(signer, linkKey, { token }, options) {
    const [to, keys] = await Promise.all([mailboxIdOf(linkKey), linkKeysOf(linkKey)])
    return sealMail(signer, { kind: 'withdrawn', to, key: keys.publicKey, body: { token } }, options)
}

/**
 * The note that a link was withdrawn, if `mail` is it: signed by the link's inviter, for this
 * very token.
 *
 * @returns {Promise<{ ok: true, at: number } | { ok: false, reason: string }>}
 */
export async function openWithdrawn(mail, linkKey, { inviter, token }) {
    const [to, keys] = await Promise.all([mailboxIdOf(linkKey), linkKeysOf(linkKey)])
    const opened = await openMail(mail, { kind: 'withdrawn', to, keys })
    if (!opened.ok) return opened
    if (opened.sender !== inviter) return { ok: false, reason: 'not from the inviter' }
    if (opened.body.token !== token) return { ok: false, reason: 'for another link' }
    return { ok: true, at: opened.at }
}

/**
 * Who took a link, as its `taken` mail says it: made from the link's key and their DID, so
 * that the DID can tell it is itself and nobody with the link learns the DID.
 *
 * @param {string} linkKey
 * @param {string} did
 */
export async function takenMark(linkKey, did) {
    return base64url.baseEncode((await derived(linkKey, `taken/${did}`)).subarray(0, 16))
}

/**
 * The inviter's note that a link was taken, and by whom (takenMark): sealed to the link.
 *
 * @param {{ did: string, sign: (bytes: Uint8Array) => Promise<Uint8Array> }} signer
 * @param {string} linkKey
 * @param {{ token: string, by: string }} note
 * @param {{ now?: number }} [options]
 */
export async function sealTaken(signer, linkKey, { token, by }, options) {
    const [to, keys] = await Promise.all([mailboxIdOf(linkKey), linkKeysOf(linkKey)])
    return sealMail(signer, { kind: 'taken', to, key: keys.publicKey, body: { token, by } }, options)
}

/**
 * The note that a link was taken, if `mail` is it: signed by the link's inviter, for this
 * very token.
 *
 * @param {any} mail
 * @param {string} linkKey
 * @param {{ inviter: string, token: string }} link
 * @returns {Promise<{ ok: true, by: string, at: number } | { ok: false, reason: string }>}
 */
export async function openTaken(mail, linkKey, { inviter, token }) {
    const [to, keys] = await Promise.all([mailboxIdOf(linkKey), linkKeysOf(linkKey)])
    const opened = await openMail(mail, { kind: 'taken', to, keys })
    if (!opened.ok) return opened
    if (opened.sender !== inviter) return { ok: false, reason: 'not from the inviter' }
    if (opened.body.token !== token) return { ok: false, reason: 'for another link' }
    if (typeof opened.body.by !== 'string') return { ok: false, reason: 'nobody named' }
    return { ok: true, by: opened.body.by, at: opened.at }
}

/** an invitee's answer: his request for her device, and his card if he shares; sealed to the inviter */
export async function sealAnswer(signer, inviter, { token, request, card }, options) {
    const key = encryptionKeyOfDid(inviter)
    if (!key) throw new Error(`${inviter} is not a did:key we can seal to`)
    return sealMail(signer, { kind: 'answer', to: inviter, key, body: { token, request, ...(card ? { card } : {}) } }, options)
}

/**
 * An answer in a mailbox of ours.
 *
 * @param {any} mail
 * @param {{ me: string, keys: object, token: string }} options our DID, our X25519 pair, the link's token
 * @returns {Promise<{ ok: true, sender: string, request: string, card?: object, at: number } | { ok: false, reason: string }>}
 */
export async function openAnswer(mail, { me, keys, token }) {
    const opened = await openMail(mail, { kind: 'answer', to: me, keys })
    if (!opened.ok) return opened
    if (opened.body.token !== token) return { ok: false, reason: 'for another link' }
    if (typeof opened.body.request !== 'string') return { ok: false, reason: 'no request' }
    const card = isRecord(opened.body.card) && opened.body.card.owner === opened.sender ? opened.body.card : undefined
    return { ok: true, sender: opened.sender, request: opened.body.request, ...(card ? { card } : {}), at: opened.at }
}

/** the inviter's reply to one invitee: her request back, with her invitation; sealed to him */
export async function sealReply(signer, invitee, { token, request }, options) {
    const key = encryptionKeyOfDid(invitee)
    if (!key) throw new Error(`${invitee} is not a did:key we can seal to`)
    return sealMail(signer, { kind: 'reply', to: invitee, key, body: { token, request } }, options)
}

/**
 * A reply for us in the mailbox of a link we opened.
 *
 * @returns {Promise<{ ok: true, request: string, at: number } | { ok: false, reason: string }>}
 */
export async function openReply(mail, { me, keys, inviter, token }) {
    const opened = await openMail(mail, { kind: 'reply', to: me, keys })
    if (!opened.ok) return opened
    if (opened.sender !== inviter) return { ok: false, reason: 'not from the inviter' }
    if (opened.body.token !== token) return { ok: false, reason: 'for another link' }
    if (typeof opened.body.request !== 'string') return { ok: false, reason: 'no request' }
    return { ok: true, request: opened.body.request, at: opened.at }
}

export class MailTooLarge extends Error {
    constructor() {
        super('too large for a mail')
        this.name = 'MailTooLarge'
    }
}

/**
 * One design of a set, sealed to the set's link (#215). Throws MailTooLarge when the design,
 * with its fonts, is more than a mail holds.
 *
 * @param {{ did: string, sign: (bytes: Uint8Array) => Promise<Uint8Array> }} signer the maker
 * @param {string} linkKey the key of the set's link
 * @param {object} part what card/design-set.js setPart gives
 */
export async function sealDesign(signer, linkKey, part, options) {
    const [to, keys] = await Promise.all([mailboxIdOf(linkKey), linkKeysOf(linkKey)])
    const mail = await sealMail(signer, { kind: 'design', to, key: keys.publicKey, body: part }, options)
    if (mail.sealed.ct.length > MAX_MAIL_LENGTH) throw new MailTooLarge()
    return mail
}

/**
 * A design mail of a link, opened: who signed it and what it says. What it says is checked
 * by card/design-set.js setOf.
 *
 * @returns {Promise<{ ok: true, sender: string, at: number, body: object } | { ok: false, reason: string }>}
 */
export async function openDesign(mail, linkKey) {
    const [to, keys] = await Promise.all([mailboxIdOf(linkKey), linkKeysOf(linkKey)])
    return openMail(mail, { kind: 'design', to, keys })
}
