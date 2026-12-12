import { INVITATION_PAGES, LOCALE_PAGES } from './seo.js';

/**
 * The address of this app, for links somebody else opens: the invitation link in the QR
 * code, the vault link. It is where the app runs right now (GitHub Pages, a local preview,
 * an IPFS gateway), so a link always leads back to the same app. A build may name another
 * address with VITE_PAGE_URL, e.g. to show a phone a LAN address while developing.
 *
 * Always ends with "/", so `${appUrl()}#/onboarding/...` is a hash route of the app.
 *
 * @param {{ href: string }} [location] defaults to the page's location
 * @param {string} [configured] defaults to VITE_PAGE_URL
 */
export function appUrl(location = globalThis.location, configured = import.meta.env.VITE_PAGE_URL) {
	if (configured) return configured.endsWith('/') ? configured : `${configured}/`;
	// the directory of the page: drops index.html, the query and the hash
	const page = new URL('.', location.href).href;
	// the page of a language, and the one an invitation leads over, is the app too (seo.js):
	// its address is the app's. The longest first: 'de/einladung/' is below 'de/'
	const pages = [...Object.values(INVITATION_PAGES), ...Object.values(LOCALE_PAGES)].filter(Boolean).sort((a, b) => b.length - a.length);
	const below = pages.find((path) => page.endsWith(`/${path}`));
	return below ? page.slice(0, -below.length) : page;
}

/**
 * The app's page in a language, for an invitation link: a messenger's preview of the link
 * is in that language (seo.js). The app opens in the language its reader chose before, or
 * their browser's.
 *
 * @param {string} locale e.g. the language on screen
 */
export function appUrlIn(locale, location = globalThis.location, configured = import.meta.env.VITE_PAGE_URL) {
	return appUrl(location, configured) + (LOCALE_PAGES[locale] ?? '');
}

/**
 * The page an invitation link leads over, in a language (seo.js INVITATION_PAGES): for a link
 * that is sent, where a messenger shows a preview of it. A QR code keeps the shorter page of
 * the language (appUrlIn): a camera shows no preview, and every character makes the code
 * finer.
 *
 * @param {string} locale e.g. the language on screen
 */
export function invitationUrlIn(locale, location = globalThis.location, configured = import.meta.env.VITE_PAGE_URL) {
	return appUrl(location, configured) + (INVITATION_PAGES[locale] ?? INVITATION_PAGES.en);
}

/**
 * Whether the app runs on the page an invitation link leads over (seo.js INVITATION_PAGES):
 * that page has the title of an invitation.
 *
 * @param {{ href: string }} [location]
 */
export function onInvitationPage(location = globalThis.location) {
	const page = new URL('.', location.href).pathname;
	return Object.values(INVITATION_PAGES).some((path) => page.endsWith(`/${path}`));
}
