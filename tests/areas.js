// Which end-to-end specs a change needs (scripts/tests-for-changes.mjs reads these tables;
// docs/development.md, "Tests by area").
//
// A pull request runs the specs of the areas its files belong to, not all of them. Two
// tables say which:
//   SPEC_AREAS    each spec in tests/*.spec.js → the areas it exercises
//   SOURCE_AREAS  each file of the repository  → the areas whose specs it can break
// A changed spec runs itself. A file no line of SOURCE_AREAS knows runs every spec, and so
// does a file that cannot be narrowed safely (EVERYTHING). A push to main always runs every
// spec, before the deploy.
//
// A new spec gets a line in SPEC_AREAS: scripts/tests-for-changes.spec.js fails without it.

/** the areas, and what a spec in each of them is about */
export const AREAS = {
	identity:
		'passkeys, the vault, recovery words, a second device, the temporary identity and its tabs, securing afterwards',
	exchange:
		'requests and answers, invitation links and codes, the onboarding, who may write, removing and no longer sharing',
	card: 'a card and what it holds: entries, the own card, circles, notes, the photo, the vCard, duplicates, the contact list and page',
	network:
		'relays and reservations, the peers toggletip, the search for relays, what comes from a relay while the other app is closed',
	shell:
		'the frame around it all: settings, theme, language, layout, PWA and installing, the update banner, the Content-Security-Policy',
	apps: 'other apps connected to the address book: pairing by link or code, the scopes granted, what they may search, read and add, form links they ask for, connecting again, disconnecting',
	screens:
		'the tours of every screen at every width, light and dark: axe and the screenshots. Every component and stylesheet runs them'
};

/** every spec in tests/, by file name, with the areas it exercises */
export const SPEC_AREAS = {
	'Accessibility.spec.js': ['screens'],
	'ActionsInSight.spec.js': ['card', 'screens'],
	'ConnectedApps.spec.js': ['apps'],
	'AddressArrives.spec.js': ['exchange', 'network'],
	'BasicAddressExchange.spec.js': ['exchange', 'card'],
	'BusinessCards.spec.js': ['card', 'exchange'],
	'EarlierBusinessCards.spec.js': ['card'],
	'StaleCardForm.spec.js': ['card'],
	'CardChangeOffline.spec.js': ['exchange', 'network'],
	'CardEntries.spec.js': ['card'],
	'CardMedia.spec.js': ['card', 'exchange', 'network'],
	'CardViewer.spec.js': ['card', 'exchange'],
	'ChristmasCard.spec.js': ['card', 'exchange'],
	'CardCircles.spec.js': ['card'],
	'CircleAddedLater.spec.js': ['card'],
	'Circles.spec.js': ['card'],
	'ContactPanes.spec.js': ['card', 'shell'],
	'ContactsHead.spec.js': ['card', 'shell', 'exchange'],
	'ContactsMove.spec.js': ['exchange', 'card'],
	'ContactPhoto.spec.js': ['card', 'exchange'],
	'ContactRequestSecurity.spec.js': ['exchange', 'identity'],
	'Csp.spec.js': ['shell'],
	'DesignSet.spec.js': ['card', 'exchange', 'network'],
	'MyDesigns.spec.js': ['card'],
	'DesignCollection.spec.js': ['card', 'exchange', 'network'],
	'Encryption.spec.js': ['exchange'],
	'ExchangeDone.spec.js': ['exchange'],
	'FirefoxInvitee.spec.js': ['exchange'],
	'InstallOnAndroid.spec.js': ['identity', 'shell'],
	'InstallOnIphone.spec.js': ['identity', 'shell'],
	'InvitationAgain.spec.js': ['identity', 'exchange'],
	'InvitationPage.spec.js': ['exchange', 'shell'],
	'InvitationProfiles.spec.js': ['exchange', 'card'],
	'InvitationRelay.spec.js': ['exchange', 'network'],
	'InvitationTabs.spec.js': ['identity', 'exchange'],
	'InvitationTwice.spec.js': ['exchange', 'card'],
	'KnownAgain.spec.js': ['exchange', 'card'],
	'Language.spec.js': ['shell'],
	'Layout.spec.js': ['shell', 'screens'],
	'LegalTexts.spec.js': ['shell', 'identity'],
	'MyDevicesAutoSync.spec.js': ['identity', 'network'],
	'RecoveryWordsFromNetwork.spec.js': ['identity', 'network'],
	'Notes.spec.js': ['card'],
	'NoticesRoom.spec.js': ['exchange', 'shell'],
	'OfflineInvitation.spec.js': ['exchange', 'network'],
	'Onboarding.spec.js': ['exchange'],
	'OnboardingToInstalledApp.spec.js': ['identity', 'exchange', 'shell'],
	'OwnCard.spec.js': ['card'],
	'OwnRelay.spec.js': ['network'],
	'Passkeys.spec.js': ['identity'],
	'PeerRelays.spec.js': ['network'],
	'PeersToggletip.spec.js': ['network'],
	'PhotoCrop.spec.js': ['card'],
	'PostLink.spec.js': ['exchange', 'network'],
	'FormLinks.spec.js': ['exchange', 'card', 'network', 'apps'],
	'Pwa.spec.js': ['shell'],
	'QrScan.spec.js': ['exchange'],
	'RelayStart.spec.js': ['network'],
	'RelayAfterAnHour.spec.js': ['network'],
	'Reconnect.spec.js': ['network'],
	'RelayCircle.spec.js': ['network'],
	'RelaySearch.spec.js': ['network'],
	'RemoveOrStopSharing.spec.js': ['exchange', 'card'],
	'RemovedContactBook.spec.js': ['exchange', 'network'],
	'Screens.spec.js': ['screens'],
	'Settings.spec.js': ['shell', 'network'],
	'Theme.spec.js': ['shell'],
	'TwoRelays.spec.js': ['network', 'exchange'],
	'UpdateAfterMove.spec.js': ['exchange', 'network'],
	'UpdateBanner.spec.js': ['shell', 'identity'],
	'VCard.spec.js': ['card', 'exchange', 'shell'],
	'WriteAccess.spec.js': ['exchange', 'network']
};

/** every spec and the unit tests: the change cannot be narrowed safely */
export const EVERYTHING = 'everything';
/** the unit tests, no end-to-end spec: no page of the app is built from it */
export const UNIT = 'unit';
/** no test at all: nothing the tests run reads it */
export const NOTHING = 'nothing';

/**
 * A component's areas, and the tours: a change to what a screen shows can bring an axe
 * finding or a sideways scroll at one of the widths.
 *
 * @param {string[]} areas
 * @param {string[]} names file names in src/lib/components
 * @returns {[string, string[]][]}
 */
const components = (areas, names) =>
	names.map((name) => [`src/lib/components/${name}`, [...areas, 'screens']]);

/**
 * What a changed file needs: `[files, needs, why]`, the first line that fits counts.
 * `files` is a path, with `*` for anything but a slash and `**` for anything.
 * `needs` is EVERYTHING, UNIT, NOTHING, or the areas whose specs run (with the unit tests).
 *
 * @type {[files: string, needs: string | string[], why?: string][]}
 */
export const SOURCE_AREAS = [
	// --- unit tests beside their module, and the browser unit tests: they run themselves
	['src/**/*.spec.js', UNIT],
	['scripts/**/*.spec.js', UNIT],
	['packages/**/*.spec.js', UNIT],

	// --- what cannot be narrowed safely
	['package.json', EVERYTHING, 'the dependencies and the scripts'],
	['pnpm-lock.yaml', EVERYTHING, 'the dependencies'],
	['pnpm-workspace.yaml', EVERYTHING, 'the dependencies'],
	['.npmrc', EVERYTHING, 'the dependencies'],
	['patches/**', EVERYTHING, 'a patched dependency'],
	['vite.config.js', EVERYTHING, 'the build of the app and the unit tests'],
	['playwright.config.js', EVERYTHING, 'how every spec runs'],
	['playwright.unit.config.js', EVERYTHING, 'how the browser unit tests run'],
	['.github/workflows/main.yml', EVERYTHING, 'the workflow that runs the tests'],
	['tests/areas.js', EVERYTHING, 'these tables'],
	['scripts/tests-for-changes.mjs', EVERYTHING, 'the selection itself'],
	// the app on the other side of ConnectedApps.spec.js only
	['tests/helpers/ucep-app.js', ['apps']],
	['tests/helpers/**', EVERYTHING, 'the helpers of nearly every spec'],
	['tests/start-e2e-server.mjs', EVERYTHING, 'the relay and the build every spec runs against'],
	['src/relay.js', EVERYTHING, "the suite's relay"],
	['src/relay-circle.js', EVERYTHING, "the suite's relay loads it"],
	// whose books a relay of one's own keeps (#273): the relay answers it, the app tells it
	['src/lib/network/circle-list.js', EVERYTHING, "the suite's relay loads it"],
	[
		'packages/orbitdb-access-controller-decontact/index.js',
		EVERYTHING,
		'who may write what, in every browser and on the relay'
	],
	['packages/orbitdb-access-controller-decontact/package.json', EVERYTHING, 'the dependencies'],
	[
		'src/lib/network/p2p-operations.js',
		EVERYTHING,
		'start-up, requests, card updates and removing: imported almost everywhere'
	],
	['src/lib/network/getIdendityAndCreateOrbitDB.js', EVERYTHING, 'how every address book opens'],
	['src/lib/network/open-once.js', EVERYTHING, 'how every address book opens'],
	['src/lib/network/e2e-hook.js', EVERYTHING, 'the hook the specs reach the app through'],
	['src/lib/identity/session.js', EVERYTHING, 'the open vault of every page'],
	['src/stores.js', EVERYTHING, 'state nearly every component reads'],
	['src/operations.js', EVERYTHING, 'saving and deleting cards, from every form'],
	['src/utils/utils.js', EVERYTHING, 'used across every area'],
	['src/routes/+layout.svelte', EVERYTHING, 'the frame and start-up of every page'],
	['src/routes/+page.svelte', EVERYTHING, 'the four places and every dialog'],
	['src/routes/+layout.js', EVERYTHING, 'how every page is built'],
	['src/routes/+page.js', EVERYTHING, 'how every page is built'],
	['src/routes/router.js', EVERYTHING, 'every address in the app'],
	['src/app.html', EVERYTHING, 'the page every spec loads'],
	['src/service-worker.js', EVERYTHING, 'it answers every request of every page'],
	['src/lib/csp.js', EVERYTHING, 'every spec fails on what the policy refuses'],
	// … unless its diff can be read: then the specs that look for a text it changed
	// (scripts/tests-for-changes.mjs, englishChanges)
	['src/lib/i18n/en.js', EVERYTHING, 'the specs find buttons and texts by their English wording'],
	['src/lib/i18n/index.js', EVERYTHING, 'every text on every screen'],
	['src/lib/i18n/locale.svelte.js', EVERYTHING, 'every text on every screen'],

	// --- what no test reads, but for the business card designs, which the card specs import
	['docs/templates/**', ['card']],
	['docs/**', NOTHING],
	['*.md', NOTHING],
	['LICENSE', NOTHING],
	['packages/*/LICENSE', NOTHING],
	['packages/*/*.md', NOTHING],
	['Dockerfile', NOTHING],
	// the Compose file and settings for a relay on a server (docs/run-a-relay.md): no code
	['relay/**', NOTHING],
	['.env.example', NOTHING],
	['.gitignore', NOTHING],
	// formatting and lint are no step of the workflow
	['.prettierrc', NOTHING],
	['.prettierignore', NOTHING],
	['.eslintrc.cjs', NOTHING],
	['.eslintignore', NOTHING],
	['eslint/**', NOTHING],
	// the build for IPFS, the brand images and the README's pictures: made by hand
	['ipfs_fixes/**', NOTHING],
	['scripts/brand/**', NOTHING],
	['scripts/render-brand-images.mjs', NOTHING],
	['scripts/readme-screens.mjs', NOTHING],
	// Alice and Bob on two networks: a workflow of its own, started by hand
	['.github/workflows/remote-replication.yml', NOTHING],
	// a preview of a branch on Aleph IPFS: a workflow of its own, it runs no spec
	['.github/workflows/aleph-preview.yml', NOTHING],
	['scripts/check-preview.mjs', NOTHING],
	['.github/workflows/readme-screens.yml', NOTHING],
	// the templates' check: its unit test runs every template, as the templates' own area does
	['scripts/check-template.mjs', ['card']],
	['playwright.remote.config.js', NOTHING],
	['tests/remote/**', NOTHING],

	// --- the unit tests only
	// the check of the production build, which the workflow runs with every change of code
	['scripts/check-production-build.mjs', UNIT],
	['scripts/test-hooks.js', UNIT],
	// the load test of a relay (docs/relays.md): run by hand, no spec starts it
	['scripts/relay-load.mjs', UNIT],
	['scripts/relay-load/**', UNIT],
	// imported by nothing in the app
	['src/lib/doichain/**', UNIT],

	// --- identity
	// the temporary identity of an invitation link, and its tabs
	['src/lib/identity/temporary.js', ['identity', 'exchange']],
	// the DID a contact has in one book alone (#273): every card written into a book of somebody else's
	['src/lib/identity/pairwise.js', ['identity', 'exchange', 'card', 'network']],
	['src/lib/identity/tab-handover.js', ['identity', 'exchange']],
	['src/lib/identity/**', ['identity']],
	// the vault and every request are sealed with it, and every card in every book
	['src/lib/encryption/**', ['identity', 'exchange', 'card']],
	...components(
		['identity', 'shell'],
		// the first screen, the offer to secure, and a section of Settings
		['PasskeyGate.svelte', 'SecureOffer.svelte', 'PasskeySettings.svelte']
	),
	...components(['identity'], ['RecoveryWordsDraft.svelte']),
	['src/lib/components/passkey-name.js', ['identity']],

	// --- exchange
	// the request/answer protocol and what it keeps; the network specs do not depend on these
	['src/lib/network/answered.js', ['exchange']],
	['src/lib/network/arrivals.js', ['exchange']],
	['src/lib/network/book-owner.js', ['exchange']],
	// contacts from before #273 move under a DID for one book alone
	['src/lib/network/moves.js', ['exchange', 'card']],
	// who signs a write into somebody's book (#273)
	['src/lib/network/book-writer.js', ['exchange', 'card', 'network']],
	['src/lib/network/contact-address.js', ['exchange']],
	['src/lib/network/contact-messages.js', ['exchange']],
	['src/lib/network/contact-protocol.js', ['exchange', 'network']],
	['src/lib/network/devices.js', ['exchange']],
	['src/lib/network/exchanges.js', ['exchange']],
	// the mailbox of an invitation link, on the relay (#163)
	['src/lib/network/link-mail.js', ['exchange']],
	// a card's sound and film, fetched by CID with the app's own Helia (#236)
	['src/lib/network/media-blocks.js', ['card', 'network']],
	['src/lib/network/link-mailbox.js', ['exchange', 'network']],
	['src/lib/network/link-outcomes.js', ['exchange']],
	['src/lib/network/readiness.js', ['exchange']],
	['src/lib/network/revocations.js', ['exchange']],
	['src/lib/interfaces.js', ['exchange']],
	// links in codes, device links and vCards
	['src/lib/app-url.js', ['exchange', 'identity', 'card']],
	// the code of an invitation, and of a device link
	['src/lib/qr/**', ['exchange', 'identity']],
	...components(['exchange', 'identity'], ['QrCodeImage.svelte']),
	...components(
		['exchange'],
		[
			'AddressModal.svelte',
			'Exchange.svelte',
			'ExchangeNotices.svelte',
			'QrScanner.svelte',
			'ReadinessList.svelte'
		]
	),
	// the code's circle
	...components(['exchange', 'card'], ['QRCodeModal.svelte']),
	// the invitee's form: their card, their temporary identity
	...components(['exchange', 'card', 'identity'], ['OnBoarding.svelte']),
	// a form link (lib/forms): the page whoever opens it sees, and its section of Settings
	// what a connected app asks for links from too (lib/apps/form-link-requests.js)
	['src/lib/forms/**', ['exchange', 'card', 'apps']],
	...components(['exchange', 'card'], ['FormPage.svelte']),
	...components(['exchange', 'shell', 'apps'], ['FormsSettings.svelte', 'FormPreview.svelte']),
	// the inviter's card on its way: the step it is at in one line, the steps on a tap
	...components(['exchange'], ['CardArriving.svelte']),
	['src/lib/network/onboarding-steps.js', ['exchange']],
	// an invitation in an app's own browser: the way into the phone's browser first
	...components(['exchange'], ['InAppBrowserHint.svelte']),
	['src/lib/pwa/in-app-browser.js', ['exchange', 'shell']],
	// the request dialog; the update banner waits while it is open
	['src/lib/components/addressModal.js', ['exchange', 'shell']],

	// --- card
	// what a code or a request carries of the card, and the invitee's form
	['src/lib/card/circles.js', ['card', 'exchange']],
	['src/lib/card/active-circle.js', ['card', 'exchange']],
	['src/lib/card/active-business-card.js', ['card', 'exchange']],
	// our card as a contact gets it (cardForContact), and the text of a request's name
	['src/lib/card/business-cards.js', ['card', 'exchange']],
	['src/lib/card/text.js', ['card', 'exchange']],
	// business cards as pictures: on My card, a contact's page, the invitee's form, behind the code
	['src/lib/card-template/**', ['card', 'exchange']],
	['src/lib/fonts/**', ['card']],
	['tests/fixtures/fonts/**', ['card']],
	['tests/fixtures/plain-relay.mjs', ['network']],
	['src/lib/card/entries.js', ['card', 'exchange']],
	// the country of an address: on every card, and on the invitee's form
	['src/lib/card/countries.js', ['card', 'exchange']],
	['src/lib/card/own.js', ['card', 'exchange']],
	// the apps on a card (#341): what a contact's copy of our card gets, and what a connected app lists
	['src/lib/card/card-apps.js', ['card', 'exchange', 'apps']],
	['src/lib/card/**', ['card']],
	// other apps connected to the address book (docs/connected-apps.md)
	['src/lib/apps/**', ['apps']],
	...components(['apps'], ['ConnectedAppsSettings.svelte', 'PairingRequest.svelte', 'TemplateQuestion.svelte']),
	// the apps we show on our card, in Settings, and those a contact shows, on their page
	...components(['apps', 'card'], ['CardAppsSettings.svelte', 'ContactApps.svelte']),
	['src/lib/photo/**', ['card']],
	// the inviter's card on the whole screen, on the invitee's form too
	...components(['card', 'exchange'], ['BusinessCard.svelte', 'CardViewer.svelte']),
	// the list of countries: in the card form and on the invitee's form
	...components(['card', 'exchange'], ['CountryPicker.svelte']),
	...components(
		['card'],
		[
			'CardEntries.svelte',
			'ContactBusinessCard.svelte',
			'DesignPicker.svelte',
			'EntriesEditor.svelte',
			'CardRecipients.svelte',
			'ContactCircle.svelte',
			'ContactForm.svelte',
			'ContactList.svelte',
			'ContactNotes.svelte',
			'ContactPage.svelte',
			'ContactPhoto.svelte',
			'MergeDialog.svelte',
			'MyCard.svelte',
			'PhotoCrop.svelte',
			'VCardButton.svelte'
		]
	),
	// sections of Settings
	...components(
		['card', 'shell'],
		['CircleSettings.svelte', 'ChoiceSwitch.svelte', 'DeveloperSettings.svelte']
	),

	// --- network
	// who is connected and how, as the toggletip and My card show it
	['src/lib/network/peer-list.js', ['network', 'card']],
	// collections of designs on IPFS (#240), fetched over bitswap
	['src/lib/network/design-blocks.js', ['card', 'network']],
	// everything else there dials, reserves or replicates: an exchange depends on it
	['src/lib/network/**', ['network', 'exchange']],
	['src/config.js', ['network', 'exchange']],
	// the browser's net for @le-space/ui, which starts a relay of one's own (vite.config.js)
	['src/lib/polyfills/**', ['network']],
	...components(
		['network'],
		['OwnRelayOffer.svelte', 'OwnRelays.svelte', 'PeerList.svelte', 'PeersStatus.svelte', 'RelayStart.svelte', 'RelaySearch.svelte', 'Statistics.svelte']
	),
	...components(['network', 'shell'], ['NetworkSettings.svelte']),

	// --- shell
	// the German texts: the specs that switch to German are in these two
	['src/lib/i18n/de.js', ['shell', 'screens']],
	// the texts of every other language: Language.spec.js starts the app in each of them
	['src/lib/i18n/es.js', ['shell']],
	['src/lib/i18n/fr.js', ['shell']],
	['src/lib/i18n/hi.js', ['shell']],
	['src/lib/i18n/it.js', ['shell']],
	['src/lib/i18n/ru.js', ['shell']],
	['src/lib/i18n/zh.js', ['shell']],
	['src/lib/theme.js', ['shell', 'screens']],
	['static/theme.js', ['shell', 'screens']],
	['src/lib/accent.css', ['shell', 'screens']],
	['src/lib/fonts.css', ['shell', 'screens']],
	['static/fonts/**', ['shell', 'screens']],
	['src/lib/settings-sections.js', ['shell', 'screens']],
	// the manifest names the screenshots the tour takes
	['src/lib/web-manifest.js', ['shell', 'screens']],
	['src/lib/seo.js', ['shell']],
	// the guides the app links to: the relay's from the toggletip and Settings, the language's from the header
	['src/lib/guides.js', ['network', 'shell']],
	['src/lib/pwa/**', ['shell']],
	['src/hooks.server.js', ['shell']],
	['src/routes/manifest.json/**', ['shell']],
	['src/routes/de/**', ['shell', 'exchange']],
	['src/routes/invite/**', ['shell', 'exchange']],
	['static/**', ['shell']],
	// what the build is made with: its version, its fonts, the check of its policy
	['scripts/app-version.js', ['shell']],
	['scripts/carbon-fonts.js', ['shell']],
	['scripts/csp-check.js', ['shell']],
	...components(
		['shell'],
		[
			'AccentSwitch.svelte',
			'AppInfo.svelte',
			'AppearanceSettings.svelte',
			'HeaderLanguage.svelte',
			'InstallApp.svelte',
			'LanguageMissing.svelte',
			'MainNav.svelte',
			'Settings.svelte',
			'SettingsList.svelte',
			'ThemeSwitch.svelte'
		]
	),
	// it offers the passkey first when the address book lives in the tab only
	...components(['shell', 'identity'], ['UpdateBanner.svelte'])
];
