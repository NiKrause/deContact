import { test, expect } from './helpers/policy.js';
import { contactKey } from '@le-space/orbitdb-access-controller-decontact';
import { newPerson } from './helpers/passkeys.js';
import { QR_SUMMARY, answerRequests, asIphone, everPutUnder, expiredInvitationLink, fillOnboardingCard, invitationLink, names, newBrowser, openCodeOptions, openLink, times, startOnTheForm } from './helpers/onboarding.js';

// The onboarding of an invitation link (#86): Alice shows her QR code, Bob opens the link,
// gets her card at once, types his own and chooses whether she gets it.
// 1. Alice's phone does not answer at first. Bob saves and shares meanwhile; his app keeps
//    asking until Alice's app is back, then his card goes into her book.
// 2. Bob saves only: nothing of his reaches Alice's book. Carol opens the same link
//    afterwards: Alice is asked, and Carol shares with the invitation Alice sends back.
// 3. A link without a two-way exchange offers only "Save".
// 4. The QR dialog says what the code does; "Let them ask first" shows the contact address.
// 5. The link opens in an app's own browser (Instagram's): the way into the phone's browser
//    first, nothing of the link used until "Continue here". On an iPhone, in Safari, the way
//    in with an existing passkey stands above the card on its way.
// 6. A link that expired (24 hours), or lost a part of its token on its way: the page says
//    so instead of "on its way", in the title, a sentence and the first of its steps. Alice is
//    asked as for any request, and her card arrives once she shares.
// In every case but the last: no request dialog during onboarding, and the inviter's book never
// holds a placeholder card of the invitee (their DID as the last name).

const people = {
	alice: { first: 'Alice', last: 'Wolkenfabrik', city: 'Musterstadt' },
	bob: { first: 'Bob', last: 'Stromwerk', email: 'bob@example.com' },
	carol: { first: 'Carol', last: 'Beispiel', email: 'carol@example.com' },
	dave: { email: 'dave@example.com' }
};
const fullName = (person) => `${person.first} ${person.last}`;
/** the request dialog, on a person's page */
const dialog = (person) => person.page.getByTestId('request-dialog');

test('Save and share while the inviter\'s phone is not answering', async ({ browser }) => {
	test.setTimeout(360000);
	const alice = await newPerson(browser, people.alice);
	let bob;
	try {
		// a link as versions before #163 made it, without the key of a mailbox: nothing of hers
		// waits on the relay, her phone has to answer (tests/OfflineInvitation.spec.js has the mailbox)
		const link = (await invitationLink(alice.page)).replace(/&k=[A-Za-z0-9_-]+/, '');
		expect(link).not.toContain('k=');
		// Alice's app in the background: her device answers no request
		await answerRequests(alice.page, false);

		await test.step('Bob opens the link: her card on its way, the step it is at in one line, and no form yet', async () => {
			bob = await openLink(browser, link);
			await expect(bob.page.getByTestId('waiting-for-phone')).toHaveText('Somebody sent you a business card. It is on its way…');
			await expect(bob.page.getByTestId('card-arriving')).toBeVisible();
			await expect(bob.page.getByTestId('onboarding-form')).toHaveCount(0);
			await expect(bob.page.getByTestId('onboarding').locator('input')).toHaveCount(0);
			// it takes its time: he may fill in his own card meanwhile
			await expect(bob.page.getByTestId('onboarding-start-form')).toHaveText('Fill in my card');
			await expect.poll(() => bob.saw(`could not deliver the request of the invitation link to ${alice.did}`), { timeout: 120000 })
				.toBe(true);
			// the line says what it is at, in words that need no relay; the steps stay folded
			const line = bob.page.getByTestId('onboarding-line');
			const details = bob.page.getByTestId('onboarding-details');
			await expect(bob.page.getByTestId('onboarding-now')).toHaveText('Asking for the business card…');
			await expect(line).toHaveAttribute('aria-expanded', 'false');
			await expect(details).toBeHidden();
			// 20 s without a step: the line turns amber, with what he can do, in plain words
			const stall = bob.page.getByTestId('onboarding-stall');
			await expect(stall).toHaveAttribute('data-stuck', 'request', { timeout: 60000 });
			await expect(stall).toContainText('deContact has to be open there');
			await expect(line).toHaveAttribute('data-state', 'late');
			await expect(details).toBeHidden();
			// a tap on the line: the steps, the one it waits at marked, why it still waits, and the relay search
			await line.click();
			await expect(details).toBeVisible();
			for (const step of ['link', 'identity', 'node', 'relay']) {
				await expect(bob.page.getByTestId(`onboarding-step-${step}`)).toHaveAttribute('data-done', 'true');
			}
			await expect(bob.page.getByTestId('onboarding-step-link')).toHaveText(/^\s*The invitation link is valid\s*$/);
			await expect(bob.page.getByTestId('onboarding-step-request')).toHaveAttribute('data-state', 'doing');
			await expect(bob.page.getByTestId('onboarding-reach')).toContainText('The other phone does not answer yet');
			await expect(details.getByTestId('relay-search')).toBeVisible();
			// and folded again by another
			await line.click();
			await expect(details).toBeHidden();
		});

		await test.step('Bob saves and shares before Alice answers', async () => {
			// the form in steps: email and name first, three fields, nothing else
			await startOnTheForm(bob.page);
			const fields = await bob.page.getByTestId('onboarding').locator('input').evaluateAll((inputs) => inputs.map((input) => input.id));
			expect(fields).toEqual(['onboarding-email', 'onboarding-first', 'onboarding-last']);
			await expect(bob.page.getByTestId('onboarding-enough')).toHaveCount(0);
			await fillOnboardingCard(bob.page, people.bob);
			// the last step: what she will get, before he chooses
			await expect(bob.page.getByTestId('onboarding-preview')).toHaveAttribute('alt', `Business card of ${fullName(people.bob)}`);
			// Alice's name is not known yet: no DID on the button
			const share = bob.page.getByRole('button', { name: 'Save and share', exact: true });
			await expect(share).toBeEnabled();
			await expect(bob.page.getByRole('button', { name: 'Save only' })).toBeVisible();
			await share.click();
			await expect(bob.page.getByRole('link', { name: 'Contacts' })).toBeVisible();
			await expect(bob.page.getByTestId('waiting-for-phone')).toHaveText('Waiting for the phone of the person who invited you…');
			// his app tries again, with the same token, while Alice's does not answer
			const asked = `could not deliver the request of the invitation link to ${alice.did}`;
			const before = times(bob, asked);
			await expect.poll(() => times(bob, asked), { timeout: 45000 }).toBeGreaterThan(before);
			expect(alice.saw(`accepted the invitation link of ${bob.did}`)).toBe(false);
		});

		await test.step("Alice's app is back: her card reaches Bob, his reaches her", async () => {
			await answerRequests(alice.page, true);
			await expect.poll(() => alice.saw(`accepted the invitation link of ${bob.did}`), { timeout: 120000 }).toBe(true);
			await expect.poll(() => alice.saw(`sent an invitation to ${bob.did} for the two-way exchange`), { timeout: 30000 }).toBe(true);
			await expect.poll(() => names(bob.page), { timeout: 90000, message: "Alice's card in Bob's book" }).toContain(fullName(people.alice));
			await expect.poll(() => names(alice.page), { timeout: 90000, message: "Bob's card in Alice's book" }).toContain(fullName(people.bob));
			await expect(bob.page.getByTestId('waiting-for-phone')).toHaveCount(0, { timeout: 30000 });
		});

		await test.step("Alice's book only ever held Bob's real card, and nobody was asked", async () => {
			const cards = await everPutUnder(alice, contactKey(bob.did));
			expect(cards.length).toBeGreaterThan(0);
			for (const card of cards) {
				expect(card).toMatchObject({ owner: bob.did, firstName: people.bob.first, lastName: people.bob.last, email: people.bob.email });
			}
			for (const person of [alice, bob]) {
				expect(person.saw('asking to confirm the request')).toBe(false);
				await expect(dialog(person)).toHaveCount(0);
			}
		});
	} finally {
		await Promise.all([alice, bob].filter(Boolean).map((person) => person.close()));
	}
});

test('Save only; a second person with the same link is asked for', async ({ browser }) => {
	test.setTimeout(480000);
	const alice = await newPerson(browser, people.alice);
	let bob, carol;
	try {
		const link = await invitationLink(alice.page);

		await test.step("Bob opens the link: Alice's card arrives, her invitation waits for his choice", async () => {
			bob = await openLink(browser, link);
			await expect(bob.page.getByTestId('inviter-card')).toHaveText(`${fullName(people.alice)} was added to your address book`, { timeout: 120000 });
			await expect.poll(() => bob.saw(`holding the request of ${alice.did} until we chose`), { timeout: 60000 }).toBe(true);
			// his own card is asked for, not put before him: no form until he wants it
			// under her card: who sent it, and the ways on
			await expect(bob.page.getByTestId('onboarding-sent')).toHaveText(`${fullName(people.alice)} sent you this business card.`);
			await expect(bob.page.getByTestId('onboarding-start-form')).toHaveText('Send my contact details back');
			await expect(bob.page.getByTestId('onboarding-keep')).toHaveText('Save to my contacts');
			await expect(bob.page.getByTestId('onboarding-form')).toHaveCount(0);
			await expect(dialog(bob)).toHaveCount(0);
		});

		await test.step('Bob saves only, with his email alone: nothing of his reaches Alice', async () => {
			await fillOnboardingCard(bob.page, { email: people.bob.email });
			await bob.page.getByRole('button', { name: 'Save only' }).click();
			await expect(bob.page.getByRole('link', { name: 'Contacts' })).toBeVisible();
			await expect.poll(() => bob.saw(`declined the request of ${alice.did}: we saved our card only`), { timeout: 30000 }).toBe(true);
			// his own card: the email, no DID in a name
			const own = await bob.page.evaluate(async () => {
				const me = window.orbitdb.identity.id;
				return (await window.mydb.all()).map((record) => record.value).find((card) => card.owner === me && card.own);
			});
			expect(own).toMatchObject({ email: people.bob.email, firstName: '', lastName: '' });
			// time enough for anything Bob wrote to reach Alice
			await bob.page.waitForTimeout(15000);
			expect(await everPutUnder(alice, contactKey(bob.did))).toEqual([]);
			const stored = JSON.stringify(await alice.page.evaluate(async () => (await window.mydb.all()).map((record) => record.value)));
			expect(stored).not.toContain(people.bob.email);
			expect(alice.saw('asking to confirm the request')).toBe(false);
		});

		await test.step('Carol opens the same link: it was taken, she goes on all the same, and Alice is asked, once', async () => {
			carol = await openLink(browser, link);
			// the link's mailbox says Bob took it: nothing goes to Alice until Carol goes on
			await expect(carol.page.getByTestId('onboarding-taken')).toBeVisible({ timeout: 120000 });
			expect(alice.saw(`rejected the invitation link of ${carol.did}`)).toBe(false);
			await carol.page.getByTestId('onboarding-taken-continue').click();
			await expect.poll(() => alice.saw(`rejected the invitation link of ${carol.did}: it was already used`), { timeout: 120000 }).toBe(true);
			// her code asked for theirs already: Share, without asking that again
			const send = alice.page.getByRole('button', { name: 'Share', exact: true });
			await expect(send).toBeVisible({ timeout: 30000 });
			await expect(alice.page.getByTestId('request-code-choice')).toContainText('Your code asked for theirs as well');
			await expect(alice.page.getByRole('button', { name: 'Share and ask for theirs' })).toHaveCount(0);
			await send.click();
			await expect.poll(() => names(carol.page), { timeout: 90000, message: "Alice's card in Carol's book" }).toContain(fullName(people.alice));
			// Alice's dialog asked back; on Carol's side that request waits for her choice
			await expect.poll(() => carol.saw(`holding the request of ${alice.did} until we chose`), { timeout: 60000 }).toBe(true);
			await expect(dialog(carol)).toHaveCount(0);
		});

		await test.step('Carol saves and shares: her real card reaches Alice', async () => {
			await fillOnboardingCard(carol.page, people.carol);
			await carol.page.getByRole('button', { name: `Save and share with ${people.alice.first}` }).click();
			await expect.poll(() => names(alice.page), { timeout: 120000, message: "Carol's card in Alice's book" }).toContain(fullName(people.carol));
			// besides Alice's own "invited" entry, only Carol's real card
			for (const card of await everPutUnder(alice, contactKey(carol.did))) {
				if (card.firstName === 'invited') continue;
				expect(card).toMatchObject({ owner: carol.did, firstName: people.carol.first, lastName: people.carol.last });
			}
			// Carol's app kept resending; Alice was asked one time only
			expect(times(alice, `asking to confirm the request of ${carol.did}`)).toBe(1);
			expect(carol.saw('asking to confirm the request')).toBe(false);
		});
	} finally {
		await Promise.all([alice, bob, carol].filter(Boolean).map((person) => person.close()));
	}
});

test('a link without a two-way exchange offers only Save', async ({ browser }) => {
	test.setTimeout(300000);
	const alice = await newPerson(browser, people.alice);
	let dave;
	try {
		const link = await invitationLink(alice.page, { twoWay: false });
		dave = await openLink(browser, link);
		await fillOnboardingCard(dave.page, people.dave);
		await expect(dave.page.getByRole('button', { name: 'Save', exact: true })).toBeVisible();
		await expect(dave.page.getByRole('button', { name: /^Save and share/ })).toHaveCount(0);
		await expect(dave.page.getByRole('button', { name: 'Save only' })).toHaveCount(0);
		await dave.page.getByRole('button', { name: 'Save', exact: true }).click();
		await expect.poll(() => names(dave.page), { timeout: 120000, message: "Alice's card in Dave's book" }).toContain(fullName(people.alice));
		expect(dave.saw('asking for an invitation')).toBe(false);
		expect(alice.saw(`sent an invitation to ${dave.did}`)).toBe(false);
		expect(await everPutUnder(alice, contactKey(dave.did))).toEqual([]);
	} finally {
		await Promise.all([alice, dave].filter(Boolean).map((person) => person.close()));
	}
});

test('a link that expired says so: the inviter is asked, and her card arrives once she shares', async ({ browser }) => {
	test.setTimeout(360000);
	const alice = await newPerson(browser, people.alice);
	let bob, carol;
	try {
		const link = await expiredInvitationLink(alice.page);

		await test.step('Bob opens it: expired, in the title, in a sentence and as the first of the steps', async () => {
			bob = await openLink(browser, link);
			await expect(bob.page.getByTestId('waiting-for-phone')).toHaveText('This invitation link has expired');
			const said = bob.page.getByTestId('onboarding-link-problem');
			await expect(said).toHaveAttribute('data-problem', 'expired');
			await expect(said).toContainText('An invitation link works for 24 hours.');
			await expect(said).toContainText('ask them for a new link');
			await expect(bob.saw(`the invitation link of ${alice.did} has expired: they will be asked`)).toBe(true);
			// the steps are folded; opened, the link is the first of them
			await expect(bob.page.getByTestId('onboarding-details')).toBeHidden();
			await bob.page.getByTestId('onboarding-line').click();
			const step = bob.page.getByTestId('onboarding-step-link');
			await expect(step).toHaveAttribute('data-state', 'problem');
			await expect(step).toHaveText(/^\s*The invitation link has expired\s*$/);
		});

		await test.step('Alice is asked, as for any request, and Bob reads that he waits for her answer', async () => {
			await expect(dialog(alice)).toBeVisible({ timeout: 120000 });
			await expect(bob.page.getByTestId('onboarding-now')).toHaveText('Waiting for the answer…', { timeout: 60000 });
			await expect(bob.page.getByTestId('onboarding-step-request')).toHaveAttribute('data-done', 'true');
			await expect(bob.page.getByTestId('onboarding-reach')).toHaveText(
				'The other phone got the request. The person who invited you is asked whether you get their business card.'
			);
			// nothing here tells him to look for a QR code on her phone
			await expect(bob.page.getByTestId('onboarding-stall')).toHaveCount(0);
		});

		await test.step('she shares: her card arrives, and his own is saved, not shared by the link', async () => {
			await dialog(alice).getByRole('button', { name: 'Share', exact: true }).click();
			await expect(bob.page.getByTestId('inviter-card')).toHaveText(`${fullName(people.alice)} was added to your address book`, { timeout: 120000 });
			await expect(bob.page.getByTestId('card-arriving')).toHaveCount(0);
			await fillOnboardingCard(bob.page, people.bob);
			await expect(bob.page.getByRole('button', { name: 'Save', exact: true })).toBeVisible();
			await expect(bob.page.getByRole('button', { name: /^Save and share/ })).toHaveCount(0);
		});

		await test.step('a link that lost the end of its token on its way: incomplete', async () => {
			const cut = (await invitationLink(alice.page)).replace(/(onBoardingToken=[^&]{30})[^&]*/, '$1');
			carol = await openLink(browser, cut);
			await expect(carol.page.getByTestId('waiting-for-phone')).toHaveText('This invitation link is incomplete');
			const said = carol.page.getByTestId('onboarding-link-problem');
			await expect(said).toHaveAttribute('data-problem', 'invalid');
			await expect(said).toContainText('A part of the link is missing or was changed');
			await carol.page.getByTestId('onboarding-line').click();
			await expect(carol.page.getByTestId('onboarding-step-link')).toHaveText(/^\s*The invitation link is incomplete\s*$/);
		});
	} finally {
		await Promise.all([alice, bob, carol].filter(Boolean).map((person) => person.close()));
	}
});

test('the QR dialog says what the code does, and shows the contact address for a request', async ({ browser }) => {
	test.setTimeout(180000);
	const alice = await newPerson(browser, people.alice);
	try {
		const { page } = alice;
		await page.getByRole('link', { name: 'Exchange' }).click();
		await page.getByRole('button', { name: 'Show my code' }).click();
		await expect(page.getByRole('heading', { name: 'Share your contact' })).toBeVisible();
		const qrCode = page.locator('img.qrcode');
		const summary = page.getByTestId('qr-summary');
		await expect(summary).toHaveText(QR_SUMMARY.both);
		await expect(qrCode).toHaveAttribute('alt', /#\/onboarding\/.*onBoardingToken=1\./);
		await expect(page.getByText('Let the other person scan this code with their camera.', { exact: true })).toBeVisible();
		await expect(page.getByText('Not in the same room? Tap the code to copy the link, and send it by messenger or e-mail.', { exact: true })).toBeVisible();
		await expect(page.getByTestId('qr-for')).toContainText('Your main business card · everything');
		// the checklist in one line: every step done (#110); a tap opens it, with a tick for each step
		const steps = page.getByTestId('readiness');
		await expect(page.getByTestId('readiness-summary')).toHaveText('Ready to scan', { timeout: 60000 });
		await expect(steps).toBeHidden();
		await page.getByTestId('readiness-line').click();
		await expect(steps.locator('li')).toHaveText([/^\s*Address book open/, /^\s*Network started/, /^\s*Relay found and connected/, /^\s*Reachable for the other phone/, /^\s*Invitation link signed/, /^\s*Your business card has a name/]);
		await expect(steps.locator('li[data-state="done"]')).toHaveCount(6);
		await page.getByTestId('readiness-line').click();
		await expect(steps).toBeHidden();
		// the options are one line that says what is chosen; a tap unfolds them
		await expect(page.getByTestId('qr-options-line')).toHaveText(/^Options · share right away, two-way/);
		await expect(page.getByRole('radio', { name: 'Let them ask first' })).toHaveCount(0);
		await openCodeOptions(page);

		await test.step('Let them ask first: the contact address, no link and no token', async () => {
			await page.getByText('Let them ask first', { exact: true }).click();
			await expect(page.getByRole('radio', { name: 'Let them ask first' })).toBeChecked();
			await expect(summary).toHaveText(QR_SUMMARY.ask);
			await expect(page.getByRole('checkbox', { name: 'Also ask for their contact details' })).toHaveCount(0);
			await expect(page.getByTestId('qr-options-line')).toHaveText(/^Options · let them ask first/);
			// a contact address is for no circle and no business card of its own
			await expect(page.getByTestId('qr-for')).toHaveCount(0);
			await expect(page.getByText('Tap the code to copy it as text, e.g. for a messenger', { exact: true })).toBeVisible();
			await expect(qrCode).toHaveAttribute('alt', new RegExp(`^${alice.did}\\?peer=`));
			expect(await qrCode.getAttribute('alt')).not.toContain('onBoardingToken');
		});

		await test.step('Share right away again: a new link', async () => {
			await page.getByText('Share right away', { exact: true }).click();
			await expect(summary).toHaveText(QR_SUMMARY.both);
			await expect(page.getByRole('checkbox', { name: 'Also ask for their contact details' })).toBeChecked();
			await expect(qrCode).toHaveAttribute('alt', /onBoardingToken=1\.[A-Za-z0-9_-]{22}\.\d+\.1\./);
		});
	} finally {
		await alice.close();
	}
});

const INSTAGRAM = {
	android:
		'Mozilla/5.0 (Linux; Android 15; SM-A576B; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/140.0.0.0 Mobile Safari/537.36 Instagram 361.0.0.46.88 Android',
	iphone:
		'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 361.0.0.35.82 (iPhone15,2; iOS 18_5; en_US; en; scale=3.00; 1179x2556; 674117118)'
};

test("in an app's own browser the invitation offers the phone's browser first; on an iPhone the passkey sign-in comes first", async ({ browser }) => {
	test.setTimeout(300000);
	const alice = await newPerson(browser, people.alice);
	const others = [];
	try {
		const link = await invitationLink(alice.page);

		await test.step("Instagram on Android: where Bob is, the way out, and nothing of the link used", async () => {
			const bob = await newBrowser(browser, { context: { userAgent: INSTAGRAM.android, permissions: ['clipboard-read', 'clipboard-write'] } });
			others.push(bob);
			await bob.page.goto(link);
			const hint = bob.page.getByTestId('in-app-browser');
			await expect(hint).toHaveAttribute('data-app', 'Instagram');
			await expect(hint.getByRole('heading')).toHaveText('This business card opens best in your browser');
			await expect(hint).toContainText('You are in the built-in browser of Instagram. To keep the card, open the link in your browser: passkeys usually do not work here');
			// out of the app: an intent for the system, the invitation in front of it
			const open = hint.getByTestId('in-app-open');
			await expect(open).toHaveText('Open in the browser');
			expect(await open.getAttribute('href')).toBe(`intent://${link.replace(/^https?:\/\//, '')}#Intent;scheme=${new URL(link).protocol.slice(0, -1)};action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;end`);
			// or by hand
			await hint.getByTestId('in-app-copy').click();
			await expect(hint.getByTestId('in-app-copied')).toHaveText("Copied. Paste it into your browser's address bar.");
			expect(await bob.page.evaluate(() => navigator.clipboard.readText())).toBe(link);
			// nothing started: no card on its way, no identity, and Alice's link is not used
			await expect(bob.page.getByTestId('card-arriving')).toHaveCount(0);
			await expect(bob.page.getByTestId('sign-in-instead')).toHaveCount(0);
			await bob.page.waitForTimeout(5000);
			expect(alice.saw('accepted the invitation link of')).toBe(false);

			// all the same: here
			await hint.getByTestId('in-app-continue').click();
			await expect(hint).toHaveCount(0);
			await expect(bob.page.getByTestId('inviter-card')).toHaveText(`${fullName(people.alice)} was added to your address book`, { timeout: 120000 });
			expect(alice.saw('accepted the invitation link of')).toBe(true);
		});

		await test.step('Instagram on an iPhone: Safari by name, and a link that opens it', async () => {
			const carol = await newBrowser(browser, { context: { userAgent: INSTAGRAM.iphone } });
			others.push(carol);
			await carol.page.goto(link);
			const hint = carol.page.getByTestId('in-app-browser');
			await expect(hint.getByRole('heading')).toHaveText('This business card opens best in Safari');
			await expect(hint.getByTestId('in-app-open')).toHaveText('Open in Safari');
			expect(await hint.getByTestId('in-app-open').getAttribute('href')).toBe(`x-safari-${link}`);
		});

		await test.step('Safari on an iPhone: no hint, and the way in with an existing passkey first', async () => {
			const dave = await openLink(browser, link, { setup: asIphone() });
			others.push(dave);
			await expect(dave.page.getByTestId('in-app-browser')).toHaveCount(0);
			const first = dave.page.getByTestId('sign-in-first');
			await expect(first).toContainText('Using deContact on this device already?');
			await expect(first.getByTestId('sign-in-instead')).toHaveText('Sign in with a passkey');
			// above the card on its way
			const above = await first.evaluate((line) => {
				const stage = document.querySelector('[data-testid="card-arriving"], [data-testid="inviter-card"]');
				return stage ? line.getBoundingClientRect().bottom <= stage.getBoundingClientRect().top + 1 : null;
			});
			expect(above).toBe(true);
		});
	} finally {
		await Promise.all([alice, ...others].map((person) => person.close()));
	}
});
