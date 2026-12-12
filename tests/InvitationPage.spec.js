import { contactKey } from '@le-space/orbitdb-access-controller-decontact';
import { test, expect, keepCardViewer } from './helpers/policy.js';
import { listedContacts, newPerson } from './helpers/passkeys.js';
import { everPutUnder, invitationLink, names, openLink } from './helpers/onboarding.js';

// The page an invitation link leads over (src/lib/seo.js INVITATION_PAGES), and what stands
// under the card that arrives (OnBoarding.svelte):
// 1. Alice taps her code: the link that is copied leads over invite/, the page whose preview
//    in a messenger says "You received a business card". The code itself keeps the shorter
//    page of the language.
// 2. Bob opens the copied link on a phone: the tab has the invitation's title, her card is
//    on the whole screen, and under it stand who sent it and the ways on. "What is this?"
//    explains in place of the buttons, and "Got it" brings them back.
// 3. "Save to my contacts": her page under Contacts, without a card of his own. The tab now
//    has the app's title. Nothing of his reaches Alice, and she is not asked.
// 4. A link that asks for nothing back, over the German page: keeping her card comes first,
//    a card of one's own second, and the explanation says nothing about giving back.

const people = { alice: { first: 'Alice', last: 'Wolkenfabrik', city: 'Musterstadt' } };
const PHONE = { width: 390, height: 844 };
const APP_TITLE = 'deContact – self-updating · local · peer-to-peer';
const onPhone = { context: { hasTouch: true, isMobile: true, viewport: PHONE } };

test('a link that is sent leads over the page of an invitation; under the card: who sent it, give back, keep, what it is', async ({ browser }) => {
	test.setTimeout(480000);
	const alice = await newPerson(browser, people.alice);
	const others = [];
	try {
		let sent;
		await test.step('Alice taps her code: the copied link leads over invite/, the code over the short page', async () => {
			const inCode = await invitationLink(alice.page);
			await alice.page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
			await alice.page.getByRole('link', { name: 'Exchange' }).click();
			await alice.page.getByRole('button', { name: 'Show my code' }).click();
			const code = alice.page.locator('img.qrcode');
			await expect(code).toHaveAttribute('alt', /onBoardingToken=1\./);
			const shown = await code.getAttribute('alt');
			expect(shown.startsWith(`${process.env.PAGE_URL}#/onboarding/`)).toBe(true);
			await alice.page.getByTestId('qr-tap').click();
			await expect.poll(() => alice.page.evaluate(() => navigator.clipboard.readText())).toContain('#/onboarding/');
			sent = await alice.page.evaluate(() => navigator.clipboard.readText());
			// the same invitation, over the page whose preview says what it is
			expect(sent).toBe(shown.replace(process.env.PAGE_URL, `${process.env.PAGE_URL}invite/`));
			expect(new URL(sent).hash.split('?')[0]).toBe(new URL(inCode).hash.split('?')[0]);
		});

		let bob;
		const viewer = () => bob.page.getByTestId('card-viewer');
		await test.step('Bob opens it on his phone: her card, who sent it, and the ways on under it', async () => {
			bob = await openLink(browser, sent, onPhone);
			others.push(bob);
			await keepCardViewer(bob.page);
			// the page of an invitation: its own title, until the app shows something else
			await expect(bob.page).toHaveTitle('You received a business card');
			await expect(viewer()).toBeVisible({ timeout: 120000 });
			await expect(viewer().getByTestId('card-viewer-sent')).toHaveText('Alice Wolkenfabrik sent you this business card.');
			await expect(viewer().getByRole('button')).toHaveText([/^$/, 'Send my contact details back', 'Save to my contacts', 'What is this?']);
			// all of it on the screen, the card above it
			for (const id of ['card-viewer-sent', 'card-viewer-next', 'card-viewer-keep', 'card-viewer-what-ask']) {
				await expect(viewer().getByTestId(id), id).toBeInViewport({ ratio: 1 });
			}
			const card = await viewer().getByTestId('card-viewer-image').boundingBox();
			expect(card.y + card.height).toBeLessThanOrEqual((await viewer().getByTestId('card-viewer-sent').boundingBox()).y);
			expect(card.height, 'the card stays large').toBeGreaterThan(PHONE.height * 0.4);
		});

		await test.step('"What is this?": a few sentences in place of the buttons, and back', async () => {
			await viewer().getByTestId('card-viewer-what-ask').click();
			const what = viewer().getByTestId('card-viewer-what');
			await expect(what).toBeFocused();
			await expect(what.getByRole('heading')).toHaveText('A business card that keeps itself up to date');
			await expect(what).toContainText('This is the digital business card of Alice Wolkenfabrik.');
			await expect(what).toContainText('no account, and no server that owns your contacts');
			await expect(what).toContainText('If you send your contact details back, only Alice gets them');
			// the choices are out of sight and out of reach while the sentences are read
			await expect(viewer().getByTestId('card-viewer-next')).toBeHidden();
			await expect(what).toBeInViewport({ ratio: 1 });
			// the card keeps its size: the sentences lie over its foot, on a small phone too
			const card = await viewer().getByTestId('card-viewer-image').boundingBox();
			expect(card.height, 'the card stays large').toBeGreaterThan(PHONE.height * 0.4);
			await what.getByRole('button', { name: 'Got it' }).click();
			await expect(what).toHaveCount(0);
			await expect(viewer().getByTestId('card-viewer-what-ask')).toBeFocused();
			await expect(viewer().getByTestId('card-viewer-next')).toBeVisible();
		});

		await test.step('"Save to my contacts": her page under Contacts, no card of his own, and nothing of his with Alice', async () => {
			await viewer().getByTestId('card-viewer-keep').click();
			await expect(viewer()).toHaveCount(0);
			await expect(bob.page.getByTestId('contact-page').getByTestId('contact-business-card-image')).toHaveAttribute('alt', 'Business card of Alice Wolkenfabrik', { timeout: 30000 });
			expect(await bob.page.evaluate(() => location.hash)).toBe('#/contacts');
			expect(await names(bob.page)).toEqual(['Alice Wolkenfabrik']);
			// the app, no longer an invitation: the tab says so
			await expect(bob.page).toHaveTitle(APP_TITLE);
			await expect.poll(() => bob.saw(`declined the request of ${alice.did}: we saved our card only`), { timeout: 30000 }).toBe(true);
			// time enough for anything Bob wrote to reach Alice
			await bob.page.waitForTimeout(10000);
			expect(await everPutUnder(alice, contactKey(bob.did))).toEqual([]);
			expect(await listedContacts(alice.page)).toEqual([]);
			await expect(alice.page.getByTestId('request-dialog')).toHaveCount(0);
		});

		await test.step('a link that asks for nothing back, over the German page: keeping comes first', async () => {
			const oneWay = (await invitationLink(alice.page, { twoWay: false })).replace(process.env.PAGE_URL, `${process.env.PAGE_URL}de/einladung/`);
			const carol = await openLink(browser, oneWay, onPhone);
			others.push(carol);
			await keepCardViewer(carol.page);
			await expect(carol.page).toHaveTitle('Du hast eine Visitenkarte bekommen');
			const hers = carol.page.getByTestId('card-viewer');
			await expect(hers).toBeVisible({ timeout: 120000 });
			await expect(hers.getByRole('button')).toHaveText([/^$/, 'Save to my contacts', 'Fill in my card', 'What is this?']);
			await hers.getByTestId('card-viewer-what-ask').click();
			await expect(hers.getByTestId('card-viewer-what')).toContainText('When something on the card changes, it updates itself here.');
			await expect(hers.getByTestId('card-viewer-what')).not.toContainText('send your contact details back');
			await hers.getByTestId('card-viewer-what-close').click();
			// the page under the card says the same: closed, the ways on stand under her card there
			await hers.getByRole('button', { name: 'Close' }).click();
			await expect(hers).toHaveCount(0);
			await expect(carol.page.getByTestId('onboarding-sent')).toHaveText('Alice Wolkenfabrik sent you this business card.');
			await expect(carol.page.getByTestId('onboarding-your-turn').getByRole('button')).toHaveText(['Save to my contacts', 'Fill in my card', 'What is this?']);
			await carol.page.getByTestId('onboarding-keep').click();
			await expect(carol.page.getByTestId('contact-page').getByTestId('contact-business-card-image')).toHaveAttribute('alt', 'Business card of Alice Wolkenfabrik', { timeout: 30000 });
			await expect(carol.page).toHaveTitle(APP_TITLE);
		});
	} finally {
		for (const person of others) await person.close();
		await alice.close();
	}
});
