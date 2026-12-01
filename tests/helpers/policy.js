/**
 * Every page the end-to-end tests open is held to the Content-Security-Policy and Trusted
 * Types (src/lib/csp.js), and a test fails on anything the browser refused: a
 * `securitypolicyviolation` event, or an error in the console or the page that names the
 * policy or Trusted Types. The specs import `test`, `expect` and `chromium` from here, not
 * from @playwright/test.
 *
 * It watches the test's own context and every context opened while the test runs
 * (`browser.newContext()`, `browser.newPage()`, a second browser from `chromium.launch()`).
 */
import { test as base, expect, chromium } from '@playwright/test';
import { TERMS_KEY, TERMS_VERSION } from '../../src/lib/legal/legal.js';

export { expect, chromium };

/** what the browser writes when it refuses something under the policy or Trusted Types */
const NAMES_THE_POLICY =
	/Content[- ]Security[- ]Policy|Trusted ?Types?|TrustedHTML|TrustedScript|require-trusted-types-for/i;

/** the contexts already watched, so none is watched twice */
const watched = new WeakSet();

/**
 * Note in `refused` whatever the policy or Trusted Types refuse in the context's pages.
 *
 * @param {import('@playwright/test').BrowserContext} context
 * @param {string[]} refused
 */
export async function watchPolicy(context, refused) {
	if (watched.has(context)) return;
	watched.add(context);
	await context.exposeBinding('__decontactPolicyRefused', ({ page }, /** @type {string} */ what) =>
		refused.push(`${what} (on ${page?.url()})`)
	);
	await context.addInitScript(() => {
		// capture: a violation in a shadow root reaches the document as well
		document.addEventListener(
			'securitypolicyviolation',
			(event) =>
				/** @type {any} */ (window).__decontactPolicyRefused(
					`${event.effectiveDirective} refused ${event.blockedURI}` +
						(event.sample ? ` "${event.sample}"` : '') +
						` at ${event.sourceFile}:${event.lineNumber}`
				),
			true
		);
	});
	/** @param {import('@playwright/test').Page} page */
	const listen = (page) => {
		page.on('console', (message) => {
			if (message.type() === 'error' && NAMES_THE_POLICY.test(message.text())) {
				refused.push(`console: ${message.text()} (on ${page.url()})`);
			}
		});
		page.on('pageerror', (error) => {
			if (NAMES_THE_POLICY.test(String(error)))
				refused.push(`page error: ${error} (on ${page.url()})`);
		});
		closesCardViewer(page);
	};
	context.pages().forEach(listen);
	context.on('page', listen);
}

/**
 * The terms of use are accepted in every context a test opens, as a person who ticked the box
 * on an earlier visit (lib/legal/): the specs are about everything after it.
 * tests/LegalTexts.spec.js is about the box: it takes the acceptance away again (`withoutTerms`).
 *
 * @param {import('@playwright/test').BrowserContext} context
 */
export async function termsAcceptedIn(context) {
	await context.addInitScript(
		([key, value]) => {
			try {
				if (localStorage.getItem(key) === null) localStorage.setItem(key, value);
			} catch {
				// a page without storage asks, as a person's would
			}
		},
		[TERMS_KEY, JSON.stringify({ version: TERMS_VERSION, at: '2026-12-01T00:00:00.000Z' })]
	);
}

/** a context in which the terms were never accepted: they are asked for */
export async function withoutTerms(context) {
	await context.addInitScript((key) => {
		try {
			localStorage.setItem(key, 'null');
		} catch {
			// nothing kept: asked anyway
		}
	}, TERMS_KEY);
}

export const test = base.extend({
	/**
	 * The terms accepted in every context of this worker, also in one a spec opens in
	 * `beforeAll`, before the test's own fixtures are there (termsAcceptedIn).
	 */
	termsInEveryContext: [
		async ({ browser }, use) => {
			const Browser = Object.getPrototypeOf(browser);
			const newContext = Browser.newContext;
			Browser.newContext = async function (/** @type {any[]} */ ...args) {
				const opened = await newContext.apply(this, args);
				await termsAcceptedIn(opened);
				return opened;
			};
			try {
				await use(undefined);
			} finally {
				Browser.newContext = newContext;
			}
		},
		{ scope: 'worker', auto: true }
	],
	/** what the policy and Trusted Types refused in this test; it must stay empty */
	policyRefusals: [
		async ({ browser, context }, use) => {
			/** @type {string[]} */
			const refused = [];
			await watchPolicy(context, refused);
			await termsAcceptedIn(context);
			// every Browser, this worker's and one a test launches itself, opens its contexts here
			const Browser = Object.getPrototypeOf(browser);
			const newContext = Browser.newContext;
			Browser.newContext = async function (/** @type {any[]} */ ...args) {
				const opened = await newContext.apply(this, args);
				await watchPolicy(opened, refused);
				return opened;
			};
			try {
				await use(refused);
			} finally {
				Browser.newContext = newContext;
			}
			expect(refused, 'what the Content-Security-Policy and Trusted Types refused').toEqual([]);
		},
		{ auto: true }
	]
});

/**
 * The inviter's business card opens on the whole screen by itself as it arrives
 * (CardViewer.svelte, OnBoarding.svelte), over the invitee's form. A spec that goes on with
 * the form, or with anything under it, has it closed whenever it is in the way: Playwright
 * runs this handler before an action the view would block. A spec about the view itself
 * turns it off for its page (keepCardViewer).
 *
 * @param {import('@playwright/test').Page} page
 */
export function closesCardViewer(page) {
	page
		.addLocatorHandler(cardViewerOf(page), async (viewer) => {
			await viewer.getByTestId('card-viewer-close').click();
		})
		.catch(() => {});
}

/** the full-screen business card of a page */
export const cardViewerOf = (page) => page.getByTestId('card-viewer');

/** the business card on the whole screen stays open on this page: the spec looks at it */
export async function keepCardViewer(page) {
	await page.removeLocatorHandler(cardViewerOf(page));
}
