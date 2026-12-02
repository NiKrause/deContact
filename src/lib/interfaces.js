/**
 * AddressModalOptions: what the request dialog shows (addressModal.js, AddressModal.svelte)
 * @memberof interfaces
 * @typedef {Object} AddressModalOptions
 * @property {any} data - the request, opened and verified (contact-messages.js): who asks
 *   (`from`), when (`timestamp`), and whether it answers one of ours (`nopingpong`)
 * @property {string} [circle] - the circle offered for them: our link's, else the default for a new code ('' the whole card)
 * @property {{ did: string, name?: string }} [earlier] - the DID that used the same link before: offered to be merged (duplicates.js)
 * @property {boolean} [askedBack] - a code of ours they came with: whether it asked for their card too (codeChoiceOf); the dialog offers Share and Decline
 */

