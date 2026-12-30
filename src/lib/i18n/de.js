// Deutsch (#89): dieselben Schlüssel wie en.js. Kurzes UI-Deutsch mit „du“; Passkey, QR-Code
// und DID bleiben stehen (der Passkey, der Relay, der Token, das Secret).
export default {
	// was Suchmaschinen und Link-Vorschauen lesen (seo.js), und das Bild der Vorschau
	// (scripts/brand/og-image.html): die Seite jeder Sprache hat ihre eigenen
	meta: {
		title: 'deContact – Selbstaktualisierend · Lokal · Peer-to-Peer',
		description:
			'Das selbstaktualisierende, lokale Peer-to-Peer-Adressbuch. QR-Code scannen, Visitenkarten tauschen: Deine Kontakte bleiben von selbst aktuell, ohne einen Server, dem sie gehören.',
		previewDescription: 'QR-Code scannen, Visitenkarten tauschen. Deine Kontakte bleiben von selbst aktuell, ohne einen Server, dem sie gehören.',
		imageAlt: 'deContact: zwei Visitenkarten, die getauscht werden, und die Worte: Selbstaktualisierend, Lokal, Peer-to-Peer.',
		imageLead: 'Selbstaktualisierend ·<br />Lokal · Peer-to-Peer',
		noscript: 'Das selbstaktualisierende, lokale Peer-to-Peer-Adressbuch. deContact läuft in deinem Browser und braucht JavaScript.',
		source: 'Quellcode und Dokumentation auf GitHub',
		// die Seite, über die ein Einladungslink führt (lib/seo.js INVITATION_PAGES): was ein Messenger davon zeigt
		invitation: {
			title: 'Du hast eine Visitenkarte bekommen',
			description: 'Jemand hat dir mit deContact eine Visitenkarte geschickt. Öffne den Link, um sie anzusehen. Wenn du magst, gibst du deine zurück. Ohne Konto und ohne Installation.',
			previewDescription: 'Öffne den Link, um sie anzusehen. Wenn du magst, gibst du deine zurück. Ohne Konto und ohne Installation.',
			imageAlt: 'deContact: zwei Visitenkarten, die getauscht werden, und die Worte: Du hast eine Visitenkarte bekommen.',
			imageLead: 'Du hast eine<br />Visitenkarte bekommen'
		}
	},
	// das Web-App-Manifest (lib/web-manifest.js): die Beschriftungen seiner Screenshots im Installationsdialog
	manifest: {
		screens: {
			exchange: 'Austausch: deinen Code zeigen oder den der anderen Person scannen',
			code: 'Dein Code und was die App dafür vorbereitet',
			contacts: 'Deine Kontakte, die sich selbst aktuell halten',
			card: 'Deine Visitenkarte, wie deine Kontakte sie sehen'
		}
	},
	// was die App über ihren Build sagt (AppInfo.svelte)
	about: {
		version: 'Version {version}',
		versionNext: 'Version {version} → {next}',
		published: 'veröffentlicht {date}',
		commit: 'Commit {commit}',
		source: 'Quellcode auf GitHub'
	},
	language: {
		label: 'Sprache',
		en: 'English',
		de: 'Deutsch',
		es: 'Español',
		fr: 'Français',
		hi: 'हिन्दी',
		it: 'Italiano',
		ru: 'Русский',
		zh: '简体中文',
		missing: {
			ask: 'Deine Sprache fehlt?',
			text: 'deContact gibt es bisher auf Englisch, Deutsch, Spanisch, Französisch, Hindi, Italienisch, Russisch und Chinesisch. Eine weitere Sprache ist eine Datei mit Texten, die übersetzt wird, ganz ohne Programmieren. Schick sie uns als Pull Request oder per E-Mail.',
			guide: 'So fügst du eine Sprache hinzu (Anleitung auf Englisch)',
			mail: 'E-Mail schreiben',
			subject: 'deContact in einer weiteren Sprache'
		}
	},
	theme: {
		label: 'Farbschema',
		system: 'System',
		light: 'Hell',
		dark: 'Dunkel',
		help: 'System: hell oder dunkel, wie dieses Gerät eingestellt ist.'
	},
	accent: {
		label: 'Akzentfarbe',
		blue: 'Blau',
		teal: 'Petrol',
		purple: 'Violett',
		help: 'Die Farbe von Schaltflächen, Links und Markierungen.'
	},
	common: {
		cancel: 'Abbrechen',
		continue: 'Weiter',
		close: 'Schließen',
		ok: 'OK',
		on: 'An',
		off: 'Aus',
		openMenu: 'Menü öffnen',
		closeMenu: 'Menü schließen'
	},
	header: {
		peers: {
			none: 'Kein Netzwerk oder Verbindung wird aufgebaut …',
			seed: 'Seed-Node verbunden',
			swarm: 'Schwarm verbunden',
			count: { one: '({count} Peer)', other: '({count} Peers)' }
		}
	},
	// ein eigenes Relay aus der App starten (RelayStart.svelte, lib/network/relay-start.js)
	relayStart: {
		offer: 'Du nutzt gerade ein eingebautes Relay. Ein eigenes gehört dir: Es verbindet deine Geräte und bewahrt dein Adressbuch auf, während sie aus sind.',
		offerEnter: 'Du nutzt gerade ein eingebautes Relay. Betreibst du selbst eines, trag seine Adresse ein.',
		start: 'Relay starten',
		enter: 'Adresse eintragen',
		running: 'Dein Relay läuft',
		notConnected: 'Dein Relay',
		manage: 'Verwalten',
		started: 'gestartet aus deContact',
		days: { one: 'Guthaben reicht etwa {count} Tag', other: 'Guthaben reicht etwa {count} Tage' },
		settingsEnter: 'Du betreibst schon eines? Trag seine Adresse unten ein.',
		dialog: {
			eyebrow: 'Netzwerk',
			title: 'Eigenes Relay starten',
			intro: 'Dein eigener Relay-Knoten: eine kleine virtuelle Maschine, die du mietest. deContact richtet ihn ein und trägt ihn bei dir ein.',
			close: 'Schließen',
			cancel: 'Abbrechen'
		},
		connect: {
			title: 'Wallet verbinden',
			text: 'Der Knoten läuft bei Aleph Cloud und wird mit Aleph-Guthaben aus deinem Wallet bezahlt. Unterstützt wird MetaMask.',
			none: 'In diesem Browser wurde kein Wallet gefunden. Am Computer geht es mit der MetaMask-Erweiterung, am Handy im Browser der MetaMask-App.',
			again: 'Erneut suchen',
			connected: '{account} verbunden',
			button: 'Wallet verbinden',
			connecting: 'Wird verbunden …'
		},
		costs: {
			title: 'Kosten prüfen',
			server: 'Knoten',
			serverSpec: '{vcpus} vCPU · {memory} GB RAM',
			perDay: 'Kosten',
			perDayValue: '{credits} Credits pro Tag',
			perMonth: 'In 30 Tagen',
			sources: {
				ratio: '{credits} Credits sind 1 US-Dollar',
				ratioLink: 'Alephs Kommandozeilenwerkzeug',
				price: 'Preis pro Stunde laut',
				priceLink: 'Aleph-Preisliste',
				rate: 'Euro nach dem Referenzkurs der EZB vom {date}',
				noRate: 'Kein Euro-Kurs lesbar: nur Dollar.'
			},
			balance: 'Dein Guthaben',
			balanceValue: '{credits} Credits',
			lasts: 'Reicht etwa',
			lastsValue: { one: '{count} Tag', other: '{count} Tage' },
			end: 'Ist das Guthaben aufgebraucht, endet das Relay. Dein Adressbuch bleibt auf deinen Geräten.',
			short: 'Dein Guthaben reicht für keinen ganzen Tag. Lade es bei Aleph auf, bevor du das Relay startest.',
			loading: 'Kosten werden gelesen …',
			summary: '{credits} Credits pro Tag · reicht etwa {days}',
			back: 'Zurück'
		},
		run: {
			title: 'Starten',
			parts: {
				server: 'Knoten wird angelegt',
				relay: 'Relay startet',
				dial: 'deContact wählt es an',
				books: 'Relay bewahrt dein Adressbuch auf'
			},
			wait: 'Das kann einige Minuten dauern. Du kannst das Fenster schließen: deContact trägt das Relay ein, sobald es antwortet.',
			closeRunning: 'Schließen, es läuft weiter',
			done: 'deContact wählt es ab jetzt zuerst an, und deine Visitenkarte nennt es: Deine anderen Geräte nutzen es auch.',
			view: 'Relay ansehen',
			failed: 'Das Relay konnte nicht gestartet werden.',
			noAnswer: 'Die virtuelle Maschine wurde angelegt, aber der Relay-Knoten hat nicht rechtzeitig geantwortet. Prüfe später unter Einstellungen → Netzwerk, ob es läuft.',
			again: 'Erneut versuchen'
		}
	},
	peers: {
		title: 'Verbundene Peers',
		addRelay: 'Relay hinzufügen',
		none: 'Noch kein Peer: deContact sucht weiter nach einem Relay.',
		offline: 'Dieses Gerät hat kein Netz: deContact verbindet sich wieder, sobald es zurück ist.',
		reconnect: 'Neu verbinden',
		reconnecting: 'Verbinde …',
		summary: '{peers}: {parts}',
		total: { one: '{count} Peer', other: '{count} Peers' },
		relays: { one: '{count} Relay', other: '{count} Relays' },
		noRelay: 'kein Relay',
		browsers: { one: '{count} Browser', other: '{count} Browser' },
		browsersWays: '{browsers} ({ways})',
		wayCount: '{count} {way}',
		directWay: 'direkt, {transport}',
		relayed: 'über ein Relay',
		directOver: '{transport}, direkt',
		relayedVia: 'über Relay {relay} ({transport})',
		relayedOver: 'über ein Relay ({transport})',
		also: 'außerdem offen: {ways}',
		kind: { relay: 'Relay', browser: 'Browser' },
		version: 'Läuft mit orbitdb-relay {version}',
		transport: {
			webrtc: 'WebRTC',
			webtransport: 'WebTransport',
			wss: 'WebSocket Secure',
			ws: 'WebSocket',
			'webrtc-direct': 'WebRTC Direct',
			quic: 'QUIC',
			tcp: 'TCP',
			other: 'anderer Transport'
		},
		copy: 'Vollständige Peer-ID von {id} kopieren',
		copied: 'Peer-ID kopiert',
		copyFailed: 'Kopieren fehlgeschlagen'
	},
	// was die Suche nach Relays getan hat: im Tooltip der Antenne und unter Einstellungen → Netzwerk
	// (lib/network/relay-search.js, RelaySearch.svelte); Fehlermeldungen kommen so, wie Browser
	// oder libp2p sie geben
	relaySearch: {
		title: 'Relay-Suche',
		remembered: { one: 'Von früher gemerkt: {count} Relay', other: 'Von früher gemerkt: {count} Relays' },
		alephNotAsked: 'Aleph noch nicht gefragt',
		alephAsking: 'Aleph wird gefragt … seit {time}',
		alephFailed: 'Aleph nicht erreichbar ({time}): {error}',
		alephSkipped: 'Ohne Antwort: {error}',
		alephAnswered: 'Aleph antwortete ({host}, {time}). Registrierungen: {posts}; aktuell: {current}; für deContact: {ours}; geprüft: {trusted}',
		alephFound: { one: 'Übernommen: {count} Relay', other: 'Übernommen: {count} Relays' },
		checkFailed: 'Prüfen der Signaturen fehlgeschlagen: {error}',
		clock: 'Die neueste Registrierung ist nach der Uhr dieses Geräts {hours} Std. alt; es zählen nur die der letzten 24 Std. Stimmt die Uhr?',
		relay: '{state} ({time})',
		state: {
			unreachable: 'nicht erreichbar',
			connected: 'verbunden',
			reserved: 'Platz reserviert',
			refused: 'Reservierung abgelehnt',
			'no-hop': 'verbunden, aber ohne Relay-Dienst',
			closed: 'getrennt'
		}
	},
	// die Visitenkarte oder Foto, Name und Angaben (CardViewSwitch.svelte, lib/card/card-view.js)
	cardView: {
		label: 'Anzeigen als',
		card: 'Visitenkarte',
		profile: 'Foto, Name und Angaben'
	},
	nav: {
		label: 'Hauptnavigation',
		exchange: 'Austausch',
		contacts: 'Kontakte',
		card: 'Meine Visitenkarte',
		settings: 'Einstellungen',
		unsaved: 'Änderungen noch nicht gespeichert'
	},
	readiness: {
		title: 'Vorbereitung',
		book: 'Adressbuch offen',
		network: 'Netzwerk gestartet',
		relay: 'Relay gefunden und verbunden',
		reachable: 'Für das andere Handy erreichbar',
		link: 'Einladungslink signiert',
		card: 'Deine Visitenkarte hat einen Namen',
		fillCard: 'Meine Visitenkarte ausfüllen',
		ready: 'Bereit zum Scannen',
		count: '{n} von {total}',
		doing: {
			book: 'Adressbuch wird geöffnet …',
			network: 'Netzwerk startet …',
			relay: 'Relay wird gesucht …',
			reachable: 'Verbindung für das andere Handy wird eingerichtet …',
			link: 'Einladungslink wird signiert …'
		},
		problem: {
			relay: 'Noch kein Relay gefunden',
			reachable: 'Noch nicht erreichbar',
			card: 'Deine Visitenkarte braucht einen Namen'
		},
		gettingReady: 'Dein Code wird vorbereitet …',
		notReachable:
			'Noch nicht erreichbar. Die Person kann jetzt scannen; der Austausch klappt, sobald ihr beide online seid (der Link gilt 24 Stunden).',
		state: {
			done: 'erledigt',
			waiting: 'läuft',
			problem: 'braucht dich'
		}
	},
	circles: {
		hint: 'Jeder Kontakt kann in einem Kreis sein und bekommt nur die Felder deiner Visitenkarte, die sein Kreis zeigt. Dein Name steht immer darauf.',
		newCircle: 'Kreis {n}',
		nameOf: 'Name von Kreis {n}',
		remove: 'Kreis {name} entfernen',
		add: 'Kreis hinzufügen',
		removeMembers: {
			one: '{count} Kontakt ist in {name}. Wähle, wohin der Kontakt kommt, bevor der Kreis entfernt wird.',
			other: '{count} Kontakte sind in {name}. Wähle, wohin sie kommen, bevor der Kreis entfernt wird.'
		},
		removeDefault: 'Neue Codes sind für {name}. Künftig sind sie für den Kreis, den du hier wählst.',
		moveTo: 'Verschieben nach',
		removeConfirm: 'Kreis entfernen',
		matrix: 'Was jeder Kreis sieht',
		field: 'Feld',
		name: 'Name',
		photo: 'Foto',
		organization: 'Organisation und Position',
		shows: '{circle} sieht {field}',
		defaultCircle: 'Ein neuer Code ist für',
		defaultCircleHelp: 'Wer deinen Code öffnet, kommt in diesen Kreis. Auf dem Startbildschirm kannst du einen anderen wählen; dieses Gerät merkt ihn sich.',
		// eine Visitenkarte je Kreis (circles.js businessCard), wenn es weitere Visitenkarten gibt
		businessCards: 'Visitenkarte je Kreis',
		businessCardsHelp: 'Seine Mitglieder bekommen diese, außer du hast ihnen auf ihrer Seite eine andere gegeben.',
		businessCardFor: 'Visitenkarte für {circle}',
		save: 'Kreise speichern',
		unsaved: { one: '{count} Änderung, noch nicht gespeichert', other: '{count} Änderungen, noch nicht gespeichert' },
		always: 'immer',
		sees: '{name} sieht',
		rename: '{name} umbenennen',
		renameDone: 'Fertig',
		removeShort: 'Entfernen',
		codeFor: 'Für wen ist der Code?',
		all: 'Alles',
		codeShowsAll: 'Die Karte oben zeigt, was ankommt: alle deine Angaben.',
		codeLeavesOut: 'Die Karte oben zeigt, was ankommt. Nicht dabei: {fields}.',
		codeForHelp: 'Die Person bekommt, was dieser Kreis zeigt. Was jeder Kreis sieht, steht in den Einstellungen.',
		defaults: {
			family: 'Familie',
			friends: 'Freunde',
			acquaintances: 'Bekannte',
			business: 'Geschäftlich'
		},
		circleOf: 'Kreis',
		wholeCard: 'Kein Kreis: deine ganze Visitenkarte',
		narrower: 'Was {name} schon bekommen hat, bleibt dort. Ab jetzt kommt nur noch an, was dieser Kreis zeigt.',
		narrowerNameless: 'Was schon angekommen ist, bleibt dort. Ab jetzt kommt nur noch an, was dieser Kreis zeigt.',
		gone: 'Ein Kreis, den es nicht mehr gibt: nur dein Name'
	},
	card: {
		editing: 'Visitenkarte bearbeiten',
		whyWhat: 'Das ist deine Visitenkarte: Sie bekommen Menschen, wenn ihr Codes tauscht.',
		whyWho: 'Lesen können sie nur die Menschen, mit denen du tauschst. Sie ist für jeden von ihnen versiegelt.',
		whyUpdates: 'Ändert sich etwas, bekommen sie die neue Fassung von selbst.',
		later: 'Später',
		asOthersSeeIt: 'So sehen deine Kontakte deine Visitenkarte.',
		// eine weitere Visitenkarte als Hauptkarte (business-cards.js withMainBusinessCard)
		makeMain: 'Als Haupt-Visitenkarte festlegen',
		makeMainConfirm: 'Alle, die deine Haupt-Visitenkarte bekommen und keine andere zugewiesen haben, bekommen ab jetzt „{name}“. Deine bisherige Hauptkarte bleibt als weitere Visitenkarte erhalten.',
		makeMainYes: 'Festlegen',
		previousMain: 'Bisherige Hauptkarte',
		// wer die Karte hat, ohne in den Kontakten zu stehen (lib/card/recipients.js)
		recipients: 'Außerdem haben deine Visitenkarte',
		recipientsHelp: 'Menschen, die nicht in deinen Kontakten stehen: Du hast nur deine Visitenkarte geteilt oder den Kontakt entfernt.',
		recipientNameless: 'Jemand ohne Namen ({id})',
		edit: 'Bearbeiten',
		addPhoto: 'Foto hinzufügen',
		photoMenu: 'Dein Foto: ändern oder entfernen',
		changePhoto: 'Foto ändern',
		removePhoto: 'Foto entfernen',
		entryLabel: '{kind} · {label}',
		kinds: {
			phone: 'Telefon',
			email: 'E-Mail',
			address: 'Adresse',
			social: 'Profil'
		},
		labels: {
			mobile: 'Mobil',
			home: 'Zuhause',
			work: 'Arbeit',
			private: 'Privat',
			other: 'Sonstige'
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
			other: 'Sonstiges'
		},
		copyAddress: 'Adresse kopieren',
		otherCards: 'Weitere Visitenkarten: {names}',
		businessCard: 'Visitenkarte',
		businessCardOf: 'Visitenkarte von {name}'
	},
	exchange: {
		ready: 'Bereit zum Austausch',
		connecting: 'Verbinde …',
		notReachable: 'Noch nicht über ein Relay erreichbar',
		fillCard: 'Füll deine Visitenkarte aus: Damit bekommen andere deinen Namen',
		fillCardNow: 'Jetzt ausfüllen',
		showCode: 'Meinen Code zeigen',
		cards: 'Deine Visitenkarten',
		previousCard: 'Vorherige Visitenkarte',
		nextCard: 'Nächste Visitenkarte',
		cardOf: '{name} · {n} von {total}',
		scan: 'Code scannen',
		// der Text eines QR-Codes, den jemand mit einem Tipp darauf kopiert und geschickt hat (contact-address.js)
		paste: 'Stattdessen einen kopierten Code einfügen',
		pasteLabel: 'Kopierter Code',
		pastePlaceholder: 'Beginnt mit did:key: oder https://',
		pasteHelp: 'Den Text bekommst du, wenn jemand bei „Meinen Code zeigen“ auf den QR-Code tippt und ihn dir schickt.',
		ask: 'Anfragen'
	},
	home: {
		waiting: 'Warte auf das Handy von {name} …',
		waitingNameless: 'Warte auf das Handy der Person, die dich eingeladen hat …',
		// die andere Seite: jemand hat unseren Code mit Austausch in beide Richtungen geöffnet (link-outcomes.js)
		given: '{name} hat deine Visitenkarte und kann dir die eigene schicken.',
		givenNameless: 'Deine Visitenkarte ist angekommen. Die Person kann dir ihre schicken.',
		postLink: 'Dein Link für einen Post gilt bis {date}.',
		withdrawPostLink: 'Zurückziehen',
		postShared: 'Darüber geteilt: {count}',
		postAnswersWaiting: 'Antworten, die auf dich warten: {count}',
		postAnswerSwap: '{who} möchte Visitenkarten tauschen.',
		postAnswerOnlyYours: '{who} möchte deine Visitenkarte.',
		postAnswerShare: 'Mit {who} teilen',
		postAnswerDecline: 'Die Antwort von {who} ablehnen',
		shareWithAll: 'Mit allen teilen',
		postAnswerFailed: 'Das ging gerade nicht. Die Antwort bleibt in der Liste: Versuch es gleich noch einmal.'
	},
	// was aus dem gezeigten Code geworden ist (ExchangeNotices.svelte, link-outcomes.js)
	exchangeDone: {
		given: '{name} hat deine Visitenkarte',
		givenNameless: 'Deine Visitenkarte ist angekommen',
		complete: 'Die Visitenkarte von {name} ist in deinen Kontakten',
		completeNameless: 'Die Visitenkarte der Person ist in deinen Kontakten',
		open: 'Karte öffnen',
		// jemand, den wir schon hatten, hat einen Code von uns geöffnet (#263)
		again: '{name} hat deine Einladung geöffnet. Die Visitenkarte ist schon in deinen Kontakten.',
		againNameless: 'Jemand aus deinen Kontakten hat deine Einladung geöffnet.',
		// eine Karte kam unter einer neuen Identität an, mit dem Namen oder einer E-Mail eines Kontakts, den wir haben (#263, duplicates.js)
		twice: '{name} ist jetzt zweimal in deinen Kontakten',
		twiceWhy: 'Wahrscheinlich dieselbe Person mit einer neuen Identität, aus einem Browser, der nichts von ihr hatte. Auf der Karte kannst du die beiden zusammenführen.'
	},
	// die Kamera, die den QR-Code eines Kontakts liest (QrScanner.svelte, <qr-scanner>
	// aus @le-space/libp2p-webrtc-qr)
	scanner: {
		label: 'QR-Code eines Kontakts scannen',
		close: 'Schließen',
		unsupported: 'Dieser Browser kann keine Kamera öffnen. Füge stattdessen einen kopierten Code ein.',
		insecure: 'Eine Kamera ist nur auf einer sicheren Seite (https) erlaubt. Füge stattdessen einen kopierten Code ein.',
		denied: 'Die Kamera wurde abgelehnt. Erlaube sie in der Adressleiste und drücke noch einmal auf Scannen.',
		noDevice: 'Keine Kamera hat geantwortet. Falls eine andere App sie benutzt, schließe diese zuerst.',
		starting: 'Kamera wird gestartet …',
		looking: 'Suche einen Code … ruhig halten und etwa das halbe Bild ausfüllen.',
		stillLooking: 'Suche weiter … {attempts} Versuche. Geh etwas näher heran und vermeide Spiegelungen.',
		notContact: 'Das ist kein deContact-Kontakt und keine Einladung.',
		animated: 'Bewegter Code: Teil {received} von {total}. Weiter ruhig halten.',
		animatedUnknown: 'Bewegter Code. Weiter ruhig halten.'
	},
	toast: {
		success: 'Erledigt',
		warning: 'Hinweis',
		error: 'Fehler',
		close: 'Meldung schließen'
	},
	contacts: {
		// a contact's page: their business card, or everything else (ContactPage.svelte)
		// the chips above the list (ContactList.svelte): a circle's contacts only
		circles: { label: 'Kreise', all: 'Alle', none: 'Ohne Kreis', edit: 'Kreise bearbeiten' },
		tabs: { label: 'Karte und Details von {name}', card: 'Karte', details: 'Details', cardHint: 'Tippe auf die Karte, um sie im Vollbild zu sehen.' },
		search: 'Suchen …',
		searchLabel: 'Kontakte durchsuchen',
		noMatch: 'Kein Kontakt passt zu „{query}“.',
		noMatchInCircle: 'In {circle} passt kein Kontakt zu „{query}“.',
		searchAll: 'In allen Kontakten suchen',
		add: 'Kontakt hinzufügen',
		back: 'Alle Kontakte',
		choose: 'Wähle links einen Kontakt, um die Visitenkarte zu sehen.',
		remove: 'Kontakt entfernen',
		empty: 'Noch keine Kontakte. Zeig unter Austausch deinen Code oder scanne ihren.',
		nameless: 'Jemand ohne Namen auf der Visitenkarte',
		notes: {
			label: 'Meine Notizen',
			hint: 'Nur du siehst sie. Sie gehören nicht zur Visitenkarte von {name}.',
			hintNameless: 'Nur du siehst sie. Sie gehören nicht zur Visitenkarte.',
			save: 'Notiz speichern'
		},
		details: {
			technical: 'Technische Details',
			did: 'DID',
			book: 'Adressbuch'
		},
		clearSearch: 'Suche leeren',
		// entfernen und nicht mehr teilen sind zwei Wünsche (p2p-operations.js removeContact, stopSharing)
		removeLead: 'Der Kontakt verschwindet aus deinem Adressbuch, und seine Änderungen kommen nicht mehr bei dir an.',
		removeWithdraw: 'Auch meine Visitenkarte bei {name} entfernen',
		removeWithdrawNameless: 'Auch meine Visitenkarte dort entfernen',
		removeWithdrawHelp: 'Mit Haken kommen deine Änderungen dort nicht mehr an. Ohne Haken behält die Person deine Visitenkarte, und du findest sie unter „Meine Visitenkarte“. Was schon angekommen ist, bleibt in jedem Fall dort.',
		stopSharing: 'Nicht mehr teilen',
		stopSharingTitle: 'Deine Visitenkarte nicht mehr mit {name} teilen?',
		stopSharingTitleNameless: 'Deine Visitenkarte nicht mehr teilen?',
		stopSharingText: 'Deine Visitenkarte verschwindet aus dem Adressbuch der Person, und deine Änderungen kommen dort nicht mehr an. Was schon angekommen ist, bleibt dort.',
		stopSharingKept: 'Der Kontakt bleibt in deinem Adressbuch, und seine Änderungen kommen weiter bei dir an.',
		withheld: '{name} bekommt deine Visitenkarte nicht.',
		withheldNameless: 'Dieser Kontakt bekommt deine Visitenkarte nicht.',
		withheldHelp: 'Zum Wieder-Teilen tauscht ihr noch einmal Codes.',
		businessCard: {
			label: 'Visitenkarte, die sie bekommen',
			help: 'Standard: die ihres Kreises, sonst deine Haupt-Visitenkarte. Welche Angaben darauf sie sehen, entscheidet weiter ihr Kreis.',
			// keine für sie gewählt: die ihres Kreises, sonst die Hauptkarte (circles.js businessCardOfContact)
			follow: 'Standard ({name})',
			default: 'Deine Haupt-Visitenkarte',
			gone: 'Eine Visitenkarte, die es nicht mehr gibt'
		},
		// dieselbe Person unter zwei DIDs (duplicates.js)
		duplicate: '{name} gibt es zweimal in deinen Kontakten.',
		duplicateNameless: 'Diesen Kontakt gibt es zweimal.',
		merge: 'Zusammenführen …',
		invited: 'eingeladen',
		// wann sie ihre Karte geändert haben (ihre Uhr) und wann sie auf diesem Gerät ankam (ContactPage.svelte)
		fromForm: 'Eingetragen im Formular „{template}“',
		fromFormLink: 'Eingetragen über den Formular-Link „{label}“ ({template})',
		fromApp: 'Hinzugefügt von {app}',
		changedAt: 'Geändert am {time}',
		arrivedAt: 'Hier angekommen am {time}',
		canceled: 'Anfrage abgelehnt',
		itemRange: {
			one: '{min}–{max} von {total} Eintrag',
			other: '{min}–{max} von {total} Einträgen'
		},
		pageRange: {
			one: 'von {total} Seite',
			other: 'von {total} Seiten'
		}
	},
	form: {
		photo: 'Foto',
		choosePhoto: 'Foto wählen',
		removePhoto: 'Foto entfernen',
		photoProblem: 'Dieses Bild lässt sich nicht verwenden.',
		firstName: 'Vorname',
		firstNamePlaceholder: 'Vorname eingeben …',
		lastName: 'Nachname',
		lastNamePlaceholder: 'Nachname eingeben …',
		organization: 'Organisation (optional)',
		title: 'Position (optional)',
		tabs: {
			label: 'Teile deiner Visitenkarte',
			details: 'Angaben',
			design: 'Design',
			cards: 'Weitere Karten'
		},
		preview: 'Vorschau',
		previewOpen: 'Vorschau auf dem ganzen Bildschirm zeigen',
		previewHint: 'So sehen es deine Kontakte.',
		unsaved: 'Noch nicht gespeichert',
		discardTitle: 'Änderungen verwerfen?',
		discardText: 'Was du seit dem letzten Speichern geändert hast, geht verloren.',
		discard: 'Änderungen verwerfen',
		keepEditing: 'Weiter bearbeiten',
		design: {
			legend: 'Design',
			templates: {
				classic: 'Klassisch',
				bold: 'Kräftig',
				minimal: 'Schlicht',
				// zwei Seiten und eine Melodie (card-template/builtins.js EXTRAS)
				'christmas-pyramid': 'Weihnachtspyramide (zwei Seiten, Melodie)',
				'christmas-nativity': 'Weihnachtskrippe (zwei Seiten, Melodie)',
				'christmas-robin': 'Rotkehlchen zur Weihnacht (zwei Seiten, Melodie)',
				'christmas-pipers': 'Zampognari: Hirten mit Dudelsack (zwei Seiten, Melodie)',
				'christmas-santons': 'Santons aus der Provence (zwei Seiten, Melodie)',
				'christmas-kings': 'Heilige Drei Könige (zwei Seiten, Melodie)',
				'christmas-koliada': 'Koljada: russische Weihnacht (zwei Seiten, Melodie)'
			},
			own: 'Dein eigenes Design',
			import: 'Eigene Designs importieren (SVG)',
			where: 'Noch kein Design? Auf GitHub:',
			whereDesigns: 'Designs zum Importieren',
			whereGuide: 'so baust du ein eigenes',
			addPortrait: 'Hochformat-Version hinzufügen',
			addLandscape: 'Querformat-Version hinzufügen',
			removeOwn: 'Eigenes Design entfernen',
			// "Meine Designs" (#321): alle eigenen Designs, im Adressbuch aufbewahrt
			mineUntitled: 'Eigenes Design {n}',
			added: { one: 'Ein Design ist jetzt in „Meine Designs“.', other: '{count} Designs sind jetzt in „Meine Designs“.' },
			addedNone: 'Kein neues Design.',
			addedKnown: { one: 'Eins war schon da.', other: '{count} waren schon da.' },
			addedFull: { one: 'Für eins war kein Platz mehr: „Meine Designs“ fasst {most}.', other: 'Für {count} war kein Platz mehr: „Meine Designs“ fasst {most}.' },
			addedUse: 'Tippe ein Design oben an, um es zu verwenden.',
			notDesigns: 'Kein Design, das deContact zeigen kann: {problems}.',
			notKept: 'Die Designs ließen sich nicht aufbewahren. Ist dein Adressbuch geöffnet?',
			removeMine: 'Aus „Meine Designs“ entfernen',
			removeMineTitle: 'Design entfernen?',
			removeMineText: '„{name}“ verschwindet aus „Meine Designs“, auch auf deinen anderen Geräten. Visitenkarten, die es nutzen, behalten es, bis du ein anderes Design wählst.',
			removeMineConfirm: 'Entfernen',
			removed: '„{name}“ ist nicht mehr in „Meine Designs“.',
			// the Design tab's last entry: the page Designs (#324)
			allDesigns: 'Alle Designs: entdecken, eigene teilen',
			more: 'Schrift, Klang und Film',
			// nach den Kacheln: die Sammlung der App, wo ihre Designs einer Jahreszeit das ganze Jahr sind (#324)
			moreDesigns: 'Weitere Designs',
			problem: 'Diese Datei ist kein SVG-Design, das deContact zeigen kann.',
			bound: '{count} Texte deines Designs zeigen jetzt deine Karte. Prüfe unten, was jeder Text zeigt.',
			noneBound: 'Wähle unten, was jeder Text deines Designs zeigt.',
			bindings: 'Was jeder Text deines Designs zeigt',
			fixedText: 'Fester Text',
			fields: {
				fn: 'Name',
				phone: 'Telefon (das erste)',
				email: 'E-Mail (die erste)',
				address: 'Adresse in einer Zeile'
			},
			landscape: 'Querformat',
			portrait: 'Hochformat',
			turns: 'Dreht sich mit dem Handy'
		},
		font: {
			label: 'Schrift',
			help: 'Nur die Buchstaben, die deine Karte zeigt, gehen mit ihr.',
			system: 'Die Schrift des Handys',
			elsewhere: '{family} (auf einem anderen Gerät hinzugefügt)',
			add: 'Schrift hinzufügen (TTF oder OTF)',
			woff: 'Das ist eine WOFF-Datei: Bitte wähle die TTF- oder OTF-Datei dieser Schrift.',
			notAFont: 'Diese Datei ist keine Schrift.',
			problem: 'Diese Schrift ließ sich nicht verwenden.',
			licenceTitle: 'Darfst du diese Schrift einbetten?',
			licence: 'Die Buchstaben von {family}, die deine Karte zeigt, gehen mit deiner Karte an jeden Kontakt. Viele Schriften erlauben das, die SIL Open Font License tut es, wie die meisten Google Fonts; viele gekaufte Schriften nicht.',
			licenceConfirm: 'Ihre Lizenz erlaubt mir, sie in meine Visitenkarte einzubetten',
			addFont: 'Schrift hinzufügen'
		},
		// ein eigener Ton und Film, über die IPFS-Adresse (card/media.js, #236)
		media: {
			label: 'Ton und Film',
			help: 'Ein Ton (MP3, Ogg oder M4A, bis 2 MB) und ein Film (MP4 oder WebM, bis 10 MB), abgespielt erst, wenn jemand tippt. Auf diesem Gerät aufbewahrt und über die IPFS-Adresse geholt, nie von einer Website: Wer die Adresse hat, kann die Datei holen, sie ist also praktisch öffentlich. Ohne ein Relay, das sie aufbewahrt, spielt sie nur, solange ein Gerät von dir online ist.',
			addSound: 'Ton hinzufügen',
			addFilm: 'Film hinzufügen',
			sound: 'Ton, {size}',
			film: 'Film, {size}',
			remove: 'Entfernen',
			notSound: 'Diese Datei ist kein Ton, den die App abspielt (MP3, Ogg, M4A).',
			notFilm: 'Diese Datei ist kein Film, den die App abspielt (MP4, WebM).',
			tooLarge: 'Diese Datei ist größer als {size}.',
			problem: 'Diese Datei konnte nicht aufbewahrt werden.',
			notReady: 'Das Netzwerk ist noch nicht gestartet: Bitte versuche es gleich noch einmal.'
		},
		inLanguage: 'Auf {language}',
		addressIn: 'Adresse auf {language}',
		languages: {
			ask: 'Name und Position auch in einer anderen Sprache oder Schrift?',
			legend: 'Deine Karte in einer anderen Sprache oder Schrift',
			help: 'Für Kontakte, die eine andere Schrift lesen. Du trägst jedes Feld selbst ein: deContact übersetzt nichts. Beispiel: Wang Wei, Produktmanager, fügt Chinesisch hinzu und trägt 王伟 und 产品经理 ein. Wer Telefon oder Browser auf Chinesisch eingestellt hat, bekommt dann diese Fassung; alle anderen bekommen die Felder oben. Auf der Karte kann jeder umschalten. Ein leeres Feld zeigt das obere.',
			default: 'Sprache der Felder oben',
			defaultHelp: 'Damit ein Kontakt, der sie liest, die Felder oben bekommt und nicht die andere Fassung.',
			notSet: 'Nicht angegeben',
			another: 'Weitere Sprache',
			add: 'Sprache hinzufügen',
			fold: 'Jetzt nicht',
			remove: '{language} entfernen'
		},
		businessCards: {
			help: 'Eine für jede Firma oder jedes Projekt, mit eigener Organisation, Position, Foto und dienstlichen Kontaktdaten. Deine Kontakte bekommen die Karte oben, wenn du ihnen keine andere gibst.',
			name: 'Name dieser Karte (nur für dich)',
			namePlaceholder: 'z. B. die Firma',
			untitled: 'Visitenkarte {n}',
			add: 'Visitenkarte hinzufügen',
			remove: 'Diese Visitenkarte entfernen',
			edit: '{name} bearbeiten',
			back: 'Alle weiteren Visitenkarten',
			earlier: {
				title: 'Frühere Visitenkarten',
				help: 'Deine Karte hatte diese, bevor sie ohne sie gespeichert wurde, auf diesem oder einem anderen Gerät. Hol eine zurück und speichere dann mit Aktualisieren.',
				untitled: 'Visitenkarte ohne Namen',
				savedAt: 'so gespeichert am {date}',
				restore: 'Zurückholen',
				full: 'Du hast {max} weitere Visitenkarten, mehr geht nicht. Entferne eine, um eine andere zurückzuholen.'
			}
		},
		kinds: {
			phones: 'Telefon',
			emails: 'E-Mail',
			addresses: 'Adresse',
			social: 'Soziale Medien'
		},
		labelOf: {
			phone: 'Bezeichnung von Telefon {n}',
			email: 'Bezeichnung von E-Mail {n}',
			address: 'Bezeichnung von Adresse {n}'
		},
		networkOf: 'Netzwerk von Profil {n}',
		entryOf: {
			phone: 'Telefon {n}',
			email: 'E-Mail {n}',
			profile: 'Profil {n}'
		},
		removeEntry: {
			phone: 'Telefon {n} entfernen',
			email: 'E-Mail {n} entfernen',
			address: 'Adresse {n} entfernen',
			profile: 'Profil {n} entfernen'
		},
		more: {
			phone: 'Telefon hinzufügen',
			email: 'E-Mail hinzufügen',
			address: 'Adresse hinzufügen',
			profile: 'Profil hinzufügen'
		},
		phonePlaceholder: 'Telefonnummer',
		emailPlaceholder: 'name@example.com',
		handles: {
			mastodon: '@name@server.example',
			bluesky: 'name.bsky.social',
			telegram: '@name oder +49 …',
			whatsapp: '+49 …',
			signal: 'name.01 oder +49 …',
			website: 'https://…',
			other: 'Dein Name dort'
		},
		notALink: 'Erscheint als Text: Das ist kein Profilname bei {network}.',
		tooLong: 'Höchstens {max} Zeichen.',
		street: 'Straße',
		streetPlaceholder: 'Straße eingeben …',
		zipCode: 'PLZ',
		zipCodePlaceholder: 'PLZ eingeben …',
		city: 'Ort',
		cityPlaceholder: 'Ort eingeben …',
		country: 'Land',
		countryPlaceholder: 'Land wählen …',
		countryAsWritten: 'Früher als Text eingegeben: Wähle das Land aus der Liste, sonst bleibt es so stehen.',
		countryList: {
			open: 'Liste der Länder öffnen',
			close: 'Liste der Länder schließen',
			clear: 'Land entfernen',
			cleared: 'Land entfernt',
			found: { one: '{count} Land gefunden', other: '{count} Länder gefunden' },
			none: 'Kein Land gefunden'
		},
		update: 'Aktualisieren',
		delete: 'Löschen',
		save: 'Speichern',
		removeTitle: '{name} entfernen?',
		removeTitleNameless: 'Diesen Kontakt entfernen?',
		removeText: 'Die Person bekommt keine Änderungen mehr von dir, und deine Visitenkarte verschwindet aus ihrem Adressbuch.',
		remove: 'Entfernen',
		deleteTitle: '{name} löschen?',
		deleteTitleNameless: 'Diese Visitenkarte löschen?',
		deleteText: 'Die Visitenkarte verschwindet aus deinem Adressbuch.'
	},
	// ein Formular-Link (lib/forms, docs/form-links.md)
	formLink: {
		invalid: {
			title: 'Dieser Link ist unvollständig',
			text: 'Ein Teil des Links fehlt. Bitte den Absender um den ganzen Link.'
		},
		waiting: 'Das Formular wird gesucht …',
		waitingWhy: 'Das Formular kommt über das Netzwerk von dem, der dir den Link geschickt hat. Das kann einen Moment dauern.',
		kept: 'Was du eingibst, wird im Adressbuch von {name} gespeichert und sonst nirgends. In diesem Browser bleibt nichts davon.',
		sending: 'Wird gesendet …',
		failed: 'Deine Angaben konnten nicht gesendet werden. Prüf die Verbindung und versuch es noch einmal.',
		optional: '(optional)',
		sent: { title: 'Danke', text: '{name} bekommt deine Angaben.' },
		used: { title: 'Dieser Link wurde schon benutzt', text: 'Jeder Link gilt einmal. Bitte {name} um einen neuen.' },
		cancelled: { title: 'Dieser Link wurde zurückgezogen', text: '{name} hat ihn zurückgezogen. Bitte um einen neuen.' },
		expired: { title: 'Dieser Link ist abgelaufen', text: 'Bitte {name} um einen neuen.' },
		broken: {
			title: 'Dieses Formular lässt sich nicht zeigen',
			text: 'Seine Vorlage ist fehlerhaft. Bitte {name} um einen neuen Link.'
		},
		template: {
			name: 'Adresse',
			title: 'Deine Kontaktdaten',
			intro: '{inviter} bittet um deine Kontaktdaten.',
			button: 'Speichern'
		},
		field: {
			name: 'Name',
			givenName: 'Vorname',
			familyName: 'Nachname',
			organization: 'Organisation',
			title: 'Titel',
			street: 'Straße und Hausnummer',
			postalCode: 'Postleitzahl',
			city: 'Ort',
			region: 'Bundesland oder Region',
			country: 'Land',
			email: 'E-Mail',
			phone: 'Telefon'
		},
		problem: {
			'value-required': 'Bitte ausfüllen.',
			'value-too-long': 'Das ist zu lang.',
			'value-not-an-email': 'Das ist keine E-Mail-Adresse.',
			'value-not-a-country': 'Wähl ein Land aus der Liste.',
			'value-pattern-mismatch': 'Das hat nicht die verlangte Form.',
			'value-control-character': 'Das enthält Zeichen, die sich nicht speichern lassen.',
			'value-not-asked': 'Danach wurde nicht gefragt.',
			'wrong-type': 'Das lässt sich nicht speichern.'
		},
		question: {
			title: '{app} möchte eine Formularvorlage verwenden',
			anApp: 'Eine App',
			text: 'Sie bittet um Formular-Links aus der Vorlage „{name}“. Das Formular fragt nach:',
			hint: 'Fügst du sie hinzu, kann die App Links daraus erstellen. Unter Einstellungen → Formular-Links kannst du sie jederzeit entfernen.',
			add: 'Vorlage hinzufügen',
			decline: 'Ablehnen'
		},
		settings: {
			intro: 'Ein Formular-Link fragt jemanden, der deContact nicht nutzt, nach seinen Kontaktdaten. Was er eingibt, wird ein Kontakt in deinem Adressbuch. Eine Vorlage legt fest, welche Felder das Formular abfragt und wie es aussieht. Jeder Link gilt einmal, 14 Tage lang.',
			notSecured: 'Sichere dein Adressbuch zuerst mit einem Passkey. Dann kannst du Formular-Links erstellen.',
			templates: 'Vorlagen',
			builtin: 'deContact',
			noTemplates: 'Noch keine Vorlage.',
			makeLink: 'Link erstellen',
			preview: 'Formular zeigen',
			hidePreview: 'Formular ausblenden',
			remove: 'Entfernen',
			link: 'Link für eine Person',
			copy: 'Link kopieren',
			copied: 'Kopiert',
			cid: 'Vorlage über ihre CID hinzufügen',
			cidHelp: 'Eine Vorlage ist eine kleine öffentliche Datei. Wer sie erstellt hat, gibt dir ihre CID.',
			add: 'Hinzufügen',
			addFile: 'Aus einer Datei hinzufügen',
			unreachable: 'Gerade hat kein Peer diese Vorlage. Versuch es später noch einmal, oder füg sie aus einer Datei hinzu.',
			notACid: 'Das ist nicht die CID einer Formularvorlage.',
			refused: 'Das ist keine Formularvorlage, die deContact verwenden kann ({rule}).',
			addFailed: 'Die Vorlage konnte nicht hinzugefügt werden.',
			links: 'Links',
			noLinks: 'Noch kein Link.',
			byApp: 'erstellt von {app}',
			openUntil: 'Offen bis {date}',
			used: 'Benutzt am {date}',
			cancelled: 'Zurückgezogen',
			expired: 'Abgelaufen',
			cancel: 'Link zurückziehen'
		}
	},
	qr: {
		heading: 'Kontakt teilen',
		cardFor: '{card} · für {circle}',
		cardForAll: '{card} · alles',
		change: 'Ändern',
		scan: 'Lass die andere Person diesen Code mit der Kamera scannen.',
		scanAsk: 'Lass die andere Person diesen Code in ihrer App mit „Code scannen“ scannen.',
		scanPost: 'Teile diesen Link in einem Post, oder lass den Code scannen.',
		summaryBoth:
			'Wer diesen Code hat, kann diese Visitenkarte 24 Stunden lang lesen, auch wenn dein Telefon offline ist. Die erste Person kann dir ihre sofort schicken; bei allen weiteren wirst du gefragt.',
		summaryNow: 'Wer diesen Code hat, kann diese Visitenkarte 24 Stunden lang lesen, auch wenn dein Telefon offline ist.',
		summaryPost:
			'Wer diesen Link hat, kann diese Visitenkarte bis {date} lesen, auch wenn dein Telefon offline ist. Niemand wird ohne dich zum Kontakt: Du entscheidest über jede Person, die dir ihre schickt. Öffnest du dieses Fenster wieder, zeigt es denselben Link.',
		summaryAsk:
			'Nur in deContact scannbar: Die Person schickt dir eine Anfrage, und du entscheidest, ob du deine Kontaktdaten teilst.',
		copyLink: 'Tippe auf den Code, um den Link zu kopieren',
		copyLinkHint: 'Nicht im selben Raum? Tippe auf den Code, um den Link zu kopieren, und schick ihn per Messenger oder E-Mail.',
		shareLink: 'Tippe auf den Code, um den Link zu teilen',
		shareLinkHint:
			'Nicht im selben Raum? Tippe auf den Code und schick den Link mit einem Bild deiner Karte per Messenger, E-Mail oder Social Media. Der Link wird auch kopiert.',
		// on a computer, under the code: the link and the card as a picture, through the share sheet
		sharePicture: 'Mit Bild der Karte teilen',
		// the words sent with the link through the share sheet (QRCodeModal.svelte)
		shareMine: 'Hier ist meine Visitenkarte ({name}). Öffne den Link, um sie anzusehen.',
		shareMineNameless: 'Hier ist meine Visitenkarte. Öffne den Link, um sie anzusehen.',
		shareBack: 'Wenn du magst, gibst du mir deine zurück.',
		// das Teilen-Menü ging für den Link mit dem Bild der Karte nicht auf: steht unter dem Code
		shareFailedCopied: 'Das Teilen-Menü ging nicht auf. Der Link ist kopiert: Füge ihn in deinen Messenger ein. Er geht ohne das Bild deiner Karte.',
		shareFailed: 'Das Teilen-Menü ging nicht auf, und der Link ließ sich nicht kopieren. Lass die andere Person den Code scannen.',
		copyAddress: 'Tippe auf den Code, um ihn als Text zu kopieren, zum Beispiel für einen Messenger',
		mode: 'Deine Kontaktdaten',
		shareNow: 'Sofort teilen',
		letThemAsk: 'Erst anfragen lassen',
		forPost: 'Für einen Post, an viele',
		postFor: 'Der Link gilt',
		postWeek: 'eine Woche',
		postMonth: 'einen Monat',
		twoWay: 'Auch um ihre Kontaktdaten bitten',
		twoWayHelp: 'Die Person entscheidet, ob sie ihre schickt.',
		options: 'Optionen',
		optionsNow: 'sofort teilen',
		optionsAsk: 'erst anfragen lassen',
		optionsPost: 'für einen Post, {duration}',
		optionsTwoWay: 'gegenseitig'
	},
	request: {
		label: 'Kontaktanfrage',
		wants: '{who} möchte deine Kontaktdaten.',
		wantsBack: '{who} hat dir die eigene Visitenkarte geschickt und möchte deine.',
		what: 'Wenn du teilst, bekommt die Person deine Visitenkarte und später jede Änderung daran von selbst.',
		whatBack: 'Ihre Visitenkarte ist in deinem Adressbuch. Wenn du deine teilst, bekommt die Person sie und später jede Änderung daran von selbst.',
		nameAndCity: '{name} ({city})',
		nameless: 'Jemand ohne Namen auf der Visitenkarte',
		shareAndAsk: 'Teilen und um ihre bitten',
		onlyShare: 'Nur meine teilen',
		shareMine: 'Meine teilen',
		// eine Anfrage mit einem unserer Codes, dessen Wahl bekannt ist (AddressModal.svelte askedBack)
		share: 'Teilen',
		codeAskedBack: 'Dein Code hat auch nach ihren Kontaktdaten gefragt: Teilst du, können sie dir ihre Visitenkarte schicken.',
		codeOnlyMine: 'Dein Code teilt nur deine: Sie bekommen deine Visitenkarte und werden nicht nach ihrer gefragt.',
		decline: 'Ablehnen',
		details: 'Details',
		asked: 'Angefragt am {value}',
		sealed: 'Die Anfrage ist von ihrem Adressbuch signiert, und nur du kannst sie lesen.',
		// dein Einladungslink kam von einer zweiten DID zurück: wohl dieselbe Person in einem anderen Browser (duplicates.js)
		usedBefore: 'Dein Einladungslink wurde schon benutzt',
		usedBy: 'von {name}: wahrscheinlich dieselbe Person in einem anderen Browser oder Tab.',
		usedByOther: 'von {name}. Diese Anfrage kommt von einer anderen Person, die den Link hat.',
		usedByNameless: 'in einem anderen Browser oder Tab, der dir keine Visitenkarte geschickt hat.',
		merge: 'Mit {name} zusammenführen',
		mergeNameless: 'Den anderen Browser entfernen',
		mergeHelp: 'Deine Notizen und dein Kreis gehen auf diese Anfrage über, der frühere Eintrag wird entfernt. Benutzt die Person beide, bekommt der frühere keine Änderungen mehr von dir.',
		circle: 'Kreis'
	},
	onboarding: {
		shared: 'Kontaktdaten wurden mit dir geteilt',
		added: '{name} ist jetzt in deinem Adressbuch',
		email: 'E-Mail',
		emailPlaceholder: 'E-Mail eingeben …',
		firstName: 'Vorname',
		firstNamePlaceholder: 'Vorname eingeben …',
		lastName: 'Nachname',
		lastNamePlaceholder: 'Nachname eingeben …',
		street: 'Straße',
		streetPlaceholder: 'Straße eingeben …',
		zipCode: 'PLZ',
		zipCodePlaceholder: 'PLZ eingeben …',
		city: 'Ort',
		cityPlaceholder: 'Ort eingeben …',
		country: 'Land',
		countryPlaceholder: 'Land wählen …',
		phone: 'Telefon',
		phonePlaceholder: 'Telefonnummer',
		saveAndShare: 'Speichern und mit {name} teilen',
		saveAndShareNameless: 'Speichern und teilen',
		onTheWay: 'Jemand hat dir eine Visitenkarte geschickt. Sie ist unterwegs …',
		// unter der Karte, die angekommen ist: wer sie geschickt hat, und wie es weitergeht
		sent: '{name} hat dir diese Visitenkarte geschickt.',
		sentNameless: 'Diese Visitenkarte wurde dir geschickt.',
		giveBack: 'Meine Kontaktdaten zurückgeben',
		// ein Link von jemandem, dessen Karte schon hier war, bevor er geöffnet wurde (#263, OnBoarding.svelte)
		known: {
			title: 'Du hast {name} schon in deinen Kontakten',
			shared: '{name} hat auch deine Visitenkarte. Beide Karten halten sich von selbst aktuell.',
			mayGive: 'Falls {name} deine Visitenkarte noch nicht hat, kannst du sie jetzt schicken.',
			open: 'Karte von {name} öffnen'
		},
		// über dem ersten Schritt des Formulars, wo kein Adressbuch liegt (#263): der Weg zurück zu einem
		usedBefore: 'Du hast deContact schon einmal benutzt? Melde dich mit deinem Passkey an: Dort sind deine Kontakte, und du musst nichts noch einmal ausfüllen.',
		keep: 'In meinen Kontakten speichern',
		what: {
			ask: 'Was ist das?',
			title: 'Eine Visitenkarte, die sich selbst aktuell hält',
			card: 'Das ist die digitale Visitenkarte von {name}. Sie steht jetzt in deinem Adressbuch in diesem Browser: ohne Konto und ohne Server, dem deine Kontakte gehören.',
			cardNameless: 'Das ist eine digitale Visitenkarte. Sie steht jetzt in deinem Adressbuch in diesem Browser: ohne Konto und ohne Server, dem deine Kontakte gehören.',
			updates: 'Ändert sich etwas an der Karte, aktualisiert sie sich hier von selbst.',
			back: 'Gibst du deine Kontaktdaten zurück, bekommt nur {name} sie, und auch deine Karte hält sich dort von selbst aktuell.',
			backNameless: 'Gibst du deine Kontaktdaten zurück, bekommt sie nur, wer dir diese Karte geschickt hat, und auch deine Karte hält sich dort von selbst aktuell.',
			close: 'Verstanden'
		},
		net: {
			connecting: 'Verbinde mit dem Netz …',
			noRelay: 'Suche ein Relay …',
			asking: { one: 'Mit {count} Relay verbunden. Frage das andere Telefon an …', other: 'Mit {count} Relays verbunden. Frage das andere Telefon an …' },
			delivered: 'Das andere Telefon hat die Anfrage erhalten. Seine Karte kommt über das Relay …',
			// ein Link, der abgelaufen ist oder dem ein Teil fehlt: die einladende Person beantwortet die Anfrage selbst
			asked: 'Das andere Telefon hat die Anfrage erhalten. Die Person, die dich eingeladen hat, wird gefragt, ob du ihre Visitenkarte bekommst.',
			noAnswerAsked: {
				one: 'Das andere Telefon antwortet noch nicht ({count}-mal angefragt). Dort muss deContact offen sein.',
				other: 'Das andere Telefon antwortet noch nicht ({count}-mal angefragt). Dort muss deContact offen sein.'
			},
			noAnswer: {
				one: 'Das andere Telefon antwortet noch nicht ({count}-mal angefragt). Ist deContact dort offen und der QR-Code zu sehen?',
				other: 'Das andere Telefon antwortet noch nicht ({count}-mal angefragt). Ist deContact dort offen und der QR-Code zu sehen?'
			}
		},
		// der Schritt, an dem es gerade ist, in einer Zeile (CardArriving.svelte): Worte ohne Relay; die Schritte klappen auf
		now: {
			identity: 'Einen Moment …',
			node: 'Verbinde …',
			relay: 'Verbinde …',
			request: 'Frage nach der Visitenkarte …',
			card: 'Die Visitenkarte kommt …',
			asked: 'Warte auf die Antwort …'
		},
		// ein Link, der abgelaufen ist oder dem unterwegs ein Teil verloren ging: steht da statt „ist unterwegs“ (onboarding-steps.js)
		link: {
			expired: {
				title: 'Dieser Einladungslink ist abgelaufen',
				text: 'Ein Einladungslink gilt {hours} Stunden. Die Person, die dich eingeladen hat, wird jetzt gefragt, ob du ihre Visitenkarte trotzdem bekommst: Das geht nur, solange sie deContact geöffnet hat. Kommt nichts an, bitte sie um einen neuen Link.',
				step: 'Der Einladungslink ist abgelaufen'
			},
			invalid: {
				title: 'Dieser Einladungslink ist unvollständig',
				text: 'Ein Teil des Links fehlt oder wurde verändert, wie es beim Kopieren oder Weiterleiten passieren kann. Die Person, die dich eingeladen hat, wird jetzt gefragt, ob du ihre Visitenkarte trotzdem bekommst: Das geht nur, solange sie deContact geöffnet hat. Kommt nichts an, bitte sie noch einmal um den Link.',
				step: 'Der Einladungslink ist unvollständig'
			}
		},
		// die eigene Karte, in Schritten (OnBoarding.svelte)
		wizard: {
			steps: 'Die Schritte deiner Karte',
			next: 'Weiter',
			back: 'Zurück',
			enough: 'Das reicht: speichern',
			meanwhile: 'Das kann einen Moment dauern. Du kannst inzwischen deine eigene Karte ausfüllen.',
			fillMine: 'Meine Karte ausfüllen',
			name: { short: 'Name', title: 'Wer bist du?', lead: 'Alles ist freiwillig: Ein Name oder eine E-Mail genügt.' },
			contact: { short: 'Kontakt', title: 'Wie erreicht man dich?', lead: 'Ein Telefon, ein Messenger oder ein Profil, wenn du magst.' },
			address: { short: 'Adresse', title: 'Eine Adresse dazu?', lead: 'Zum Beispiel die geschäftliche. Du kannst sie auch weglassen.' },
			save: {
				short: 'Fertig',
				lead: 'Das kommt an. Du kannst es jederzeit ändern, und die Änderung kommt von selbst an.',
				nothingYet: 'Auf deiner Karte steht noch nichts: Ein Name, eine E-Mail, ein Telefon oder ein Profil macht sie zur Karte.'
			}
		},
		// die Schritte, die die Karte der einladenden Person nimmt, und wo sie nach 20 s wartet (onboarding-steps.js)
		stall: {
			title: 'Die Schritte, die die Visitenkarte nimmt',
			link: 'Der Einladungslink ist gültig',
			identity: 'Das Adressbuch auf diesem Gerät',
			node: 'Dieses Gerät tritt dem Netz bei',
			relay: 'Ein Relay wird erreicht',
			request: 'Das andere Telefon bekommt die Anfrage',
			card: 'Die Visitenkarte kommt an',
			since: '(seit {time})',
			hint: {
				identity: 'Bleibt es hier stehen: Lade die Seite neu, oder öffne den Link direkt in Safari oder Chrome statt in einer anderen App.',
				node: 'Bleibt es hier stehen: Lade die Seite neu, oder öffne den Link direkt in Safari oder Chrome statt in einer anderen App.',
				relay: 'Die Relays werden wie eine Webseite erreicht, über Port 443. Antwortet keines, versuche ein anderes Netz: WLAN statt Mobilfunk oder umgekehrt. Auf dem iPhone können Private Relay oder „IP-Adressen-Tracking begrenzen“ im Weg sein.',
				request: 'Die Anfrage geht über das Relay zum anderen Telefon. Dort muss deContact offen sein, mit dem QR-Code auf dem Bildschirm.',
				card: 'Das andere Telefon hat die Anfrage und schreibt seine Visitenkarte. Bleibt es hier stehen: Dort muss deContact offen bleiben, bis die Karte durch ist.'
			}
		},
		inviter: 'Die Person, die dich eingeladen hat',
		saving: 'Deine Visitenkarte wird gespeichert …',
		savingAndSharing: 'Deine Visitenkarte wird gespeichert und verschickt …',
		saveOnly: 'Nur speichern',
		save: 'Speichern',
		problem: 'Deine Visitenkarte konnte nicht gespeichert werden. Bitte versuch es noch einmal.',
		again: {
			title: 'Du hast diese Einladung schon angenommen',
			shared: '{name} hat deine Visitenkarte.',
			sharing: 'Deine Visitenkarte geht an {name}, sobald das andere Telefon antwortet.',
			only: 'Du hast deine Visitenkarte gespeichert, ohne sie zu teilen: {name} hat sie nicht.',
			saved: 'Deine Visitenkarte ist gespeichert.',
			contacts: 'Zu meinen Kontakten',
			change: 'Ändern, was {name} bekommt'
		},
		taken: {
			title: 'Diese Einladung wurde schon angenommen',
			you: 'Warst du das? Dann hat {name} deine Visitenkarte schon. Dein Adressbuch ist dort, wo du sie angenommen hast: im Browser deines Telefons oder in der App auf deinem Startbildschirm. Öffne es dort, oder melde dich mit deinem Passkey an.',
			youNameless: 'Warst du das? Dann ist deine Visitenkarte schon verschickt. Dein Adressbuch ist dort, wo du sie angenommen hast: im Browser deines Telefons oder in der App auf deinem Startbildschirm. Öffne es dort, oder melde dich mit deinem Passkey an.',
			again: 'Ist es dort nicht mehr, oder war es jemand anderes? Dann mach hier weiter: {name} wird gefragt, ob geteilt wird.',
			againNameless: 'Ist es dort nicht mehr, oder war es jemand anderes? Dann mach hier weiter: Die Person, die dich eingeladen hat, wird gefragt, ob geteilt wird.',
			continue: 'Hier weitermachen'
		},
		withdrawn: {
			title: 'Dieser Link wurde zurückgezogen',
			text: '{name} hat diesen Link zurückgezogen. Frag {name} nach einem neuen.',
			textNameless: 'Die Person, die diesen Link geteilt hat, hat ihn zurückgezogen. Frag sie nach einem neuen.'
		}
	},
	// the terms of use, the privacy policy and the imprint (lib/legal/, LegalPage.svelte, AcceptTerms.svelte)
	legal: {
		back: 'Zurück',
		updated: 'Stand: {date}',
		others: 'Weitere rechtliche Texte',
		terms: 'Nutzungsbedingungen',
		privacy: 'Datenschutz',
		imprint: 'Impressum',
		// the checkbox before an address book starts; the privacy policy is linked, not agreed to
		accept: { before: 'Ich akzeptiere die ', after: '.', privacyBefore: 'Wie deContact mit Daten umgeht: ', privacyAfter: '.' }
	},
	// how anybody checks that this is the published app (VerifyNote.svelte)
	verify: {
		title: 'Ist das die echte App? Prüf es nach.',
		text: 'Der Code dieser App ist öffentlich. Du kannst selbst prüfen, ob diese Seite genau das ausliefert, was daraus veröffentlicht wurde – mit wenigen Schritten, die jeder nachmachen kann.',
		link: 'So prüfst du es',
		forged:
			'Öffne die Anleitung am besten selbst auf GitHub ({repository}): Eine gefälschte App könnte hier auch falsch verlinken.'
	},
	gate: {
		title: 'Dein Adressbuch, das sich selbst aktuell hält',
		tagline: 'Selbstaktualisierend · Lokal · Peer-to-Peer',
		lead: 'Du tauschst Visitenkarten per QR-Code, und deine Kontakte bekommen jede Änderung von selbst.',
		useful: 'So erreichen sie dich auch nach Umzug oder Jobwechsel.',
		private:
			'Deine Kontaktdaten liegen nicht bei Google, Apple, Microsoft oder Meta. Sie sind Ende-zu-Ende verschlüsselt: Nur du und deine Kontakte können sie lesen.',
		why: 'Ein Passkey öffnet dein Adressbuch: kein Konto, kein Passwort.',
		usefulTitle: 'Wozu ist das gut?',
		usefulText:
			'Mit Menschen, die du auf einer Konferenz, in der Ausbildung, im Studium oder im Beruf kennenlernst, reißt der Kontakt leicht ab: Du ziehst danach um, wechselst die Stelle, die Telefonnummer oder die E-Mail-Adresse, oder du verlässt ein soziales Netzwerk. Mit deContact bekommen sie deine neuen Daten von selbst, und du bekommst ihre.',
		otherWays: 'Andere Wege, es zu öffnen',
		legacySeedRemoved:
			'deContact öffnet deine Identität jetzt mit einem Passkey. Die in diesem Browser gespeicherte Seed-Phrase wurde entfernt; ihre DID und ihr Adressbuch werden nicht übernommen.',
		unsupported: 'Dieser Browser kann keine Passkeys verwenden.',
		askNewTitle: 'Zu diesem Passkey haben wir kein Adressbuch gefunden',
		askNewText:
			'Hast du dein deContact-Adressbuch mit diesem Passkey auf diesem Bildschirm angelegt, mach weiter: Dieselbe Identität und dasselbe Adressbuch kommen aus dem Netzwerk zurück. Hast du mit ihm ein Adressbuch nach einem Einladungslink gesichert, mach nicht weiter, denn das beginnt ein neues, leeres Adressbuch: Vielleicht ist der Tresor noch nicht im Netzwerk angekommen, schau gleich noch einmal nach. Sonst brich ab und öffne einen Geräte-Link, importiere eine Tresordatei oder nutze deine Wiederherstellungswörter.',
		continueWithPasskey: 'Mit diesem Passkey weiter',
		lookAgain: 'Noch einmal nachsehen',
		installedHint:
			'Hier startet deContact leer: Die App auf dem Home-Bildschirm übernimmt nichts aus Safari. Melde dich mit dem Passkey an, mit dem du dein Adressbuch gesichert hast, dem zuletzt angelegten; dein Adressbuch kommt aus dem Netzwerk zurück.',
		// installed before the address book was secured: there is no passkey to sign in with yet
		installedNotSecured:
			'Noch nicht gesichert? Geh zurück zu Safari, wo dein Adressbuch noch offen ist, sichere es dort mit einem Passkey und öffne dann diese App wieder.',
		onboardingHint:
			'Leg einen Passkey an, um dein eigenes Adressbuch zu öffnen. Dann kommen die Kontaktdaten an.',
		handedOver:
			'Ein Tresor von einem anderen Gerät liegt bereit: Öffne ihn mit einem seiner Passkeys oder mit den Wiederherstellungswörtern.',
		unlock: 'Mit Passkey entsperren',
		anotherPasskey: 'Anderen Passkey verwenden',
		olderPasskey: 'Passkey von {domain} verwenden',
		passkeyName: 'Name des neuen Passkeys (optional)',
		passkeyNamePlaceholder: 'z. B. Laptop',
		create: 'Neues Adressbuch anlegen',
		signIn: 'Mit vorhandenem Passkey anmelden',
		restoreWords: 'Mit Wiederherstellungswörtern öffnen',
		wordsLabel: 'Deine 24 Wiederherstellungswörter',
		openWithWords: 'Öffnen',
		chooseFile: 'Tresordatei von einem anderen Gerät öffnen',
		opening: 'Tresor wird geöffnet …',
		noneCreated:
			'Es wurde kein Adressbuch angelegt. Öffne einen Geräte-Link, importiere eine Tresordatei oder nutze deine Wiederherstellungswörter.',
		noVault: 'Diese Datei enthält keinen deContact-Tresor.'
	},
	passkeys: {
		hint: 'Alle öffnen denselben Tresor und damit dieselbe Identität und dasselbe Adressbuch.',
		recoveryWords: 'Wiederherstellungswörter',
		openedNow: '{label} (in dieser Sitzung geöffnet)',
		added: 'hinzugefügt am {date}',
		reallyRemove: '{label} wirklich entfernen',
		keep: 'Behalten',
		remove: '{label} entfernen',
		name: 'Name des neuen Passkeys (optional)',
		namePlaceholder: 'z. B. Sicherheitsschlüssel',
		add: 'Passkey hinzufügen',
		domain: 'von {domain}',
		writeDown:
			'Schreib diese 24 Wörter in dieser Reihenfolge auf und bewahre sie sicher auf. Sie werden nur jetzt angezeigt und nirgends gespeichert.',
		oldWordsStay:
			'Deine bisherigen Wörter öffnen ältere Kopien deiner Tresordaten weiterhin, und damit deine Identität. Vernichte sie, sobald du diese aufgeschrieben hast.',
		wroteDown: 'Ich habe die Wörter aufgeschrieben',
		keepWords: 'Diese Wiederherstellungswörter übernehmen',
		replaceWords: 'Wiederherstellungswörter ersetzen',
		setUpWords: 'Wiederherstellungswörter einrichten',
		linkDevice: 'Weiteres Gerät verbinden',
		download: 'Tresordatei herunterladen',
		linkHint:
			'Öffne diesen Link auf dem anderen Gerät und entsperre dort mit einem der Passkeys oder den Wiederherstellungswörtern. Die Tresordaten im Link enthalten kein Secret.',
		deviceLink: 'Geräte-Link',
		deviceLinkQr: 'QR-Code des Geräte-Links',
		onRelay: {
			asking: 'Wir fragen die Relays, ob sie dein Adressbuch und deinen Tresor halten …',
			held: 'Ein Relay hält dein Adressbuch und deinen Tresor, für jeden Passkey und die Wiederherstellungswörter: Ein leeres Gerät findet sie.',
			notHeld:
				'Gerade hält kein Relay dein Adressbuch und deinen Tresor, ein leeres Gerät fände sie also weder mit einem Passkey noch mit den Wiederherstellungswörtern. Lass die App einen Moment offen und verbunden, oder lade die Tresordatei herunter.',
			again: 'Die Relays noch einmal fragen'
		}
	},
	// der Passkey nach dem Austausch (#97): bis dahin eine vorläufige Identität
	secure: {
		// wo man nach der Einladung steht: Karte gespeichert, Passkey, Installieren (SecureOffer.svelte)
		way: { label: 'Deine nächsten Schritte', saved: 'Karte gespeichert', secure: 'Mit Passkey sichern', install: 'App installieren' },
		title: {
			one: 'Diesen Kontakt behalten?',
			other: 'Diese Kontakte behalten?'
		},
		text: 'Sichere dein Adressbuch mit einem Passkey. Bis dahin gibt es dein Adressbuch nur in diesem Tab: Schließt du ihn, geht deine Seite des Austauschs verloren.',
		button: 'Mit Passkey sichern',
		notNow: 'Nicht jetzt',
		busy: 'Der Passkey wird angelegt …',
		settingsTitle: 'Noch nicht gesichert',
		settingsText: 'Dieses Adressbuch gibt es nur in diesem Tab. Sichere es mit einem Passkey, um es später wieder zu öffnen.',
		installTitle: 'Noch ein Schritt: deContact installieren',
		installWhy: 'Installiert bleiben deine Kontakte auf diesem Handy, und ihre neuen Adressen und Nummern kommen von selbst bei dir an, ohne einen Server, dem sie gehören.',
		words: 'Wiederherstellungswörter aufschreiben',
		signIn: 'Du hast schon einen deContact-Passkey? Anmelden',
		signInHere: 'Du nutzt deContact schon auf diesem Gerät? Melde dich an, dann kommt diese Visitenkarte in dein Adressbuch.',
		signInWithPasskey: 'Mit Passkey anmelden'
	},
	safeguards: {
		title: { one: '{count} Kontakt: gut aufbewahren', other: '{count} Kontakte: gut aufbewahren' },
		text: 'Geht dieser Passkey verloren, öffnen Wiederherstellungswörter auf Papier oder ein zweiter Passkey (ein anderes Gerät, ein Sicherheitsschlüssel) dein Adressbuch wieder.',
		passkey: 'Zweiten Passkey hinzufügen',
		later: 'Später',
		settings: 'Beides findest du auch unter Einstellungen → Passkeys und Wiederherstellung.'
	},
	passkeyMove: {
		text: 'Dein Passkey gehört zu {domain}. Leg zusätzlich einen für {current} an: Er öffnet dein Adressbuch hier und in den anderen Apps dieser Art.',
		move: 'Neuen Passkey anlegen',
		later: 'Später',
		done: 'Erledigt: Ab jetzt öffnet dein neuer Passkey dein Adressbuch.',
		refused: 'Dieser Browser kann diesen Passkey hier noch nicht anlegen. Dein Passkey funktioniert weiter.'
	},
	elsewhere: {
		lead: 'Du nutzt eine andere App dieser Art, und die Anmeldung oben findet deinen Passkey nicht? Öffne die Einladung dort:',
		open: 'In {name} öffnen'
	},
	inApp: {
		title: 'Diese Visitenkarte öffnest du am besten in {browser}',
		titleBrowser: 'Diese Visitenkarte öffnest du am besten in deinem Browser',
		where: 'Du bist im eingebauten Browser von {app}.',
		whereNameless: 'Du bist im eingebauten Browser einer App.',
		why: 'Um die Karte zu behalten, öffne den Link in {browser}: Passkeys funktionieren hier meist nicht, die Karte bliebe also nicht bei dir. Installieren lässt sich deContact hier auch nicht.',
		whyBrowser: 'Um die Karte zu behalten, öffne den Link in deinem Browser: Passkeys funktionieren hier meist nicht, die Karte bliebe also nicht bei dir. Installieren lässt sich deContact hier auch nicht.',
		open: 'In {browser} öffnen',
		openBrowser: 'Im Browser öffnen',
		copy: 'Link kopieren',
		copied: 'Kopiert. Füge ihn in die Adresszeile von {browser} ein.',
		copiedBrowser: 'Kopiert. Füge ihn in die Adresszeile deines Browsers ein.',
		copyByHand: 'Kopieren geht hier nicht. Markiere den Link und kopiere ihn:',
		link: 'Der Einladungslink',
		menu: 'Oder nimm das Menü dieser App (⋯ oder der Kompass): „Im Browser öffnen“.',
		continue: 'Hier fortfahren'
	},
	wordsProblem: {
		count: { one: 'Das ist 1 Wort, es braucht genau 24.', other: 'Das sind {count} Wörter, es braucht genau 24.' },
		unknown: 'Wort {position} („{word}“) ist kein Wiederherstellungswort.',
		quoted: '„{word}“',
		or: ' oder ',
		meant: 'Meintest du {words}?',
		more: { one: '1 weiteres Wort ist kein Wiederherstellungswort.', other: '{count} weitere Wörter sind keine Wiederherstellungswörter.' },
		checksum:
			'Alle 24 sind Wiederherstellungswörter, aber sie passen nicht zusammen: Wahrscheinlich ist eins falsch abgeschrieben, oder zwei sind vertauscht.'
	},
	wordsCount: { one: '{count} von 24 Wörtern', other: '{count} von 24 Wörtern' },
	passkeyProblem: {
		cancelledOrTimedOut: 'Die Passkey-Abfrage wurde abgebrochen oder ist abgelaufen.',
		// added on an iPhone or iPad, and on Android (identity/passkeys.js passkeyProblem)
		hintIos: 'Passiert das wieder: Prüfe unter Einstellungen → Passwörter, ob der iCloud-Schlüsselbund Passkeys speichern darf, und öffne deContact in Safari selbst statt in einer anderen App.',
		hintAndroid: 'Passiert das wieder: Prüfe, ob das Handy eine Displaysperre hat und der Google Passwortmanager Passkeys speichern darf, und öffne deContact in Chrome selbst statt in einer anderen App.',
		alreadyThere: 'Auf diesem Gerät gibt es schon einen Passkey für dieses Adressbuch: Melde dich damit an.',
		cancelled: 'Abgebrochen.',
		noPrf:
			'Dieser Passkey kann kein Secret ableiten (keine PRF-Unterstützung). Nimm einen anderen Passkey, einen Passwortmanager oder einen Sicherheitsschlüssel mit PRF.',
		// on an iPhone or iPad instead of noPrf (identity/passkeys.js passkeyProblem)
		noPrfIos:
			'Dieser Passkey kann kein Secret ableiten (keine PRF-Unterstützung). Auf dem iPhone und iPad geht das nur mit einem Passkey im iCloud-Schlüsselbund (ab iOS 18): Einen Sicherheitsschlüssel wie einen YubiKey kann deContact dort nicht nutzen, weil iOS ihm diese Abfrage nicht weitergibt.',
		slotRemoved: 'Dieser Passkey wurde aus dem hier gespeicherten Adressbuch entfernt.',
		locked: 'Dieser Schlüssel öffnet das Adressbuch nicht.',
		slotExists: 'Dieser Passkey öffnet hier schon ein Adressbuch.',
		slotInUse:
			'Womit du den Tresor in dieser Sitzung geöffnet hast, lässt sich jetzt nicht entfernen oder ersetzen. Öffne ihn zuerst mit einem anderen Passkey.',
		storeUnreadable:
			'Der in diesem Browser gespeicherte Tresor lässt sich nicht lesen; er bleibt unverändert.',
		wordsNoVault:
			'Zu diesen Wiederherstellungswörtern haben wir kein Adressbuch gefunden: nicht in diesem Browser, und gerade hat es auch kein Relay. Lade auf einem Gerät, auf dem dein Adressbuch offen ist, die Tresordatei herunter oder öffne einen Geräte-Link (Einstellungen → Passkeys und Wiederherstellung), öffne sie hier und dann noch einmal die Wörter. Oder es sind ältere Wörter, die du inzwischen ersetzt hast.'
	},
	passkeyStep: {
		create: {
			title: 'Jetzt deinen Passkey anlegen',
			why: 'Dein Gerät legt einen Passkey für diese App an, zum Beispiel mit Touch ID oder deiner PIN.'
		},
		prf: {
			title: 'Jetzt der Schlüssel für deine Daten',
			why: 'Dein Passkey gibt der App ein Secret, und daraus entsteht der Schlüssel für deine Daten.'
		}
	},
	// other apps paired with this address book (lib/apps, docs/connected-apps.md)
	apps: {
		intro: 'Apps, die du verbindest, etwa ein Rechnungsprogramm, können alle deine Kontakte durchsuchen, auch Familie und Freunde, die Karte eines Kontakts vollständig lesen, neue Kontakte eintragen, Formular-Links aus Vorlagen erstellen, die du hinzugefügt hast, und sehen, welche Apps deine Kontakte dir zeigen. Sie erreichen dein Adressbuch nur, solange deContact auf diesem Gerät offen ist, und erst nachdem du bestätigt hast, wer sie benutzt.',
		notSecured: 'Sichere dein Adressbuch zuerst mit einem Passkey. Dann kannst du Apps verbinden.',
		connectWithLink: 'Mit einem Link verbinden',
		connectWithCode: 'Mit einem Code verbinden',
		link: {
			title: 'Ein Link für eine App',
			help: 'Öffne den Link in der App oder scanne den Code mit ihr. Gib dann hier die sechs Ziffern ein, die die App zeigt.',
			label: 'Link für die App',
			qr: 'QR-Code des Links für die App',
			until: 'Gilt einmal, bis {time}.',
			copy: 'Link kopieren',
			copied: 'Kopiert',
			close: 'Schließen'
		},
		window: {
			title: 'Apps dürfen zwei Minuten lang fragen',
			help: 'Füge in der App dieses Adressbuch mit der Adresse unten hinzu und verbinde es. Gib dann hier die sechs Ziffern ein, die die App zeigt.',
			address: 'Adresse dieses Adressbuchs',
			until: 'Offen bis {time}.',
			close: 'Jetzt schließen'
		},
		list: 'Verbundene Apps',
		none: 'Noch ist keine App verbunden.',
		usedBy: 'Benutzt von {who}',
		you: 'dir',
		connected: 'Verbunden am {date}',
		lastUsed: 'Zuletzt benutzt am {date}',
		neverUsed: 'Noch nicht benutzt',
		disconnect: 'Trennen',
		scopes: {
			'contacts:card:search': 'Alle deine Kontakte nach Name, Organisation oder Ort durchsuchen',
			'contacts:card:read': 'Die Karte eines Kontakts vollständig lesen',
			'contacts:card:create': 'Neue Kontakte in dein Adressbuch eintragen, mit ihrem Namen markiert, auch während es geschlossen ist (sie warten versiegelt auf einem Relay); nie einen ändern oder entfernen',
			'contacts:form-link:create': 'Formular-Links aus Vorlagen erstellen, die du hinzugefügt hast, über die jemand seine Karte in dein Adressbuch einträgt',
			'contacts:app:read': 'Sehen, welche Apps deine Kontakte dir zeigen, mit den Namen deiner Kontakte'
		},
		request: {
			title: '{app} möchte sich verbinden',
			who: 'Benutzt von {who}',
			device: 'Gerät {peer}',
			asks: 'Sie möchte (nimm das Häkchen weg bei dem, was sie nicht darf):',
			noScope: 'Lass mindestens ein Häkchen stehen, oder lehne ab.',
			code: 'Code, den die App zeigt',
			codeHelp: 'Sechs Ziffern. Verbinde nur, wenn es die sind, die die App zeigt.',
			wrongCode: 'Das ist nicht der Code, den die App zeigt. Schau noch einmal nach oder lehne ab.',
			connect: 'Verbinden',
			decline: 'Ablehnen'
		}
	},
	// the apps we show on our card, and those a contact shows us (#341, lib/card/card-apps.js)
	cardApps: {
		title: 'Apps auf deiner Visitenkarte',
		intro: 'Zeige deinen Kontakten, welche Apps du benutzt, etwa ein Rechnungsprogramm. Ihre Apps können dann anbieten, mit deinen zusammenzuarbeiten. Niemand sieht eine App, bevor du ankreuzt, wer sie sieht.',
		online: 'Wer hier eine App sieht, kann auch herausfinden, ob sie gerade offen ist.',
		none: 'Noch steht keine App auf deiner Visitenkarte.',
		offers: 'Bietet an: {extensions}',
		shownTo: 'Wer sieht {name}',
		noCircle: 'Kontakte ohne Kreis',
		remove: 'Entfernen',
		removeNamed: '{name} entfernen',
		add: {
			title: 'App hinzufügen',
			help: 'Suche in der App den Link zum Teilen (oft unter „Teilen“ oder „Verbinden“), kopiere ihn und füge ihn hier ein. Der Link sagt, wo die App ist und was sie anbietet. Er enthält kein Geheimnis.',
			link: 'Link der App',
			label: 'Name, den deine Kontakte sehen',
			labelPlaceholder: 'Rechnungen',
			button: 'Hinzufügen'
		},
		problem: {
			invitation: 'Das ist eine Einladung zum Verbinden. Wer deine Karte liest, könnte sich damit verbinden. Füge stattdessen den Link ein, den die App zum Teilen zeigt.',
			link: 'Das ist kein Link einer App. So ein Link beginnt mit web+ucep:peer oder ist eine Webadresse, die einen enthält.',
			extension: 'Dieser Link sagt nicht, was die App anbietet. Kopiere den Link, den die App zum Teilen zeigt.',
			label: 'Gib der App einen Namen mit 1 bis 60 Zeichen.',
			known: 'Diese App steht schon auf deiner Visitenkarte.',
			full: 'Auf deine Visitenkarte passen höchstens 8 Apps. Entferne zuerst eine.',
			save: 'Das ließ sich nicht speichern. Versuch es noch einmal.'
		},
		theirs: {
			title: 'Apps, die {name} benutzt',
			titleNameless: 'Apps, die dieser Kontakt benutzt',
			help: 'Dein Kontakt zeigt dir diese Apps, damit deine Apps anbieten können, mit ihnen zusammenzuarbeiten. Nichts verbindet sich von selbst.',
			copy: 'Link kopieren',
			copied: 'Kopiert'
		}
	},
	settings: {
		did: 'DID',
		didHelp: 'Aus deinem Passkey-Tresor abgeleitet: für jeden deiner Passkeys dieselbe',
		peerId: 'PeerId (LibP2P)',
		peerIdHelp: 'Jedes Gerät hat eine eigene Peer-ID, unabhängig von deiner Identität',
		peers: 'Verbundene Peers',
		peersHelp: 'So viele Peers sind gerade mit unserem Peer-to-Peer-Netzwerk verbunden',
		webrtc: 'WebRTC',
		webrtcHelp: 'Direkte Verbindungen zu anderen Browsern. Aus: nur über den Relay.',
		// ein Browser ohne WebRTC, z. B. Firefox mit media.peerconnection.enabled aus (webrtc-support.js)
		webrtcMissing: 'Dieser Browser bietet kein WebRTC an oder hat es abgeschaltet: Andere Browser werden über das Relay erreicht.',
		// the network reads WebRTC only when it starts (NetworkSettings.svelte)
		webrtcAfterReload: 'Gilt nach dem Neuladen.',
		reloadNow: 'Jetzt neu laden',
		webrtcSecureFirst: 'Gilt nach dem Neuladen. Sichere zuerst dein Adressbuch: Bis dahin lebt es nur in diesem Tab, und Neuladen würde es verlieren.',
		// ein eigenes Relay (#228, OwnRelays.svelte, lib/network/own-relays.js)
		ownRelay: {
			title: 'Eigenes Relay',
			help: 'Ein Relay verbindet deine Geräte mit denen deiner Kontakte und bewahrt dein Adressbuch auf, während deine Geräte aus sind. Neben den eingebauten Relays kann deContact eines nutzen, das du selbst betreibst oder jemand, dem du vertraust. Deine Visitenkarte nennt es dann, damit deine anderen Geräte und die Apps deiner Kontakte es auch nutzen.',
			guide: 'So betreibst du ein eigenes Relay (Anleitung auf Englisch)',
			did: 'Ein Relay, das du aufsetzt, muss wissen, für wen es läuft: Es braucht deine DID in seinen Einstellungen.',
			copyDid: 'Meine DID kopieren',
			address: 'Adresse des Relays',
			addressHelp: 'Füge ein, was das Relay ausgibt. Die Adresse beginnt mit /dns4/ oder /ip4/ und endet mit /p2p/ und der Peer-ID des Relays. Mehrere Adressen sind in Ordnung: deContact nimmt die, die ein Browser anwählen kann.',
			add: 'Prüfen und speichern',
			step: {
				dialling: 'Das Relay wird angewählt…',
				asking: 'Das Relay wird gebeten, dein Adressbuch aufzubewahren…'
			},
			saved: 'Gespeichert. deContact wählt dieses Relay ab jetzt zuerst an, und deine Visitenkarte nennt es: Deine anderen Geräte nutzen es auch, und deine Kontakte erreichen dich darüber.',
			waiting: 'noch nicht verbunden',
			remove: 'Entfernen',
			removeOf: 'Relay {id} entfernen',
			full: 'Du kannst höchstens {max} eigene Relays eintragen. Entferne eines, um ein anderes einzutragen.',
			error: {
				empty: 'Trag die Adresse des Relays ein.',
				notAddress: 'Das ist keine Relay-Adresse. Sie beginnt mit /dns4/ oder /ip4/ und endet mit /p2p/ und einer Peer-ID.',
				noPeerId: 'Die Adresse sagt nicht, welches Relay es ist: Am Ende fehlen /p2p/ und die Peer-ID des Relays.',
				notWebSocket: 'Diese Adresse kann ein Browser nicht anwählen. Nimm die mit /tls/ws oder /wss darin.',
				insecure: 'Diese Adresse ist nicht verschlüsselt (/ws). deContact wählt ein Relay nur über eine verschlüsselte an, mit /tls/ws oder /wss darin: Das Relay braucht ein Zertifikat.',
				full: 'Du kannst höchstens {max} eigene Relays eintragen. Entferne eines, um ein anderes einzutragen.',
				notStarted: 'Das Netzwerk ist noch nicht gestartet. Versuch es gleich noch einmal.',
				unreachable: 'Das Relay hat unter dieser Adresse nicht geantwortet.',
				notRelay: 'Unter dieser Adresse antwortet etwas, aber es vermittelt keine Verbindungen.',
				noBooks: 'Das Relay antwortet, bewahrt dein Adressbuch aber nicht auf. Entweder bewahrt es gar keine deContact-Adressbücher auf (es muss mit dem Access Controller von deContact laufen), oder nur die aus dem Kontaktkreis seines Betreibers, und du gehörst nicht dazu.'
			}
		},
		dropFollowers: 'Gefolgte und Follower-DBs löschen',
		dropAddressBook: 'Adress-DB löschen',
		sections: {
			appearance: 'Darstellung',
			security: 'Passkeys und Wiederherstellung',
			circles: 'Kreise',
			apps: 'Verbundene Apps',
			forms: 'Formular-Links',
			network: 'Netzwerk',
			developer: 'Entwicklung'
		},
		sectionsLabel: 'Bereiche der Einstellungen',
		back: 'Alle Einstellungen',
		state: {
			appearance: '{theme} · {accent}',
			theme: {
				system: 'hell oder dunkel wie das Gerät',
				light: 'Hell',
				dark: 'Dunkel'
			},
			security: '{passkeys} · {words}',
			passkeys: { one: '{count} Passkey', other: '{count} Passkeys' },
			words: 'Wiederherstellungswörter eingerichtet',
			noWords: 'keine Wiederherstellungswörter',
			notSecured: 'Noch nicht gesichert: nur in diesem Tab',
			circles: '{circles} · neue Codes: {newCodes}',
			circleCount: { one: '{count} Kreis', other: '{count} Kreise' },
			wholeCard: 'deine ganze Visitenkarte',
			apps: { one: '{count} App verbunden', other: '{count} Apps verbunden' },
			noApps: 'Keine App verbunden',
			forms: '{templates} · {open}',
			formTemplates: { one: '{count} Formularvorlage', other: '{count} Formularvorlagen' },
			openLinks: { one: '{count} Link offen', other: '{count} Links offen' },
			noOpenLinks: 'kein Link offen',
			network: '{peers} · {webrtc}',
			webrtcOn: 'WebRTC an',
			webrtcOff: 'WebRTC aus',
			developer: 'DID, Peer-ID, Datenbanken löschen'
		},
		drop: 'Löschen',
		dropFollowersTitle: 'Die Kopien fremder Adressbücher löschen?',
		dropFollowersText: 'Dieses Gerät vergisst seine Kopien der Adressbücher deiner Kontakte. Deine eigene Visitenkarte und deine Passkeys bleiben.',
		dropAddressBookTitle: 'Dein Adressbuch auf diesem Gerät löschen?',
		dropAddressBookText: 'Dieses Gerät vergisst dein Adressbuch: deine Visitenkarte und deine Kontakte. Was andere Geräte und Relays davon haben, bleibt.'
	},
	notify: {
		contactAdded: 'Im Adressbuch gespeichert.',
		cardChangesWait: 'Deine Änderungen sind noch nicht gespeichert. Sie warten unter „Meine Visitenkarte“ auf dich.',
		cardUpdated: 'Deine Visitenkarte ist aktualisiert. Deine Kontakte bekommen die neue Fassung von selbst.',
		cardUpdatedWithChangesElsewhere: 'Deine Visitenkarte ist aktualisiert. Sie wurde inzwischen woanders geändert, auf einem anderen Gerät oder von der App: Diese Änderungen bleiben auch erhalten.',
		cardChangedTooMany: 'Auf einem anderen Gerät sind inzwischen Visitenkarten dazugekommen. Jetzt sind es mehr als fünf: Entferne die, die du nicht brauchst, und aktualisiere dann.',
		contactUpdated: 'Gespeichert.',
		contactRemoved: '{name} entfernt: Die Person bekommt keine Änderungen mehr von dir.',
		contactRemovedNameless: 'Entfernt: Die Person bekommt keine Änderungen mehr von dir.',
		contactRemovedKept: '{name} entfernt. Deine Visitenkarte bleibt dort.',
		contactRemovedKeptNameless: 'Entfernt. Deine Visitenkarte bleibt dort.',
		sharingStopped: 'Du teilst deine Visitenkarte nicht mehr mit {name}.',
		sharingStoppedNameless: 'Du teilst deine Visitenkarte dort nicht mehr.',
		merged: '{name}: zusammengeführt.',
		mergedNameless: 'Zusammengeführt.',
		contactDeleted: '{name} gelöscht.',
		contactDeletedNameless: 'Gelöscht.',
		invitationCopied: 'Einladungslink kopiert.',
		addressCopied: 'Code kopiert. Die andere Person fügt ihn bei Austausch ein.',
		didCopied: 'Deine DID ist kopiert.',
		cardAddressCopied: 'Adresse kopiert.',
		cardTooLong: 'Nicht gespeichert: Ein Feld ist zu lang. Es ist im Formular markiert.',
		noteSaved: 'Notiz gespeichert.',
		circleChanged: 'Gespeichert. Ab jetzt kommt an, was dieser Kreis zeigt.',
		fontTooLarge: 'Nicht gespeichert: Die Schrift {name} ist zu groß für deine Karte, auch nur mit ihren Buchstaben. Bitte wähle eine andere.',
		fontProblem: 'Nicht gespeichert: Eine Schrift deiner Karte ließ sich nicht verwenden.',
		businessCardChanged: 'Gespeichert. Ab jetzt bekommen sie diese Visitenkarte.',
		circlesSaved: 'Kreise gespeichert. Deine Kontakte bekommen, was ihr Kreis zeigt.',
		cardAppsSaved: 'Gespeichert. Deine Kontakte bekommen die Apps, die ihr Kreis sieht.',
		mainBusinessCard: 'Gespeichert. Wer deine Haupt-Visitenkarte bekam, bekommt ab jetzt diese.',
		requestSent: 'Anfrage gesendet. Die Visitenkarte kommt, sobald die Person antwortet.',
		// der Code von jemandem, den wir haben, noch einmal gescannt oder eingefügt (#263)
		requestKnown: '{name} ist schon in deinen Kontakten. Die Visitenkarte hält sich von selbst aktuell.',
		requestKnownNameless: 'Dieser Kontakt ist schon in deinem Adressbuch. Die Visitenkarte hält sich von selbst aktuell.',
		requestNotDelivered: 'Noch nicht erreicht. Die App versucht es weiter, solange sie offen ist.',
		noDevice: 'Dieser Code nennt kein Gerät. Scanne den QR-Code der Person, die du fragen willst.',
		noContactAddress: 'Das ist kein deContact-Code. Scanne den QR-Code der Person, die du fragen willst.',
		cardWritten: 'Deine Visitenkarte ist unterwegs zu {name}.',
		cardWrittenNameless: 'Deine Visitenkarte ist unterwegs.',
		designsOffered: '{name} hat Visitenkarten-Designs für dich gemacht. Sie warten unter „Meine Visitenkarte“.',
		designsOfferedNameless: 'Ein Kontakt hat Visitenkarten-Designs für dich gemacht. Sie warten unter „Meine Visitenkarte“.',
		requestDeclined: 'Abgelehnt. Die Person bekommt deine Visitenkarte nicht.',
		postAnswers: 'Jemand hat auf deinen Link für einen Post geantwortet. Die Antworten warten unter „Austausch“.',
		openedWithWords: 'Mit deinen Wiederherstellungswörtern geöffnet. Leg in den Einstellungen einen Passkey für dieses Gerät an.',
		passkeyAdded: 'Passkey hinzugefügt. Er öffnet dasselbe Adressbuch.',
		slotRemoved: 'Entfernt: Das öffnet dein Adressbuch nicht mehr.',
		wordsKept: 'Deine Wiederherstellungswörter öffnen jetzt auch dein Adressbuch.',
		secured: 'Dein Adressbuch ist mit einem Passkey gesichert.',
		invitationLink: {
			malformed: 'Eine Anfrage kam mit einem fehlerhaften Einladungslink, darum entscheidest du selbst.',
			notOurs: 'Eine Anfrage kam mit einem Einladungslink, der nicht von dir ist, darum entscheidest du selbst.',
			expired: 'Eine Anfrage kam mit einem abgelaufenen Einladungslink, darum entscheidest du selbst.',
			notIssuedHere: 'Eine Anfrage kam mit einem Einladungslink von einem anderen Gerät, darum entscheidest du selbst.',
			alreadyUsed: 'Eine Anfrage kam mit einem schon benutzten Einladungslink, darum entscheidest du selbst.',
			other: 'Eine Anfrage kam mit einem Einladungslink, der sich nicht verwenden lässt, darum entscheidest du selbst.'
		}
	},
	// eine Visitenkarte als vCard für das Adressbuch des Handys (VCardButton.svelte, lib/card/vcard.js, #146)
	// dieselbe Person unter zwei DIDs zusammenführen (MergeDialog.svelte, duplicates.js)
	merge: {
		title: 'Zusammenführen',
		lead: 'Dieselbe Person unter zwei Identitäten. Welchen Eintrag behalten?',
		seen: 'zuletzt gesehen {value}',
		neverSeen: 'noch nicht gesehen',
		carried: 'Was nur auf dem anderen Eintrag steht, kommt in deine Notiz:',
		nothingCarried: 'Der andere Eintrag sagt nichts, was dieser nicht auch sagt.',
		noteHeader: 'Von der früheren Karte:',
		warning: 'Der andere Eintrag wird entfernt: Seine Identität bekommt keine Änderungen mehr von dir, und deine Visitenkarte verschwindet aus ihrem Adressbuch.',
		confirm: 'Zusammenführen'
	},
	// die temporäre Identität ging an einen anderen Tab dieses Browsers (tab-handover.js)
	designs: {
		title: 'Designs für deine Visitenkarte',
		titleNamed: 'Designs für deine Visitenkarte: {name}',
		from: '{name} hat sie für dich gemacht.',
		fromYou: 'Diese Sammlung ist von dir. So zeigt sie der Link, hier mit deiner eigenen Karte.',
		fromUnknown: 'Jemand, der diesen Link hat, hat sie gemacht. Durch das Ansehen wird nichts von dir geteilt.',
		lead: 'Jedes Design ist mit deiner eigenen Karte gezeigt. Nimm, was dir gefällt; wenn du die Seite schließt, wird nichts übernommen.',
		looking: 'Die Designs werden gesucht…',
		some: '{count} von {of} Designs sind da; die anderen sind noch unterwegs.',
		none: 'Zu diesem Link wurden keine Designs gefunden. Das Gerät, das ihn erstellt hat, ist vielleicht offline und noch kein Relay hat sie: versuch es später noch einmal.',
		incomplete: '{count} von {of} Designs sind angekommen. Öffne den Link später noch einmal für die anderen.',
		badLink: 'Dieser Link ist nicht vollständig. Lass ihn dir noch einmal schicken.',
		noCard: 'Deine Visitenkarte ist noch leer. Füll sie zuerst aus: die Designs werden mit deinen eigenen Angaben gezeigt.',
		fillIn: 'Meine Visitenkarte ausfüllen',
		untitled: 'Design {n}',
		landscape: 'Querformat',
		portrait: 'Hochformat',
		where: 'Verwenden für',
		newCard: 'Eine neue Visitenkarte',
		mainCard: 'Meine Hauptvisitenkarte',
		name: 'Name der neuen Visitenkarte',
		take: 'Dieses Design verwenden',
		// der Dialog nach dem Tippen (DesignChoices.svelte)
		takeTitle: '„{name}“ verwenden',
		takeConfirm: 'Verwenden',
		noRoom: 'Deine Karte hat keinen Platz für eine weitere Visitenkarte: verwende das Design für eine vorhandene, oder entferne zuerst eine.',
		room: 'Deine Karte hat Platz für {count} weitere Visitenkarten.',
		taken: 'Als Visitenkarte „{name}“ hinzugefügt.',
		takenFor: 'Die Visitenkarte „{name}“ hat jetzt dieses Design.',
		takenForMain: 'Deine Hauptvisitenkarte hat jetzt dieses Design.',
		askMain: '„{name}“ zu deiner Hauptvisitenkarte machen? Alle, die deine Hauptkarte bekommen und keine andere für sich gewählt haben, bekommen dann diese.',
		askMainContact: '„{name}“ zu deiner Hauptvisitenkarte machen oder nur {contact} geben? Deine Hauptkarte geht an alle, für die keine andere gewählt ist.',
		makeMain: 'Zur Hauptkarte machen',
		onlyFor: 'Nur für {name}',
		keepOther: 'Als weitere Karte behalten',
		madeMain: '„{name}“ ist jetzt deine Hauptvisitenkarte. Die bisherige bleibt als weitere Visitenkarte.',
		givenTo: '{contact} bekommt ab jetzt „{name}“. Alle anderen behalten deine Hauptkarte.',
		kept: '„{name}“ bleibt eine weitere Visitenkarte. Auf der Seite eines Kontakts wählst du, welche Visitenkarte er oder sie bekommt.',
		answerProblem: 'Das konnte nicht gespeichert werden. Versuch es noch einmal.',
		show: 'Meine Visitenkarten zeigen',
		problem: 'Das Design konnte nicht gespeichert werden.',
		waiting: 'Designs, die jemand für dich gemacht hat, warten auf dich.',
		look: 'Ansehen',
		offered: '{name} hat Visitenkarten-Designs für dich gemacht.',
		offeredNameless: 'Ein Kontakt hat Visitenkarten-Designs für dich gemacht.',
		offeredNamed: '{name} hat Visitenkarten-Designs für dich gemacht: „{set}“.',
		sent: 'Du hast Visitenkarten-Designs für diesen Kontakt gemacht.',
		sentNamed: 'Du hast Visitenkarten-Designs für diesen Kontakt gemacht: „{set}“.',
		withdraw: 'Zurücknehmen',
		sendDesigns: 'Designs schicken',
		share: 'Designs teilen',
		shareTitle: 'Deine Designs teilen',
		shareLead: 'Deine Designs als Sammlung: Wer sie bekommt, sieht jedes Design mit der eigenen Karte und nimmt, was gefällt. Nur die Designs gehen mit, nichts von deiner Karte.',
		noDesigns: 'Du hast noch kein eigenes Design: Eines, das du selbst gemacht hast, importierst du im Design-Tab mit „{where}“. Unten kannst du eines der Designs der App empfehlen.',
		toDesign: 'Zum Design meiner Karte',
		shareLeadApp: 'Die Person bekommt einen Link, sieht jedes Design mit ihrer eigenen Karte und nimmt, was ihr gefällt. Nur die Designs gehen mit, nichts von deiner Karte.',
		appDesigns: 'Eines der Designs der App empfehlen',
		appLead: 'Jedes deContact hat sie: Mit geht nur, welches. Wer eine ältere App hat, sieht ein neues vielleicht nicht.',
		recommend: '„{name}“ empfehlen',
		tooMany: 'In eine Sammlung für eine Person oder einen Link gehen höchstens {count} Designs.',
		tooManyPublic: 'In eine Sammlung gehen höchstens {count} Designs.',
		shareLeadContact: 'Für {name}: die Person sieht jedes Design mit ihrer eigenen Karte und nimmt, was ihr gefällt. Nur die Designs gehen mit, nichts von deiner Karte.',
		to: 'Für',
		toAnybody: 'Alle mit dem Link',
		toAnybodyHelp: 'Du bekommst einen Link, den du selbst weitergibst.',
		toContactHelp: 'Kein Link zum Weitergeben: die Designs erscheinen auf der Visitenkarten-Seite des Kontakts, auf jedem seiner Geräte.',
		toPublic: 'Alle: eine öffentliche Sammlung',
		toPublicHelp: 'Eine Sammlung auf IPFS: Wer ihren Link oder ihre CID hat, sieht die Designs, und sie lässt sich nicht zurücknehmen. Deine Geräte geben sie heraus, solange sie online sind.',
		publish: 'Sammlung veröffentlichen',
		publishing: 'Wird veröffentlicht…',
		setName: 'Name der Sammlung (optional)',
		setNamePlaceholder: 'z. B. Harfenkarten',
		include: '„{name}“ mitgeben',
		designName: 'Name dieses Designs',
		fonts: 'Die Schriften eines Designs gehen mit, beschnitten auf lateinische Buchstaben, Ziffern und Satzzeichen. Ihre Lizenz muss das erlauben.',
		fontsNarrow: 'Eine Schrift ist für alle lateinischen Buchstaben zu groß: nur die Buchstaben deiner eigenen Karte gehen mit. Andere erscheinen in der Systemschrift.',
		create: 'Link erstellen',
		creating: 'Der Link wird erstellt…',
		sendTo: 'An {name} schicken',
		sending: 'Wird geschickt…',
		sentTo: 'Die Designs sind unterwegs zu {name}. Sie erscheinen dort auf der Visitenkarten-Seite.',
		heldFor: 'Ein Relay bewahrt die Designs auf: {name} kann sie ansehen, auch wenn dieses Gerät offline ist.',
		notHeldFor: 'Noch hat kein Relay die Designs übernommen: {name} kann sie ansehen, solange dieses Gerät online ist.',
		tooLarge: 'Eines dieser Designs ist zu groß, um es per Link zu schicken.',
		createProblem: 'Der Link konnte nicht erstellt werden.',
		link: 'Link zu den Designs',
		copy: 'Link kopieren',
		copied: 'Link kopiert',
		send: 'Link teilen',
		shareText: 'Visitenkarten-Designs für dich',
		handing: 'Die Designs werden an ein Relay gegeben…',
		held: 'Ein Relay bewahrt die Designs auf: der Link funktioniert, auch wenn dieses Gerät offline ist.',
		notHeld: 'Noch hat kein Relay die Designs übernommen: der Link funktioniert, solange dieses Gerät online ist.',
		done: 'Fertig'
	},
	// eine Sammlung von Designs auf IPFS (#240)
	collection: {
		// the page Designs (#324): discover, yours, share
		backToCard: 'Zurück zu meiner Visitenkarte',
		backToDesigns: 'Alle Designs',
		designsTitle: 'Designs',
		designsLead: 'Designs für deine Visitenkarte: weitere entdecken, deine eigenen finden und sie weitergeben.',
		discover: 'Entdecken',
		pasteHint: 'Ein Link zu einer Sammlung öffnet sich, wenn du ihn irgendwo auf dieser Seite einfügst.',
		cidDetails: 'Details: eine Sammlung über ihre CID öffnen',
		details: 'Details',
		yours: 'Deine Designs',
		yoursNone: 'Du hast noch keine Sammlung veröffentlicht. Ein eigenes Design kommt mit „Design importieren“ auf eine Visitenkarte.',
		shareTitle: 'Teilen und veröffentlichen',
		shareLead: 'Gib deine Designs einer Person, reiche sie per Link weiter oder veröffentliche sie als Sammlung für alle. Der Dialog fragt, für wen.',
		title: 'Eine Sammlung von Designs',
		titleNamed: 'Designs: {name}',
		cid: 'CID oder Link einer Sammlung',
		notACid: 'Das ist weder die CID einer Sammlung noch ein Link mit einer.',
		open: 'Anzeigen',
		noGateway: 'Die Sammlung kommt von den Relays und Geräten, mit denen deine App verbunden ist, geprüft gegen ihre CID. Kein Webserver wird danach gefragt.',
		mine: 'Deine veröffentlichten Sammlungen',
		publishedAt: 'veröffentlicht am {date}',
		opened: 'Zuletzt geöffnet',
		openedAt: 'zuletzt am {date}',
		forget: '„{name}“ aus der Liste nehmen',
		openedPrivate: 'Diese Liste ist nur für dich: Sie liegt verschlüsselt auf deiner Karte und erscheint auf allen deinen Geräten, aber kein Kontakt bekommt sie.',
		appCollections: 'Die Sammlungen der App',
		christmas: 'Weihnachten: sieben Designs aus sieben Regionen',
		publishTitle: 'Eine eigene Sammlung veröffentlichen',
		publishStep1: 'Importiere deine Designs als SVG-Dateien unter „{where}“ im Design-Tab deiner Visitenkarte, mehrere auf einmal. Sie kommen in „Meine Designs“, deine Visitenkarten bleiben, wie sie sind. Dann öffne „{share}“: Dort stehen alle deine Designs zur Wahl.',
		publishStep2: 'Wähle unter Für „{to}“. Designs anhaken, der Sammlung einen Namen geben, veröffentlichen.',
		publishStep3: 'Du bekommst einen Link und die CID. Schick den Link weiter, per Messenger oder E-Mail: Wer ihn öffnet, sieht jedes Design mit seiner eigenen Karte. Auch die CID öffnet die Sammlung, unter „Details“ auf dieser Seite.',
		publishFinal: 'Eine veröffentlichte Sammlung lässt sich nicht zurücknehmen oder ändern: Eine geänderte ist eine neue Sammlung, mit neuer CID.',
		toImport: 'Design importieren',
		looking: 'Die Sammlung wird gesucht…',
		incomplete: '{count} Designs dieser Sammlung wurden nicht gefunden. Das Gerät, das sie hat, ist vielleicht offline: Versuch es später noch einmal.',
		empty: 'Diese Sammlung hat keine Designs.',
		link: 'Link zur Sammlung',
		cidIs: 'CID: {cid}',
		another: 'Eine andere Sammlung öffnen',
		publishedHeld: 'Deine Geräte geben die Sammlung heraus, solange sie online sind, und alle, die sie angesehen haben, ebenso. Deine Karte nennt sie, darum halten auch die Relays sie, die dein Adressbuch halten, auch wenn deine Geräte offline sind.',
		problem: {
			'not-found': 'Die Sammlung wurde nicht gefunden. Das Gerät, das sie hat, ist vielleicht offline, und kein Relay hält sie: Versuch es später noch einmal.',
			'not-a-collection': 'Diese CID nennt etwas anderes, keine Sammlung von Designs.',
			'too-large': 'Diese Sammlung ist größer, als eine Sammlung sein darf.',
			'not-json': 'Diese CID nennt etwas anderes, keine Sammlung von Designs.',
			cid: 'Das ist nicht die CID einer Sammlung.'
		},
		refused: {
			'too-large': '„{name}“ wird nicht gezeigt: Es ist größer, als ein Design sein darf.',
			'not-a-design': '„{name}“ wird nicht gezeigt: Es ist kein Visitenkarten-Design.',
			'not-json': '„{name}“ wird nicht gezeigt: Es ist kein Visitenkarten-Design.',
			'not-found': '„{name}“ wurde nicht gefunden.',
			cid: '„{name}“ wird nicht gezeigt: Seine Datei ist nicht die, die seine CID nennt.'
		}
	},
	moved: {
		title: 'Die Einladung geht in einem anderen Tab weiter',
		text: 'Du hast den Einladungslink noch einmal geöffnet. Dort geht es mit derselben Identität weiter; diesen Tab kannst du schließen.'
	},
	vcard: {
		save: 'In meine Kontakte übernehmen (vCard)',
		export: 'Als vCard exportieren',
		help: 'Eine Kopie für das Adressbuch deines Handys. Sie aktualisiert sich nicht selbst, deContact schon.',
		// die Karte als Bild und als vCard, über das Teilen-Menü des Handys (VCardButton.svelte)
		share: 'Als Bild und vCard teilen',
		// unter den Knöpfen bei der eigenen Karte
		helpMine: 'Für alle, die deContact nicht haben. Die Kopie aktualisiert sich nicht selbst, deContact schon.',
		note: 'Aus deContact übernommen. Dort immer aktuell: {link}',
		noteNoLink: 'Aus deContact übernommen. Dort ist sie immer aktuell.'
	},
	viewer: {
		open: 'Visitenkarte von {name} bildschirmfüllend zeigen',
		close: 'Schließen',
		languages: 'Sprachen dieser Karte',
		defaultLanguage: 'Wie geschrieben',
		yourCardFor: 'Deine Karte für {name}',
		yourCard: 'Deine Karte',
		// eine Karte mit zwei Seiten und einer Melodie (card-template/builtins.js EXTRAS)
		openMine: 'Deine Visitenkarte bildschirmfüllend zeigen',
		cover: 'Vorderseite der Visitenkarte',
		coverOf: 'Vorderseite der Visitenkarte von {name}',
		turnToCard: 'Karte umdrehen: die Visitenkarte',
		turnToCover: 'Karte umdrehen: die Vorderseite',
		tapToTurn: 'Tippe auf die Karte, um sie umzudrehen',
		playMelody: 'Melodie spielen',
		stopMelody: 'Melodie anhalten',
		// ein Ton und ein Film der Karte, über ihre IPFS-Adresse (card/media.js, #236): erst nach einem Tippen geholt
		playSound: 'Den Ton dieser Karte abspielen ({size})',
		stopSound: 'Den Ton anhalten',
		playFilm: 'Den Film dieser Karte abspielen ({size})',
		closeFilm: 'Den Film schließen',
		film: 'Film der Visitenkarte',
		fetchingSound: 'Der Ton wird geholt … {percent} %',
		fetchingFilm: 'Der Film wird geholt … {percent} %',
		soundNotFound: 'Der Ton ist gerade nicht zu finden: Kein Gerät der Besitzerin oder des Besitzers ist online, und kein Relay bewahrt ihn auf.',
		filmNotFound: 'Der Film ist gerade nicht zu finden: Kein Gerät der Besitzerin oder des Besitzers ist online, und kein Relay bewahrt ihn auf.',
		soundRefused: 'Der Ton wird nicht abgespielt: Die Datei ist nicht, was die Karte sagt.',
		filmRefused: 'Der Film wird nicht abgespielt: Die Datei ist nicht, was die Karte sagt.'
	},
	// die App installieren (InstallApp.svelte, lib/pwa/install.js, #146)
	install: {
		button: 'deContact installieren',
		why: 'Dann erreichen dich die Änderungen deiner Kontakte, auch wenn dieser Tab geschlossen ist.',
		secureFirst: 'Sichere dein Adressbuch zuerst mit einem Passkey. Auf dem iPhone startet die installierte App leer und öffnet sich mit diesem Passkey.',
		// where the installed app shares the browser's storage (Chrome, Android)
		secureFirstHere: 'Sichere dein Adressbuch zuerst mit einem Passkey: Bis dahin lebt es nur in diesem Tab, und die installierte App würde sich ohne es öffnen.',
		wait: 'Dein Adressbuch ist unterwegs zu einem Relay. Die installierte App holt es von dort; installieren kannst du, sobald es angekommen ist.',
		iosAfter: 'Die App auf dem Home-Bildschirm startet leer. Öffne sie mit dem Passkey „{passkey}“: Dein Adressbuch kommt aus dem Netzwerk zurück.',
		iosAfterNameless: 'Die App auf dem Home-Bildschirm startet leer. Öffne sie mit dem Passkey, mit dem du dein Adressbuch gesichert hast: Es kommt aus dem Netzwerk zurück.',
		// Safari ab 26 (install.js iosInstallSteps)
		iosMenu: 'Tippe in Safari auf den Knopf mit drei Punkten oder drei Strichen neben der Adresse und dann auf „Teilen“. Scrolle in der Liste nach unten und tippe auf „Zum Home-Bildschirm“.',
		// Safari vor 26
		iosShare: 'Tippe in Safari in der Leiste auf „Teilen“ (das Quadrat mit dem Pfeil) und dann auf „Zum Home-Bildschirm“.',
		// ein anderer Browser auf iOS, oder keine Safari-Version: beide Wege
		ios: 'Tippe in Safari auf „Teilen“: das Quadrat mit dem Pfeil, oder zuerst auf den Knopf mit drei Strichen oder drei Punkten neben der Adresse und dann auf „Teilen“. Scrolle in der Liste nach unten und tippe auf „Zum Home-Bildschirm“.',
		android: {
			samsung: 'Tippe in Samsung Internet auf das Symbol zum Installieren in der Adressleiste. Fehlt es, öffne das Menü (≡ unten rechts), dann „Seite hinzufügen zu“ und „Startbildschirm“.',
			chrome: 'Öffne in Chrome das Menü (⋮ oben rechts) und tippe auf „App installieren“ oder „Zum Startbildschirm hinzufügen“. Steht dort „App öffnen“, ist deContact schon installiert.',
			firefox: 'Öffne in Firefox das Menü (⋮) und tippe auf „App zum Startbildschirm hinzufügen“ oder „Installieren“.',
			other: 'Öffne das Menü deines Browsers und tippe auf „App installieren“ oder „Zum Startbildschirm hinzufügen“.'
		},
		browser: 'Aus dem eingebauten Browser einer App lässt sich deContact nicht installieren, aus dem Browser deines Telefons schon. Öffne deContact dort und melde dich mit deinem Passkey an.',
		browserSecureFirst: 'Aus dem eingebauten Browser einer App lässt sich deContact nicht installieren, aus dem Browser deines Telefons schon. Sichere dein Adressbuch zuerst mit einem Passkey, öffne deContact dann dort und melde dich damit an.'
	},
	// eine neue Version ist da, während die App läuft (#121, UpdateBanner.svelte)
	update: {
		ready: 'Eine neue Version von deContact ist da.',
		reload: 'Neu laden',
		secureFirst: 'Sichere zuerst dein Adressbuch, dann lade neu: Bis dahin lebt es nur in diesem Tab.',
		secure: 'Mit Passkey sichern',
		busy: 'Passkey wird erstellt…',
		notNow: 'Nicht jetzt'
	},
	photoCrop: {
		title: 'Ausschnitt wählen',
		hint: 'Zum Verschieben das Foto ziehen. Zum Zoomen mit zwei Fingern ziehen, scrollen oder den Regler nutzen; mit der Tastatur verschieben die Pfeiltasten, + und − zoomen.',
		section: 'Ausschnitt des Fotos',
		zoom: 'Zoom',
		opening: 'Foto wird geöffnet…',
		use: 'Foto übernehmen',
		using: 'Foto wird erstellt…'
	}
};
