import { test, expect } from './helpers/policy.js';
import { editMyCard, listedContacts, newPerson, openContact, showProfile } from './helpers/passkeys.js';
import { chooseCodeCircle, fillOnboardingCard, invitationLink, openLink } from './helpers/onboarding.js';
import { openSettings } from './helpers/settings.js';
import { DEVICES, size } from './helpers/devices.js';

// Circles (#100): a contact gets what their circle shows.
// 1. Alice's card has a home address, a private and a work email.
// 2. Alice and Bob exchange cards through a code for the whole card: Bob is in no circle and
//    gets all of it, as every contact from before circles does.
// 3. Alice puts Bob into Business: the page says that what he got stays with him; his copy of
//    her card holds only her name and work email now, not her home address or private email,
//    also not in the flat fields that older app versions read.
// 4. Alice moves Bob to Family: he gets everything again.
// A second test: a new code gives the whole card, until Alice makes Business the default in
// Settings (the QR dialog says so); Carol, who opens a code then, gets Business's fields;
// Alice lets Business see her home address in Settings, and Carol gets it.
// A third test: on a phone Settings shows one circle at a time, with a bar that keeps
// "Save circles" in view above the navigation (#110).

const people = {
	alice: { first: 'Alice', last: 'Wolkenfabrik', city: 'Musterstadt' },
	bob: { first: 'Bob', last: 'Stromwerk', email: 'bob@example.com' }
};

test('a contact gets what their circle shows', async ({ browser }) => {
	test.setTimeout(480000);
	const alice = await newPerson(browser, people.alice);
	let bob;
	try {
		await test.step('Alice adds a private and a work email to her card; her address is Home', async () => {
			const { page } = alice;
			await editMyCard(page);
			// the first email field is there from the start
			await page.getByLabel('Email 1', { exact: true }).fill('alice@example.com');
			await page.getByRole('button', { name: 'Add email' }).click();
			await page.getByLabel('Email 2', { exact: true }).fill('alice@home.example');
			await expect(page.getByLabel('Label of email 2')).toHaveValue('private');
			await expect(page.getByLabel('Label of address 1')).toHaveValue('home');
			await page.getByRole('button', { name: 'Update' }).click();
			await showProfile(page);
			await expect(page.getByTestId('my-card-details')).toContainText('alice@home.example');
		});

		await test.step('Alice and Bob exchange cards through a code for the whole card: Bob gets all of it', async () => {
			bob = await openLink(browser, await invitationLink(alice.page, { circle: '' }));
			await fillOnboardingCard(bob.page, people.bob);
			await bob.page.getByRole('button', { name: `Save and share with ${people.alice.first}` }).click({ timeout: 120000 });
			await expect.poll(async () => (await listedContacts(bob.page)).join(' | '), { timeout: 120000 }).toContain(people.alice.last);
			await expect.poll(async () => (await listedContacts(alice.page)).join(' | '), { timeout: 120000 }).toContain(people.bob.last);
			await expect.poll(() => cardOf(bob.page, alice.did), { timeout: 60000 }).toMatchObject({ city: people.alice.city });
			const card = await cardOf(bob.page, alice.did);
			expect(card.emails.map((it) => it.value)).toEqual(['alice@example.com', 'alice@home.example']);
		});

		await test.step('Alice puts Bob into Business: he gets her name and work email only', async () => {
			await openContact(alice.page, people.bob.last);
			const circle = alice.page.getByTestId('contact-circle');
			await expect(circle.getByLabel('Circle')).toHaveValue('');
			await circle.getByLabel('Circle').selectOption('business');
			await expect(circle).toContainText('What Bob already received stays with them.');
			await expect
				.poll(async () => (await cardOf(bob.page, alice.did))?.emails?.map((it) => it.value), { timeout: 120000, message: 'her card for Business' })
				.toEqual(['alice@example.com']);
			const card = await cardOf(bob.page, alice.did);
			expect(card).toMatchObject({ firstName: people.alice.first, lastName: people.alice.last, email: 'alice@example.com', city: '', street: '' });
			expect(card.addresses).toEqual([]);
			expect(JSON.stringify(card)).not.toContain('alice@home.example');
			expect(JSON.stringify(card)).not.toContain(people.alice.city);
			// on his page of hers
			await openContact(bob.page, people.alice.last);
			await expect(bob.page.getByTestId('contact-details')).not.toContainText(people.alice.city);
			await expect(bob.page.getByTestId('contact-details')).toContainText('alice@example.com');
		});

		await test.step('Alice moves Bob to Family: he gets everything again', async () => {
			await alice.page.getByTestId('contact-circle').getByLabel('Circle').selectOption('family');
			await expect(alice.page.getByTestId('contact-circle')).not.toContainText('stays with them');
			await expect
				.poll(async () => (await cardOf(bob.page, alice.did))?.city, { timeout: 120000, message: 'her whole card again' })
				.toBe(people.alice.city);
			expect((await cardOf(bob.page, alice.did)).emails).toHaveLength(2);
			// the circle is in her book, sealed, not on Bob's card of hers
			expect(JSON.stringify(await cardOf(bob.page, alice.did))).not.toContain('family');
		});

		await test.step('the circles above her contact list: a circle shows its contacts, swiping keeps to it', async () => {
			const { page } = alice;
			// Dora, kept by hand, is in no circle
			await page.getByRole('link', { name: 'Contacts' }).click();
			await page.getByRole('button', { name: 'Add contact' }).click();
			await page.getByPlaceholder('Enter firstname...').fill('Dora');
			await page.getByPlaceholder('Enter lastname...').fill('Beispiel');
			await page.getByRole('button', { name: 'Save', exact: true }).click();
			await page.getByRole('link', { name: 'Contacts' }).click();
			const chips = page.getByTestId('circle-chips');
			const chip = (name) => chips.getByRole('radio', { name: new RegExp(`^${name} \\d+$`) });
			await expect(chips.getByRole('radio')).toHaveText(['All 2', 'Family 1', 'No circle 1']);
			await expect(chip('All')).toHaveAttribute('aria-checked', 'true');
			const listed = () => page.getByTestId('contact-row').allTextContents();
			await chip('Family').click();
			await expect.poll(listed).toEqual([expect.stringContaining(people.bob.last)]);
			await chip('No circle').click();
			await expect.poll(listed).toEqual([expect.stringContaining('Dora Beispiel')]);
			// the arrow keys move between the chips; the chip chosen stays when she comes back
			await chip('No circle').press('ArrowLeft');
			await expect(chip('Family')).toHaveAttribute('aria-checked', 'true');
			await page.getByRole('link', { name: 'Settings' }).click();
			await page.getByRole('link', { name: 'Contacts' }).click();
			await expect(chip('Family')).toHaveAttribute('aria-checked', 'true');
			await expect.poll(listed).toEqual([expect.stringContaining(people.bob.last)]);
			// a contact's page leafs through the circle chosen only: Bob has nobody beside him
			await page.getByTestId('contact-row').first().click();
			await page.keyboard.press('ArrowRight');
			await expect(page.getByTestId('contact-tabs')).toHaveAttribute('aria-label', /Bob Stromwerk/);
			await chip('All').click();
			await expect.poll(listed).toHaveLength(2);
			// Edit circles leads to Settings
			await expect(chips.getByRole('link', { name: 'Edit circles' })).toHaveAttribute('href', '#/settings/circles');
		});
	} finally {
		await Promise.all([alice.close(), bob?.close()]);
	}
});

test('Settings: the circle for a new code, and what a circle sees', async ({ browser }) => {
	test.setTimeout(480000);
	const alice = await newPerson(browser, people.alice);
	let carol;
	try {
		await test.step('Alice adds a work email; in Settings she makes Business the circle for a new code', async () => {
			const { page } = alice;
			await editMyCard(page);
			await page.getByLabel('Email 1', { exact: true }).fill('alice@example.com');
			await page.getByRole('button', { name: 'Update' }).click();
			await showProfile(page);
			await expect(page.getByTestId('my-card-details')).toContainText('alice@example.com');
			await openSettings(page, 'circles');
			const settings = page.getByTestId('circle-settings');
			await expect(settings.getByRole('columnheader')).toHaveText(['Field', 'Family', 'Friends', 'Acquaintances', 'Business']);
			// the name is always on the card: its row says so, with no checkbox to take it off
			const nameRow = settings.getByRole('row').filter({ has: page.getByRole('rowheader', { name: 'Name', exact: true }) });
			await expect(nameRow.getByRole('cell')).toHaveText(['always', 'always', 'always', 'always']);
			await expect(nameRow.getByRole('checkbox')).toHaveCount(0);
			// a new address book: a new code gives the whole card
			await expect(settings.getByLabel('A new code is for')).toHaveValue('');
			await expect(settings.getByRole('checkbox', { name: 'Business sees Address · Home' })).not.toBeChecked();
			await expect(settings.getByRole('checkbox', { name: 'Business sees Email · Work' })).toBeChecked();
			await expect(settings.getByRole('button', { name: 'Save circles' })).toHaveCount(0);
			await settings.getByLabel('A new code is for').selectOption('business');
			await expect(settings.getByTestId('circles-save-bar')).toContainText('1 change, not saved yet');
			await settings.getByRole('button', { name: 'Save circles' }).click();
			await expect(settings.getByRole('button', { name: 'Save circles' })).toHaveCount(0);
		});

		await test.step('the start screen: the code is for Business, the card shows what Business gets, and the dialog says so', async () => {
			const { page } = alice;
			await page.getByRole('link', { name: 'Exchange' }).click();
			const circles = page.getByTestId('code-circles');
			await expect(circles.getByRole('radio')).toHaveCount(5);
			await expect(circles.getByRole('radio', { name: 'Business' })).toBeChecked();
			await expect(page.getByTestId('code-shows')).toContainText('Left out: ');
			await expect(page.getByTestId('code-shows')).toContainText('Address · Home');
			// another circle, chosen here: kept on this device, also when the screen is left
			await chooseCodeCircle(page, 'family');
			await expect(page.getByTestId('code-shows')).toHaveText('The card above shows what they get: all your details.');
			await page.getByRole('link', { name: 'Contacts' }).click();
			await page.getByRole('link', { name: 'Exchange' }).click();
			await expect(circles.getByRole('radio', { name: 'Family' })).toBeChecked();
			expect(await page.evaluate(() => Object.values(JSON.parse(localStorage.getItem('decontact.active-circle.v1') ?? '{}')))).toEqual(['family']);
			await chooseCodeCircle(page, 'business');
			await page.getByRole('button', { name: 'Show my code' }).click();
			await expect(page.getByTestId('qr-for')).toContainText('for Business');
			await page.getByTestId('qr-change').click();
			await expect(page.locator('img.qrcode')).toHaveCount(0);
		});

		await test.step('Carol opens the code: she is in Business and gets the work email, not the home address', async () => {
			carol = await openLink(browser, await invitationLink(alice.page));
			await fillOnboardingCard(carol.page, { email: 'carol@example.com', first: 'Carol', last: 'Beispiel' });
			await carol.page.getByRole('button', { name: `Save and share with ${people.alice.first}` }).click({ timeout: 120000 });
			await expect.poll(() => cardOf(carol.page, alice.did), { timeout: 120000 }).toMatchObject({ email: 'alice@example.com' });
			expect(await cardOf(carol.page, alice.did)).toMatchObject({ city: '', addresses: [] });
			await expect.poll(async () => (await listedContacts(alice.page)).join(' | '), { timeout: 120000 }).toContain('Beispiel');
			await openContact(alice.page, 'Beispiel');
			await expect(alice.page.getByTestId('contact-circle').getByLabel('Circle')).toHaveValue('business');
		});

		await test.step('Alice lets Business see her home address: Carol gets it', async () => {
			const { page } = alice;
			await openSettings(page, 'circles');
			const settings = page.getByTestId('circle-settings');
			await settings.getByRole('checkbox', { name: 'Business sees Address · Home' }).check();
			await expect(settings.getByTestId('circles-save-bar')).toContainText('1 change, not saved yet');
			await settings.getByRole('button', { name: 'Save circles' }).click();
			await expect(page.getByText('Circles saved.')).toBeVisible();
			await expect(settings.getByRole('button', { name: 'Save circles' })).toHaveCount(0);
			await expect
				.poll(async () => (await cardOf(carol.page, alice.did))?.city, { timeout: 120000, message: 'her home address for Business' })
				.toBe(people.alice.city);
		});

		await test.step('Alice removes Business: Settings asks where Carol and new codes go; Carol gets what that circle shows', async () => {
			const { page } = alice;
			const settings = page.getByTestId('circle-settings');
			await settings.getByRole('button', { name: 'Remove the circle Business' }).click();
			const removing = settings.getByTestId('circle-removing');
			await expect(removing).toContainText('1 contact is in Business.');
			await expect(removing).toContainText('New codes are for Business.');
			// the circle that shows the fewest fields is offered first
			await expect(removing.getByLabel('Move to')).toHaveValue('acquaintances');
			// nothing is removed before she says so
			await expect(settings.getByRole('columnheader')).toHaveText(['Field', 'Family', 'Friends', 'Acquaintances', 'Business']);
			await removing.getByRole('button', { name: 'Remove the circle', exact: true }).click();
			await expect(settings.getByRole('columnheader')).toHaveText(['Field', 'Family', 'Friends', 'Acquaintances']);
			await expect(settings.getByLabel('A new code is for')).toHaveValue('acquaintances');
			// the circle gone, and new codes for another one
			await expect(settings.getByTestId('circles-save-bar')).toContainText('2 changes, not saved yet');
			await settings.getByRole('button', { name: 'Save circles' }).click();
			await expect(page.getByText('Circles saved.')).toBeVisible();
			// Acquaintances sees no address: the city goes, the email stays
			await expect
				.poll(async () => (await cardOf(carol.page, alice.did))?.city, { timeout: 120000, message: 'her card for Acquaintances' })
				.toBe('');
			expect(await cardOf(carol.page, alice.did)).toMatchObject({ email: 'alice@example.com', addresses: [] });
			await openContact(page, 'Beispiel');
			await expect(page.getByTestId('contact-circle').getByLabel('Circle')).toHaveValue('acquaintances');
		});
	} finally {
		await Promise.all([alice.close(), carol?.close()]);
	}
});

test('Settings on a phone: one circle at a time, and Save circles above the navigation', async ({ browser }) => {
	test.setTimeout(240000);
	const alice = await newPerson(browser, people.alice);
	try {
		const { page } = alice;
		const phone = DEVICES[0];
		await page.setViewportSize(size(phone));
		const settings = page.getByTestId('circle-settings');
		const bar = settings.getByTestId('circles-save-bar');

		await test.step('the circles to choose from, then what the one chosen sees; no matrix', async () => {
			await openSettings(page, 'circles');
			await expect(settings).toHaveAttribute('data-layout', 'one-circle');
			await expect(settings.getByRole('region', { name: 'What each circle sees' })).toHaveCount(0);
			const choice = settings.getByRole('group', { name: 'Circle' });
			await expect(choice.getByRole('button')).toHaveText(['Family', 'Friends', 'Acquaintances', 'Business']);
			await expect(choice.getByRole('button', { name: 'Family' })).toHaveAttribute('aria-pressed', 'true');
			await expect(settings.getByRole('heading', { name: 'Family sees' })).toBeVisible();
			// the name: always, no checkbox
			await expect(settings.getByTestId('circle-shown').getByRole('listitem').first()).toHaveText(/^Name\s*always$/);
			await expect(settings.getByRole('checkbox', { name: 'Family sees Name' })).toHaveCount(0);
			await choice.getByRole('button', { name: 'Business' }).click();
			await expect(choice.getByRole('button', { name: 'Business' })).toHaveAttribute('aria-pressed', 'true');
			await expect(settings.getByRole('heading', { name: 'Business sees' })).toBeVisible();
			await expect(settings.getByRole('checkbox', { name: 'Business sees Email · Work' })).toBeChecked();
			await expect(bar).toHaveCount(0);
		});

		await test.step('a change: the bar with Save circles stays in view, above the navigation', async () => {
			await settings.getByRole('checkbox', { name: 'Business sees Address · Home' }).check();
			await expect(bar).toContainText('1 change, not saved yet');
			await page.evaluate(() => window.scrollTo(0, 0));
			await expect(bar.getByRole('button', { name: 'Save circles' })).toBeInViewport();
			const barBox = await bar.boundingBox();
			const navBox = await page.getByTestId('main-nav').boundingBox();
			expect(barBox.y + barBox.height, 'the bar ends above the navigation').toBeLessThanOrEqual(navBox.y);
			expect(barBox.width, 'the bar spans the screen').toBe(phone.width);
		});

		await test.step('renaming, adding and removing a circle', async () => {
			await settings.getByRole('button', { name: 'Rename Business' }).click();
			const name = settings.getByLabel('Name of circle 4');
			await expect(name).toBeFocused();
			await name.fill('Stromwerk');
			await expect(settings.getByRole('heading', { name: 'Stromwerk sees' })).toBeVisible();
			await name.press('Enter');
			await expect(name).toHaveCount(0);
			await expect(settings.getByRole('button', { name: 'Rename Stromwerk' })).toBeFocused();
			await expect(bar).toContainText('2 changes, not saved yet');
			// Escape keeps the name it had
			await settings.getByRole('button', { name: 'Rename Stromwerk' }).click();
			await name.fill('Wolkenfabrik');
			await name.press('Escape');
			await expect(settings.getByRole('button', { name: 'Rename Stromwerk' })).toBeFocused();

			await settings.getByRole('button', { name: 'Add circle' }).click();
			await expect(settings.getByRole('group', { name: 'Circle' }).getByRole('button', { name: 'Circle 5' })).toHaveAttribute('aria-pressed', 'true');
			await expect(settings.getByRole('heading', { name: 'Circle 5 sees' })).toBeVisible();
			await expect(bar).toContainText('3 changes, not saved yet');
			// nobody is in it, nor are new codes for it: it goes at once
			await settings.getByRole('button', { name: 'Remove the circle Circle 5' }).click();
			await expect(settings.getByRole('group', { name: 'Circle' }).getByRole('button')).toHaveText(['Family', 'Friends', 'Acquaintances', 'Stromwerk']);
			await expect(bar).toContainText('2 changes, not saved yet');
		});

		await test.step('saved: the bar goes; from the open Fold on the same circles as a matrix', async () => {
			await bar.getByRole('button', { name: 'Save circles' }).click();
			await expect(page.getByText('Circles saved.')).toBeVisible();
			await expect(bar).toHaveCount(0);
			await page.setViewportSize(size(DEVICES[2]));
			await expect(settings).toHaveAttribute('data-layout', 'matrix');
			await expect(settings.getByRole('columnheader')).toHaveText(['Field', 'Family', 'Friends', 'Acquaintances', 'Stromwerk']);
			await expect(settings.getByRole('checkbox', { name: 'Stromwerk sees Address · Home' })).toBeChecked();
			await expect(settings.getByLabel('Name of circle 4')).toHaveValue('Stromwerk');
		});
	} finally {
		await alice.close();
	}
});

/** the card of `did` in this browser's own book, as it opens */
function cardOf(page, did) {
	return page.evaluate(async (did) => {
		if (!window.mydb) return undefined;
		const card = (await window.mydb.all())
			.map((record) => record.value)
			.find((value) => value.owner === did && value.firstName !== 'invited' && !value.subscriber);
		return card ? JSON.parse(JSON.stringify(card)) : undefined;
	}, did);
}
