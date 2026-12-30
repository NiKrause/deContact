// English (#89), the base language: de.js has the same keys, and a key it lacks shows in
// English. Placeholders like {name} are filled in by t().
export default {
	// what search engines and link previews read (seo.js), and the picture of the preview
	// (scripts/brand/og-image.html): the page of each language has its own
	meta: {
		title: 'deContact – self-updating · local · peer-to-peer',
		description:
			'The self-updating, local, peer-to-peer address book. Scan a QR code, exchange business cards, and your contacts keep themselves up to date, without a server that owns them.',
		previewDescription: 'Scan a QR code, exchange business cards. Your contacts keep themselves up to date, without a server that owns them.',
		imageAlt: 'deContact: two business cards being exchanged, and the words: self-updating, local, peer-to-peer.',
		imageLead: 'self-updating · local ·<br />peer-to-peer',
		noscript: 'The self-updating, local, peer-to-peer address book. deContact runs in your browser and needs JavaScript.',
		source: 'Source code and documentation on GitHub',
		// the page an invitation link leads over (lib/seo.js INVITATION_PAGES): what a messenger shows of it
		invitation: {
			title: 'You received a business card',
			description: 'Somebody sent you their business card with deContact. Open the link to look at it. If you like, send yours back. No account and nothing to install.',
			previewDescription: 'Open the link to look at it. If you like, send yours back. No account and nothing to install.',
			imageAlt: 'deContact: two business cards being exchanged, and the words: You received a business card.',
			imageLead: 'You received<br />a business card'
		}
	},
	// the web app manifest (lib/web-manifest.js): the labels of its screenshots in the install dialog
	manifest: {
		screens: {
			exchange: 'Exchange: show your code, or scan theirs',
			code: 'Your code, and what the app gets ready for it',
			contacts: 'Your contacts, kept up to date by themselves',
			card: 'Your business card, as your contacts see it'
		}
	},
	// what the app says about its build (AppInfo.svelte)
	about: {
		version: 'Version {version}',
		versionNext: 'Version {version} → {next}',
		published: 'published {date}',
		commit: 'commit {commit}',
		source: 'Source on GitHub'
	},
	language: {
		label: 'Language',
		en: 'English',
		de: 'Deutsch',
		es: 'Español',
		fr: 'Français',
		hi: 'हिन्दी',
		it: 'Italiano',
		ru: 'Русский',
		zh: '简体中文',
		// the list's last entry, and the dialog it opens (LanguageMissing.svelte)
		missing: {
			ask: 'Your language is missing?',
			text: 'deContact speaks English, German, Spanish, French, Hindi, Italian, Russian and Chinese so far. One more language is one file of texts to translate, without any programming. Send it to us as a pull request or by email.',
			guide: 'How to add a language',
			mail: 'Write an email',
			subject: 'deContact in one more language'
		}
	},
	// light or dark (#110, ThemeSwitch.svelte): as the system is set, or a choice
	theme: {
		label: 'Theme',
		system: 'System',
		light: 'Light',
		dark: 'Dark',
		help: 'System: light or dark, as this device is set.'
	},
	// the accent colour (#110, AccentSwitch.svelte): the colour of buttons, links and marks
	accent: {
		label: 'Accent color',
		blue: 'Blue',
		teal: 'Teal',
		purple: 'Purple',
		help: 'The color of buttons, links and marks.'
	},
	common: {
		cancel: 'Cancel',
		continue: 'Continue',
		close: 'Close',
		ok: 'OK',
		on: 'On',
		off: 'Off',
		openMenu: 'Open menu',
		closeMenu: 'Close menu'
	},
	header: {
		peers: {
			none: 'No network or connecting...',
			seed: 'Seed Node connected',
			swarm: 'Swarm connected',
			count: { one: '({count} peer)', other: '({count} peers)' }
		}
	},
	// which peers, and how they are connected: the header's toggletip and Settings → Network
	// (lib/network/peer-list.js, PeerList.svelte)
	// starting a relay of one's own from the app (RelayStart.svelte, lib/network/relay-start.js)
	relayStart: {
		offer: 'You are using a built-in relay right now. One of your own belongs to you: it connects your devices and keeps your address book while they are off.',
		offerEnter: 'You are using a built-in relay right now. If you run one yourself, enter its address.',
		start: 'Start a relay',
		enter: 'Enter an address',
		running: 'Your relay is running',
		notConnected: 'Your relay',
		manage: 'Manage',
		started: 'started from deContact',
		days: { one: 'Credits last about {count} day', other: 'Credits last about {count} days' },
		settingsEnter: 'Already running one? Enter its address below.',
		dialog: {
			eyebrow: 'Network',
			title: 'Start a relay of your own',
			intro: 'Your own relay node: a small virtual machine you rent. deContact sets it up and enters it for you.',
			close: 'Close',
			cancel: 'Cancel'
		},
		connect: {
			title: 'Connect wallet',
			text: 'The node runs on Aleph Cloud and is paid with Aleph credits from your wallet. MetaMask is supported.',
			none: 'No wallet was found in this browser. On a computer it works with the MetaMask extension, on a phone in the browser of the MetaMask app.',
			again: 'Search again',
			connected: '{account} connected',
			button: 'Connect wallet',
			connecting: 'Connecting …'
		},
		costs: {
			title: 'Check the costs',
			server: 'Node',
			serverSpec: '{vcpus} vCPU · {memory} GB RAM',
			perDay: 'Costs',
			perDayValue: '{credits} credits per day',
			perMonth: 'In 30 days',
			sources: {
				ratio: '{credits} credits are 1 US dollar',
				ratioLink: 'Aleph’s command-line tool',
				price: 'Price per hour from',
				priceLink: 'Aleph’s price list',
				rate: 'Euros at the ECB reference rate of {date}',
				noRate: 'No euro rate could be read: dollars only.'
			},
			balance: 'Your credits',
			balanceValue: '{credits} credits',
			lasts: 'Lasts about',
			lastsValue: { one: '{count} day', other: '{count} days' },
			end: 'When the credits are used up, the relay ends. Your address book stays on your devices.',
			short: 'Your credits do not last a whole day. Top them up on Aleph before you start the relay.',
			loading: 'Reading the costs …',
			summary: '{credits} credits per day · lasts about {days}',
			back: 'Back'
		},
		run: {
			title: 'Start',
			parts: {
				server: 'Creating the node',
				relay: 'Starting the relay',
				dial: 'deContact dials it',
				books: 'The relay keeps your address book'
			},
			wait: 'This can take a few minutes. You can close the window: deContact enters the relay as soon as it answers.',
			closeRunning: 'Close, it keeps going',
			done: 'deContact dials it first from now on, and your business card names it: your other devices use it too.',
			view: 'View relay',
			failed: 'The relay could not be started.',
			noAnswer: 'The virtual machine was created, but the relay node did not answer in time. Check later in Settings → Network whether it runs.',
			again: 'Try again'
		}
	},
	peers: {
		title: 'Connected peers',
		// to Settings → Network, where the address of a relay of one's own is entered
		addRelay: 'Add a relay',
		none: 'No peer yet: deContact keeps looking for a relay.',
		// the browser says it has no network (lib/network/wake.js)
		offline: 'This device has no network: deContact connects again when it is back.',
		// tries now instead of waiting: the header's toggletip and Settings → Network
		reconnect: 'Reconnect',
		reconnecting: 'Connecting…',
		summary: '{peers}: {parts}',
		total: { one: '{count} peer', other: '{count} peers' },
		relays: { one: '{count} relay', other: '{count} relays' },
		noRelay: 'no relay',
		browsers: { one: '{count} browser', other: '{count} browsers' },
		browsersWays: '{browsers} ({ways})',
		wayCount: '{count} {way}',
		directWay: 'direct, {transport}',
		relayed: 'relayed',
		directOver: '{transport}, direct',
		relayedVia: 'relayed through {relay} ({transport})',
		relayedOver: 'relayed ({transport})',
		also: 'also open: {ways}',
		kind: { relay: 'Relay', browser: 'Browser' },
		version: 'Runs orbitdb-relay {version}',
		transport: {
			webrtc: 'WebRTC',
			webtransport: 'WebTransport',
			wss: 'WebSocket Secure',
			ws: 'WebSocket',
			'webrtc-direct': 'WebRTC Direct',
			quic: 'QUIC',
			tcp: 'TCP',
			other: 'another transport'
		},
		copy: 'Copy the full peer id of {id}',
		copied: 'Peer id copied',
		copyFailed: 'Could not copy'
	},
	// what the search for relays did: the header's toggletip and Settings → Network
	// (lib/network/relay-search.js, RelaySearch.svelte); error messages come as the browser or
	// libp2p gives them
	relaySearch: {
		title: 'Finding relays',
		remembered: { one: 'Remembered from before: {count} relay', other: 'Remembered from before: {count} relays' },
		alephNotAsked: 'Aleph not asked yet',
		alephAsking: 'Asking Aleph… since {time}',
		alephFailed: 'Aleph not reachable ({time}): {error}',
		alephSkipped: 'Did not answer: {error}',
		alephAnswered: 'Aleph answered ({host}, {time}). Registrations: {posts}; current: {current}; for deContact: {ours}; passed the check: {trusted}',
		alephFound: { one: 'Taken: {count} relay', other: 'Taken: {count} relays' },
		checkFailed: 'Checking the signatures failed: {error}',
		clock: "The newest registration is {hours} h old by this device's clock; only those of the last 24 h count. Is the clock right?",
		relay: '{state} ({time})',
		state: {
			unreachable: 'not reachable',
			connected: 'connected',
			reserved: 'slot reserved',
			refused: 'reservation refused',
			'no-hop': 'connected, but no relay service',
			closed: 'disconnected'
		}
	},
	// the four places (#110), at the bottom on a phone, a rail on a desktop
	// the business card or the photo, name and details (CardViewSwitch.svelte, lib/card/card-view.js)
	cardView: {
		label: 'Show as',
		card: 'Business card',
		profile: 'Photo, name and details'
	},
	nav: {
		label: 'Main',
		exchange: 'Exchange',
		contacts: 'Contacts',
		card: 'My business card',
		settings: 'Settings',
		// said to a screen reader after My business card, where the dot is (MainNav.svelte)
		unsaved: 'changes not saved yet'
	},
	// the checklist of Show my code (#110, readiness.js)
	readiness: {
		title: 'Getting ready',
		book: 'Address book open',
		network: 'Network started',
		relay: 'Relay found and connected',
		reachable: 'Reachable for the other phone',
		link: 'Invitation link signed',
		card: 'Your business card has a name',
		fillCard: 'Fill in my business card',
		ready: 'Ready to scan',
		// the checklist in one line (ReadinessList.svelte): the step under way, how far it is
		count: '{n} of {total}',
		doing: {
			book: 'Opening the address book…',
			network: 'Starting the network…',
			relay: 'Looking for a relay…',
			reachable: 'Getting reachable for the other phone…',
			link: 'Signing the invitation link…'
		},
		problem: {
			relay: 'No relay found yet',
			reachable: 'Not reachable yet',
			card: 'Your business card needs a name'
		},
		gettingReady: 'Getting your code ready…',
		notReachable:
			'Not reachable yet. They can scan now, and the exchange completes as soon as you are both online (the link works for 24 hours).',
		state: {
			done: 'done',
			waiting: 'in progress',
			problem: 'needs attention'
		}
	},
	// circles (#100): which fields of our card a group of contacts sees
	circles: {
		hint: 'Each contact can be in a circle, and gets only the fields of your business card that their circle shows. Your name is always on it.',
		newCircle: 'Circle {n}',
		nameOf: 'Name of circle {n}',
		remove: 'Remove the circle {name}',
		add: 'Add circle',
		// removing a circle that has members, or is the one new codes are for
		removeMembers: {
			one: '{count} contact is in {name}. Choose where they go before the circle is removed.',
			other: '{count} contacts are in {name}. Choose where they go before the circle is removed.'
		},
		removeDefault: 'New codes are for {name}. They will be for the circle you choose here.',
		moveTo: 'Move to',
		removeConfirm: 'Remove the circle',
		matrix: 'What each circle sees',
		field: 'Field',
		name: 'Name',
		photo: 'Photo',
		// the job title goes with the organisation (circles.js cardForCircle)
		organization: 'Organization and job title',
		shows: '{circle} sees {field}',
		defaultCircle: 'A new code is for',
		defaultCircleHelp: 'Who opens your code joins this circle. The start screen lets you choose another, and remembers it on this device.',
		// a business card per circle (circles.js businessCard), when there are other business cards
		businessCards: 'Business card per circle',
		businessCardsHelp: 'Its members get this one, unless you chose another for them on their page.',
		businessCardFor: 'Business card for {circle}',
		save: 'Save circles',
		// how many changes "Save circles" would save, in the bar that stays in view meanwhile
		unsaved: { one: '{count} change, not saved yet', other: '{count} changes, not saved yet' },
		// the name is always on the card: its row in place of a checkbox
		always: 'always',
		// a phone: one circle at a time (#110)
		sees: '{name} sees',
		rename: 'Rename {name}',
		renameDone: 'Done',
		removeShort: 'Remove',
		// the start screen: the circle whoever opens the code joins (Exchange.svelte)
		codeFor: 'Who is the code for?',
		all: 'Everything',
		codeShowsAll: 'The card above shows what they get: all your details.',
		codeLeavesOut: 'The card above shows what they get. Left out: {fields}.',
		// the request dialog
		codeForHelp: 'They get what this circle shows. Settings says what each circle sees.',
		defaults: {
			family: 'Family',
			friends: 'Friends',
			acquaintances: 'Acquaintances',
			business: 'Business'
		},
		// a contact's page
		circleOf: 'Circle',
		wholeCard: 'No circle: your whole business card',
		narrower: 'What {name} already received stays with them. From now on they get only what this circle shows.',
		narrowerNameless: 'What they already received stays with them. From now on they get only what this circle shows.',
		// a contact whose circle we no longer have (removed on another device, or our circles unreadable)
		gone: 'A circle you no longer have: only your name'
	},
	// the start screen (#110)
	// My card (MyCard.svelte, #110): the card as others see it; before the first save, why
	card: {
		// the heading of My business card while the form is open
		editing: 'Edit business card',
		whyWhat: 'This is your business card: what people get when you exchange codes.',
		whyWho: 'Only the people you exchange with can read it. It is sealed to each of them.',
		whyUpdates: 'When something changes, they get the new version by themselves.',
		later: 'Later',
		asOthersSeeIt: 'This is how your contacts see your business card.',
		// another business card made the main one (business-cards.js withMainBusinessCard)
		makeMain: 'Make it the main business card',
		makeMainConfirm: 'Everybody who gets your main business card, and has no other chosen for them, gets “{name}” from now on. Your current main card stays as another business card.',
		makeMainYes: 'Make it the main card',
		previousMain: 'Former main card',
		recipients: 'Also have your business card',
		recipientsHelp: 'People who are not in your contacts: you shared only your business card, or removed the contact.',
		recipientNameless: 'Somebody without a name ({id})',
		edit: 'Edit',
		// the photo or the initials on My card, a button (MyCard.svelte)
		addPhoto: 'Add a photo',
		photoMenu: 'Your photo: change or remove it',
		changePhoto: 'Change photo',
		removePhoto: 'Remove photo',
		// the entries of a card (#109, CardEntries.svelte): "Phone · Mobile"
		entryLabel: '{kind} · {label}',
		kinds: {
			phone: 'Phone',
			email: 'Email',
			address: 'Address',
			social: 'Profile'
		},
		labels: {
			mobile: 'Mobile',
			home: 'Home',
			work: 'Work',
			private: 'Private',
			other: 'Other'
		},
		networks: {
			mastodon: 'Mastodon',
			bluesky: 'Bluesky',
			linkedin: 'LinkedIn',
			github: 'GitHub',
			instagram: 'Instagram',
			x: 'X',
			telegram: 'Telegram',
			whatsapp: 'WhatsApp',
			signal: 'Signal',
			website: 'Website',
			other: 'Other'
		},
		copyAddress: 'Copy address',
		// our other business cards on My card (business-cards.js)
		otherCards: 'Other business cards: {names}',
		// the card as a picture (BusinessCard.svelte)
		businessCard: 'Business card',
		businessCardOf: 'Business card of {name}'
	},
	exchange: {
		ready: 'Ready to exchange',
		connecting: 'Connecting…',
		notReachable: 'Not reachable through a relay yet',
		fillCard: 'Fill in your business card: people get your name with it',
		// not "my card": the navigation's link has that name
		fillCardNow: 'Fill it in now',
		showCode: 'Show my code',
		// the business cards, one after the other on the start screen (Exchange.svelte)
		cards: 'Your business cards',
		previousCard: 'Previous business card',
		nextCard: 'Next business card',
		cardOf: '{name} · {n} of {total}',
		scan: 'Scan a code',
		// the text of a QR code, copied with a tap on it and sent by its owner (contact-address.js)
		paste: 'Paste a copied code instead',
		pasteLabel: 'Copied code',
		pastePlaceholder: 'Starts with did:key: or https://',
		pasteHelp: 'You get this text when somebody taps the QR code under “Show my code” and sends it to you.',
		ask: 'Ask'
	},
	home: {
		waiting: "Waiting for {name}'s phone…",
		waitingNameless: 'Waiting for the phone of the person who invited you…',
		// the other side: somebody opened our code with a two-way exchange (link-outcomes.js)
		given: '{name} has your business card and can send you theirs.',
		givenNameless: 'Your business card was received. The person can send you theirs.',
		// a link for a post of ours that still works (#298)
		postLink: 'Your link for a post works until {date}.',
		withdrawPostLink: 'Withdraw',
		// how many got our card through it, and the answers that wait for our choice (#298)
		postShared: 'Shared through it: {count}',
		postAnswersWaiting: 'Answers waiting for you: {count}',
		postAnswerSwap: '{who} would like to swap business cards.',
		postAnswerOnlyYours: '{who} would like your business card.',
		postAnswerShare: 'Share with {who}',
		postAnswerDecline: 'Decline the answer of {who}',
		shareWithAll: 'Share with all',
		postAnswerFailed: 'That did not work just now. The answer stays in the list: try again in a moment.'
	},
	// what became of the code we showed (ExchangeNotices.svelte, link-outcomes.js)
	exchangeDone: {
		given: '{name} has your business card',
		givenNameless: 'Your business card was received',
		complete: "{name}'s business card is in your contacts",
		completeNameless: 'Their business card is in your contacts',
		open: 'Open their card',
		// somebody we had already opened a code of ours (#263)
		again: '{name} opened your invitation. Their business card is in your contacts already.',
		againNameless: 'Somebody from your contacts opened your invitation.',
		// a card arrived under a new identity, with the name or an email of a contact we have (#263, duplicates.js)
		twice: '{name} is in your contacts twice now',
		twiceWhy: 'Likely the same person under a new identity, from a browser that had nothing of theirs. On their card you can merge the two.'
	},
	// the camera that reads a contact's QR code (QrScanner.svelte, <qr-scanner> of
	// @le-space/libp2p-webrtc-qr)
	scanner: {
		label: "Scan a contact's QR code",
		close: 'Close',
		unsupported: 'This browser cannot open a camera. Paste a copied code instead.',
		insecure: 'A camera is only allowed on a secure page (https). Paste a copied code instead.',
		denied: 'The camera was refused. Allow it in the address bar and press Scan again.',
		noDevice: 'No camera answered. If another app is using it, close that first.',
		starting: 'Starting the camera…',
		looking: 'Looking for a code… hold it steady and fill about half of the frame.',
		stillLooking: 'Still looking… {attempts} attempts. Move a little closer and avoid reflections.',
		notContact: 'That is no deContact contact or invitation.',
		animated: 'Animated code: {received} of {total} parts. Keep holding steady.',
		animatedUnknown: 'Animated code. Keep holding steady.'
	},
	toast: {
		success: 'Done',
		warning: 'Note',
		error: 'Error',
		close: 'Close notification'
	},
	contacts: {
		// a contact's page: their business card, or everything else (ContactPage.svelte)
		// the chips above the list (ContactList.svelte): a circle's contacts only
		circles: { label: 'Circles', all: 'All', none: 'No circle', edit: 'Edit circles' },
		tabs: { label: 'Card and details of {name}', card: 'Card', details: 'Details', cardHint: 'Tap the card to see it on the whole screen.' },
		search: 'Search...',
		searchLabel: 'Search contacts',
		// the search found nobody (ContactList.svelte); with a circle chosen, a way to all contacts
		noMatch: 'No contact matches “{query}”.',
		noMatchInCircle: 'No contact in {circle} matches “{query}”.',
		searchAll: 'Search all contacts',
		add: 'Add contact',
		back: 'All contacts',
		// beside the list on a desktop, before a contact is open (#110)
		choose: 'Choose a contact on the left to see their business card.',
		remove: 'Remove contact',
		empty: 'No contacts yet. Show your code or scan theirs on Exchange.',
		nameless: 'Somebody without a name on their business card',
		// a contact's page: the card in words, the technical parts collapsed (#110)
		// my notes on a contact (#109): ours alone
		notes: {
			label: 'My notes',
			hint: "Only you see them. They are not part of {name}'s business card.",
			hintNameless: 'Only you see them. They are not part of the business card.',
			save: 'Save note'
		},
		details: {
			technical: 'Technical details',
			did: 'DID',
			book: 'Address book'
		},
		clearSearch: 'Clear search input',
		removeLead: 'The contact leaves your address book, and their updates no longer reach you.',
		removeWithdraw: 'Also remove my business card from {name}',
		removeWithdrawNameless: 'Also remove my business card there',
		removeWithdrawHelp: 'Checked, your updates no longer reach them. Unchecked, they keep your business card, and you find them under “My business card”. What they already received stays with them either way.',
		stopSharing: 'Stop sharing',
		stopSharingTitle: 'Stop sharing your business card with {name}?',
		stopSharingTitleNameless: 'Stop sharing your business card?',
		stopSharingText: 'Your business card leaves their address book, and your updates no longer reach them. What they already received stays with them.',
		stopSharingKept: 'The contact stays in your address book, and their updates still reach you.',
		withheld: '{name} does not get your business card.',
		withheldNameless: 'This contact does not get your business card.',
		withheldHelp: 'To share again, exchange codes once more.',
		// which of our business cards they get (ContactBusinessCard.svelte, business-cards.js)
		businessCard: {
			label: 'Business card they get',
			help: 'Standard: the one of their circle, else your main business card. Their circle still decides which of its details they see.',
			// none chosen for them: the one of their circle, else the main one (circles.js businessCardOfContact)
			follow: 'Standard ({name})',
			default: 'Your main business card',
			gone: 'A business card you no longer have'
		},
		duplicate: '{name} is in your contacts twice.',
		duplicateNameless: 'This contact is here twice.',
		merge: 'Merge …',
		invited: 'invited',
		// when they changed their card (their clock) and when it reached this device (ContactPage.svelte)
		// a card made from a form link of ours (lib/forms)
		fromForm: 'Entered in the form “{template}”',
		fromFormLink: 'Entered through the form link “{label}” ({template})',
		// a card a connected app added (lib/apps, `add`)
		fromApp: 'Added by {app}',
		changedAt: 'Changed on {time}',
		arrivedAt: 'Arrived here on {time}',
		canceled: 'request canceled',
		itemRange: {
			one: '{min}–{max} of {total} item',
			other: '{min}–{max} of {total} items'
		},
		pageRange: {
			one: 'of {total} page',
			other: 'of {total} pages'
		}
	},
	form: {
		photo: 'Photo',
		choosePhoto: 'Choose photo',
		removePhoto: 'Remove photo',
		photoProblem: 'This image could not be used.',
		firstName: 'First name',
		firstNamePlaceholder: 'Enter firstname...',
		lastName: 'Last name',
		lastNamePlaceholder: 'Enter lastname...',
		organization: 'Organization (optional)',
		title: 'Job title (optional)',
		// the parts of our own card, each behind a tab (ContactForm.svelte)
		tabs: {
			label: 'Parts of your business card',
			details: 'Details',
			design: 'Design',
			cards: 'Other cards'
		},
		// the bar at the lower edge of the form
		preview: 'Preview',
		previewOpen: 'Show the preview on the whole screen',
		previewHint: 'This is how your contacts will see it.',
		unsaved: 'Not saved yet',
		discardTitle: 'Discard your changes?',
		discardText: 'What you changed since you last saved is lost.',
		discard: 'Discard changes',
		keepEditing: 'Keep editing',
		// the design of a business card (DesignPicker.svelte)
		design: {
			legend: 'Design',
			templates: {
				classic: 'Classic',
				bold: 'Bold',
				minimal: 'Minimal',
				// two sides and a melody (card-template/builtins.js EXTRAS)
				'christmas-pyramid': 'Christmas pyramid (two sides, melody)',
				'christmas-nativity': 'Christmas nativity scene (two sides, melody)',
				'christmas-robin': 'Christmas robin (two sides, melody)',
				'christmas-pipers': 'Christmas pipers (two sides, melody)',
				'christmas-santons': 'Christmas santons (two sides, melody)',
				'christmas-kings': 'Three Kings (two sides, melody)',
				'christmas-koliada': 'Koliada: Russian Christmas (two sides, melody)'
			},
			own: 'Your own design',
			// a design of one's own (card-template/import.js)
			import: 'Import your own designs (SVG)',
			// where designs are, and how one is built: links to the app's repository on GitHub
			where: 'No design yet? On GitHub:',
			whereDesigns: 'designs to import',
			whereGuide: 'how to make your own',
			addPortrait: 'Add a portrait version',
			addLandscape: 'Add a landscape version',
			removeOwn: 'Remove your own design',
			// "Meine Designs" (#321): all designs of one's own, kept in the address book
			mineUntitled: 'Your design {n}',
			added: { one: 'One design is in “My designs” now.', other: '{count} designs are in “My designs” now.' },
			addedNone: 'No new design.',
			addedKnown: { one: 'One was there already.', other: '{count} were there already.' },
			addedFull: { one: 'One found no room: “My designs” holds {most}.', other: '{count} found no room: “My designs” holds {most}.' },
			addedUse: 'Tap a design above to use it.',
			notDesigns: 'No design deContact can show: {problems}.',
			notKept: 'The designs could not be kept. Is your address book open?',
			removeMine: 'Remove from “My designs”',
			removeMineTitle: 'Remove the design?',
			removeMineText: '“{name}” goes from “My designs”, on your other devices too. Business cards that use it keep it until you choose another design.',
			removeMineConfirm: 'Remove',
			removed: '“{name}” is no longer in “My designs”.',
			// the Design tab's last entry: the page Designs (#324)
			allDesigns: 'All designs: discover, share your own',
			more: 'Font, sound and film',
			// after the tiles: the app's collection, where its seasonal designs are all year (#324)
			moreDesigns: 'More designs',
			problem: 'This file is no SVG design deContact can show.',
			bound: '{count} texts of your design show your card now. Check below what each text shows.',
			noneBound: 'Choose below what each text of your design shows.',
			bindings: 'What each text of your design shows',
			fixedText: 'Fixed text',
			fields: {
				fn: 'Name',
				phone: 'Phone (the first)',
				email: 'Email (the first)',
				address: 'Address in one line'
			},
			landscape: 'Landscape',
			portrait: 'Portrait',
			turns: 'Turns with the phone'
		},
		// the font of a business card (DesignPicker.svelte, lib/fonts)
		font: {
			label: 'Font',
			help: 'Only the letters your card shows go with it.',
			system: "The phone's own font",
			elsewhere: '{family} (added on another device)',
			add: 'Add a font (TTF or OTF)',
			woff: 'This is a WOFF file: please choose the TTF or OTF file of this font.',
			notAFont: 'This file is no font.',
			problem: 'This font could not be used.',
			licenceTitle: 'May you embed this font?',
			licence: 'The letters of {family} that your card shows go with your card to every contact. Many fonts allow that, the SIL Open Font License does, as most Google Fonts; many bought fonts do not.',
			licenceConfirm: 'Its licence allows me to embed it in my business card',
			addFont: 'Add font'
		},
		// a sound and a film of one's own, by IPFS address (card/media.js, #236)
		media: {
			label: 'Sound and film',
			help: 'A sound (MP3, Ogg or M4A, up to 2 MB) and a film (MP4 or WebM, up to 10 MB), played only when somebody taps. Kept on this device and fetched by its IPFS address, never from a website: whoever has the address can fetch it, so it is public in effect. Without a relay that keeps it, it plays only while a device of yours is online.',
			addSound: 'Add a sound',
			addFilm: 'Add a film',
			sound: 'Sound, {size}',
			film: 'Film, {size}',
			remove: 'Remove',
			notSound: 'This file is no sound the app plays (MP3, Ogg, M4A).',
			notFilm: 'This file is no film the app plays (MP4, WebM).',
			tooLarge: 'This file is larger than {size}.',
			problem: 'This file could not be kept.',
			notReady: 'The network is not started yet: please try again in a moment.'
		},
		// a field in one of the card's other languages (languages.js): "In Arabic"
		inLanguage: 'In {language}',
		// an address in another language, folded below the address (EntriesEditor.svelte)
		addressIn: 'Address in {language}',
		// a bilingual card (docs/business-card-templates.md, decision 4)
		languages: {
			// the one line the part is folded behind (ContactForm.svelte)
			ask: 'Name and job title in another language or script too?',
			legend: 'Your card in another language or script',
			help: 'For contacts who read another script. You type each field yourself: deContact translates nothing. Example: Wang Wei, Product manager, adds Chinese and types 王伟 and 产品经理. A contact whose phone or browser is set to Chinese then gets that version; everybody else gets the fields above. On the card, anyone can switch. A field left empty shows the one above.',
			default: 'Language of the fields above',
			// under that select: why it is worth choosing
			defaultHelp: 'So that a contact who reads it gets the fields above, not the other version.',
			notSet: 'Not set',
			another: 'Another language',
			add: 'Add language',
			// folds the part again while no language was added
			fold: 'Not now',
			remove: 'Remove {language}'
		},
		// other business cards: one per company or project (business-cards.js)
		businessCards: {
			help: 'One for each company or project, with its own organization, job title, photo and work contacts. Your contacts get the card above unless you choose another one for them.',
			name: 'Name of this card (only you see it)',
			namePlaceholder: 'e.g. the company',
			untitled: 'Business card {n}',
			add: 'Add business card',
			remove: 'Remove this business card',
			// the list of them, and one of them open
			edit: 'Edit {name}',
			back: 'All other business cards',
			// business cards an earlier version of our card had (card/earlier-business-cards.js)
			earlier: {
				title: 'Earlier business cards',
				help: 'Your card had these before it was saved without them, on this device or another. Bring one back, then save with Update.',
				untitled: 'Business card without a name',
				savedAt: 'as saved on {date}',
				restore: 'Bring back',
				full: 'You have {max} other business cards, the most there can be. Remove one to bring another back.'
			}
		},
		// the entries of #109: each kind with its entries, "Add …" for more
		kinds: {
			phones: 'Phone',
			emails: 'Email',
			addresses: 'Address',
			social: 'Social media'
		},
		labelOf: {
			phone: 'Label of phone {n}',
			email: 'Label of email {n}',
			address: 'Label of address {n}'
		},
		networkOf: 'Network of profile {n}',
		entryOf: {
			phone: 'Phone {n}',
			email: 'Email {n}',
			profile: 'Profile {n}'
		},
		removeEntry: {
			phone: 'Remove phone {n}',
			email: 'Remove email {n}',
			address: 'Remove address {n}',
			profile: 'Remove profile {n}'
		},
		more: {
			phone: 'Add phone',
			email: 'Add email',
			address: 'Add address',
			profile: 'Add profile'
		},
		phonePlaceholder: 'Phone number',
		emailPlaceholder: 'name@example.com',
		// what a handle looks like, as the field's placeholder
		handles: {
			mastodon: '@name@server.example',
			bluesky: 'name.bsky.social',
			telegram: '@name or +49 …',
			whatsapp: '+49 …',
			signal: 'name.01 or +49 …',
			website: 'https://…',
			other: 'Your name there'
		},
		notALink: 'Shown as text: this is not a {network} profile name.',
		tooLong: 'At most {max} characters.',
		street: 'Street',
		streetPlaceholder: 'Enter street...',
		zipCode: 'Postal code',
		zipCodePlaceholder: 'Enter zipcode...',
		city: 'City',
		cityPlaceholder: 'Enter city...',
		country: 'Country',
		countryPlaceholder: 'Choose a country...',
		// a country typed as text before it was chosen from a list (card/countries.js): it stays until one is chosen
		countryAsWritten: 'Typed as text before: choose the country from the list, or it stays as it is.',
		// the list of countries (CountryPicker.svelte), for a screen reader
		countryList: {
			open: 'Open the list of countries',
			close: 'Close the list of countries',
			clear: 'Remove the country',
			cleared: 'Country removed',
			found: { one: '{count} country found', other: '{count} countries found' },
			none: 'No country found'
		},
		update: 'Update',
		delete: 'Delete',
		save: 'Save',
		// asked before Delete (#110): a contact of somebody else is removed, one of ours deleted
		removeTitle: 'Remove {name}?',
		removeTitleNameless: 'Remove this contact?',
		removeText: 'They no longer get your updates, and your business card leaves their address book.',
		remove: 'Remove',
		deleteTitle: 'Delete {name}?',
		deleteTitleNameless: 'Delete this business card?',
		deleteText: 'The business card leaves your address book.'
	},
	// a form link (lib/forms, docs/form-links.md): the page whoever opens it sees, and Settings → Form links
	formLink: {
		invalid: {
			title: 'This link is incomplete',
			text: 'Part of the link is missing. Ask whoever sent it for the whole link.'
		},
		waiting: 'Looking for the form…',
		waitingWhy: 'The form comes over the network from whoever sent the link. This can take a moment.',
		kept: 'What you enter is kept in the address book of {name}, and nowhere else. Nothing of it stays in this browser.',
		sending: 'Sending…',
		failed: 'Your details could not be sent. Check the connection and try again.',
		optional: '(optional)',
		sent: { title: 'Thank you', text: '{name} receives your details.' },
		used: { title: 'This link was used already', text: 'Each link works once. Ask {name} for a new one.' },
		cancelled: { title: 'This link was cancelled', text: '{name} cancelled it. Ask for a new one.' },
		expired: { title: 'This link has expired', text: 'Ask {name} for a new one.' },
		broken: {
			title: 'This form cannot be shown',
			text: 'Its template does not check out. Ask {name} for a new link.'
		},
		// deContact's own template (lib/forms/neutral-template.js): a new text there makes a new template
		template: {
			name: 'Address',
			title: 'Your contact details',
			intro: '{inviter} asks for your contact details.',
			button: 'Save'
		},
		// the fields a template may ask for (extensions/contacts.md of UCEP)
		field: {
			name: 'Name',
			givenName: 'Given name',
			familyName: 'Family name',
			organization: 'Organization',
			title: 'Title',
			street: 'Street and number',
			postalCode: 'Postal code',
			city: 'City',
			region: 'State or region',
			country: 'Country',
			email: 'Email',
			phone: 'Phone'
		},
		// a value that does not fit the template, by the rule it breaks (lib/forms/form-template.js)
		problem: {
			'value-required': 'Please fill this in.',
			'value-too-long': 'This is too long.',
			'value-not-an-email': 'This is not an email address.',
			'value-not-a-country': 'Pick a country from the list.',
			'value-pattern-mismatch': 'This does not have the form asked for.',
			'value-control-character': 'This contains characters that cannot be kept.',
			'value-not-asked': 'This was not asked for.',
			'wrong-type': 'This cannot be kept.'
		},
		// a connected app asks for a link from a template not added yet (TemplateQuestion.svelte)
		question: {
			title: '{app} wants to use a form template',
			anApp: 'An app',
			text: 'It asks for form links made from the template “{name}”. The form asks for:',
			hint: 'Add it, and the app can make links from it. You can remove it in Settings → Form links at any time.',
			add: 'Add template',
			decline: 'Decline'
		},
		settings: {
			intro: 'A form link asks somebody who does not use deContact for their contact details. What they enter becomes a contact in your address book. A template says which fields the form asks for and how it looks. Each link works once, for 14 days.',
			notSecured: 'Secure your address book with a passkey first. Then you can make form links.',
			templates: 'Templates',
			builtin: 'deContact',
			noTemplates: 'No template yet.',
			makeLink: 'Make a link',
			preview: 'Show the form',
			hidePreview: 'Hide the form',
			remove: 'Remove',
			link: 'Link for one person',
			copy: 'Copy link',
			copied: 'Copied',
			cid: 'Add a template by its CID',
			cidHelp: 'A template is a small public file. Whoever made it gives you its CID.',
			add: 'Add',
			addFile: 'Add from a file',
			unreachable: 'No peer has this template right now. Try again later, or add it from a file.',
			notACid: 'That is not the CID of a form template.',
			refused: 'This is not a form template deContact can use ({rule}).',
			addFailed: 'The template could not be added.',
			links: 'Links',
			noLinks: 'No link yet.',
			byApp: 'made by {app}',
			openUntil: 'Open until {date}',
			used: 'Used on {date}',
			cancelled: 'Cancelled',
			expired: 'Expired',
			cancel: 'Cancel link'
		}
	},
	qr: {
		heading: 'Share your contact',
		// what the code gives, chosen on the start screen: the business card and the circle
		cardFor: '{card} · for {circle}',
		cardForAll: '{card} · everything',
		change: 'Change',
		scan: 'Let the other person scan this code with their camera.',
		scanAsk: 'Let the other person scan this code with “Scan a code” in their app.',
		// a link for a post (#298): shared with many, e.g. on social media
		scanPost: 'Share this link in a post, or let people scan the code.',
		// the card waits on the relay, sealed to the code, for whoever opens it (#163)
		summaryBoth:
			'Anyone with this code can read this business card for 24 hours, also while your phone is offline. The first person can send you theirs right away; you are asked about anyone after that.',
		summaryNow: 'Anyone with this code can read this business card for 24 hours, also while your phone is offline.',
		summaryPost:
			'Anyone with this link can read this business card until {date}, also while your phone is offline. Nobody becomes your contact without you: you decide on each person who sends you theirs. Opened again, this dialog shows the same link.',
		summaryAsk:
			'Only deContact can scan this code: the person sends you a request, and you decide whether to share your contact details.',
		copyLink: 'Tap the code to copy the link',
		copyLinkHint: 'Not in the same room? Tap the code to copy the link, and send it by messenger or e-mail.',
		// the link and the card as a picture, through the phone's share sheet (#213)
		shareLink: 'Tap the code to share the link',
		shareLinkHint:
			'Not in the same room? Tap the code to send the link with a picture of your card, by messenger, e-mail or social media. The link is copied too.',
		// on a computer, under the code: the link and the card as a picture, through the share sheet
		sharePicture: 'Share with a picture of the card',
		// the words sent with the link through the share sheet (QRCodeModal.svelte)
		shareMine: 'Here is my business card ({name}). Open the link to look at it.',
		shareMineNameless: 'Here is my business card. Open the link to look at it.',
		shareBack: 'If you like, send me yours back.',
		// the share sheet did not open for the link with the card's picture: said under the code
		shareFailedCopied: 'The share sheet did not open. The link is copied: paste it into your messenger. It goes without the picture of your card.',
		shareFailed: 'The share sheet did not open, and the link could not be copied. Let the other person scan the code.',
		copyAddress: 'Tap the code to copy it as text, e.g. for a messenger',
		mode: 'Your contact details',
		shareNow: 'Share right away',
		letThemAsk: 'Let them ask first',
		forPost: 'For a post, to many people',
		postFor: 'The link works for',
		postWeek: 'a week',
		postMonth: 'a month',
		twoWay: 'Also ask for their contact details',
		twoWayHelp: 'They decide whether to send theirs.',
		// the options, folded into one line that says what is chosen
		options: 'Options',
		optionsNow: 'share right away',
		optionsAsk: 'let them ask first',
		optionsPost: 'for a post, {duration}',
		optionsTwoWay: 'two-way'
	},
	// the request dialog (AddressModal.svelte): somebody asks for our card
	request: {
		label: 'Contact request',
		wants: '{who} wants your contact details.',
		wantsBack: '{who} shared their business card with you and asks for yours.',
		what: 'If you share, they get your business card, and every later change of it by themselves.',
		whatBack: 'Their business card is in your address book. If you share yours, they get it, and every later change of it by themselves.',
		nameAndCity: '{name} ({city})',
		nameless: 'Somebody without a name on their business card',
		shareAndAsk: 'Share and ask for theirs',
		onlyShare: 'Only share mine',
		shareMine: 'Share mine',
		// a request with a code of ours whose choice is known (AddressModal.svelte askedBack)
		share: 'Share',
		codeAskedBack: 'Your code asked for theirs as well: if you share, they can send you their business card.',
		codeOnlyMine: 'Your code shares yours only: they get your business card, and are not asked for theirs.',
		decline: 'Decline',
		details: 'Details',
		asked: 'Asked on {value}',
		sealed: 'The request is signed by their address book, and only you can read it.',
		usedBefore: 'Your invitation link was used already',
		usedBy: 'by {name}: likely the same person in another browser or tab.',
		usedByOther: 'by {name}. This request is from somebody else who has the link.',
		usedByNameless: 'in another browser or tab, which sent you no business card.',
		merge: 'Merge with {name}',
		mergeNameless: 'Remove the other browser',
		mergeHelp: 'Your notes and circle move to this request, and the earlier entry is removed. If they use both, the earlier one gets no more updates from you.',
		circle: 'Circle'
	},
	onboarding: {
		shared: 'Contact data have been shared with you',
		added: '{name} was added to your address book',
		email: 'Email',
		emailPlaceholder: 'Enter email...',
		firstName: 'First name',
		firstNamePlaceholder: 'Enter firstname...',
		lastName: 'Last name',
		lastNamePlaceholder: 'Enter lastname...',
		street: 'Street',
		streetPlaceholder: 'Enter street...',
		zipCode: 'Zip code',
		zipCodePlaceholder: 'Enter zipcode...',
		city: 'City',
		cityPlaceholder: 'Enter city...',
		country: 'Country',
		countryPlaceholder: 'Choose a country...',
		phone: 'Phone',
		phonePlaceholder: 'Phone number',
		saveAndShare: 'Save and share with {name}',
		saveAndShareNameless: 'Save and share',
		// until the inviter's card is here: their name is not known yet, and the DID is no name (#110)
		onTheWay: 'Somebody sent you a business card. It is on its way…',
		// under the card that arrived: who sent it, and the ways on from here
		sent: '{name} sent you this business card.',
		sentNameless: 'This business card was sent to you.',
		giveBack: 'Send my contact details back',
		// a link of somebody whose card was here before it was opened (#263, OnBoarding.svelte)
		known: {
			title: 'You already have {name} in your contacts',
			shared: '{name} has your business card too. Both cards keep themselves up to date.',
			mayGive: 'If {name} does not have your business card yet, you can send it now.',
			open: "Open {name}'s card"
		},
		// above the form's first step, where no address book is kept (#263): the way back to one
		usedBefore: 'Used deContact before? Sign in with your passkey: your contacts are there, and nothing has to be filled in again.',
		keep: 'Save to my contacts',
		what: {
			ask: 'What is this?',
			title: 'A business card that keeps itself up to date',
			card: 'This is the digital business card of {name}. It is in your address book in this browser now: no account, and no server that owns your contacts.',
			cardNameless: 'This is a digital business card. It is in your address book in this browser now: no account, and no server that owns your contacts.',
			updates: 'When something on the card changes, it updates itself here.',
			back: 'If you send your contact details back, only {name} gets them, and your card keeps itself up to date there as well.',
			backNameless: 'If you send your contact details back, only the person who sent you this card gets them, and your card keeps itself up to date there as well.',
			close: 'Got it'
		},
		// under "on its way": how far the request got, so that a long wait says why (#86)
		net: {
			connecting: 'Connecting to the network…',
			noRelay: 'Looking for a relay…',
			asking: { one: 'Connected to {count} relay. Asking the other phone…', other: 'Connected to {count} relays. Asking the other phone…' },
			delivered: 'The other phone got the request. Its card is coming through the relay…',
			// a link that expired or lost a part: the inviter answers the request themselves
			asked: 'The other phone got the request. The person who invited you is asked whether you get their business card.',
			noAnswerAsked: {
				one: 'The other phone does not answer yet (asked {count} time). deContact has to be open on it.',
				other: 'The other phone does not answer yet (asked {count} times). deContact has to be open on it.'
			},
			noAnswer: {
				one: 'The other phone does not answer yet (asked {count} time). Is deContact open on it, with the QR code on screen?',
				other: 'The other phone does not answer yet (asked {count} times). Is deContact open on it, with the QR code on screen?'
			}
		},
		// the step it is at, in one line (CardArriving.svelte): words that need no relay; the steps open on a tap
		now: {
			identity: 'One moment…',
			node: 'Connecting…',
			relay: 'Connecting…',
			request: 'Asking for the business card…',
			card: 'The business card is coming…',
			asked: 'Waiting for the answer…'
		},
		// a link that expired, or lost a part on its way: said instead of "on its way" (onboarding-steps.js)
		link: {
			expired: {
				title: 'This invitation link has expired',
				text: 'An invitation link works for {hours} hours. The person who invited you is asked now whether you get their business card all the same: that works only while they have deContact open. If nothing arrives, ask them for a new link.',
				step: 'The invitation link has expired'
			},
			invalid: {
				title: 'This invitation link is incomplete',
				text: 'A part of the link is missing or was changed, as can happen when it is copied or passed on. The person who invited you is asked now whether you get their business card all the same: that works only while they have deContact open. If nothing arrives, ask them for the link again.',
				step: 'The invitation link is incomplete'
			}
		},
		// the person's own card, in steps (OnBoarding.svelte)
		wizard: {
			steps: 'The steps of your card',
			next: 'Next',
			back: 'Back',
			enough: "That's enough: save",
			meanwhile: 'This can take a moment. You can fill in your own card meanwhile.',
			fillMine: 'Fill in my card',
			name: { short: 'Name', title: 'Who are you?', lead: 'All of it is up to you: a name or an email is enough.' },
			contact: { short: 'Contact', title: 'How can you be reached?', lead: 'A phone, a messenger or a profile, if you like.' },
			address: { short: 'Address', title: 'An address with it?', lead: 'Your business address, for example. You can leave it out.' },
			save: {
				short: 'Finish',
				lead: 'This is what they get. You can change it at any time, and the change arrives by itself.',
				nothingYet: 'Nothing on your card yet: a name, an email, a phone or a profile makes it one.'
			}
		},
		// the steps the inviter's card takes, and where it waits after 20 s without one (onboarding-steps.js)
		stall: {
			title: 'The steps the business card takes',
			link: 'The invitation link is valid',
			identity: 'The address book on this device',
			node: 'This device joins the network',
			relay: 'A relay is reached',
			request: 'The other phone gets the request',
			card: 'The business card arrives',
			since: '(since {time})',
			hint: {
				identity: 'If it stays here: reload the page, or open the link in Safari or Chrome itself rather than inside another app.',
				node: 'If it stays here: reload the page, or open the link in Safari or Chrome itself rather than inside another app.',
				relay: 'The relays are reached like a website, over port 443. If none answers, try another network: Wi-Fi instead of mobile data, or the other way round. On an iPhone, Private Relay or "Limit IP Address Tracking" may be in the way.',
				request: 'The request goes through the relay to the other phone. deContact has to be open there, with the QR code on screen.',
				card: 'The other phone has the request and writes its business card. If it stays here: deContact has to stay open there until the card is through.'
			}
		},
		inviter: 'The person who invited you',
		saving: 'Saving your business card…',
		savingAndSharing: 'Saving your business card and sending it…',
		saveOnly: 'Save only',
		save: 'Save',
		problem: 'Your business card could not be saved. Please try again.',
		// the link opened again after the person chose (OnBoarding.svelte): no form, what was done
		again: {
			title: 'You accepted this invitation already',
			shared: '{name} has your business card.',
			sharing: 'Your business card goes to {name} as soon as the other phone answers.',
			only: 'You saved your business card without sharing it: {name} does not have it.',
			saved: 'Your business card is saved.',
			contacts: 'To my contacts',
			change: 'Change what {name} gets'
		},
		// the link taken under another identity, or by somebody it was passed on to (OnBoarding.svelte)
		taken: {
			title: 'This invitation was accepted already',
			you: 'Was that you? Then {name} has your business card. Your address book is where you accepted it: in your phone\'s browser, or in the app on your home screen. Open it there, or sign in with your passkey.',
			youNameless: "Was that you? Then your business card was sent already. Your address book is where you accepted it: in your phone's browser, or in the app on your home screen. Open it there, or sign in with your passkey.",
			again: 'Is it not there any more, or was it somebody else? Then continue here: {name} is asked whether to share.',
			againNameless: 'Is it not there any more, or was it somebody else? Then continue here: the person who invited you is asked whether to share.',
			continue: 'Continue here'
		},
		// a link for a post that its inviter withdrew (#298)
		withdrawn: {
			title: 'This link was withdrawn',
			text: '{name} withdrew this link. Ask {name} for a new one.',
			textNameless: 'The person who shared this link withdrew it. Ask them for a new one.'
		}
	},
	// the terms of use, the privacy policy and the imprint (lib/legal/, LegalPage.svelte, AcceptTerms.svelte)
	legal: {
		back: 'Back',
		updated: 'As of {date}',
		others: 'Other legal texts',
		terms: 'Terms of use',
		privacy: 'Privacy',
		imprint: 'Imprint',
		// the checkbox before an address book starts; the privacy policy is linked, not agreed to
		accept: { before: 'I accept the ', after: '.', privacyBefore: 'How deContact handles data: ', privacyAfter: '.' }
	},
	// how anybody checks that this is the published app (VerifyNote.svelte)
	verify: {
		title: 'Is this the real app? Check it.',
		text: 'The code of this app is public. You can check for yourself whether this site serves exactly what was published from it – with a few steps anybody can follow.',
		link: 'How to check',
		forged:
			'Better open the guide on GitHub yourself ({repository}): a forged app could link anywhere from here.'
	},
	gate: {
		title: 'Your address book that keeps itself up to date',
		// the start screen says what deContact is, what it is good for, and why it asks for a
		// passkey (#110); the examples are behind "Why is this useful?"
		tagline: 'self-updating · local · peer-to-peer',
		lead: 'You exchange business cards by QR code, and your contacts get every change by themselves.',
		useful: 'So they can still reach you after you move or change jobs.',
		// the four whose address books people know; what the sentence does not say about them is in
		// docs/threat-model.md ("Not stored with Google, Apple, Microsoft or Meta")
		private:
			'Your contact details are not stored with Google, Apple, Microsoft or Meta. They are end-to-end encrypted: only you and your contacts can read them.',
		why: 'A passkey opens your address book: no account, no password.',
		usefulTitle: 'Why is this useful?',
		usefulText:
			'It is easy to lose touch with people you meet at a conference, in training, at university or at work: you move afterwards, change jobs, phone numbers or email addresses, or leave a social network. With deContact they get your new details by themselves, and you get theirs.',
		otherWays: 'Other ways to open it',
		legacySeedRemoved:
			'deContact now opens your identity with a passkey. The seed phrase stored in this browser was removed; its DID and address book are not carried over.',
		unsupported: 'This browser cannot use passkeys.',
		askNewTitle: 'This passkey opens no address book we could find',
		askNewText:
			'If you created your deContact address book with this passkey on this screen, continue: the same identity and address book come back from the network. If you secured an address book with it after an invitation link, do not continue, as that starts a new, empty address book: its vault record may not have reached the network yet, so look again in a moment. Otherwise cancel, and open a device link, import a vault file or use your recovery words.',
		continueWithPasskey: 'Continue with this passkey',
		lookAgain: 'Look again',
		installedHint:
			'deContact starts empty here: the app on the Home Screen keeps nothing of Safari’s. Sign in with the passkey you secured your address book with, the one you made last, and your address book comes back from the network.',
		// installed before the address book was secured: there is no passkey to sign in with yet
		installedNotSecured:
			'Not secured yet? Go back to Safari, where your address book is still open, secure it with a passkey there, and then open this app again.',
		onboardingHint: 'Create a passkey to open your own address book, then the contact data arrive.',
		handedOver:
			'A vault from another device is at hand: open it with one of its passkeys or with the recovery words.',
		unlock: 'Unlock with passkey',
		anotherPasskey: 'Use another passkey',
		// a passkey of a former passkey domain, or of this address only (passkey-domains.js)
		olderPasskey: 'Use a passkey of {domain}',
		passkeyName: 'Name of the new passkey (optional)',
		passkeyNamePlaceholder: 'e.g. Laptop',
		create: 'Create a new address book',
		signIn: 'Sign in with an existing passkey',
		restoreWords: 'Restore with recovery words',
		wordsLabel: 'Your 24 recovery words',
		openWithWords: 'Open with recovery words',
		chooseFile: 'Open a vault file from another device',
		opening: 'Opening the vault…',
		noneCreated:
			'No address book was created. Open a device link, import a vault file or use your recovery words.',
		noVault: 'This file holds no deContact vault.'
	},
	passkeys: {
		hint: 'Each of them opens the same vault, and with it the same identity and address book.',
		recoveryWords: 'Recovery words',
		openedNow: '{label} (opened this session)',
		added: 'added {date}',
		reallyRemove: 'Really remove {label}',
		keep: 'Keep',
		remove: 'Remove {label}',
		name: 'Name of the new passkey (optional)',
		namePlaceholder: 'e.g. Security key',
		add: 'Add a passkey',
		// a passkey that belongs to another domain than the one new passkeys are made for (passkey-domains.js)
		domain: 'of {domain}',
		writeDown:
			'Write these 24 words down, in this order, and keep them safe. They are shown only now and are not stored anywhere.',
		oldWordsStay:
			'Your old words still open older copies of your vault data, and with them your identity. Destroy them once you have written these down.',
		wroteDown: 'I have written the words down',
		keepWords: 'Keep these recovery words',
		replaceWords: 'Replace the recovery words',
		setUpWords: 'Set up recovery words',
		linkDevice: 'Link another device',
		download: 'Download vault file',
		linkHint:
			'Open this link on the other device, then unlock there with one of the passkeys or the recovery words. The vault record holds no secret.',
		deviceLink: 'Device link',
		deviceLinkQr: 'QR code of the device link',
		// whether a relay holds the address book and the vault record (PasskeySettings.svelte)
		onRelay: {
			asking: 'Asking the relays whether they hold your address book and vault …',
			held: 'A relay holds your address book and your vault, for every passkey and the recovery words: an empty device finds them.',
			notHeld:
				'No relay holds your address book and your vault at the moment, so an empty device would not find them with a passkey or the recovery words. Keep the app open and connected for a moment, or download the vault file.',
			again: 'Ask the relays again'
		}
	},
	// the passkey after the exchange (#97): a temporary identity until it is secured
	secure: {
		// where the person is after the invitation: the card saved, the passkey, installing (SecureOffer.svelte)
		way: { label: 'Your next steps', saved: 'Card saved', secure: 'Secure with a passkey', install: 'Install the app' },
		title: {
			one: 'Keep this contact?',
			other: 'Keep these contacts?'
		},
		text: 'Secure your address book with a passkey. Until then it lives in this tab only: closing it loses your side of the exchange.',
		button: 'Secure with a passkey',
		notNow: 'Not now',
		busy: 'Creating the passkey…',
		settingsTitle: 'Not secured yet',
		settingsText: 'This address book lives in this tab only. Secure it with a passkey to open it again later.',
		installTitle: 'One more step: install deContact',
		installWhy: 'Installed, your contacts stay on this phone, and their new addresses and numbers reach you by themselves, without a server that owns them.',
		words: 'Write down recovery words',
		signIn: 'Already have a deContact passkey? Sign in',
		// an iPhone: the installed app keeps its address book apart from Safari's
		signInHere: 'Using deContact on this device already? Sign in, and this business card goes into your address book.',
		signInWithPasskey: 'Sign in with a passkey'
	},
	// recovery words and a second passkey, once the address book has grown (SafeguardsOffer.svelte, safeguards.js)
	safeguards: {
		title: { one: '{count} contact: keep them safe', other: '{count} contacts: keep them safe' },
		text: 'Should this passkey be lost, recovery words on paper or a second passkey (another device, a security key) open your address book again.',
		passkey: 'Add a second passkey',
		later: 'Later',
		settings: 'Both are in Settings → Passkeys and recovery as well.'
	},
	// opened with a passkey of a former passkey domain (PasskeyMove.svelte, passkey-domains.js)
	passkeyMove: {
		text: 'Your passkey belongs to {domain}. Make one for {current} as well: it opens your address book here and in the other apps of this kind.',
		move: 'Make the new passkey',
		later: 'Later',
		done: 'Done: your new passkey opens your address book from now on.',
		refused: 'This browser cannot make that passkey here yet. Your passkey keeps working.'
	},
	// an invitation that opened in one instance, for whoever uses another (OpenElsewhere.svelte)
	elsewhere: {
		lead: 'Using another app of this kind, and the sign-in above does not find your passkey? Open the invitation there:',
		open: 'Open in {name}'
	},
	// an invitation that opened in an app's own browser (in-app-browser.js)
	inApp: {
		title: 'This business card opens best in {browser}',
		titleBrowser: 'This business card opens best in your browser',
		where: 'You are in the built-in browser of {app}.',
		whereNameless: "You are in an app's built-in browser.",
		// the link is good once without asking: what opens here does not stay, so the hint comes before the card
		why: 'To keep the card, open the link in {browser}: passkeys usually do not work here, so the card would not stay with you. Nor can deContact be installed from here.',
		whyBrowser: 'To keep the card, open the link in your browser: passkeys usually do not work here, so the card would not stay with you. Nor can deContact be installed from here.',
		open: 'Open in {browser}',
		openBrowser: 'Open in the browser',
		copy: 'Copy the link',
		copied: 'Copied. Paste it into the address bar of {browser}.',
		copiedBrowser: "Copied. Paste it into your browser's address bar.",
		copyByHand: 'Copying is not possible here. Select the link and copy it:',
		link: 'The invitation link',
		menu: 'Or use this app\'s menu (⋯ or the compass): "Open in browser".',
		continue: 'Continue here'
	},
	wordsProblem: {
		count: { one: 'That is 1 word; it takes exactly 24.', other: 'These are {count} words; it takes exactly 24.' },
		unknown: 'Word {position} (“{word}”) is not a recovery word.',
		quoted: '“{word}”',
		or: ' or ',
		meant: 'Did you mean {words}?',
		more: { one: '1 more word is not a recovery word.', other: '{count} more words are not recovery words.' },
		checksum: 'All 24 are recovery words, but they do not fit together: one was probably copied wrong, or two are swapped.'
	},
	// how many of the 24 words are typed. `one` takes the number too: French counts none as one
	wordsCount: { one: '{count} of 24 words', other: '{count} of 24 words' },
	passkeyProblem: {
		cancelledOrTimedOut: 'The passkey prompt was cancelled or timed out.',
		// added on an iPhone or iPad, and on Android (identity/passkeys.js passkeyProblem)
		hintIos: 'If it happens again: check under Settings → Passwords that iCloud Keychain may keep passkeys, and open deContact in Safari itself rather than inside another app.',
		hintAndroid: 'If it happens again: check that the phone has a screen lock and that Google Password Manager may keep passkeys, and open deContact in Chrome itself rather than inside another app.',
		alreadyThere: 'This device already has a passkey for this address book: use it to sign in.',
		cancelled: 'Cancelled.',
		noPrf:
			'This passkey cannot derive a secret (no PRF support). Use another passkey, a password manager or a security key with PRF.',
		// on an iPhone or iPad instead of noPrf (identity/passkeys.js passkeyProblem)
		noPrfIos:
			'This passkey cannot derive a secret (no PRF support). On an iPhone or iPad only a passkey in iCloud Keychain can (iOS 18 or later): deContact cannot use a security key such as a YubiKey there, because iOS does not pass this request on to it.',
		slotRemoved: 'This passkey was removed from the address book kept here.',
		locked: 'This key does not open the address book.',
		slotExists: 'This passkey already opens an address book here.',
		slotInUse:
			'What opened the vault in this session cannot be removed or replaced now. Open the vault with another passkey first.',
		storeUnreadable: 'The vault kept in this browser cannot be read; it was left as it is.',
		// the words are right, but nothing they open is here, in a file or with a relay (session.js unlockWithWords)
		wordsNoVault:
			'No address book was found for these recovery words: not in this browser, and no relay has it at the moment. On a device where your address book is open, download the vault file or open a device link (Settings → Passkeys and recovery), open it here, then the words again. Or these are older words, replaced since.'
	},
	// what <passkey-step-dialog> says before the passkey prompts deContact asks for
	passkeyStep: {
		create: {
			title: 'Now create your passkey',
			why: 'Your device creates a passkey for this app, with Touch ID or your PIN for example.'
		},
		prf: {
			title: 'Now the key for your data',
			why: 'Your passkey gives the app a secret, and the key for your data comes from it.'
		}
	},
	// other apps paired with this address book (lib/apps, docs/connected-apps.md)
	apps: {
		intro: "Apps you connect, such as an invoicing app, can search all your contacts, also family and friends, read a contact's card in full, add new contacts, make form links from templates you added, and see which apps your contacts show you. They reach your address book only while deContact is open on this device, and only once you confirmed who uses them.",
		notSecured: 'Secure your address book with a passkey first. Then you can connect apps.',
		connectWithLink: 'Connect with a link',
		connectWithCode: 'Connect with a code',
		link: {
			title: 'A link for one app',
			help: 'Open the link in the app, or scan the code with it. Then type here the six digits the app shows.',
			label: 'Link for the app',
			qr: 'QR code of the link for the app',
			until: 'Works once, until {time}.',
			copy: 'Copy link',
			copied: 'Copied',
			close: 'Close'
		},
		window: {
			title: 'Apps may ask for two minutes',
			help: 'In the app, add this address book by the address below and connect. Then type here the six digits the app shows.',
			address: 'Address of this address book',
			until: 'Open until {time}.',
			close: 'Close now'
		},
		list: 'Connected apps',
		none: 'No app is connected yet.',
		usedBy: 'Used by {who}',
		you: 'you',
		connected: 'Connected {date}',
		lastUsed: 'Last used {date}',
		neverUsed: 'Not used yet',
		disconnect: 'Disconnect',
		scopes: {
			'contacts:card:search': 'Search all your contacts by name, organization or city',
			'contacts:card:read': "Read a contact's card in full",
			'contacts:card:create': 'Add new contacts to your address book, marked with its name, also while it is closed (they wait sealed on a relay); never change or remove one',
			'contacts:form-link:create': 'Make form links from templates you added, through which someone adds their card to your address book',
			'contacts:app:read': "See which apps your contacts show you, with your contacts' names"
		},
		request: {
			title: '{app} wants to connect',
			who: 'Used by {who}',
			device: 'Device {peer}',
			asks: 'It asks to (untick what it should not do):',
			noScope: 'Leave at least one ticked, or decline.',
			code: 'Code the app shows',
			codeHelp: 'Six digits. Connect only if they are the ones the app shows.',
			wrongCode: 'That is not the code the app shows. Look again, or decline.',
			connect: 'Connect',
			decline: 'Decline'
		}
	},
	// the apps we show on our card, and those a contact shows us (#341, lib/card/card-apps.js)
	cardApps: {
		title: 'Apps on your business card',
		intro: 'Show your contacts which apps you use, such as an invoicing app. Their apps can then offer to work with yours. Nobody sees an app until you tick who does.',
		online: 'Whoever sees an app here can also find out whether it is open at the moment.',
		none: 'No app is on your business card yet.',
		offers: 'Offers: {extensions}',
		shownTo: 'Who sees {name}',
		noCircle: 'Contacts without a circle',
		remove: 'Remove',
		removeNamed: 'Remove {name}',
		add: {
			title: 'Add an app',
			help: 'In the app, look for the link to share it (often under “Share” or “Connect”), copy it and paste it here. The link says where the app is and what it offers. It holds no secret.',
			link: 'Link of the app',
			label: 'Name your contacts see',
			labelPlaceholder: 'Invoices',
			button: 'Add'
		},
		problem: {
			invitation: 'This is an invitation to connect. Whoever reads your card could connect with it. Paste the link the app shows for sharing instead.',
			link: 'This is not the link of an app. Such a link starts with web+ucep:peer, or is a web address that holds one.',
			extension: 'This link does not say what the app offers. Copy the link the app shows for sharing.',
			label: 'Give the app a name of 1 to 60 characters.',
			known: 'This app is already on your business card.',
			full: 'Your business card holds 8 apps at most. Remove one first.',
			save: 'That could not be saved. Try again.'
		},
		theirs: {
			title: 'Apps {name} uses',
			titleNameless: 'Apps this contact uses',
			help: 'Your contact shows you these apps so that your apps can offer to work with them. Nothing connects by itself.',
			copy: 'Copy link',
			copied: 'Copied'
		}
	},
	settings: {
		did: 'DID',
		didHelp: 'Derived from your passkey vault: the same for each of your passkeys',
		peerId: 'PeerId (LibP2P)',
		peerIdHelp: 'Every device has a unique peer id independent from your identity',
		peers: 'Connected Peers',
		peersHelp: 'This is the amount of peers which are connected in our peer-to-peer network',
		webrtc: 'WebRTC',
		webrtcHelp: 'Direct connections to other browsers. Off: only through the relay.',
		// a browser without WebRTC, e.g. Firefox with media.peerconnection.enabled off (webrtc-support.js)
		webrtcMissing: 'This browser does not offer WebRTC, or has it switched off: other browsers are reached through the relay.',
		// the network reads WebRTC only when it starts (NetworkSettings.svelte)
		webrtcAfterReload: 'Applies after a reload.',
		reloadNow: 'Reload now',
		webrtcSecureFirst: 'Applies after a reload. Secure your address book first: until then it lives in this tab only, and a reload would lose it.',
		// a relay of the person's own (#228, OwnRelays.svelte, lib/network/own-relays.js)
		ownRelay: {
			title: 'Your own relay',
			help: "A relay connects your devices with your contacts' devices and keeps your address book while your devices are off. Beside the built-in relays, deContact can use one that you run yourself, or somebody you trust. Your business card then names it, so that your other devices and your contacts' apps use it too.",
			guide: 'How to run a relay of your own',
			// the guide's first step: the relay's RELAY_OWNER_DIDS
			did: 'A relay you set up is told whom it is run for: it needs your DID in its settings.',
			copyDid: 'Copy my DID',
			address: "The relay's address",
			addressHelp: 'Paste what the relay prints. It starts with /dns4/ or /ip4/ and ends with /p2p/ and the relay\'s peer id. Several addresses are fine: deContact takes the ones a browser can dial.',
			add: 'Check and save',
			step: {
				dialling: 'Dialling the relay…',
				asking: 'Asking the relay to keep your address book…'
			},
			saved: 'Saved. deContact dials this relay first from now on, and your business card names it: your other devices use it too, and your contacts reach you through it.',
			waiting: 'not connected yet',
			remove: 'Remove',
			removeOf: 'Remove relay {id}',
			full: 'You can keep {max} relays of your own at most. Remove one to enter another.',
			error: {
				empty: "Enter the relay's address.",
				notAddress: 'This is not a relay address. One starts with /dns4/ or /ip4/ and ends with /p2p/ and a peer id.',
				noPeerId: "The address does not say which relay it is: /p2p/ and the relay's peer id are missing at its end.",
				notWebSocket: 'A browser cannot dial this address. Take the one with /tls/ws or /wss in it.',
				insecure: 'This address is not encrypted (/ws). deContact dials a relay only at an encrypted one, with /tls/ws or /wss in it: the relay needs a certificate.',
				full: 'You can keep {max} relays of your own at most. Remove one to enter another.',
				notStarted: 'The network has not started yet. Try again in a moment.',
				unreachable: 'The relay did not answer at this address.',
				notRelay: 'Something answers at this address, but it does not relay connections.',
				noBooks: "The relay answers, but it does not keep your address book. Either it keeps no deContact address books at all (it has to run with deContact's access controller), or only those of its operator's circle of contacts, and you are not in it."
			}
		},
		dropFollowers: 'Drop Followed & Follower DBs',
		dropAddressBook: 'Drop AddressDB',
		// the sections of Settings, each a page of its own (#110)
		sections: {
			appearance: 'Appearance',
			security: 'Passkeys and recovery',
			circles: 'Circles',
			apps: 'Connected apps',
			forms: 'Form links',
			network: 'Network',
			// what only a developer needs
			developer: 'Developer'
		},
		sectionsLabel: 'Sections of Settings',
		// back to the list, where it is not beside the section
		back: 'All settings',
		// the line under each section in the list: where it stands
		state: {
			appearance: '{theme} · {accent}',
			theme: {
				system: 'light or dark as the device',
				light: 'Light',
				dark: 'Dark'
			},
			security: '{passkeys} · {words}',
			passkeys: { one: '{count} passkey', other: '{count} passkeys' },
			words: 'recovery words set up',
			noWords: 'no recovery words',
			notSecured: 'Not secured yet: this tab only',
			circles: '{circles} · new codes: {newCodes}',
			circleCount: { one: '{count} circle', other: '{count} circles' },
			wholeCard: 'your whole card',
			apps: { one: '{count} app connected', other: '{count} apps connected' },
			noApps: 'No app connected',
			forms: '{templates} · {open}',
			formTemplates: { one: '{count} form template', other: '{count} form templates' },
			openLinks: { one: '{count} link open', other: '{count} links open' },
			noOpenLinks: 'no link open',
			network: '{peers} · {webrtc}',
			webrtcOn: 'WebRTC on',
			webrtcOff: 'WebRTC off',
			developer: 'DID, peer id, dropping the databases'
		},
		drop: 'Drop',
		dropFollowersTitle: 'Drop the copies of other address books?',
		dropFollowersText: "This device forgets its copies of your contacts' address books. Your own business card and your passkeys stay.",
		dropAddressBookTitle: 'Drop your address book on this device?',
		dropAddressBookText: 'This device forgets your address book: your business card and your contacts. What other devices and relays keep of it stays.'
	},
	// the toasts: sentences, without hashes, DIDs or command names (those go to the console, #110)
	notify: {
		contactAdded: 'Saved in your address book.',
		// another place was opened while the card form had changes (operations.js leaveMyCard)
		cardChangesWait: 'Your changes are not saved yet. They wait for you under My business card.',
		cardUpdated: 'Your business card is updated. Your contacts get the new version by themselves.',
		cardUpdatedWithChangesElsewhere: 'Your business card is updated. It had changed elsewhere meanwhile, on another device or by the app: those changes are kept too.',
		cardChangedTooMany: 'Business cards were added on another device meanwhile. Now there are more than five: remove the ones you do not need, then update.',
		contactUpdated: 'Saved.',
		contactRemoved: 'Removed {name}: they no longer get your updates.',
		contactRemovedNameless: 'Removed: they no longer get your updates.',
		contactRemovedKept: 'Removed {name}. They keep your business card.',
		contactRemovedKeptNameless: 'Removed. They keep your business card.',
		sharingStopped: 'You no longer share your business card with {name}.',
		sharingStoppedNameless: 'You no longer share your business card there.',
		merged: 'Merged {name}.',
		mergedNameless: 'Merged.',
		contactDeleted: 'Deleted {name}.',
		contactDeletedNameless: 'Deleted.',
		invitationCopied: 'Invitation link copied.',
		addressCopied: 'Code copied. The other person pastes it on Exchange.',
		didCopied: 'Your DID is copied.',
		cardAddressCopied: 'Address copied.',
		cardTooLong: 'Not saved: a field is too long. It is marked in the form.',
		noteSaved: 'Note saved.',
		circleChanged: 'Saved. They get what this circle shows.',
		fontTooLarge: 'Not saved: the font {name} is too large for your card, even with only its letters. Please choose another one.',
		fontProblem: 'Not saved: a font of your card could not be used.',
		businessCardChanged: 'Saved. They get this business card from now on.',
		circlesSaved: 'Circles saved. Your contacts get what their circle shows.',
		cardAppsSaved: 'Saved. Your contacts get the apps their circle sees.',
		mainBusinessCard: 'Saved. Whoever got your main business card gets this one from now on.',
		requestSent: 'Request sent. Their business card arrives once they answer.',
		// the code of somebody we have, scanned or pasted again (#263)
		requestKnown: '{name} is in your contacts already. Their business card keeps itself up to date.',
		requestKnownNameless: 'This contact is in your address book already. Their business card keeps itself up to date.',
		requestNotDelivered: 'Not reached yet. The app keeps trying while it is open.',
		noDevice: 'This code names no device. Scan the QR code of the person you want to ask.',
		noContactAddress: 'This is no deContact code. Scan the QR code of the person you want to ask.',
		cardWritten: 'Your business card is on its way to {name}.',
		cardWrittenNameless: 'Your business card is on its way.',
		designsOffered: '{name} made business card designs for you. They wait on My business card.',
		designsOfferedNameless: 'A contact made business card designs for you. They wait on My business card.',
		requestDeclined: 'Declined. They do not get your business card.',
		postAnswers: 'Somebody answered your link for a post. The answers wait on Exchange.',
		openedWithWords: 'Opened with your recovery words. Add a passkey for this device in Settings.',
		passkeyAdded: 'Passkey added. It opens the same address book.',
		slotRemoved: 'Removed: it no longer opens your address book.',
		wordsKept: 'Your recovery words now open your address book too.',
		secured: 'Your address book is secured with a passkey.',
		// a request came with an invitation link that is not good: the dialog asks instead
		invitationLink: {
			malformed: 'A request came with a damaged invitation link, so you decide yourself.',
			notOurs: 'A request came with an invitation link that is not yours, so you decide yourself.',
			expired: 'A request came with an expired invitation link, so you decide yourself.',
			notIssuedHere: 'A request came with an invitation link from another device, so you decide yourself.',
			alreadyUsed: 'A request came with an invitation link that was used already, so you decide yourself.',
			other: 'A request came with an invitation link that cannot be used, so you decide yourself.'
		}
	},
	// a card as a vCard for the phone's own address book (VCardButton.svelte, lib/card/vcard.js, #146)
	merge: {
		title: 'Merge',
		lead: 'One person under two identities. Which entry stays?',
		seen: 'last seen {value}',
		neverSeen: 'not seen yet',
		carried: 'What only the other entry says goes into your note:',
		nothingCarried: 'The other entry says nothing this one does not.',
		noteHeader: 'From the earlier card:',
		warning: 'The other entry is removed: its identity gets no more updates from you, and your business card leaves its address book.',
		confirm: 'Merge'
	},
	// a set of business card designs handed over by a link (#215, card/design-set.js)
	designs: {
		// the receiver (DesignSet.svelte)
		title: 'Designs for your business card',
		titleNamed: 'Designs for your business card: {name}',
		from: '{name} made them for you.',
		fromYou: 'You made this collection. This is what the link shows, here with your own card.',
		fromUnknown: 'Somebody who has this link made them. Nothing of yours is shared by looking at them.',
		lead: 'Each design is shown with your own card. Take what you like; closing this page takes nothing.',
		looking: 'Looking for the designs…',
		some: '{count} of {of} designs are here; the others are still on their way.',
		none: 'No designs were found for this link. The device that made it may be offline and no relay has them yet: try again later.',
		incomplete: '{count} of {of} designs arrived. Open the link again later for the others.',
		badLink: 'This link is not complete. Ask for it again.',
		noCard: 'Your business card is still empty. Fill it in first: the designs are shown with your own details.',
		fillIn: 'Fill in my business card',
		untitled: 'Design {n}',
		landscape: 'Landscape',
		portrait: 'Portrait',
		where: 'Use it for',
		newCard: 'A new business card',
		mainCard: 'My main business card',
		name: 'Name of the new business card',
		take: 'Use this design',
		// the dialog after the tap (DesignChoices.svelte)
		takeTitle: 'Use “{name}”',
		takeConfirm: 'Use it',
		noRoom: 'Your card has no room for another business card: use the design for one you have, or remove one first.',
		room: 'Your card has room for {count} more business cards.',
		taken: 'Added as the business card “{name}”.',
		takenFor: 'The business card “{name}” has this design now.',
		takenForMain: 'Your main business card has this design now.',
		// asked at once when a design became a new business card (DesignChoices.svelte)
		askMain: 'Make “{name}” your main business card? Everybody who gets your main card, and has no other chosen for them, gets it from now on.',
		askMainContact: 'Make “{name}” your main business card, or give it to {contact} only? Your main card goes to everybody who has no other chosen for them.',
		makeMain: 'Make it my main card',
		onlyFor: 'Only for {name}',
		keepOther: 'Keep it as another card',
		madeMain: '“{name}” is your main business card now. The former one stays as another business card.',
		givenTo: '{contact} gets “{name}” from now on. Everybody else keeps your main card.',
		kept: '“{name}” stays another business card. On a contact’s page you choose which business card they get.',
		answerProblem: 'That could not be saved. Try again.',
		show: 'Show my business cards',
		problem: 'The design could not be saved.',
		// on My business card, once it is saved (MyCard.svelte)
		waiting: 'Designs somebody made for you are waiting.',
		look: 'Look at them',
		// designs a contact made for us (MyCard.svelte, ContactPage.svelte, card/design-offer.js)
		offered: '{name} made business card designs for you.',
		offeredNameless: 'A contact made business card designs for you.',
		offeredNamed: '{name} made business card designs for you: “{set}”.',
		// designs we made for a contact (ContactPage.svelte)
		sent: 'You made business card designs for this contact.',
		sentNamed: 'You made business card designs for this contact: “{set}”.',
		withdraw: 'Take them back',
		sendDesigns: 'Send designs',
		// the maker (ShareDesigns.svelte)
		share: 'Share designs',
		shareTitle: 'Share your designs',
		shareLead: 'Your designs as a collection: whoever gets it sees each design with their own card and takes what they like. Only the designs go along, nothing of your card.',
		noDesigns: 'You have no design of your own yet: import one you made yourself with “{where}” on the Design tab. You can recommend one of the app’s designs below.',
		toDesign: 'To the design of my card',
		shareLeadApp: 'They get a link, see each design with their own card, and take what they like. Only the designs go along, nothing of your card.',
		// the app's own designs, recommended (card/design-set.js builtinDesigns)
		appDesigns: 'Recommend one of the app’s designs',
		appLead: 'Every deContact has them: only which one goes along. Someone with an older app may not see a new one.',
		recommend: 'Recommend “{name}”',
		tooMany: 'At most {count} designs go into a collection for one person or a link.',
		tooManyPublic: 'A collection takes at most {count} designs.',
		shareLeadContact: 'For {name}: they see each design with their own card, and take what they like. Only the designs go along, nothing of your card.',
		to: 'For',
		toAnybody: 'Anybody with the link',
		toAnybodyHelp: 'You get a link to pass on yourself.',
		toContactHelp: 'No link to pass on: the designs show on their business card page, on every device of theirs.',
		toPublic: 'Everybody: a public collection',
		toPublicHelp: 'A collection on IPFS: anybody who has its link or CID sees the designs, and it cannot be taken back. Your devices hand it out while they are online.',
		publish: 'Publish collection',
		publishing: 'Publishing…',
		setName: 'Name of the collection (optional)',
		setNamePlaceholder: 'e.g. Harp cards',
		include: 'Include “{name}”',
		designName: 'Name of this design',
		fonts: 'The fonts of a design go along, cut to Latin letters, digits and punctuation. Their licence has to allow that.',
		fontsNarrow: 'A font is too large for all Latin letters: only the letters of your own card go along. Others show in the system font.',
		create: 'Create link',
		creating: 'Creating the link…',
		sendTo: 'Send to {name}',
		sending: 'Sending…',
		sentTo: 'The designs are on their way to {name}. They show on their business card page.',
		heldFor: 'A relay keeps the designs: {name} can look at them while this device is offline.',
		notHeldFor: 'No relay took the designs yet: {name} can look at them while this device is online.',
		tooLarge: 'One of these designs is too large to be sent by a link.',
		createProblem: 'The link could not be created.',
		link: 'Link to the designs',
		copy: 'Copy link',
		copied: 'Link copied',
		send: 'Share link',
		shareText: 'Business card designs for you',
		handing: 'Handing the designs to a relay…',
		held: 'A relay keeps the designs: the link works while this device is offline.',
		notHeld: 'No relay took the designs yet: the link works while this device is online.',
		done: 'Done'
	},
	// a collection of designs on IPFS (#240, card/design-collection.js, DesignCollection.svelte)
	collection: {
		// the page Designs (#324): discover, yours, share
		backToCard: 'Back to my business card',
		backToDesigns: 'All designs',
		designsTitle: 'Designs',
		designsLead: 'Designs for your business card: discover more, find your own, and pass them on.',
		discover: 'Discover',
		pasteHint: 'A link to a collection opens when you paste it anywhere on this page.',
		cidDetails: 'Details: open a collection by its CID',
		details: 'Details',
		yours: 'Your designs',
		yoursNone: 'You have not published a collection yet. A design of your own goes onto a business card with “Import a design”.',
		shareTitle: 'Share and publish',
		shareLead: 'Hand your designs to one person, pass them on by a link, or publish them as a collection for everybody. The dialog asks for whom.',
		title: 'A collection of designs',
		titleNamed: 'Designs: {name}',
		cid: 'CID or link of a collection',
		notACid: 'This is not the CID of a collection, nor a link with one.',
		open: 'Show',
		noGateway: 'The collection comes from the relays and devices your app is connected to, checked against its CID. No web server is asked for it.',
		mine: 'Your published collections',
		publishedAt: 'published on {date}',
		opened: 'Opened lately',
		openedAt: 'last on {date}',
		forget: 'Take “{name}” off the list',
		openedPrivate: 'This list is for you alone: it lies sealed on your card and shows on each of your devices, but no contact gets it.',
		appCollections: 'The app’s own collections',
		christmas: 'Christmas: seven designs from seven regions',
		// a collection of one's own: how it comes about, and how it is passed on (DesignCollection.svelte)
		publishTitle: 'Publish a collection of your own',
		publishStep1: 'Import your designs as SVG files under “{where}” on the Design tab of your business card, several at once. They go into “My designs”, your business cards stay as they are. Then open “{share}”: all your designs are there to choose.',
		publishStep2: 'Under For choose “{to}”. Tick the designs, name the collection, publish.',
		publishStep3: 'You get a link and the CID. Send the link, by messenger or email: whoever opens it sees each design with their own card. The CID opens the collection too, under “Details” on this page.',
		publishFinal: 'A published collection cannot be taken back or changed: a changed one is a new collection, with a new CID.',
		toImport: 'Import a design',
		looking: 'Looking for the collection…',
		incomplete: '{count} designs of this collection were not found. The device that holds them may be offline: try again later.',
		empty: 'This collection has no designs.',
		link: 'Link to the collection',
		cidIs: 'CID: {cid}',
		another: 'Open another collection',
		publishedHeld: 'Your devices hand the collection out while they are online, and so does everybody who looked at it. Your card names it, so the relays that keep your address book keep it too, also while your devices are offline.',
		problem: {
			'not-found': 'The collection was not found. The device that holds it may be offline, and no relay keeps it: try again later.',
			'not-a-collection': 'This CID names something else, not a collection of designs.',
			'too-large': 'This collection is larger than a collection may be.',
			'not-json': 'This CID names something else, not a collection of designs.',
			cid: 'This is not the CID of a collection.'
		},
		refused: {
			'too-large': '“{name}” is not shown: it is larger than a design may be.',
			'not-a-design': '“{name}” is not shown: it is no business card design.',
			'not-json': '“{name}” is not shown: it is no business card design.',
			'not-found': '“{name}” was not found.',
			cid: '“{name}” is not shown: its file is not the one its CID names.'
		}
	},
	moved: {
		title: 'The invitation goes on in another tab',
		text: 'You opened the invitation link again. It goes on there, under the same identity; you can close this tab.'
	},
	vcard: {
		save: 'Save to my contacts (vCard)',
		export: 'Export as vCard',
		help: "A copy for your phone's address book. It does not update itself: deContact does.",
		// the card as a picture and as a vCard, through the phone's share sheet (VCardButton.svelte)
		share: 'Share as picture and vCard',
		// under the buttons on one's own card
		helpMine: 'For anybody who does not have deContact. The copy does not update itself: deContact does.',
		note: 'Saved from deContact. Always up to date there: {link}',
		noteNoLink: 'Saved from deContact. It is always up to date there.'
	},
	// a business card on the whole screen (CardViewer.svelte)
	viewer: {
		open: "Show {name}'s business card on the whole screen",
		close: 'Close',
		languages: 'Languages of this card',
		defaultLanguage: 'As written',
		yourCardFor: 'Your card for {name}',
		yourCard: 'Your card',
		// a card with two sides and a melody (card-template/builtins.js EXTRAS)
		openMine: 'Show your business card on the whole screen',
		cover: 'Cover of the business card',
		coverOf: "Cover of {name}'s business card",
		turnToCard: 'Turn the card over: the business card',
		turnToCover: 'Turn the card over: the cover',
		tapToTurn: 'Tap the card to turn it over',
		playMelody: 'Play the melody',
		stopMelody: 'Stop the melody',
		// a sound and a film of the card, by IPFS address (card/media.js, #236): fetched only after a tap
		playSound: 'Play the sound of this card ({size})',
		stopSound: 'Stop the sound',
		playFilm: 'Play the film of this card ({size})',
		closeFilm: 'Close the film',
		film: 'Film of the business card',
		fetchingSound: 'Fetching the sound… {percent} %',
		fetchingFilm: 'Fetching the film… {percent} %',
		soundNotFound: 'The sound is not to be found now: no device of the owner is online, and no relay keeps it.',
		filmNotFound: 'The film is not to be found now: no device of the owner is online, and no relay keeps it.',
		soundRefused: 'The sound is not played: the file is not what the card says it is.',
		filmRefused: 'The film is not played: the file is not what the card says it is.'
	},
	// installing the app (InstallApp.svelte, lib/pwa/install.js, #146)
	install: {
		button: 'Install deContact',
		why: 'Then your contacts\' updates reach you, also after this tab is closed.',
		secureFirst: 'Secure your address book with a passkey first. On an iPhone the installed app starts empty and opens with that passkey.',
		// where the installed app shares the browser's storage (Chrome, Android)
		secureFirstHere: 'Secure your address book with a passkey first: until then it lives in this tab only, and the installed app would open without it.',
		wait: 'Your address book is on its way to a relay. The installed app gets it from there, so installing is offered once it has arrived.',
		iosAfter: 'The app on the Home Screen starts empty. Open it with the passkey “{passkey}”: your address book comes back from the network.',
		iosAfterNameless: 'The app on the Home Screen starts empty. Open it with the passkey you secured your address book with: it comes back from the network.',
		// Safari 26 and later (install.js iosInstallSteps)
		iosMenu: 'In Safari, tap the button with three dots or three lines next to the address, then "Share". Scroll down the list and tap "Add to Home Screen".',
		// Safari before 26
		iosShare: 'In Safari, tap Share (the square with the arrow) in the bar, then "Add to Home Screen".',
		// another browser on iOS, or no Safari version said: both ways
		ios: 'In Safari, tap Share: the square with the arrow, or first the button with three lines or three dots next to the address, then "Share". Scroll down the list and tap "Add to Home Screen".',
		// Android, where the browser offered no install dialog: its menu (install.js androidBrowser)
		android: {
			samsung: 'In Samsung Internet, tap the install icon in the address bar. If there is none, open the menu (≡ at the bottom right), then "Add page to" and "Home screen".',
			chrome: 'In Chrome, open the menu (⋮ at the top right) and tap "Install app" or "Add to Home screen". If it says "Open app" there, deContact is installed already.',
			firefox: 'In Firefox, open the menu (⋮) and tap "Add app to Home screen" or "Install".',
			other: 'Open your browser\'s menu and tap "Install app" or "Add to Home screen".'
		},
		// an app's own browser (Telegram's, Instagram's): the phone's browser installs
		browser: "An app's built-in browser cannot install deContact; your phone's browser can. Open deContact there and sign in with your passkey.",
		browserSecureFirst: "An app's built-in browser cannot install deContact; your phone's browser can. Secure your address book with a passkey first, then open deContact there and sign in with it."
	},
	// a new version is out while the app runs (#121, UpdateBanner.svelte)
	update: {
		ready: 'A new version of deContact is ready.',
		reload: 'Reload',
		secureFirst: 'Secure your address book first, then reload: until then it lives in this tab only.',
		secure: 'Secure with a passkey',
		busy: 'Creating the passkey…',
		notNow: 'Not now'
	},
	// the section of a new photo (PhotoCrop.svelte)
	photoCrop: {
		title: 'Choose the section',
		hint: 'Drag the photo to move it. Pinch, scroll or use the slider to zoom; with the keyboard, the arrow keys move it and + and − zoom.',
		section: 'Section of the photo',
		zoom: 'Zoom',
		opening: 'Opening the photo…',
		use: 'Use photo',
		using: 'Making the photo…'
	}
};
