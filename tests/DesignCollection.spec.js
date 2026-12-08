import { test, expect } from './helpers/policy.js';
import {
	editMyCard,
	exchangeCards,
	formTab,
	newPerson,
	openContact,
	showCard
} from './helpers/passkeys.js';

// Business card designs as a collection on IPFS (#240, src/lib/card/design-collection.js).
// 1. Alice imports a design of her own and publishes it as a public collection: "Share designs",
//    For "Everybody: a public collection". She gets a link with the collection's CID; the files
//    lie in her browser's blockstore, from where bitswap hands them out.
// 2. Bob enters the CID under My business card → Design collections. His app fetches the
//    collection and the design with its own Helia, from Alice's browser over bitswap: no HTTP
//    gateway, no request with /ipfs/ in it. He sees the design with his own card, nothing of
//    Alice's, and takes it for his main card.
// 3. Carol, Bob's contact, sees his card in that design.
// 4. A collection of the test's making (tests put it into Alice's blockstore): a design the
//    cleaner changes is shown, cleaned; one over the size limit and one that is no design are
//    refused, each with its reason.
// 5. The app's own Christmas collection: every app holds it, so it opens at once, seven designs
//    with Bob's card, and he takes one as a new business card.

const WAIT = 120000;
const people = {
	alice: { first: 'Alice', last: 'Gestalter', city: 'Musterstadt' },
	bob: { first: 'Bob', last: 'Nimmt', city: 'Beispielstadt' },
	carol: { first: 'Carol', last: 'Schaut', city: 'Musterdorf' }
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
			await page
				.getByTestId('card-design-import-file')
				.setInputFiles('docs/templates/harp-saiten.svg');
			await expect(
				page.getByTestId('card-design').getByRole('radio', { name: /Your own design/ })
			).toBeChecked();
			await page.getByRole('button', { name: 'Update' }).click();
			await expect.poll(async () => svgOf(page.getByTestId('my-business-card'))).toContain(STRINGS);

			await page.getByTestId('share-designs-open').click();
			const dialog = page.getByRole('dialog', { name: 'Share your designs' });
			const to = dialog.getByTestId('share-designs-to');
			await expect(to.locator('option')).toHaveText([
				'Anybody with the link',
				'Everybody: a public collection'
			]);
			await to.selectOption({ label: 'Everybody: a public collection' });
			await expect(dialog).toContainText(
				'A collection on IPFS: anybody who has its link or CID sees the designs, and it cannot be taken back.'
			);
			await dialog.getByLabel('Name of the set (optional)').fill('Harp cards');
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
		});

		await test.step('Bob enters the CID: the design with his own card, from Alice over bitswap', async () => {
			const { page } = bob;
			await page.getByRole('link', { name: 'My business card' }).click();
			await page.getByTestId('design-collections-open').click();
			const view = page.getByTestId('design-collection');
			await expect(view.getByRole('heading', { level: 2 })).toHaveText('A collection of designs');
			await view.getByTestId('design-collection-cid').fill('not a cid');
			await view.getByTestId('design-collection-open').click();
			await expect(view).toContainText('This is not the CID of a collection, nor a link with one.');
			// a link works as well as the CID
			await view.getByTestId('design-collection-cid').fill(link);
			await view.getByTestId('design-collection-open').click();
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
									.find((it) => it.owner === did && !it.own)?.template?.variants?.[0] ?? '',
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
		await page.getByRole('link', { name: 'My business card' }).click();
		await page.getByTestId('design-collections-open').click();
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
	} finally {
		await bob.close();
	}
});
