/**
 * The terms of use, the privacy policy and the imprint (docs: these files' texts, texts.js),
 * and whether this device accepted the terms as they are now.
 *
 * - Whoever offers deContact is a private person: OPERATOR. One place for it, the texts read it.
 * - The terms are accepted once per version (TERMS_VERSION), on the first screen or on an
 *   invitation's form, before an address book starts. A new version asks again.
 * - The acceptance is kept on this device only (deviceStorage, held-storage.js): there is no
 *   server to keep it. While the identity is temporary it is held in memory with the rest.
 * - The privacy policy is information (Art. 13 GDPR), not something to agree to: it is linked
 *   beside the checkbox, never ticked.
 */
import { writable } from 'svelte/store'

/** who offers deContact, as the imprint and the privacy policy name them */
export const OPERATOR = Object.freeze({
	name: 'Nico Krause',
	street: 'Lichtenberg 44',
	place: '84307 Eggenfelden',
	country: { de: 'Deutschland', en: 'Germany' },
	// the address for the imprint and for requests under the GDPR
	email: 'post@nicokrause.com'
})

/** the date of the terms and of the privacy policy as they are now: a new one asks again */
export const TERMS_VERSION = '2026-12-01'
export const PRIVACY_VERSION = '2026-12-03'

export const TERMS_KEY = 'decontact.terms-accepted.v1'

/** the three documents, by their address (#/legal/<id>) */
export const DOCUMENTS = Object.freeze(['terms', 'privacy', 'imprint'])

/**
 * Whether the terms as they are now were accepted on this device.
 *
 * @param {Pick<Storage, 'getItem'>} storage
 */
export function termsAcceptedIn(storage) {
	try {
		const kept = JSON.parse(storage.getItem(TERMS_KEY) ?? 'null')
		return kept?.version === TERMS_VERSION
	} catch {
		return false
	}
}

/**
 * The terms accepted now, on this device.
 *
 * @param {Pick<Storage, 'setItem'>} storage
 * @param {Date} [now]
 */
export function acceptTerms(storage, now = new Date()) {
	storage.setItem(TERMS_KEY, JSON.stringify({ version: TERMS_VERSION, at: now.toISOString() }))
}

/**
 * The document an address shows: `#/legal/privacy` → 'privacy', anything else undefined. The
 * router hands the address over in two parts, `/legal` and `privacy` (routes/router.js `hash`
 * and `did`), as it does for `#/settings/circles`.
 *
 * @param {string | undefined} place the first part, e.g. '/legal'
 * @param {string | undefined} rest what follows it, e.g. 'privacy'
 */
export function documentOf(place, rest) {
	if (place !== '/legal') return undefined
	const id = (rest ?? '').split('?')[0]
	return DOCUMENTS.includes(id) ? id : undefined
}

/** whether the terms are accepted on this device, for the views; `accept` says so and keeps it */
export function termsStore(storage) {
	const accepted = writable(termsAcceptedIn(storage))
	return {
		subscribe: accepted.subscribe,
		/** read again: another identity's held storage, or the one kept once it is secured */
		refresh: () => accepted.set(termsAcceptedIn(storage)),
		accept() {
			acceptTerms(storage)
			accepted.set(true)
		}
	}
}
