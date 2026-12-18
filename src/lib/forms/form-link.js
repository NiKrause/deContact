/**
 * A form link (extensions/contacts.md of UCEP, `form-link`): `<app>#/form/<inviter>?k=<key>`.
 * Everything is in the fragment, which no web server receives: the inviter's DID, whose offer
 * alone counts, and the link's key (network/link-mail.js), which names its mailbox and opens
 * what the inviter left there. One link, one card.
 *
 * Pure.
 */
import { isLinkKey } from '#lib/network/link-mail.js';

/** the place of the form page */
export const FORM_PLACE = '/form';

/** how long a form link works: the spec recommends 14 days, and allows at most 30 */
export const FORM_LINK_DAYS = 14;
/** how many links one app may have open at a time (spec: SHOULD keep at most 50) */
export const MAX_OPEN_LINKS = 50;
/** the longest link the spec allows */
export const MAX_LINK_LENGTH = 2000;

const DID_KEY = /^did:key:z[1-9A-HJ-NP-Za-km-z]{40,60}$/;

/**
 * @param {string} app the app's address (app-url.js appUrl), ending in "/"
 * @param {string} inviter her DID
 * @param {string} key the link's key
 */
export const formLinkOf = (app, inviter, key) => `${app}#${FORM_PLACE}/${inviter}?k=${key}`;

/**
 * The inviter and the key of a form link, as the router reads it (routes/router.js `did`,
 * `query`); undefined for anything that is not one.
 *
 * @param {string | undefined} did
 * @param {string | undefined} query
 * @returns {{ inviter: string, key: string } | undefined}
 */
export function formLinkParts(did, query) {
	const key = new URLSearchParams(query ?? '').get('k') ?? '';
	if (typeof did !== 'string' || !DID_KEY.test(did) || !isLinkKey(key)) return undefined;
	return { inviter: did, key };
}
