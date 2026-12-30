// Italian (#89): the same keys as en.js; a key it lacks shows in English. Placeholders like {name}
// are filled in by t().
export default {
	// what search engines and link previews read (seo.js), and the picture of the preview
	// (scripts/brand/og-image.html): the page of each language has its own
	meta: {
		title: 'deContact – si aggiorna da sola · locale · peer-to-peer',
		description:
			'La rubrica locale e peer-to-peer che si aggiorna da sola. Scansiona un codice QR, scambia i biglietti da visita, e i tuoi contatti si tengono aggiornati da soli, senza un server che li possieda.',
		previewDescription: 'Scansiona un codice QR, scambia i biglietti da visita. I tuoi contatti si tengono aggiornati da soli, senza un server che li possieda.',
		imageAlt: 'deContact: due biglietti da visita che vengono scambiati, e le parole: si aggiorna da sola, locale, peer-to-peer.',
		imageLead: 'si aggiorna da sola · locale ·<br />peer-to-peer',
		noscript: 'La rubrica locale e peer-to-peer che si aggiorna da sola. deContact funziona nel tuo browser e ha bisogno di JavaScript.',
		source: 'Codice sorgente e documentazione su GitHub',
		// the page an invitation link leads over (lib/seo.js INVITATION_PAGES): what a messenger shows of it
		invitation: {
			title: 'Hai ricevuto un biglietto da visita',
			description: 'Qualcuno ti ha mandato il suo biglietto da visita con deContact. Apri il link per guardarlo. Se vuoi, manda il tuo in cambio. Senza account e senza installare niente.',
			previewDescription: 'Apri il link per guardarlo. Se vuoi, manda il tuo in cambio. Senza account e senza installare niente.',
			imageAlt: 'deContact: due biglietti da visita che vengono scambiati, e le parole: Hai ricevuto un biglietto da visita.',
			imageLead: 'Hai ricevuto<br />un biglietto da visita'
		}
	},
	// the web app manifest (lib/web-manifest.js): the labels of its screenshots in the install dialog
	manifest: {
		screens: {
			exchange: "Scambio: mostra il tuo codice o scansiona quello dell'altra persona",
			code: "Il tuo codice, e ciò che l'app prepara per mostrarlo",
			contacts: 'I tuoi contatti, che si tengono aggiornati da soli',
			card: 'Il tuo biglietto da visita, come lo vedono i tuoi contatti'
		}
	},
	// what the app says about its build (AppInfo.svelte)
	about: {
		version: 'Versione {version}',
		versionNext: 'Versione {version} → {next}',
		published: 'pubblicata il {date}',
		commit: 'commit {commit}',
		source: 'Codice sorgente su GitHub'
	},
	language: {
		label: 'Lingua',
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
			ask: 'Manca la tua lingua?',
			text: 'Per ora deContact parla inglese, tedesco, spagnolo, francese, hindi, italiano, russo e cinese. Una lingua in più è un file di testi da tradurre, senza programmare. Mandacelo come pull request o per email.',
			guide: 'Come aggiungere una lingua (guida in inglese)',
			mail: "Scrivi un'email",
			subject: 'deContact in una lingua in più'
		}
	},
	// light or dark (#110, ThemeSwitch.svelte): as the system is set, or a choice
	theme: {
		label: 'Tema',
		system: 'Sistema',
		light: 'Chiaro',
		dark: 'Scuro',
		help: 'Sistema: chiaro o scuro, come è impostato questo dispositivo.'
	},
	// the accent colour (#110, AccentSwitch.svelte): the colour of buttons, links and marks
	accent: {
		label: "Colore d'accento",
		blue: 'Blu',
		teal: 'Verde acqua',
		purple: 'Viola',
		help: 'Il colore di pulsanti, link e segni.'
	},
	common: {
		cancel: 'Annulla',
		continue: 'Continua',
		close: 'Chiudi',
		ok: 'OK',
		on: 'Attivo',
		off: 'Non attivo',
		openMenu: 'Apri il menu',
		closeMenu: 'Chiudi il menu'
	},
	header: {
		peers: {
			none: 'Nessuna rete o connessione in corso…',
			seed: 'Nodo seed connesso',
			swarm: 'Sciame connesso',
			count: { one: '({count} peer)', other: '({count} peer)' }
		}
	},
	// which peers, and how they are connected: the header's toggletip and Settings → Network
	// (lib/network/peer-list.js, PeerList.svelte)
	// starting a relay of one's own from the app (RelayStart.svelte, lib/network/relay-start.js)
	relayStart: {
		offer: 'Ora stai usando un relay integrato. Uno tutto tuo appartiene solo a te: collega i tuoi dispositivi e conserva la tua rubrica mentre sono spenti.',
		offerEnter: 'Ora stai usando un relay integrato. Se ne gestisci uno tuo, inserisci il suo indirizzo.',
		start: 'Avvia un relay',
		enter: 'Inserisci un indirizzo',
		running: 'Il tuo relay è attivo',
		notConnected: 'Il tuo relay',
		manage: 'Gestisci',
		started: 'avviato da deContact',
		days: { one: 'I crediti bastano per circa {count} giorno', other: 'I crediti bastano per circa {count} giorni' },
		settingsEnter: 'Ne hai già uno attivo? Inserisci il suo indirizzo qui sotto.',
		dialog: {
			eyebrow: 'Rete',
			title: 'Avvia un relay tutto tuo',
			intro: 'Il tuo nodo relay: una piccola macchina virtuale che prendi in affitto. deContact lo configura e lo inserisce per te.',
			close: 'Chiudi',
			cancel: 'Annulla'
		},
		connect: {
			title: 'Collega il wallet',
			text: 'Il nodo gira su Aleph Cloud e si paga con i crediti Aleph del tuo wallet. È supportato MetaMask.',
			none: "In questo browser non è stato trovato nessun wallet. Sul computer funziona con l'estensione MetaMask, sul telefono nel browser dell'app MetaMask.",
			again: 'Cerca di nuovo',
			connected: '{account} collegato',
			button: 'Collega il wallet',
			connecting: 'Collegamento…'
		},
		costs: {
			title: 'Controlla i costi',
			server: 'Nodo',
			serverSpec: '{vcpus} vCPU · {memory} GB RAM',
			perDay: 'Costi',
			perDayValue: '{credits} crediti al giorno',
			perMonth: 'In 30 giorni',
			sources: {
				ratio: '{credits} crediti valgono 1 dollaro USA',
				ratioLink: 'strumento a riga di comando di Aleph',
				price: "Prezzo all'ora dal",
				priceLink: 'listino prezzi di Aleph',
				rate: 'Euro al tasso di riferimento della BCE del {date}',
				noRate: 'Non è stato possibile leggere il cambio in euro: solo dollari.'
			},
			balance: 'I tuoi crediti',
			balanceValue: '{credits} crediti',
			lasts: 'Bastano per circa',
			lastsValue: { one: '{count} giorno', other: '{count} giorni' },
			end: 'Quando i crediti finiscono, il relay si ferma. La tua rubrica resta sui tuoi dispositivi.',
			short: 'I tuoi crediti non bastano per un giorno intero. Ricaricali su Aleph prima di avviare il relay.',
			loading: 'Lettura dei costi…',
			summary: '{credits} crediti al giorno · bastano per circa {days}',
			back: 'Indietro'
		},
		run: {
			title: 'Avvia',
			parts: {
				server: 'Creazione del nodo',
				relay: 'Avvio del relay',
				dial: 'deContact si collega al relay',
				books: 'Il relay conserva la tua rubrica'
			},
			wait: 'Può volerci qualche minuto. Puoi chiudere la finestra: deContact inserisce il relay appena risponde.',
			closeRunning: 'Chiudi, intanto prosegue',
			done: "D'ora in poi deContact si collega prima a questo relay, e il tuo biglietto da visita lo indica: lo usano anche i tuoi altri dispositivi.",
			view: 'Vedi il relay',
			failed: 'Non è stato possibile avviare il relay.',
			noAnswer: 'La macchina virtuale è stata creata, ma il nodo relay non ha risposto in tempo. Controlla più tardi in Impostazioni → Rete se è attivo.',
			again: 'Riprova'
		}
	},
	peers: {
		title: 'Peer connessi',
		// to Settings → Network, where the address of a relay of one's own is entered
		addRelay: 'Aggiungi un relay',
		none: 'Ancora nessun peer: deContact continua a cercare un relay.',
		offline: 'Questo dispositivo è senza rete: deContact si riconnette appena torna.',
		reconnect: 'Riconnetti',
		reconnecting: 'Connessione…',
		summary: '{peers}: {parts}',
		total: { one: '{count} peer', other: '{count} peer' },
		relays: { one: '{count} relay', other: '{count} relay' },
		noRelay: 'nessun relay',
		browsers: { one: '{count} browser', other: '{count} browser' },
		browsersWays: '{browsers} ({ways})',
		wayCount: '{count} {way}',
		directWay: 'direttamente, {transport}',
		relayed: 'tramite relay',
		directOver: '{transport}, diretto',
		relayedVia: 'tramite il relay {relay} ({transport})',
		relayedOver: 'tramite relay ({transport})',
		also: 'aperti anche: {ways}',
		kind: { relay: 'Relay', browser: 'Browser' },
		version: 'Usa orbitdb-relay {version}',
		transport: {
			webrtc: 'WebRTC',
			webtransport: 'WebTransport',
			wss: 'WebSocket Secure',
			ws: 'WebSocket',
			'webrtc-direct': 'WebRTC Direct',
			quic: 'QUIC',
			tcp: 'TCP',
			other: 'un altro trasporto'
		},
		copy: "Copia l'ID peer completo di {id}",
		copied: 'ID peer copiato',
		copyFailed: 'Copia non riuscita'
	},
	// what the search for relays did: the header's toggletip and Settings → Network
	// (lib/network/relay-search.js, RelaySearch.svelte); error messages come as the browser or
	// libp2p gives them
	relaySearch: {
		title: 'Ricerca dei relay',
		remembered: { one: 'Ricordato da prima: {count} relay', other: 'Ricordati da prima: {count} relay' },
		alephNotAsked: 'Aleph non ancora interpellato',
		alephAsking: 'Richiesta ad Aleph in corso… dalle {time}',
		alephFailed: 'Aleph non raggiungibile ({time}): {error}',
		alephSkipped: 'Nessuna risposta: {error}',
		alephAnswered: 'Aleph ha risposto ({host}, {time}). Registrazioni: {posts}; attuali: {current}; per deContact: {ours}; verifica superata: {trusted}',
		alephFound: { one: 'Preso: {count} relay', other: 'Presi: {count} relay' },
		checkFailed: 'Verifica delle firme non riuscita: {error}',
		clock: "Secondo l'orologio di questo dispositivo, la registrazione più recente ha {hours} h; contano solo quelle delle ultime 24 h. L'orologio è giusto?",
		relay: '{state} ({time})',
		state: {
			unreachable: 'non raggiungibile',
			connected: 'connesso',
			reserved: 'posto riservato',
			refused: 'prenotazione rifiutata',
			'no-hop': 'connesso, ma senza servizio relay',
			closed: 'disconnesso'
		}
	},
	// the four places (#110), at the bottom on a phone, a rail on a desktop
	// the business card or the photo, name and details (CardViewSwitch.svelte, lib/card/card-view.js)
	cardView: {
		label: 'Mostra come',
		card: 'Biglietto da visita',
		profile: 'Foto, nome e dati'
	},
	nav: {
		label: 'Navigazione principale',
		exchange: 'Scambio',
		contacts: 'Contatti',
		card: 'Il mio biglietto da visita',
		settings: 'Impostazioni',
		// said to a screen reader after My business card, where the dot is (MainNav.svelte)
		unsaved: 'modifiche non ancora salvate'
	},
	// the checklist of Show my code (#110, readiness.js)
	readiness: {
		title: 'Preparazione',
		book: 'Rubrica aperta',
		network: 'Rete avviata',
		relay: 'Relay trovato e connesso',
		reachable: "Raggiungibile dall'altro telefono",
		link: 'Link di invito firmato',
		card: 'Il tuo biglietto da visita ha un nome',
		fillCard: 'Compila il mio biglietto da visita',
		ready: 'Pronto per la scansione',
		// the checklist in one line (ReadinessList.svelte): the step under way, how far it is
		count: '{n} di {total}',
		doing: {
			book: 'Apertura della rubrica…',
			network: 'Avvio della rete…',
			relay: 'Ricerca di un relay…',
			reachable: "Preparazione del collegamento per l'altro telefono…",
			link: 'Firma del link di invito…'
		},
		problem: {
			relay: 'Ancora nessun relay trovato',
			reachable: 'Non ancora raggiungibile',
			card: 'Al tuo biglietto da visita serve un nome'
		},
		gettingReady: 'Preparazione del tuo codice…',
		notReachable:
			"Non ancora raggiungibile. L'altra persona può scansionare già ora, e lo scambio si completa appena siete entrambi online (il link vale 24 ore).",
		state: {
			done: 'fatto',
			waiting: 'in corso',
			problem: 'richiede attenzione'
		}
	},
	// circles (#100): which fields of our card a group of contacts sees
	circles: {
		hint: "Ogni contatto può stare in una cerchia, e riceve solo i campi del tuo biglietto da visita che la sua cerchia mostra. Il tuo nome c'è sempre.",
		newCircle: 'Cerchia {n}',
		nameOf: 'Nome della cerchia {n}',
		remove: 'Rimuovi la cerchia {name}',
		add: 'Aggiungi cerchia',
		// removing a circle that has members, or is the one new codes are for
		removeMembers: {
			one: '{count} contatto è in {name}. Scegli dove spostarlo prima di rimuovere la cerchia.',
			other: '{count} contatti sono in {name}. Scegli dove spostarli prima di rimuovere la cerchia.'
		},
		removeDefault: 'I nuovi codici sono per {name}. Saranno per la cerchia che scegli qui.',
		moveTo: 'Sposta in',
		removeConfirm: 'Rimuovi la cerchia',
		matrix: 'Cosa vede ogni cerchia',
		field: 'Campo',
		name: 'Nome',
		photo: 'Foto',
		// the job title goes with the organisation (circles.js cardForCircle)
		organization: 'Organizzazione e qualifica',
		shows: '{circle} vede {field}',
		defaultCircle: 'Un nuovo codice è per',
		defaultCircleHelp: "Chi apre il tuo codice entra in questa cerchia. Nella schermata iniziale puoi sceglierne un'altra, e questo dispositivo se la ricorda.",
		// a business card per circle (circles.js businessCard), when there are other business cards
		businessCards: 'Biglietto da visita per cerchia',
		businessCardsHelp: 'I suoi membri ricevono questo, a meno che tu non ne abbia scelto un altro per loro nella loro pagina.',
		businessCardFor: 'Biglietto da visita per {circle}',
		save: 'Salva le cerchie',
		// how many changes "Save circles" would save, in the bar that stays in view meanwhile
		unsaved: { one: '{count} modifica, non ancora salvata', other: '{count} modifiche, non ancora salvate' },
		// the name is always on the card: its row in place of a checkbox
		always: 'sempre',
		// a phone: one circle at a time (#110)
		sees: '{name} vede',
		rename: 'Rinomina {name}',
		renameDone: 'Fatto',
		removeShort: 'Rimuovi',
		// the start screen: the circle whoever opens the code joins (Exchange.svelte)
		codeFor: 'Per chi è il codice?',
		all: 'Tutto',
		codeShowsAll: 'Il biglietto qui sopra mostra cosa riceve chi apre il codice: tutti i tuoi dati.',
		codeLeavesOut: 'Il biglietto qui sopra mostra cosa riceve chi apre il codice. Non include: {fields}.',
		// the request dialog
		codeForHelp: 'La persona riceve ciò che mostra questa cerchia. Cosa vede ogni cerchia lo trovi nelle Impostazioni.',
		defaults: {
			family: 'Famiglia',
			friends: 'Amici',
			acquaintances: 'Conoscenti',
			business: 'Lavoro'
		},
		// a contact's page
		circleOf: 'Cerchia',
		wholeCard: 'Nessuna cerchia: tutto il tuo biglietto da visita',
		narrower: "{name} conserva ciò che ha già ricevuto. D'ora in poi riceve solo ciò che mostra questa cerchia.",
		narrowerNameless: "Questo contatto conserva ciò che ha già ricevuto. D'ora in poi riceve solo ciò che mostra questa cerchia.",
		// a contact whose circle we no longer have (removed on another device, or our circles unreadable)
		gone: 'Una cerchia che non hai più: solo il tuo nome'
	},
	// the start screen (#110)
	// My card (MyCard.svelte, #110): the card as others see it; before the first save, why
	card: {
		// the heading of My business card while the form is open
		editing: 'Modifica il biglietto da visita',
		whyWhat: 'Questo è il tuo biglietto da visita: quello che le persone ricevono quando vi scambiate i codici.',
		whyWho: 'Possono leggerlo solo le persone con cui lo scambi. È sigillato per ciascuna di loro.',
		whyUpdates: 'Quando cambia qualcosa, ricevono la nuova versione in automatico.',
		later: 'Più tardi',
		asOthersSeeIt: 'Ecco come i tuoi contatti vedono il tuo biglietto da visita.',
		// another business card made the main one (business-cards.js withMainBusinessCard)
		makeMain: 'Usa come biglietto da visita principale',
		makeMainConfirm: "Chi riceve il tuo biglietto da visita principale, e non ne ha un altro scelto apposta, d'ora in poi riceve “{name}”. Il tuo biglietto principale attuale resta come altro biglietto da visita.",
		makeMainYes: 'Usa come principale',
		previousMain: 'Biglietto principale precedente',
		recipients: 'Altre persone con il tuo biglietto da visita',
		recipientsHelp: 'Persone che non sono tra i tuoi contatti: hai condiviso solo il tuo biglietto da visita, oppure hai rimosso il contatto.',
		recipientNameless: 'Qualcuno senza nome ({id})',
		edit: 'Modifica',
		// the photo or the initials on My card, a button (MyCard.svelte)
		addPhoto: 'Aggiungi una foto',
		photoMenu: 'La tua foto: cambiala o rimuovila',
		changePhoto: 'Cambia foto',
		removePhoto: 'Rimuovi foto',
		// the entries of a card (#109, CardEntries.svelte): "Phone · Mobile"
		entryLabel: '{kind} · {label}',
		kinds: {
			phone: 'Telefono',
			email: 'Email',
			address: 'Indirizzo',
			social: 'Profilo'
		},
		labels: {
			mobile: 'Cellulare',
			home: 'Casa',
			work: 'Lavoro',
			private: 'Privato',
			other: 'Altro'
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
			website: 'Sito web',
			other: 'Altro'
		},
		copyAddress: "Copia l'indirizzo",
		// our other business cards on My card (business-cards.js)
		otherCards: 'Altri biglietti da visita: {names}',
		// the card as a picture (BusinessCard.svelte)
		businessCard: 'Biglietto da visita',
		businessCardOf: 'Biglietto da visita di {name}'
	},
	exchange: {
		ready: 'Pronto per lo scambio',
		connecting: 'Connessione…',
		notReachable: 'Non ancora raggiungibile tramite un relay',
		fillCard: 'Compila il tuo biglietto da visita: così le persone ricevono il tuo nome',
		// not "my card": the navigation's link has that name
		fillCardNow: 'Compilalo ora',
		showCode: 'Mostra il mio codice',
		// the business cards, one after the other on the start screen (Exchange.svelte)
		cards: 'I tuoi biglietti da visita',
		previousCard: 'Biglietto da visita precedente',
		nextCard: 'Biglietto da visita successivo',
		cardOf: '{name} · {n} di {total}',
		scan: 'Scansiona un codice',
		// the text of a QR code, copied with a tap on it and sent by its owner (contact-address.js)
		paste: 'Incolla invece un codice copiato',
		pasteLabel: 'Codice copiato',
		pastePlaceholder: 'Inizia con did:key: o https://',
		pasteHelp: 'Ricevi questo testo quando qualcuno tocca il codice QR sotto “Mostra il mio codice” e te lo manda.',
		ask: 'Chiedi'
	},
	home: {
		waiting: 'In attesa del telefono di {name}…',
		waitingNameless: 'In attesa del telefono di chi ti ha invitato…',
		// the other side: somebody opened our code with a two-way exchange (link-outcomes.js)
		given: '{name} ha il tuo biglietto da visita e può mandarti il suo.',
		givenNameless: 'Il tuo biglietto da visita è stato ricevuto. La persona può mandarti il suo.',
		// a link for a post of ours that still works (#298)
		postLink: 'Il tuo link per un post funziona fino al {date}.',
		withdrawPostLink: 'Ritira',
		// how many got our card through it, and the answers that wait for our choice (#298)
		postShared: 'Condiviso tramite il link: {count}',
		postAnswersWaiting: 'Risposte che ti aspettano: {count}',
		postAnswerSwap: '{who} vorrebbe scambiare i biglietti da visita.',
		postAnswerOnlyYours: '{who} vorrebbe il tuo biglietto da visita.',
		postAnswerShare: 'Condividi con {who}',
		postAnswerDecline: 'Rifiuta la risposta di {who}',
		shareWithAll: 'Condividi con tutti',
		postAnswerFailed: 'Per ora non ha funzionato. La risposta resta nella lista: riprova tra un momento.'
	},
	// what became of the code we showed (ExchangeNotices.svelte, link-outcomes.js)
	exchangeDone: {
		given: '{name} ha il tuo biglietto da visita',
		givenNameless: 'Il tuo biglietto da visita è stato ricevuto',
		complete: 'Il biglietto da visita di {name} è nei tuoi contatti',
		completeNameless: 'Il suo biglietto da visita è nei tuoi contatti',
		open: 'Apri il suo biglietto',
		// somebody we had already opened a code of ours (#263)
		again: '{name} ha aperto il tuo invito. Il suo biglietto da visita è già nei tuoi contatti.',
		againNameless: 'Qualcuno dei tuoi contatti ha aperto il tuo invito.',
		// a card arrived under a new identity, with the name or an email of a contact we have (#263, duplicates.js)
		twice: 'Ora {name} è due volte nei tuoi contatti',
		twiceWhy: 'Probabilmente è la stessa persona con una nuova identità, da un browser che non aveva niente di suo. Sul suo biglietto puoi unire i due contatti.'
	},
	// the camera that reads a contact's QR code (QrScanner.svelte, <qr-scanner> of
	// @le-space/libp2p-webrtc-qr)
	scanner: {
		label: 'Scansiona il codice QR di un contatto',
		close: 'Chiudi',
		unsupported: 'Questo browser non può aprire la fotocamera. Incolla invece un codice copiato.',
		insecure: 'La fotocamera è consentita solo su una pagina sicura (https). Incolla invece un codice copiato.',
		denied: "L'accesso alla fotocamera è stato negato. Consentilo nella barra degli indirizzi e premi di nuovo su Scansiona.",
		noDevice: "Nessuna fotocamera ha risposto. Se la sta usando un'altra app, chiudila prima.",
		starting: 'Avvio della fotocamera…',
		looking: 'Cerco un codice… tienilo fermo e fagli occupare circa metà del riquadro.',
		stillLooking: "Sto ancora cercando… {attempts} tentativi. Avvicinati un po' ed evita i riflessi.",
		notContact: 'Questo non è un contatto né un invito di deContact.',
		animated: 'Codice animato: {received} parti su {total}. Continua a tenerlo fermo.',
		animatedUnknown: 'Codice animato. Continua a tenerlo fermo.'
	},
	toast: {
		success: 'Fatto',
		warning: 'Avviso',
		error: 'Errore',
		close: 'Chiudi la notifica'
	},
	contacts: {
		// a contact's page: their business card, or everything else (ContactPage.svelte)
		// the chips above the list (ContactList.svelte): a circle's contacts only
		circles: { label: 'Cerchie', all: 'Tutti', none: 'Senza cerchia', edit: 'Modifica le cerchie' },
		tabs: { label: 'Biglietto e dettagli di {name}', card: 'Biglietto', details: 'Dettagli', cardHint: 'Tocca il biglietto per vederlo a tutto schermo.' },
		search: 'Cerca…',
		searchLabel: 'Cerca nei contatti',
		// the search found nobody (ContactList.svelte); with a circle chosen, a way to all contacts
		noMatch: 'Nessun contatto corrisponde a “{query}”.',
		noMatchInCircle: 'Nessun contatto in {circle} corrisponde a “{query}”.',
		searchAll: 'Cerca in tutti i contatti',
		add: 'Aggiungi contatto',
		back: 'Tutti i contatti',
		// beside the list on a desktop, before a contact is open (#110)
		choose: 'Scegli un contatto a sinistra per vedere il suo biglietto da visita.',
		remove: 'Rimuovi contatto',
		empty: "Ancora nessun contatto. In Scambio, mostra il tuo codice o scansiona quello dell'altra persona.",
		nameless: 'Qualcuno senza nome sul biglietto da visita',
		// a contact's page: the card in words, the technical parts collapsed (#110)
		// my notes on a contact (#109): ours alone
		notes: {
			label: 'Le mie note',
			hint: 'Le vedi solo tu. Non fanno parte del biglietto da visita di {name}.',
			hintNameless: 'Le vedi solo tu. Non fanno parte del biglietto da visita.',
			save: 'Salva la nota'
		},
		details: {
			technical: 'Dettagli tecnici',
			did: 'DID',
			book: 'Rubrica'
		},
		clearSearch: 'Cancella la ricerca',
		removeLead: 'Il contatto esce dalla tua rubrica, e i suoi aggiornamenti non ti arrivano più.',
		removeWithdraw: 'Rimuovi anche il mio biglietto da visita dalla rubrica di {name}',
		removeWithdrawNameless: 'Rimuovi anche il mio biglietto da visita dalla sua rubrica',
		removeWithdrawHelp: "Con la spunta, i tuoi aggiornamenti non arrivano più all'altra persona. Senza spunta, l'altra persona conserva il tuo biglietto da visita, e la trovi in “Il mio biglietto da visita”. In ogni caso, conserva ciò che ha già ricevuto.",
		stopSharing: 'Smetti di condividere',
		stopSharingTitle: 'Smettere di condividere il tuo biglietto da visita con {name}?',
		stopSharingTitleNameless: 'Smettere di condividere il tuo biglietto da visita?',
		stopSharingText: 'Il tuo biglietto da visita esce dalla sua rubrica, e i tuoi aggiornamenti non arrivano più. Ciò che è già stato ricevuto resta lì.',
		stopSharingKept: 'Il contatto resta nella tua rubrica, e i suoi aggiornamenti continuano ad arrivarti.',
		withheld: '{name} non riceve il tuo biglietto da visita.',
		withheldNameless: 'Questo contatto non riceve il tuo biglietto da visita.',
		withheldHelp: 'Per condividerlo di nuovo, scambiatevi ancora una volta i codici.',
		// which of our business cards they get (ContactBusinessCard.svelte, business-cards.js)
		businessCard: {
			label: 'Biglietto da visita che riceve',
			help: 'Predefinito: quello della sua cerchia, altrimenti il tuo biglietto da visita principale. Resta la sua cerchia a decidere quali dati del biglietto vede.',
			// none chosen for them: the one of their circle, else the main one (circles.js businessCardOfContact)
			follow: 'Predefinito ({name})',
			default: 'Il tuo biglietto da visita principale',
			gone: 'Un biglietto da visita che non hai più'
		},
		duplicate: '{name} è due volte nei tuoi contatti.',
		duplicateNameless: 'Questo contatto è qui due volte.',
		merge: 'Unisci…',
		invited: 'richiesta inviata',
		// when they changed their card (their clock) and when it reached this device (ContactPage.svelte)
		// a card made from a form link of ours (lib/forms)
		fromForm: 'Inserito nel modulo “{template}”',
		fromFormLink: 'Inserito tramite il link al modulo “{label}” ({template})',
		// a card a connected app added (lib/apps, `add`)
		fromApp: 'Aggiunto da {app}',
		changedAt: 'Modificato il {time}',
		arrivedAt: 'Arrivato qui il {time}',
		canceled: 'richiesta rifiutata',
		itemRange: {
			one: '{min}–{max} di {total} elemento',
			other: '{min}–{max} di {total} elementi'
		},
		pageRange: {
			one: 'di {total} pagina',
			other: 'di {total} pagine'
		}
	},
	form: {
		photo: 'Foto',
		choosePhoto: 'Scegli una foto',
		removePhoto: 'Rimuovi foto',
		photoProblem: 'Non è stato possibile usare questa immagine.',
		firstName: 'Nome',
		firstNamePlaceholder: 'Inserisci il nome…',
		lastName: 'Cognome',
		lastNamePlaceholder: 'Inserisci il cognome…',
		organization: 'Organizzazione (facoltativo)',
		title: 'Qualifica (facoltativo)',
		// the parts of our own card, each behind a tab (ContactForm.svelte)
		tabs: {
			label: 'Parti del tuo biglietto da visita',
			details: 'Dati',
			design: 'Design',
			cards: 'Altri biglietti'
		},
		// the bar at the lower edge of the form
		preview: 'Anteprima',
		previewOpen: "Mostra l'anteprima a tutto schermo",
		previewHint: 'Ecco come lo vedranno i tuoi contatti.',
		unsaved: 'Non ancora salvato',
		discardTitle: 'Scartare le modifiche?',
		discardText: "Ciò che hai cambiato dall'ultimo salvataggio va perso.",
		discard: 'Scarta le modifiche',
		keepEditing: 'Continua a modificare',
		// the design of a business card (DesignPicker.svelte)
		design: {
			legend: 'Design',
			templates: {
				classic: 'Classico',
				bold: 'Deciso',
				minimal: 'Minimale',
				// two sides and a melody (card-template/builtins.js EXTRAS)
				'christmas-pyramid': 'Piramide di Natale (due lati, melodia)',
				'christmas-nativity': 'Presepe di Natale (due lati, melodia)',
				'christmas-robin': 'Pettirosso di Natale (due lati, melodia)',
				'christmas-pipers': 'Zampognari di Natale (due lati, melodia)',
				'christmas-santons': 'Santon di Provenza (due lati, melodia)',
				'christmas-kings': 'Re Magi (due lati, melodia)',
				'christmas-koliada': 'Koljada: Natale russo (due lati, melodia)'
			},
			own: 'Il tuo design',
			// a design of one's own (card-template/import.js)
			import: 'Importa i tuoi design (SVG)',
			// where designs are, and how one is built: links to the app's repository on GitHub
			where: 'Ancora nessun design? Su GitHub:',
			whereDesigns: 'design da importare',
			whereGuide: 'come crearne uno tuo',
			addPortrait: 'Aggiungi una versione verticale',
			addLandscape: 'Aggiungi una versione orizzontale',
			removeOwn: 'Rimuovi il tuo design',
			// "Meine Designs" (#321): all designs of one's own, kept in the address book
			mineUntitled: 'Il tuo design {n}',
			added: { one: 'Un design è ora in “I miei design”.', other: '{count} design sono ora in “I miei design”.' },
			addedNone: 'Nessun nuovo design.',
			addedKnown: { one: "Uno c'era già.", other: "{count} c'erano già." },
			addedFull: { one: "Per uno non c'era posto: “I miei design” ne contiene al massimo {most}.", other: "Per {count} non c'era posto: “I miei design” ne contiene al massimo {most}." },
			addedUse: 'Tocca un design qui sopra per usarlo.',
			notDesigns: 'Nessun design che deContact possa mostrare: {problems}.',
			notKept: 'Non è stato possibile conservare i design. La tua rubrica è aperta?',
			removeMine: 'Rimuovi da “I miei design”',
			removeMineTitle: 'Rimuovere il design?',
			removeMineText: '“{name}” sparisce da “I miei design”, anche sugli altri tuoi dispositivi. I biglietti da visita che lo usano lo mantengono finché non scegli un altro design.',
			removeMineConfirm: 'Rimuovi',
			removed: '“{name}” non è più in “I miei design”.',
			// the Design tab's last entry: the page Designs (#324)
			allDesigns: 'Tutti i design: scopri, condividi i tuoi',
			more: 'Font, suono e video',
			// after the tiles: the app's collection, where its seasonal designs are all year (#324)
			moreDesigns: 'Altri design',
			problem: 'Questo file non è un design SVG che deContact possa mostrare.',
			bound: 'Testi del tuo design che ora mostrano il tuo biglietto: {count}. Controlla qui sotto cosa mostra ciascun testo.',
			noneBound: 'Scegli qui sotto cosa mostra ciascun testo del tuo design.',
			bindings: 'Cosa mostra ciascun testo del tuo design',
			fixedText: 'Testo fisso',
			fields: {
				fn: 'Nome',
				phone: 'Telefono (il primo)',
				email: 'Email (la prima)',
				address: 'Indirizzo su una riga'
			},
			landscape: 'Orizzontale',
			portrait: 'Verticale',
			turns: 'Ruota con il telefono'
		},
		// the font of a business card (DesignPicker.svelte, lib/fonts)
		font: {
			label: 'Font',
			help: 'Insieme al biglietto viaggiano solo le lettere che mostra.',
			system: 'Il font del telefono',
			elsewhere: '{family} (aggiunto su un altro dispositivo)',
			add: 'Aggiungi un font (TTF o OTF)',
			woff: 'Questo è un file WOFF: scegli il file TTF o OTF di questo font.',
			notAFont: 'Questo file non è un font.',
			problem: 'Non è stato possibile usare questo font.',
			licenceTitle: 'Puoi incorporare questo font?',
			licence: 'Le lettere di {family} che il tuo biglietto mostra viaggiano con il biglietto fino a ogni contatto. Molti font lo consentono: lo fa la SIL Open Font License, come la maggior parte dei Google Fonts; molti font a pagamento no.',
			licenceConfirm: 'La sua licenza mi consente di incorporarlo nel mio biglietto da visita',
			addFont: 'Aggiungi font'
		},
		// a sound and a film of one's own, by IPFS address (card/media.js, #236)
		media: {
			label: 'Suono e video',
			help: "Un suono (MP3, Ogg o M4A, fino a 2 MB) e un video (MP4 o WebM, fino a 10 MB), riprodotti solo quando qualcuno tocca. Sono conservati su questo dispositivo e recuperati tramite il loro indirizzo IPFS, mai da un sito web: chi ha l'indirizzo può recuperarli, quindi di fatto sono pubblici. Senza un relay che li conservi, si riproducono solo mentre un tuo dispositivo è online.",
			addSound: 'Aggiungi un suono',
			addFilm: 'Aggiungi un video',
			sound: 'Suono, {size}',
			film: 'Video, {size}',
			remove: 'Rimuovi',
			notSound: "Questo file non è un suono che l'app riproduce (MP3, Ogg, M4A).",
			notFilm: "Questo file non è un video che l'app riproduce (MP4, WebM).",
			tooLarge: 'Questo file è più grande di {size}.',
			problem: 'Non è stato possibile conservare questo file.',
			notReady: 'La rete non è ancora avviata: riprova tra un momento.'
		},
		// a field in one of the card's other languages (languages.js): "In Arabic"
		inLanguage: 'In {language}',
		// an address in another language, folded below the address (EntriesEditor.svelte)
		addressIn: 'Indirizzo in {language}',
		// a bilingual card (docs/business-card-templates.md, decision 4)
		languages: {
			// the one line the part is folded behind (ContactForm.svelte)
			ask: "Nome e qualifica anche in un'altra lingua o scrittura?",
			legend: "Il tuo biglietto in un'altra lingua o scrittura",
			help: "Per i contatti che leggono un'altra scrittura. Ogni campo lo scrivi tu: deContact non traduce niente. Esempio: Wang Wei, Product manager, aggiunge il cinese e scrive 王伟 e 产品经理. Un contatto con il telefono o il browser impostato in cinese riceve allora quella versione; tutti gli altri ricevono i campi qui sopra. Sul biglietto, chiunque può cambiare lingua. Un campo lasciato vuoto mostra quello qui sopra.",
			default: 'Lingua dei campi qui sopra',
			// under that select: why it is worth choosing
			defaultHelp: "Così un contatto che la legge riceve i campi qui sopra, non l'altra versione.",
			notSet: 'Non impostata',
			another: "Un'altra lingua",
			add: 'Aggiungi lingua',
			// folds the part again while no language was added
			fold: 'Non ora',
			remove: 'Rimuovi {language}'
		},
		// other business cards: one per company or project (business-cards.js)
		businessCards: {
			help: 'Uno per ogni azienda o progetto, con organizzazione, qualifica, foto e contatti di lavoro propri. I tuoi contatti ricevono il biglietto qui sopra, a meno che tu non ne scelga un altro per loro.',
			name: 'Nome di questo biglietto (lo vedi solo tu)',
			namePlaceholder: "es. l'azienda",
			untitled: 'Biglietto da visita {n}',
			add: 'Aggiungi biglietto da visita',
			remove: 'Rimuovi questo biglietto da visita',
			// the list of them, and one of them open
			edit: 'Modifica {name}',
			back: 'Tutti gli altri biglietti da visita',
			// business cards an earlier version of our card had (card/earlier-business-cards.js)
			earlier: {
				title: 'Biglietti da visita precedenti',
				help: 'Il tuo biglietto li aveva prima di essere salvato senza, su questo dispositivo o su un altro. Recuperane uno, poi salva con Aggiorna.',
				untitled: 'Biglietto da visita senza nome',
				savedAt: 'come salvato il {date}',
				restore: 'Recupera',
				full: 'Hai {max} altri biglietti da visita, il massimo possibile. Rimuovine uno per recuperarne un altro.'
			}
		},
		// the entries of #109: each kind with its entries, "Add …" for more
		kinds: {
			phones: 'Telefono',
			emails: 'Email',
			addresses: 'Indirizzo',
			social: 'Social'
		},
		labelOf: {
			phone: 'Etichetta del telefono {n}',
			email: "Etichetta dell'email {n}",
			address: "Etichetta dell'indirizzo {n}"
		},
		networkOf: 'Rete del profilo {n}',
		entryOf: {
			phone: 'Telefono {n}',
			email: 'Email {n}',
			profile: 'Profilo {n}'
		},
		removeEntry: {
			phone: 'Rimuovi il telefono {n}',
			email: "Rimuovi l'email {n}",
			address: "Rimuovi l'indirizzo {n}",
			profile: 'Rimuovi il profilo {n}'
		},
		more: {
			phone: 'Aggiungi telefono',
			email: 'Aggiungi email',
			address: 'Aggiungi indirizzo',
			profile: 'Aggiungi profilo'
		},
		phonePlaceholder: 'Numero di telefono',
		emailPlaceholder: 'nome@example.com',
		// what a handle looks like, as the field's placeholder
		handles: {
			mastodon: '@nome@server.example',
			bluesky: 'nome.bsky.social',
			telegram: '@nome o +39 …',
			whatsapp: '+39 …',
			signal: 'nome.01 o +39 …',
			website: 'https://…',
			other: 'Il tuo nome lì'
		},
		notALink: 'Mostrato come testo: questo non è un nome di profilo {network}.',
		tooLong: 'Al massimo {max} caratteri.',
		street: 'Via',
		streetPlaceholder: 'Inserisci la via…',
		zipCode: 'Codice postale',
		zipCodePlaceholder: 'Inserisci il codice postale…',
		city: 'Città',
		cityPlaceholder: 'Inserisci la città…',
		country: 'Paese',
		countryPlaceholder: 'Scegli un paese…',
		// a country typed as text before it was chosen from a list (card/countries.js): it stays until one is chosen
		countryAsWritten: 'Scritto prima come testo: scegli il paese dalla lista, altrimenti resta così.',
		// the list of countries (CountryPicker.svelte), for a screen reader
		countryList: {
			open: 'Apri la lista dei paesi',
			close: 'Chiudi la lista dei paesi',
			clear: 'Rimuovi il paese',
			cleared: 'Paese rimosso',
			found: { one: '{count} paese trovato', other: '{count} paesi trovati' },
			none: 'Nessun paese trovato'
		},
		update: 'Aggiorna',
		delete: 'Elimina',
		save: 'Salva',
		// asked before Delete (#110): a contact of somebody else is removed, one of ours deleted
		removeTitle: 'Rimuovere {name}?',
		removeTitleNameless: 'Rimuovere questo contatto?',
		removeText: 'Non riceve più i tuoi aggiornamenti, e il tuo biglietto da visita esce dalla sua rubrica.',
		remove: 'Rimuovi',
		deleteTitle: 'Eliminare {name}?',
		deleteTitleNameless: 'Eliminare questo biglietto da visita?',
		deleteText: 'Il biglietto da visita esce dalla tua rubrica.'
	},
	// a form link (lib/forms, docs/form-links.md): the page whoever opens it sees, and Settings → Form links
	formLink: {
		invalid: {
			title: 'Questo link è incompleto',
			text: "Manca una parte del link. Chiedi il link intero a chi te l'ha mandato."
		},
		waiting: 'Ricerca del modulo…',
		waitingWhy: 'Il modulo arriva attraverso la rete da chi ha mandato il link. Può volerci un momento.',
		kept: "Ciò che inserisci viene conservato nella rubrica di {name}, e da nessun'altra parte. Niente resta in questo browser.",
		sending: 'Invio…',
		failed: 'Non è stato possibile inviare i tuoi dati. Controlla la connessione e riprova.',
		optional: '(facoltativo)',
		sent: { title: 'Grazie', text: '{name} riceve i tuoi dati.' },
		used: { title: 'Questo link è già stato usato', text: 'Ogni link funziona una volta sola. Chiedine uno nuovo a {name}.' },
		cancelled: { title: 'Questo link è stato annullato', text: '{name} lo ha annullato. Chiedine uno nuovo.' },
		expired: { title: 'Questo link è scaduto', text: 'Chiedine uno nuovo a {name}.' },
		broken: {
			title: 'Questo modulo non può essere mostrato',
			text: 'Il suo modello non supera la verifica. Chiedi a {name} un nuovo link.'
		},
		// deContact's own template (lib/forms/neutral-template.js): a new text there makes a new template
		template: {
			name: 'Indirizzo',
			title: 'I tuoi dati di contatto',
			intro: '{inviter} ti chiede i tuoi dati di contatto.',
			button: 'Salva'
		},
		// the fields a template may ask for (extensions/contacts.md of UCEP)
		field: {
			name: 'Nome e cognome',
			givenName: 'Nome',
			familyName: 'Cognome',
			organization: 'Organizzazione',
			title: 'Qualifica',
			street: 'Via e numero civico',
			postalCode: 'Codice postale',
			city: 'Città',
			region: 'Provincia o regione',
			country: 'Paese',
			email: 'Email',
			phone: 'Telefono'
		},
		// a value that does not fit the template, by the rule it breaks (lib/forms/form-template.js)
		problem: {
			'value-required': 'Compila questo campo.',
			'value-too-long': 'È troppo lungo.',
			'value-not-an-email': 'Questo non è un indirizzo email.',
			'value-not-a-country': 'Scegli un paese dalla lista.',
			'value-pattern-mismatch': 'Non ha il formato richiesto.',
			'value-control-character': 'Contiene caratteri che non si possono conservare.',
			'value-not-asked': 'Questo non era richiesto.',
			'wrong-type': 'Questo non si può conservare.'
		},
		// a connected app asks for a link from a template not added yet (TemplateQuestion.svelte)
		question: {
			title: '{app} vuole usare un modello di modulo',
			anApp: "Un'app",
			text: 'Chiede link al modulo creati dal modello “{name}”. Il modulo chiede:',
			hint: "Se lo aggiungi, l'app può creare link da questo modello. Puoi rimuoverlo in qualsiasi momento in Impostazioni → Link ai moduli.",
			add: 'Aggiungi il modello',
			decline: 'Rifiuta'
		},
		settings: {
			intro: 'Un link al modulo chiede i dati di contatto a qualcuno che non usa deContact. Ciò che inserisce diventa un contatto nella tua rubrica. Un modello dice quali campi chiede il modulo e che aspetto ha. Ogni link funziona una volta sola, per 14 giorni.',
			notSecured: 'Prima proteggi la tua rubrica con una passkey. Poi potrai creare link al modulo.',
			templates: 'Modelli',
			builtin: 'deContact',
			noTemplates: 'Ancora nessun modello.',
			makeLink: 'Crea un link',
			preview: 'Mostra il modulo',
			hidePreview: 'Nascondi il modulo',
			remove: 'Rimuovi',
			link: 'Link per una persona',
			copy: 'Copia il link',
			copied: 'Copiato',
			cid: 'Aggiungi un modello tramite il suo CID',
			cidHelp: "Un modello è un piccolo file pubblico. Chi l'ha creato ti dà il suo CID.",
			add: 'Aggiungi',
			addFile: 'Aggiungi da un file',
			unreachable: 'In questo momento nessun peer ha questo modello. Riprova più tardi, oppure aggiungilo da un file.',
			notACid: 'Questo non è il CID di un modello di modulo.',
			refused: 'Questo non è un modello di modulo che deContact possa usare ({rule}).',
			addFailed: 'Non è stato possibile aggiungere il modello.',
			links: 'Link',
			noLinks: 'Ancora nessun link.',
			byApp: 'creato da {app}',
			openUntil: 'Aperto fino al {date}',
			used: 'Usato il {date}',
			cancelled: 'Annullato',
			expired: 'Scaduto',
			cancel: 'Annulla il link'
		}
	},
	qr: {
		heading: 'Condividi il tuo contatto',
		// what the code gives, chosen on the start screen: the business card and the circle
		cardFor: '{card} · per {circle}',
		cardForAll: '{card} · tutto',
		change: 'Cambia',
		scan: "Fai scansionare questo codice all'altra persona con la sua fotocamera.",
		scanAsk: "Fai scansionare questo codice all'altra persona con “Scansiona un codice” nella sua app.",
		// a link for a post (#298): shared with many, e.g. on social media
		scanPost: 'Condividi questo link in un post, oppure fai scansionare il codice.',
		// the card waits on the relay, sealed to the code, for whoever opens it (#163)
		summaryBoth:
			'Chiunque abbia questo codice può leggere questo biglietto da visita per 24 ore, anche mentre il tuo telefono è offline. La prima persona può mandarti subito il suo; per chi arriva dopo decidi tu, ogni volta.',
		summaryNow: 'Chiunque abbia questo codice può leggere questo biglietto da visita per 24 ore, anche mentre il tuo telefono è offline.',
		summaryPost:
			'Chiunque abbia questo link può leggere questo biglietto da visita fino al {date}, anche mentre il tuo telefono è offline. Nessuno diventa un tuo contatto senza di te: decidi tu per ogni persona che ti manda il suo. Se riapri questa finestra, mostra lo stesso link.',
		summaryAsk:
			'Solo deContact può scansionare questo codice: la persona ti manda una richiesta, e decidi tu se condividere i tuoi dati di contatto.',
		copyLink: 'Tocca il codice per copiare il link',
		copyLinkHint: "Non siete nella stessa stanza? Tocca il codice per copiare il link, e mandalo con un'app di messaggistica o per email.",
		// the link and the card as a picture, through the phone's share sheet (#213)
		shareLink: 'Tocca il codice per condividere il link',
		shareLinkHint:
			"Non siete nella stessa stanza? Tocca il codice per mandare il link con un'immagine del tuo biglietto, con un'app di messaggistica, per email o sui social. Anche il link viene copiato.",
		// on a computer, under the code: the link and the card as a picture, through the share sheet
		sharePicture: "Condividi con un'immagine del biglietto",
		// the words sent with the link through the share sheet (QRCodeModal.svelte)
		shareMine: 'Ecco il mio biglietto da visita ({name}). Apri il link per guardarlo.',
		shareMineNameless: 'Ecco il mio biglietto da visita. Apri il link per guardarlo.',
		shareBack: 'Se vuoi, mandami il tuo in cambio.',
		// the share sheet did not open for the link with the card's picture: said under the code
		shareFailedCopied: "Il menu di condivisione non si è aperto. Il link è stato copiato: incollalo nella tua app di messaggistica. Parte senza l'immagine del tuo biglietto.",
		shareFailed: "Il menu di condivisione non si è aperto, e non è stato possibile copiare il link. Fai scansionare il codice all'altra persona.",
		copyAddress: "Tocca il codice per copiarlo come testo, ad esempio per un'app di messaggistica",
		mode: 'I tuoi dati di contatto',
		shareNow: 'Condividi subito',
		letThemAsk: 'Lascia che chiedano prima',
		forPost: 'Per un post, a molte persone',
		postFor: 'Il link funziona per',
		postWeek: 'una settimana',
		postMonth: 'un mese',
		twoWay: 'Chiedi anche i suoi dati di contatto',
		twoWayHelp: "Decide l'altra persona se mandare i suoi.",
		// the options, folded into one line that says what is chosen
		options: 'Opzioni',
		optionsNow: 'condividi subito',
		optionsAsk: 'lascia che chiedano prima',
		optionsPost: 'per un post, {duration}',
		optionsTwoWay: 'reciproco'
	},
	// the request dialog (AddressModal.svelte): somebody asks for our card
	request: {
		label: 'Richiesta di contatto',
		wants: '{who} vuole i tuoi dati di contatto.',
		wantsBack: '{who} ha condiviso con te il suo biglietto da visita e chiede il tuo.',
		what: 'Se condividi, riceve il tuo biglietto da visita, e in automatico ogni modifica successiva.',
		whatBack: 'Il suo biglietto da visita è nella tua rubrica. Se condividi il tuo, lo riceve, e in automatico ogni modifica successiva.',
		nameAndCity: '{name} ({city})',
		nameless: 'Qualcuno senza nome sul biglietto da visita',
		shareAndAsk: 'Condividi e chiedi il suo',
		onlyShare: 'Condividi solo il mio',
		shareMine: 'Condividi il mio',
		// a request with a code of ours whose choice is known (AddressModal.svelte askedBack)
		share: 'Condividi',
		codeAskedBack: 'Il tuo codice chiedeva anche il suo: se condividi, può mandarti il suo biglietto da visita.',
		codeOnlyMine: 'Il tuo codice condivide solo il tuo: la persona riceve il tuo biglietto da visita, e il suo non le viene chiesto.',
		decline: 'Rifiuta',
		details: 'Dettagli',
		asked: 'Chiesto il {value}',
		sealed: 'La richiesta è firmata dalla sua rubrica, e solo tu puoi leggerla.',
		usedBefore: 'Il tuo link di invito è già stato usato',
		usedBy: "da {name}: probabilmente la stessa persona in un altro browser o in un'altra scheda.",
		usedByOther: 'da {name}. Questa richiesta è di qualcun altro che ha il link.',
		usedByNameless: "in un altro browser o in un'altra scheda, che non ti ha mandato nessun biglietto da visita.",
		merge: 'Unisci con {name}',
		mergeNameless: "Rimuovi l'altro browser",
		mergeHelp: 'Le tue note e la cerchia passano a questa richiesta, e la voce precedente viene rimossa. Se la persona li usa entrambi, quello precedente non riceve più aggiornamenti da te.',
		circle: 'Cerchia'
	},
	onboarding: {
		shared: 'Sono stati condivisi con te dei dati di contatto',
		added: '{name} è ora nella tua rubrica',
		email: 'Email',
		emailPlaceholder: "Inserisci l'email…",
		firstName: 'Nome',
		firstNamePlaceholder: 'Inserisci il nome…',
		lastName: 'Cognome',
		lastNamePlaceholder: 'Inserisci il cognome…',
		street: 'Via',
		streetPlaceholder: 'Inserisci la via…',
		zipCode: 'Codice postale',
		zipCodePlaceholder: 'Inserisci il codice postale…',
		city: 'Città',
		cityPlaceholder: 'Inserisci la città…',
		country: 'Paese',
		countryPlaceholder: 'Scegli un paese…',
		phone: 'Telefono',
		phonePlaceholder: 'Numero di telefono',
		saveAndShare: 'Salva e condividi con {name}',
		saveAndShareNameless: 'Salva e condividi',
		// until the inviter's card is here: their name is not known yet, and the DID is no name (#110)
		onTheWay: 'Qualcuno ti ha mandato un biglietto da visita. Sta arrivando…',
		// under the card that arrived: who sent it, and the ways on from here
		sent: '{name} ti ha mandato questo biglietto da visita.',
		sentNameless: 'Ti è stato mandato questo biglietto da visita.',
		giveBack: 'Manda in cambio i miei dati di contatto',
		// a link of somebody whose card was here before it was opened (#263, OnBoarding.svelte)
		known: {
			title: 'Hai già {name} tra i tuoi contatti',
			shared: 'Anche {name} ha il tuo biglietto da visita. Entrambi i biglietti si tengono aggiornati da soli.',
			mayGive: 'Se {name} non ha ancora il tuo biglietto da visita, puoi mandarlo ora.',
			open: 'Apri il biglietto di {name}'
		},
		// above the form's first step, where no address book is kept (#263): the way back to one
		usedBefore: 'Hai già usato deContact? Accedi con la tua passkey: i tuoi contatti sono lì, e non devi compilare di nuovo niente.',
		keep: 'Salva nei miei contatti',
		what: {
			ask: "Che cos'è?",
			title: 'Un biglietto da visita che si tiene aggiornato da solo',
			card: 'Questo è il biglietto da visita digitale di {name}. Ora è nella tua rubrica in questo browser: nessun account, e nessun server che possieda i tuoi contatti.',
			cardNameless: 'Questo è un biglietto da visita digitale. Ora è nella tua rubrica in questo browser: nessun account, e nessun server che possieda i tuoi contatti.',
			updates: 'Quando qualcosa sul biglietto cambia, qui si aggiorna da solo.',
			back: 'Se mandi in cambio i tuoi dati di contatto, li riceve solo {name}, e anche lì il tuo biglietto si tiene aggiornato da solo.',
			backNameless: 'Se mandi in cambio i tuoi dati di contatto, li riceve solo la persona che ti ha mandato questo biglietto, e anche lì il tuo biglietto si tiene aggiornato da solo.',
			close: 'Ho capito'
		},
		// under "on its way": how far the request got, so that a long wait says why (#86)
		net: {
			connecting: 'Connessione alla rete…',
			noRelay: 'Ricerca di un relay…',
			asking: { one: "Connesso a {count} relay. Richiesta all'altro telefono in corso…", other: "Connesso a {count} relay. Richiesta all'altro telefono in corso…" },
			delivered: "L'altro telefono ha ricevuto la richiesta. Il suo biglietto sta arrivando attraverso il relay…",
			// a link that expired or lost a part: the inviter answers the request themselves
			asked: "L'altro telefono ha ricevuto la richiesta. Alla persona che ti ha invitato viene chiesto se puoi ricevere il suo biglietto da visita.",
			noAnswerAsked: {
				one: "L'altro telefono non risponde ancora (chiesto {count} volta). deContact deve essere aperto su quel telefono.",
				other: "L'altro telefono non risponde ancora (chiesto {count} volte). deContact deve essere aperto su quel telefono."
			},
			noAnswer: {
				one: "L'altro telefono non risponde ancora (chiesto {count} volta). deContact è aperto su quel telefono, con il codice QR sullo schermo?",
				other: "L'altro telefono non risponde ancora (chiesto {count} volte). deContact è aperto su quel telefono, con il codice QR sullo schermo?"
			}
		},
		// the step it is at, in one line (CardArriving.svelte): words that need no relay; the steps open on a tap
		now: {
			identity: 'Un momento…',
			node: 'Connessione…',
			relay: 'Connessione…',
			request: 'Richiesta del biglietto da visita…',
			card: 'Il biglietto da visita sta arrivando…',
			asked: 'In attesa della risposta…'
		},
		// a link that expired, or lost a part on its way: said instead of "on its way" (onboarding-steps.js)
		link: {
			expired: {
				title: 'Questo link di invito è scaduto',
				text: 'Un link di invito funziona per {hours} ore. Ora viene chiesto alla persona che ti ha invitato se puoi ricevere comunque il suo biglietto da visita: funziona solo mentre ha deContact aperto. Se non arriva niente, chiedile un nuovo link.',
				step: 'Il link di invito è scaduto'
			},
			invalid: {
				title: 'Questo link di invito è incompleto',
				text: 'Una parte del link manca o è stata modificata, come può succedere quando viene copiato o inoltrato. Ora viene chiesto alla persona che ti ha invitato se puoi ricevere comunque il suo biglietto da visita: funziona solo mentre ha deContact aperto. Se non arriva niente, chiedile di nuovo il link.',
				step: 'Il link di invito è incompleto'
			}
		},
		// the person's own card, in steps (OnBoarding.svelte)
		wizard: {
			steps: 'I passaggi del tuo biglietto',
			next: 'Avanti',
			back: 'Indietro',
			enough: 'Basta così: salva',
			meanwhile: 'Può volerci un momento. Intanto puoi compilare il tuo biglietto.',
			fillMine: 'Compila il mio biglietto',
			name: { short: 'Nome', title: 'Chi sei?', lead: "Decidi tutto tu: basta un nome o un'email." },
			contact: { short: 'Contatto', title: 'Come ti si può raggiungere?', lead: "Un telefono, un'app di messaggistica o un profilo, se vuoi." },
			address: { short: 'Indirizzo', title: 'Anche un indirizzo?', lead: 'Per esempio il tuo indirizzo di lavoro. Puoi anche non metterlo.' },
			save: {
				short: 'Fine',
				lead: "Ecco cosa riceve l'altra persona. Puoi cambiarlo in qualsiasi momento, e la modifica arriva da sola.",
				nothingYet: "Sul tuo biglietto non c'è ancora niente: bastano un nome, un'email, un telefono o un profilo."
			}
		},
		// the steps the inviter's card takes, and where it waits after 20 s without one (onboarding-steps.js)
		stall: {
			title: 'I passaggi che compie il biglietto da visita',
			link: 'Il link di invito è valido',
			identity: 'La rubrica su questo dispositivo',
			node: 'Questo dispositivo entra in rete',
			relay: 'Un relay viene raggiunto',
			request: "L'altro telefono riceve la richiesta",
			card: 'Il biglietto da visita arriva',
			since: '(dalle {time})',
			hint: {
				identity: "Se resta fermo qui: ricarica la pagina, oppure apri il link direttamente in Safari o Chrome anziché dentro un'altra app.",
				node: "Se resta fermo qui: ricarica la pagina, oppure apri il link direttamente in Safari o Chrome anziché dentro un'altra app.",
				relay: "I relay si raggiungono come un sito web, sulla porta 443. Se nessuno risponde, prova un'altra rete: Wi-Fi invece dei dati mobili, o viceversa. Su iPhone, Relay privato o “Limita tracking indirizzo IP” possono essere d'ostacolo.",
				request: "La richiesta passa dal relay all'altro telefono. Lì deContact deve essere aperto, con il codice QR sullo schermo.",
				card: "L'altro telefono ha la richiesta e scrive il suo biglietto da visita. Se resta fermo qui: lì deContact deve restare aperto finché il biglietto non è passato."
			}
		},
		inviter: 'La persona che ti ha invitato',
		saving: 'Salvataggio del tuo biglietto da visita…',
		savingAndSharing: 'Salvataggio e invio del tuo biglietto da visita…',
		saveOnly: 'Salva soltanto',
		save: 'Salva',
		problem: 'Non è stato possibile salvare il tuo biglietto da visita. Riprova.',
		// the link opened again after the person chose (OnBoarding.svelte): no form, what was done
		again: {
			title: 'Hai già accettato questo invito',
			shared: '{name} ha il tuo biglietto da visita.',
			sharing: "Il tuo biglietto da visita arriva a {name} appena l'altro telefono risponde.",
			only: "Hai salvato il tuo biglietto da visita senza condividerlo: {name} non ce l'ha.",
			saved: 'Il tuo biglietto da visita è salvato.',
			contacts: 'Vai ai miei contatti',
			change: 'Cambia ciò che riceve {name}'
		},
		// the link taken under another identity, or by somebody it was passed on to (OnBoarding.svelte)
		taken: {
			title: 'Questo invito è già stato accettato',
			you: "Eri tu? Allora {name} ha il tuo biglietto da visita. La tua rubrica è dove l'hai accettato: nel browser del tuo telefono, oppure nell'app sulla schermata Home. Aprila lì, oppure accedi con la tua passkey.",
			youNameless: "Eri tu? Allora il tuo biglietto da visita è già stato mandato. La tua rubrica è dove l'hai accettato: nel browser del tuo telefono, oppure nell'app sulla schermata Home. Aprila lì, oppure accedi con la tua passkey.",
			again: "Non c'è più, oppure era qualcun altro? Allora continua qui: a {name} viene chiesto se condividere.",
			againNameless: "Non c'è più, oppure era qualcun altro? Allora continua qui: alla persona che ti ha invitato viene chiesto se condividere.",
			continue: 'Continua qui'
		},
		// a link for a post that its inviter withdrew (#298)
		withdrawn: {
			title: 'Questo link è stato ritirato',
			text: '{name} ha ritirato questo link. Chiedine uno nuovo a {name}.',
			textNameless: 'La persona che ha condiviso questo link lo ha ritirato. Chiedile un nuovo link.'
		}
	},
	// the terms of use, the privacy policy and the imprint (lib/legal/, LegalPage.svelte, AcceptTerms.svelte)
	legal: {
		back: 'Indietro',
		updated: 'Aggiornato al {date}',
		others: 'Altri testi legali',
		terms: 'Termini di utilizzo',
		privacy: 'Privacy',
		imprint: 'Note legali',
		// the checkbox before an address book starts; the privacy policy is linked, not agreed to
		accept: { before: 'Accetto i ', after: '.', privacyBefore: 'Come deContact tratta i dati: ', privacyAfter: '.' }
	},
	// how anybody checks that this is the published app (VerifyNote.svelte)
	verify: {
		title: "È l'app autentica? Verificalo.",
		text: 'Il codice di questa app è pubblico. Puoi verificare di persona se questo sito fornisce esattamente ciò che ne è stato pubblicato, con pochi passaggi alla portata di tutti.',
		link: 'Come verificarlo',
		forged:
			"Meglio aprire la guida direttamente su GitHub ({repository}): un'app contraffatta potrebbe rimandare da qui ovunque."
	},
	gate: {
		title: 'La tua rubrica che si tiene aggiornata da sola',
		// the start screen says what deContact is, what it is good for, and why it asks for a
		// passkey (#110); the examples are behind "Why is this useful?"
		tagline: 'si aggiorna da sola · locale · peer-to-peer',
		lead: 'Scambi i biglietti da visita con un codice QR, e i tuoi contatti ricevono in automatico ogni modifica.',
		useful: 'Così possono raggiungerti anche dopo un trasloco o un cambio di lavoro.',
		// the four whose address books people know; what the sentence does not say about them is in
		// docs/threat-model.md ("Not stored with Google, Apple, Microsoft or Meta")
		private:
			'I tuoi dati di contatto non sono conservati presso Google, Apple, Microsoft o Meta. Sono crittografati end-to-end: solo tu e i tuoi contatti potete leggerli.',
		why: 'Una passkey apre la tua rubrica: nessun account, nessuna password.',
		usefulTitle: 'Perché è utile?',
		usefulText:
			"È facile perdere i contatti con le persone che incontri a una conferenza, a un corso, all'università o al lavoro: poi traslochi, cambi lavoro, numero di telefono o indirizzo email, oppure lasci un social network. Con deContact ricevono i tuoi nuovi dati in automatico, e tu ricevi i loro.",
		otherWays: 'Altri modi per aprirla',
		legacySeedRemoved:
			'Ora deContact apre la tua identità con una passkey. La frase seed salvata in questo browser è stata rimossa; il suo DID e la sua rubrica non vengono mantenuti.',
		unsupported: 'Questo browser non può usare le passkey.',
		askNewTitle: 'Non abbiamo trovato nessuna rubrica che questa passkey apra',
		askNewText:
			'Se hai creato la tua rubrica deContact con questa passkey in questa schermata, continua: la stessa identità e la stessa rubrica tornano dalla rete. Se invece con questa passkey hai protetto una rubrica dopo un link di invito, non continuare, perché così inizierebbe una rubrica nuova e vuota: forse la sua cassaforte non è ancora arrivata in rete, quindi cerca di nuovo tra un momento. Altrimenti annulla, e apri un link del dispositivo, importa un file della cassaforte o usa le tue parole di recupero.',
		continueWithPasskey: 'Continua con questa passkey',
		lookAgain: 'Cerca di nuovo',
		installedHint:
			"Qui deContact parte vuoto: l'app sulla schermata Home non conserva niente di Safari. Accedi con la passkey con cui hai protetto la tua rubrica, l'ultima che hai creato, e la tua rubrica torna dalla rete.",
		// installed before the address book was secured: there is no passkey to sign in with yet
		installedNotSecured:
			"Non l'hai ancora protetta? Torna in Safari, dove la tua rubrica è ancora aperta, proteggila lì con una passkey, e poi riapri questa app.",
		onboardingHint: 'Crea una passkey per aprire la tua rubrica, poi arrivano i dati di contatto.',
		handedOver:
			'È disponibile una cassaforte da un altro dispositivo: aprila con una delle sue passkey o con le parole di recupero.',
		unlock: 'Sblocca con la passkey',
		anotherPasskey: "Usa un'altra passkey",
		// a passkey of a former passkey domain, or of this address only (passkey-domains.js)
		olderPasskey: 'Usa una passkey di {domain}',
		passkeyName: 'Nome della nuova passkey (facoltativo)',
		passkeyNamePlaceholder: 'es. Portatile',
		create: 'Crea una nuova rubrica',
		signIn: 'Accedi con una passkey esistente',
		restoreWords: 'Ripristina con le parole di recupero',
		wordsLabel: 'Le tue 24 parole di recupero',
		openWithWords: 'Apri con le parole di recupero',
		chooseFile: 'Apri un file della cassaforte da un altro dispositivo',
		opening: 'Apertura della cassaforte…',
		noneCreated:
			'Non è stata creata nessuna rubrica. Apri un link del dispositivo, importa un file della cassaforte o usa le tue parole di recupero.',
		noVault: 'Questo file non contiene una cassaforte di deContact.'
	},
	passkeys: {
		hint: 'Ognuna apre la stessa cassaforte, e con essa la stessa identità e la stessa rubrica.',
		recoveryWords: 'Parole di recupero',
		openedNow: '{label} (in uso in questa sessione)',
		added: 'dal {date}',
		reallyRemove: 'Rimuovi davvero {label}',
		keep: 'Mantieni',
		remove: 'Rimuovi {label}',
		name: 'Nome della nuova passkey (facoltativo)',
		namePlaceholder: 'es. Chiave di sicurezza',
		add: 'Aggiungi una passkey',
		// a passkey that belongs to another domain than the one new passkeys are made for (passkey-domains.js)
		domain: 'di {domain}',
		writeDown:
			"Scrivi queste 24 parole, in quest'ordine, e conservale al sicuro. Vengono mostrate solo ora e non sono salvate da nessuna parte.",
		oldWordsStay:
			'Le tue vecchie parole aprono ancora le copie più vecchie dei dati della tua cassaforte, e con esse la tua identità. Distruggile dopo aver scritto queste.',
		wroteDown: 'Ho scritto le parole',
		keepWords: 'Usa queste parole di recupero',
		replaceWords: 'Sostituisci le parole di recupero',
		setUpWords: 'Imposta le parole di recupero',
		linkDevice: 'Collega un altro dispositivo',
		download: 'Scarica il file della cassaforte',
		linkHint:
			"Apri questo link sull'altro dispositivo, poi sblocca lì con una delle passkey o con le parole di recupero. I dati della cassaforte nel link non contengono nessun segreto.",
		deviceLink: 'Link del dispositivo',
		deviceLinkQr: 'Codice QR del link del dispositivo',
		// whether a relay holds the address book and the vault record (PasskeySettings.svelte)
		onRelay: {
			asking: 'Chiedo ai relay se conservano la tua rubrica e la tua cassaforte…',
			held: 'Un relay conserva la tua rubrica e la tua cassaforte, per ogni passkey e per le parole di recupero: un dispositivo vuoto le trova.',
			notHeld:
				"Al momento nessun relay conserva la tua rubrica e la tua cassaforte, quindi un dispositivo vuoto non le troverebbe con una passkey o con le parole di recupero. Tieni l'app aperta e connessa per un momento, oppure scarica il file della cassaforte.",
			again: 'Chiedi di nuovo ai relay'
		}
	},
	// the passkey after the exchange (#97): a temporary identity until it is secured
	secure: {
		// where the person is after the invitation: the card saved, the passkey, installing (SecureOffer.svelte)
		way: { label: 'I tuoi prossimi passi', saved: 'Biglietto salvato', secure: 'Proteggi con una passkey', install: "Installa l'app" },
		title: {
			one: 'Conservare questo contatto?',
			other: 'Conservare questi contatti?'
		},
		text: 'Proteggi la tua rubrica con una passkey. Fino ad allora vive solo in questa scheda: chiudendola perdi la tua parte dello scambio.',
		button: 'Proteggi con una passkey',
		notNow: 'Non ora',
		busy: 'Creazione della passkey…',
		settingsTitle: 'Non ancora protetta',
		settingsText: 'Questa rubrica vive solo in questa scheda. Proteggila con una passkey per riaprirla più tardi.',
		installTitle: 'Ancora un passo: installa deContact',
		installWhy: "Una volta installata l'app, i tuoi contatti restano su questo telefono, e i loro nuovi indirizzi e numeri ti arrivano da soli, senza un server che li possieda.",
		words: 'Annota le parole di recupero',
		signIn: 'Hai già una passkey di deContact? Accedi',
		// an iPhone: the installed app keeps its address book apart from Safari's
		signInHere: 'Usi già deContact su questo dispositivo? Accedi, e questo biglietto da visita entra nella tua rubrica.',
		signInWithPasskey: 'Accedi con una passkey'
	},
	// recovery words and a second passkey, once the address book has grown (SafeguardsOffer.svelte, safeguards.js)
	safeguards: {
		title: { one: '{count} contatto: mettilo al sicuro', other: '{count} contatti: mettili al sicuro' },
		text: 'Se questa passkey andasse persa, le parole di recupero su carta o una seconda passkey (un altro dispositivo, una chiave di sicurezza) riaprono la tua rubrica.',
		passkey: 'Aggiungi una seconda passkey',
		later: 'Più tardi',
		settings: 'Trovi entrambe anche in Impostazioni → Passkey e recupero.'
	},
	// opened with a passkey of a former passkey domain (PasskeyMove.svelte, passkey-domains.js)
	passkeyMove: {
		text: 'La tua passkey appartiene a {domain}. Creane una anche per {current}: apre la tua rubrica qui e nelle altre app di questo tipo.',
		move: 'Crea la nuova passkey',
		later: 'Più tardi',
		done: "Fatto: d'ora in poi la tua nuova passkey apre la tua rubrica.",
		refused: 'Questo browser non può ancora creare qui quella passkey. La tua passkey continua a funzionare.'
	},
	// an invitation that opened in one instance, for whoever uses another (OpenElsewhere.svelte)
	elsewhere: {
		lead: "Usi un'altra app di questo tipo, e l'accesso qui sopra non trova la tua passkey? Apri l'invito lì:",
		open: 'Apri in {name}'
	},
	// an invitation that opened in an app's own browser (in-app-browser.js)
	inApp: {
		title: 'Questo biglietto da visita si apre meglio in {browser}',
		titleBrowser: 'Questo biglietto da visita si apre meglio nel tuo browser',
		where: 'Sei nel browser integrato di {app}.',
		whereNameless: "Sei nel browser integrato di un'app.",
		// the link is good once without asking: what opens here does not stay, so the hint comes before the card
		why: 'Per conservare il biglietto, apri il link in {browser}: qui di solito le passkey non funzionano, quindi il biglietto non ti resterebbe. E da qui deContact non si può nemmeno installare.',
		whyBrowser: 'Per conservare il biglietto, apri il link nel tuo browser: qui di solito le passkey non funzionano, quindi il biglietto non ti resterebbe. E da qui deContact non si può nemmeno installare.',
		open: 'Apri in {browser}',
		openBrowser: 'Apri nel browser',
		copy: 'Copia il link',
		copied: 'Copiato. Incollalo nella barra degli indirizzi di {browser}.',
		copiedBrowser: 'Copiato. Incollalo nella barra degli indirizzi del tuo browser.',
		copyByHand: 'Qui non è possibile copiare. Seleziona il link e copialo:',
		link: 'Il link di invito',
		menu: 'Oppure usa il menu di questa app (⋯ o la bussola): “Apri nel browser”.',
		continue: 'Continua qui'
	},
	wordsProblem: {
		count: { one: 'È 1 parola; ne servono esattamente 24.', other: 'Sono {count} parole; ne servono esattamente 24.' },
		unknown: 'La parola {position} (“{word}”) non è una parola di recupero.',
		quoted: '“{word}”',
		or: ' o ',
		meant: 'Intendevi {words}?',
		more: { one: 'Anche 1 altra parola non è una parola di recupero.', other: 'Altre {count} parole non sono parole di recupero.' },
		checksum: 'Tutte e 24 sono parole di recupero, ma non combaciano tra loro: probabilmente una è stata copiata male, oppure due sono scambiate.'
	},
	// how many of the 24 words are typed. `one` takes the number too: French counts none as one
	wordsCount: { one: '{count} parola su 24', other: '{count} parole su 24' },
	passkeyProblem: {
		cancelledOrTimedOut: 'La richiesta della passkey è stata annullata o è scaduta.',
		// added on an iPhone or iPad, and on Android (identity/passkeys.js passkeyProblem)
		hintIos: "Se succede di nuovo: controlla in Impostazioni → Password che il Portachiavi iCloud possa conservare le passkey, e apri deContact direttamente in Safari anziché dentro un'altra app.",
		hintAndroid: "Se succede di nuovo: controlla che il telefono abbia un blocco schermo e che il Gestore delle password di Google possa conservare le passkey, e apri deContact direttamente in Chrome anziché dentro un'altra app.",
		alreadyThere: 'Questo dispositivo ha già una passkey per questa rubrica: usala per accedere.',
		cancelled: 'Annullato.',
		noPrf:
			"Questa passkey non può derivare un segreto (nessun supporto PRF). Usa un'altra passkey, un gestore di password o una chiave di sicurezza con PRF.",
		// on an iPhone or iPad instead of noPrf (identity/passkeys.js passkeyProblem)
		noPrfIos:
			'Questa passkey non può derivare un segreto (nessun supporto PRF). Su iPhone o iPad può farlo solo una passkey nel Portachiavi iCloud (iOS 18 o successivo): lì deContact non può usare una chiave di sicurezza come una YubiKey, perché iOS non le inoltra questa richiesta.',
		slotRemoved: 'Questa passkey è stata rimossa dalla rubrica conservata qui.',
		locked: 'Questa chiave non apre la rubrica.',
		slotExists: 'Questa passkey apre già una rubrica qui.',
		slotInUse:
			"Ciò che ha aperto la cassaforte in questa sessione non può essere rimosso o sostituito ora. Apri prima la cassaforte con un'altra passkey.",
		storeUnreadable: "La cassaforte conservata in questo browser non può essere letta; è stata lasciata così com'è.",
		// the words are right, but nothing they open is here, in a file or with a relay (session.js unlockWithWords)
		wordsNoVault:
			'Non è stata trovata nessuna rubrica per queste parole di recupero: non in questo browser, e al momento nessun relay la conserva. Su un dispositivo in cui la tua rubrica è aperta, scarica il file della cassaforte o apri un link del dispositivo (Impostazioni → Passkey e recupero), aprilo qui, e poi inserisci di nuovo le parole. Oppure queste sono parole più vecchie, sostituite nel frattempo.'
	},
	// what <passkey-step-dialog> says before the passkey prompts deContact asks for
	passkeyStep: {
		create: {
			title: 'Ora crea la tua passkey',
			why: 'Il tuo dispositivo crea una passkey per questa app, per esempio con Touch ID o con il tuo PIN.'
		},
		prf: {
			title: 'Ora la chiave per i tuoi dati',
			why: "La tua passkey dà all'app un segreto, e da quello nasce la chiave per i tuoi dati."
		}
	},
	// other apps paired with this address book (lib/apps, docs/connected-apps.md)
	apps: {
		intro: "Le app che colleghi, come un'app di fatturazione, possono cercare in tutti i tuoi contatti, anche familiari e amici, leggere per intero il biglietto di un contatto, aggiungere nuovi contatti, creare link al modulo dai modelli che hai aggiunto, e vedere quali app ti mostrano i tuoi contatti. Raggiungono la tua rubrica solo mentre deContact è aperto su questo dispositivo, e solo dopo che hai confermato chi le usa.",
		notSecured: 'Prima proteggi la tua rubrica con una passkey. Poi potrai collegare le app.',
		connectWithLink: 'Collega con un link',
		connectWithCode: 'Collega con un codice',
		link: {
			title: "Un link per un'app",
			help: "Apri il link nell'app, oppure scansiona il codice con l'app. Poi scrivi qui le sei cifre che l'app mostra.",
			label: "Link per l'app",
			qr: "Codice QR del link per l'app",
			until: 'Funziona una volta sola, fino alle {time}.',
			copy: 'Copia il link',
			copied: 'Copiato',
			close: 'Chiudi'
		},
		window: {
			title: 'Le app possono chiedere per due minuti',
			help: "Nell'app, aggiungi questa rubrica con l'indirizzo qui sotto e collega. Poi scrivi qui le sei cifre che l'app mostra.",
			address: 'Indirizzo di questa rubrica',
			until: 'Aperto fino alle {time}.',
			close: 'Chiudi ora'
		},
		list: 'App collegate',
		none: 'Ancora nessuna app collegata.',
		usedBy: 'Usata da {who}',
		you: 'te',
		connected: 'Collegata il {date}',
		lastUsed: 'Ultimo uso il {date}',
		neverUsed: 'Non ancora usata',
		disconnect: 'Scollega',
		scopes: {
			'contacts:card:search': 'Cercare in tutti i tuoi contatti per nome, organizzazione o città',
			'contacts:card:read': 'Leggere per intero il biglietto di un contatto',
			'contacts:card:create': 'Aggiungere nuovi contatti alla tua rubrica, contrassegnati con il suo nome, anche mentre è chiusa (attendono sigillati su un relay); mai modificarne o rimuoverne uno',
			'contacts:form-link:create': 'Creare link al modulo dai modelli che hai aggiunto, con cui qualcuno aggiunge il suo biglietto alla tua rubrica',
			'contacts:app:read': 'Vedere quali app ti mostrano i tuoi contatti, con i nomi dei tuoi contatti'
		},
		request: {
			title: '{app} vuole collegarsi',
			who: 'Usata da {who}',
			device: 'Dispositivo {peer}',
			asks: 'Chiede di (togli la spunta a ciò che non deve fare):',
			noScope: 'Lascia almeno una spunta, oppure rifiuta.',
			code: "Codice che l'app mostra",
			codeHelp: "Sei cifre. Collega solo se sono quelle che l'app mostra.",
			wrongCode: "Questo non è il codice che l'app mostra. Guarda di nuovo, oppure rifiuta.",
			connect: 'Collega',
			decline: 'Rifiuta'
		}
	},
	// the apps we show on our card, and those a contact shows us (#341, lib/card/card-apps.js)
	cardApps: {
		title: 'App sul tuo biglietto da visita',
		intro: "Mostra ai tuoi contatti quali app usi, come un'app di fatturazione. Le loro app possono così proporre di lavorare con le tue. Nessuno vede un'app finché non spunti chi la vede.",
		online: "Chi vede qui un'app può anche scoprire se in quel momento è aperta.",
		none: 'Ancora nessuna app sul tuo biglietto da visita.',
		offers: 'Offre: {extensions}',
		shownTo: 'Chi vede {name}',
		noCircle: 'Contatti senza cerchia',
		remove: 'Rimuovi',
		removeNamed: 'Rimuovi {name}',
		add: {
			title: "Aggiungi un'app",
			help: "Nell'app cerca il link per condividerla (spesso sotto “Condividi” o “Collega”), copialo e incollalo qui. Il link dice dove si trova l'app e che cosa offre. Non contiene alcun segreto.",
			link: "Link dell'app",
			label: 'Nome che vedono i tuoi contatti',
			labelPlaceholder: 'Fatture',
			button: 'Aggiungi'
		},
		problem: {
			invitation: "Questo è un invito a collegarsi. Chi legge il tuo biglietto potrebbe usarlo per collegarsi. Incolla invece il link che l'app mostra per la condivisione.",
			link: "Questo non è il link di un'app. Un link così inizia con web+ucep:peer, oppure è un indirizzo web che ne contiene uno.",
			extension: "Questo link non dice che cosa offre l'app. Copia il link che l'app mostra per la condivisione.",
			label: "Dai all'app un nome da 1 a 60 caratteri.",
			known: "Quest'app è già sul tuo biglietto da visita.",
			full: 'Il tuo biglietto da visita contiene al massimo 8 app. Rimuovine prima una.',
			save: 'Non è stato possibile salvare. Riprova.'
		},
		theirs: {
			title: 'App che {name} usa',
			titleNameless: 'App che questo contatto usa',
			help: 'Il tuo contatto ti mostra queste app perché le tue app possano proporre di lavorare con loro. Niente si collega da solo.',
			copy: 'Copia il link',
			copied: 'Copiato'
		}
	},
	settings: {
		did: 'DID',
		didHelp: 'Derivato dalla cassaforte delle tue passkey: lo stesso per ognuna delle tue passkey',
		peerId: 'PeerId (LibP2P)',
		peerIdHelp: 'Ogni dispositivo ha un ID peer unico, indipendente dalla tua identità',
		peers: 'Peer connessi',
		peersHelp: 'Il numero di peer connessi nella nostra rete peer-to-peer',
		webrtc: 'WebRTC',
		webrtcHelp: 'Connessioni dirette con altri browser. Non attivo: solo tramite il relay.',
		// a browser without WebRTC, e.g. Firefox with media.peerconnection.enabled off (webrtc-support.js)
		webrtcMissing: 'Questo browser non offre WebRTC, oppure lo ha disattivato: gli altri browser si raggiungono tramite il relay.',
		// the network reads WebRTC only when it starts (NetworkSettings.svelte)
		webrtcAfterReload: 'Vale dopo aver ricaricato la pagina.',
		reloadNow: 'Ricarica ora',
		webrtcSecureFirst: 'Vale dopo aver ricaricato la pagina. Prima proteggi la tua rubrica: fino ad allora vive solo in questa scheda, e ricaricando la perderesti.',
		// a relay of the person's own (#228, OwnRelays.svelte, lib/network/own-relays.js)
		ownRelay: {
			title: 'Il tuo relay',
			help: 'Un relay collega i tuoi dispositivi con quelli dei tuoi contatti e conserva la tua rubrica mentre i tuoi dispositivi sono spenti. Oltre ai relay integrati, deContact può usarne uno gestito da te, o da qualcuno di cui ti fidi. Il tuo biglietto da visita allora lo indica, così lo usano anche i tuoi altri dispositivi e le app dei tuoi contatti.',
			guide: 'Come gestire un relay tutto tuo',
			// the guide's first step: the relay's RELAY_OWNER_DIDS
			did: 'A un relay che configuri va detto per chi lavora: nelle sue impostazioni serve il tuo DID.',
			copyDid: 'Copia il mio DID',
			address: "L'indirizzo del relay",
			addressHelp: "Incolla ciò che il relay stampa. Inizia con /dns4/ o /ip4/ e finisce con /p2p/ e l'ID peer del relay. Vanno bene anche più indirizzi: deContact prende quelli a cui un browser può collegarsi.",
			add: 'Controlla e salva',
			step: {
				dialling: 'Collegamento al relay…',
				asking: 'Chiedo al relay di conservare la tua rubrica…'
			},
			saved: "Salvato. D'ora in poi deContact si collega prima a questo relay, e il tuo biglietto da visita lo indica: lo usano anche i tuoi altri dispositivi, e i tuoi contatti ti raggiungono attraverso questo relay.",
			waiting: 'non ancora connesso',
			remove: 'Rimuovi',
			removeOf: 'Rimuovi il relay {id}',
			full: 'Puoi tenere al massimo {max} relay tuoi. Rimuovine uno per inserirne un altro.',
			error: {
				empty: "Inserisci l'indirizzo del relay.",
				notAddress: 'Questo non è un indirizzo di relay. Un indirizzo inizia con /dns4/ o /ip4/ e finisce con /p2p/ e un ID peer.',
				noPeerId: "L'indirizzo non dice di quale relay si tratta: alla fine mancano /p2p/ e l'ID peer del relay.",
				notWebSocket: 'Un browser non può collegarsi a questo indirizzo. Prendi quello che contiene /tls/ws o /wss.',
				insecure: 'Questo indirizzo non è crittografato (/ws). deContact si collega a un relay solo a un indirizzo crittografato, che contiene /tls/ws o /wss: al relay serve un certificato.',
				full: 'Puoi tenere al massimo {max} relay tuoi. Rimuovine uno per inserirne un altro.',
				notStarted: 'La rete non è ancora avviata. Riprova tra un momento.',
				unreachable: 'Il relay non ha risposto a questo indirizzo.',
				notRelay: 'A questo indirizzo qualcosa risponde, ma non inoltra connessioni.',
				noBooks: 'Il relay risponde, ma non conserva la tua rubrica. O non conserva nessuna rubrica deContact (deve funzionare con il controllo degli accessi di deContact), oppure solo quelle della cerchia di contatti del suo gestore, e tu non ne fai parte.'
			}
		},
		dropFollowers: 'Elimina i DB dei seguiti e dei follower',
		dropAddressBook: 'Elimina il DB della rubrica',
		// the sections of Settings, each a page of its own (#110)
		sections: {
			appearance: 'Aspetto',
			security: 'Passkey e recupero',
			circles: 'Cerchie',
			apps: 'App collegate',
			forms: 'Link ai moduli',
			network: 'Rete',
			// what only a developer needs
			developer: 'Sviluppo'
		},
		sectionsLabel: 'Sezioni delle Impostazioni',
		// back to the list, where it is not beside the section
		back: 'Tutte le impostazioni',
		// the line under each section in the list: where it stands
		state: {
			appearance: '{theme} · {accent}',
			theme: {
				system: 'chiaro o scuro come il dispositivo',
				light: 'Chiaro',
				dark: 'Scuro'
			},
			security: '{passkeys} · {words}',
			passkeys: { one: '{count} passkey', other: '{count} passkey' },
			words: 'parole di recupero impostate',
			noWords: 'nessuna parola di recupero',
			notSecured: 'Non ancora protetta: solo questa scheda',
			circles: '{circles} · nuovi codici: {newCodes}',
			circleCount: { one: '{count} cerchia', other: '{count} cerchie' },
			wholeCard: 'tutto il tuo biglietto',
			apps: { one: '{count} app collegata', other: '{count} app collegate' },
			noApps: 'Nessuna app collegata',
			forms: '{templates} · {open}',
			formTemplates: { one: '{count} modello di modulo', other: '{count} modelli di modulo' },
			openLinks: { one: '{count} link aperto', other: '{count} link aperti' },
			noOpenLinks: 'nessun link aperto',
			network: '{peers} · {webrtc}',
			webrtcOn: 'WebRTC attivo',
			webrtcOff: 'WebRTC non attivo',
			developer: 'DID, ID peer, eliminazione dei database'
		},
		drop: 'Elimina',
		dropFollowersTitle: 'Eliminare le copie delle altre rubriche?',
		dropFollowersText: 'Questo dispositivo dimentica le sue copie delle rubriche dei tuoi contatti. Il tuo biglietto da visita e le tue passkey restano.',
		dropAddressBookTitle: 'Eliminare la tua rubrica su questo dispositivo?',
		dropAddressBookText: 'Questo dispositivo dimentica la tua rubrica: il tuo biglietto da visita e i tuoi contatti. Ciò che ne conservano altri dispositivi e i relay resta.'
	},
	// the toasts: sentences, without hashes, DIDs or command names (those go to the console, #110)
	notify: {
		contactAdded: 'Salvato nella tua rubrica.',
		// another place was opened while the card form had changes (operations.js leaveMyCard)
		cardChangesWait: 'Le tue modifiche non sono ancora salvate. Ti aspettano in “Il mio biglietto da visita”.',
		cardUpdated: 'Il tuo biglietto da visita è aggiornato. I tuoi contatti ricevono la nuova versione in automatico.',
		cardUpdatedWithChangesElsewhere: "Il tuo biglietto da visita è aggiornato. Nel frattempo era cambiato altrove, su un altro dispositivo o tramite l'app: anche quelle modifiche sono state mantenute.",
		cardChangedTooMany: 'Nel frattempo sono stati aggiunti biglietti da visita su un altro dispositivo. Ora sono più di cinque: rimuovi quelli che non ti servono, poi aggiorna.',
		contactUpdated: 'Salvato.',
		contactRemoved: 'Hai rimosso {name}: non riceve più i tuoi aggiornamenti.',
		contactRemovedNameless: 'Contatto rimosso: non riceve più i tuoi aggiornamenti.',
		contactRemovedKept: 'Hai rimosso {name}. Conserva il tuo biglietto da visita.',
		contactRemovedKeptNameless: 'Contatto rimosso. Conserva il tuo biglietto da visita.',
		sharingStopped: 'Non condividi più il tuo biglietto da visita con {name}.',
		sharingStoppedNameless: 'Non condividi più il tuo biglietto da visita con questo contatto.',
		merged: 'Contatti uniti: {name}.',
		mergedNameless: 'Contatti uniti.',
		contactDeleted: 'Hai eliminato {name}.',
		contactDeletedNameless: 'Eliminato.',
		invitationCopied: 'Link di invito copiato.',
		addressCopied: "Codice copiato. L'altra persona lo incolla in Scambio.",
		didCopied: 'Il tuo DID è stato copiato.',
		cardAddressCopied: 'Indirizzo copiato.',
		cardTooLong: 'Non salvato: un campo è troppo lungo. È segnato nel modulo.',
		noteSaved: 'Nota salvata.',
		circleChanged: 'Salvato. Il contatto riceve ciò che mostra questa cerchia.',
		fontTooLarge: 'Non salvato: il font {name} è troppo grande per il tuo biglietto, anche con le sole lettere che usa. Scegline un altro.',
		fontProblem: 'Non salvato: non è stato possibile usare un font del tuo biglietto.',
		businessCardChanged: "Salvato. D'ora in poi il contatto riceve questo biglietto da visita.",
		circlesSaved: 'Cerchie salvate. I tuoi contatti ricevono ciò che mostra la loro cerchia.',
		cardAppsSaved: 'Salvato. I tuoi contatti ricevono le app che la loro cerchia vede.',
		mainBusinessCard: "Salvato. Chi riceveva il tuo biglietto da visita principale d'ora in poi riceve questo.",
		requestSent: 'Richiesta inviata. Il suo biglietto da visita arriva appena risponde.',
		// the code of somebody we have, scanned or pasted again (#263)
		requestKnown: '{name} è già nei tuoi contatti. Il suo biglietto da visita si tiene aggiornato da solo.',
		requestKnownNameless: 'Questo contatto è già nella tua rubrica. Il suo biglietto da visita si tiene aggiornato da solo.',
		requestNotDelivered: "Non ancora raggiunto. L'app continua a provare finché resta aperta.",
		noDevice: 'Questo codice non indica nessun dispositivo. Scansiona il codice QR della persona a cui vuoi chiedere.',
		noContactAddress: 'Questo non è un codice deContact. Scansiona il codice QR della persona a cui vuoi chiedere.',
		cardWritten: 'Il tuo biglietto da visita è in viaggio verso {name}.',
		cardWrittenNameless: 'Il tuo biglietto da visita è in viaggio.',
		designsOffered: '{name} ha creato per te dei design per biglietti da visita. Ti aspettano in “Il mio biglietto da visita”.',
		designsOfferedNameless: 'Un contatto ha creato per te dei design per biglietti da visita. Ti aspettano in “Il mio biglietto da visita”.',
		requestDeclined: 'Richiesta rifiutata. La persona non riceve il tuo biglietto da visita.',
		postAnswers: 'Qualcuno ha risposto al tuo link per un post. Le risposte ti aspettano in Scambio.',
		openedWithWords: 'Rubrica aperta con le tue parole di recupero. Aggiungi una passkey per questo dispositivo nelle Impostazioni.',
		passkeyAdded: 'Passkey aggiunta. Apre la stessa rubrica.',
		slotRemoved: 'Fatto: non apre più la tua rubrica.',
		wordsKept: 'Ora anche le tue parole di recupero aprono la tua rubrica.',
		secured: 'La tua rubrica è protetta con una passkey.',
		// a request came with an invitation link that is not good: the dialog asks instead
		invitationLink: {
			malformed: 'È arrivata una richiesta con un link di invito danneggiato, quindi decidi tu.',
			notOurs: 'È arrivata una richiesta con un link di invito che non è tuo, quindi decidi tu.',
			expired: 'È arrivata una richiesta con un link di invito scaduto, quindi decidi tu.',
			notIssuedHere: 'È arrivata una richiesta con un link di invito di un altro dispositivo, quindi decidi tu.',
			alreadyUsed: 'È arrivata una richiesta con un link di invito già usato, quindi decidi tu.',
			other: 'È arrivata una richiesta con un link di invito che non si può usare, quindi decidi tu.'
		}
	},
	// a card as a vCard for the phone's own address book (VCardButton.svelte, lib/card/vcard.js, #146)
	merge: {
		title: 'Unisci',
		lead: 'Una persona con due identità. Quale voce resta?',
		seen: 'ultima attività: {value}',
		neverSeen: 'nessuna attività finora',
		carried: "Ciò che dice solo l'altra voce finisce nella tua nota:",
		nothingCarried: "L'altra voce non dice niente che questa non dica già.",
		noteHeader: 'Dal biglietto precedente:',
		warning: "L'altra voce viene rimossa: la sua identità non riceve più aggiornamenti da te, e il tuo biglietto da visita esce dalla sua rubrica.",
		confirm: 'Unisci'
	},
	// a set of business card designs handed over by a link (#215, card/design-set.js)
	designs: {
		// the receiver (DesignSet.svelte)
		title: 'Design per il tuo biglietto da visita',
		titleNamed: 'Design per il tuo biglietto da visita: {name}',
		from: '{name} li ha creati per te.',
		fromYou: "Questa raccolta l'hai creata tu. Ecco cosa mostra il link, qui con il tuo biglietto.",
		fromUnknown: 'Li ha creati qualcuno che ha questo link. Guardandoli non condividi niente di tuo.',
		lead: 'Ogni design è mostrato con il tuo biglietto. Prendi quello che ti piace; chiudendo questa pagina non prendi niente.',
		looking: 'Ricerca dei design…',
		some: 'Design arrivati: {count} su {of}; gli altri stanno ancora arrivando.',
		none: "Per questo link non è stato trovato nessun design. Forse il dispositivo che l'ha creato è offline e nessun relay li ha ancora: riprova più tardi.",
		incomplete: 'Design arrivati: {count} su {of}. Riapri il link più tardi per gli altri.',
		badLink: 'Questo link non è completo. Chiedilo di nuovo.',
		noCard: 'Il tuo biglietto da visita è ancora vuoto. Prima compilalo: i design vengono mostrati con i tuoi dati.',
		fillIn: 'Compila il mio biglietto da visita',
		untitled: 'Design {n}',
		landscape: 'Orizzontale',
		portrait: 'Verticale',
		where: 'Usalo per',
		newCard: 'Un nuovo biglietto da visita',
		mainCard: 'Il mio biglietto da visita principale',
		name: 'Nome del nuovo biglietto da visita',
		take: 'Usa questo design',
		// the dialog after the tap (DesignChoices.svelte)
		takeTitle: 'Usa “{name}”',
		takeConfirm: 'Usalo',
		noRoom: "Non c'è posto per un altro biglietto da visita: usa il design per uno che hai già, oppure rimuovine prima uno.",
		room: 'Biglietti da visita che puoi ancora aggiungere: {count}.',
		taken: 'Aggiunto come biglietto da visita “{name}”.',
		takenFor: 'Ora il biglietto da visita “{name}” ha questo design.',
		takenForMain: 'Ora il tuo biglietto da visita principale ha questo design.',
		// asked at once when a design became a new business card (DesignChoices.svelte)
		askMain: "Usare “{name}” come biglietto da visita principale? Chi riceve il tuo biglietto principale, e non ne ha un altro scelto apposta, d'ora in poi riceve questo.",
		askMainContact: 'Usare “{name}” come biglietto da visita principale, oppure darlo solo a {contact}? Il tuo biglietto principale va a tutti quelli che non ne hanno un altro scelto apposta.',
		makeMain: 'Usalo come principale',
		onlyFor: 'Solo per {name}',
		keepOther: 'Tienilo come altro biglietto',
		madeMain: 'Ora “{name}” è il tuo biglietto da visita principale. Quello precedente resta come altro biglietto da visita.',
		givenTo: "D'ora in poi {contact} riceve “{name}”. Tutti gli altri mantengono il tuo biglietto principale.",
		kept: '“{name}” resta un altro biglietto da visita. Nella pagina di un contatto scegli quale biglietto da visita riceve.',
		answerProblem: 'Non è stato possibile salvare. Riprova.',
		show: 'Mostra i miei biglietti da visita',
		problem: 'Non è stato possibile salvare il design.',
		// on My business card, once it is saved (MyCard.svelte)
		waiting: 'Ti aspettano dei design che qualcuno ha creato per te.',
		look: 'Guardali',
		// designs a contact made for us (MyCard.svelte, ContactPage.svelte, card/design-offer.js)
		offered: '{name} ha creato per te dei design per biglietti da visita.',
		offeredNameless: 'Un contatto ha creato per te dei design per biglietti da visita.',
		offeredNamed: '{name} ha creato per te dei design per biglietti da visita: “{set}”.',
		// designs we made for a contact (ContactPage.svelte)
		sent: 'Hai creato dei design per biglietti da visita per questo contatto.',
		sentNamed: 'Hai creato dei design per biglietti da visita per questo contatto: “{set}”.',
		withdraw: 'Ritirali',
		sendDesigns: 'Invia dei design',
		// the maker (ShareDesigns.svelte)
		share: 'Condividi i design',
		shareTitle: 'Condividi i tuoi design',
		shareLead: 'I tuoi design come raccolta: chi la riceve vede ogni design con il proprio biglietto e prende quello che preferisce. Partono solo i design, niente del tuo biglietto.',
		noDesigns: "Non hai ancora un design tuo: importane uno creato da te con “{where}” nella scheda Design. Qui sotto puoi consigliare uno dei design dell'app.",
		toDesign: 'Vai al design del mio biglietto',
		shareLeadApp: "L'altra persona riceve un link, vede ogni design con il proprio biglietto e prende quello che preferisce. Partono solo i design, niente del tuo biglietto.",
		// the app's own designs, recommended (card/design-set.js builtinDesigns)
		appDesigns: "Consiglia uno dei design dell'app",
		appLead: "Ogni deContact li ha: parte solo l'indicazione di quale. Chi ha un'app più vecchia potrebbe non vederne uno nuovo.",
		recommend: 'Consiglia “{name}”',
		tooMany: 'In una raccolta per una persona o per un link entrano al massimo {count} design.',
		tooManyPublic: 'Una raccolta contiene al massimo {count} design.',
		shareLeadContact: 'Per {name}: vede ogni design con il proprio biglietto e prende quello che preferisce. Partono solo i design, niente del tuo biglietto.',
		to: 'Per',
		toAnybody: 'Chiunque abbia il link',
		toAnybodyHelp: 'Ricevi un link da inoltrare tu.',
		toContactHelp: 'Nessun link da inoltrare: i design compaiono nella sua pagina del biglietto da visita, su ogni suo dispositivo.',
		toPublic: 'Tutti: una raccolta pubblica',
		toPublicHelp: 'Una raccolta su IPFS: chiunque abbia il suo link o il suo CID vede i design, e non si può più ritirare. I tuoi dispositivi la distribuiscono mentre sono online.',
		publish: 'Pubblica la raccolta',
		publishing: 'Pubblicazione…',
		setName: 'Nome della raccolta (facoltativo)',
		setNamePlaceholder: "es. Biglietti con l'arpa",
		include: 'Includi “{name}”',
		designName: 'Nome di questo design',
		fonts: 'I font di un design lo accompagnano, ridotti a lettere latine, cifre e punteggiatura. La loro licenza deve consentirlo.',
		fontsNarrow: 'Un font è troppo grande per tutte le lettere latine: partono solo le lettere del tuo biglietto. Le altre compaiono nel font di sistema.',
		create: 'Crea il link',
		creating: 'Creazione del link…',
		sendTo: 'Invia a {name}',
		sending: 'Invio…',
		sentTo: 'I design sono in viaggio verso {name}. Compaiono nella sua pagina del biglietto da visita.',
		heldFor: 'Un relay conserva i design: {name} può guardarli anche mentre questo dispositivo è offline.',
		notHeldFor: 'Nessun relay ha ancora preso i design: {name} può guardarli mentre questo dispositivo è online.',
		tooLarge: 'Uno di questi design è troppo grande per essere inviato con un link.',
		createProblem: 'Non è stato possibile creare il link.',
		link: 'Link ai design',
		copy: 'Copia il link',
		copied: 'Link copiato',
		send: 'Condividi il link',
		shareText: 'Design per biglietti da visita per te',
		handing: 'Consegna dei design a un relay…',
		held: 'Un relay conserva i design: il link funziona anche mentre questo dispositivo è offline.',
		notHeld: 'Nessun relay ha ancora preso i design: il link funziona mentre questo dispositivo è online.',
		done: 'Fatto'
	},
	// a collection of designs on IPFS (#240, card/design-collection.js, DesignCollection.svelte)
	collection: {
		// the page Designs (#324): discover, yours, share
		backToCard: 'Torna al mio biglietto da visita',
		backToDesigns: 'Tutti i design',
		designsTitle: 'Design',
		designsLead: 'Design per il tuo biglietto da visita: scoprine altri, trova i tuoi e passali ad altri.',
		discover: 'Scopri',
		pasteHint: 'Un link a una raccolta si apre quando lo incolli in un punto qualsiasi di questa pagina.',
		cidDetails: 'Dettagli: apri una raccolta tramite il suo CID',
		details: 'Dettagli',
		yours: 'I tuoi design',
		yoursNone: 'Non hai ancora pubblicato una raccolta. Un design tuo arriva su un biglietto da visita con “Importa un design”.',
		shareTitle: 'Condividi e pubblica',
		shareLead: 'Dai i tuoi design a una persona, passali con un link, oppure pubblicali come raccolta per tutti. La finestra ti chiede per chi.',
		title: 'Una raccolta di design',
		titleNamed: 'Design: {name}',
		cid: 'CID o link di una raccolta',
		notACid: 'Questo non è il CID di una raccolta, né un link che ne contiene uno.',
		open: 'Mostra',
		noGateway: 'La raccolta arriva dai relay e dai dispositivi a cui la tua app è connessa, e viene verificata con il suo CID. Non viene chiesta a nessun server web.',
		mine: 'Le tue raccolte pubblicate',
		publishedAt: 'pubblicata il {date}',
		opened: 'Aperte di recente',
		openedAt: 'ultima volta il {date}',
		forget: 'Togli “{name}” dalla lista',
		openedPrivate: 'Questa lista è solo per te: è sigillata sul tuo biglietto e compare su ogni tuo dispositivo, ma nessun contatto la riceve.',
		appCollections: "Le raccolte dell'app",
		christmas: 'Natale: sette design da sette regioni',
		// a collection of one's own: how it comes about, and how it is passed on (DesignCollection.svelte)
		publishTitle: 'Pubblica una raccolta tua',
		publishStep1: 'Importa i tuoi design come file SVG con “{where}” nella scheda Design del tuo biglietto da visita, anche più di uno alla volta. Finiscono in “I miei design”, i tuoi biglietti da visita restano come sono. Poi apri “{share}”: lì trovi tutti i tuoi design da scegliere.',
		publishStep2: 'In “Per” scegli “{to}”. Spunta i design, dai un nome alla raccolta, pubblica.',
		publishStep3: "Ricevi un link e il CID. Manda il link, con un'app di messaggistica o per email: chi lo apre vede ogni design con il proprio biglietto. Anche il CID apre la raccolta, in “Dettagli” in questa pagina.",
		publishFinal: 'Una raccolta pubblicata non si può ritirare né modificare: una modificata è una nuova raccolta, con un nuovo CID.',
		toImport: 'Importa un design',
		looking: 'Ricerca della raccolta…',
		incomplete: 'Design di questa raccolta non trovati: {count}. Forse il dispositivo che li conserva è offline: riprova più tardi.',
		empty: 'Questa raccolta non ha design.',
		link: 'Link alla raccolta',
		cidIs: 'CID: {cid}',
		another: "Apri un'altra raccolta",
		publishedHeld: "I tuoi dispositivi distribuiscono la raccolta mentre sono online, e lo stesso fa chiunque l'abbia guardata. Il tuo biglietto la indica, quindi la conservano anche i relay che conservano la tua rubrica, anche mentre i tuoi dispositivi sono offline.",
		problem: {
			'not-found': 'La raccolta non è stata trovata. Forse il dispositivo che la conserva è offline, e nessun relay la conserva: riprova più tardi.',
			'not-a-collection': "Questo CID indica qualcos'altro, non una raccolta di design.",
			'too-large': 'Questa raccolta è più grande di quanto una raccolta possa essere.',
			'not-json': "Questo CID indica qualcos'altro, non una raccolta di design.",
			cid: 'Questo non è il CID di una raccolta.'
		},
		refused: {
			'too-large': '“{name}” non viene mostrato: è più grande di quanto un design possa essere.',
			'not-a-design': '“{name}” non viene mostrato: non è un design per biglietti da visita.',
			'not-json': '“{name}” non viene mostrato: non è un design per biglietti da visita.',
			'not-found': '“{name}” non è stato trovato.',
			cid: '“{name}” non viene mostrato: il suo file non è quello indicato dal suo CID.'
		}
	},
	moved: {
		title: "L'invito prosegue in un'altra scheda",
		text: 'Hai aperto di nuovo il link di invito. Prosegue lì, con la stessa identità; puoi chiudere questa scheda.'
	},
	vcard: {
		save: 'Salva nei miei contatti (vCard)',
		export: 'Esporta come vCard',
		help: 'Una copia per la rubrica del tuo telefono. Non si aggiorna da sola: deContact sì.',
		// the card as a picture and as a vCard, through the phone's share sheet (VCardButton.svelte)
		share: 'Condividi come immagine e vCard',
		// under the buttons on one's own card
		helpMine: 'Per chi non ha deContact. La copia non si aggiorna da sola: deContact sì.',
		note: 'Salvato da deContact. Lì è sempre aggiornato: {link}',
		noteNoLink: 'Salvato da deContact. Lì è sempre aggiornato.'
	},
	// a business card on the whole screen (CardViewer.svelte)
	viewer: {
		open: 'Mostra il biglietto da visita di {name} a tutto schermo',
		close: 'Chiudi',
		languages: 'Lingue di questo biglietto',
		defaultLanguage: 'Come scritto',
		yourCardFor: 'Il tuo biglietto per {name}',
		yourCard: 'Il tuo biglietto',
		// a card with two sides and a melody (card-template/builtins.js EXTRAS)
		openMine: 'Mostra il tuo biglietto da visita a tutto schermo',
		cover: 'Copertina del biglietto da visita',
		coverOf: 'Copertina del biglietto da visita di {name}',
		turnToCard: 'Gira il biglietto: il biglietto da visita',
		turnToCover: 'Gira il biglietto: la copertina',
		tapToTurn: 'Tocca il biglietto per girarlo',
		playMelody: 'Riproduci la melodia',
		stopMelody: 'Ferma la melodia',
		// a sound and a film of the card, by IPFS address (card/media.js, #236): fetched only after a tap
		playSound: 'Riproduci il suono di questo biglietto ({size})',
		stopSound: 'Ferma il suono',
		playFilm: 'Riproduci il video di questo biglietto ({size})',
		closeFilm: 'Chiudi il video',
		film: 'Video del biglietto da visita',
		fetchingSound: 'Recupero del suono… {percent} %',
		fetchingFilm: 'Recupero del video… {percent} %',
		soundNotFound: 'Ora il suono non si trova: nessun dispositivo del proprietario è online, e nessun relay lo conserva.',
		filmNotFound: 'Ora il video non si trova: nessun dispositivo del proprietario è online, e nessun relay lo conserva.',
		soundRefused: 'Il suono non viene riprodotto: il file non è quello che il biglietto dichiara.',
		filmRefused: 'Il video non viene riprodotto: il file non è quello che il biglietto dichiara.'
	},
	// installing the app (InstallApp.svelte, lib/pwa/install.js, #146)
	install: {
		button: 'Installa deContact',
		why: 'Così gli aggiornamenti dei tuoi contatti ti arrivano anche dopo aver chiuso questa scheda.',
		secureFirst: "Prima proteggi la tua rubrica con una passkey. Su iPhone l'app installata parte vuota e si apre con quella passkey.",
		// where the installed app shares the browser's storage (Chrome, Android)
		secureFirstHere: "Prima proteggi la tua rubrica con una passkey: fino ad allora vive solo in questa scheda, e l'app installata si aprirebbe senza.",
		wait: "La tua rubrica è in viaggio verso un relay. L'app installata la prende da lì, quindi l'installazione viene proposta quando è arrivata.",
		iosAfter: "L'app sulla schermata Home parte vuota. Aprila con la passkey “{passkey}”: la tua rubrica torna dalla rete.",
		iosAfterNameless: "L'app sulla schermata Home parte vuota. Aprila con la passkey con cui hai protetto la tua rubrica: torna dalla rete.",
		// Safari 26 and later (install.js iosInstallSteps)
		iosMenu: "In Safari, tocca il pulsante con tre puntini o tre linee accanto all'indirizzo, poi “Condividi”. Scorri la lista e tocca “Aggiungi alla schermata Home”.",
		// Safari before 26
		iosShare: 'In Safari, tocca Condividi (il quadrato con la freccia) nella barra, poi “Aggiungi alla schermata Home”.',
		// another browser on iOS, or no Safari version said: both ways
		ios: "In Safari, tocca Condividi: il quadrato con la freccia, oppure prima il pulsante con tre linee o tre puntini accanto all'indirizzo, poi “Condividi”. Scorri la lista e tocca “Aggiungi alla schermata Home”.",
		// Android, where the browser offered no install dialog: its menu (install.js androidBrowser)
		android: {
			samsung: "In Samsung Internet, tocca l'icona di installazione nella barra degli indirizzi. Se non c'è, apri il menu (≡ in basso a destra), poi “Aggiungi pagina a” e “Schermata Home”.",
			chrome: "In Chrome, apri il menu (⋮ in alto a destra) e tocca “Installa app” o “Aggiungi a schermata Home”. Se lì c'è scritto “Apri app”, deContact è già installato.",
			firefox: 'In Firefox, apri il menu (⋮) e tocca “Aggiungi app alla schermata principale” o “Installa”.',
			other: 'Apri il menu del tuo browser e tocca “Installa app” o “Aggiungi a schermata Home”.'
		},
		// an app's own browser (Telegram's, Instagram's): the phone's browser installs
		browser: "Il browser integrato di un'app non può installare deContact; il browser del tuo telefono sì. Apri deContact lì e accedi con la tua passkey.",
		browserSecureFirst: "Il browser integrato di un'app non può installare deContact; il browser del tuo telefono sì. Prima proteggi la tua rubrica con una passkey, poi apri deContact lì e accedi con quella."
	},
	// a new version is out while the app runs (#121, UpdateBanner.svelte)
	update: {
		ready: 'È pronta una nuova versione di deContact.',
		reload: 'Ricarica',
		secureFirst: 'Prima proteggi la tua rubrica, poi ricarica: fino ad allora vive solo in questa scheda.',
		secure: 'Proteggi con una passkey',
		busy: 'Creazione della passkey…',
		notNow: 'Non ora'
	},
	// the section of a new photo (PhotoCrop.svelte)
	photoCrop: {
		title: 'Scegli il ritaglio',
		hint: 'Trascina la foto per spostarla. Pizzica, scorri o usa il cursore per lo zoom; con la tastiera, i tasti freccia la spostano e + e − regolano lo zoom.',
		section: 'Ritaglio della foto',
		zoom: 'Zoom',
		opening: 'Apertura della foto…',
		use: 'Usa la foto',
		using: 'Preparazione della foto…'
	}
};
