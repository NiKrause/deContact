// Runs only while the app is built: the pages are written once (prerendered, and the
// fallback), and GitHub Pages serves them as files. Each page gets the tags search engines
// and link previews read, in its language (lib/seo.js).
import { resolve as resolvePath } from '$app/paths';
import { isInvitationRoute, localeOfRoute, metaTags, noscript } from './lib/seo.js';
import { INSTANCE } from './lib/instance.js';
import { MANIFEST_PATHS } from './lib/web-manifest.js';

/** the public address the tags point to (vite.config.js): link previews need absolute ones */
const SITE_URL = import.meta.env.VITE_SITE_URL;

const escapeAttribute = (text) => text.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');

/** @type {import('@sveltejs/kit').Handle} */
export function handle({ event, resolve }) {
	const locale = localeOfRoute(event.route.id);
	return resolve(event, {
		transformPageChunk: ({ html }) =>
			html
				.replace('<html lang="en">', `<html lang="${locale}">`)
				.replace('<!--decontact:meta-->', metaTags({ locale, siteUrl: SITE_URL, manifest: resolvePath(`/${MANIFEST_PATHS[locale]}`), invitation: isInvitationRoute(event.route.id) }))
				.replace('<!--decontact:noscript-->', noscript({ locale }))
				// the name under the icon on an iPhone's Home Screen (instance.js)
				.replace('<meta name="apple-mobile-web-app-title" content="deContact" />', `<meta name="apple-mobile-web-app-title" content="${escapeAttribute(INSTANCE.shortName)}" />`)
	});
}
