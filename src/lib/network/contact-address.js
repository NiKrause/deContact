/**
 * What a QR code holds, and what the Scan field takes: whom to ask, and the device to
 * ask them on. Contact requests go peer to peer (contact-protocol.js), so a DID alone does
 * not reach anybody; the address names the libp2p peer of the app that showed it.
 *
 * - An invitation link: `<app>#/onboarding/<DID>?onBoardingToken=…&peer=<peer id>`.
 * - A contact address, for the Scan field: `<DID>?peer=<peer id>`.
 * - A DID alone is still read, and names no device: the app says so instead of asking.
 *
 * Both may name a relay too, `&relay=<its address>` (#234): the relay of the person's own
 * that their device holds a place on. Whoever reads the code reaches the device through it,
 * also when the two apps use no relay in common. One address, as a browser dials it
 * (own-relays.js relayAddress); what is not such an address is left out when read.
 *
 * And both say what the app that made them can do, `&v=2` (#273): it writes its card under
 * a DID made for the one book, and invites others under theirs (identity/pairwise.js). An
 * app that reads the code invites its owner that way from the first request on. A code
 * without it comes from an earlier version, which would not find its invitation.
 */
import { isPeerId } from './contact-protocol.js'
import { relayAddress } from './own-relays.js'

const DID = /did:key:z[1-9A-HJ-NP-Za-km-z]{40,60}/

/**
 * The contact address of `did` on the device of `peer`, reached through `relay` when given.
 *
 * @param {string} did
 * @param {string} peer
 * @param {string} [relay] the address of a relay of theirs (relayForCode)
 */
export function contactAddress(did, peer, relay) {
    return `${did}?peer=${peer}${relayPart(relay)}${PAIRWISE_PART}`
}

/** what a code says of the app that made it: a DID per relationship (#273) */
export const PAIRWISE_PART = '&v=2'
const PAIRWISE_FROM = 2

/**
 * Whether a code's or a link's query says that the app that made it uses a DID per
 * relationship (#273): `v` from 2 on.
 *
 * @param {URLSearchParams | string | null | undefined} query
 */
export function saysPairwise(query) {
    const version = (typeof query === 'string' || !query ? new URLSearchParams(query ?? '') : query).get('v')
    return version !== null && /^\d{1,3}$/.test(version) && Number(version) >= PAIRWISE_FROM
}

/** what a code says about a relay: `&relay=<address>`, or nothing */
export const relayPart = (relay) => (relay ? `&relay=${relay}` : '')

/**
 * Which of our relays a code names: the first address of the first one (own-relays.js keeps
 * the encrypted addresses first). One address keeps the QR code small.
 *
 * @param {Array<{ id: string, addresses: string[] }> | undefined} relays our own relays
 * @returns {string | undefined}
 */
export const relayForCode = (relays) => relays?.find((relay) => relay?.addresses?.length > 0)?.addresses[0]

/**
 * The relay a code names, as the app keeps a relay: its peer id and the one address. Read by
 * the rule for an address somebody pasted, so nothing else than a WebSocket address a browser
 * may dial comes out, from an https page an encrypted one.
 *
 * @param {string | null | undefined} text
 * @param {string} [pageProtocol]
 * @returns {{ id: string, addresses: string[] } | undefined}
 */
export function relayOfCode(text, pageProtocol) {
    if (typeof text !== 'string' || !text) return undefined
    const read = relayAddress(text, pageProtocol)
    return 'id' in read ? { id: read.id, addresses: [read.address] } : undefined
}

/**
 * What a scanned QR code asks for: an invitation link opens in this app (its onboarding
 * view, `hash`), a contact address or a DID becomes a request.
 *
 * @param {string} text what the camera read
 * @returns {{ kind: 'link', hash: string } | { kind: 'contact', did: string, peer?: string, onBoardingToken?: string, relay?: { id: string, addresses: string[] }, pairwise?: true } | null}
 */
export function scanTarget(text) {
    if (typeof text !== 'string') return null
    const address = parseContactAddress(text)
    if (!address) return null
    const at = text.indexOf('#/onboarding/')
    if (at !== -1) return { kind: 'link', hash: text.slice(at).trim() }
    return { kind: 'contact', ...address }
}

/**
 * Reads a contact address, an invitation link or a DID.
 *
 * @param {string} text what was scanned or pasted
 * @param {string} [pageProtocol] of the page that would dial the relay (own-relays.js)
 * @returns {{ did: string, peer?: string, onBoardingToken?: string, relay?: { id: string, addresses: string[] }, pairwise?: true } | null}
 *   pairwise: the app that made it uses a DID per relationship (#273)
 */
export function parseContactAddress(text, pageProtocol) {
    if (typeof text !== 'string') return null
    const trimmed = text.trim()
    const found = trimmed.match(DID)
    if (!found) return null
    const did = found[0]
    const at = trimmed.indexOf('?', found.index + did.length)
    const params = new URLSearchParams(at === -1 ? '' : trimmed.slice(at + 1))
    const result = { did }
    const peer = params.get('peer')
    if (isPeerId(peer)) result.peer = peer
    const token = params.get('onBoardingToken')
    if (token) result.onBoardingToken = token
    const relay = relayOfCode(params.get('relay'), pageProtocol)
    if (relay) result.relay = relay
    if (saysPairwise(params)) result.pairwise = true
    return result
}
