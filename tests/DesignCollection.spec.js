import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { test, expect } from './helpers/policy.js';
import { editMyCard, exchangeCards, formTab, newPerson, openContact, showCard, openDesigns, importOwnDesign } from './helpers/passkeys.js';

// Business card designs as a collection on IPFS (#240, src/lib/card/design-collection.js).
// 1. Alice imports a design of her own and publishes it as a public collection: "Share designs",
//    For "Everybody: a public collection". She gets a link with the collection's CID; the files
//    lie in her browser's blockstore, from where bitswap hands them out.
//    The page of collections lists it then, by its name, under her published ones.
// 2. Bob enters the CID on the page Designs (the form's Design tab, its last entry). His app fetches the
//    collection and the design with its own Helia, from Alice's browser over bitswap: no HTTP
//    gateway, no request with /ipfs/ in it. He sees the design with his own card, nothing of
//    Alice's, and takes it for his main card. The collection is kept as opened on his own card
//    (card/opened-collections.js) and listed when he comes back to the page.
// 3. Carol, Bob's contact, sees his card in that design, and nothing of what he opened. Bob
//    takes the collection off his list.
// 4. A collection of the test's making (tests put it into Alice's blockstore): a design the
//    cleaner changes is shown, cleaned; one over the size limit and one that is no design are
//    refused, each with its reason.
// 5. The app's own Christmas collection: every app holds it, so it opens at once, seven designs
//    with Bob's card, and he takes one as a new business card.
// 7. A collection from files: Erin adds seven SVG files in "Share designs", one of them with a
//    file that is no design, and publishes them as one collection. None of them is laid on a
//    business card: her card keeps the design it had, and names the collection of seven.
// 6. The relay keeps a collection: Alice's card names it and its design (`collections`, sealed;
//    card/published-collections.js), her book names their CIDs beside the seal (`mediaIds`),
//    orbitdb-relay pins them, and Dave, who never met her, opens the collection while her app
//    is gone.

const WAIT = 120000;
const relayHttp = `http://127.0.0.1:${process.env.E2E_RELAY_HTTP_PORT || '29300'}`;
/** as long as the app keeps handing its book to the relays (p2p-operations.js RELAY_ROUNDS) */
const RELAY_WAIT = 150000;
const people = {
	alice: { first: 'Alice', last: 'Gestalter', city: 'Musterstadt' },
	bob: { first: 'Bob', last: 'Nimmt', city: 'Beispielstadt' },
	carol: { first: 'Carol', last: 'Schaut', city: 'Musterdorf' },
	dave: { first: 'Dave', last: 'Später', city: 'Beispieldorf' }
};
// a colour only this design has (docs/templates)
const STRINGS = '#E8D9B0';
const svgOf = async (image) => decodeURIComponent((await image.getAttribute('src')) ?? '');
const ownCard = (person) =>
	person.page.evaluate(
		async (did) =>
			(await window.mydb.all())
				.map((it) => it.value)
				.find((it) => it.owner === did && it.own === true),
		person.did
	);
const svg = (colour, more = '') =>
	`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 340 200"><rect width="340" height="200" fill="${colour}"/><text x="20" y="40" id="dc-fn">Name</text>${more}</svg>`;

/** the requests of a page that would fetch IPFS content over HTTP */
function watchGateways(page) {
	const seen = [];
	page.on('request', (request) => {
		if (/\/ipfs\/|ipfs\.io|dweb\.link|w3s\.link|trustless-gateway/.test(request.url()))
			seen.push(request.url());
	});
	return seen;
}

test('a collection on IPFS: Alice publishes it, Bob enters its CID and takes a design, Carol sees it on his card', async ({
	browser
}) => {
	test.setTimeout(600000);
	const alice = await newPerson(browser, people.alice);
	const bob = await newPerson(browser, people.bob);
	const carol = await newPerson(browser, people.carol);
	const gateways = watchGateways(bob.page);
	try {
		await exchangeCards(bob, carol);
		let link;
		let cid;

		await test.step('Alice publishes a design of her own as a public collection', async () => {
			const { page } = alice;
			await page.getByRole('link', { name: 'My business card' }).click();
			await editMyCard(page);
			await formTab(page, 'design');
			await importOwnDesign(page, 'card-design', 'docs/templates/harp-saiten.svg', 'Harp Saiten');
			await page.getByRole('button', { name: 'Update' }).click();
			await expect.poll(async () => svgOf(page.getByTestId('my-business-card'))).toContain(STRINGS);

			// the page Designs says how a collection of one's own comes about, and opens Share
			// designs, which asks for whom
			await openDesigns(page);
			const publish = page.getByTestId('design-collection-publish');
			await expect(
				publish.getByRole('heading', { name: 'Publish a collection of your own' })
			).toBeVisible();
			await expect(publish.locator('li')).toHaveCount(3);
			await expect(publish).toContainText('“Import your own designs (SVG)”');
			await expect(publish).toContainText('Send the link, by messenger or email');
			await publish.getByTestId('design-collection-share').click();
			const dialog = page.getByRole('dialog', { name: 'Share your designs' });
			const to = dialog.getByTestId('share-designs-to');
			await expect(to.locator('option')).toHaveText([
				'Anybody with the link',
				'Everybody: a public collection'
			]);
			await to.selectOption('public');
			await expect(dialog).toContainText(
				'A collection on IPFS: anybody who has its link or CID sees the designs, and it cannot be taken back.'
			);
			await dialog.getByLabel('Name of the collection (optional)').fill('Harp cards');
			await dialog.getByLabel('Name of this design').fill('Strings');
			await dialog.getByRole('button', { name: 'Publish collection' }).click();
			await expect(dialog.getByTestId('share-designs-link')).toHaveValue(
				/#\/collection\?cid=bagaaiera[a-z2-7]+$/,
				{ timeout: 30000 }
			);
			link = await dialog.getByTestId('share-designs-link').inputValue();
			cid = link.split('cid=')[1];
			await expect(dialog.getByTestId('share-designs-cid')).toHaveText(`CID: ${cid}`);
			// the link names the collection and nothing else
			expect(link).not.toMatch(/did:key|onBoardingToken|peer=|k=/);
			expect(alice.saw(`put the design collection ${cid} with 1 designs into our blockstore`)).toBe(
				true
			);
			await dialog.getByTestId('share-designs-done').click();
			// listed on the page of collections, by its name, from her card
			const mine = page.getByTestId('design-collection-mine');
			await expect(mine.getByRole('link', { name: 'Harp cards' })).toHaveAttribute(
				'href',
				`#/collection?cid=${cid}`,
				{ timeout: 30000 }
			);
			await expect(mine).toContainText('published on');
		});

		await test.step('Bob enters the CID: the design with his own card, from Alice over bitswap', async () => {
			const { page } = bob;
			await openDesigns(page);
			const view = page.getByTestId('design-collection');
			// the CID field is folded under Details (#324 step 5)
			await expect(view.getByTestId('design-collection-cid')).toBeHidden();
			await view.getByTestId('designs-details').locator('summary').click();
			await view.getByTestId('design-collection-cid').fill('not a cid');
			await view.getByTestId('design-collection-open').click();
			await expect(view).toContainText('This is not the CID of a collection, nor a link with one.');
			// a link pasted anywhere on the page, but into a field, opens its collection
			await view.getByTestId('design-collection-cid').fill('');
			await view.getByRole('heading', { level: 2 }).click();
			await page.evaluate((text) => {
				const data = new DataTransfer();
				data.setData('text/plain', text);
				document.body.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true }));
			}, link);
			await expect(view.getByRole('heading', { level: 2 })).toHaveText('Designs: Harp cards', {
				timeout: WAIT
			});
			const designs = view.getByTestId('design-collection-design');
			await expect(designs).toHaveCount(1, { timeout: WAIT });
			await expect(designs.getByRole('heading', { level: 3 })).toHaveText('Strings');
			const shown = await svgOf(designs.nth(0).getByTestId('design-collection-card'));
			expect(shown).toContain(STRINGS);
			expect(shown).toContain('Bob Nimmt');
			expect(shown).not.toContain('Gestalter');
			await expect(view.getByTestId('design-collection-link')).toHaveValue(link);
			// nothing on his card until he takes it
			expect((await ownCard(bob)).template?.variants).toBeUndefined();
			await designs
				.nth(0)
				.getByTestId('design-collection-where')
				.selectOption({ label: 'My main business card' });
			await designs.nth(0).getByTestId('design-collection-take').click();
			await expect(designs.nth(0).getByTestId('design-collection-taken')).toContainText(
				'Your main business card has this design now.'
			);
			expect((await ownCard(bob)).template.variants[0]).toContain(STRINGS);
			expect(gateways).toEqual([]);

			// kept as opened on his own card, and listed when he comes back to the page
			expect((await ownCard(bob)).openedCollections).toEqual([
				{ cid, name: 'Harp cards', at: expect.any(Number) }
			]);
			await view.getByRole('link', { name: 'Open another collection' }).click();
			const opened = view.getByTestId('design-collection-opened');
			await expect(opened.getByRole('link', { name: 'Harp cards' })).toHaveAttribute(
				'href',
				`#/collection?cid=${cid}`
			);
			await expect(view).toContainText('This list is for you alone');
			await expect(view.getByTestId('design-collection-mine')).toHaveCount(0);
		});

		await test.step('Carol sees Bob’s card in the design he took', async () => {
			const { page } = carol;
			// his card in her book first, then on his page as a business card
			await expect
				.poll(
					async () =>
						page.evaluate(
							async (did) =>
								(await window.mydb.all())
									.map((it) => it.value)
									.find((it) => it.owner === did && !it.own && !it.subscriber)?.template
									?.variants?.[0] ?? '',
							bob.did
						),
					{ timeout: WAIT, message: "Bob's card in Carol's book" }
				)
				.toContain(STRINGS);
			await openContact(page, people.bob.last);
			await showCard(page);
			await expect
				.poll(async () => svgOf(page.getByTestId('contact-business-card-image')), {
					timeout: WAIT,
					message: "Bob's card on Carol's page of him"
				})
				.toContain(STRINGS);
			expect(await svgOf(page.getByTestId('contact-business-card-image'))).toContain('Bob Nimmt');
			// what Bob opened is his alone: his card in her book does not say
			const hisCard = await page.evaluate(
				async (did) =>
					(await window.mydb.all())
						.map((it) => it.value)
						.find((it) => it.owner === did && !it.own && !it.subscriber),
				bob.did
			);
			expect(hisCard).not.toHaveProperty('openedCollections');
		});

		await test.step('Bob takes the collection off his list', async () => {
			const view = bob.page.getByTestId('design-collection');
			await view.getByRole('button', { name: 'Take “Harp cards” off the list' }).click();
			await expect(view.getByTestId('design-collection-opened')).toHaveCount(0);
			expect(await ownCard(bob)).not.toHaveProperty('openedCollections');
		});

		await test.step('a collection with a design the cleaner changes, one too large and one that is no design: shown, refused, refused', async () => {
			const put = (value) =>
				alice.page.evaluate(
					(text) => window.__decontactE2E.putJsonBlock(text),
					JSON.stringify(value)
				);
			const cleaned = await put({
				v: 1,
				kind: 'design',
				name: 'Cleaned',
				variants: [svg('#B0C4DE', '<script>alert(1)</script>')]
			});
			const large = await put({
				v: 1,
				kind: 'design',
				name: 'Large',
				variants: [svg('#FFD700', `<path d="${'M1 1 '.repeat(40000)}"/>`)]
			});
			const none = await put({ v: 1, kind: 'note', name: 'None', text: 'no design' });
			const collection = await put({
				v: 1,
				kind: 'collection',
				name: 'Mixed',
				designs: [
					{ cid: cleaned, name: 'Cleaned' },
					{ cid: large, name: 'Large' },
					{ cid: none, name: 'None' }
				]
			});
			const { page } = bob;
			await page.goto(`${process.env.PAGE_URL}#/collection?cid=${collection}`);
			const view = page.getByTestId('design-collection');
			await expect(view.getByRole('heading', { level: 2 })).toHaveText('Designs: Mixed', {
				timeout: WAIT
			});
			await expect(view.getByTestId('design-collection-refused').locator('li')).toHaveText(
				[
					'“Large” is not shown: it is larger than a design may be.',
					'“None” is not shown: it is no business card design.'
				],
				{ timeout: WAIT }
			);
			const designs = view.getByTestId('design-collection-design');
			await expect(designs).toHaveCount(1);
			const shown = await svgOf(designs.nth(0).getByTestId('design-collection-card'));
			expect(shown).toContain('#B0C4DE');
			expect(shown).not.toContain('<script');
			expect(gateways).toEqual([]);
		});
	} finally {
		await alice.close();
		await bob.close();
		await carol.close();
	}
});

test('the app’s Christmas collection: every app holds it, seven designs with one’s own card', async ({
	browser
}) => {
	test.setTimeout(300000);
	const bob = await newPerson(browser, people.bob);
	try {
		const { page } = bob;
		await openDesigns(page);
		await page.getByTestId('design-collection-christmas').click();
		const view = page.getByTestId('design-collection');
		await expect(view.getByRole('heading', { level: 2 })).toHaveText('Designs: Christmas', {
			timeout: 30000
		});
		const designs = view.getByTestId('design-collection-design');
		await expect(designs).toHaveCount(7, { timeout: 30000 });
		await expect(designs.getByRole('heading', { level: 3 })).toHaveText([
			'Christmas pyramid',
			'Christmas nativity scene',
			'Christmas robin',
			'Christmas pipers',
			'Christmas santons',
			'Three Kings',
			'Koliada'
		]);
		expect(await svgOf(designs.nth(2).getByTestId('design-collection-card'))).toContain(
			'Bob Nimmt'
		);
		const robin = designs.nth(2);
		await robin.getByTestId('design-collection-name').fill('Christmas');
		await robin.getByTestId('design-collection-take').click();
		await expect(robin.getByTestId('design-collection-taken')).toContainText(
			'Added as the business card “Christmas”.'
		);
		const card = await ownCard(bob);
		expect(card.businessCards).toHaveLength(1);
		expect(card.businessCards[0].name).toBe('Christmas');
		// taken as a design of his own: its card, without cover and melody for now
		expect(card.businessCards[0].template.variants[0]).toContain('@keyframes');
		// the app's own collection is listed anyway: not kept as opened
		expect(card).not.toHaveProperty('openedCollections');
		await view.getByRole('link', { name: 'Open another collection' }).click();
		await expect(view.getByTestId('design-collection-christmas')).toBeVisible();
		await expect(view.getByTestId('design-collection-opened')).toHaveCount(0);
	} finally {
		await bob.close();
	}
});

test('the relay keeps a collection: named on the card, pinned by the mediaIds, opened while its maker is offline', async ({
	browser
}) => {
	test.setTimeout(600000);
	const alice = await newPerson(browser, { ...people.alice, last: 'Hinterlegt' });
	let dave;
	try {
		let cid;
		let designCid;
		await test.step('Alice publishes a collection: her card names it and its design, her book their CIDs beside the seal', async () => {
			const { page } = alice;
			await page.getByRole('link', { name: 'My business card' }).click();
			await editMyCard(page);
			await formTab(page, 'design');
			await importOwnDesign(page, 'card-design', 'docs/templates/harp-saiten.svg', 'Harp Saiten');
			await page.getByRole('button', { name: 'Update' }).click();
			await expect.poll(async () => svgOf(page.getByTestId('my-business-card'))).toContain(STRINGS);
			await openDesigns(page);
			await page.getByTestId('design-collection-share').click();
			const dialog = page.getByRole('dialog', { name: 'Share your designs' });
			await dialog
				.getByTestId('share-designs-to')
				.selectOption({ label: 'Everybody: a public collection' });
			await dialog.getByLabel('Name of the collection (optional)').fill('Kept cards');
			await dialog.getByRole('button', { name: 'Publish collection' }).click();
			await expect(dialog.getByTestId('share-designs-link')).toHaveValue(
				/#\/collection\?cid=bagaaiera[a-z2-7]+$/,
				{ timeout: 30000 }
			);
			cid = (await dialog.getByTestId('share-designs-link').inputValue()).split('cid=')[1];
			await dialog.getByTestId('share-designs-done').click();
			await expect
				.poll(async () => (await ownCard(alice))?.collections?.[0]?.cid, {
					message: 'the collection on her card'
				})
				.toBe(cid);
			const [named] = (await ownCard(alice)).collections;
			expect(named.designs).toEqual([expect.stringMatching(/^bagaaiera/)]);
			designCid = named.designs[0];
			// as her book stores it: the CIDs beside the seal, and nothing else of the collection
			const stored = await page.evaluate(async (did) => {
				const all = await window.mydb.raw.all();
				const own = (await window.mydb.all()).find(
					(record) => record.value.owner === did && record.value.own
				);
				return all.find((record) => record.key === own.key).value;
			}, alice.did);
			expect(Object.keys(stored).sort()).toEqual(['_id', 'mediaIds', 'sealed']);
			expect(stored.mediaIds).toEqual([cid, designCid]);
			expect(JSON.stringify(stored)).not.toContain('Kept cards');
		});

		await test.step('the relay pins the collection and its design', async () => {
			await expect
				.poll(() => alice.saw('a relay holds our address book'), {
					timeout: RELAY_WAIT,
					message: "Alice's book on the relay"
				})
				.toBe(true);
			// what the relay pinned (its /ipfs/ serves UnixFS files, not a single json block)
			await expect
				.poll(
					async () =>
						(
							await fetch(`${relayHttp}/pinning/stats`)
								.then((response) => response.json())
								.catch(() => undefined)
						)?.pinnedMediaCids ?? [],
					{ timeout: RELAY_WAIT, message: 'the relay pinned the collection and its design' }
				)
				.toEqual(expect.arrayContaining([cid, designCid]));
			await alice.page.goto('about:blank');
		});

		await test.step("Alice's app is gone: Dave enters the CID and sees the design, from the relay over bitswap", async () => {
			dave = await newPerson(browser, people.dave);
			const gateways = watchGateways(dave.page);
			const { page } = dave;
			await page.goto(`${process.env.PAGE_URL}#/collection?cid=${cid}`);
			const view = page.getByTestId('design-collection');
			await expect(view.getByRole('heading', { level: 2 })).toHaveText('Designs: Kept cards', {
				timeout: WAIT
			});
			const designs = view.getByTestId('design-collection-design');
			await expect(designs).toHaveCount(1, { timeout: WAIT });
			const shown = await svgOf(designs.nth(0).getByTestId('design-collection-card'));
			expect(shown).toContain(STRINGS);
			expect(shown).toContain('Dave Später');
			expect(gateways).toEqual([]);
		});
	} finally {
		await Promise.all([alice.close(), dave?.close()]);
	}
});

test('a collection from files: seven SVG files at once into “My designs”, none of them on a business card', async ({
	browser
}) => {
	test.setTimeout(300000);
	const erin = await newPerson(browser, { first: 'Erin', last: 'Sammelt', city: 'Musterstadt' });
	try {
		const { page } = erin;
		const files = [
			'harp-bogen',
			'harp-konzertsaal',
			'harp-saiten',
			'le-space-business-card',
			'piano-fluegel',
			'piano-nocturne',
			'piano-partitur'
		].map((name) => {
			const path = `docs/templates/${name}.svg`;
			return { name: basename(path), mimeType: 'image/svg+xml', buffer: readFileSync(path) };
		});
		const before = (await ownCard(erin))?.template;
		let cid;

		await test.step('she imports the files into “My designs”: seven designs, the file that is none named, her card as it was', async () => {
			await editMyCard(page);
			await formTab(page, 'design');
			await page.getByTestId('card-design-more').locator('summary').click();
			await page.getByTestId('card-design-import-file').setInputFiles([
				...files,
				{ name: 'notes.svg', mimeType: 'image/svg+xml', buffer: Buffer.from('no design') }
			]);
			const note = page.getByTestId('card-design-import-note');
			await expect(note).toContainText('7 designs are in “My designs” now.');
			await expect(note).toContainText('No design deContact can show: notes.svg.');
			// each a tile after the app's designs, named after its file; none chosen
			const picker = page.getByTestId('card-design');
			await expect(picker.locator('.choice.mine')).toHaveCount(7);
			await expect(picker.getByRole('radio', { name: /Harp Bogen/ })).not.toBeChecked();
			// the same files again add nothing
			await page.getByTestId('card-design-import-file').setInputFiles(files.slice(0, 2));
			await expect(note).toHaveText('No new design. 2 were there already.');
			await expect(picker.locator('.choice.mine')).toHaveCount(7);
		});

		await test.step('Share designs offers the seven: named after their files, hers to change', async () => {
			await page.getByTestId('form-designs-page').click();
			const publish = page.getByTestId('design-collection-publish');
			await expect(publish).toContainText('Import your own designs (SVG)');
			await publish.getByTestId('design-collection-share').click();
			const dialog = page.getByRole('dialog', { name: 'Share your designs' });
			await dialog.getByTestId('share-designs-to').selectOption('public');
			await expect(dialog.getByTestId('share-designs-none')).toHaveCount(0);
			await expect(dialog.getByTestId('share-designs-add-files')).toHaveCount(0);
			await expect(dialog.getByTestId('share-designs-design')).toHaveCount(7);
			await expect(dialog.getByTestId('share-designs-name').nth(0)).toHaveValue('Harp Bogen');
			await dialog.getByTestId('share-designs-name').nth(0).fill('Bow');
			// seven are more than a collection for one person or a link takes, and fine for a public one
			await expect(dialog.getByTestId('share-designs-too-many')).toHaveCount(0);
			await dialog.getByTestId('share-designs-to').selectOption({ label: 'Anybody with the link' });
			await expect(dialog.getByTestId('share-designs-too-many')).toContainText('6');
			await dialog
				.getByTestId('share-designs-to')
				.selectOption({ label: 'Everybody: a public collection' });
			await dialog.getByLabel('Name of the collection (optional)').fill('Seven from files');
			await dialog.getByRole('button', { name: 'Publish collection' }).click();
			await expect(dialog.getByTestId('share-designs-link')).toHaveValue(
				/#\/collection\?cid=bagaaiera[a-z2-7]+$/,
				{ timeout: 30000 }
			);
			cid = (await dialog.getByTestId('share-designs-link').inputValue()).split('cid=')[1];
			await dialog.getByTestId('share-designs-done').click();
		});

		await test.step('her card names the collection of seven and keeps the design it had', async () => {
			await expect
				.poll(async () => (await ownCard(erin))?.collections?.[0]?.designs?.length, {
					message: 'the designs of the collection on her card'
				})
				.toBe(7);
			const card = await ownCard(erin);
			expect(card.collections[0].cid).toBe(cid);
			expect(card.template).toEqual(before);
			expect(card.businessCards ?? []).toEqual([]);
		});

		await test.step('the collection opens with its seven designs, the first by the name she gave it', async () => {
			const view = page.getByTestId('design-collection');
			await view.getByTestId('designs-details').locator('summary').click();
			await view.getByTestId('design-collection-cid').fill(cid);
			await view.getByTestId('design-collection-open').click();
			await expect(view.getByRole('heading', { name: 'Designs: Seven from files' })).toBeVisible({
				timeout: WAIT
			});
			const designs = view.getByTestId('design-collection-design');
			await expect(designs).toHaveCount(7, { timeout: WAIT });
			await expect(designs.nth(0)).toContainText('Bow');
			// with her own card, and nothing the file was drawn with
			const shown = await svgOf(designs.nth(0).getByTestId('design-collection-card'));
			expect(shown).toContain('Erin Sammelt');
		});
	} finally {
		await erin.close();
	}
});
