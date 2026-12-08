import { test, expect, keepCardViewer } from './helpers/policy.js';
import { editMyCard, formTab, newPerson } from './helpers/passkeys.js';
import { invitationLink, openLink } from './helpers/onboarding.js';

// Sound and film of a business card design, by IPFS address, never by a web address (#236,
// docs/business-card-templates.md, "Sound, video and links"; card/media.js).
// 1. Alice adds a sound and a film to her design: the form refuses an HTML page given as a
//    sound; the others go into her browser's blockstore and onto her card by their CID.
// 2. Bob opens her invitation link: her card on the whole screen, with a button for each and
//    its size. Nothing of either is fetched before he taps. A tap fetches the film with his
//    own Helia from her device (no HTTP gateway: the page may not even reach one), and a
//    <video> plays it from a blob: URL of the type the app chose; the sound the same in an
//    <audio>. The bytes are nothing else: no frame, no link, no download.
// 3. The relay keeps them: the card names their CIDs in the clear beside the seal
//    (`mediaIds`, encryption/cards.js), orbitdb-relay pins them, a film of several blocks
//    whole, and Bob plays the film while Alice's app is gone.
// 4. A card whose CID names an HTML page or an SVG, as an app of somebody else's making could
//    write: the viewer fetches it and refuses to play it.
// Every page is held to the policy (helpers/policy.js): media-src blob: and nothing else.

const people = { alice: { first: 'Alice', last: 'Klangwerk', city: 'Musterstadt' } };
const relayHttp = `http://127.0.0.1:${process.env.E2E_RELAY_HTTP_PORT || '29300'}`;
/** as long as the app keeps handing its book to the relays (p2p-operations.js RELAY_ROUNDS) */
const RELAY_WAIT = 150000;
const PHONE = { width: 412, height: 915 };

/**
 * A silent MP3 the browser plays: MPEG-1 layer III frames, 128 kbit/s at 44.1 kHz, of nothing
 * but silence. Made here: no sound file in the repository.
 */
function silentMp3(frames = 100) {
	const frame = Buffer.alloc(417);
	frame.set([0xff, 0xfb, 0x90, 0x64]);
	return Buffer.concat(Array.from({ length: frames }, () => frame));
}

/** a short WebM film, recorded in the page from a canvas: no film file in the repository */
async function recordedFilm(page) {
	const bytes = await page.evaluate(async () => {
		const canvas = document.createElement('canvas');
		canvas.width = 320;
		canvas.height = 180;
		const g = canvas.getContext('2d');
		const recorder = new MediaRecorder(canvas.captureStream(25), { mimeType: 'video/webm' });
		const chunks = [];
		recorder.ondataavailable = (event) => chunks.push(event.data);
		recorder.start();
		for (let f = 0; f < 40; f++) {
			g.fillStyle = `hsl(${f * 9}, 70%, 45%)`;
			g.fillRect(0, 0, 320, 180);
			g.fillStyle = '#fff';
			g.font = 'bold 36px sans-serif';
			g.fillText(`Klangwerk ${f}`, 24, 100);
			await new Promise((resolve) => setTimeout(resolve, 40));
		}
		await new Promise((resolve) => {
			recorder.onstop = resolve;
			recorder.stop();
		});
		return [...new Uint8Array(await new Blob(chunks).arrayBuffer())];
	});
	return Buffer.from(bytes);
}

/** this person's own card, as their book holds it */
const ownCard = (page) =>
	page.evaluate(async () => {
		const me = window.orbitdb.identity.id;
		return (await window.mydb.all())
			.map((record) => record.value)
			.find((card) => card.owner === me && card.own);
	});

/**
 * Notes the type of every blob: URL the page makes: the page itself may not fetch one
 * (connect-src), so the test cannot ask the URL afterwards.
 */
const noteBlobTypes = (context) =>
	context.addInitScript(() => {
		const make = URL.createObjectURL;
		const types = (window.__blobTypes = {});
		URL.createObjectURL = (blob) => {
			const url = make(blob);
			types[url] = blob.type;
			return url;
		};
	});
/** the type of the blob: an element plays */
const blobTypeOf = (element) =>
	element.evaluate((media) =>
		media.src.startsWith('blob:') ? window.__blobTypes[media.src] : `not a blob: ${media.src}`
	);

/** Alice's form: the design's folded part, open */
async function designMore(page) {
	await editMyCard(page);
	await formTab(page, 'design');
	const more = page.getByTestId('card-design-more');
	if (!(await more.evaluate((details) => details.open))) await more.locator('summary').click();
	return page.getByTestId('card-design-media');
}

test('a sound and a film by IPFS address: added by the owner, fetched only after a tap, played from a blob:', async ({
	browser
}) => {
	test.setTimeout(600000);
	const alice = await newPerson(browser, people.alice);
	let bob;
	try {
		const { page } = alice;
		let media;
		await test.step('Alice adds a sound and a film; an HTML page given as a sound is refused', async () => {
			const form = await designMore(page);
			await expect(form.getByText('Sound and film')).toBeVisible();
			await page.getByTestId('card-design-sound-file').setInputFiles({
				name: 'song.mp3',
				mimeType: 'audio/mpeg',
				buffer: Buffer.from('<!doctype html><script>alert(document.cookie)</script>')
			});
			await expect(page.getByTestId('card-design-media-note')).toHaveText(
				'This file is no sound the app plays (MP3, Ogg, M4A).'
			);
			await page
				.getByTestId('card-design-sound-file')
				.setInputFiles({ name: 'silence.mp3', mimeType: 'audio/mpeg', buffer: silentMp3() });
			await expect(page.getByTestId('card-design-sound')).toHaveText('Sound, 41 KB');
			const film = await recordedFilm(page);
			await page
				.getByTestId('card-design-film-file')
				.setInputFiles({ name: 'film.webm', mimeType: 'video/webm', buffer: film });
			await expect(page.getByTestId('card-design-film')).toHaveText(/^Film, \d+ KB$/);
			await form.evaluate((element) => element.scrollIntoView({ block: 'center' }));
			await page.screenshot({ path: test.info().outputPath('form-media.png') });
			await page.getByRole('button', { name: 'Update' }).click();
			await expect(page.getByTestId('my-business-card')).toBeVisible();
			media = (await ownCard(page)).template.media;
			expect(media).toEqual([
				{ cid: expect.stringMatching(/^bafkrei/), type: 'audio/mpeg', size: 41700, role: 'sound' },
				{
					cid: expect.stringMatching(/^bafk|^bafy/),
					type: 'video/webm',
					size: film.length,
					role: 'film'
				}
			]);
			// in her blockstore, from where bitswap serves them
			expect(
				await page.evaluate(
					(cids) => window.__decontactE2E.heldCids(cids),
					media.map((it) => it.cid)
				)
			).toHaveLength(2);
		});

		const viewer = () => bob.page.getByTestId('card-viewer');
		const cids = () => media.map((it) => it.cid);
		const heldByBob = () =>
			bob.page.evaluate((cids) => window.__decontactE2E.heldCids(cids), cids());
		await test.step('Bob opens her link: a button each, with its size; nothing fetched before a tap', async () => {
			/** every request Bob's page makes: none to a gateway, none with a CID */
			bob = await openLink(browser, await invitationLink(page), {
				context: { hasTouch: true, isMobile: true, viewport: PHONE },
				setup: noteBlobTypes
			});
			bob.requests = [];
			bob.page.on('request', (request) => bob.requests.push(request.url()));
			await keepCardViewer(bob.page);
			await expect(viewer()).toBeVisible({ timeout: 120000 });
			const sound = viewer().getByTestId('card-viewer-sound-button');
			const film = viewer().getByTestId('card-viewer-film-button');
			await expect(sound).toHaveAccessibleName('Play the sound of this card (41 KB)');
			await expect(film).toHaveAccessibleName(/^Play the film of this card \(\d+ KB\)$/);
			await expect(sound).toHaveAttribute('data-state', 'idle');
			await expect(viewer().locator('audio, video')).toHaveCount(0);
			// a while with the card open: still nothing of either here
			await bob.page.waitForTimeout(3000);
			expect(await heldByBob()).toEqual([]);
			await bob.page.screenshot({ path: test.info().outputPath('viewer-before-tap.png') });
		});

		await test.step('a tap on the film: fetched by its CID from her device, played in a <video> from a blob:', async () => {
			await viewer().getByTestId('card-viewer-film-button').click();
			await expect(viewer().getByTestId('card-viewer-film-button')).toHaveAttribute(
				'data-state',
				'here',
				{ timeout: 120000 }
			);
			const video = viewer().getByTestId('card-viewer-film');
			await expect(video).toBeVisible();
			expect(await blobTypeOf(video)).toBe('video/webm');
			await expect
				.poll(() => video.evaluate((element) => element.currentTime), { timeout: 30000 })
				.toBeGreaterThan(0);
			// its own controls offer no download and no picture-in-picture
			expect(await video.evaluate((element) => [...element.controlsList].sort())).toEqual([
				'nodownload',
				'noplaybackrate',
				'noremoteplayback'
			]);
			expect(await video.evaluate((element) => element.disablePictureInPicture)).toBe(true);
			expect(await heldByBob()).toEqual([media[1].cid]);
			await bob.page.screenshot({ path: test.info().outputPath('viewer-film.png') });
			await viewer().getByTestId('card-viewer-film-button').click();
			await expect(video).toBeHidden();
		});

		await test.step('a tap on the sound: played in an <audio> from a blob: of the type the app chose', async () => {
			await viewer().getByTestId('card-viewer-sound-button').click();
			await expect(viewer().getByTestId('card-viewer-sound-button')).toHaveAttribute(
				'data-state',
				'here',
				{ timeout: 120000 }
			);
			const audio = viewer().getByTestId('card-viewer-sound');
			expect(await blobTypeOf(audio)).toBe('audio/mpeg');
			await expect
				.poll(() => audio.evaluate((element) => element.currentTime), { timeout: 30000 })
				.toBeGreaterThan(0);
			await expect(viewer().getByTestId('card-viewer-sound-button')).toHaveAccessibleName(
				'Stop the sound'
			);
			await bob.page.screenshot({ path: test.info().outputPath('viewer-sound.png') });
		});

		await test.step('the bytes are only ever the source of the two elements: no frame, link or download, no gateway', async () => {
			const elsewhere = await bob.page.evaluate(() => [
				...[...document.querySelectorAll('iframe, frame, object, embed')].map(
					(element) => element.tagName
				),
				...[...document.querySelectorAll('[href^="blob:"], [download]')].map(
					(element) => element.outerHTML
				)
			]);
			expect(elsewhere).toEqual([]);
			const cidsAsked = bob.requests.filter((url) => /\/ipfs\/|bafy|bafk/.test(url));
			expect(cidsAsked.filter((url) => !url.startsWith('blob:'))).toEqual([]);
		});
	} finally {
		await Promise.all([alice.close(), bob?.close()]);
	}
});

test('a file of another type under the CID: fetched, and refused instead of played', async ({
	browser
}) => {
	test.setTimeout(300000);
	const alice = await newPerson(browser, { ...people.alice, last: 'Fremdwerk' });
	try {
		const { page } = alice;
		await test.step('her card names an HTML page as its sound and an SVG as its film, as another app could write it', async () => {
			await designMore(page);
			await page
				.getByTestId('card-design-sound-file')
				.setInputFiles({ name: 'silence.mp3', mimeType: 'audio/mpeg', buffer: silentMp3(10) });
			await expect(page.getByTestId('card-design-sound')).toBeVisible();
			await page.getByRole('button', { name: 'Update' }).click();
			await expect(page.getByTestId('my-business-card')).toBeVisible();
			await page.evaluate(async () => {
				const hook = window.__decontactE2E;
				const html = await hook.putRawBlock(
					'<!doctype html><title>x</title><script>parent.__ran = true</script>'
				);
				const svg = await hook.putRawBlock(
					'<svg xmlns="http://www.w3.org/2000/svg" onload="parent.__ran = true"><script>parent.__ran = true</script></svg>'
				);
				const me = window.orbitdb.identity.id;
				const card = (await window.mydb.all())
					.map((record) => record.value)
					.find((it) => it.owner === me && it.own);
				card.template = {
					...card.template,
					media: [
						{ cid: html.cid, type: 'audio/mpeg', size: html.size, role: 'sound' },
						{ cid: svg.cid, type: 'video/mp4', size: svg.size, role: 'film' }
					]
				};
				await window.mydb.put(card);
			});
		});

		await test.step('a tap fetches each, and the viewer refuses to play it', async () => {
			await expect
				.poll(async () => (await ownCard(page)).template.media[0].type)
				.toBe('audio/mpeg');
			await page.getByTestId('my-business-card-open').click();
			const viewer = page.getByTestId('my-card-viewer');
			await expect(viewer).toBeVisible();
			for (const role of ['sound', 'film']) {
				await viewer.getByTestId(`my-card-viewer-${role}-button`).click();
				await expect(viewer.getByTestId(`my-card-viewer-${role}-problem`)).toHaveText(
					`The ${role} is not played: the file is not what the card says it is.`
				);
				await expect(viewer.getByTestId(`my-card-viewer-${role}-button`)).toHaveAttribute(
					'data-state',
					'problem'
				);
			}
			await expect(viewer.locator('audio, video, iframe, object, embed')).toHaveCount(0);
			expect(await page.evaluate(() => window.__ran === true)).toBe(false);
			await page.screenshot({ path: test.info().outputPath('viewer-refused.png') });
		});
	} finally {
		await alice.close();
	}
});

test('the relay keeps them: pinned by the mediaIds beside the sealed card, played while the owner is offline', async ({
	browser
}) => {
	test.setTimeout(600000);
	const alice = await newPerson(browser, { ...people.alice, last: 'Relaywerk' });
	let bob;
	try {
		const { page } = alice;
		let media;
		let link;
		await test.step('Alice adds a sound and a film of several blocks; her book on the relay names their CIDs, and nothing else of them', async () => {
			await designMore(page);
			await page
				.getByTestId('card-design-sound-file')
				.setInputFiles({ name: 'silence.mp3', mimeType: 'audio/mpeg', buffer: silentMp3() });
			// a WebM plays with bytes after its end: padded to three leaves of 256 KB
			const recorded = await recordedFilm(page);
			const film = Buffer.concat([recorded, Buffer.alloc(600 * 1024 - recorded.length)]);
			await page
				.getByTestId('card-design-film-file')
				.setInputFiles({ name: 'film.webm', mimeType: 'video/webm', buffer: film });
			await expect(page.getByTestId('card-design-film')).toHaveText('Film, 600 KB');
			await page.getByRole('button', { name: 'Update' }).click();
			await expect(page.getByTestId('my-business-card')).toBeVisible();
			media = (await ownCard(page)).template.media;
			expect(media.map((it) => it.cid)).toEqual([
				expect.stringMatching(/^bafkrei/),
				expect.stringMatching(/^bafybei/)
			]);
			// as her book stores it: the CIDs beside the seal, no type, no size, no design
			const stored = await page.evaluate(async () => {
				const me = window.orbitdb.identity.id;
				const all = await window.mydb.raw.all();
				const opened = await window.mydb.all();
				const own = opened.find((record) => record.value.owner === me && record.value.own);
				return all.find((record) => record.key === own.key).value;
			});
			expect(Object.keys(stored).sort()).toEqual(['_id', 'mediaIds', 'sealed']);
			expect(stored.mediaIds).toEqual(media.map((it) => it.cid));
		});

		await test.step('the relay pins both, the film whole', async () => {
			link = await invitationLink(page);
			await expect
				.poll(() => alice.saw('a relay holds our address book'), {
					timeout: RELAY_WAIT,
					message: "Alice's book on the relay"
				})
				.toBe(true);
			// the relay's /ipfs/ answers only for what it has pinned
			for (const medium of media) {
				await expect
					.poll(
						async () => {
							const response = await fetch(`${relayHttp}/ipfs/${medium.cid}`).catch(
								() => undefined
							);
							return response?.ok ? (await response.arrayBuffer()).byteLength : response?.status;
						},
						{ timeout: RELAY_WAIT, message: `the relay pinned the ${medium.role}` }
					)
					.toBe(medium.size);
			}
			await page.goto('about:blank');
		});

		await test.step("Alice's app is gone: Bob opens her link and plays the film from the relay", async () => {
			bob = await openLink(browser, link, {
				context: { hasTouch: true, isMobile: true, viewport: PHONE }
			});
			await keepCardViewer(bob.page);
			const viewer = bob.page.getByTestId('card-viewer');
			await expect(viewer).toBeVisible({ timeout: 150000 });
			const film = viewer.getByTestId('card-viewer-film-button');
			await expect(film).toHaveAccessibleName('Play the film of this card (600 KB)');
			await film.click();
			await expect(film).toHaveAttribute('data-state', 'here', { timeout: 120000 });
			const video = viewer.getByTestId('card-viewer-film');
			await expect
				.poll(() => video.evaluate((element) => element.currentTime), { timeout: 30000 })
				.toBeGreaterThan(0);
			expect(
				await bob.page.evaluate((cid) => window.__decontactE2E.heldCids([cid]), media[1].cid)
			).toEqual([media[1].cid]);
			await bob.page.screenshot({ path: test.info().outputPath('viewer-film-from-relay.png') });
		});
	} finally {
		await Promise.all([alice.close(), bob?.close()]);
	}
});
