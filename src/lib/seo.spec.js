import { describe, expect, it } from 'vitest';
import { INVITATION_PAGES, LOCALE_PAGES, imageTexts, isInvitationRoute, localeOfRoute, metaTags, noscript } from './seo.js';
import en from './i18n/en.js';
import de from './i18n/de.js';

const site = 'https://example.com/deContact/';
const content = (html, attribute, name) => html.match(new RegExp(`<meta ${attribute}="${name}" content="([^"]*)"`))?.[1];

describe('the tags of each language (seo.js)', () => {
	it('English at the app address, German below it, each with its own picture', () => {
		const english = metaTags({ locale: 'en', siteUrl: site });
		const german = metaTags({ locale: 'de', siteUrl: 'https://example.com/deContact' });
		expect(content(english, 'property', 'og:url')).toBe(site);
		expect(content(german, 'property', 'og:url')).toBe(`${site}de/`);
		expect(content(english, 'property', 'og:image')).toBe(`${site}og-image.png`);
		expect(content(german, 'property', 'og:image')).toBe(`${site}og-image-de.png`);
		expect(content(english, 'property', 'og:locale')).toBe('en_US');
		expect(content(german, 'property', 'og:locale')).toBe('de_DE');
		expect(content(german, 'property', 'og:locale:alternate')).toBe('en_US');
		expect(english).toContain(`<title>${en.meta.title}</title>`);
		expect(german).toContain(`<title>${de.meta.title}</title>`);
		expect(content(german, 'name', 'description')).toBe(de.meta.description);
		for (const html of [english, german]) {
			expect(html).toContain(`<link rel="alternate" hreflang="en" href="${site}" />`);
			expect(html).toContain(`<link rel="alternate" hreflang="de" href="${site}de/" />`);
			expect(html).toContain(`<link rel="alternate" hreflang="x-default" href="${site}" />`);
			expect(content(html, 'name', 'twitter:card')).toBe('summary_large_image');
		}
	});

	it('escapes what goes into an attribute, and keeps the structured data inside its script', () => {
		const html = metaTags({ locale: 'en', siteUrl: 'https://example.com/"><script>alert(1)</script>/' });
		expect(html).not.toContain('"><script>alert');
		const data = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1];
		expect(data).not.toContain('<');
		expect(JSON.parse(data)).toMatchObject({ '@type': 'WebApplication', inLanguage: 'en' });
	});

	it("links the language's own manifest when given one (web-manifest.js)", () => {
		expect(metaTags({ locale: 'de', siteUrl: site, manifest: '/deContact/de/manifest.json' })).toContain(
			'<link rel="manifest" href="/deContact/de/manifest.json" />'
		);
		expect(metaTags({ locale: 'en', siteUrl: site })).not.toContain('rel="manifest"');
		expect(metaTags({ locale: 'en', siteUrl: site, manifest: '/x/"><script>' })).not.toContain('"><script>');
	});

	it('the German route is German, every other route and the fallback English', () => {
		expect(localeOfRoute('/de')).toBe('de');
		expect(localeOfRoute('/')).toBe('en');
		expect(localeOfRoute(null)).toBe('en');
		expect(Object.keys(LOCALE_PAGES)).toEqual(['en', 'de']);
	});

	it("the page of an invitation: the invitation's title, sentence and picture, and nobody's name", () => {
		expect(INVITATION_PAGES).toEqual({ en: 'invite/', de: 'de/einladung/' });
		const english = metaTags({ locale: 'en', siteUrl: site, invitation: true });
		const german = metaTags({ locale: 'de', siteUrl: site, invitation: true });
		expect(english).toContain(`<title>${en.meta.invitation.title}</title>`);
		expect(content(english, 'property', 'og:title')).toBe(en.meta.invitation.title);
		expect(content(german, 'property', 'og:title')).toBe(de.meta.invitation.title);
		expect(content(german, 'property', 'og:description')).toBe(de.meta.invitation.previewDescription);
		expect(content(german, 'name', 'twitter:description')).toBe(de.meta.invitation.previewDescription);
		// a preview links to the address that was shared, with a picture of its own
		expect(content(english, 'property', 'og:url')).toBe(`${site}invite/`);
		expect(content(german, 'property', 'og:url')).toBe(`${site}de/einladung/`);
		expect(content(english, 'property', 'og:image')).toBe(`${site}og-image-invitation.png`);
		expect(content(german, 'property', 'og:image')).toBe(`${site}og-image-invitation-de.png`);
		expect(content(german, 'name', 'twitter:image')).toBe(`${site}og-image-invitation-de.png`);
		expect(content(german, 'property', 'og:image:alt')).toBe(de.meta.invitation.imageAlt);
		// search engines leave the page out; its canonical address is its own, as a messenger
		// that follows it to another page shows that page's preview
		for (const html of [english, german]) expect(content(html, 'name', 'robots')).toBe('noindex');
		expect(english).toContain(`<link rel="canonical" href="${site}invite/" />`);
		expect(german).toContain(`<link rel="canonical" href="${site}de/einladung/" />`);
		for (const html of [english, german]) expect(html.match(/rel="canonical"/g)).toHaveLength(1);
		expect(metaTags({ locale: 'en', siteUrl: site })).not.toContain('robots');
		// what the app is called and where its source is stay as they are
		expect(content(german, 'property', 'og:site_name')).toBe(content(metaTags({ locale: 'de', siteUrl: site }), 'property', 'og:site_name'));
	});

	it('the routes of an invitation, each in its language', () => {
		expect(isInvitationRoute('/invite')).toBe(true);
		expect(isInvitationRoute('/de/einladung')).toBe(true);
		for (const route of ['/', '/de', '/einladung', '/de/invite', null]) expect(isInvitationRoute(route)).toBe(false);
		expect(localeOfRoute('/de/einladung')).toBe('de');
		expect(localeOfRoute('/invite')).toBe('en');
		// a route that only starts like the German page is not German
		expect(localeOfRoute('/demo')).toBe('en');
	});

	it('the noscript text and the picture texts come from the catalogue of the language', () => {
		expect(noscript({ locale: 'de' })).toContain(de.meta.noscript);
		expect(imageTexts('de')).toEqual({ file: 'og-image-de.png', lang: 'de', lead: de.meta.imageLead, more: de.meta.previewDescription });
		expect(imageTexts('en').file).toBe('og-image.png');
		expect(imageTexts('de', { invitation: true })).toEqual({
			file: 'og-image-invitation-de.png',
			lang: 'de',
			lead: de.meta.invitation.imageLead,
			more: de.meta.invitation.previewDescription
		});
		expect(imageTexts('en', { invitation: true }).file).toBe('og-image-invitation.png');
	});
});
