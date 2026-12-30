// French (#89): the same keys as en.js; a key it lacks shows in English. Placeholders like {name}
// are filled in by t().
export default {
	// what search engines and link previews read (seo.js), and the picture of the preview
	// (scripts/brand/og-image.html): the page of each language has its own
	meta: {
		title: 'deContact – se met à jour tout seul · local · pair à pair',
		description:
			"Le carnet d'adresses local, pair à pair, qui se met à jour tout seul. Scanne un code QR, échange des cartes de visite, et tes contacts restent à jour d'eux-mêmes, sans serveur qui les détienne.",
		previewDescription: "Scanne un code QR, échange des cartes de visite. Tes contacts restent à jour d'eux-mêmes, sans serveur qui les détienne.",
		imageAlt: "deContact : deux cartes de visite qui s'échangent, et les mots : se met à jour tout seul, local, pair à pair.",
		imageLead: 'se met à jour tout seul ·<br />local · pair à pair',
		noscript: "Le carnet d'adresses local, pair à pair, qui se met à jour tout seul. deContact fonctionne dans ton navigateur et a besoin de JavaScript.",
		source: 'Code source et documentation sur GitHub',
		// the page an invitation link leads over (lib/seo.js INVITATION_PAGES): what a messenger shows of it
		invitation: {
			title: 'Tu as reçu une carte de visite',
			description: "Quelqu'un t'a envoyé sa carte de visite avec deContact. Ouvre le lien pour la voir. Si tu veux, envoie la tienne en retour. Sans compte et sans rien installer.",
			previewDescription: 'Ouvre le lien pour la voir. Si tu veux, envoie la tienne en retour. Sans compte et sans rien installer.',
			imageAlt: "deContact : deux cartes de visite qui s'échangent, et les mots : Tu as reçu une carte de visite.",
			imageLead: 'Tu as reçu<br />une carte de visite'
		}
	},
	// the web app manifest (lib/web-manifest.js): the labels of its screenshots in the install dialog
	manifest: {
		screens: {
			exchange: "Échange : affiche ton code ou scanne celui de l'autre",
			code: "Ton code, et ce que l'application prépare pour lui",
			contacts: 'Tes contacts, qui se mettent à jour tout seuls',
			card: 'Ta carte de visite, telle que tes contacts la voient'
		}
	},
	// what the app says about its build (AppInfo.svelte)
	about: {
		version: 'Version {version}',
		versionNext: 'Version {version} → {next}',
		published: 'publiée le {date}',
		commit: 'commit {commit}',
		source: 'Code source sur GitHub'
	},
	language: {
		label: 'Langue',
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
			ask: 'Ta langue manque ?',
			text: "deContact parle pour l'instant anglais, allemand, espagnol, français, hindi, italien, russe et chinois. Une langue de plus, c'est un fichier de textes à traduire, sans aucune programmation. Envoie-le-nous par pull request ou par e-mail.",
			guide: 'Comment ajouter une langue (guide en anglais)',
			mail: 'Écrire un e-mail',
			subject: 'deContact dans une langue de plus'
		}
	},
	// light or dark (#110, ThemeSwitch.svelte): as the system is set, or a choice
	theme: {
		label: 'Thème',
		system: 'Système',
		light: 'Clair',
		dark: 'Sombre',
		help: 'Système : clair ou sombre, selon le réglage de cet appareil.'
	},
	// the accent colour (#110, AccentSwitch.svelte): the colour of buttons, links and marks
	accent: {
		label: "Couleur d'accent",
		blue: 'Bleu',
		teal: 'Bleu canard',
		purple: 'Violet',
		help: 'La couleur des boutons, des liens et des repères.'
	},
	common: {
		cancel: 'Annuler',
		continue: 'Continuer',
		close: 'Fermer',
		ok: 'OK',
		on: 'Activé',
		off: 'Désactivé',
		openMenu: 'Ouvrir le menu',
		closeMenu: 'Fermer le menu'
	},
	header: {
		peers: {
			none: 'Pas de réseau, ou connexion en cours…',
			seed: "Nœud d'amorçage connecté",
			swarm: 'Essaim connecté',
			count: { one: '({count} pair)', other: '({count} pairs)' }
		}
	},
	// which peers, and how they are connected: the header's toggletip and Settings → Network
	// (lib/network/peer-list.js, PeerList.svelte)
	// starting a relay of one's own from the app (RelayStart.svelte, lib/network/relay-start.js)
	relayStart: {
		offer: "Tu utilises en ce moment un relais intégré. Ton propre relais n'appartient qu'à toi : il relie tes appareils et garde ton carnet d'adresses pendant qu'ils sont éteints.",
		offerEnter: 'Tu utilises en ce moment un relais intégré. Si tu en héberges un toi-même, saisis son adresse.',
		start: 'Démarrer un relais',
		enter: 'Saisir une adresse',
		running: 'Ton relais fonctionne',
		notConnected: 'Ton relais',
		manage: 'Gérer',
		started: 'démarré depuis deContact',
		days: { one: 'Crédits pour environ {count} jour', other: 'Crédits pour environ {count} jours' },
		settingsEnter: 'Tu en as déjà un ? Saisis son adresse ci-dessous.',
		dialog: {
			eyebrow: 'Réseau',
			title: 'Démarrer ton propre relais',
			intro: "Ton propre nœud relais : une petite machine virtuelle que tu loues. deContact le met en place et l'ajoute pour toi.",
			close: 'Fermer',
			cancel: 'Annuler'
		},
		connect: {
			title: 'Connecter le portefeuille',
			text: 'Le nœud tourne sur Aleph Cloud et se paie en crédits Aleph depuis ton portefeuille. MetaMask est pris en charge.',
			none: "Aucun portefeuille trouvé dans ce navigateur. Sur un ordinateur, cela fonctionne avec l'extension MetaMask ; sur un téléphone, dans le navigateur de l'application MetaMask.",
			again: 'Chercher à nouveau',
			connected: '{account} connecté',
			button: 'Connecter le portefeuille',
			connecting: 'Connexion…'
		},
		costs: {
			title: 'Vérifier les coûts',
			server: 'Nœud',
			serverSpec: '{vcpus} vCPU · {memory} Go de RAM',
			perDay: 'Coût',
			perDayValue: '{credits} crédits par jour',
			perMonth: 'En 30 jours',
			sources: {
				ratio: '{credits} crédits valent 1 dollar américain',
				ratioLink: "outil en ligne de commande d'Aleph",
				price: 'Prix par heure selon',
				priceLink: "les tarifs d'Aleph",
				rate: 'Euros au taux de référence de la BCE du {date}',
				noRate: "Aucun taux de l'euro n'a pu être lu : dollars seulement."
			},
			balance: 'Tes crédits',
			balanceValue: '{credits} crédits',
			lasts: 'Suffisent pour environ',
			lastsValue: { one: '{count} jour', other: '{count} jours' },
			end: "Quand les crédits sont épuisés, le relais s'arrête. Ton carnet d'adresses reste sur tes appareils.",
			short: 'Tes crédits ne suffisent pas pour une journée entière. Recharge-les chez Aleph avant de démarrer le relais.',
			loading: 'Lecture des coûts…',
			summary: '{credits} crédits par jour · suffisent pour environ {days}',
			back: 'Retour'
		},
		run: {
			title: 'Démarrer',
			parts: {
				server: 'Création du nœud',
				relay: 'Démarrage du relais',
				dial: "deContact s'y connecte",
				books: "Le relais garde ton carnet d'adresses"
			},
			wait: "Cela peut prendre quelques minutes. Tu peux fermer la fenêtre : deContact ajoute le relais dès qu'il répond.",
			closeRunning: 'Fermer, ça continue',
			done: "Désormais, deContact s'y connecte en premier, et ta carte de visite l'indique : tes autres appareils l'utilisent aussi.",
			view: 'Voir le relais',
			failed: "Le relais n'a pas pu être démarré.",
			noAnswer: "La machine virtuelle a été créée, mais le nœud relais n'a pas répondu à temps. Vérifie plus tard dans Paramètres → Réseau s'il fonctionne.",
			again: 'Réessayer'
		}
	},
	peers: {
		title: 'Pairs connectés',
		// to Settings → Network, where the address of a relay of one's own is entered
		addRelay: 'Ajouter un relais',
		none: 'Pas encore de pair : deContact continue de chercher un relais.',
		offline: "Cet appareil n'a pas de réseau : deContact se reconnecte dès qu'il revient.",
		reconnect: 'Reconnecter',
		reconnecting: 'Connexion…',
		summary: '{peers} : {parts}',
		total: { one: '{count} pair', other: '{count} pairs' },
		relays: { one: '{count} relais', other: '{count} relais' },
		noRelay: 'aucun relais',
		browsers: { one: '{count} navigateur', other: '{count} navigateurs' },
		browsersWays: '{browsers} ({ways})',
		wayCount: '{count} {way}',
		directWay: 'en direct, {transport}',
		relayed: 'via un relais',
		directOver: '{transport}, en direct',
		relayedVia: 'via le relais {relay} ({transport})',
		relayedOver: 'via un relais ({transport})',
		also: 'également ouvert : {ways}',
		kind: { relay: 'Relais', browser: 'Navigateur' },
		version: 'Fonctionne avec orbitdb-relay {version}',
		transport: {
			webrtc: 'WebRTC',
			webtransport: 'WebTransport',
			wss: 'WebSocket Secure',
			ws: 'WebSocket',
			'webrtc-direct': 'WebRTC Direct',
			quic: 'QUIC',
			tcp: 'TCP',
			other: 'autre transport'
		},
		copy: "Copier l'identifiant de pair complet de {id}",
		copied: 'Identifiant de pair copié',
		copyFailed: 'Copie impossible'
	},
	// what the search for relays did: the header's toggletip and Settings → Network
	// (lib/network/relay-search.js, RelaySearch.svelte); error messages come as the browser or
	// libp2p gives them
	relaySearch: {
		title: 'Recherche de relais',
		remembered: { one: 'Déjà connu : {count} relais', other: 'Déjà connus : {count} relais' },
		alephNotAsked: 'Aleph pas encore interrogé',
		alephAsking: "Interrogation d'Aleph… depuis {time}",
		alephFailed: 'Aleph injoignable ({time}) : {error}',
		alephSkipped: 'Pas de réponse : {error}',
		alephAnswered: 'Aleph a répondu ({host}, {time}). Inscriptions : {posts} ; actuelles : {current} ; pour deContact : {ours} ; vérification réussie : {trusted}',
		alephFound: { one: 'Retenu : {count} relais', other: 'Retenus : {count} relais' },
		checkFailed: 'La vérification des signatures a échoué : {error}',
		clock: "D'après l'horloge de cet appareil, l'inscription la plus récente date de {hours} h ; seules celles des dernières 24 h comptent. L'horloge est-elle à l'heure ?",
		relay: '{state} ({time})',
		state: {
			unreachable: 'injoignable',
			connected: 'connecté',
			reserved: 'place réservée',
			refused: 'réservation refusée',
			'no-hop': 'connecté, mais sans service de relais',
			closed: 'déconnecté'
		}
	},
	// the four places (#110), at the bottom on a phone, a rail on a desktop
	// the business card or the photo, name and details (CardViewSwitch.svelte, lib/card/card-view.js)
	cardView: {
		label: 'Afficher comme',
		card: 'Carte de visite',
		profile: 'Photo, nom et coordonnées'
	},
	nav: {
		label: 'Navigation principale',
		exchange: 'Échange',
		contacts: 'Contacts',
		card: 'Ma carte de visite',
		settings: 'Paramètres',
		// said to a screen reader after My business card, where the dot is (MainNav.svelte)
		unsaved: 'modifications pas encore enregistrées'
	},
	// the checklist of Show my code (#110, readiness.js)
	readiness: {
		title: 'Préparation',
		book: "Carnet d'adresses ouvert",
		network: 'Réseau démarré',
		relay: 'Relais trouvé et connecté',
		reachable: "Joignable pour l'autre téléphone",
		link: "Lien d'invitation signé",
		card: 'Ta carte de visite porte un nom',
		fillCard: 'Remplir ma carte de visite',
		ready: 'Prêt pour le scan',
		// the checklist in one line (ReadinessList.svelte): the step under way, how far it is
		count: '{n} sur {total}',
		doing: {
			book: "Ouverture du carnet d'adresses…",
			network: 'Démarrage du réseau…',
			relay: "Recherche d'un relais…",
			reachable: "Mise en place de la connexion pour l'autre téléphone…",
			link: "Signature du lien d'invitation…"
		},
		problem: {
			relay: 'Pas encore de relais trouvé',
			reachable: 'Pas encore joignable',
			card: "Ta carte de visite a besoin d'un nom"
		},
		gettingReady: 'Préparation de ton code…',
		notReachable:
			"Pas encore joignable. L'autre personne peut déjà scanner, et l'échange se termine dès que vous êtes tous les deux en ligne (le lien est valable 24 heures).",
		state: {
			done: 'terminé',
			waiting: 'en cours',
			problem: 'demande ton attention'
		}
	},
	// circles (#100): which fields of our card a group of contacts sees
	circles: {
		hint: 'Chaque contact peut être dans un cercle, et ne reçoit que les champs de ta carte de visite que son cercle montre. Ton nom y figure toujours.',
		newCircle: 'Cercle {n}',
		nameOf: 'Nom du cercle {n}',
		remove: 'Retirer le cercle {name}',
		add: 'Ajouter un cercle',
		// removing a circle that has members, or is the one new codes are for
		removeMembers: {
			one: '{count} contact est dans {name}. Choisis où il va avant de retirer le cercle.',
			other: '{count} contacts sont dans {name}. Choisis où ils vont avant de retirer le cercle.'
		},
		removeDefault: 'Les nouveaux codes sont pour {name}. Ils seront pour le cercle que tu choisis ici.',
		moveTo: 'Déplacer vers',
		removeConfirm: 'Retirer le cercle',
		matrix: 'Ce que voit chaque cercle',
		field: 'Champ',
		name: 'Nom',
		photo: 'Photo',
		// the job title goes with the organisation (circles.js cardForCircle)
		organization: 'Organisation et fonction',
		shows: '{circle} voit {field}',
		defaultCircle: 'Un nouveau code est pour',
		defaultCircleHelp: "Qui ouvre ton code rejoint ce cercle. La page d'accueil te laisse en choisir un autre, et le retient sur cet appareil.",
		// a business card per circle (circles.js businessCard), when there are other business cards
		businessCards: 'Carte de visite par cercle',
		businessCardsHelp: 'Ses membres reçoivent celle-ci, sauf si tu en as choisi une autre pour eux sur leur page.',
		businessCardFor: 'Carte de visite pour {circle}',
		save: 'Enregistrer les cercles',
		// how many changes "Save circles" would save, in the bar that stays in view meanwhile
		unsaved: { one: '{count} modification, pas encore enregistrée', other: '{count} modifications, pas encore enregistrées' },
		// the name is always on the card: its row in place of a checkbox
		always: 'toujours',
		// a phone: one circle at a time (#110)
		sees: '{name} voit',
		rename: 'Renommer {name}',
		renameDone: 'Terminé',
		removeShort: 'Retirer',
		// the start screen: the circle whoever opens the code joins (Exchange.svelte)
		codeFor: 'Pour qui est le code ?',
		all: 'Tout',
		codeShowsAll: "La carte ci-dessus montre ce que l'autre reçoit : toutes tes coordonnées.",
		codeLeavesOut: "La carte ci-dessus montre ce que l'autre reçoit. Non transmis : {fields}.",
		// the request dialog
		codeForHelp: 'Cette personne reçoit ce que ce cercle montre. Les Paramètres indiquent ce que voit chaque cercle.',
		defaults: {
			family: 'Famille',
			friends: 'Amis',
			acquaintances: 'Connaissances',
			business: 'Professionnel'
		},
		// a contact's page
		circleOf: 'Cercle',
		wholeCard: 'Aucun cercle : toute ta carte de visite',
		narrower: '{name} garde ce qui lui est déjà parvenu. Désormais, ce contact ne reçoit que ce que ce cercle montre.',
		narrowerNameless: "Cette personne garde ce qu'elle a déjà reçu. Désormais, elle ne reçoit que ce que ce cercle montre.",
		// a contact whose circle we no longer have (removed on another device, or our circles unreadable)
		gone: "Un cercle que tu n'as plus : seulement ton nom"
	},
	// the start screen (#110)
	// My card (MyCard.svelte, #110): the card as others see it; before the first save, why
	card: {
		// the heading of My business card while the form is open
		editing: 'Modifier la carte de visite',
		whyWhat: 'Voici ta carte de visite : ce que les gens reçoivent quand vous échangez vos codes.',
		whyWho: "Seules les personnes avec qui tu échanges peuvent la lire. Elle est scellée pour chacune d'elles.",
		whyUpdates: 'Quand quelque chose change, la nouvelle version leur arrive toute seule.',
		later: 'Plus tard',
		asOthersSeeIt: 'Voici comment tes contacts voient ta carte de visite.',
		// another business card made the main one (business-cards.js withMainBusinessCard)
		makeMain: 'En faire la carte de visite principale',
		makeMainConfirm: "Toutes les personnes qui reçoivent ta carte de visite principale, et pour qui tu n'en as pas choisi d'autre, reçoivent désormais « {name} ». Ta carte principale actuelle reste comme autre carte de visite.",
		makeMainYes: 'En faire la carte principale',
		previousMain: 'Ancienne carte principale',
		recipients: 'Ont aussi ta carte de visite',
		recipientsHelp: "Des personnes qui ne sont pas dans tes contacts : tu n'as partagé que ta carte de visite, ou tu as retiré le contact.",
		recipientNameless: "Quelqu'un sans nom ({id})",
		edit: 'Modifier',
		// the photo or the initials on My card, a button (MyCard.svelte)
		addPhoto: 'Ajouter une photo',
		photoMenu: 'Ta photo : la changer ou la retirer',
		changePhoto: 'Changer la photo',
		removePhoto: 'Retirer la photo',
		// the entries of a card (#109, CardEntries.svelte): "Phone · Mobile"
		entryLabel: '{kind} · {label}',
		kinds: {
			phone: 'Téléphone',
			email: 'E-mail',
			address: 'Adresse',
			social: 'Profil'
		},
		labels: {
			mobile: 'Mobile',
			home: 'Domicile',
			work: 'Travail',
			private: 'Privé',
			other: 'Autre'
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
			website: 'Site web',
			other: 'Autre'
		},
		copyAddress: "Copier l'adresse",
		// our other business cards on My card (business-cards.js)
		otherCards: 'Autres cartes de visite : {names}',
		// the card as a picture (BusinessCard.svelte)
		businessCard: 'Carte de visite',
		businessCardOf: 'Carte de visite de {name}'
	},
	exchange: {
		ready: "Prêt pour l'échange",
		connecting: 'Connexion…',
		notReachable: 'Pas encore joignable via un relais',
		fillCard: 'Remplis ta carte de visite : avec elle, les gens reçoivent ton nom',
		// not "my card": the navigation's link has that name
		fillCardNow: 'La remplir maintenant',
		showCode: 'Afficher mon code',
		// the business cards, one after the other on the start screen (Exchange.svelte)
		cards: 'Tes cartes de visite',
		previousCard: 'Carte de visite précédente',
		nextCard: 'Carte de visite suivante',
		cardOf: '{name} · {n} sur {total}',
		scan: 'Scanner un code',
		// the text of a QR code, copied with a tap on it and sent by its owner (contact-address.js)
		paste: 'Coller plutôt un code copié',
		pasteLabel: 'Code copié',
		pastePlaceholder: 'Commence par did:key: ou https://',
		pasteHelp: "Tu obtiens ce texte quand quelqu'un touche le code QR sous « Afficher mon code » et te l'envoie.",
		ask: 'Demander'
	},
	home: {
		waiting: 'En attente du téléphone de {name}…',
		waitingNameless: "En attente du téléphone de la personne qui t'a envoyé l'invitation…",
		// the other side: somebody opened our code with a two-way exchange (link-outcomes.js)
		given: "{name} a ta carte de visite et peut t'envoyer la sienne.",
		givenNameless: "Ta carte de visite a été reçue. La personne peut t'envoyer la sienne.",
		// a link for a post of ours that still works (#298)
		postLink: "Ton lien pour une publication fonctionne jusqu'au {date}.",
		withdrawPostLink: 'Retirer',
		// how many got our card through it, and the answers that wait for our choice (#298)
		postShared: 'Partagé par ce lien : {count}',
		postAnswersWaiting: "Réponses qui t'attendent : {count}",
		postAnswerSwap: '{who} souhaite échanger vos cartes de visite.',
		postAnswerOnlyYours: '{who} souhaite recevoir ta carte de visite.',
		postAnswerShare: 'Partager avec {who}',
		postAnswerDecline: 'Refuser la réponse de {who}',
		shareWithAll: 'Partager avec tous',
		postAnswerFailed: "Cela n'a pas fonctionné pour l'instant. La réponse reste dans la liste : réessaie dans un instant."
	},
	// what became of the code we showed (ExchangeNotices.svelte, link-outcomes.js)
	exchangeDone: {
		given: '{name} a ta carte de visite',
		givenNameless: 'Ta carte de visite a été reçue',
		complete: 'La carte de visite de {name} est dans tes contacts',
		completeNameless: 'Sa carte de visite est dans tes contacts',
		open: 'Ouvrir sa carte',
		// somebody we had already opened a code of ours (#263)
		again: '{name} a ouvert ton invitation. Sa carte de visite est déjà dans tes contacts.',
		againNameless: "Quelqu'un de tes contacts a ouvert ton invitation.",
		// a card arrived under a new identity, with the name or an email of a contact we have (#263, duplicates.js)
		twice: '{name} est maintenant deux fois dans tes contacts',
		twiceWhy: "Probablement la même personne sous une nouvelle identité, depuis un navigateur qui n'avait rien d'elle. Sur sa carte, tu peux fusionner les deux."
	},
	// the camera that reads a contact's QR code (QrScanner.svelte, <qr-scanner> of
	// @le-space/libp2p-webrtc-qr)
	scanner: {
		label: "Scanner le code QR d'un contact",
		close: 'Fermer',
		unsupported: 'Ce navigateur ne peut pas ouvrir de caméra. Colle plutôt un code copié.',
		insecure: "La caméra n'est autorisée que sur une page sécurisée (https). Colle plutôt un code copié.",
		denied: "La caméra a été refusée. Autorise-la dans la barre d'adresse et appuie à nouveau sur Scanner.",
		noDevice: "Aucune caméra n'a répondu. Si une autre application l'utilise, ferme-la d'abord.",
		starting: 'Démarrage de la caméra…',
		looking: "Recherche d'un code… tiens-le bien stable et remplis environ la moitié du cadre.",
		stillLooking: 'Recherche toujours en cours… {attempts} essais. Approche-toi un peu et évite les reflets.',
		notContact: "Ce n'est ni un contact ni une invitation deContact.",
		animated: 'Code animé : {received} parties sur {total}. Continue à tenir bien stable.',
		animatedUnknown: 'Code animé. Continue à tenir bien stable.'
	},
	toast: {
		success: "C'est fait",
		warning: 'Remarque',
		error: 'Erreur',
		close: 'Fermer la notification'
	},
	contacts: {
		// a contact's page: their business card, or everything else (ContactPage.svelte)
		// the chips above the list (ContactList.svelte): a circle's contacts only
		circles: { label: 'Cercles', all: 'Tous', none: 'Sans cercle', edit: 'Modifier les cercles' },
		tabs: { label: 'Carte et détails de {name}', card: 'Carte', details: 'Détails', cardHint: 'Touche la carte pour la voir en plein écran.' },
		search: 'Rechercher…',
		searchLabel: 'Rechercher dans les contacts',
		// the search found nobody (ContactList.svelte); with a circle chosen, a way to all contacts
		noMatch: 'Aucun contact ne correspond à « {query} ».',
		noMatchInCircle: 'Aucun contact dans {circle} ne correspond à « {query} ».',
		searchAll: 'Rechercher dans tous les contacts',
		add: 'Ajouter un contact',
		back: 'Tous les contacts',
		// beside the list on a desktop, before a contact is open (#110)
		choose: 'Choisis un contact à gauche pour voir sa carte de visite.',
		remove: 'Retirer le contact',
		empty: "Pas encore de contacts. Affiche ton code ou scanne celui de l'autre dans Échange.",
		nameless: "Quelqu'un sans nom sur sa carte de visite",
		// a contact's page: the card in words, the technical parts collapsed (#110)
		// my notes on a contact (#109): ours alone
		notes: {
			label: 'Mes notes',
			hint: "Personne d'autre que toi ne les voit. Elles ne font pas partie de la carte de visite de {name}.",
			hintNameless: "Personne d'autre que toi ne les voit. Elles ne font pas partie de la carte de visite.",
			save: 'Enregistrer la note'
		},
		details: {
			technical: 'Détails techniques',
			did: 'DID',
			book: "Carnet d'adresses"
		},
		clearSearch: 'Effacer la recherche',
		removeLead: "Le contact quitte ton carnet d'adresses, et ses mises à jour ne t'arrivent plus.",
		removeWithdraw: 'Retirer aussi ma carte de visite chez {name}',
		removeWithdrawNameless: 'Retirer aussi ma carte de visite chez ce contact',
		removeWithdrawHelp: "Coché : tes mises à jour n'arrivent plus à cette personne. Décoché : elle garde ta carte de visite, et tu la retrouves sous « Ma carte de visite ». Dans les deux cas, elle garde ce qu'elle a déjà reçu.",
		stopSharing: 'Ne plus partager',
		stopSharingTitle: 'Ne plus partager ta carte de visite avec {name} ?',
		stopSharingTitleNameless: 'Ne plus partager ta carte de visite ?',
		stopSharingText: "Ta carte de visite quitte son carnet d'adresses, et tes mises à jour ne lui arrivent plus. Cette personne garde ce qu'elle a déjà reçu.",
		stopSharingKept: "Le contact reste dans ton carnet d'adresses, et ses mises à jour t'arrivent toujours.",
		withheld: '{name} ne reçoit pas ta carte de visite.',
		withheldNameless: 'Ce contact ne reçoit pas ta carte de visite.',
		withheldHelp: 'Pour partager à nouveau, échangez vos codes encore une fois.',
		// which of our business cards they get (ContactBusinessCard.svelte, business-cards.js)
		businessCard: {
			label: 'Carte de visite que ce contact reçoit',
			help: 'Par défaut : celle de son cercle, sinon ta carte de visite principale. Son cercle décide toujours quelles coordonnées de cette carte il voit.',
			// none chosen for them: the one of their circle, else the main one (circles.js businessCardOfContact)
			follow: 'Par défaut ({name})',
			default: 'Ta carte de visite principale',
			gone: "Une carte de visite que tu n'as plus"
		},
		duplicate: '{name} est deux fois dans tes contacts.',
		duplicateNameless: 'Ce contact est ici deux fois.',
		merge: 'Fusionner…',
		invited: 'invitation en attente',
		// when they changed their card (their clock) and when it reached this device (ContactPage.svelte)
		// a card made from a form link of ours (lib/forms)
		fromForm: 'Saisie dans le formulaire « {template} »',
		fromFormLink: 'Saisie via le lien vers le formulaire « {label} » ({template})',
		// a card a connected app added (lib/apps, `add`)
		fromApp: 'Ajoutée par {app}',
		changedAt: 'Modifiée le {time}',
		arrivedAt: 'Arrivée ici le {time}',
		canceled: 'demande refusée',
		itemRange: {
			one: '{min}–{max} sur {total} élément',
			other: '{min}–{max} sur {total} éléments'
		},
		pageRange: {
			one: 'sur {total} page',
			other: 'sur {total} pages'
		}
	},
	form: {
		photo: 'Photo',
		choosePhoto: 'Choisir une photo',
		removePhoto: 'Retirer la photo',
		photoProblem: 'Cette image ne peut pas être utilisée.',
		firstName: 'Prénom',
		firstNamePlaceholder: 'Saisir le prénom…',
		lastName: 'Nom',
		lastNamePlaceholder: 'Saisir le nom…',
		organization: 'Organisation (facultatif)',
		title: 'Fonction (facultatif)',
		// the parts of our own card, each behind a tab (ContactForm.svelte)
		tabs: {
			label: 'Parties de ta carte de visite',
			details: 'Informations',
			design: 'Design',
			cards: 'Autres cartes'
		},
		// the bar at the lower edge of the form
		preview: 'Aperçu',
		previewOpen: "Afficher l'aperçu en plein écran",
		previewHint: 'Voici comment tes contacts la verront.',
		unsaved: 'Pas encore enregistré',
		discardTitle: 'Abandonner tes modifications ?',
		discardText: 'Ce que tu as modifié depuis le dernier enregistrement sera perdu.',
		discard: 'Abandonner les modifications',
		keepEditing: 'Continuer à modifier',
		// the design of a business card (DesignPicker.svelte)
		design: {
			legend: 'Design',
			templates: {
				classic: 'Classique',
				bold: 'Audacieux',
				minimal: 'Épuré',
				// two sides and a melody (card-template/builtins.js EXTRAS)
				'christmas-pyramid': 'Pyramide de Noël (deux faces, mélodie)',
				'christmas-nativity': 'Crèche de Noël (deux faces, mélodie)',
				'christmas-robin': 'Rouge-gorge de Noël (deux faces, mélodie)',
				'christmas-pipers': 'Joueurs de cornemuse de Noël (deux faces, mélodie)',
				'christmas-santons': 'Santons de Noël (deux faces, mélodie)',
				'christmas-kings': 'Rois mages (deux faces, mélodie)',
				'christmas-koliada': 'Koliada : Noël russe (deux faces, mélodie)'
			},
			own: 'Ton propre design',
			// a design of one's own (card-template/import.js)
			import: 'Importer tes propres designs (SVG)',
			// where designs are, and how one is built: links to the app's repository on GitHub
			where: 'Pas encore de design ? Sur GitHub :',
			whereDesigns: 'des designs à importer',
			whereGuide: 'comment créer le tien',
			addPortrait: 'Ajouter une version portrait',
			addLandscape: 'Ajouter une version paysage',
			removeOwn: 'Retirer ton propre design',
			// "Meine Designs" (#321): all designs of one's own, kept in the address book
			mineUntitled: 'Ton design {n}',
			added: { one: 'Un design est maintenant dans « Mes designs ».', other: '{count} designs sont maintenant dans « Mes designs ».' },
			addedNone: 'Aucun nouveau design.',
			addedKnown: { one: 'Un y était déjà.', other: '{count} y étaient déjà.' },
			addedFull: { one: "Un n'a pas trouvé de place : « Mes designs » en contient {most} au plus.", other: "{count} n'ont pas trouvé de place : « Mes designs » en contient {most} au plus." },
			addedUse: "Touche un design ci-dessus pour l'utiliser.",
			notDesigns: 'Aucun design que deContact puisse afficher : {problems}.',
			notKept: "Les designs n'ont pas pu être conservés. Ton carnet d'adresses est-il ouvert ?",
			removeMine: 'Retirer de « Mes designs »',
			removeMineTitle: 'Retirer le design ?',
			removeMineText: "« {name} » quitte « Mes designs », aussi sur tes autres appareils. Les cartes de visite qui l'utilisent le gardent jusqu'à ce que tu choisisses un autre design.",
			removeMineConfirm: 'Retirer',
			removed: "« {name} » n'est plus dans « Mes designs ».",
			// the Design tab's last entry: the page Designs (#324)
			allDesigns: 'Tous les designs : découvrir, partager les tiens',
			more: 'Police, son et film',
			// after the tiles: the app's collection, where its seasonal designs are all year (#324)
			moreDesigns: 'Plus de designs',
			problem: "Ce fichier n'est pas un design SVG que deContact peut afficher.",
			bound: "{count} textes de ton design reprennent maintenant les données de ta carte. Vérifie ci-dessous ce qu'affiche chaque texte.",
			noneBound: "Choisis ci-dessous ce qu'affiche chaque texte de ton design.",
			bindings: "Ce qu'affiche chaque texte de ton design",
			fixedText: 'Texte fixe',
			fields: {
				fn: 'Nom',
				phone: 'Téléphone (le premier)',
				email: 'E-mail (le premier)',
				address: 'Adresse sur une ligne'
			},
			landscape: 'Paysage',
			portrait: 'Portrait',
			turns: 'Tourne avec le téléphone'
		},
		// the font of a business card (DesignPicker.svelte, lib/fonts)
		font: {
			label: 'Police',
			help: "Seules les lettres que ta carte affiche l'accompagnent.",
			system: 'La police du téléphone',
			elsewhere: '{family} (ajoutée sur un autre appareil)',
			add: 'Ajouter une police (TTF ou OTF)',
			woff: "C'est un fichier WOFF : choisis plutôt le fichier TTF ou OTF de cette police.",
			notAFont: "Ce fichier n'est pas une police.",
			problem: "Cette police n'a pas pu être utilisée.",
			licenceTitle: "As-tu le droit d'intégrer cette police ?",
			licence: "Les lettres de {family} que ta carte affiche accompagnent ta carte chez chaque contact. Beaucoup de polices le permettent : la SIL Open Font License l'autorise, comme la plupart des Google Fonts ; beaucoup de polices achetées, non.",
			licenceConfirm: "Sa licence m'autorise à l'intégrer à ma carte de visite",
			addFont: 'Ajouter la police'
		},
		// a sound and a film of one's own, by IPFS address (card/media.js, #236)
		media: {
			label: 'Son et film',
			help: "Un son (MP3, Ogg ou M4A, jusqu'à 2 Mo) et un film (MP4 ou WebM, jusqu'à 10 Mo), lus seulement quand quelqu'un touche la carte. Conservés sur cet appareil et récupérés par leur adresse IPFS, jamais depuis un site web : quiconque a l'adresse peut les récupérer, ils sont donc de fait publics. Sans relais qui les conserve, ils ne se lisent que lorsqu'un de tes appareils est en ligne.",
			addSound: 'Ajouter un son',
			addFilm: 'Ajouter un film',
			sound: 'Son, {size}',
			film: 'Film, {size}',
			remove: 'Retirer',
			notSound: "Ce fichier n'est pas un son que l'application sait lire (MP3, Ogg, M4A).",
			notFilm: "Ce fichier n'est pas un film que l'application sait lire (MP4, WebM).",
			tooLarge: 'Ce fichier dépasse {size}.',
			problem: "Ce fichier n'a pas pu être conservé.",
			notReady: "Le réseau n'est pas encore démarré : réessaie dans un instant."
		},
		// a field in one of the card's other languages (languages.js): "In Arabic"
		inLanguage: 'En {language}',
		// an address in another language, folded below the address (EntriesEditor.svelte)
		addressIn: 'Adresse en {language}',
		// a bilingual card (docs/business-card-templates.md, decision 4)
		languages: {
			// the one line the part is folded behind (ContactForm.svelte)
			ask: 'Nom et fonction aussi dans une autre langue ou écriture ?',
			legend: 'Ta carte dans une autre langue ou écriture',
			help: 'Pour les contacts qui lisent une autre écriture. Tu saisis chaque champ toi-même : deContact ne traduit rien. Exemple : Wang Wei, chef de produit, ajoute le chinois et saisit 王伟 et 产品经理. Un contact dont le téléphone ou le navigateur est réglé sur le chinois reçoit alors cette version ; tous les autres reçoivent les champs ci-dessus. Sur la carte, chacun peut changer de version. Un champ laissé vide affiche celui du dessus.',
			default: 'Langue des champs ci-dessus',
			// under that select: why it is worth choosing
			defaultHelp: "Pour qu'un contact qui la lit reçoive les champs ci-dessus, et non l'autre version.",
			notSet: 'Non définie',
			another: 'Autre langue',
			add: 'Ajouter une langue',
			// folds the part again while no language was added
			fold: 'Pas maintenant',
			remove: 'Retirer : {language}'
		},
		// other business cards: one per company or project (business-cards.js)
		businessCards: {
			help: 'Une par entreprise ou projet, avec sa propre organisation, sa fonction, sa photo et ses coordonnées professionnelles. Tes contacts reçoivent la carte ci-dessus, sauf si tu en choisis une autre pour eux.',
			name: 'Nom de cette carte (visible par toi uniquement)',
			namePlaceholder: "p. ex. l'entreprise",
			untitled: 'Carte de visite {n}',
			add: 'Ajouter une carte de visite',
			remove: 'Retirer cette carte de visite',
			// the list of them, and one of them open
			edit: 'Modifier {name}',
			back: 'Toutes les autres cartes de visite',
			// business cards an earlier version of our card had (card/earlier-business-cards.js)
			earlier: {
				title: 'Anciennes cartes de visite',
				help: "Ta carte les contenait avant d'être enregistrée sans elles, sur cet appareil ou un autre. Restaures-en une, puis enregistre avec « Mettre à jour ».",
				untitled: 'Carte de visite sans nom',
				savedAt: "telle qu'enregistrée le {date}",
				restore: 'Restaurer',
				full: 'Tu as {max} autres cartes de visite, le maximum possible. Retires-en une pour en restaurer une autre.'
			}
		},
		// the entries of #109: each kind with its entries, "Add …" for more
		kinds: {
			phones: 'Téléphone',
			emails: 'E-mail',
			addresses: 'Adresse',
			social: 'Réseaux sociaux'
		},
		labelOf: {
			phone: 'Libellé du téléphone {n}',
			email: "Libellé de l'e-mail {n}",
			address: "Libellé de l'adresse {n}"
		},
		networkOf: 'Réseau du profil {n}',
		entryOf: {
			phone: 'Téléphone {n}',
			email: 'E-mail {n}',
			profile: 'Profil {n}'
		},
		removeEntry: {
			phone: 'Retirer le téléphone {n}',
			email: "Retirer l'e-mail {n}",
			address: "Retirer l'adresse {n}",
			profile: 'Retirer le profil {n}'
		},
		more: {
			phone: 'Ajouter un téléphone',
			email: 'Ajouter un e-mail',
			address: 'Ajouter une adresse',
			profile: 'Ajouter un profil'
		},
		phonePlaceholder: 'Numéro de téléphone',
		emailPlaceholder: 'nom@example.com',
		// what a handle looks like, as the field's placeholder
		handles: {
			mastodon: '@nom@serveur.example',
			bluesky: 'nom.bsky.social',
			telegram: '@nom ou +33 …',
			whatsapp: '+33 …',
			signal: 'nom.01 ou +33 …',
			website: 'https://…',
			other: 'Ton nom là-bas'
		},
		notALink: "Affiché comme texte : ce n'est pas un nom de profil {network}.",
		tooLong: '{max} caractères au maximum.',
		street: 'Rue',
		streetPlaceholder: 'Saisir la rue…',
		zipCode: 'Code postal',
		zipCodePlaceholder: 'Saisir le code postal…',
		city: 'Ville',
		cityPlaceholder: 'Saisir la ville…',
		country: 'Pays',
		countryPlaceholder: 'Choisir un pays…',
		// a country typed as text before it was chosen from a list (card/countries.js): it stays until one is chosen
		countryAsWritten: 'Saisi en texte auparavant : choisis le pays dans la liste, sinon il reste tel quel.',
		// the list of countries (CountryPicker.svelte), for a screen reader
		countryList: {
			open: 'Ouvrir la liste des pays',
			close: 'Fermer la liste des pays',
			clear: 'Retirer le pays',
			cleared: 'Pays retiré',
			found: { one: '{count} pays trouvé', other: '{count} pays trouvés' },
			none: 'Aucun pays trouvé'
		},
		update: 'Mettre à jour',
		delete: 'Supprimer',
		save: 'Enregistrer',
		// asked before Delete (#110): a contact of somebody else is removed, one of ours deleted
		removeTitle: 'Retirer {name} ?',
		removeTitleNameless: 'Retirer ce contact ?',
		removeText: "Cette personne ne reçoit plus tes mises à jour, et ta carte de visite quitte son carnet d'adresses.",
		remove: 'Retirer',
		deleteTitle: 'Supprimer {name} ?',
		deleteTitleNameless: 'Supprimer cette carte de visite ?',
		deleteText: "La carte de visite quitte ton carnet d'adresses."
	},
	// a form link (lib/forms, docs/form-links.md): the page whoever opens it sees, and Settings → Form links
	formLink: {
		invalid: {
			title: 'Ce lien est incomplet',
			text: "Il manque une partie du lien. Demande le lien entier à la personne qui te l'a envoyé."
		},
		waiting: 'Recherche du formulaire…',
		waitingWhy: 'Le formulaire arrive par le réseau, depuis la personne qui a envoyé le lien. Cela peut prendre un moment.',
		kept: "Ce que tu saisis est conservé dans le carnet d'adresses de {name}, et nulle part ailleurs. Rien n'en reste dans ce navigateur.",
		sending: 'Envoi…',
		failed: "Tes coordonnées n'ont pas pu être envoyées. Vérifie la connexion et réessaie.",
		optional: '(facultatif)',
		sent: { title: 'Merci', text: '{name} reçoit tes coordonnées.' },
		used: { title: 'Ce lien a déjà été utilisé', text: 'Chaque lien fonctionne une seule fois. Demandes-en un nouveau à {name}.' },
		cancelled: { title: 'Ce lien a été annulé', text: "{name} l'a annulé. Demandes-en un nouveau." },
		expired: { title: 'Ce lien a expiré', text: 'Demandes-en un nouveau à {name}.' },
		broken: {
			title: 'Ce formulaire ne peut pas être affiché',
			text: "Son modèle n'est pas valide. Demande un nouveau lien à {name}."
		},
		// deContact's own template (lib/forms/neutral-template.js): a new text there makes a new template
		template: {
			name: 'Adresse',
			title: 'Tes coordonnées',
			intro: '{inviter} te demande tes coordonnées.',
			button: 'Enregistrer'
		},
		// the fields a template may ask for (extensions/contacts.md of UCEP)
		field: {
			name: 'Nom',
			givenName: 'Prénom',
			familyName: 'Nom de famille',
			organization: 'Organisation',
			title: 'Fonction',
			street: 'Rue et numéro',
			postalCode: 'Code postal',
			city: 'Ville',
			region: 'État ou région',
			country: 'Pays',
			email: 'E-mail',
			phone: 'Téléphone'
		},
		// a value that does not fit the template, by the rule it breaks (lib/forms/form-template.js)
		problem: {
			'value-required': 'Merci de remplir ce champ.',
			'value-too-long': "C'est trop long.",
			'value-not-an-email': "Ce n'est pas une adresse e-mail.",
			'value-not-a-country': 'Choisis un pays dans la liste.',
			'value-pattern-mismatch': "Cela n'a pas la forme demandée.",
			'value-control-character': 'Cela contient des caractères qui ne peuvent pas être conservés.',
			'value-not-asked': "Cela n'a pas été demandé.",
			'wrong-type': 'Cela ne peut pas être conservé.'
		},
		// a connected app asks for a link from a template not added yet (TemplateQuestion.svelte)
		question: {
			title: '{app} veut utiliser un modèle de formulaire',
			anApp: 'Une application',
			text: 'Elle demande des liens vers un formulaire créés à partir du modèle « {name} ». Ce formulaire demande :',
			hint: "Si tu l'ajoutes, l'application peut créer des liens avec ce modèle. Tu peux le retirer à tout moment dans Paramètres → Liens vers un formulaire.",
			add: 'Ajouter le modèle',
			decline: 'Refuser'
		},
		settings: {
			intro: "Un lien vers un formulaire demande ses coordonnées à quelqu'un qui n'utilise pas deContact. Ce que la personne saisit devient un contact dans ton carnet d'adresses. Un modèle dit quels champs le formulaire demande et à quoi il ressemble. Chaque lien fonctionne une seule fois, pendant 14 jours.",
			notSecured: "Protège d'abord ton carnet d'adresses avec une clé d'accès. Tu pourras ensuite créer des liens vers un formulaire.",
			templates: 'Modèles',
			builtin: 'deContact',
			noTemplates: 'Pas encore de modèle.',
			makeLink: 'Créer un lien',
			preview: 'Afficher le formulaire',
			hidePreview: 'Masquer le formulaire',
			remove: 'Retirer',
			link: 'Lien pour une personne',
			copy: 'Copier le lien',
			copied: 'Copié',
			cid: 'Ajouter un modèle par son CID',
			cidHelp: "Un modèle est un petit fichier public. La personne qui l'a créé te donne son CID.",
			add: 'Ajouter',
			addFile: 'Ajouter depuis un fichier',
			unreachable: "Aucun pair n'a ce modèle pour l'instant. Réessaie plus tard, ou ajoute-le depuis un fichier.",
			notACid: "Ce n'est pas le CID d'un modèle de formulaire.",
			refused: "Ce n'est pas un modèle de formulaire que deContact peut utiliser ({rule}).",
			addFailed: "Le modèle n'a pas pu être ajouté.",
			links: 'Liens',
			noLinks: 'Pas encore de lien.',
			byApp: 'créé par {app}',
			openUntil: "Ouvert jusqu'au {date}",
			used: 'Utilisé le {date}',
			cancelled: 'Annulé',
			expired: 'Expiré',
			cancel: 'Annuler le lien'
		}
	},
	qr: {
		heading: 'Partager ton contact',
		// what the code gives, chosen on the start screen: the business card and the circle
		cardFor: '{card} · pour {circle}',
		cardForAll: '{card} · tout',
		change: 'Changer',
		scan: "Fais scanner ce code par l'autre personne avec son appareil photo.",
		scanAsk: "Fais scanner ce code par l'autre personne avec « Scanner un code » dans son application.",
		// a link for a post (#298): shared with many, e.g. on social media
		scanPost: 'Partage ce lien dans une publication, ou fais scanner le code.',
		// the card waits on the relay, sealed to the code, for whoever opens it (#163)
		summaryBoth:
			"Toute personne qui a ce code peut lire cette carte de visite pendant 24 heures, même quand ton téléphone est hors ligne. La première personne peut t'envoyer la sienne tout de suite ; pour toutes les suivantes, on te demande.",
		summaryNow: 'Toute personne qui a ce code peut lire cette carte de visite pendant 24 heures, même quand ton téléphone est hors ligne.',
		summaryPost:
			"Toute personne qui a ce lien peut lire cette carte de visite jusqu'au {date}, même quand ton téléphone est hors ligne. Personne ne devient ton contact sans toi : tu décides pour chaque personne qui t'envoie la sienne. Rouverte, cette fenêtre affiche le même lien.",
		summaryAsk:
			"Seul deContact peut scanner ce code : la personne t'envoie une demande, et tu décides de partager ou non tes coordonnées.",
		copyLink: 'Touche le code pour copier le lien',
		copyLinkHint: 'Pas dans la même pièce ? Touche le code pour copier le lien, et envoie-le par messagerie ou par e-mail.',
		// the link and the card as a picture, through the phone's share sheet (#213)
		shareLink: 'Touche le code pour partager le lien',
		shareLinkHint:
			'Pas dans la même pièce ? Touche le code pour envoyer le lien avec une image de ta carte, par messagerie, e-mail ou réseaux sociaux. Le lien est aussi copié.',
		// on a computer, under the code: the link and the card as a picture, through the share sheet
		sharePicture: 'Partager avec une image de la carte',
		// the words sent with the link through the share sheet (QRCodeModal.svelte)
		shareMine: 'Voici ma carte de visite ({name}). Ouvre le lien pour la voir.',
		shareMineNameless: 'Voici ma carte de visite. Ouvre le lien pour la voir.',
		shareBack: 'Si tu veux, renvoie-moi la tienne.',
		// the share sheet did not open for the link with the card's picture: said under the code
		shareFailedCopied: "Le menu de partage ne s'est pas ouvert. Le lien est copié : colle-le dans ta messagerie. Il part sans l'image de ta carte.",
		shareFailed: "Le menu de partage ne s'est pas ouvert, et le lien n'a pas pu être copié. Fais scanner le code par l'autre personne.",
		copyAddress: 'Touche le code pour le copier comme texte, p. ex. pour une messagerie',
		mode: 'Tes coordonnées',
		shareNow: 'Partager tout de suite',
		letThemAsk: "Laisser demander d'abord",
		forPost: 'Pour une publication, à beaucoup de monde',
		postFor: 'Le lien fonctionne pendant',
		postWeek: 'une semaine',
		postMonth: 'un mois',
		twoWay: 'Demander aussi ses coordonnées',
		twoWayHelp: 'La personne décide si elle envoie les siennes.',
		// the options, folded into one line that says what is chosen
		options: 'Options',
		optionsNow: 'partager tout de suite',
		optionsAsk: "laisser demander d'abord",
		optionsPost: 'pour une publication, {duration}',
		optionsTwoWay: 'réciproque'
	},
	// the request dialog (AddressModal.svelte): somebody asks for our card
	request: {
		label: 'Demande de contact',
		wants: '{who} souhaite recevoir tes coordonnées.',
		wantsBack: '{who} a partagé sa carte de visite avec toi et demande la tienne.',
		what: 'Si tu partages, cette personne reçoit ta carte de visite, et chaque modification ultérieure lui arrive toute seule.',
		whatBack: "Sa carte de visite est dans ton carnet d'adresses. Si tu partages la tienne, cette personne la reçoit, et chaque modification ultérieure lui arrive toute seule.",
		nameAndCity: '{name} ({city})',
		nameless: "Quelqu'un sans nom sur sa carte de visite",
		shareAndAsk: 'Partager et demander la sienne',
		onlyShare: 'Partager seulement la mienne',
		shareMine: 'Partager la mienne',
		// a request with a code of ours whose choice is known (AddressModal.svelte askedBack)
		share: 'Partager',
		codeAskedBack: "Ton code demandait aussi la sienne : si tu partages, cette personne peut t'envoyer sa carte de visite.",
		codeOnlyMine: 'Ton code ne partage que la tienne : cette personne reçoit ta carte de visite, et la sienne ne lui est pas demandée.',
		decline: 'Refuser',
		details: 'Détails',
		asked: 'Demandé le {value}',
		sealed: "La demande est signée par son carnet d'adresses, et personne d'autre que toi ne peut la lire.",
		usedBefore: "Ton lien d'invitation a déjà été utilisé",
		usedBy: 'par {name} : probablement la même personne dans un autre navigateur ou onglet.',
		usedByOther: "par {name}. Cette demande vient de quelqu'un d'autre qui a le lien.",
		usedByNameless: "dans un autre navigateur ou onglet, qui ne t'a envoyé aucune carte de visite.",
		merge: 'Fusionner avec {name}',
		mergeNameless: "Retirer l'autre navigateur",
		mergeHelp: "Tes notes et le cercle passent à cette demande, et l'ancienne entrée est retirée. Si la personne utilise les deux, l'ancienne ne reçoit plus tes mises à jour.",
		circle: 'Cercle'
	},
	onboarding: {
		shared: 'Des coordonnées ont été partagées avec toi',
		added: "{name} est maintenant dans ton carnet d'adresses",
		email: 'E-mail',
		emailPlaceholder: "Saisir l'e-mail…",
		firstName: 'Prénom',
		firstNamePlaceholder: 'Saisir le prénom…',
		lastName: 'Nom',
		lastNamePlaceholder: 'Saisir le nom…',
		street: 'Rue',
		streetPlaceholder: 'Saisir la rue…',
		zipCode: 'Code postal',
		zipCodePlaceholder: 'Saisir le code postal…',
		city: 'Ville',
		cityPlaceholder: 'Saisir la ville…',
		country: 'Pays',
		countryPlaceholder: 'Choisir un pays…',
		phone: 'Téléphone',
		phonePlaceholder: 'Numéro de téléphone',
		saveAndShare: 'Enregistrer et partager avec {name}',
		saveAndShareNameless: 'Enregistrer et partager',
		// until the inviter's card is here: their name is not known yet, and the DID is no name (#110)
		onTheWay: "Quelqu'un t'a envoyé une carte de visite. Elle arrive…",
		// under the card that arrived: who sent it, and the ways on from here
		sent: "{name} t'a envoyé cette carte de visite.",
		sentNameless: "Cette carte de visite t'a été envoyée.",
		giveBack: 'Envoyer mes coordonnées en retour',
		// a link of somebody whose card was here before it was opened (#263, OnBoarding.svelte)
		known: {
			title: 'Tu as déjà {name} dans tes contacts',
			shared: '{name} a aussi ta carte de visite. Les deux cartes se mettent à jour toutes seules.',
			mayGive: "Si {name} n'a pas encore ta carte de visite, tu peux l'envoyer maintenant.",
			open: 'Ouvrir la carte de {name}'
		},
		// above the form's first step, where no address book is kept (#263): the way back to one
		usedBefore: "Tu as déjà utilisé deContact ? Connecte-toi avec ta clé d'accès : tes contacts sont là, et il n'y a rien à remplir de nouveau.",
		keep: 'Enregistrer dans mes contacts',
		what: {
			ask: "Qu'est-ce que c'est ?",
			title: 'Une carte de visite qui se met à jour toute seule',
			card: "Voici la carte de visite numérique de {name}. Elle est maintenant dans ton carnet d'adresses, dans ce navigateur : sans compte, et sans serveur qui détienne tes contacts.",
			cardNameless: "Voici une carte de visite numérique. Elle est maintenant dans ton carnet d'adresses, dans ce navigateur : sans compte, et sans serveur qui détienne tes contacts.",
			updates: 'Quand quelque chose change sur la carte, elle se met à jour ici toute seule.',
			back: "Si tu envoies tes coordonnées en retour, elles ne vont qu'à {name}, et ta carte se met à jour toute seule là-bas aussi.",
			backNameless: "Si tu envoies tes coordonnées en retour, elles ne vont qu'à la personne qui t'a envoyé cette carte, et ta carte se met à jour toute seule là-bas aussi.",
			close: 'Compris'
		},
		// under "on its way": how far the request got, so that a long wait says why (#86)
		net: {
			connecting: 'Connexion au réseau…',
			noRelay: "Recherche d'un relais…",
			asking: { one: "Connecté à {count} relais. Demande à l'autre téléphone en cours…", other: "Connecté à {count} relais. Demande à l'autre téléphone en cours…" },
			delivered: "L'autre téléphone a reçu la demande. Sa carte arrive par le relais…",
			// a link that expired or lost a part: the inviter answers the request themselves
			asked: "L'autre téléphone a reçu la demande. On demande à la personne qui t'a envoyé l'invitation si tu reçois sa carte de visite.",
			noAnswerAsked: {
				one: "L'autre téléphone ne répond pas encore (demandé {count} fois). deContact doit y être ouvert.",
				other: "L'autre téléphone ne répond pas encore (demandé {count} fois). deContact doit y être ouvert."
			},
			noAnswer: {
				one: "L'autre téléphone ne répond pas encore (demandé {count} fois). deContact y est-il ouvert, avec le code QR à l'écran ?",
				other: "L'autre téléphone ne répond pas encore (demandé {count} fois). deContact y est-il ouvert, avec le code QR à l'écran ?"
			}
		},
		// the step it is at, in one line (CardArriving.svelte): words that need no relay; the steps open on a tap
		now: {
			identity: 'Un instant…',
			node: 'Connexion…',
			relay: 'Connexion…',
			request: 'Demande de la carte de visite…',
			card: 'La carte de visite arrive…',
			asked: 'En attente de la réponse…'
		},
		// a link that expired, or lost a part on its way: said instead of "on its way" (onboarding-steps.js)
		link: {
			expired: {
				title: "Ce lien d'invitation a expiré",
				text: "Un lien d'invitation fonctionne pendant {hours} heures. On demande maintenant à la personne qui t'a envoyé l'invitation si tu reçois quand même sa carte de visite : cela ne marche que tant que deContact est ouvert chez elle. Si rien n'arrive, demande-lui un nouveau lien.",
				step: "Le lien d'invitation a expiré"
			},
			invalid: {
				title: "Ce lien d'invitation est incomplet",
				text: "Une partie du lien manque ou a été modifiée, comme cela peut arriver quand on le copie ou le transmet. On demande maintenant à la personne qui t'a envoyé l'invitation si tu reçois quand même sa carte de visite : cela ne marche que tant que deContact est ouvert chez elle. Si rien n'arrive, redemande-lui le lien.",
				step: "Le lien d'invitation est incomplet"
			}
		},
		// the person's own card, in steps (OnBoarding.svelte)
		wizard: {
			steps: 'Les étapes de ta carte',
			next: 'Suivant',
			back: 'Retour',
			enough: 'Ça suffit : enregistrer',
			meanwhile: 'Cela peut prendre un moment. En attendant, tu peux remplir ta propre carte.',
			fillMine: 'Remplir ma carte',
			name: { short: 'Nom', title: 'Qui es-tu ?', lead: 'Tout est facultatif : un nom ou un e-mail suffit.' },
			contact: { short: 'Contact', title: 'Comment te joindre ?', lead: 'Un téléphone, une messagerie ou un profil, si tu veux.' },
			address: { short: 'Adresse', title: 'Et une adresse ?', lead: 'Ton adresse professionnelle, par exemple. Tu peux la laisser de côté.' },
			save: {
				short: 'Terminer',
				lead: "Voici ce que l'autre reçoit. Tu peux le modifier à tout moment, et la modification arrive toute seule.",
				nothingYet: "Rien sur ta carte pour l'instant : il suffit d'un nom, d'un e-mail, d'un téléphone ou d'un profil pour en faire une."
			}
		},
		// the steps the inviter's card takes, and where it waits after 20 s without one (onboarding-steps.js)
		stall: {
			title: 'Les étapes que suit la carte de visite',
			link: "Le lien d'invitation est valide",
			identity: "Le carnet d'adresses sur cet appareil",
			node: 'Cet appareil rejoint le réseau',
			relay: 'Un relais est atteint',
			request: "L'autre téléphone reçoit la demande",
			card: 'La carte de visite arrive',
			since: '(depuis {time})',
			hint: {
				identity: 'Si ça reste bloqué ici : recharge la page, ou ouvre le lien directement dans Safari ou Chrome plutôt que dans une autre application.',
				node: 'Si ça reste bloqué ici : recharge la page, ou ouvre le lien directement dans Safari ou Chrome plutôt que dans une autre application.',
				relay: "Les relais sont joints comme un site web, par le port 443. Si aucun ne répond, essaie un autre réseau : le Wi-Fi au lieu des données mobiles, ou l'inverse. Sur un iPhone, le Relais privé ou « Limiter le suivi de l'adresse IP » peuvent gêner.",
				request: "La demande passe par le relais jusqu'à l'autre téléphone. deContact doit y être ouvert, avec le code QR à l'écran.",
				card: "L'autre téléphone a la demande et écrit sa carte de visite. Si ça reste bloqué ici : deContact doit y rester ouvert jusqu'à ce que la carte soit passée."
			}
		},
		inviter: "La personne qui t'a envoyé l'invitation",
		saving: 'Enregistrement de ta carte de visite…',
		savingAndSharing: 'Enregistrement et envoi de ta carte de visite…',
		saveOnly: 'Enregistrer seulement',
		save: 'Enregistrer',
		problem: "Ta carte de visite n'a pas pu être enregistrée. Réessaie.",
		// the link opened again after the person chose (OnBoarding.svelte): no form, what was done
		again: {
			title: 'Tu as déjà accepté cette invitation',
			shared: '{name} a ta carte de visite.',
			sharing: "Ta carte de visite part chez {name} dès que l'autre téléphone répond.",
			only: "Tu as enregistré ta carte de visite sans la partager : {name} ne l'a pas.",
			saved: 'Ta carte de visite est enregistrée.',
			contacts: 'Voir mes contacts',
			change: 'Changer ce que {name} reçoit'
		},
		// the link taken under another identity, or by somebody it was passed on to (OnBoarding.svelte)
		taken: {
			title: 'Cette invitation a déjà été acceptée',
			you: "C'était toi ? Alors {name} a ta carte de visite. Ton carnet d'adresses est là où tu as accepté l'invitation : dans le navigateur de ton téléphone, ou dans l'application sur ton écran d'accueil. Ouvre-le là-bas, ou connecte-toi avec ta clé d'accès.",
			youNameless: "C'était toi ? Alors ta carte de visite a déjà été envoyée. Ton carnet d'adresses est là où tu as accepté l'invitation : dans le navigateur de ton téléphone, ou dans l'application sur ton écran d'accueil. Ouvre-le là-bas, ou connecte-toi avec ta clé d'accès.",
			again: "Il n'y est plus, ou c'était quelqu'un d'autre ? Alors continue ici : on demande à {name} s'il faut partager.",
			againNameless: "Il n'y est plus, ou c'était quelqu'un d'autre ? Alors continue ici : on demande à la personne qui t'a envoyé l'invitation s'il faut partager.",
			continue: 'Continuer ici'
		},
		// a link for a post that its inviter withdrew (#298)
		withdrawn: {
			title: 'Ce lien a été retiré',
			text: '{name} a retiré ce lien. Demande-en un nouveau à {name}.',
			textNameless: "La personne qui a partagé ce lien l'a retiré. Demande-lui-en un nouveau."
		}
	},
	// the terms of use, the privacy policy and the imprint (lib/legal/, LegalPage.svelte, AcceptTerms.svelte)
	legal: {
		back: 'Retour',
		updated: 'Mise à jour : {date}',
		others: 'Autres textes juridiques',
		terms: "Conditions d'utilisation",
		privacy: 'Confidentialité',
		imprint: 'Mentions légales',
		// the checkbox before an address book starts; the privacy policy is linked, not agreed to
		accept: { before: "J'accepte les ", after: '.', privacyBefore: 'Comment deContact traite les données : ', privacyAfter: '.' }
	},
	// how anybody checks that this is the published app (VerifyNote.svelte)
	verify: {
		title: 'Est-ce la vraie application ? Vérifie-le.',
		text: 'Le code de cette application est public. Tu peux vérifier toi-même si ce site fournit exactement ce qui en a été publié, en quelques étapes que tout le monde peut suivre.',
		link: 'Comment vérifier',
		forged:
			"Ouvre plutôt le guide toi-même sur GitHub ({repository}) : une application falsifiée pourrait renvoyer d'ici n'importe où."
	},
	gate: {
		title: "Ton carnet d'adresses qui se met à jour tout seul",
		// the start screen says what deContact is, what it is good for, and why it asks for a
		// passkey (#110); the examples are behind "Why is this useful?"
		tagline: 'se met à jour tout seul · local · pair à pair',
		lead: 'Tu échanges des cartes de visite par code QR, et chacune de tes modifications arrive toute seule chez tes contacts.',
		useful: 'Ainsi, ils peuvent encore te joindre après un déménagement ou un changement de travail.',
		// the four whose address books people know; what the sentence does not say about them is in
		// docs/threat-model.md ("Not stored with Google, Apple, Microsoft or Meta")
		private:
			'Tes coordonnées ne sont pas stockées chez Google, Apple, Microsoft ou Meta. Elles sont chiffrées de bout en bout : seuls toi et tes contacts pouvez les lire.',
		why: "Une clé d'accès ouvre ton carnet d'adresses : sans compte, sans mot de passe.",
		usefulTitle: 'À quoi ça sert ?',
		usefulText:
			"On perd facilement de vue les personnes rencontrées lors d'une conférence, en formation, à l'université ou au travail : ensuite on déménage, on change de travail, de numéro de téléphone ou d'adresse e-mail, ou on quitte un réseau social. Avec deContact, tes nouvelles coordonnées leur arrivent toutes seules, et les leurs t'arrivent aussi.",
		otherWays: "Autres façons de l'ouvrir",
		legacySeedRemoved:
			"deContact ouvre désormais ton identité avec une clé d'accès. La phrase secrète enregistrée dans ce navigateur a été supprimée ; son DID et son carnet d'adresses ne sont pas repris.",
		unsupported: "Ce navigateur ne peut pas utiliser de clés d'accès.",
		askNewTitle: "Cette clé d'accès n'ouvre aucun carnet d'adresses que nous ayons trouvé",
		askNewText:
			"Si tu as créé ton carnet d'adresses deContact avec cette clé d'accès sur cet écran, continue : la même identité et le même carnet d'adresses reviennent du réseau. Si tu as protégé un carnet d'adresses avec elle après un lien d'invitation, ne continue pas, car cela démarre un nouveau carnet d'adresses vide : son coffre n'est peut-être pas encore arrivé sur le réseau, alors vérifie à nouveau dans un instant. Sinon, annule, puis ouvre un lien d'appareil, importe un fichier de coffre ou utilise tes mots de récupération.",
		continueWithPasskey: "Continuer avec cette clé d'accès",
		lookAgain: 'Vérifier à nouveau',
		installedHint:
			"deContact démarre vide ici : l'application sur l'écran d'accueil ne garde rien de Safari. Connecte-toi avec la clé d'accès qui protège ton carnet d'adresses, la dernière que tu as créée, et ton carnet d'adresses revient du réseau.",
		// installed before the address book was secured: there is no passkey to sign in with yet
		installedNotSecured:
			"Pas encore protégé ? Retourne dans Safari, où ton carnet d'adresses est encore ouvert, protège-le là-bas avec une clé d'accès, puis rouvre cette application.",
		onboardingHint: "Crée une clé d'accès pour ouvrir ton propre carnet d'adresses, puis les coordonnées arrivent.",
		handedOver:
			"Un coffre venant d'un autre appareil est prêt : ouvre-le avec l'une de ses clés d'accès ou avec les mots de récupération.",
		unlock: "Déverrouiller avec la clé d'accès",
		anotherPasskey: "Utiliser une autre clé d'accès",
		// a passkey of a former passkey domain, or of this address only (passkey-domains.js)
		olderPasskey: "Utiliser une clé d'accès de {domain}",
		passkeyName: "Nom de la nouvelle clé d'accès (facultatif)",
		passkeyNamePlaceholder: 'p. ex. Ordinateur',
		create: "Créer un nouveau carnet d'adresses",
		signIn: "Se connecter avec une clé d'accès existante",
		restoreWords: 'Restaurer avec les mots de récupération',
		wordsLabel: 'Tes 24 mots de récupération',
		openWithWords: 'Ouvrir avec les mots de récupération',
		chooseFile: "Ouvrir un fichier de coffre d'un autre appareil",
		opening: 'Ouverture du coffre…',
		noneCreated:
			"Aucun carnet d'adresses n'a été créé. Ouvre un lien d'appareil, importe un fichier de coffre ou utilise tes mots de récupération.",
		noVault: 'Ce fichier ne contient aucun coffre deContact.'
	},
	passkeys: {
		hint: "Chacune ouvre le même coffre, et avec lui la même identité et le même carnet d'adresses.",
		recoveryWords: 'Mots de récupération',
		openedNow: '{label} (a ouvert cette session)',
		added: 'depuis le {date}',
		reallyRemove: 'Vraiment retirer {label}',
		keep: 'Garder',
		remove: 'Retirer {label}',
		name: "Nom de la nouvelle clé d'accès (facultatif)",
		namePlaceholder: 'p. ex. Clé de sécurité',
		add: "Ajouter une clé d'accès",
		// a passkey that belongs to another domain than the one new passkeys are made for (passkey-domains.js)
		domain: 'de {domain}',
		writeDown:
			'Note ces 24 mots, dans cet ordre, et garde-les en lieu sûr. Ils ne sont affichés que maintenant et ne sont enregistrés nulle part.',
		oldWordsStay:
			"Tes anciens mots ouvrent encore d'anciennes copies des données de ton coffre, et avec elles ton identité. Détruis-les une fois ceux-ci notés.",
		wroteDown: "J'ai noté les mots",
		keepWords: 'Garder ces mots de récupération',
		replaceWords: 'Remplacer les mots de récupération',
		setUpWords: 'Configurer les mots de récupération',
		linkDevice: 'Associer un autre appareil',
		download: 'Télécharger le fichier de coffre',
		linkHint:
			"Ouvre ce lien sur l'autre appareil, puis déverrouille là-bas avec l'une des clés d'accès ou les mots de récupération. L'enregistrement du coffre ne contient aucun secret.",
		deviceLink: "Lien d'appareil",
		deviceLinkQr: "Code QR du lien d'appareil",
		// whether a relay holds the address book and the vault record (PasskeySettings.svelte)
		onRelay: {
			asking: "On demande aux relais s'ils gardent ton carnet d'adresses et ton coffre…",
			held: "Un relais garde ton carnet d'adresses et ton coffre, pour chaque clé d'accès et pour les mots de récupération : un appareil vide les retrouve.",
			notHeld:
				"Aucun relais ne garde ton carnet d'adresses et ton coffre pour l'instant : un appareil vide ne les retrouverait donc pas avec une clé d'accès ou les mots de récupération. Laisse l'application ouverte et connectée un moment, ou télécharge le fichier de coffre.",
			again: 'Redemander aux relais'
		}
	},
	// the passkey after the exchange (#97): a temporary identity until it is secured
	secure: {
		// where the person is after the invitation: the card saved, the passkey, installing (SecureOffer.svelte)
		way: { label: 'Tes prochaines étapes', saved: 'Carte enregistrée', secure: "Protéger avec une clé d'accès", install: "Installer l'application" },
		title: {
			one: 'Garder ce contact ?',
			other: 'Garder ces contacts ?'
		},
		text: "Protège ton carnet d'adresses avec une clé d'accès. D'ici là, il ne vit que dans cet onglet : le fermer te fait perdre ta part de l'échange.",
		button: "Protéger avec une clé d'accès",
		notNow: 'Pas maintenant',
		busy: "Création de la clé d'accès…",
		settingsTitle: 'Pas encore protégé',
		settingsText: "Ce carnet d'adresses ne vit que dans cet onglet. Protège-le avec une clé d'accès pour le rouvrir plus tard.",
		installTitle: 'Encore une étape : installer deContact',
		installWhy: "Une fois l'application installée, tes contacts restent sur ce téléphone, et leurs nouvelles adresses et nouveaux numéros t'arrivent tout seuls, sans serveur qui les détienne.",
		words: 'Noter des mots de récupération',
		signIn: "Déjà une clé d'accès deContact ? Se connecter",
		// an iPhone: the installed app keeps its address book apart from Safari's
		signInHere: "Tu utilises déjà deContact sur cet appareil ? Connecte-toi, et cette carte de visite va dans ton carnet d'adresses.",
		signInWithPasskey: "Se connecter avec une clé d'accès"
	},
	// recovery words and a second passkey, once the address book has grown (SafeguardsOffer.svelte, safeguards.js)
	safeguards: {
		title: { one: '{count} contact : à garder en lieu sûr', other: '{count} contacts : à garder en lieu sûr' },
		text: "Si cette clé d'accès se perd, des mots de récupération sur papier ou une deuxième clé d'accès (un autre appareil, une clé de sécurité) rouvrent ton carnet d'adresses.",
		passkey: "Ajouter une deuxième clé d'accès",
		later: 'Plus tard',
		settings: "Les deux se trouvent aussi dans Paramètres → Clés d'accès et récupération."
	},
	// opened with a passkey of a former passkey domain (PasskeyMove.svelte, passkey-domains.js)
	passkeyMove: {
		text: "Ta clé d'accès appartient à {domain}. Crées-en une aussi pour {current} : elle ouvre ton carnet d'adresses ici et dans les autres applications de ce genre.",
		move: "Créer la nouvelle clé d'accès",
		later: 'Plus tard',
		done: "C'est fait : ta nouvelle clé d'accès ouvre désormais ton carnet d'adresses.",
		refused: "Ce navigateur ne peut pas encore créer cette clé d'accès ici. Ta clé d'accès continue de fonctionner."
	},
	// an invitation that opened in one instance, for whoever uses another (OpenElsewhere.svelte)
	elsewhere: {
		lead: "Tu utilises une autre application de ce genre, et la connexion ci-dessus ne trouve pas ta clé d'accès ? Ouvre l'invitation là-bas :",
		open: 'Ouvrir dans {name}'
	},
	// an invitation that opened in an app's own browser (in-app-browser.js)
	inApp: {
		title: "Cette carte de visite s'ouvre mieux dans {browser}",
		titleBrowser: "Cette carte de visite s'ouvre mieux dans ton navigateur",
		where: 'Tu es dans le navigateur intégré de {app}.',
		whereNameless: "Tu es dans le navigateur intégré d'une application.",
		// the link is good once without asking: what opens here does not stay, so the hint comes before the card
		why: "Pour garder la carte, ouvre le lien dans {browser} : ici, les clés d'accès ne fonctionnent généralement pas, et la carte ne resterait donc pas chez toi. deContact ne peut pas non plus être installé depuis ici.",
		whyBrowser: "Pour garder la carte, ouvre le lien dans ton navigateur : ici, les clés d'accès ne fonctionnent généralement pas, et la carte ne resterait donc pas chez toi. deContact ne peut pas non plus être installé depuis ici.",
		open: 'Ouvrir dans {browser}',
		openBrowser: 'Ouvrir dans le navigateur',
		copy: 'Copier le lien',
		copied: "Copié. Colle-le dans la barre d'adresse de {browser}.",
		copiedBrowser: "Copié. Colle-le dans la barre d'adresse de ton navigateur.",
		copyByHand: 'Impossible de copier ici. Sélectionne le lien et copie-le :',
		link: "Le lien d'invitation",
		menu: 'Ou utilise le menu de cette application (⋯ ou la boussole) : « Ouvrir dans le navigateur ».',
		continue: 'Continuer ici'
	},
	wordsProblem: {
		count: { one: 'Pas assez de mots : il en faut exactement 24.', other: 'Cela fait {count} mots ; il en faut exactement 24.' },
		unknown: "Le mot {position} (« {word} ») n'est pas un mot de récupération.",
		quoted: '« {word} »',
		or: ' ou ',
		meant: 'Voulais-tu dire {words} ?',
		more: { one: "1 autre mot n'est pas un mot de récupération.", other: '{count} autres mots ne sont pas des mots de récupération.' },
		checksum: "Les 24 sont des mots de récupération, mais ils ne vont pas ensemble : l'un a probablement été mal copié, ou deux sont inversés."
	},
	// how many of the 24 words are typed. `one` takes the number too: French counts none as one
	wordsCount: { one: '{count} mot sur 24', other: '{count} mots sur 24' },
	passkeyProblem: {
		cancelledOrTimedOut: "La demande de clé d'accès a été annulée ou a expiré.",
		// added on an iPhone or iPad, and on Android (identity/passkeys.js passkeyProblem)
		hintIos: "Si cela se reproduit : vérifie sous Réglages → Mots de passe que le trousseau iCloud peut conserver les clés d'accès, et ouvre deContact directement dans Safari plutôt que dans une autre application.",
		hintAndroid: "Si cela se reproduit : vérifie que le téléphone a un verrouillage d'écran et que le Gestionnaire de mots de passe de Google peut conserver les clés d'accès, et ouvre deContact directement dans Chrome plutôt que dans une autre application.",
		alreadyThere: "Cet appareil a déjà une clé d'accès pour ce carnet d'adresses : utilise-la pour te connecter.",
		cancelled: 'Annulé.',
		noPrf:
			"Cette clé d'accès ne peut pas dériver de secret (pas de prise en charge de PRF). Utilise une autre clé d'accès, un gestionnaire de mots de passe ou une clé de sécurité avec PRF.",
		// on an iPhone or iPad instead of noPrf (identity/passkeys.js passkeyProblem)
		noPrfIos:
			"Cette clé d'accès ne peut pas dériver de secret (pas de prise en charge de PRF). Sur un iPhone ou un iPad, seule une clé d'accès du trousseau iCloud le peut (iOS 18 ou version ultérieure) : deContact ne peut pas y utiliser de clé de sécurité comme une YubiKey, car iOS ne lui transmet pas cette demande.",
		slotRemoved: "Cette clé d'accès a été retirée du carnet d'adresses conservé ici.",
		locked: "Cette clé n'ouvre pas le carnet d'adresses.",
		slotExists: "Cette clé d'accès ouvre déjà un carnet d'adresses ici.",
		slotInUse:
			"Ce qui a ouvert le coffre pendant cette session ne peut être ni retiré ni remplacé maintenant. Ouvre d'abord le coffre avec une autre clé d'accès.",
		storeUnreadable: 'Le coffre conservé dans ce navigateur est illisible ; il a été laissé tel quel.',
		// the words are right, but nothing they open is here, in a file or with a relay (session.js unlockWithWords)
		wordsNoVault:
			"Aucun carnet d'adresses n'a été trouvé pour ces mots de récupération : ni dans ce navigateur, ni sur un relais pour l'instant. Sur un appareil où ton carnet d'adresses est ouvert, télécharge le fichier de coffre ou ouvre un lien d'appareil (Paramètres → Clés d'accès et récupération), ouvre-le ici, puis saisis les mots à nouveau. Ou bien ce sont d'anciens mots, remplacés depuis."
	},
	// what <passkey-step-dialog> says before the passkey prompts deContact asks for
	passkeyStep: {
		create: {
			title: "Crée maintenant ta clé d'accès",
			why: "Ton appareil crée une clé d'accès pour cette application, avec Touch ID ou ton code PIN par exemple."
		},
		prf: {
			title: 'Maintenant, la clé de tes données',
			why: "Ta clé d'accès donne un secret à l'application, et la clé de tes données en est tirée."
		}
	},
	// other apps paired with this address book (lib/apps, docs/connected-apps.md)
	apps: {
		intro: "Les applications que tu connectes, comme une application de facturation, peuvent chercher dans tous tes contacts, y compris la famille et les amis, lire en entier la carte d'un contact, ajouter de nouveaux contacts, créer des liens vers un formulaire à partir des modèles que tu as ajoutés, et voir quelles applications tes contacts te montrent. Elles n'accèdent à ton carnet d'adresses que lorsque deContact est ouvert sur cet appareil, et seulement après que tu as confirmé qui les utilise.",
		notSecured: "Protège d'abord ton carnet d'adresses avec une clé d'accès. Tu pourras ensuite connecter des applications.",
		connectWithLink: 'Connecter avec un lien',
		connectWithCode: 'Connecter avec un code',
		link: {
			title: 'Un lien pour une application',
			help: "Ouvre le lien dans l'application, ou scanne le code avec elle. Saisis ensuite ici les six chiffres que l'application affiche.",
			label: "Lien pour l'application",
			qr: "Code QR du lien pour l'application",
			until: "Fonctionne une fois, jusqu'à {time}.",
			copy: 'Copier le lien',
			copied: 'Copié',
			close: 'Fermer'
		},
		window: {
			title: 'Les applications peuvent demander pendant deux minutes',
			help: "Dans l'application, ajoute ce carnet d'adresses avec l'adresse ci-dessous et lance la connexion. Saisis ensuite ici les six chiffres que l'application affiche.",
			address: "Adresse de ce carnet d'adresses",
			until: "Ouvert jusqu'à {time}.",
			close: 'Fermer maintenant'
		},
		list: 'Applications connectées',
		none: "Aucune application n'est encore connectée.",
		usedBy: 'Utilisée par {who}',
		you: 'toi',
		connected: 'Connectée le {date}',
		lastUsed: 'Dernière utilisation le {date}',
		neverUsed: 'Pas encore utilisée',
		disconnect: 'Déconnecter',
		scopes: {
			'contacts:card:search': 'Chercher dans tous tes contacts par nom, organisation ou ville',
			'contacts:card:read': "Lire en entier la carte d'un contact",
			'contacts:card:create': "Ajouter de nouveaux contacts à ton carnet d'adresses, marqués de son nom, même quand il est fermé (ils attendent scellés sur un relais) ; ne jamais en modifier ni en retirer",
			'contacts:form-link:create': "Créer des liens vers un formulaire à partir des modèles que tu as ajoutés, par lesquels quelqu'un ajoute sa carte à ton carnet d'adresses",
			'contacts:app:read': 'Voir quelles applications tes contacts te montrent, avec les noms de tes contacts'
		},
		request: {
			title: '{app} veut se connecter',
			who: 'Utilisée par {who}',
			device: 'Appareil {peer}',
			asks: "Elle demande à (décoche ce qu'elle ne doit pas faire) :",
			noScope: 'Laisse au moins une case cochée, ou refuse.',
			code: "Code affiché par l'application",
			codeHelp: "Six chiffres. Ne connecte que si ce sont bien ceux que l'application affiche.",
			wrongCode: "Ce n'est pas le code que l'application affiche. Regarde à nouveau, ou refuse.",
			connect: 'Connecter',
			decline: 'Refuser'
		}
	},
	// the apps we show on our card, and those a contact shows us (#341, lib/card/card-apps.js)
	cardApps: {
		title: 'Applications sur ta carte de visite',
		intro: "Montre à tes contacts quelles applications tu utilises, comme une application de facturation. Leurs applications peuvent alors proposer de travailler avec les tiennes. Personne ne voit une application tant que tu n'as pas coché qui la voit.",
		online: 'Qui voit une application ici peut aussi savoir si elle est ouverte en ce moment.',
		none: "Aucune application n'est encore sur ta carte de visite.",
		offers: 'Propose : {extensions}',
		shownTo: 'Qui voit {name}',
		noCircle: 'Contacts sans cercle',
		remove: 'Retirer',
		removeNamed: 'Retirer {name}',
		add: {
			title: 'Ajouter une application',
			help: "Dans l'application, cherche le lien pour la partager (souvent sous « Partager » ou « Connecter »), copie-le et colle-le ici. Le lien dit où se trouve l'application et ce qu'elle propose. Il ne contient aucun secret.",
			link: "Lien de l'application",
			label: 'Nom que voient tes contacts',
			labelPlaceholder: 'Factures',
			button: 'Ajouter'
		},
		problem: {
			invitation: "C'est une invitation à se connecter. Quiconque lit ta carte pourrait s'en servir pour se connecter. Colle plutôt le lien que l'application affiche pour le partage.",
			link: "Ce n'est pas le lien d'une application. Un tel lien commence par web+ucep:peer, ou c'est une adresse web qui en contient un.",
			extension: "Ce lien ne dit pas ce que l'application propose. Copie le lien que l'application affiche pour le partage.",
			label: "Donne à l'application un nom de 1 à 60 caractères.",
			known: 'Cette application est déjà sur ta carte de visite.',
			full: "Ta carte de visite contient 8 applications au plus. Retires-en une d'abord.",
			save: "L'enregistrement a échoué. Réessaie."
		},
		theirs: {
			title: 'Applications que {name} utilise',
			titleNameless: 'Applications que ce contact utilise',
			help: 'Ton contact te montre ces applications pour que tes applications puissent proposer de travailler avec elles. Rien ne se connecte tout seul.',
			copy: 'Copier le lien',
			copied: 'Copié'
		}
	},
	settings: {
		did: 'DID',
		didHelp: "Dérivé de ton coffre de clés d'accès : le même pour chacune de tes clés d'accès",
		peerId: 'PeerId (LibP2P)',
		peerIdHelp: 'Chaque appareil a un identifiant de pair unique, indépendant de ton identité',
		peers: 'Pairs connectés',
		peersHelp: 'Le nombre de pairs connectés dans notre réseau pair à pair',
		webrtc: 'WebRTC',
		webrtcHelp: "Connexions directes avec d'autres navigateurs. Désactivé : uniquement via le relais.",
		// a browser without WebRTC, e.g. Firefox with media.peerconnection.enabled off (webrtc-support.js)
		webrtcMissing: "Ce navigateur ne propose pas WebRTC, ou l'a désactivé : les autres navigateurs sont joints via le relais.",
		// the network reads WebRTC only when it starts (NetworkSettings.svelte)
		webrtcAfterReload: "S'applique après un rechargement.",
		reloadNow: 'Recharger maintenant',
		webrtcSecureFirst: "S'applique après un rechargement. Protège d'abord ton carnet d'adresses : d'ici là, il ne vit que dans cet onglet, et un rechargement le ferait perdre.",
		// a relay of the person's own (#228, OwnRelays.svelte, lib/network/own-relays.js)
		ownRelay: {
			title: 'Ton propre relais',
			help: "Un relais relie tes appareils à ceux de tes contacts et garde ton carnet d'adresses pendant que tes appareils sont éteints. En plus des relais intégrés, deContact peut en utiliser un que tu héberges toi-même, ou qu'héberge quelqu'un en qui tu as confiance. Ta carte de visite l'indique alors, pour que tes autres appareils et les applications de tes contacts l'utilisent aussi.",
			guide: 'Comment héberger ton propre relais (guide en anglais)',
			// the guide's first step: the relay's RELAY_OWNER_DIDS
			did: 'Un relais que tu mets en place doit savoir pour qui il tourne : il a besoin de ton DID dans ses réglages.',
			copyDid: 'Copier mon DID',
			address: 'Adresse du relais',
			addressHelp: "Colle ce que le relais affiche. Cela commence par /dns4/ ou /ip4/ et se termine par /p2p/ et l'identifiant de pair du relais. Plusieurs adresses conviennent : deContact prend celles qu'un navigateur peut joindre.",
			add: 'Vérifier et enregistrer',
			step: {
				dialling: 'Connexion au relais…',
				asking: "On demande au relais de garder ton carnet d'adresses…"
			},
			saved: "Enregistré. Désormais, deContact se connecte d'abord à ce relais, et ta carte de visite l'indique : tes autres appareils l'utilisent aussi, et tes contacts te joignent par lui.",
			waiting: 'pas encore connecté',
			remove: 'Retirer',
			removeOf: 'Retirer le relais {id}',
			full: 'Tu peux garder au plus {max} relais à toi. Retires-en un pour en saisir un autre.',
			error: {
				empty: "Saisis l'adresse du relais.",
				notAddress: "Ce n'est pas une adresse de relais. Elle commence par /dns4/ ou /ip4/ et se termine par /p2p/ et un identifiant de pair.",
				noPeerId: "L'adresse ne dit pas de quel relais il s'agit : il manque à la fin /p2p/ et l'identifiant de pair du relais.",
				notWebSocket: 'Un navigateur ne peut pas joindre cette adresse. Prends celle qui contient /tls/ws ou /wss.',
				insecure: "Cette adresse n'est pas chiffrée (/ws). deContact ne se connecte à un relais que par une adresse chiffrée, avec /tls/ws ou /wss : le relais a besoin d'un certificat.",
				full: 'Tu peux garder au plus {max} relais à toi. Retires-en un pour en saisir un autre.',
				notStarted: "Le réseau n'a pas encore démarré. Réessaie dans un instant.",
				unreachable: "Le relais n'a pas répondu à cette adresse.",
				notRelay: 'Quelque chose répond à cette adresse, mais ne relaie pas les connexions.',
				noBooks: "Le relais répond, mais il ne garde pas ton carnet d'adresses. Soit il ne garde aucun carnet d'adresses deContact (il doit tourner avec le contrôleur d'accès de deContact), soit seulement ceux du cercle de contacts de son opérateur, et tu n'en fais pas partie."
			}
		},
		dropFollowers: 'Supprimer les bases des contacts',
		dropAddressBook: "Supprimer le carnet d'adresses",
		// the sections of Settings, each a page of its own (#110)
		sections: {
			appearance: 'Apparence',
			security: "Clés d'accès et récupération",
			circles: 'Cercles',
			apps: 'Applications connectées',
			forms: 'Liens vers un formulaire',
			network: 'Réseau',
			// what only a developer needs
			developer: 'Développement'
		},
		sectionsLabel: 'Sections des Paramètres',
		// back to the list, where it is not beside the section
		back: 'Tous les paramètres',
		// the line under each section in the list: where it stands
		state: {
			appearance: '{theme} · {accent}',
			theme: {
				system: "clair ou sombre comme l'appareil",
				light: 'Clair',
				dark: 'Sombre'
			},
			security: '{passkeys} · {words}',
			passkeys: { one: "{count} clé d'accès", other: "{count} clés d'accès" },
			words: 'mots de récupération configurés',
			noWords: 'pas de mots de récupération',
			notSecured: 'Pas encore protégé : dans cet onglet seulement',
			circles: '{circles} · nouveaux codes : {newCodes}',
			circleCount: { one: '{count} cercle', other: '{count} cercles' },
			wholeCard: 'toute ta carte',
			apps: { one: '{count} application connectée', other: '{count} applications connectées' },
			noApps: 'Aucune application connectée',
			forms: '{templates} · {open}',
			formTemplates: { one: '{count} modèle de formulaire', other: '{count} modèles de formulaire' },
			openLinks: { one: '{count} lien ouvert', other: '{count} liens ouverts' },
			noOpenLinks: 'aucun lien ouvert',
			network: '{peers} · {webrtc}',
			webrtcOn: 'WebRTC activé',
			webrtcOff: 'WebRTC désactivé',
			developer: 'DID, identifiant de pair, suppression des bases de données'
		},
		drop: 'Supprimer',
		dropFollowersTitle: "Supprimer les copies des autres carnets d'adresses ?",
		dropFollowersText: "Cet appareil oublie ses copies des carnets d'adresses de tes contacts. Ta propre carte de visite et tes clés d'accès restent.",
		dropAddressBookTitle: "Supprimer ton carnet d'adresses sur cet appareil ?",
		dropAddressBookText: "Cet appareil oublie ton carnet d'adresses : ta carte de visite et tes contacts. Ce que d'autres appareils et les relais en gardent reste."
	},
	// the toasts: sentences, without hashes, DIDs or command names (those go to the console, #110)
	notify: {
		contactAdded: "Enregistré dans ton carnet d'adresses.",
		// another place was opened while the card form had changes (operations.js leaveMyCard)
		cardChangesWait: "Tes modifications ne sont pas encore enregistrées. Elles t'attendent sous Ma carte de visite.",
		cardUpdated: 'Ta carte de visite est mise à jour. La nouvelle version arrive toute seule chez tes contacts.',
		cardUpdatedWithChangesElsewhere: "Ta carte de visite est mise à jour. Entre-temps, elle avait changé ailleurs, sur un autre appareil ou par l'application : ces modifications sont conservées aussi.",
		cardChangedTooMany: "Des cartes de visite ont été ajoutées entre-temps sur un autre appareil. Il y en a maintenant plus de cinq : retire celles dont tu n'as pas besoin, puis mets à jour.",
		contactUpdated: 'Enregistré.',
		contactRemoved: 'Tu as retiré {name} : cette personne ne reçoit plus tes mises à jour.',
		contactRemovedNameless: 'Contact retiré : il ne reçoit plus tes mises à jour.',
		contactRemovedKept: 'Tu as retiré {name}. Cette personne garde ta carte de visite.',
		contactRemovedKeptNameless: 'Contact retiré. Il garde ta carte de visite.',
		sharingStopped: 'Tu ne partages plus ta carte de visite avec {name}.',
		sharingStoppedNameless: 'Tu ne partages plus ta carte de visite avec ce contact.',
		merged: 'Les entrées de {name} sont fusionnées.',
		mergedNameless: 'Fusion effectuée.',
		contactDeleted: 'Tu as supprimé {name}.',
		contactDeletedNameless: 'Supprimé.',
		invitationCopied: "Lien d'invitation copié.",
		addressCopied: "Code copié. L'autre personne le colle dans Échange.",
		didCopied: 'Ton DID est copié.',
		cardAddressCopied: 'Adresse copiée.',
		cardTooLong: 'Pas enregistré : un champ est trop long. Il est signalé dans le formulaire.',
		noteSaved: 'Note enregistrée.',
		circleChanged: 'Enregistré. Ce contact reçoit ce que ce cercle montre.',
		fontTooLarge: 'Pas enregistré : la police {name} est trop volumineuse pour ta carte, même en ne gardant que les lettres utilisées. Choisis-en une autre.',
		fontProblem: "Pas enregistré : une police de ta carte n'a pas pu être utilisée.",
		businessCardChanged: 'Enregistré. Ce contact reçoit désormais cette carte de visite.',
		circlesSaved: 'Cercles enregistrés. Tes contacts reçoivent ce que leur cercle montre.',
		cardAppsSaved: 'Enregistré. Tes contacts reçoivent les applications que leur cercle voit.',
		mainBusinessCard: 'Enregistré. Ceux qui recevaient ta carte de visite principale reçoivent désormais celle-ci.',
		requestSent: 'Demande envoyée. Sa carte de visite arrive dès que la personne répond.',
		// the code of somebody we have, scanned or pasted again (#263)
		requestKnown: '{name} est déjà dans tes contacts. Sa carte de visite se met à jour toute seule.',
		requestKnownNameless: "Ce contact est déjà dans ton carnet d'adresses. Sa carte de visite se met à jour toute seule.",
		requestNotDelivered: "Pas encore joint. L'application continue d'essayer tant qu'elle est ouverte.",
		noDevice: 'Ce code ne désigne aucun appareil. Scanne le code QR de la personne à qui tu veux demander.',
		noContactAddress: "Ce n'est pas un code deContact. Scanne le code QR de la personne à qui tu veux demander.",
		cardWritten: 'Ta carte de visite est en route vers {name}.',
		cardWrittenNameless: 'Ta carte de visite est en route.',
		designsOffered: "{name} a créé des designs de carte de visite pour toi. Ils t'attendent dans Ma carte de visite.",
		designsOfferedNameless: "Un contact a créé des designs de carte de visite pour toi. Ils t'attendent dans Ma carte de visite.",
		requestDeclined: 'Refusé. Cette personne ne reçoit pas ta carte de visite.',
		postAnswers: "Quelqu'un a répondu à ton lien pour une publication. Les réponses t'attendent dans Échange.",
		openedWithWords: "Ouvert avec tes mots de récupération. Ajoute une clé d'accès pour cet appareil dans les Paramètres.",
		passkeyAdded: "Clé d'accès ajoutée. Elle ouvre le même carnet d'adresses.",
		slotRemoved: "Retiré : cela n'ouvre plus ton carnet d'adresses.",
		wordsKept: "Tes mots de récupération ouvrent maintenant aussi ton carnet d'adresses.",
		secured: "Ton carnet d'adresses est protégé par une clé d'accès.",
		// a request came with an invitation link that is not good: the dialog asks instead
		invitationLink: {
			malformed: "Une demande est arrivée avec un lien d'invitation endommagé, c'est donc toi qui décides.",
			notOurs: "Une demande est arrivée avec un lien d'invitation qui n'est pas le tien, c'est donc toi qui décides.",
			expired: "Une demande est arrivée avec un lien d'invitation expiré, c'est donc toi qui décides.",
			notIssuedHere: "Une demande est arrivée avec un lien d'invitation d'un autre appareil, c'est donc toi qui décides.",
			alreadyUsed: "Une demande est arrivée avec un lien d'invitation déjà utilisé, c'est donc toi qui décides.",
			other: "Une demande est arrivée avec un lien d'invitation inutilisable, c'est donc toi qui décides."
		}
	},
	// a card as a vCard for the phone's own address book (VCardButton.svelte, lib/card/vcard.js, #146)
	merge: {
		title: 'Fusionner',
		lead: 'Une personne sous deux identités. Quelle entrée reste ?',
		seen: 'vu la dernière fois le {value}',
		neverSeen: 'pas encore vu',
		carried: "Ce que seule l'autre entrée dit va dans ta note :",
		nothingCarried: "L'autre entrée ne dit rien que celle-ci ne dise déjà.",
		noteHeader: "De l'ancienne carte :",
		warning: "L'autre entrée est retirée : son identité ne reçoit plus tes mises à jour, et ta carte de visite quitte son carnet d'adresses.",
		confirm: 'Fusionner'
	},
	// a set of business card designs handed over by a link (#215, card/design-set.js)
	designs: {
		// the receiver (DesignSet.svelte)
		title: 'Designs pour ta carte de visite',
		titleNamed: 'Designs pour ta carte de visite : {name}',
		from: '{name} les a créés pour toi.',
		fromYou: 'Tu as créé cette collection. Voici ce que le lien montre, ici avec ta propre carte.',
		fromUnknown: "Quelqu'un qui a ce lien les a créés. Les regarder ne partage rien de toi.",
		lead: 'Chaque design est affiché avec ta propre carte. Prends ce qui te plaît ; fermer cette page ne prend rien.',
		looking: 'Recherche des designs…',
		some: '{count} designs sur {of} sont là ; les autres sont encore en route.',
		none: "Aucun design n'a été trouvé pour ce lien. L'appareil qui l'a créé est peut-être hors ligne, et aucun relais ne les a encore : réessaie plus tard.",
		incomplete: '{count} designs sur {of} sont arrivés. Rouvre le lien plus tard pour les autres.',
		badLink: "Ce lien n'est pas complet. Redemande-le.",
		noCard: "Ta carte de visite est encore vide. Remplis-la d'abord : les designs sont affichés avec tes propres coordonnées.",
		fillIn: 'Remplir ma carte de visite',
		untitled: 'Design {n}',
		landscape: 'Paysage',
		portrait: 'Portrait',
		where: "L'utiliser pour",
		newCard: 'Une nouvelle carte de visite',
		mainCard: 'Ma carte de visite principale',
		name: 'Nom de la nouvelle carte de visite',
		take: 'Utiliser ce design',
		// the dialog after the tap (DesignChoices.svelte)
		takeTitle: 'Utiliser « {name} »',
		takeConfirm: 'Utiliser',
		noRoom: "Ta carte n'a plus de place pour une autre carte de visite : utilise le design pour une carte que tu as déjà, ou retires-en une d'abord.",
		room: 'Ta carte a de la place pour {count} cartes de visite de plus.',
		taken: 'Ajouté comme carte de visite « {name} ».',
		takenFor: 'La carte de visite « {name} » a maintenant ce design.',
		takenForMain: 'Ta carte de visite principale a maintenant ce design.',
		// asked at once when a design became a new business card (DesignChoices.svelte)
		askMain: "Faire de « {name} » ta carte de visite principale ? Toutes les personnes qui reçoivent ta carte principale, et pour qui tu n'en as pas choisi d'autre, la reçoivent désormais.",
		askMainContact: "Faire de « {name} » ta carte de visite principale, ou la donner seulement à {contact} ? Ta carte principale va à toutes les personnes pour qui tu n'en as pas choisi d'autre.",
		makeMain: 'En faire ma carte principale',
		onlyFor: 'Seulement pour {name}',
		keepOther: 'La garder comme autre carte',
		madeMain: "« {name} » est maintenant ta carte de visite principale. L'ancienne reste comme autre carte de visite.",
		givenTo: '{contact} reçoit désormais « {name} ». Tous les autres gardent ta carte principale.',
		kept: "« {name} » reste une autre carte de visite. Sur la page d'un contact, tu choisis quelle carte de visite il reçoit.",
		answerProblem: "Cela n'a pas pu être enregistré. Réessaie.",
		show: 'Afficher mes cartes de visite',
		problem: "Le design n'a pas pu être enregistré.",
		// on My business card, once it is saved (MyCard.svelte)
		waiting: "Des designs que quelqu'un a créés pour toi t'attendent.",
		look: 'Voir',
		// designs a contact made for us (MyCard.svelte, ContactPage.svelte, card/design-offer.js)
		offered: '{name} a créé des designs de carte de visite pour toi.',
		offeredNameless: 'Un contact a créé des designs de carte de visite pour toi.',
		offeredNamed: '{name} a créé des designs de carte de visite pour toi : « {set} ».',
		// designs we made for a contact (ContactPage.svelte)
		sent: 'Tu as créé des designs de carte de visite pour ce contact.',
		sentNamed: 'Tu as créé des designs de carte de visite pour ce contact : « {set} ».',
		withdraw: 'Les reprendre',
		sendDesigns: 'Envoyer des designs',
		// the maker (ShareDesigns.svelte)
		share: 'Partager des designs',
		shareTitle: 'Partager tes designs',
		shareLead: 'Tes designs en collection : la personne qui la reçoit voit chaque design avec sa propre carte et prend ce qui lui plaît. Seuls les designs sont transmis, rien de ta carte.',
		noDesigns: "Tu n'as pas encore de design à toi : importes-en un que tu as créé toi-même avec « {where} » dans l'onglet Design. Tu peux recommander ci-dessous l'un des designs de l'application.",
		toDesign: 'Vers le design de ma carte',
		shareLeadApp: 'La personne reçoit un lien, voit chaque design avec sa propre carte et prend ce qui lui plaît. Seuls les designs sont transmis, rien de ta carte.',
		// the app's own designs, recommended (card/design-set.js builtinDesigns)
		appDesigns: "Recommander l'un des designs de l'application",
		appLead: "Chaque deContact les a : seul le choix du design est transmis. Avec une application plus ancienne, un nouveau design peut ne pas s'afficher.",
		recommend: 'Recommander « {name} »',
		tooMany: 'Une collection pour une personne ou un lien contient {count} designs au plus.',
		tooManyPublic: 'Une collection contient {count} designs au plus.',
		shareLeadContact: 'Pour {name} : cette personne voit chaque design avec sa propre carte et prend ce qui lui plaît. Seuls les designs sont transmis, rien de ta carte.',
		to: 'Pour',
		toAnybody: 'Toute personne qui a le lien',
		toAnybodyHelp: 'Tu reçois un lien à transmettre toi-même.',
		toContactHelp: "Pas de lien à transmettre : les designs s'affichent sur la page de sa carte de visite, sur chacun de ses appareils.",
		toPublic: 'Tout le monde : une collection publique',
		toPublicHelp: "Une collection sur IPFS : toute personne qui a son lien ou son CID voit les designs, et elle ne peut pas être reprise. Tes appareils la distribuent tant qu'ils sont en ligne.",
		publish: 'Publier la collection',
		publishing: 'Publication…',
		setName: 'Nom de la collection (facultatif)',
		setNamePlaceholder: 'p. ex. Cartes à la harpe',
		include: 'Inclure « {name} »',
		designName: 'Nom de ce design',
		fonts: "Les polices d'un design l'accompagnent, réduites aux lettres latines, aux chiffres et à la ponctuation. Leur licence doit le permettre.",
		fontsNarrow: "Une police est trop volumineuse pour toutes les lettres latines : seules les lettres de ta propre carte l'accompagnent. Les autres s'affichent dans la police du système.",
		create: 'Créer le lien',
		creating: 'Création du lien…',
		sendTo: 'Envoyer à {name}',
		sending: 'Envoi…',
		sentTo: "Les designs sont en route vers {name}. Ils s'affichent sur la page de sa carte de visite.",
		heldFor: 'Un relais garde les designs : {name} peut les regarder même quand cet appareil est hors ligne.',
		notHeldFor: "Aucun relais n'a encore pris les designs : {name} peut les regarder tant que cet appareil est en ligne.",
		tooLarge: "L'un de ces designs est trop volumineux pour être envoyé par un lien.",
		createProblem: "Le lien n'a pas pu être créé.",
		link: 'Lien vers les designs',
		copy: 'Copier le lien',
		copied: 'Lien copié',
		send: 'Partager le lien',
		shareText: 'Des designs de carte de visite pour toi',
		handing: 'Remise des designs à un relais…',
		held: 'Un relais garde les designs : le lien fonctionne même quand cet appareil est hors ligne.',
		notHeld: "Aucun relais n'a encore pris les designs : le lien fonctionne tant que cet appareil est en ligne.",
		done: 'Terminé'
	},
	// a collection of designs on IPFS (#240, card/design-collection.js, DesignCollection.svelte)
	collection: {
		// the page Designs (#324): discover, yours, share
		backToCard: 'Retour à ma carte de visite',
		backToDesigns: 'Tous les designs',
		designsTitle: 'Designs',
		designsLead: "Des designs pour ta carte de visite : découvres-en d'autres, retrouve les tiens et transmets-les.",
		discover: 'Découvrir',
		pasteHint: "Un lien vers une collection s'ouvre quand tu le colles n'importe où sur cette page.",
		cidDetails: 'Détails : ouvrir une collection par son CID',
		details: 'Détails',
		yours: 'Tes designs',
		yoursNone: "Tu n'as pas encore publié de collection. Un design à toi arrive sur une carte de visite avec « Importer un design ».",
		shareTitle: 'Partager et publier',
		shareLead: 'Donne tes designs à une personne, transmets-les par un lien, ou publie-les en collection pour tout le monde. La fenêtre demande pour qui.',
		title: 'Une collection de designs',
		titleNamed: 'Designs : {name}',
		cid: "CID ou lien d'une collection",
		notACid: "Ce n'est ni le CID d'une collection, ni un lien qui en contient un.",
		open: 'Afficher',
		noGateway: "La collection vient des relais et des appareils auxquels ton application est connectée, et elle est vérifiée avec son CID. Aucun serveur web n'est interrogé.",
		mine: 'Tes collections publiées',
		publishedAt: 'publiée le {date}',
		opened: 'Ouvertes récemment',
		openedAt: 'dernière fois le {date}',
		forget: 'Retirer « {name} » de la liste',
		openedPrivate: "Cette liste n'est que pour toi : elle est scellée sur ta carte et s'affiche sur chacun de tes appareils, mais aucun contact ne la reçoit.",
		appCollections: "Les collections de l'application",
		christmas: 'Noël : sept designs de sept régions',
		// a collection of one's own: how it comes about, and how it is passed on (DesignCollection.svelte)
		publishTitle: 'Publier ta propre collection',
		publishStep1: "Importe tes designs en fichiers SVG sous « {where} » dans l'onglet Design de ta carte de visite, plusieurs à la fois. Ils vont dans « Mes designs », tes cartes de visite restent comme elles sont. Ouvre ensuite « {share} » : tous tes designs sont là, au choix.",
		publishStep2: 'Sous « Pour », choisis « {to} ». Coche les designs, nomme la collection, publie.',
		publishStep3: "Tu reçois un lien et le CID. Envoie le lien, par messagerie ou par e-mail : la personne qui l'ouvre voit chaque design avec sa propre carte. Le CID ouvre aussi la collection, sous « Détails » sur cette page.",
		publishFinal: 'Une collection publiée ne peut être ni reprise ni modifiée : une collection modifiée est une nouvelle collection, avec un nouveau CID.',
		toImport: 'Importer un design',
		looking: 'Recherche de la collection…',
		incomplete: "{count} designs de cette collection n'ont pas été trouvés. L'appareil qui les détient est peut-être hors ligne : réessaie plus tard.",
		empty: 'Cette collection ne contient aucun design.',
		link: 'Lien vers la collection',
		cidIs: 'CID : {cid}',
		another: 'Ouvrir une autre collection',
		publishedHeld: "Tes appareils distribuent la collection tant qu'ils sont en ligne, comme toutes les personnes qui l'ont regardée. Ta carte l'indique, donc les relais qui gardent ton carnet d'adresses la gardent aussi, même quand tes appareils sont hors ligne.",
		problem: {
			'not-found': "La collection n'a pas été trouvée. L'appareil qui la détient est peut-être hors ligne, et aucun relais ne la garde : réessaie plus tard.",
			'not-a-collection': 'Ce CID désigne autre chose, pas une collection de designs.',
			'too-large': 'Cette collection dépasse la taille autorisée pour une collection.',
			'not-json': 'Ce CID désigne autre chose, pas une collection de designs.',
			cid: "Ce n'est pas le CID d'une collection."
		},
		refused: {
			'too-large': "« {name} » n'est pas affiché : il dépasse la taille autorisée pour un design.",
			'not-a-design': "« {name} » n'est pas affiché : ce n'est pas un design de carte de visite.",
			'not-json': "« {name} » n'est pas affiché : ce n'est pas un design de carte de visite.",
			'not-found': "« {name} » n'a pas été trouvé.",
			cid: "« {name} » n'est pas affiché : son fichier n'est pas celui que son CID désigne."
		}
	},
	moved: {
		title: "L'invitation continue dans un autre onglet",
		text: "Tu as rouvert le lien d'invitation. L'invitation continue là-bas, sous la même identité ; tu peux fermer cet onglet."
	},
	vcard: {
		save: 'Enregistrer dans mes contacts (vCard)',
		export: 'Exporter en vCard',
		help: "Une copie pour le carnet d'adresses de ton téléphone. Elle ne se met pas à jour toute seule : deContact, si.",
		// the card as a picture and as a vCard, through the phone's share sheet (VCardButton.svelte)
		share: 'Partager en image et vCard',
		// under the buttons on one's own card
		helpMine: "Pour toute personne qui n'a pas deContact. La copie ne se met pas à jour toute seule : deContact, si.",
		note: 'Enregistré depuis deContact. Toujours à jour là-bas : {link}',
		noteNoLink: 'Enregistré depuis deContact. Toujours à jour là-bas.'
	},
	// a business card on the whole screen (CardViewer.svelte)
	viewer: {
		open: 'Afficher la carte de visite de {name} en plein écran',
		close: 'Fermer',
		languages: 'Langues de cette carte',
		defaultLanguage: "Tel qu'écrit",
		yourCardFor: 'Ta carte pour {name}',
		yourCard: 'Ta carte',
		// a card with two sides and a melody (card-template/builtins.js EXTRAS)
		openMine: 'Afficher ta carte de visite en plein écran',
		cover: 'Couverture de la carte de visite',
		coverOf: 'Couverture de la carte de visite de {name}',
		turnToCard: 'Retourner la carte : la carte de visite',
		turnToCover: 'Retourner la carte : la couverture',
		tapToTurn: 'Touche la carte pour la retourner',
		playMelody: 'Jouer la mélodie',
		stopMelody: 'Arrêter la mélodie',
		// a sound and a film of the card, by IPFS address (card/media.js, #236): fetched only after a tap
		playSound: 'Lire le son de cette carte ({size})',
		stopSound: 'Arrêter le son',
		playFilm: 'Lire le film de cette carte ({size})',
		closeFilm: 'Fermer le film',
		film: 'Film de la carte de visite',
		fetchingSound: 'Récupération du son… {percent} %',
		fetchingFilm: 'Récupération du film… {percent} %',
		soundNotFound: "Le son est introuvable pour l'instant : aucun appareil de son propriétaire n'est en ligne, et aucun relais ne le garde.",
		filmNotFound: "Le film est introuvable pour l'instant : aucun appareil de son propriétaire n'est en ligne, et aucun relais ne le garde.",
		soundRefused: "Le son n'est pas lu : le fichier n'est pas ce que la carte annonce.",
		filmRefused: "Le film n'est pas lu : le fichier n'est pas ce que la carte annonce."
	},
	// installing the app (InstallApp.svelte, lib/pwa/install.js, #146)
	install: {
		button: 'Installer deContact',
		why: "Ainsi, les mises à jour de tes contacts t'arrivent, même après la fermeture de cet onglet.",
		secureFirst: "Protège d'abord ton carnet d'adresses avec une clé d'accès. Sur un iPhone, l'application installée démarre vide et s'ouvre avec cette clé d'accès.",
		// where the installed app shares the browser's storage (Chrome, Android)
		secureFirstHere: "Protège d'abord ton carnet d'adresses avec une clé d'accès : d'ici là, il ne vit que dans cet onglet, et l'application installée s'ouvrirait sans lui.",
		wait: "Ton carnet d'adresses est en route vers un relais. L'application installée le récupère de là, donc l'installation est proposée une fois qu'il est arrivé.",
		iosAfter: "L'application sur l'écran d'accueil démarre vide. Ouvre-la avec la clé d'accès « {passkey} » : ton carnet d'adresses revient du réseau.",
		iosAfterNameless: "L'application sur l'écran d'accueil démarre vide. Ouvre-la avec la clé d'accès qui protège ton carnet d'adresses : il revient du réseau.",
		// Safari 26 and later (install.js iosInstallSteps)
		iosMenu: "Dans Safari, touche le bouton à trois points ou à trois lignes à côté de l'adresse, puis « Partager ». Fais défiler la liste et touche « Sur l'écran d'accueil ».",
		// Safari before 26
		iosShare: "Dans Safari, touche Partager (le carré avec la flèche) dans la barre, puis « Sur l'écran d'accueil ».",
		// another browser on iOS, or no Safari version said: both ways
		ios: "Dans Safari, touche Partager : le carré avec la flèche, ou d'abord le bouton à trois lignes ou à trois points à côté de l'adresse, puis « Partager ». Fais défiler la liste et touche « Sur l'écran d'accueil ».",
		// Android, where the browser offered no install dialog: its menu (install.js androidBrowser)
		android: {
			samsung: "Dans Samsung Internet, touche l'icône d'installation dans la barre d'adresse. S'il n'y en a pas, ouvre le menu (≡ en bas à droite), puis « Ajouter la page à » et « Écran d'accueil ».",
			chrome: "Dans Chrome, ouvre le menu (⋮ en haut à droite) et touche « Installer l'application » ou « Ajouter à l'écran d'accueil ». S'il y est écrit « Ouvrir l'application », deContact est déjà installé.",
			firefox: "Dans Firefox, ouvre le menu (⋮) et touche « Ajouter l'application à l'écran d'accueil » ou « Installer ».",
			other: "Ouvre le menu de ton navigateur et touche « Installer l'application » ou « Ajouter à l'écran d'accueil »."
		},
		// an app's own browser (Telegram's, Instagram's): the phone's browser installs
		browser: "Le navigateur intégré d'une application ne peut pas installer deContact ; le navigateur de ton téléphone, si. Ouvre deContact là-bas et connecte-toi avec ta clé d'accès.",
		browserSecureFirst: "Le navigateur intégré d'une application ne peut pas installer deContact ; le navigateur de ton téléphone, si. Protège d'abord ton carnet d'adresses avec une clé d'accès, puis ouvre deContact là-bas et connecte-toi avec elle."
	},
	// a new version is out while the app runs (#121, UpdateBanner.svelte)
	update: {
		ready: 'Une nouvelle version de deContact est prête.',
		reload: 'Recharger',
		secureFirst: "Protège d'abord ton carnet d'adresses, puis recharge : d'ici là, il ne vit que dans cet onglet.",
		secure: "Protéger avec une clé d'accès",
		busy: "Création de la clé d'accès…",
		notNow: 'Pas maintenant'
	},
	// the section of a new photo (PhotoCrop.svelte)
	photoCrop: {
		title: 'Choisir le cadrage',
		hint: 'Fais glisser la photo pour la déplacer. Pince, fais défiler ou utilise le curseur pour zoomer ; au clavier, les flèches la déplacent et + et − zooment.',
		section: 'Cadrage de la photo',
		zoom: 'Zoom',
		opening: 'Ouverture de la photo…',
		use: 'Utiliser la photo',
		using: 'Création de la photo…'
	}
};
