/**
 * What search engines and link previews read: title, description, Open Graph and Twitter
 * tags, the alternates of the other language and structured data.
 *
 * The app renders in the browser; crawlers and link previews do not run it. So each
 * language has a page of its own, written at build time with these tags
 * (hooks.server.js): the app's address for English, `de/` below it for German. Each names
 * its own picture (static/og-image.png, og-image-de.png, from scripts/brand). The app's
 * language itself still follows the person's choice or their browser (i18n).
 */
import { CATALOGUES_BRANDED } from './i18n/catalogues.js';
import { INSTANCE } from './instance.js';

/** the page of each language, below the app's address */
export const LOCALE_PAGES = { en: '', de: 'de/' };
/**
 * The page an invitation link leads over, in each language (#213): the same app, with tags
 * of its own. A messenger's preview of an invitation then says what it is ("You have got a
 * business card") instead of what deContact is. Everything of the invitation stays behind
 * the `#`, which no server gets: the page is the same for everybody and names nobody.
 */
const INVITATION_WORDS = { en: 'invite', de: 'einladung' };
export const INVITATION_PAGES = { en: `${INVITATION_WORDS.en}/`, de: `${LOCALE_PAGES.de}${INVITATION_WORDS.de}/` };
const CATALOGUES = CATALOGUES_BRANDED;
const OG_LOCALES = { en: 'en_US', de: 'de_DE' };
const IMAGES = { en: 'og-image.png', de: 'og-image-de.png' };
const INVITATION_IMAGES = { en: 'og-image-invitation.png', de: 'og-image-invitation-de.png' };
export const IMAGE_SIZE = { width: 1200, height: 630 };
const SOURCE = INSTANCE.source;

/** the language of a page, by its route id (src/routes): '/de' and what is below it is German, anything else English */
export const localeOfRoute = (routeId) => (routeId === '/de' || String(routeId).startsWith('/de/') ? 'de' : 'en');

/** whether a route is the page of an invitation: its address ends as INVITATION_PAGES says */
export const isInvitationRoute = (routeId) => Object.values(INVITATION_PAGES).some((page) => `${routeId}/` === `/${page}`);

const escape = (text) =>
	String(text).replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

/**
 * @param {{ locale: 'en' | 'de', siteUrl: string, manifest?: string, invitation?: boolean }} options
 *   siteUrl: the app's public address (link previews need absolute addresses); manifest: the
 *   path of this language's web app manifest (lib/web-manifest.js); invitation: the page of
 *   an invitation (INVITATION_PAGES): what a preview shows is about the invitation, and
 *   search engines leave the page out
 * @returns {string} the tags, for the page's <head>
 */
export function metaTags({ locale, siteUrl, manifest, invitation = false }) {
	const app = CATALOGUES[locale].meta;
	// the title, the preview's sentence and the picture's text: the invitation's on its page
	const meta = invitation ? { ...app, ...app.invitation } : app;
	const root = siteUrl.endsWith('/') ? siteUrl : `${siteUrl}/`;
	const url = root + LOCALE_PAGES[locale];
	// what a preview links to: the address that was shared
	const shared = invitation ? root + INVITATION_PAGES[locale] : url;
	const image = root + (invitation ? INVITATION_IMAGES : IMAGES)[locale];
	const other = locale === 'de' ? 'en' : 'de';
	const data = {
		'@context': 'https://schema.org',
		'@type': 'WebApplication',
		name: INSTANCE.name,
		url,
		description: meta.description,
		inLanguage: locale,
		applicationCategory: 'UtilitiesApplication',
		operatingSystem: 'Any',
		browserRequirements: 'JavaScript, WebAuthn passkeys with the PRF extension',
		isAccessibleForFree: true,
		license: 'https://opensource.org/licenses/MIT',
		offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' }
	};
	const tag = (attribute, name, content) => `<meta ${attribute}="${name}" content="${escape(content)}" />`;
	return [
		`<title>${escape(meta.title)}</title>`,
		tag('name', 'description', meta.description),
		...(manifest ? [`<link rel="manifest" href="${escape(manifest)}" />`] : []),
		// the address a preview goes by is the one that was shared: a messenger that follows
		// `canonical` to another page shows that page's preview, not the invitation's
		`<link rel="canonical" href="${escape(shared)}" />`,
		// one page for search engines: the language's own, so the invitation's is kept out
		...(invitation ? [tag('name', 'robots', 'noindex')] : []),
		...Object.entries(LOCALE_PAGES).map(([code, page]) => `<link rel="alternate" hreflang="${code}" href="${escape(root + page)}" />`),
		`<link rel="alternate" hreflang="x-default" href="${escape(root)}" />`,
		tag('property', 'og:type', 'website'),
		tag('property', 'og:site_name', INSTANCE.name),
		tag('property', 'og:title', meta.title),
		tag('property', 'og:description', meta.previewDescription),
		tag('property', 'og:url', shared),
		tag('property', 'og:image', image),
		tag('property', 'og:image:type', 'image/png'),
		tag('property', 'og:image:width', IMAGE_SIZE.width),
		tag('property', 'og:image:height', IMAGE_SIZE.height),
		tag('property', 'og:image:alt', meta.imageAlt),
		tag('property', 'og:locale', OG_LOCALES[locale]),
		tag('property', 'og:locale:alternate', OG_LOCALES[other]),
		tag('name', 'twitter:card', 'summary_large_image'),
		tag('name', 'twitter:title', meta.title),
		tag('name', 'twitter:description', meta.previewDescription),
		tag('name', 'twitter:image', image),
		tag('name', 'twitter:image:alt', meta.imageAlt),
		`<script type="application/ld+json">${JSON.stringify(data).replaceAll('<', '\\u003c')}</script>`
	].join('\n\t\t');
}

/** what a browser without JavaScript shows, and what a crawler that does not run it reads */
export function noscript({ locale }) {
	const meta = CATALOGUES[locale].meta;
	return `<noscript><h1>${escape(INSTANCE.name)}</h1><p>${escape(meta.noscript)}</p><p><a href="${SOURCE}">${escape(meta.source)}</a></p></noscript>`;
}

/**
 * The picture's file and texts, for scripts/render-brand-images.mjs.
 *
 * @param {'en' | 'de'} locale
 * @param {{ invitation?: boolean }} [options] invitation: the picture of an invitation's page
 */
export function imageTexts(locale, { invitation = false } = {}) {
	const meta = CATALOGUES[locale].meta;
	if (invitation) return { file: INVITATION_IMAGES[locale], lang: locale, lead: meta.invitation.imageLead, more: meta.invitation.previewDescription };
	return { file: IMAGES[locale], lang: locale, lead: meta.imageLead, more: meta.previewDescription };
}
