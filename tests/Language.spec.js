import { test, expect } from './helpers/policy.js';
import { addVirtualAuthenticator, contactAddressOf, continuePasskeyStep, didOf, newPerson, names, recordCeremonies, takeCeremonies, askByAddress } from './helpers/passkeys.js';
import { openSettings } from './helpers/settings.js';
import { onboardingStep, openCodeOptions } from './helpers/onboarding.js';
import { DEVICES, size } from './helpers/devices.js';
import { OPERATOR } from '../src/lib/legal/legal.js';
import es from '../src/lib/i18n/es.js';
import fr from '../src/lib/i18n/fr.js';
import hi from '../src/lib/i18n/hi.js';
import it from '../src/lib/i18n/it.js';
import ru from '../src/lib/i18n/ru.js';
import zh from '../src/lib/i18n/zh.js';

// The app in its languages (#89). The suite runs its browsers in en-US
// (playwright.config.js); here the language comes from the browser and from the list in the
// header, which is on every screen: the start screen and an invitation have no buttons of
// their own for it.
// 1. A browser in German starts in German: the start screen's text and the seed-migration notice.
// 2. Alice switches to German in the header; it stays after a reload. Bob's request reaches her
//    as a German dialog, and its German button sends her card.
// 3. Carol opens Alice's invitation link and switches to German in the header, on the first
//    screen, the form (#97): the onboarding is German, sharing works, and so do the passkey
//    steps of securing it afterwards.
// 4. The list's last entry is not a language: "Your language is missing?" opens a dialog
//    with the guide to adding one and a link that starts an email; the language stays.
// 5. Every other language (Spanish, French, Hindi, Italian, Russian, Chinese): a browser in the
//    language starts in it, and the list in the header switches to it and keeps it. The words
//    are read from the catalogue, so a better wording there needs no change here; the other
//    specs read the app in English and German.
// 6. A new address book made in each of them: the passkey step says what it is for in the
//    language, in the frame of the passkey library, which speaks English and German; behind
//    it, every label of the navigation fits and no screen scrolls sideways, at every width.

const people = {
	alice: { first: 'Alice', last: 'Wolkenfabrik', city: 'Musterstadt' },
	bob: { first: 'Bob', last: 'Stromwerk', city: 'Beispielort' },
	carol: { first: 'Carol', last: 'Beispiel', email: 'carol@example.com' }
};
const fullName = (person) => `${person.first} ${person.last}`;

/** the languages besides English and German: the code, a browser's setting for it, its catalogue */
const OTHERS = /** @type {const} */ ([
	['es', 'es-MX', es],
	['fr', 'fr-FR', fr],
	['hi', 'hi-IN', hi],
	['it', 'it-IT', it],
	['ru', 'ru-RU', ru],
	['zh', 'zh-CN', zh]
]);

/** the language on <html lang> */
const htmlLang = (page) => page.evaluate(() => document.documentElement.lang);

/** to German with the list in the header, from Settings (the list is on every screen) */
async function switchToGermanInSettings(page) {
	await page.getByRole('link', { name: 'Settings' }).click();
	await page.getByTestId('header-language').selectOption('de');
	await expect(page.getByRole('link', { name: 'Einstellungen' })).toBeVisible();
	await expect(page.getByTestId('header-language')).toHaveValue('de');
	expect(await htmlLang(page)).toBe('de');
}

test('a browser in German starts in German: the text of the start screen and the seed-migration notice', async ({ browser }) => {
	const context = await browser.newContext({ locale: 'de-DE' });
	try {
		const page = await context.newPage();
		await page.goto(process.env.PAGE_URL);
		await expect(page.getByRole('heading', { name: 'Dein deContact-Adressbuch' })).toBeVisible();
		// German capitalises each word of the tagline (#119)
		await expect(page.getByTestId('passkey-gate')).toContainText('Selbstaktualisierend · Lokal · Peer-to-Peer');
		await expect(page.getByTestId('gate-lead')).toContainText('So erreichen sie dich auch nach einem Umzug oder Jobwechsel.');
		// the examples are folded away until asked for (#110)
		const useful = page.getByRole('button', { name: 'Wozu ist das gut?' });
		await expect(useful).toHaveAttribute('aria-expanded', 'false');
		await expect(page.getByText(/in der Ausbildung, im Studium oder im Beruf/)).toBeHidden();
		await useful.click();
		await expect(useful).toHaveAttribute('aria-expanded', 'true');
		await expect(page.getByText(/in der Ausbildung, im Studium oder im Beruf/)).toBeVisible();
		await expect(page.getByTestId('gate-useful')).toContainText('du verlässt ein soziales Netzwerk');
		// what happens with the contact details, right on the first screen
		await expect(page.getByTestId('gate-lead')).toContainText(
			'Keine Cloud und kein Server kann deine Kontaktdaten lesen oder abgreifen: Sie sind Ende-zu-Ende verschlüsselt und gehen Peer-to-Peer von Handy zu Handy. Relays vermitteln nur die Verbindung und bewahren verschlüsselte Kopien auf, die nur du und deine Kontakte öffnen können.'
		);
		await expect(page.getByRole('button', { name: 'Neues Adressbuch anlegen' })).toBeVisible();
		// how anybody checks that this is the published app, with the guide in German
		await expect(page.getByTestId('verify-note')).toContainText('Ist das die echte App?');
		await expect(page.getByTestId('verify-link')).toHaveAttribute('href', /^https:\/\/github\.com\/[\w-]+\/[\w-]+\/blob\/main\/docs\/verify\.de\.md$/);
		expect(await htmlLang(page)).toBe('de');
		// nothing was chosen: the browser's language, not a stored one
		expect(await page.evaluate(() => localStorage.getItem('decontact.locale'))).toBe(null);

		// a browser of the seed phrase days is told in German that its seed is gone
		await page.evaluate(() => localStorage.setItem('seedPhrase', 'abandon abandon abandon'));
		await page.reload();
		await expect(page.getByTestId('legacy-reset')).toContainText('deContact öffnet deine Identität jetzt mit einem Passkey.');
	} finally {
		await context.close();
	}
});

for (const [code, locale, catalogue] of OTHERS) {
	test(`${catalogue.language[code]}: a browser in the language starts in it, and the list in the header switches to it`, async ({ browser, page }) => {
		const context = await browser.newContext({ locale });
		try {
			const start = await context.newPage();
			await start.goto(process.env.PAGE_URL);
			await expect(start.getByRole('heading', { name: catalogue.gate.title })).toBeVisible();
			await expect(start.getByTestId('passkey-gate')).toContainText(catalogue.gate.tagline);
			await expect(start.getByTestId('gate-lead')).toContainText(catalogue.gate.useful);
			await expect(start.getByRole('button', { name: catalogue.gate.create })).toBeVisible();
			await expect(start.getByTestId('header-language')).toHaveValue(code);
			expect(await htmlLang(start)).toBe(code);
			// nothing was chosen: the browser's language, not a stored one
			expect(await start.evaluate(() => localStorage.getItem('decontact.locale'))).toBe(null);
		} finally {
			await context.close();
		}

		// from English, with the list in the header: at once, and kept after a reload
		await page.goto(process.env.PAGE_URL);
		await expect(page.getByRole('heading', { name: 'Your deContact address book' })).toBeVisible();
		const list = page.getByTestId('header-language');
		await list.selectOption({ label: catalogue.language[code] });
		await expect(page.getByRole('heading', { name: catalogue.gate.title })).toBeVisible();
		await expect(page.getByTestId('header-language-switch')).toContainText(code.toUpperCase());
		await expect(list.locator('option').last()).toHaveText(catalogue.language.missing.ask);
		expect(await htmlLang(page)).toBe(code);
		expect(await page.evaluate(() => localStorage.getItem('decontact.locale'))).toBe(code);
		await page.reload();
		await expect(page.getByRole('heading', { name: catalogue.gate.title })).toBeVisible();
		await expect(page.getByRole('button', { name: catalogue.gate.create })).toBeVisible();
		// the dialog that says how to add a language, in this one
		await list.selectOption({ label: catalogue.language.missing.ask });
		const dialog = page.getByRole('dialog', { name: catalogue.language.missing.ask });
		await expect(dialog).toContainText(catalogue.language.missing.text);
		await expect(dialog.getByRole('link', { name: catalogue.language.missing.mail })).toBeVisible();
		await expect(list).toHaveValue(code);
	});
}

for (const [code, locale, catalogue] of OTHERS) {
	test(`${catalogue.language[code]}: a new address book made in the language, its passkey step, and every screen at every width`, async ({ browser }, testInfo) => {
		test.setTimeout(240000);
		const context = await browser.newContext({ locale });
		try {
			const page = await context.newPage();
			await addVirtualAuthenticator(page);
			await page.goto(process.env.PAGE_URL);
			await page.getByLabel(catalogue.gate.passkeyName).fill('E2E');
			await page.getByRole('button', { name: catalogue.gate.create }).click();
			// the purpose is the app's, in the language; the button is the library's, in English
			const step = page.locator('passkey-step-dialog');
			await expect(step).toContainText(catalogue.passkeyStep.prf.title);
			await expect(step).toContainText(catalogue.passkeyStep.prf.why);
			await continuePasskeyStep(page);
			expect(await didOf(page)).toMatch(/^did:key:/);
			expect(await htmlLang(page)).toBe(code);

			// a text longer than the English one must not spill out of its place in the navigation
			// or push a screen sideways (docs/add-a-language.md): the four screens of the navigation,
			// at the width of each device. Soft, so every screen that does not fit is named.
			const nav = page.getByTestId('main-nav');
			for (const device of DEVICES) {
				await page.setViewportSize(size(device));
				for (const entry of ['exchange', 'contacts', 'card', 'settings']) {
					await nav.getByRole('link', { name: catalogue.nav[entry] }).click();
					await expect(nav.getByRole('link', { name: catalogue.nav[entry] })).toHaveAttribute('aria-current', 'page');
					// some parts lay out again after a resize (the navigation moves to the bottom on a phone)
					await page.waitForTimeout(400);
					const spilling = await nav
						.locator('a')
						.evaluateAll((links) =>
							links.filter((link) => link.scrollWidth > link.clientWidth || link.scrollHeight > link.clientHeight).map((link) => link.textContent.trim())
						);
					expect.soft(spilling, `${code}: labels of the navigation at ${device.width} px`).toEqual([]);
					const wide = await page.evaluate(() => document.documentElement.scrollWidth);
					expect.soft(wide, `${code}: ${entry} at ${device.width} px scrolls sideways`).toBeLessThanOrEqual(device.width);
					// the narrowest phone, for whoever looks the language over: in the report of the run
					if (device === DEVICES[0])
						await testInfo.attach(`${code}-${entry}-${device.width}.png`, { body: await page.screenshot({ animations: 'disabled' }), contentType: 'image/png' });
				}
			}
		} finally {
			await context.close();
		}
	});
}

test('the last entry of the list is not a language: it says how to add one, by pull request or email', async ({ page }) => {
	await page.goto(process.env.PAGE_URL);
	await expect(page.getByTestId('passkey-gate')).toBeVisible();
	const list = page.getByTestId('header-language');
	await expect(list.locator('option')).toHaveText(['English', 'Deutsch', 'Español', 'Français', 'हिन्दी', 'Italiano', 'Русский', '简体中文', 'Your language is missing?']);

	await list.selectOption({ label: 'Your language is missing?' });
	const dialog = page.getByRole('dialog', { name: 'Your language is missing?' });
	await expect(dialog).toBeVisible();
	// the list is back at the language on screen, and no choice was stored
	await expect(list).toHaveValue('en');
	expect(await htmlLang(page)).toBe('en');
	expect(await page.evaluate(() => localStorage.getItem('decontact.locale'))).toBe(null);

	await expect(dialog).toContainText('One more language is one file of texts to translate, without any programming.');
	const guide = dialog.getByRole('link', { name: 'How to add a language' });
	await expect(guide).toHaveAttribute('href', 'https://github.com/NiKrause/deContact/blob/main/docs/add-a-language.md');
	await expect(guide).toHaveAttribute('target', '_blank');
	// to the address the imprint names, with a subject that says what it is about
	await expect(dialog.getByRole('link', { name: 'Write an email' })).toHaveAttribute(
		'href',
		`mailto:${OPERATOR.email}?subject=deContact%20in%20one%20more%20language`
	);
	await dialog.getByRole('button', { name: 'Close' }).click();
	await expect(dialog).toBeHidden();

	// in German, from German: the language stays German
	await list.selectOption('de');
	await expect(list.locator('option')).toHaveText(['English', 'Deutsch', 'Español', 'Français', 'हिन्दी', 'Italiano', 'Русский', '简体中文', 'Deine Sprache fehlt?']);
	await list.selectOption({ label: 'Deine Sprache fehlt?' });
	const german = page.getByRole('dialog', { name: 'Deine Sprache fehlt?' });
	await expect(german).toBeVisible();
	await expect(german.getByRole('link', { name: 'E-Mail schreiben' })).toBeVisible();
	await expect(list).toHaveValue('de');
	expect(await htmlLang(page)).toBe('de');
	await page.keyboard.press('Escape');
	await expect(german).toBeHidden();
});

test('German after switching in the header: kept after a reload, and in the request dialog', async ({ browser }) => {
	test.setTimeout(300000);
	const alice = await newPerson(browser, people.alice);
	let bob;
	try {
		await test.step('Alice switches to German', async () => {
			expect(await htmlLang(alice.page)).toBe('en');
			await switchToGermanInSettings(alice.page);
			// the list of Settings, and a section, in German
			await expect(alice.page.getByTestId('settings-row-security')).toContainText('Passkeys und Wiederherstellung');
			await openSettings(alice.page, 'developer');
			await expect(alice.page.getByRole('heading', { name: 'Entwicklung', level: 3 })).toBeVisible();
			await expect(alice.page.getByLabel('DID', { exact: true })).toHaveValue(alice.did);
		});

		await test.step('on a phone, the navigation at the bottom is German too', async () => {
			const page = alice.page;
			const desktop = page.viewportSize();
			await page.setViewportSize({ width: 390, height: 844 });
			const nav = page.getByRole('navigation', { name: 'Hauptnavigation' });
			await expect(nav.getByRole('link', { name: 'Einstellungen' })).toHaveAttribute('aria-current', 'page');
			await nav.getByRole('link', { name: 'Kontakte' }).click();
			await expect(nav.getByRole('link', { name: 'Kontakte' })).toHaveAttribute('aria-current', 'page');
			await expect(nav.getByRole('link', { name: 'Austausch' })).toBeVisible();
			await expect(nav.getByRole('link', { name: 'Meine Visitenkarte' })).toBeVisible();
			await page.setViewportSize(desktop);
		});

		await test.step('the choice is kept after a reload', async () => {
			await alice.page.reload();
			await expect(alice.page.getByRole('heading', { name: 'Dein deContact-Adressbuch' })).toBeVisible();
			expect(await htmlLang(alice.page)).toBe('de');
			await alice.page.getByRole('button', { name: 'Mit Passkey entsperren' }).click();
			expect(await didOf(alice.page)).toBe(alice.did);
			await expect(alice.page.getByRole('link', { name: 'Kontakte' })).toBeVisible();
			await alice.page.getByRole('link', { name: 'Austausch' }).click();
			await expect(alice.page.getByRole('button', { name: 'Meinen Code zeigen' })).toBeVisible();
		});

		await test.step("Bob's request reaches Alice as a German dialog", async () => {
			bob = await newPerson(browser, people.bob);
			await askByAddress(bob.page, await contactAddressOf(alice.page));
			const send = alice.page.getByRole('button', { name: 'Teilen und um ihre bitten' });
			await expect(send).toBeVisible({ timeout: 90000 });
			await expect(alice.page.getByRole('heading', { name: 'Kontaktanfrage' })).toBeVisible();
			await expect(alice.page.getByTestId('request-from')).toHaveText(
				`${fullName(people.bob)} (${people.bob.city}) möchte deine Kontaktdaten.`
			);
			await expect(alice.page.getByRole('button', { name: 'Nur meine teilen' })).toBeVisible();
			await expect(alice.page.getByRole('button', { name: 'Ablehnen' })).toBeVisible();
			await send.click();
			// her card reaches Bob; he is asked back in English
			await expect.poll(() => names(bob.page), { timeout: 90000, message: "Alice's card in Bob's book" }).toContain(fullName(people.alice));
			await expect(bob.page.getByRole('button', { name: 'Share mine' })).toBeVisible({ timeout: 90000 });
		});
	} finally {
		await Promise.all([alice, bob].filter(Boolean).map((person) => person.close()));
	}
});

test('the onboarding in German, switched in the header on the first screen', async ({ browser }) => {
	test.setTimeout(300000);
	const alice = await newPerson(browser, people.alice);
	let carolContext;
	try {
		let link;
		await test.step('Alice shows her invitation in German', async () => {
			await switchToGermanInSettings(alice.page);
			await alice.page.getByRole('link', { name: 'Austausch' }).click();
			await alice.page.getByRole('button', { name: 'Meinen Code zeigen' }).click();
			await expect(alice.page.getByRole('heading', { name: 'Kontakt teilen' })).toBeVisible();
			await expect(alice.page.getByText('Lass die andere Person diesen Code mit der Kamera scannen.')).toBeVisible();
			await expect(alice.page.getByTestId('qr-for')).toContainText('· alles');
			await expect(alice.page.getByTestId('qr-options-line')).toHaveText(/^Optionen · sofort teilen, gegenseitig/);
			await openCodeOptions(alice.page);
			await expect(alice.page.getByRole('radio', { name: 'Sofort teilen' })).toBeChecked();
			await expect(alice.page.getByRole('checkbox', { name: 'Auch um ihre Kontaktdaten bitten' })).toBeChecked();
			await expect(alice.page.getByTestId('qr-summary')).toHaveText(
				'Wer diesen Code hat, kann diese Visitenkarte 24 Stunden lang lesen, auch wenn dein Telefon offline ist. Die erste Person kann dir ihre sofort schicken; bei allen weiteren wirst du gefragt.'
			);
			await expect(alice.page.getByText('Die Person entscheidet, ob sie ihre schickt.')).toBeVisible();
			const qrCode = alice.page.locator('img.qrcode');
			await expect(qrCode).toHaveAttribute('alt', /onBoardingToken=1\./);
			const alt = await qrCode.getAttribute('alt');
			// the German page of the app: a messenger's preview of the link is German (lib/seo.js)
			expect(alt.startsWith(`${process.env.PAGE_URL}de/#/onboarding/`)).toBe(true);
			link = alt;
			await alice.page.keyboard.press('Escape');
		});

		const carol = {};
		await test.step('Carol opens the link in English and switches to German in the header', async () => {
			carolContext = await browser.newContext();
			carol.page = await carolContext.newPage();
			await addVirtualAuthenticator(carol.page);
			await recordCeremonies(carol.page);
			await carol.page.goto(link);
			await expect(carol.page.getByRole('button', { name: 'Already have a deContact passkey? Sign in' })).toBeVisible();
			// the language is in the header only: the invitation has no buttons for it
			await expect(carol.page.getByTestId('onboarding-language-switch')).toHaveCount(0);
			await carol.page.getByTestId('header-language').selectOption('de');
			await expect(carol.page.getByTestId('waiting-for-phone')).toHaveText('Jemand hat dir eine Visitenkarte geschickt. Sie ist unterwegs …');
			await expect(carol.page.getByRole('button', { name: 'Du hast schon einen deContact-Passkey? Anmelden' })).toBeVisible();
			expect(await htmlLang(carol.page)).toBe('de');
			expect(await takeCeremonies(carol.page)).toEqual([]);
		});

		await test.step('the onboarding is German, and sharing works', async () => {
			const onboarding = carol.page.getByTestId('onboarding');
			// her temporary identity started as the link opened, and Alice was asked
			carol.did = await didOf(carol.page);
			await expect(carol.page.getByTestId('inviter-card')).toHaveText(`${fullName(people.alice)} ist jetzt in deinem Adressbuch`, {
				timeout: 120000
			});
			// her own card is asked for, in German, and comes in steps
			await expect(carol.page.getByTestId('onboarding-sent')).toHaveText(`${fullName(people.alice)} hat dir diese Visitenkarte geschickt.`);
			await expect(carol.page.getByTestId('onboarding-your-turn').getByRole('button')).toHaveText(['Meine Kontaktdaten zurückgeben', 'In meinen Kontakten speichern', 'Was ist das?']);
			await onboardingStep(carol.page, 'name');
			await expect(onboarding.getByRole('heading', { name: 'Wer bist du?' })).toBeVisible();
			await carol.page.getByPlaceholder('E-Mail eingeben …').fill(people.carol.email);
			await carol.page.getByPlaceholder('Vorname eingeben …').fill(people.carol.first);
			await carol.page.getByPlaceholder('Nachname eingeben …').fill(people.carol.last);
			await carol.page.getByRole('button', { name: 'Weiter', exact: true }).click();
			await expect(onboarding.getByRole('heading', { name: 'Wie erreicht man dich?' })).toBeVisible();
			await carol.page.getByRole('button', { name: 'Das reicht: speichern' }).click();
			await expect(carol.page.getByRole('button', { name: 'Nur speichern' })).toBeVisible();
			await carol.page.getByRole('button', { name: `Speichern und mit ${people.alice.first} teilen` }).click();
			await expect(carol.page.getByRole('link', { name: 'Kontakte' })).toBeVisible();
			await expect.poll(() => names(alice.page), { timeout: 120000, message: "Carol's card in Alice's book" })
				.toContain(fullName(people.carol));
		});

		await test.step('securing it afterwards: German passkey steps, in the voice of the app', async () => {
			const offer = carol.page.getByTestId('secure-offer');
			await expect(offer.getByRole('heading', { name: 'Diesen Kontakt behalten?' })).toBeVisible({ timeout: 60000 });
			await offer.getByRole('button', { name: 'Mit Passkey sichern' }).click();
			const step = carol.page.locator('passkey-step-dialog');
			await expect(step.getByText('Jetzt der Schlüssel für deine Daten')).toBeVisible({ timeout: 30000 });
			const next = step.getByRole('button', { name: 'Weiter' });
			await expect(next).toBeVisible();
			await carol.page.waitForTimeout(600); // the dialog ignores clicks for a moment
			await next.click();
			await expect(offer).toHaveCount(0);
			await expect(carol.page.getByTestId('safeguards-offer')).toHaveCount(0);
			expect(await didOf(carol.page)).toBe(carol.did);
		});
	} finally {
		await Promise.all([alice.close(), carolContext?.close()]);
	}
});
