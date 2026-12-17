/**
 * The way back into deContact for a vCard (#146): the person's contact address on one of
 * their devices, in a link to this app, and the note that says the copy does not update
 * itself. Without a device to ask, no link: a DID alone reaches nobody (contact-address.js).
 */
import { askLink } from './vcard.js'
import { contactAddress, relayForCode } from '../network/contact-address.js'
import { relaysOfCard } from '../network/card-relays.js'
import { isPeerId } from '../network/contact-protocol.js'
import { appUrlIn } from '../app-url.js'

/**
 * @param {any} card the person's card
 * @param {{ peer?: string, language: string, tr: (key: string, values?: object) => string }} options
 *   peer: a device of theirs known from elsewhere (the invitation link); language: the one on
 *   screen; tr: the catalogue
 * @returns {{ link?: string, note: string, locale: string }} locale: the language on screen,
 *   for the name of a country (vcard.js toVCard)
 */
export function vCardExtraOf(card, { peer, language, tr }) {
    const did = typeof card?.owner === 'string' ? card.owner : ''
    const devices = Array.isArray(card?.devices) ? card.devices.map((device) => device?.peer) : []
    const device = [peer, ...devices].find((it) => isPeerId(it))
    // with the relay their card names (#234): the link then reaches them from an app that uses none of their relays
    const link = did && device ? askLink(appUrlIn(language), contactAddress(did, device, relayForCode(relaysOfCard(card)))) : undefined
    return { link, note: link ? tr('vcard.note', { link }) : tr('vcard.noteNoLink'), locale: language }
}
