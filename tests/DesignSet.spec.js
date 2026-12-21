import { test, expect } from './helpers/policy.js';
import { addCard, createAddressBook, editMyCard, exchangeCards, formTab, newPerson, openContact, showCard, openDesigns, useDesign } from './helpers/passkeys.js';
import { newBrowser } from './helpers/onboarding.js';

// Business card designs made for somebody else, handed over by a link (#215,
// src/lib/card/design-set.js). Nico designed harp cards for Anna, a harpist.
// 1. Nico has the designs on business cards of his own: one on his main card, one on another
//    ("Concert"). "Share designs" on My business card: he names the set and each design and
//    gets a link. The designs lie in the link's mailbox, sealed, on the relay. His app is gone.
// 2. Anna opens the link in her app. She sees each design with her own card, nothing of
//    Nico's; nobody is told. She takes one as a new business card and the other for her main
//    card.
// 3. Somebody without an address book opens the link: after the passkey and the card, My
//    business card says that designs wait, and leads to them.
// 4. A link that is not complete says so.
//
// Designs for a contact, without a link passed on by hand (src/lib/card/design-offer.js).
// Nico and Anna are contacts. Her app is closed.
// 0. Nico has no design of his own yet: "Send designs" on her page says so, offers the app's
//    designs to recommend, and leads to the form of his card, on Design, where he imports one.
// 1. On her page Nico chooses "Send designs": the dialog has her chosen, and no link. The set
//    lies in the mailbox of a link as before; the key of that link goes with his card into
//    her book, which the relay keeps. His page of her says what he sent. His app is gone.
// 2. Anna opens her app: it says that Nico made designs for her, My business card has a line
//    that leads to them, and so has his page. She sees them with her own card and takes one.
//    Once looked at, the line on My business card is gone.
// 3. Nico takes the designs back: his card in her book says nothing of them any more.
//
// A design from a contact, for that contact only (DesignChoices.svelte, business-cards.js).
// Alice and Bob are contacts; Alice sends Bob a design of hers.
// 1. Bob takes it as a new business card: the app asks at once whether it is his main card
//    now, or for Alice only. He gives it to Alice only. His main card is as it was.
// 2. Alice sees his card in her design, and that it changed; his page of her names the card.
//
// One of the app's own designs, recommended: Nico, without a design of his own, ticks the
// Christmas robin and gets a link. Only its id goes along. Anna opens the link, sees the robin
// with her own card, and takes it as a new business card; asked at once, she makes it her main
// card: her card names the app's design.

/** as long as the app keeps handing a mailbox to the relays (p2p-operations.js RELAY_ROUNDS, half a minute each) */
const RELAY_WAIT = 150000;
const DESIGNS_WAIT = 150000;
const people = {
	nico: { first: 'Nico', last: 'Macher', city: 'Musterstadt' },
	anna: { first: 'Anna', last: 'Saite', city: 'Beispielstadt' },
	bea: { first: 'Bea', last: 'Neuling', city: 'Musterdorf' },
	alice: { first: 'Alice', last: 'Wolkenfabrik', city: 'Musterstadt' },
	bob: { first: 'Bob', last: 'Stromwerk', city: 'Beispielstadt' }
};
// a colour only this design has (docs/templates)
const STRINGS = '#E8D9B0';
const HALL = '#E3C47E';
const svgOf = async (image) => decodeURIComponent((await image.getAttribute('src')) ?? '');
const ownCard = (person) =>
	person.page.evaluate(
		async (did) =>
			(await window.mydb.all())
				.map((it) => it.value)
				.find((it) => it.owner === did && it.own === true),
		person.did
	);

/** the documents of a book this page has that the relay does not hold yet (tests/CardChangeOffline.spec.js) */
const relayHttp = `http://127.0.0.1:${process.env.E2E_RELAY_HTTP_PORT || '29300'}`;
async function missingOnRelay(page, address) {
	const hashes = await page.evaluate(
		async (address) => (await window.__decontactE2E.all(address)).map((doc) => doc.hash),
		address
	);
	if (hashes.length === 0) return ['(the page has no document)'];
	const held = await Promise.all(
		hashes.map(async (entryHash) => {
			const response = await fetch(`${relayHttp}/pinning/has-entry`, {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ dbAddress: address, entryHash })
			});
			return response.ok && (await response.json()).hasEntry === true;
		})
	);
	return hashes.filter((hash, index) => !held[index]);
}
/** the card of `did` in this person's book */
const cardOf = (person, did) =>
	person.page.evaluate(
		async (did) => (await window.mydb.all()).map((it) => it.value).find((it) => it.owner === did && !it.own && !it.subscriber),
		did
	);

test('designs for a contact: sent without a link while her app is closed, shown on her business card page', async ({
	browser
}) => {
	test.setTimeout(720000);
	const nico = await newPerson(browser, people.nico);
	const anna = await newPerson(browser, people.anna);
	try {
		await exchangeCards(nico, anna);
		const annasBook = await anna.page.evaluate(() => window.mydb.address);

		await test.step('without a design of his own, "Send designs" says what is missing and leads to his card\'s design', async () => {
			const { page } = nico;
			await openContact(page, people.anna.last);
			await page.getByTestId('contact-send-designs').click();
			const dialog = page.getByRole('dialog', { name: 'Share your designs' });
			await expect(dialog.getByTestId('share-designs-none')).toHaveText(
				'You have no design of your own yet: one you made yourself is imported as an SVG under “Your own design and font”. You can recommend one of the app’s designs below.'
			);
			// the app's designs, none of them chosen: nothing to send yet
			await expect(dialog.getByTestId('share-designs-design')).toHaveCount(0);
			await expect(dialog.getByTestId('share-designs-app-design').first()).toBeVisible();
			await expect(dialog.getByTestId('share-designs-create')).toBeDisabled();
			await dialog.getByRole('button', { name: 'To the design of my card' }).click();
			await expect(dialog).toBeHidden();
			// My business card, its form open on Design
			await expect(page.getByTestId('card-heading')).toHaveText('Edit business card');
			await expect(page.getByTestId('form-tab-design')).toHaveAttribute('aria-selected', 'true');
			await page
				.getByTestId('card-design-import-file')
				.setInputFiles('docs/templates/harp-saiten.svg');
			await expect(
				page.getByTestId('card-design').getByRole('radio', { name: /Your own design/ })
			).toBeChecked();
			await page.getByRole('button', { name: 'Update' }).click();
			await expect.poll(async () => svgOf(page.getByTestId('my-business-card'))).toContain(STRINGS);
		});

		await test.step('her app is closed; on her page he sends the designs to her: no link', async () => {
			await anna.page.goto('about:blank');
			const { page } = nico;
			await openContact(page, people.anna.last);
			await expect(page.getByTestId('contact-designs-sent')).toHaveCount(0);
			await page.getByTestId('contact-send-designs').click();
			const dialog = page.getByRole('dialog', { name: 'Share your designs' });
			const to = dialog.getByTestId('share-designs-to');
			await expect(to).toHaveValue(anna.did);
			await expect(to.locator('option')).toHaveText(['Anybody with the link', 'Everybody: a public collection', 'Anna Saite']);
			await expect(dialog).toContainText(
				'For Anna Saite: they see each design with their own card, and take what they like.'
			);
			await expect(dialog).toContainText(
				'No link to pass on: the designs show on their business card page, on every device of theirs.'
			);
			await dialog.getByLabel('Name of the collection (optional)').fill('Harp cards');
			await dialog.getByLabel('Name of this design').fill('Strings');
			await dialog.getByRole('button', { name: 'Send to Anna Saite' }).click();
			await expect(dialog.getByTestId('share-designs-sent')).toHaveText(
				'The designs are on their way to Anna Saite. They show on their business card page.',
				{ timeout: 60000 }
			);
			await expect(dialog.getByTestId('share-designs-link')).toHaveCount(0);
			await expect(dialog.getByTestId('share-designs-held')).toHaveText(
				'A relay keeps the designs: Anna Saite can look at them while this device is offline.',
				{ timeout: RELAY_WAIT }
			);
			await dialog.getByTestId('share-designs-done').click();
			await expect(dialog).toBeHidden();
			await expect(page.getByTestId('contact-designs-sent')).toContainText(
				'You made business card designs for this contact: “Harp cards”.'
			);
			expect(nico.saw(`offered 1 designs to ${anna.did}`)).toBe(true);
			// his card in her book, as the relay keeps it for her; then his app is gone
			await expect
				.poll(() => missingOnRelay(page, annasBook), { timeout: RELAY_WAIT, message: "Nico's card in Anna's book on the relay" })
				.toEqual([]);
			await page.goto('about:blank');
		});

		await test.step('Anna opens her app: it says so, and My business card leads to the designs', async () => {
			const { page } = anna;
			await page.goto(process.env.PAGE_URL);
			await page.getByRole('button', { name: 'Unlock with passkey' }).click();
			await expect(
				page.getByText('Nico Macher made business card designs for you. They wait on My business card.')
			).toBeVisible({ timeout: DESIGNS_WAIT });
			const offer = (await cardOf(anna, nico.did)).designs;
			expect(offer).toMatchObject({ name: 'Harp cards', count: 1 });
			expect(offer.k).toMatch(/^[A-Za-z0-9_-]{22}$/);
			await page.getByRole('link', { name: 'My business card' }).click();
			const offered = page.getByTestId('designs-offered');
			await expect(offered).toContainText('Nico Macher made business card designs for you.');
			// his page says so too, with the name of the set
			await openContact(page, people.nico.last);
			await expect(page.getByTestId('contact-designs')).toContainText(
				'Nico made business card designs for you: “Harp cards”.'
			);
			await page.getByTestId('contact-designs').getByRole('link', { name: 'Look at them' }).click();
			const set = page.getByTestId('design-set');
			await expect(set.getByRole('heading', { level: 2 })).toHaveText(
				'Designs for your business card: Harp cards',
				{ timeout: DESIGNS_WAIT }
			);
			const designs = set.getByTestId('design-set-design');
			await expect(designs).toHaveCount(1, { timeout: DESIGNS_WAIT });
			// he is her contact: the page names him
			await expect(set.getByTestId('design-set-from')).toContainText('Nico Macher');
			const svg = await svgOf(designs.nth(0).getByTestId('design-set-card'));
			expect(svg).toContain(STRINGS);
			expect(svg).toContain('Anna Saite');
			expect(svg).not.toContain('Macher');
		});

		await test.step('she takes it; looked at, the line on My business card is gone, his page keeps its own', async () => {
			const { page } = anna;
			const design = page.getByTestId('design-set-design').nth(0);
			await useDesign(design, 'design-set', { where: 'My main business card' });
			await expect(design.getByTestId('design-set-taken')).toContainText(
				'Your main business card has this design now.'
			);
			await design.getByRole('link', { name: 'Show my business cards' }).click();
			await expect.poll(async () => svgOf(page.getByTestId('my-business-card'))).toContain(STRINGS);
			await expect(page.getByTestId('designs-offered')).toHaveCount(0);
			await openContact(page, people.nico.last);
			await expect(page.getByTestId('contact-designs')).toBeVisible();
			// what she made of it is hers: she offered him nothing
			await expect(page.getByTestId('contact-designs-sent')).toHaveCount(0);
		});

		await test.step('Nico takes the designs back: his card in her book says nothing of them any more', async () => {
			const { page } = nico;
			await page.goto(process.env.PAGE_URL);
			await page.getByRole('button', { name: 'Unlock with passkey' }).click();
			await openContact(page, people.anna.last);
			await page.getByTestId('contact-designs-withdraw').click();
			await expect(page.getByTestId('contact-designs-sent')).toHaveCount(0);
			await expect
				.poll(async () => (await cardOf(anna, nico.did))?.designs, { timeout: 120000, message: "the offer on Nico's card in Anna's book" })
				.toBeUndefined();
			await expect(anna.page.getByTestId('contact-designs')).toHaveCount(0);
			// her card keeps the design she took
			expect((await ownCard(anna)).template.variants[0]).toContain(STRINGS);
		});
	} finally {
		await nico.close();
		await anna.close();
	}
});

test('designs for somebody else: shared by a link, shown with her own card, taken as business cards', async ({
	browser
}) => {
	test.setTimeout(600000);
	const nico = await newPerson(browser, people.nico);
	const anna = await newPerson(browser, people.anna);
	let bea;
	try {
		let link;
		await test.step('Nico has two designs of his own: on his main card and on another business card', async () => {
			const { page } = nico;
			// My business card offers Edit alone (#324): sharing is on the page Designs
			await page.getByRole('link', { name: 'My business card' }).click();
			await expect(page.getByTestId('my-card-edit')).toBeVisible();
			await expect(page.getByTestId('share-designs-open')).toHaveCount(0);
			await editMyCard(page);
			await formTab(page, 'design');
			await page
				.getByTestId('card-design-import-file')
				.setInputFiles('docs/templates/harp-saiten.svg');
			await expect(
				page.getByTestId('card-design').getByRole('radio', { name: /Your own design/ })
			).toBeChecked();
			await formTab(page, 'cards');
			await page.getByTestId('add-business-card').click();
			await page.locator('#business-card-0-name').fill('Concert');
			await page
				.getByTestId('business-card-0-design-import-file')
				.setInputFiles('docs/templates/harp-konzertsaal.svg');
			await expect(
				page.getByTestId('business-card-0-design').getByRole('radio', { name: /Your own design/ })
			).toBeChecked();
			await page.getByRole('button', { name: 'Update' }).click();
			await expect.poll(async () => svgOf(page.getByTestId('my-business-card'))).toContain(STRINGS);
		});

		await test.step('Share designs: a name for the set and for each design, and a link', async () => {
			const { page } = nico;
			await openDesigns(page);
			await page.getByTestId('design-collection-share').click();
			const dialog = page.getByRole('dialog', { name: 'Share your designs' });
			await expect(dialog.getByTestId('share-designs-design')).toHaveCount(2);
			await dialog.getByLabel('Name of the collection (optional)').fill('Harp cards');
			const names = dialog.getByLabel('Name of this design');
			await expect(names.nth(1)).toHaveValue('Concert');
			await names.nth(0).fill('Strings');
			await names.nth(1).fill('Concert hall');
			await dialog.getByTestId('share-designs-create').click();
			await expect(dialog.getByTestId('share-designs-link')).toHaveValue(
				/#\/designs\?k=[A-Za-z0-9_-]{22}$/,
				{ timeout: 60000 }
			);
			link = await dialog.getByTestId('share-designs-link').inputValue();
			// the link names a mailbox and nothing else: nobody's DID, no token of an invitation
			expect(link).not.toMatch(/did:key|onBoardingToken|peer=/);
			expect(nico.saw('left 2 designs in the mailbox of their link')).toBe(true);
			await expect(dialog.getByTestId('share-designs-held')).toHaveText(
				'A relay keeps the designs: the link works while this device is offline.',
				{ timeout: RELAY_WAIT }
			);
			await dialog.getByTestId('share-designs-done').click();
			await expect(dialog).toBeHidden();
			// his app is gone
			await page.goto('about:blank');
		});

		await test.step('Anna opens the link: each design with her own card, nothing of his', async () => {
			const { page } = anna;
			await page.goto(link);
			const set = page.getByTestId('design-set');
			await expect(set.getByRole('heading', { level: 2 })).toHaveText(
				'Designs for your business card: Harp cards',
				{ timeout: DESIGNS_WAIT }
			);
			const designs = set.getByTestId('design-set-design');
			await expect(designs).toHaveCount(2, { timeout: DESIGNS_WAIT });
			await expect(designs.getByRole('heading', { level: 3 })).toHaveText([
				'Strings',
				'Concert hall'
			]);
			// he is no contact of hers: she is told what looking shares
			await expect(set.getByTestId('design-set-from')).toHaveText(
				'Somebody who has this link made them. Nothing of yours is shared by looking at them.'
			);
			await expect(set.getByTestId('design-set-room')).toHaveText(
				'Your card has room for 5 more business cards.'
			);
			const first = await svgOf(designs.nth(0).getByTestId('design-set-card'));
			const second = await svgOf(designs.nth(1).getByTestId('design-set-card'));
			expect(first).toContain(STRINGS);
			expect(second).toContain(HALL);
			for (const svg of [first, second]) {
				expect(svg).toContain('Anna Saite');
				expect(svg).not.toContain('Nico');
				expect(svg).not.toContain('Macher');
			}
			// nothing is on her card yet
			const before = await ownCard(anna);
			expect(before.businessCards).toBeUndefined();
			expect(before.template?.variants).toBeUndefined();
			expect(anna.saw('read the 2 designs of the link from its mailbox')).toBe(true);
		});

		await test.step('she takes one as a new business card, under a name of her choice', async () => {
			const { page } = anna;
			const design = page.getByTestId('design-set-design').nth(0);
			// one button; where it goes is asked after the tap, a new business card first, its name filled in
			await expect(design.getByTestId('design-set-name')).toHaveCount(0);
			await design.getByTestId('design-set-take').click();
			const dialog = page.getByTestId('design-set-take-dialog');
			await expect(dialog.getByRole('heading', { name: 'Use “Strings”' })).toBeVisible();
			await expect(dialog.getByRole('radio', { name: 'A new business card' })).toBeChecked();
			await expect(dialog.getByTestId('design-set-name')).toHaveValue('Strings');
			expect(await svgOf(dialog.getByTestId('design-set-preview'))).toContain('Anna Saite');
			await dialog.getByTestId('design-set-name').fill('Harp, strings');
			await dialog.getByRole('button', { name: 'Use it', exact: true }).click();
			await expect(dialog).toBeHidden();
			await expect(design.getByTestId('design-set-taken')).toContainText(
				'Added as the business card “Harp, strings”.'
			);
			// asked at once what it is for; she keeps it for later
			await design.getByTestId('design-set-ask-main').getByRole('button', { name: 'Keep it as another card' }).click();
			await expect(design.getByTestId('design-set-answered')).toHaveText(
				'“Harp, strings” stays another business card. On a contact’s page you choose which business card they get.'
			);
			await expect(page.getByTestId('design-set-room')).toHaveText(
				'Your card has room for 4 more business cards.'
			);
			const card = await ownCard(anna);
			expect(card.businessCards).toHaveLength(1);
			expect(card.businessCards[0]).toMatchObject({ id: 'harp-strings', name: 'Harp, strings' });
			expect(card.businessCards[0].template.variants[0]).toContain(STRINGS);
			// her main card is as it was
			expect(card.template?.variants).toBeUndefined();
			expect(card).toMatchObject({ firstName: 'Anna', lastName: 'Saite' });
		});

		await test.step('and the other for her main business card', async () => {
			const { page } = anna;
			const design = page.getByTestId('design-set-design').nth(1);
			await design.getByTestId('design-set-take').click();
			const dialog = page.getByTestId('design-set-take-dialog');
			// the business card she has is offered too
			await expect(dialog.getByRole('radio')).toHaveCount(3);
			await expect(dialog.getByRole('radio', { name: 'Harp, strings' })).toBeVisible();
			await dialog.getByText('My main business card', { exact: true }).click();
			await expect(dialog.getByTestId('design-set-name')).toHaveCount(0);
			await dialog.getByRole('button', { name: 'Use it', exact: true }).click();
			await expect(dialog).toBeHidden();
			await expect(design.getByTestId('design-set-taken')).toContainText(
				'Your main business card has this design now.'
			);
			await design.getByRole('link', { name: 'Show my business cards' }).click();
			await expect.poll(async () => svgOf(page.getByTestId('my-business-card'))).toContain(HALL);
			await expect(page.getByTestId('my-other-cards')).toHaveText(
				'Other business cards: Harp, strings'
			);
			expect(await svgOf(page.getByTestId('my-other-business-card'))).toContain(STRINGS);
			await expect(page.getByTestId('designs-waiting')).toHaveCount(0);
			// designs taken from somebody are hers now: she can hand them on, from the page Designs
			await openDesigns(page);
			await expect(page.getByTestId('design-collection-share')).toBeVisible();
		});

		await test.step('somebody without an address book: the passkey and the card first, then the designs wait', async () => {
			bea = await newBrowser(browser);
			const { page } = bea;
			await page.goto(link);
			bea.did = await createAddressBook(page, people.bea.first);
			await expect(page.getByTestId('card-why')).toBeVisible();
			await addCard(page, people.bea);
			const waiting = page.getByTestId('designs-waiting');
			await expect(waiting).toContainText('Designs somebody made for you are waiting.');
			await waiting.getByRole('link', { name: 'Look at them' }).click();
			const designs = page.getByTestId('design-set-design');
			await expect(designs).toHaveCount(2, { timeout: DESIGNS_WAIT });
			expect(await svgOf(designs.nth(0).getByTestId('design-set-card'))).toContain('Bea Neuling');
			// seen: My business card no longer says that they wait
			await page.getByRole('link', { name: 'deContact' }).click();
			await page.getByRole('link', { name: 'My business card' }).click();
			await expect(page.getByTestId('my-card')).toBeVisible();
			await expect(page.getByTestId('designs-waiting')).toHaveCount(0);
		});

		await test.step('a link that is not complete says so', async () => {
			const { page } = anna;
			await page.goto(`${link.slice(0, -3)}`);
			await expect(page.getByTestId('design-set-bad-link')).toHaveText(
				'This link is not complete. Ask for it again.'
			);
		});
	} finally {
		await nico.close();
		await anna.close();
		await bea?.close();
	}
});

/** the card of `did` in this person's book: their card, not the record of their book */
const contactCardOf = (person, did) =>
	person.page.evaluate(
		async (did) => (await window.mydb.all()).map((it) => it.value).find((it) => it._id.startsWith('contact:') && it.owner === did),
		did
	);

test('a design from a contact, taken as a new business card: asked at once, given to her only, she sees it', async ({
	browser
}) => {
	test.setTimeout(600000);
	const alice = await newPerson(browser, people.alice);
	const bob = await newPerson(browser, people.bob);
	try {
		await exchangeCards(alice, bob);

		await test.step('Alice sends Bob a design of hers', async () => {
			const { page } = alice;
			await editMyCard(page);
			await formTab(page, 'design');
			await page.getByTestId('card-design-import-file').setInputFiles('docs/templates/harp-saiten.svg');
			await page.getByRole('button', { name: 'Update' }).click();
			await expect.poll(async () => svgOf(page.getByTestId('my-business-card'))).toContain(STRINGS);
			await openContact(page, people.bob.last);
			await page.getByTestId('contact-send-designs').click();
			const dialog = page.getByRole('dialog', { name: 'Share your designs' });
			await dialog.getByLabel('Name of this design').fill('Strings');
			await dialog.getByRole('button', { name: 'Send to Bob Stromwerk' }).click();
			await expect(dialog.getByTestId('share-designs-sent')).toBeVisible({ timeout: 60000 });
			await dialog.getByTestId('share-designs-done').click();
		});

		let his;
		await test.step('Bob takes it as a new business card; asked at once, he gives it to Alice only', async () => {
			const { page } = bob;
			await expect
				.poll(async () => (await contactCardOf(bob, alice.did))?.designs?.count, { timeout: DESIGNS_WAIT, message: "the offer on Alice's card in Bob's book" })
				.toBe(1);
			await openContact(page, people.alice.last);
			await page.getByTestId('contact-designs').getByRole('link', { name: 'Look at them' }).click();
			const design = page.getByTestId('design-set-design');
			await expect(design).toHaveCount(1, { timeout: DESIGNS_WAIT });
			await useDesign(design, 'design-set');
			await expect(design.getByTestId('design-set-taken')).toContainText('Added as the business card “Strings”.');
			const ask = design.getByTestId('design-set-ask-main');
			await expect(ask).toContainText(
				'Make “Strings” your main business card, or give it to Alice Wolkenfabrik only?'
			);
			await expect(ask.getByRole('button')).toHaveText([
				'Make it my main card',
				'Only for Alice Wolkenfabrik',
				'Keep it as another card'
			]);
			await ask.getByRole('button', { name: 'Only for Alice Wolkenfabrik' }).click();
			await expect(design.getByTestId('design-set-answered')).toHaveText(
				'Alice Wolkenfabrik gets “Strings” from now on. Everybody else keeps your main card.'
			);
			// his main card is as it was; the design is another business card of his
			const card = await ownCard(bob);
			his = card;
			expect(card.template).toBeUndefined();
			expect(card.businessCards).toEqual([expect.objectContaining({ id: 'strings', name: 'Strings' })]);
			// his page of her names the business card she gets
			await design.getByRole('link', { name: 'Show my business cards' }).click();
			await openContact(page, people.alice.last);
			await expect(
				page.getByTestId('contact-business-card-choice').getByLabel('Business card they get').locator('option:checked')
			).toHaveText('Strings');
		});

		await test.step('Alice sees his card in her design, and that it changed', async () => {
			const { page } = alice;
			await expect
				.poll(async () => (await contactCardOf(alice, bob.did))?.template?.variants?.[0] ?? '', {
					timeout: 120000,
					message: "Bob's card in Alice's book"
				})
				.toContain(STRINGS);
			const hers = await contactCardOf(alice, bob.did);
			expect(hers).not.toHaveProperty('businessCards');
			expect(hers).toMatchObject({ firstName: 'Bob', lastName: 'Stromwerk' });
			// his card did not change when he chose it for her, the one she gets did: her app says so
			expect(hers.updatedAt).toBeGreaterThan(his.updatedAt);
			await openContact(page, people.bob.last);
			await showCard(page);
			await expect
				.poll(async () => svgOf(page.getByTestId('contact-business-card-image')), { timeout: 30000 })
				.toContain(STRINGS);
			expect(await svgOf(page.getByTestId('contact-business-card-image'))).toContain('Bob Stromwerk');
		});
	} finally {
		await alice.close();
		await bob.close();
	}
});

test("one of the app's designs, recommended by a link: only its id goes along, she takes it", async ({ browser }) => {
	test.setTimeout(480000);
	const nico = await newPerson(browser, people.nico);
	const anna = await newPerson(browser, people.anna);
	try {
		let link;
		await test.step('Nico, without a design of his own, ticks the Christmas robin and gets a link', async () => {
			const { page } = nico;
			await openDesigns(page);
			await page.getByTestId('design-collection-share').click();
			const dialog = page.getByRole('dialog', { name: 'Share your designs' });
			const app = dialog.getByTestId('share-designs-app');
			await expect(app).toHaveAttribute('open', '');
			await expect(app).toContainText('Every deContact has them: only which one goes along.');
			// each shown with his own card, standing still
			expect(await svgOf(app.getByTestId('share-designs-app-card-christmas-robin'))).toContain('Nico Macher');
			await app.getByText('Recommend “Christmas robin”', { exact: true }).click();
			await expect(app.getByLabel('Name of this design')).toHaveValue('Christmas robin');
			await dialog.getByLabel('Name of the collection (optional)').fill('Christmas');
			await page.screenshot({ path: test.info().outputPath('recommend.png') });
			await dialog.getByTestId('share-designs-create').click();
			await expect(dialog.getByTestId('share-designs-link')).toHaveValue(/#\/designs\?k=[A-Za-z0-9_-]{22}$/, { timeout: 60000 });
			link = await dialog.getByTestId('share-designs-link').inputValue();
			expect(nico.saw('left 1 designs in the mailbox of their link')).toBe(true);
			await expect(dialog.getByTestId('share-designs-held')).toHaveText(
				'A relay keeps the designs: the link works while this device is offline.',
				{ timeout: RELAY_WAIT }
			);
			await dialog.getByTestId('share-designs-done').click();
			// his own card is as it was
			expect((await ownCard(nico)).template).toBeUndefined();
		});

		await test.step('Anna opens the link: the robin with her own card; she takes it for her main card', async () => {
			const { page } = anna;
			await page.goto(link);
			const set = page.getByTestId('design-set');
			await expect(set.getByRole('heading', { level: 2 })).toHaveText('Designs for your business card: Christmas', { timeout: DESIGNS_WAIT });
			const design = set.getByTestId('design-set-design');
			await expect(design).toHaveCount(1, { timeout: DESIGNS_WAIT });
			await expect(design.getByRole('heading', { level: 3 })).toHaveText('Christmas robin');
			const svg = await svgOf(design.getByTestId('design-set-card'));
			expect(svg).toContain('Anna Saite');
			expect(svg).not.toContain('Macher');
			await page.screenshot({ path: test.info().outputPath('received.png') });
			await useDesign(design, 'design-set');
			await expect(design.getByTestId('design-set-taken')).toContainText('Added as the business card “Christmas robin”.');
			// asked at once: Nico is no contact of hers, so the main card or kept
			const ask = design.getByTestId('design-set-ask-main');
			await expect(ask).toContainText('Make “Christmas robin” your main business card?');
			await expect(ask.getByRole('button')).toHaveText(['Make it my main card', 'Keep it as another card']);
			await ask.getByRole('button', { name: 'Make it my main card' }).click();
			await expect(design.getByTestId('design-set-answered')).toHaveText(
				'“Christmas robin” is your main business card now. The former one stays as another business card.'
			);
			const card = await ownCard(anna);
			expect(card.template).toEqual({ v: 1, builtin: 'christmas-robin' });
			// the former main card keeps the app's default design by name
			expect(card.businessCards).toEqual([expect.objectContaining({ template: { v: 1, builtin: 'classic' } })]);
			await design.getByRole('link', { name: 'Show my business cards' }).click();
			await expect.poll(async () => svgOf(page.getByTestId('my-business-card'))).toContain('@keyframes tilt');
		});
	} finally {
		await nico.close();
		await anna.close();
	}
});
