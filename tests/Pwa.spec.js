import { test, expect } from './helpers/policy.js';
import { readFileSync } from 'node:fs';
import { newPerson } from './helpers/passkeys.js';

// deContact as a PWA, and what search engines and link previews read.
// 1. Chrome's own verdict: the app can be installed. The manifest's icons exist in the
//    sizes it names, one of them maskable, and it starts at the app's own address.
// 2. Installed, pulling down at the top does not reload the app (overscroll-behavior); in a
//    browser tab the gesture stays the browser's.
//    Offline, a reload still starts the app: the service worker keeps its page.
// 3. The page's head, without running the app: title, description, Open Graph and
//    Twitter tags with an absolute image of 1200 × 630, and structured data.

/** width × height of a PNG, from its header */
const pngSize = (bytes) => `${bytes.readUInt32BE(16)}x${bytes.readUInt32BE(20)}`;

test('installable, and it starts offline', async ({ browser }) => {
	test.setTimeout(120000);
	const context = await browser.newContext();
	const page = await context.newPage();
	try {
		await page.goto(process.env.PAGE_URL);
		const cdp = await context.newCDPSession(page);

		await test.step('the manifest and its icons', async () => {
			const { url, errors, data } = await cdp.send('Page.getAppManifest');
			expect(errors).toEqual([]);
			const manifest = JSON.parse(data);
			expect(manifest).toMatchObject({ name: 'deContact', short_name: 'deContact', start_url: './', scope: './', display: 'standalone' });
			// relative to the manifest: below /deContact/ on GitHub Pages
			expect(new URL(manifest.start_url, url).href).toBe(process.env.PAGE_URL);
			const pngs = manifest.icons.filter((icon) => icon.type === 'image/png');
			expect(pngs.map((icon) => `${icon.sizes} ${icon.purpose}`)).toEqual(expect.arrayContaining(['192x192 any', '512x512 any', '512x512 maskable']));
			for (const icon of pngs) {
				const response = await page.request.get(new URL(icon.src, url).href);
				expect(response.status(), icon.src).toBe(200);
				expect(pngSize(await response.body()), icon.src).toBe(icon.sizes);
			}
		});

		await test.step('one app wherever it is installed from, with shortcuts and screenshots', async () => {
			const { url, data } = await cdp.send('Page.getAppManifest');
			const manifest = JSON.parse(data);
			// the app's own address, also in the German page's manifest below
			expect(new URL(manifest.id, url).href).toBe(process.env.PAGE_URL);
			expect(manifest.lang).toBe('en');
			expect(manifest.shortcuts.map((it) => [it.name, new URL(it.url, url).href])).toEqual([
				['Show my code', `${process.env.PAGE_URL}#/?open=code`],
				['Scan a code', `${process.env.PAGE_URL}#/?open=scan`]
			]);
			// a narrow one for phones, a wide one for desktops, each in the size it names
			expect(new Set(manifest.screenshots.map((it) => it.form_factor))).toEqual(new Set(['narrow', 'wide']));
			for (const shot of manifest.screenshots) {
				expect(shot.label, shot.src).toBeTruthy();
				const response = await page.request.get(new URL(shot.src, url).href);
				expect(response.status(), shot.src).toBe(200);
				expect(pngSize(await response.body()), shot.src).toBe(shot.sizes);
			}
		});

		await test.step('the German page names the same app, in German', async () => {
			const german = await context.newPage();
			await german.goto(`${process.env.PAGE_URL}de/`);
			const cdpGerman = await context.newCDPSession(german);
			const { url, errors, data } = await cdpGerman.send('Page.getAppManifest');
			expect(errors).toEqual([]);
			expect(url).toBe(`${process.env.PAGE_URL}de/manifest.json`);
			const manifest = JSON.parse(data);
			expect(manifest).toMatchObject({ name: 'deContact', lang: 'de' });
			expect(new URL(manifest.start_url, url).href).toBe(`${process.env.PAGE_URL}de/`);
			expect(manifest.shortcuts.map((it) => it.name)).toEqual(['Meinen Code zeigen', 'Code scannen']);
			expect((await cdpGerman.send('Page.getAppId')).appId).toBe((await cdp.send('Page.getAppId')).appId);
			await german.close();
		});

		await test.step("Chrome's verdict: installable", async () => {
			// a context Playwright makes is incognito-like, which Chrome names as the only reason
			const errors = async () =>
				(await cdp.send('Page.getInstallabilityErrors')).installabilityErrors.filter((error) => error.errorId !== 'in-incognito');
			await expect.poll(errors, { timeout: 30000 }).toEqual([]);
		});

		await test.step('installed, pulling down does not reload the app; in a browser tab it does', async () => {
			await expect(page.getByRole('link', { name: /deContact/ })).toBeVisible();
			// a browser tab: the gesture stays the browser's
			const overscroll = () => page.evaluate(() => [document.documentElement, document.body].map((element) => getComputedStyle(element).overscrollBehaviorY));
			expect(await overscroll()).toEqual(['auto', 'auto']);
			// the installed app: Chromium cannot pretend to be installed (display-mode), so the
			// page's own rule for it is read: html and body without overscroll there
			const installed = await page.evaluate(() => {
				const found = [];
				const visit = (rules, media) => {
					for (const rule of rules) {
						if (rule instanceof CSSMediaRule) visit(rule.cssRules, rule.conditionText);
						else if (rule instanceof CSSStyleRule && media?.includes('display-mode: standalone') && rule.style.overscrollBehaviorY)
							found.push(`${rule.selectorText}: ${rule.style.overscrollBehaviorY}`);
					}
				};
				for (const sheet of document.styleSheets) {
					try {
						visit(sheet.cssRules);
					} catch {
						// a sheet of another origin: not ours
					}
				}
				return found;
			});
			expect(installed.join('; ')).toMatch(/html[^;]*body[^:]*: none|body[^;]*html[^:]*: none/);
		});

		await test.step('offline, a reload starts the app from the service worker', async () => {
			await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller)), { timeout: 30000 }).toBe(true);
			await context.setOffline(true);
			await page.reload();
			await expect(page.getByRole('link', { name: /deContact/ })).toBeVisible();
			await context.setOffline(false);
		});
	} finally {
		await context.close();
	}
});

test("the installed app's shortcut opens Show my code once the address book is open, and only once", async ({ browser }) => {
	test.setTimeout(180000);
	const alice = await newPerson(browser, { first: 'Alice', last: 'Wolkenfabrik' });
	try {
		const { page } = alice;
		// as the installed app starts from its shortcut: a fresh load of the shortcut's address
		// (about:blank first: a change of the hash alone would reach the app that is open)
		await page.goto('about:blank');
		await page.goto(`${process.env.PAGE_URL}#/?open=code`);
		await page.getByRole('button', { name: 'Unlock with passkey' }).click();
		await expect(page.getByTestId('qr-for')).toBeVisible({ timeout: 60000 });
		// the address drops the request: a reload does not open the code again
		expect(await page.evaluate(() => location.hash)).toBe('#/');
		await page.reload();
		await page.getByRole('button', { name: 'Unlock with passkey' }).click();
		await expect(page.getByTestId('exchange')).toBeVisible({ timeout: 60000 });
		await expect(page.getByTestId('qr-for')).toBeHidden();
	} finally {
		await alice.close();
	}
});

// the page of each language (src/lib/seo.js): its address below the app's, its title, its picture.
// And the page an invitation link leads over, in each language: `of` is the page of its language
const pages = [
	{ locale: 'en', page: '', title: 'deContact – self-updating · local · peer-to-peer', image: 'og-image.png', ogLocale: 'en_US' },
	{ locale: 'de', page: 'de/', title: 'deContact – Selbstaktualisierend · Lokal · Peer-to-Peer', image: 'og-image-de.png', ogLocale: 'de_DE' },
	{ locale: 'en', page: 'invite/', of: '', title: 'You received a business card', image: 'og-image-invitation.png', ogLocale: 'en_US' },
	{ locale: 'de', page: 'de/einladung/', of: 'de/', title: 'Du hast eine Visitenkarte bekommen', image: 'og-image-invitation-de.png', ogLocale: 'de_DE' }
];

for (const { locale, page, of, title, image, ogLocale } of pages) {
	const invitation = of !== undefined;
	test(`search engines and link previews read the ${locale} page${invitation ? ' of an invitation' : ''}: title, description, Open Graph tags`, async ({ request }) => {
		// the page as a crawler gets it: the app does not run
		const response = await request.get(new URL(page, process.env.PAGE_URL).href);
		expect(response.status()).toBe(200);
		const html = await response.text();
		const tag = (attribute, name) => html.match(new RegExp(`<meta ${attribute}="${name}" content="([^"]*)"`))?.[1];

		// in its language, and not for the browser's translator (src/app.html)
		expect(html).toContain(`<html lang="${locale}" translate="no" class="notranslate">`);
		expect(html).toContain('<meta name="google" content="notranslate" />');
		expect(html).toContain(`<title>${title}</title>`);
		expect(html).not.toMatch(/%sveltekit|decontact:meta|decontact:noscript/);
		expect(tag('name', 'description')).toBeTruthy();
		for (const name of ['og:title', 'og:description', 'og:url', 'og:image', 'og:image:alt', 'twitter:title', 'twitter:image']) {
			expect(tag(name.startsWith('og:') ? 'property' : 'name', name), name).toBeTruthy();
		}
		expect(tag('property', 'og:type')).toBe('website');
		expect(tag('property', 'og:locale')).toBe(ogLocale);
		expect(tag('name', 'twitter:card')).toBe('summary_large_image');
		// link previews need absolute addresses; each language its own page and picture
		const url = tag('property', 'og:url');
		expect(url).toMatch(new RegExp(`^https://.+/${page}$`));
		const root = url.slice(0, url.length - page.length);
		expect(tag('property', 'og:image')).toBe(`${root}${image}`);
		// each page names its own address: a messenger that follows `canonical` to another
		// page shows that page's preview. An invitation's page is left out of search engines
		expect(html).toContain(`<link rel="canonical" href="${url}" />`);
		expect(html.match(/rel="canonical"/g)).toHaveLength(1);
		expect(tag('name', 'robots')).toBe(invitation ? 'noindex' : undefined);
		expect(tag('property', 'og:title')).toBe(title);
		// what an invitation's preview says names nobody: it is the same page for everybody
		if (invitation) expect(tag('property', 'og:description')).toMatch(locale === 'de' ? /^Öffne den Link, um sie anzusehen\./ : /^Open the link to look at it\./);
		expect(html).toContain(`<link rel="alternate" hreflang="en" href="${root}" />`);
		expect(html).toContain(`<link rel="alternate" hreflang="de" href="${root}de/" />`);
		// each page its own manifest (lib/web-manifest.js)
		expect(html).toMatch(new RegExp(`<link rel="manifest" href="[^"]*/${of ?? page}manifest.json" />`));

		// the picture is part of this build, in the size the tags name
		const picture = await request.get(new URL(image, process.env.PAGE_URL).href);
		expect(picture.status()).toBe(200);
		expect(pngSize(await picture.body())).toBe(`${tag('property', 'og:image:width')}x${tag('property', 'og:image:height')}`);

		// what the app is and where it is: the page of the language, also on an invitation's page
		const data = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
		expect(data).toMatchObject({ '@type': 'WebApplication', name: 'deContact', url: `${root}${of ?? page}`, inLanguage: locale });
	});
}

test('the start screen says which build runs: version, publication, commit, source', async ({ page }) => {
	const { version } = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
	await page.goto(process.env.PAGE_URL);
	const info = page.getByTestId('app-info');
	// package.json's major and minor; the patch counts the deploys since its tag, where the
	// checkout has the history (scripts/app-version.js), and is package.json's otherwise
	const [major, minor, patch] = version.split('.').map(Number);
	const shown = (await info.textContent()).match(/Version (\d+)\.(\d+)\.(\d+)/);
	expect(shown, await info.textContent()).toBeTruthy();
	expect([Number(shown[1]), Number(shown[2])]).toEqual([major, minor]);
	expect(Number(shown[3])).toBeGreaterThanOrEqual(patch);
	await expect(info).toContainText('published');
	const commit = page.getByTestId('app-commit');
	await expect(commit).toHaveAttribute('href', /^https:\/\/github\.com\/NiKrause\/deContact\/commit\/[0-9a-f]{40}$/);
	expect((await commit.textContent()).trim()).toMatch(/^commit [0-9a-f]{7}$/);
	await expect(info.getByRole('link', { name: 'Source on GitHub' })).toHaveAttribute('href', 'https://github.com/NiKrause/deContact');
	// the header names the app, no more (#110); the start screen says what it is
	await expect(page.getByRole('link', { name: /deContact/ }).first()).toHaveText('deContact');
	await expect(page.getByTestId('passkey-gate')).toContainText('self-updating · local · peer-to-peer');
	await expect(page.getByRole('heading', { name: 'Your address book that keeps itself up to date' })).toBeVisible();
	await expect(page.getByTestId('gate-lead')).toContainText('You exchange business cards by QR code');
	await expect(page.getByTestId('gate-lead')).toContainText('So they can still reach you after you move or change jobs.');
	await expect(page.getByRole('button', { name: 'Why is this useful?' })).toHaveAttribute('aria-expanded', 'false');
});

test('the German page runs the app', async ({ browser }) => {
	test.setTimeout(120000);
	const context = await browser.newContext({ locale: 'de-DE' });
	const page = await context.newPage();
	try {
		await page.goto(new URL('de/', process.env.PAGE_URL).href);
		// straight to the passkey screen, its text in German (#110)
		await expect(page.getByTestId('gate-lead')).toContainText('Deine Kontaktdaten liegen nicht bei Google, Apple, Microsoft oder Meta.');
		await expect(page.getByRole('button', { name: 'Neues Adressbuch anlegen' })).toBeVisible();
		expect(await page.evaluate(() => document.documentElement.lang)).toBe('de');
	} finally {
		await context.close();
	}
});
