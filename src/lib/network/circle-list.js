/**
 * Whose address books a relay of one's own should keep (#273): the person's app says so.
 *
 * A relay with owners keeps the books of their circle (src/relay-circle.js). It used to read
 * who is whose contact from the keys of the books, `contact:<their DID>`. A contact's card
 * now lies under a DID they have in that one book alone (identity/pairwise.js), so the keys
 * name nobody any more, to the relay as to everybody else who holds the book.
 *
 * So the app tells the relays its person entered as their own, and no other relay: a list
 * of the DIDs of the person's contacts, signed with the key of the person's DID.
 *
 * - It goes over a stream to the relay (CIRCLE_PROTOCOL), which libp2p encrypts to the
 *   relay's peer id. It is written into no address book and passes no other peer.
 * - The list names the relay it is for, so one relay cannot hand it to another, and the time
 *   it was made at: of two lists of a person the later one counts.
 * - A relay that does not speak the protocol is told nothing: one that keeps every book
 *   (orbitdb-relay as it ships) has no use for it.
 *
 * Runs in the browser and in Node (src/relay.js): circle-list.spec.js.
 */
import { lpStream } from '@libp2p/utils'
import { base64url } from 'multiformats/bases/base64'
import { publicKeyFromDid } from '@le-space/orbitdb-access-controller-decontact'

export const CIRCLE_PROTOCOL = '/decontact/circle/1.0.0'
/** how many contacts a list names at most: a relay must not be made to keep a list without end */
export const MAX_CONTACTS = 5000
/** a list of MAX_CONTACTS DIDs with its frame, and room to spare */
export const MAX_LIST_LENGTH = 512 * 1024
/** a clock that runs ahead by more is not believed: such a list would outrank every later one */
export const MAX_AHEAD_MS = 24 * 60 * 60 * 1000
/** how long telling one relay may take */
export const TELL_TIMEOUT_MS = 10_000

const CONTEXT = 'decontact/circle/v1'
const MAX_ANSWER_LENGTH = 256

const encode = (text) => new TextEncoder().encode(text)
const decode = (bytes) => new TextDecoder().decode(bytes.subarray())

/** what is signed: the person, the relay, the time and every contact, a line each */
const listBytes = ({ did, relay, at, contacts }) => encode([CONTEXT, did, relay, String(at), ...contacts].join('\n'))

/** the contacts as a list names them: each once, in one order, without the person themselves */
export function contactsFor(did, contacts) {
    return [...new Set(contacts)].filter((contact) => contact !== did).sort()
}

/**
 * The list of a person's contacts for one relay, signed by the person.
 *
 * @param {{ did: string, sign: (bytes: Uint8Array) => Promise<Uint8Array> }} signer the key of the person's DID
 * @param {{ relay: string, contacts: string[], at?: number }} list relay: the relay's peer id
 */
export async function signList(signer, { relay, contacts, at = Date.now() }) {
    const list = { v: 1, did: signer.did, relay, at, contacts: contactsFor(signer.did, contacts) }
    if (list.contacts.length > MAX_CONTACTS) throw new Error(`a list names at most ${MAX_CONTACTS} contacts`)
    return { ...list, sig: base64url.encode(await signer.sign(listBytes(list))) }
}

/**
 * What is wrong with a list, for the relay it reached: undefined when it is the person's
 * own, made for this relay.
 *
 * @param {any} list
 * @param {{ relay: string, now?: number }} options relay: this relay's peer id
 * @returns {Promise<string | undefined>}
 */
export async function listProblem(list, { relay, now = Date.now() }) {
    if (list?.v !== 1) return 'unknown version'
    const { did, at, contacts, sig } = list
    const publicKey = publicKeyFromDid(did)
    if (!publicKey) return 'bad did'
    if (list.relay !== relay) return 'for another relay'
    if (!Number.isSafeInteger(at) || at <= 0 || at > now + MAX_AHEAD_MS) return 'bad time'
    if (!Array.isArray(contacts) || contacts.length > MAX_CONTACTS) return 'bad contacts'
    if (contacts.some((contact) => !publicKeyFromDid(contact))) return 'bad contacts'
    // as signList writes them: what is signed has one form only
    if (contactsFor(did, contacts).join('\n') !== contacts.join('\n')) return 'bad contacts'
    if (typeof sig !== 'string') return 'bad signature'
    try {
        if (!(await publicKey.verify(listBytes(list), base64url.decode(sig)))) return 'bad signature'
    } catch {
        return 'bad signature'
    }
    return undefined
}

/**
 * The relay answers the protocol: every list is checked and handed to `take`.
 *
 * @param {import('libp2p').Libp2p} libp2p the relay's
 * @param {(list: { did: string, at: number, contacts: string[] }) => 'kept' | 'far' | 'outside' | Promise<'kept' | 'far' | 'outside'>} take
 *   a list that is its person's own: kept, or not needed because its person is as far from
 *   the relay's owners as the circle goes, or not taken because they are outside it
 * @returns {Promise<() => Promise<void>>} stops answering
 */
export async function answerLists(libp2p, take) {
    const relay = libp2p.peerId.toString()
    await libp2p.handle(
        CIRCLE_PROTOCOL,
        async (stream) => {
            const signal = AbortSignal.timeout(TELL_TIMEOUT_MS)
            try {
                const lp = lpStream(stream, { maxDataLength: MAX_LIST_LENGTH })
                let answer
                try {
                    const list = JSON.parse(decode(await lp.read({ signal })))
                    const problem = await listProblem(list, { relay })
                    // the person alone learns whether the relay keeps their book: the signature comes first
                    answer = problem ? { v: 1, ok: false, error: problem } : { v: 1, ok: true, list: await take(list) }
                } catch (error) {
                    if (signal.aborted) throw error
                    answer = { v: 1, ok: false, error: 'unreadable' }
                }
                await lp.write(encode(JSON.stringify(answer)), { signal })
                await stream.close({ signal })
            } catch (error) {
                stream.abort(error)
            }
        },
        { maxInboundStreams: 8 }
    )
    return () => libp2p.unhandle(CIRCLE_PROTOCOL)
}

/**
 * The app tells a relay: one stream, the list, the relay's answer.
 *
 * @param {import('libp2p').Libp2p} libp2p the app's
 * @param {import('@libp2p/interface').PeerId} relay a relay the app is connected to
 * @param {object} list signList()
 * @returns {Promise<{ told: boolean, list?: 'kept' | 'far' | 'outside', error?: string }>}
 *   told false: the relay does not speak the protocol, or did not answer
 */
export async function tellList(libp2p, relay, list) {
    const signal = AbortSignal.timeout(TELL_TIMEOUT_MS)
    let stream
    try {
        stream = await libp2p.dialProtocol(relay, CIRCLE_PROTOCOL, { signal })
        const lp = lpStream(stream, { maxDataLength: MAX_ANSWER_LENGTH })
        await lp.write(encode(JSON.stringify(list)), { signal })
        const answer = JSON.parse(decode(await lp.read({ signal })))
        await stream.close({ signal }).catch(() => {})
        if (answer?.ok !== true) return { told: true, error: String(answer?.error ?? 'refused').slice(0, 80) }
        return { told: true, list: ['kept', 'far', 'outside'].includes(answer.list) ? answer.list : 'outside' }
    } catch (error) {
        stream?.abort(error)
        return { told: false, error: String(error?.message ?? error).slice(0, 200) }
    }
}
