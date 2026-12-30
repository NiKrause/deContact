// Spanish (#89): the same keys as en.js; a key it lacks shows in English. Placeholders like {name}
// are filled in by t().
export default {
	// what search engines and link previews read (seo.js), and the picture of the preview
	// (scripts/brand/og-image.html): the page of each language has its own
	meta: {
		title: 'deContact – se actualiza sola · local · peer-to-peer',
		description:
			'La libreta de direcciones local y peer-to-peer que se actualiza sola. Escanea un código QR, intercambia tarjetas de visita y tus contactos se mantienen al día por sí solos, sin un servidor al que pertenezcan.',
		previewDescription: 'Escanea un código QR, intercambia tarjetas de visita. Tus contactos se mantienen al día por sí solos, sin un servidor al que pertenezcan.',
		imageAlt: 'deContact: dos tarjetas de visita que se intercambian, y las palabras: se actualiza sola, local, peer-to-peer.',
		imageLead: 'se actualiza sola · local ·<br />peer-to-peer',
		noscript: 'La libreta de direcciones local y peer-to-peer que se actualiza sola. deContact funciona en tu navegador y necesita JavaScript.',
		source: 'Código fuente y documentación en GitHub',
		// the page an invitation link leads over (lib/seo.js INVITATION_PAGES): what a messenger shows of it
		invitation: {
			title: 'Has recibido una tarjeta de visita',
			description: 'Alguien te ha enviado su tarjeta de visita con deContact. Abre el enlace para verla. Si quieres, envíale la tuya. Sin cuenta y sin instalar nada.',
			previewDescription: 'Abre el enlace para verla. Si quieres, envíale la tuya. Sin cuenta y sin instalar nada.',
			imageAlt: 'deContact: dos tarjetas de visita que se intercambian, y las palabras: Has recibido una tarjeta de visita.',
			imageLead: 'Has recibido<br />una tarjeta de visita'
		}
	},
	// the web app manifest (lib/web-manifest.js): the labels of its screenshots in the install dialog
	manifest: {
		screens: {
			exchange: 'Intercambio: muestra tu código o escanea el de la otra persona',
			code: 'Tu código, y lo que la app prepara para él',
			contacts: 'Tus contactos, que se mantienen al día por sí solos',
			card: 'Tu tarjeta de visita, tal como la ven tus contactos'
		}
	},
	// what the app says about its build (AppInfo.svelte)
	about: {
		version: 'Versión {version}',
		versionNext: 'Versión {version} → {next}',
		published: 'publicada el {date}',
		commit: 'commit {commit}',
		source: 'Código fuente en GitHub'
	},
	language: {
		label: 'Idioma',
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
			ask: '¿Falta tu idioma?',
			text: 'Por ahora, deContact habla inglés, alemán, español, francés, hindi, italiano, ruso y chino. Un idioma más es un archivo de textos por traducir, sin programar nada. Envíanoslo como pull request o por correo electrónico.',
			guide: 'Cómo añadir un idioma (guía en inglés)',
			mail: 'Escribir un correo',
			subject: 'deContact en un idioma más'
		}
	},
	// light or dark (#110, ThemeSwitch.svelte): as the system is set, or a choice
	theme: {
		label: 'Tema',
		system: 'Sistema',
		light: 'Claro',
		dark: 'Oscuro',
		help: 'Sistema: claro u oscuro, según esté configurado este dispositivo.'
	},
	// the accent colour (#110, AccentSwitch.svelte): the colour of buttons, links and marks
	accent: {
		label: 'Color de acento',
		blue: 'Azul',
		teal: 'Turquesa',
		purple: 'Morado',
		help: 'El color de los botones, los enlaces y las marcas.'
	},
	common: {
		cancel: 'Cancelar',
		continue: 'Continuar',
		close: 'Cerrar',
		ok: 'OK',
		on: 'Activado',
		off: 'Desactivado',
		openMenu: 'Abrir menú',
		closeMenu: 'Cerrar menú'
	},
	header: {
		peers: {
			none: 'Sin red o conectando…',
			seed: 'Nodo semilla conectado',
			swarm: 'Enjambre conectado',
			count: { one: '({count} peer)', other: '({count} peers)' }
		}
	},
	// which peers, and how they are connected: the header's toggletip and Settings → Network
	// (lib/network/peer-list.js, PeerList.svelte)
	// starting a relay of one's own from the app (RelayStart.svelte, lib/network/relay-start.js)
	relayStart: {
		offer: 'Ahora mismo usas un relay integrado. Uno propio es tuyo: conecta tus dispositivos y guarda tu libreta de direcciones mientras están apagados.',
		offerEnter: 'Ahora mismo usas un relay integrado. Si tienes uno propio, introduce su dirección.',
		start: 'Iniciar un relay',
		enter: 'Introducir una dirección',
		running: 'Tu relay está en marcha',
		notConnected: 'Tu relay',
		manage: 'Administrar',
		started: 'iniciado desde deContact',
		days: { one: 'Créditos para aprox. {count} día', other: 'Créditos para aprox. {count} días' },
		settingsEnter: '¿Ya tienes uno en marcha? Introduce su dirección abajo.',
		dialog: {
			eyebrow: 'Red',
			title: 'Iniciar un relay propio',
			intro: 'Tu propio nodo relay: una pequeña máquina virtual que alquilas. deContact lo configura y lo añade por ti.',
			close: 'Cerrar',
			cancel: 'Cancelar'
		},
		connect: {
			title: 'Conectar billetera',
			text: 'El nodo funciona en Aleph Cloud y se paga con créditos de Aleph desde tu billetera. Se admite MetaMask.',
			none: 'No se ha encontrado ninguna billetera en este navegador. En un equipo de escritorio funciona con la extensión de MetaMask; en un teléfono, con el navegador de la app de MetaMask.',
			again: 'Buscar de nuevo',
			connected: '{account} conectada',
			button: 'Conectar billetera',
			connecting: 'Conectando…'
		},
		costs: {
			title: 'Revisar el costo',
			server: 'Nodo',
			serverSpec: '{vcpus} vCPU · {memory} GB de RAM',
			perDay: 'Costo',
			perDayValue: '{credits} créditos al día',
			perMonth: 'En 30 días',
			sources: {
				ratio: '{credits} créditos equivalen a 1 dólar estadounidense',
				ratioLink: 'herramienta de línea de comandos de Aleph',
				price: 'Precio por hora según',
				priceLink: 'la lista de precios de Aleph',
				rate: 'Euros según el tipo de cambio de referencia del BCE del {date}',
				noRate: 'No se ha podido leer el tipo de cambio del euro: solo dólares.'
			},
			balance: 'Tus créditos',
			balanceValue: '{credits} créditos',
			lasts: 'Duración estimada',
			lastsValue: { one: '{count} día', other: '{count} días' },
			end: 'Cuando se acaban los créditos, el relay se detiene. Tu libreta de direcciones se queda en tus dispositivos.',
			short: 'Tus créditos no alcanzan para un día entero. Recárgalos en Aleph antes de iniciar el relay.',
			loading: 'Leyendo el costo…',
			summary: '{credits} créditos al día · duran aprox. {days}',
			back: 'Atrás'
		},
		run: {
			title: 'Iniciar',
			parts: {
				server: 'Creando el nodo',
				relay: 'Iniciando el relay',
				dial: 'deContact se conecta a él',
				books: 'El relay guarda tu libreta de direcciones'
			},
			wait: 'Puede tardar unos minutos. Puedes cerrar la ventana: deContact añade el relay en cuanto responda.',
			closeRunning: 'Cerrar, sigue en marcha',
			done: 'A partir de ahora, deContact se conecta primero a él, y tu tarjeta de visita lo indica: tus otros dispositivos también lo usan.',
			view: 'Ver relay',
			failed: 'No se ha podido iniciar el relay.',
			noAnswer: 'Se ha creado la máquina virtual, pero el nodo relay no ha respondido a tiempo. Comprueba más tarde en Ajustes → Red si está en marcha.',
			again: 'Reintentar'
		}
	},
	peers: {
		title: 'Peers conectados',
		// to Settings → Network, where the address of a relay of one's own is entered
		addRelay: 'Añadir un relay',
		none: 'Aún no hay ningún peer: deContact sigue buscando un relay.',
		offline: 'Este dispositivo no tiene red: deContact vuelve a conectarse en cuanto la haya.',
		reconnect: 'Volver a conectar',
		reconnecting: 'Conectando…',
		summary: '{peers}: {parts}',
		total: { one: '{count} peer', other: '{count} peers' },
		relays: { one: '{count} relay', other: '{count} relays' },
		noRelay: 'ningún relay',
		browsers: { one: '{count} navegador', other: '{count} navegadores' },
		browsersWays: '{browsers} ({ways})',
		wayCount: '{way}: {count}',
		directWay: 'directo, {transport}',
		relayed: 'por relay',
		directOver: '{transport}, directo',
		relayedVia: 'por el relay {relay} ({transport})',
		relayedOver: 'por un relay ({transport})',
		also: 'también abiertas: {ways}',
		kind: { relay: 'Relay', browser: 'Navegador' },
		version: 'Ejecuta orbitdb-relay {version}',
		transport: {
			webrtc: 'WebRTC',
			webtransport: 'WebTransport',
			wss: 'WebSocket Secure',
			ws: 'WebSocket',
			'webrtc-direct': 'WebRTC Direct',
			quic: 'QUIC',
			tcp: 'TCP',
			other: 'otro transporte'
		},
		copy: 'Copiar el ID de peer completo de {id}',
		copied: 'ID de peer copiado',
		copyFailed: 'No se ha podido copiar'
	},
	// what the search for relays did: the header's toggletip and Settings → Network
	// (lib/network/relay-search.js, RelaySearch.svelte); error messages come as the browser or
	// libp2p gives them
	relaySearch: {
		title: 'Búsqueda de relays',
		remembered: { one: 'Recordado de antes: {count} relay', other: 'Recordados de antes: {count} relays' },
		alephNotAsked: 'Aún no se ha consultado a Aleph',
		alephAsking: 'Consultando a Aleph… desde {time}',
		alephFailed: 'No se puede acceder a Aleph ({time}): {error}',
		alephSkipped: 'No ha respondido: {error}',
		alephAnswered: 'Aleph ha respondido ({host}, {time}). Registros: {posts}; actuales: {current}; para deContact: {ours}; han pasado la comprobación: {trusted}',
		alephFound: { one: 'Se usa: {count} relay', other: 'Se usan: {count} relays' },
		checkFailed: 'Ha fallado la comprobación de las firmas: {error}',
		clock: 'El registro más reciente tiene {hours} h según el reloj de este dispositivo; solo cuentan los de las últimas 24 h. ¿Está bien la hora?',
		relay: '{state} ({time})',
		state: {
			unreachable: 'no accesible',
			connected: 'conectado',
			reserved: 'espacio reservado',
			refused: 'reserva rechazada',
			'no-hop': 'conectado, pero sin servicio de relay',
			closed: 'desconectado'
		}
	},
	// the four places (#110), at the bottom on a phone, a rail on a desktop
	// the business card or the photo, name and details (CardViewSwitch.svelte, lib/card/card-view.js)
	cardView: {
		label: 'Mostrar como',
		card: 'Tarjeta de visita',
		profile: 'Foto, nombre y datos'
	},
	nav: {
		label: 'Navegación principal',
		exchange: 'Intercambio',
		contacts: 'Contactos',
		card: 'Mi tarjeta de visita',
		settings: 'Ajustes',
		// said to a screen reader after My business card, where the dot is (MainNav.svelte)
		unsaved: 'cambios aún sin guardar'
	},
	// the checklist of Show my code (#110, readiness.js)
	readiness: {
		title: 'Preparación',
		book: 'Libreta de direcciones abierta',
		network: 'Red iniciada',
		relay: 'Relay encontrado y conectado',
		reachable: 'Al alcance del otro teléfono',
		link: 'Enlace de invitación firmado',
		card: 'Tu tarjeta de visita tiene un nombre',
		fillCard: 'Completar mi tarjeta de visita',
		ready: 'Listo para escanear',
		// the checklist in one line (ReadinessList.svelte): the step under way, how far it is
		count: '{n} de {total}',
		doing: {
			book: 'Abriendo la libreta de direcciones…',
			network: 'Iniciando la red…',
			relay: 'Buscando un relay…',
			reachable: 'Poniéndote al alcance del otro teléfono…',
			link: 'Firmando el enlace de invitación…'
		},
		problem: {
			relay: 'Aún no se ha encontrado ningún relay',
			reachable: 'Aún no estás al alcance',
			card: 'Tu tarjeta de visita necesita un nombre'
		},
		gettingReady: 'Preparando tu código…',
		notReachable:
			'Aún no estás al alcance. La otra persona ya puede escanear, y el intercambio se completa en cuanto los dos teléfonos estén en línea (el enlace funciona durante 24 horas).',
		state: {
			done: 'hecho',
			waiting: 'en curso',
			problem: 'requiere atención'
		}
	},
	// circles (#100): which fields of our card a group of contacts sees
	circles: {
		hint: 'Cada contacto puede estar en un círculo y recibe solo los campos de tu tarjeta de visita que muestra su círculo. Tu nombre aparece siempre.',
		newCircle: 'Círculo {n}',
		nameOf: 'Nombre del círculo {n}',
		remove: 'Quitar el círculo {name}',
		add: 'Añadir círculo',
		// removing a circle that has members, or is the one new codes are for
		removeMembers: {
			one: '{count} contacto está en {name}. Elige adónde va antes de quitar el círculo.',
			other: '{count} contactos están en {name}. Elige adónde van antes de quitar el círculo.'
		},
		removeDefault: 'Los códigos nuevos son para {name}. Pasarán a ser para el círculo que elijas aquí.',
		moveTo: 'Mover a',
		removeConfirm: 'Quitar el círculo',
		matrix: 'Qué ve cada círculo',
		field: 'Campo',
		name: 'Nombre',
		photo: 'Foto',
		// the job title goes with the organisation (circles.js cardForCircle)
		organization: 'Organización y cargo',
		shows: '{circle} ve {field}',
		defaultCircle: 'Un código nuevo es para',
		defaultCircleHelp: 'Quien abre tu código entra en este círculo. La pantalla de inicio te deja elegir otro y lo recuerda en este dispositivo.',
		// a business card per circle (circles.js businessCard), when there are other business cards
		businessCards: 'Tarjeta de visita por círculo',
		businessCardsHelp: 'Sus miembros reciben esta, salvo que hayas elegido otra para ellos en su página.',
		businessCardFor: 'Tarjeta de visita para {circle}',
		save: 'Guardar círculos',
		// how many changes "Save circles" would save, in the bar that stays in view meanwhile
		unsaved: { one: '{count} cambio aún sin guardar', other: '{count} cambios aún sin guardar' },
		// the name is always on the card: its row in place of a checkbox
		always: 'siempre',
		// a phone: one circle at a time (#110)
		sees: '{name} ve',
		rename: 'Renombrar {name}',
		renameDone: 'Listo',
		removeShort: 'Quitar',
		// the start screen: the circle whoever opens the code joins (Exchange.svelte)
		codeFor: '¿Para quién es el código?',
		all: 'Todo',
		codeShowsAll: 'La tarjeta de arriba muestra lo que reciben: todos tus datos.',
		codeLeavesOut: 'La tarjeta de arriba muestra lo que reciben. No se incluye: {fields}.',
		// the request dialog
		codeForHelp: 'La persona recibe lo que muestra este círculo. En Ajustes está lo que ve cada círculo.',
		defaults: {
			family: 'Familia',
			friends: 'Amigos',
			acquaintances: 'Conocidos',
			business: 'Negocios'
		},
		// a contact's page
		circleOf: 'Círculo',
		wholeCard: 'Sin círculo: tu tarjeta de visita completa',
		narrower: '{name} conserva lo que ya ha recibido. A partir de ahora recibe solo lo que muestra este círculo.',
		narrowerNameless: 'Esta persona conserva lo que ya ha recibido. A partir de ahora recibe solo lo que muestra este círculo.',
		// a contact whose circle we no longer have (removed on another device, or our circles unreadable)
		gone: 'Un círculo que ya no tienes: solo tu nombre'
	},
	// the start screen (#110)
	// My card (MyCard.svelte, #110): the card as others see it; before the first save, why
	card: {
		// the heading of My business card while the form is open
		editing: 'Editar tarjeta de visita',
		whyWhat: 'Esta es tu tarjeta de visita: lo que reciben las personas con quienes intercambias códigos.',
		whyWho: 'Solo pueden leerla las personas con quienes la intercambias. Va sellada para cada una de ellas.',
		whyUpdates: 'Cuando cambias algo, reciben la nueva versión automáticamente.',
		later: 'Más tarde',
		asOthersSeeIt: 'Así ven tus contactos tu tarjeta de visita.',
		// another business card made the main one (business-cards.js withMainBusinessCard)
		makeMain: 'Usar como tarjeta de visita principal',
		makeMainConfirm: 'Todas las personas que reciben tu tarjeta de visita principal, y para las que no has elegido otra, recibirán “{name}” a partir de ahora. Tu tarjeta principal actual se queda como otra tarjeta de visita.',
		makeMainYes: 'Usar como tarjeta principal',
		previousMain: 'Anterior tarjeta principal',
		recipients: 'También tienen tu tarjeta de visita',
		recipientsHelp: 'Personas que no están en tus contactos: solo has compartido tu tarjeta de visita o has quitado el contacto.',
		recipientNameless: 'Alguien sin nombre ({id})',
		edit: 'Editar',
		// the photo or the initials on My card, a button (MyCard.svelte)
		addPhoto: 'Añadir una foto',
		photoMenu: 'Tu foto: cambiarla o quitarla',
		changePhoto: 'Cambiar foto',
		removePhoto: 'Quitar foto',
		// the entries of a card (#109, CardEntries.svelte): "Phone · Mobile"
		entryLabel: '{kind} · {label}',
		kinds: {
			phone: 'Teléfono',
			email: 'Correo',
			address: 'Dirección',
			social: 'Perfil'
		},
		labels: {
			mobile: 'Móvil',
			home: 'Casa',
			work: 'Trabajo',
			private: 'Personal',
			other: 'Otro'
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
			website: 'Sitio web',
			other: 'Otro'
		},
		copyAddress: 'Copiar dirección',
		// our other business cards on My card (business-cards.js)
		otherCards: 'Otras tarjetas de visita: {names}',
		// the card as a picture (BusinessCard.svelte)
		businessCard: 'Tarjeta de visita',
		businessCardOf: 'Tarjeta de visita de {name}'
	},
	exchange: {
		ready: 'Listo para intercambiar',
		connecting: 'Conectando…',
		notReachable: 'Aún no estás al alcance a través de un relay',
		fillCard: 'Completa tu tarjeta de visita: con ella, la gente recibe tu nombre',
		// not "my card": the navigation's link has that name
		fillCardNow: 'Completarla ahora',
		showCode: 'Mostrar mi código',
		// the business cards, one after the other on the start screen (Exchange.svelte)
		cards: 'Tus tarjetas de visita',
		previousCard: 'Tarjeta de visita anterior',
		nextCard: 'Tarjeta de visita siguiente',
		cardOf: '{name} · {n} de {total}',
		scan: 'Escanear un código',
		// the text of a QR code, copied with a tap on it and sent by its owner (contact-address.js)
		paste: 'O pegar un código copiado',
		pasteLabel: 'Código copiado',
		pastePlaceholder: 'Empieza por did:key: o https://',
		pasteHelp: 'Recibes este texto cuando alguien toca el código QR en “Mostrar mi código” y te lo envía.',
		ask: 'Solicitar'
	},
	home: {
		waiting: 'Esperando el teléfono de {name}…',
		waitingNameless: 'Esperando el teléfono de la persona que te ha invitado…',
		// the other side: somebody opened our code with a two-way exchange (link-outcomes.js)
		given: '{name} tiene tu tarjeta de visita y puede enviarte la suya.',
		givenNameless: 'Se ha recibido tu tarjeta de visita. La persona puede enviarte la suya.',
		// a link for a post of ours that still works (#298)
		postLink: 'Tu enlace para una publicación funciona hasta el {date}.',
		withdrawPostLink: 'Retirar',
		// how many got our card through it, and the answers that wait for our choice (#298)
		postShared: 'Compartida mediante el enlace: {count}',
		postAnswersWaiting: 'Respuestas que te esperan: {count}',
		postAnswerSwap: '{who} quiere intercambiar tarjetas de visita.',
		postAnswerOnlyYours: '{who} quiere tu tarjeta de visita.',
		postAnswerShare: 'Compartir con {who}',
		postAnswerDecline: 'Rechazar la respuesta de {who}',
		shareWithAll: 'Compartir con todos',
		postAnswerFailed: 'Eso no ha funcionado ahora mismo. La respuesta sigue en la lista: inténtalo de nuevo en un momento.'
	},
	// what became of the code we showed (ExchangeNotices.svelte, link-outcomes.js)
	exchangeDone: {
		given: '{name} tiene tu tarjeta de visita',
		givenNameless: 'Se ha recibido tu tarjeta de visita',
		complete: 'La tarjeta de visita de {name} está en tus contactos',
		completeNameless: 'Su tarjeta de visita está en tus contactos',
		open: 'Abrir su tarjeta',
		// somebody we had already opened a code of ours (#263)
		again: '{name} ha abierto tu invitación. Su tarjeta de visita ya está en tus contactos.',
		againNameless: 'Alguien de tus contactos ha abierto tu invitación.',
		// a card arrived under a new identity, with the name or an email of a contact we have (#263, duplicates.js)
		twice: '{name} está ahora dos veces en tus contactos',
		twiceWhy: 'Probablemente es la misma persona con una identidad nueva, desde un navegador que no tenía nada suyo. En su tarjeta puedes combinar las dos.'
	},
	// the camera that reads a contact's QR code (QrScanner.svelte, <qr-scanner> of
	// @le-space/libp2p-webrtc-qr)
	scanner: {
		label: 'Escanear el código QR de un contacto',
		close: 'Cerrar',
		unsupported: 'Este navegador no puede abrir una cámara. Pega un código copiado en su lugar.',
		insecure: 'La cámara solo se permite en una página segura (https). Pega un código copiado en su lugar.',
		denied: 'Se ha denegado el acceso a la cámara. Permítelo en la barra de direcciones y vuelve a pulsar Escanear.',
		noDevice: 'Ninguna cámara ha respondido. Si otra app la está usando, ciérrala primero.',
		starting: 'Iniciando la cámara…',
		looking: 'Buscando un código… mantenlo quieto y haz que ocupe más o menos la mitad del recuadro.',
		stillLooking: 'Sigo buscando… {attempts} intentos. Acércate un poco y evita los reflejos.',
		notContact: 'Eso no es un contacto ni una invitación de deContact.',
		animated: 'Código animado: {received} de {total} partes. Sigue manteniéndolo quieto.',
		animatedUnknown: 'Código animado. Sigue manteniéndolo quieto.'
	},
	toast: {
		success: 'Hecho',
		warning: 'Aviso',
		error: 'Error',
		close: 'Cerrar notificación'
	},
	contacts: {
		// a contact's page: their business card, or everything else (ContactPage.svelte)
		// the chips above the list (ContactList.svelte): a circle's contacts only
		circles: { label: 'Círculos', all: 'Todos', none: 'Sin círculo', edit: 'Editar círculos' },
		tabs: { label: 'Tarjeta y detalles de {name}', card: 'Tarjeta', details: 'Detalles', cardHint: 'Toca la tarjeta para verla a pantalla completa.' },
		search: 'Buscar…',
		searchLabel: 'Buscar contactos',
		// the search found nobody (ContactList.svelte); with a circle chosen, a way to all contacts
		noMatch: 'Ningún contacto coincide con “{query}”.',
		noMatchInCircle: 'Ningún contacto de {circle} coincide con “{query}”.',
		searchAll: 'Buscar en todos los contactos',
		add: 'Añadir contacto',
		back: 'Todos los contactos',
		// beside the list on a desktop, before a contact is open (#110)
		choose: 'Elige un contacto a la izquierda para ver su tarjeta de visita.',
		remove: 'Quitar contacto',
		empty: 'Aún no hay contactos. Muestra tu código o escanea el de la otra persona en Intercambio.',
		nameless: 'Alguien sin nombre en su tarjeta de visita',
		// a contact's page: the card in words, the technical parts collapsed (#110)
		// my notes on a contact (#109): ours alone
		notes: {
			label: 'Mis notas',
			hint: 'Solo las ves tú. No forman parte de la tarjeta de visita de {name}.',
			hintNameless: 'Solo las ves tú. No forman parte de la tarjeta de visita.',
			save: 'Guardar nota'
		},
		details: {
			technical: 'Detalles técnicos',
			did: 'DID',
			book: 'Libreta de direcciones'
		},
		clearSearch: 'Borrar la búsqueda',
		removeLead: 'El contacto sale de tu libreta de direcciones y sus actualizaciones ya no te llegan.',
		removeWithdraw: 'Quitar también mi tarjeta de visita a {name}',
		removeWithdrawNameless: 'Quitar también mi tarjeta de visita allí',
		removeWithdrawHelp: 'Si lo marcas, tus actualizaciones ya no le llegan. Si no, conserva tu tarjeta de visita y encuentras a esa persona en “Mi tarjeta de visita”. En ambos casos conserva lo que ya ha recibido.',
		stopSharing: 'Dejar de compartir',
		stopSharingTitle: '¿Dejar de compartir tu tarjeta de visita con {name}?',
		stopSharingTitleNameless: '¿Dejar de compartir tu tarjeta de visita?',
		stopSharingText: 'Tu tarjeta de visita sale de su libreta de direcciones y tus actualizaciones ya no le llegan. Lo que ya ha recibido lo conserva.',
		stopSharingKept: 'El contacto se queda en tu libreta de direcciones y sus actualizaciones te siguen llegando.',
		withheld: '{name} no recibe tu tarjeta de visita.',
		withheldNameless: 'Este contacto no recibe tu tarjeta de visita.',
		withheldHelp: 'Para compartirla de nuevo, vuelve a intercambiar códigos.',
		// which of our business cards they get (ContactBusinessCard.svelte, business-cards.js)
		businessCard: {
			label: 'Tarjeta de visita que recibe',
			help: 'Estándar: la de su círculo o, si no, tu tarjeta de visita principal. Su círculo sigue decidiendo qué datos de ella ve.',
			// none chosen for them: the one of their circle, else the main one (circles.js businessCardOfContact)
			follow: 'Estándar ({name})',
			default: 'Tu tarjeta de visita principal',
			gone: 'Una tarjeta de visita que ya no tienes'
		},
		duplicate: '{name} está dos veces en tus contactos.',
		duplicateNameless: 'Este contacto está aquí dos veces.',
		merge: 'Combinar…',
		invited: 'invitado',
		// when they changed their card (their clock) and when it reached this device (ContactPage.svelte)
		// a card made from a form link of ours (lib/forms)
		fromForm: 'Datos introducidos en el formulario “{template}”',
		fromFormLink: 'Datos introducidos mediante el enlace al formulario “{label}” ({template})',
		// a card a connected app added (lib/apps, `add`)
		fromApp: 'Añadido por {app}',
		changedAt: 'Cambiada el {time}',
		arrivedAt: 'Recibida aquí el {time}',
		canceled: 'solicitud rechazada',
		itemRange: {
			one: '{min}–{max} de {total} elemento',
			other: '{min}–{max} de {total} elementos'
		},
		pageRange: {
			one: 'de {total} página',
			other: 'de {total} páginas'
		}
	},
	form: {
		photo: 'Foto',
		choosePhoto: 'Elegir foto',
		removePhoto: 'Quitar foto',
		photoProblem: 'No se ha podido usar esta imagen.',
		firstName: 'Nombre',
		firstNamePlaceholder: 'Escribe el nombre…',
		lastName: 'Apellidos',
		lastNamePlaceholder: 'Escribe los apellidos…',
		organization: 'Organización (opcional)',
		title: 'Cargo (opcional)',
		// the parts of our own card, each behind a tab (ContactForm.svelte)
		tabs: {
			label: 'Partes de tu tarjeta de visita',
			details: 'Datos',
			design: 'Diseño',
			cards: 'Otras tarjetas'
		},
		// the bar at the lower edge of the form
		preview: 'Vista previa',
		previewOpen: 'Mostrar la vista previa a pantalla completa',
		previewHint: 'Así la verán tus contactos.',
		unsaved: 'Aún sin guardar',
		discardTitle: '¿Descartar tus cambios?',
		discardText: 'Se pierde lo que has cambiado desde la última vez que guardaste.',
		discard: 'Descartar cambios',
		keepEditing: 'Seguir editando',
		// the design of a business card (DesignPicker.svelte)
		design: {
			legend: 'Diseño',
			templates: {
				classic: 'Clásico',
				bold: 'Intenso',
				minimal: 'Minimalista',
				// two sides and a melody (card-template/builtins.js EXTRAS)
				'christmas-pyramid': 'Pirámide navideña (dos caras, melodía)',
				'christmas-nativity': 'Nacimiento navideño (dos caras, melodía)',
				'christmas-robin': 'Petirrojo navideño (dos caras, melodía)',
				'christmas-pipers': 'Gaiteros de Navidad (dos caras, melodía)',
				'christmas-santons': 'Santons de Provenza (dos caras, melodía)',
				'christmas-kings': 'Reyes Magos (dos caras, melodía)',
				'christmas-koliada': 'Koliada: Navidad rusa (dos caras, melodía)'
			},
			own: 'Tu propio diseño',
			// a design of one's own (card-template/import.js)
			import: 'Importar tus propios diseños (SVG)',
			// where designs are, and how one is built: links to the app's repository on GitHub
			where: '¿Aún no tienes ningún diseño? En GitHub:',
			whereDesigns: 'diseños para importar',
			whereGuide: 'cómo crear el tuyo',
			addPortrait: 'Añadir una versión vertical',
			addLandscape: 'Añadir una versión horizontal',
			removeOwn: 'Quitar tu propio diseño',
			// "Meine Designs" (#321): all designs of one's own, kept in the address book
			mineUntitled: 'Tu diseño {n}',
			added: { one: 'Un diseño está ahora en “Mis diseños”.', other: '{count} diseños están ahora en “Mis diseños”.' },
			addedNone: 'Ningún diseño nuevo.',
			addedKnown: { one: 'Uno ya estaba.', other: '{count} ya estaban.' },
			addedFull: { one: 'Uno no ha cabido: en “Mis diseños” caben {most}.', other: '{count} no han cabido: en “Mis diseños” caben {most}.' },
			addedUse: 'Toca un diseño de arriba para usarlo.',
			notDesigns: 'Ningún diseño que deContact pueda mostrar: {problems}.',
			notKept: 'No se han podido guardar los diseños. ¿Está abierta tu libreta de direcciones?',
			removeMine: 'Quitar de “Mis diseños”',
			removeMineTitle: '¿Quitar el diseño?',
			removeMineText: '“{name}” sale de “Mis diseños”, también en tus otros dispositivos. Las tarjetas de visita que lo usan lo conservan hasta que elijas otro diseño.',
			removeMineConfirm: 'Quitar',
			removed: '“{name}” ya no está en “Mis diseños”.',
			// the Design tab's last entry: the page Designs (#324)
			allDesigns: 'Todos los diseños: descubre y comparte los tuyos',
			more: 'Fuente, sonido y vídeo',
			// after the tiles: the app's collection, where its seasonal designs are all year (#324)
			moreDesigns: 'Más diseños',
			problem: 'Este archivo no es un diseño SVG que deContact pueda mostrar.',
			bound: '{count} textos de tu diseño muestran ahora tu tarjeta. Comprueba abajo qué muestra cada texto.',
			noneBound: 'Elige abajo qué muestra cada texto de tu diseño.',
			bindings: 'Qué muestra cada texto de tu diseño',
			fixedText: 'Texto fijo',
			fields: {
				fn: 'Nombre',
				phone: 'Teléfono (el primero)',
				email: 'Correo (el primero)',
				address: 'Dirección en una línea'
			},
			landscape: 'Horizontal',
			portrait: 'Vertical',
			turns: 'Gira con el teléfono'
		},
		// the font of a business card (DesignPicker.svelte, lib/fonts)
		font: {
			label: 'Fuente',
			help: 'Solo se incluyen las letras que muestra tu tarjeta.',
			system: 'La fuente propia del teléfono',
			elsewhere: '{family} (añadida en otro dispositivo)',
			add: 'Añadir una fuente (TTF u OTF)',
			woff: 'Este es un archivo WOFF: elige el archivo TTF u OTF de esta fuente.',
			notAFont: 'Este archivo no es una fuente.',
			problem: 'No se ha podido usar esta fuente.',
			licenceTitle: '¿Puedes incrustar esta fuente?',
			licence: 'Las letras de {family} que muestra tu tarjeta viajan con ella a cada contacto. Muchas fuentes lo permiten: la SIL Open Font License sí, como la mayoría de Google Fonts; muchas fuentes de pago, no.',
			licenceConfirm: 'Su licencia me permite incrustarla en mi tarjeta de visita',
			addFont: 'Añadir fuente'
		},
		// a sound and a film of one's own, by IPFS address (card/media.js, #236)
		media: {
			label: 'Sonido y vídeo',
			help: 'Un sonido (MP3, Ogg o M4A, hasta 2 MB) y un vídeo (MP4 o WebM, hasta 10 MB), que solo se reproducen cuando alguien toca. Se guardan en este dispositivo y se obtienen por su dirección IPFS, nunca desde un sitio web: quien tenga la dirección puede obtenerlos, así que en la práctica son públicos. Sin un relay que los guarde, solo se reproducen mientras un dispositivo tuyo esté en línea.',
			addSound: 'Añadir un sonido',
			addFilm: 'Añadir un vídeo',
			sound: 'Sonido, {size}',
			film: 'Vídeo, {size}',
			remove: 'Quitar',
			notSound: 'Este archivo no es un sonido que la app reproduzca (MP3, Ogg, M4A).',
			notFilm: 'Este archivo no es un vídeo que la app reproduzca (MP4, WebM).',
			tooLarge: 'Este archivo ocupa más de {size}.',
			problem: 'No se ha podido guardar este archivo.',
			notReady: 'La red aún no se ha iniciado: inténtalo de nuevo en un momento.'
		},
		// a field in one of the card's other languages (languages.js): "In Arabic"
		inLanguage: 'En {language}',
		// an address in another language, folded below the address (EntriesEditor.svelte)
		addressIn: 'Dirección en {language}',
		// a bilingual card (docs/business-card-templates.md, decision 4)
		languages: {
			// the one line the part is folded behind (ContactForm.svelte)
			ask: '¿Nombre y cargo también en otro idioma o escritura?',
			legend: 'Tu tarjeta en otro idioma o escritura',
			help: 'Para contactos que leen otra escritura. Cada campo lo escribes tú: deContact no traduce nada. Ejemplo: Wang Wei, jefe de producto, añade el chino y escribe 王伟 y 产品经理. Un contacto que tenga el teléfono o el navegador en chino recibe entonces esa versión; los demás reciben los campos de arriba. En la tarjeta, cualquiera puede cambiar. Un campo que se deja vacío muestra el de arriba.',
			default: 'Idioma de los campos de arriba',
			// under that select: why it is worth choosing
			defaultHelp: 'Para que un contacto que lo lea reciba los campos de arriba y no la otra versión.',
			notSet: 'Sin definir',
			another: 'Otro idioma',
			add: 'Añadir idioma',
			// folds the part again while no language was added
			fold: 'Ahora no',
			remove: 'Quitar {language}'
		},
		// other business cards: one per company or project (business-cards.js)
		businessCards: {
			help: 'Una por cada empresa o proyecto, con su propia organización, cargo, foto y datos de contacto de trabajo. Tus contactos reciben la tarjeta de arriba, salvo que elijas otra para ellos.',
			name: 'Nombre de esta tarjeta (solo lo ves tú)',
			namePlaceholder: 'p. ej., la empresa',
			untitled: 'Tarjeta de visita {n}',
			add: 'Añadir tarjeta de visita',
			remove: 'Quitar esta tarjeta de visita',
			// the list of them, and one of them open
			edit: 'Editar {name}',
			back: 'Todas las otras tarjetas de visita',
			// business cards an earlier version of our card had (card/earlier-business-cards.js)
			earlier: {
				title: 'Tarjetas de visita anteriores',
				help: 'Tu tarjeta las tenía antes de guardarse sin ellas, en este dispositivo o en otro. Recupera una y luego guarda con Actualizar.',
				untitled: 'Tarjeta de visita sin nombre',
				savedAt: 'tal como se guardó el {date}',
				restore: 'Recuperar',
				full: 'Tienes otras {max} tarjetas de visita, el máximo posible. Quita una para recuperar otra.'
			}
		},
		// the entries of #109: each kind with its entries, "Add …" for more
		kinds: {
			phones: 'Teléfono',
			emails: 'Correo',
			addresses: 'Dirección',
			social: 'Redes sociales'
		},
		labelOf: {
			phone: 'Etiqueta del teléfono {n}',
			email: 'Etiqueta del correo {n}',
			address: 'Etiqueta de la dirección {n}'
		},
		networkOf: 'Red del perfil {n}',
		entryOf: {
			phone: 'Teléfono {n}',
			email: 'Correo {n}',
			profile: 'Perfil {n}'
		},
		removeEntry: {
			phone: 'Quitar teléfono {n}',
			email: 'Quitar correo {n}',
			address: 'Quitar dirección {n}',
			profile: 'Quitar perfil {n}'
		},
		more: {
			phone: 'Añadir teléfono',
			email: 'Añadir correo',
			address: 'Añadir dirección',
			profile: 'Añadir perfil'
		},
		phonePlaceholder: 'Número de teléfono',
		emailPlaceholder: 'nombre@example.com',
		// what a handle looks like, as the field's placeholder
		handles: {
			mastodon: '@nombre@servidor.example',
			bluesky: 'nombre.bsky.social',
			telegram: '@nombre o +34 …',
			whatsapp: '+34 …',
			signal: 'nombre.01 o +34 …',
			website: 'https://…',
			other: 'Tu nombre allí'
		},
		notALink: 'Se muestra como texto: esto no es un nombre de perfil de {network}.',
		tooLong: 'Máximo {max} caracteres.',
		street: 'Calle',
		streetPlaceholder: 'Escribe la calle…',
		zipCode: 'Código postal',
		zipCodePlaceholder: 'Escribe el código postal…',
		city: 'Ciudad',
		cityPlaceholder: 'Escribe la ciudad…',
		country: 'País',
		countryPlaceholder: 'Elige un país…',
		// a country typed as text before it was chosen from a list (card/countries.js): it stays until one is chosen
		countryAsWritten: 'Antes se escribió como texto: elige el país de la lista o se queda como está.',
		// the list of countries (CountryPicker.svelte), for a screen reader
		countryList: {
			open: 'Abrir la lista de países',
			close: 'Cerrar la lista de países',
			clear: 'Quitar el país',
			cleared: 'País quitado',
			found: { one: '{count} país encontrado', other: '{count} países encontrados' },
			none: 'Ningún país encontrado'
		},
		update: 'Actualizar',
		delete: 'Eliminar',
		save: 'Guardar',
		// asked before Delete (#110): a contact of somebody else is removed, one of ours deleted
		removeTitle: '¿Quitar a {name}?',
		removeTitleNameless: '¿Quitar este contacto?',
		removeText: 'Ya no recibe tus actualizaciones, y tu tarjeta de visita sale de su libreta de direcciones.',
		remove: 'Quitar',
		deleteTitle: '¿Eliminar {name}?',
		deleteTitleNameless: '¿Eliminar esta tarjeta de visita?',
		deleteText: 'La tarjeta de visita sale de tu libreta de direcciones.'
	},
	// a form link (lib/forms, docs/form-links.md): the page whoever opens it sees, and Settings → Form links
	formLink: {
		invalid: {
			title: 'Este enlace está incompleto',
			text: 'Falta una parte del enlace. Pide el enlace completo a quien te lo ha enviado.'
		},
		waiting: 'Buscando el formulario…',
		waitingWhy: 'El formulario llega por la red desde quien ha enviado el enlace. Puede tardar un momento.',
		kept: 'Lo que escribes se guarda en la libreta de direcciones de {name} y en ningún otro lugar. Nada de ello se queda en este navegador.',
		sending: 'Enviando…',
		failed: 'No se han podido enviar tus datos. Comprueba la conexión e inténtalo de nuevo.',
		optional: '(opcional)',
		sent: { title: 'Gracias', text: '{name} recibe tus datos.' },
		used: { title: 'Este enlace ya se ha usado', text: 'Cada enlace funciona una sola vez. Pide uno nuevo a {name}.' },
		cancelled: { title: 'Este enlace se ha cancelado', text: '{name} lo ha cancelado. Pide uno nuevo.' },
		expired: { title: 'Este enlace ha caducado', text: 'Pide uno nuevo a {name}.' },
		broken: {
			title: 'Este formulario no se puede mostrar',
			text: 'Su plantilla no supera la comprobación. Pide un enlace nuevo a {name}.'
		},
		// deContact's own template (lib/forms/neutral-template.js): a new text there makes a new template
		template: {
			name: 'Dirección',
			title: 'Tus datos de contacto',
			intro: '{inviter} te pide tus datos de contacto.',
			button: 'Guardar'
		},
		// the fields a template may ask for (extensions/contacts.md of UCEP)
		field: {
			name: 'Nombre',
			givenName: 'Nombre de pila',
			familyName: 'Apellidos',
			organization: 'Organización',
			title: 'Cargo',
			street: 'Calle y número',
			postalCode: 'Código postal',
			city: 'Ciudad',
			region: 'Estado, provincia o región',
			country: 'País',
			email: 'Correo electrónico',
			phone: 'Teléfono'
		},
		// a value that does not fit the template, by the rule it breaks (lib/forms/form-template.js)
		problem: {
			'value-required': 'Completa este campo.',
			'value-too-long': 'Es demasiado largo.',
			'value-not-an-email': 'Esto no es una dirección de correo electrónico.',
			'value-not-a-country': 'Elige un país de la lista.',
			'value-pattern-mismatch': 'No tiene el formato solicitado.',
			'value-control-character': 'Contiene caracteres que no se pueden guardar.',
			'value-not-asked': 'Esto no se ha pedido.',
			'wrong-type': 'Esto no se puede guardar.'
		},
		// a connected app asks for a link from a template not added yet (TemplateQuestion.svelte)
		question: {
			title: '{app} quiere usar una plantilla de formulario',
			anApp: 'Una app',
			text: 'Pide enlaces al formulario hechos con la plantilla “{name}”. El formulario pide:',
			hint: 'Si la añades, la app puede crear enlaces con ella. Puedes quitarla en Ajustes → Enlaces a formularios en cualquier momento.',
			add: 'Añadir plantilla',
			decline: 'Rechazar'
		},
		settings: {
			intro: 'Un enlace al formulario pide sus datos de contacto a alguien que no usa deContact. Lo que escribe se convierte en un contacto en tu libreta de direcciones. Una plantilla indica qué campos pide el formulario y qué aspecto tiene. Cada enlace funciona una sola vez, durante 14 días.',
			notSecured: 'Primero protege tu libreta de direcciones con una llave de acceso. Después podrás crear enlaces a formularios.',
			templates: 'Plantillas',
			builtin: 'deContact',
			noTemplates: 'Aún no hay ninguna plantilla.',
			makeLink: 'Crear un enlace',
			preview: 'Mostrar el formulario',
			hidePreview: 'Ocultar el formulario',
			remove: 'Quitar',
			link: 'Enlace para una persona',
			copy: 'Copiar enlace',
			copied: 'Copiado',
			cid: 'Añadir una plantilla por su CID',
			cidHelp: 'Una plantilla es un pequeño archivo público. Quien la ha creado te da su CID.',
			add: 'Añadir',
			addFile: 'Añadir desde un archivo',
			unreachable: 'Ningún peer tiene esta plantilla ahora mismo. Inténtalo más tarde o añádela desde un archivo.',
			notACid: 'Eso no es el CID de una plantilla de formulario.',
			refused: 'Esta no es una plantilla de formulario que deContact pueda usar ({rule}).',
			addFailed: 'No se ha podido añadir la plantilla.',
			links: 'Enlaces',
			noLinks: 'Aún no hay ningún enlace.',
			byApp: 'creado por {app}',
			openUntil: 'Abierto hasta el {date}',
			used: 'Usado el {date}',
			cancelled: 'Cancelado',
			expired: 'Caducado',
			cancel: 'Cancelar enlace'
		}
	},
	qr: {
		heading: 'Compartir tu contacto',
		// what the code gives, chosen on the start screen: the business card and the circle
		cardFor: '{card} · para {circle}',
		cardForAll: '{card} · todo',
		change: 'Cambiar',
		scan: 'Deja que la otra persona escanee este código con su cámara.',
		scanAsk: 'Deja que la otra persona escanee este código con “Escanear un código” en su app.',
		// a link for a post (#298): shared with many, e.g. on social media
		scanPost: 'Comparte este enlace en una publicación o deja que la gente escanee el código.',
		// the card waits on the relay, sealed to the code, for whoever opens it (#163)
		summaryBoth:
			'Cualquiera que tenga este código puede leer esta tarjeta de visita durante 24 horas, también mientras tu teléfono está sin conexión. La primera persona puede enviarte la suya enseguida; por las siguientes se te pregunta.',
		summaryNow: 'Cualquiera que tenga este código puede leer esta tarjeta de visita durante 24 horas, también mientras tu teléfono está sin conexión.',
		summaryPost:
			'Cualquiera que tenga este enlace puede leer esta tarjeta de visita hasta el {date}, también mientras tu teléfono está sin conexión. Nadie pasa a ser tu contacto sin ti: tú decides sobre cada persona que te envíe la suya. Si vuelves a abrir este diálogo, muestra el mismo enlace.',
		summaryAsk:
			'Solo deContact puede escanear este código: la persona te envía una solicitud y tú decides si compartes tus datos de contacto.',
		copyLink: 'Toca el código para copiar el enlace',
		copyLinkHint: '¿La otra persona no está contigo? Toca el código para copiar el enlace y envíalo por mensajería o correo electrónico.',
		// the link and the card as a picture, through the phone's share sheet (#213)
		shareLink: 'Toca el código para compartir el enlace',
		shareLinkHint:
			'¿La otra persona no está contigo? Toca el código para enviar el enlace con una imagen de tu tarjeta, por mensajería, correo electrónico o redes sociales. El enlace también se copia.',
		// on a computer, under the code: the link and the card as a picture, through the share sheet
		sharePicture: 'Compartir con una imagen de la tarjeta',
		// the words sent with the link through the share sheet (QRCodeModal.svelte)
		shareMine: 'Aquí tienes mi tarjeta de visita ({name}). Abre el enlace para verla.',
		shareMineNameless: 'Aquí tienes mi tarjeta de visita. Abre el enlace para verla.',
		shareBack: 'Si quieres, envíame la tuya.',
		// the share sheet did not open for the link with the card's picture: said under the code
		shareFailedCopied: 'El menú para compartir no se ha abierto. El enlace está copiado: pégalo en tu app de mensajería. Va sin la imagen de tu tarjeta.',
		shareFailed: 'El menú para compartir no se ha abierto y no se ha podido copiar el enlace. Deja que la otra persona escanee el código.',
		copyAddress: 'Toca el código para copiarlo como texto, p. ej., para una app de mensajería',
		mode: 'Tus datos de contacto',
		shareNow: 'Compartir enseguida',
		letThemAsk: 'Que lo soliciten primero',
		forPost: 'Para una publicación, para muchas personas',
		postFor: 'El enlace funciona durante',
		postWeek: 'una semana',
		postMonth: 'un mes',
		twoWay: 'Pedir también sus datos de contacto',
		twoWayHelp: 'La otra persona decide si envía los suyos.',
		// the options, folded into one line that says what is chosen
		options: 'Opciones',
		optionsNow: 'compartir enseguida',
		optionsAsk: 'que lo soliciten primero',
		optionsPost: 'para una publicación, {duration}',
		optionsTwoWay: 'en ambos sentidos'
	},
	// the request dialog (AddressModal.svelte): somebody asks for our card
	request: {
		label: 'Solicitud de contacto',
		wants: '{who} quiere tus datos de contacto.',
		wantsBack: '{who} ha compartido su tarjeta de visita contigo y pide la tuya.',
		what: 'Si compartes, recibe tu tarjeta de visita y, automáticamente, todos sus cambios posteriores.',
		whatBack: 'Su tarjeta de visita está en tu libreta de direcciones. Si compartes la tuya, la recibe y, automáticamente, todos sus cambios posteriores.',
		nameAndCity: '{name} ({city})',
		nameless: 'Alguien sin nombre en su tarjeta de visita',
		shareAndAsk: 'Compartir y pedir la suya',
		onlyShare: 'Solo compartir la mía',
		shareMine: 'Compartir la mía',
		// a request with a code of ours whose choice is known (AddressModal.svelte askedBack)
		share: 'Compartir',
		codeAskedBack: 'Tu código también pedía la suya: si compartes, puede enviarte su tarjeta de visita.',
		codeOnlyMine: 'Tu código solo comparte la tuya: recibe tu tarjeta de visita y no se le pide la suya.',
		decline: 'Rechazar',
		details: 'Detalles',
		asked: 'Solicitado el {value}',
		sealed: 'La solicitud está firmada por su libreta de direcciones y solo tú puedes leerla.',
		usedBefore: 'Tu enlace de invitación ya se había usado',
		usedBy: 'por {name}: probablemente la misma persona en otro navegador o pestaña.',
		usedByOther: 'por {name}. Esta solicitud es de otra persona que tiene el enlace.',
		usedByNameless: 'en otro navegador o pestaña, que no te ha enviado ninguna tarjeta de visita.',
		merge: 'Combinar con {name}',
		mergeNameless: 'Quitar el otro navegador',
		mergeHelp: 'Tus notas y el círculo pasan a esta solicitud, y la entrada anterior se quita. Si usa los dos, el anterior ya no recibe tus actualizaciones.',
		circle: 'Círculo'
	},
	onboarding: {
		shared: 'Se han compartido datos de contacto contigo',
		added: '{name} se ha añadido a tu libreta de direcciones',
		email: 'Correo',
		emailPlaceholder: 'Escribe el correo…',
		firstName: 'Nombre',
		firstNamePlaceholder: 'Escribe el nombre…',
		lastName: 'Apellidos',
		lastNamePlaceholder: 'Escribe los apellidos…',
		street: 'Calle',
		streetPlaceholder: 'Escribe la calle…',
		zipCode: 'Código postal',
		zipCodePlaceholder: 'Escribe el código postal…',
		city: 'Ciudad',
		cityPlaceholder: 'Escribe la ciudad…',
		country: 'País',
		countryPlaceholder: 'Elige un país…',
		phone: 'Teléfono',
		phonePlaceholder: 'Número de teléfono',
		saveAndShare: 'Guardar y compartir con {name}',
		saveAndShareNameless: 'Guardar y compartir',
		// until the inviter's card is here: their name is not known yet, and the DID is no name (#110)
		onTheWay: 'Alguien te ha enviado una tarjeta de visita. Está en camino…',
		// under the card that arrived: who sent it, and the ways on from here
		sent: '{name} te ha enviado esta tarjeta de visita.',
		sentNameless: 'Te han enviado esta tarjeta de visita.',
		giveBack: 'Enviarle mis datos de contacto',
		// a link of somebody whose card was here before it was opened (#263, OnBoarding.svelte)
		known: {
			title: 'Ya tienes a {name} en tus contactos',
			shared: '{name} también tiene tu tarjeta de visita. Las dos tarjetas se mantienen al día solas.',
			mayGive: 'Si {name} aún no tiene tu tarjeta de visita, puedes enviársela ahora.',
			open: 'Abrir la tarjeta de {name}'
		},
		// above the form's first step, where no address book is kept (#263): the way back to one
		usedBefore: '¿Ya has usado deContact? Inicia sesión con tu llave de acceso: tus contactos están ahí y no hay que volver a completar nada.',
		keep: 'Guardar en mis contactos',
		what: {
			ask: '¿Qué es esto?',
			title: 'Una tarjeta de visita que se mantiene al día sola',
			card: 'Esta es la tarjeta de visita digital de {name}. Ahora está en tu libreta de direcciones, en este navegador: sin cuenta y sin un servidor al que pertenezcan tus contactos.',
			cardNameless: 'Esta es una tarjeta de visita digital. Ahora está en tu libreta de direcciones, en este navegador: sin cuenta y sin un servidor al que pertenezcan tus contactos.',
			updates: 'Cuando algo cambia en la tarjeta, se actualiza sola aquí.',
			back: 'Si le envías tus datos de contacto, solo los recibe {name}, y tu tarjeta también se mantiene al día allí.',
			backNameless: 'Si le envías tus datos de contacto, solo los recibe la persona que te ha enviado esta tarjeta, y tu tarjeta también se mantiene al día allí.',
			close: 'Entendido'
		},
		// under "on its way": how far the request got, so that a long wait says why (#86)
		net: {
			connecting: 'Conectando a la red…',
			noRelay: 'Buscando un relay…',
			asking: { one: 'Conectado a {count} relay. Preguntando al otro teléfono…', other: 'Conectado a {count} relays. Preguntando al otro teléfono…' },
			delivered: 'El otro teléfono ha recibido la solicitud. Su tarjeta está llegando a través del relay…',
			// a link that expired or lost a part: the inviter answers the request themselves
			asked: 'El otro teléfono ha recibido la solicitud. Se pregunta a la persona que te ha invitado si recibes su tarjeta de visita.',
			noAnswerAsked: {
				one: 'El otro teléfono aún no responde (se le ha preguntado {count} vez). deContact tiene que estar abierto en él.',
				other: 'El otro teléfono aún no responde (se le ha preguntado {count} veces). deContact tiene que estar abierto en él.'
			},
			noAnswer: {
				one: 'El otro teléfono aún no responde (se le ha preguntado {count} vez). ¿Está deContact abierto en él, con el código QR en pantalla?',
				other: 'El otro teléfono aún no responde (se le ha preguntado {count} veces). ¿Está deContact abierto en él, con el código QR en pantalla?'
			}
		},
		// the step it is at, in one line (CardArriving.svelte): words that need no relay; the steps open on a tap
		now: {
			identity: 'Un momento…',
			node: 'Conectando…',
			relay: 'Conectando…',
			request: 'Pidiendo la tarjeta de visita…',
			card: 'La tarjeta de visita está llegando…',
			asked: 'Esperando la respuesta…'
		},
		// a link that expired, or lost a part on its way: said instead of "on its way" (onboarding-steps.js)
		link: {
			expired: {
				title: 'Este enlace de invitación ha caducado',
				text: 'Un enlace de invitación funciona durante {hours} horas. Ahora se pregunta a la persona que te ha invitado si recibes su tarjeta de visita de todos modos: eso solo funciona mientras tenga deContact abierto. Si no llega nada, pídele un enlace nuevo.',
				step: 'El enlace de invitación ha caducado'
			},
			invalid: {
				title: 'Este enlace de invitación está incompleto',
				text: 'Falta una parte del enlace o se ha modificado, como puede pasar al copiarlo o reenviarlo. Ahora se pregunta a la persona que te ha invitado si recibes su tarjeta de visita de todos modos: eso solo funciona mientras tenga deContact abierto. Si no llega nada, pídele el enlace otra vez.',
				step: 'El enlace de invitación está incompleto'
			}
		},
		// the person's own card, in steps (OnBoarding.svelte)
		wizard: {
			steps: 'Los pasos de tu tarjeta',
			next: 'Siguiente',
			back: 'Atrás',
			enough: 'Con esto basta: guardar',
			meanwhile: 'Puede tardar un momento. Mientras tanto puedes completar tu propia tarjeta.',
			fillMine: 'Completar mi tarjeta',
			name: { short: 'Nombre', title: '¿Quién eres?', lead: 'Tú decides todo: basta con un nombre o un correo.' },
			contact: { short: 'Contacto', title: '¿Cómo pueden contactarte?', lead: 'Un teléfono, una app de mensajería o un perfil, si quieres.' },
			address: { short: 'Dirección', title: '¿También una dirección?', lead: 'La dirección de tu trabajo, por ejemplo. Puedes omitirla.' },
			save: {
				short: 'Terminar',
				lead: 'Esto es lo que recibe la otra persona. Puedes cambiarlo en cualquier momento, y el cambio llega solo.',
				nothingYet: 'Tu tarjeta aún no tiene nada: con un nombre, un correo, un teléfono o un perfil ya es una tarjeta.'
			}
		},
		// the steps the inviter's card takes, and where it waits after 20 s without one (onboarding-steps.js)
		stall: {
			title: 'Los pasos que sigue la tarjeta de visita',
			link: 'El enlace de invitación es válido',
			identity: 'La libreta de direcciones en este dispositivo',
			node: 'Este dispositivo se une a la red',
			relay: 'Se alcanza un relay',
			request: 'El otro teléfono recibe la solicitud',
			card: 'Llega la tarjeta de visita',
			since: '(desde {time})',
			hint: {
				identity: 'Si se queda aquí: recarga la página o abre el enlace directamente en Safari o Chrome, y no dentro de otra app.',
				node: 'Si se queda aquí: recarga la página o abre el enlace directamente en Safari o Chrome, y no dentro de otra app.',
				relay: 'A los relays se llega como a un sitio web, por el puerto 443. Si ninguno responde, prueba con otra red: wifi en lugar de datos móviles, o al revés. En un iPhone, el relay privado de iCloud o “Limitar seguimiento de dirección IP” pueden estorbar.',
				request: 'La solicitud va a través del relay al otro teléfono. deContact tiene que estar abierto allí, con el código QR en pantalla.',
				card: 'El otro teléfono tiene la solicitud y escribe su tarjeta de visita. Si se queda aquí: deContact tiene que seguir abierto allí hasta que la tarjeta haya llegado.'
			}
		},
		inviter: 'La persona que te ha invitado',
		saving: 'Guardando tu tarjeta de visita…',
		savingAndSharing: 'Guardando tu tarjeta de visita y enviándola…',
		saveOnly: 'Solo guardar',
		save: 'Guardar',
		problem: 'No se ha podido guardar tu tarjeta de visita. Inténtalo de nuevo.',
		// the link opened again after the person chose (OnBoarding.svelte): no form, what was done
		again: {
			title: 'Ya has aceptado esta invitación',
			shared: '{name} tiene tu tarjeta de visita.',
			sharing: 'Tu tarjeta de visita le llega a {name} en cuanto responda el otro teléfono.',
			only: 'Has guardado tu tarjeta de visita sin compartirla: {name} no la tiene.',
			saved: 'Tu tarjeta de visita está guardada.',
			contacts: 'A mis contactos',
			change: 'Cambiar lo que recibe {name}'
		},
		// the link taken under another identity, or by somebody it was passed on to (OnBoarding.svelte)
		taken: {
			title: 'Esta invitación ya se ha aceptado',
			you: '¿Has sido tú? Entonces {name} tiene tu tarjeta de visita. Tu libreta de direcciones está donde la aceptaste: en el navegador de tu teléfono o en la app de tu pantalla de inicio. Ábrela allí o inicia sesión con tu llave de acceso.',
			youNameless: '¿Has sido tú? Entonces tu tarjeta de visita ya se ha enviado. Tu libreta de direcciones está donde la aceptaste: en el navegador de tu teléfono o en la app de tu pantalla de inicio. Ábrela allí o inicia sesión con tu llave de acceso.',
			again: '¿Ya no está allí, o ha sido otra persona? Entonces continúa aquí: se pregunta a {name} si quiere compartir.',
			againNameless: '¿Ya no está allí, o ha sido otra persona? Entonces continúa aquí: se pregunta a la persona que te ha invitado si quiere compartir.',
			continue: 'Continuar aquí'
		},
		// a link for a post that its inviter withdrew (#298)
		withdrawn: {
			title: 'Este enlace se ha retirado',
			text: '{name} ha retirado este enlace. Pide uno nuevo a {name}.',
			textNameless: 'La persona que compartió este enlace lo ha retirado. Pídele uno nuevo.'
		}
	},
	// the terms of use, the privacy policy and the imprint (lib/legal/, LegalPage.svelte, AcceptTerms.svelte)
	legal: {
		back: 'Atrás',
		updated: 'Última actualización: {date}',
		others: 'Otros textos legales',
		terms: 'Condiciones de uso',
		privacy: 'Privacidad',
		imprint: 'Aviso legal',
		// the checkbox before an address book starts; the privacy policy is linked, not agreed to
		accept: { before: 'Acepto las ', after: '.', privacyBefore: 'Cómo trata deContact los datos: ', privacyAfter: '.' }
	},
	// how anybody checks that this is the published app (VerifyNote.svelte)
	verify: {
		title: '¿Es esta la app auténtica? Compruébalo.',
		text: 'El código de esta app es público. Puedes comprobar por ti mismo si este sitio sirve exactamente lo que se publicó a partir de él, con unos pocos pasos que cualquiera puede seguir.',
		link: 'Cómo comprobarlo',
		forged:
			'Mejor abre la guía tú mismo en GitHub ({repository}): una app falsificada podría enlazar desde aquí a cualquier sitio.'
	},
	gate: {
		title: 'Tu libreta de direcciones que se mantiene al día sola',
		// the start screen says what deContact is, what it is good for, and why it asks for a
		// passkey (#110); the examples are behind "Why is this useful?"
		tagline: 'se actualiza sola · local · peer-to-peer',
		lead: 'Intercambias tarjetas de visita por código QR, y tus contactos reciben cada cambio automáticamente.',
		useful: 'Así pueden seguir localizándote aunque te mudes o cambies de trabajo.',
		// the four whose address books people know; what the sentence does not say about them is in
		// docs/threat-model.md ("Not stored with Google, Apple, Microsoft or Meta")
		private:
			'Tus datos de contacto no se guardan en Google, Apple, Microsoft ni Meta. Están cifrados de extremo a extremo: nadie más que tú y tus contactos puede leerlos.',
		why: 'Una llave de acceso abre tu libreta de direcciones: sin cuenta ni contraseña.',
		usefulTitle: '¿Por qué es útil?',
		usefulText:
			'Es fácil perder el contacto con la gente que conoces en un congreso, en un curso, en la universidad o en el trabajo: después te mudas, cambias de trabajo, de número de teléfono o de correo electrónico, o dejas una red social. Con deContact, reciben tus nuevos datos automáticamente, y tú los suyos.',
		otherWays: 'Otras formas de abrirla',
		legacySeedRemoved:
			'Ahora deContact abre tu identidad con una llave de acceso. La frase semilla guardada en este navegador se ha eliminado; su DID y su libreta de direcciones no se conservan.',
		unsupported: 'Este navegador no puede usar llaves de acceso.',
		askNewTitle: 'Esta llave de acceso no abre ninguna libreta de direcciones que hayamos podido encontrar',
		askNewText:
			'Si creaste tu libreta de direcciones de deContact con esta llave de acceso en esta pantalla, continúa: la misma identidad y la misma libreta de direcciones vuelven desde la red. Si con ella protegiste una libreta de direcciones después de un enlace de invitación, no continúes, porque así empieza una libreta nueva y vacía: puede que el registro de su caja fuerte aún no haya llegado a la red, así que vuelve a mirar en un momento. Si no, cancela y abre un enlace de dispositivo, importa un archivo de caja fuerte o usa tus palabras de recuperación.',
		continueWithPasskey: 'Continuar con esta llave de acceso',
		lookAgain: 'Volver a mirar',
		installedHint:
			'Aquí deContact empieza vacío: la app de la pantalla de inicio no conserva nada de Safari. Inicia sesión con la llave de acceso con la que protegiste tu libreta de direcciones, la última que creaste, y tu libreta de direcciones vuelve desde la red.',
		// installed before the address book was secured: there is no passkey to sign in with yet
		installedNotSecured:
			'¿Aún no la has protegido? Vuelve a Safari, donde tu libreta de direcciones sigue abierta, protégela allí con una llave de acceso y luego abre esta app de nuevo.',
		onboardingHint: 'Crea una llave de acceso para abrir tu propia libreta de direcciones; después llegan los datos de contacto.',
		handedOver:
			'Hay lista una caja fuerte de otro dispositivo: ábrela con una de sus llaves de acceso o con las palabras de recuperación.',
		unlock: 'Desbloquear con llave de acceso',
		anotherPasskey: 'Usar otra llave de acceso',
		// a passkey of a former passkey domain, or of this address only (passkey-domains.js)
		olderPasskey: 'Usar una llave de acceso de {domain}',
		passkeyName: 'Nombre de la nueva llave de acceso (opcional)',
		passkeyNamePlaceholder: 'p. ej., Portátil',
		create: 'Crear una libreta de direcciones nueva',
		signIn: 'Iniciar sesión con una llave de acceso existente',
		restoreWords: 'Restaurar con palabras de recuperación',
		wordsLabel: 'Tus 24 palabras de recuperación',
		openWithWords: 'Abrir con palabras de recuperación',
		chooseFile: 'Abrir un archivo de caja fuerte de otro dispositivo',
		opening: 'Abriendo la caja fuerte…',
		noneCreated:
			'No se ha creado ninguna libreta de direcciones. Abre un enlace de dispositivo, importa un archivo de caja fuerte o usa tus palabras de recuperación.',
		noVault: 'Este archivo no contiene ninguna caja fuerte de deContact.'
	},
	passkeys: {
		hint: 'Cada una abre la misma caja fuerte y, con ella, la misma identidad y libreta de direcciones.',
		recoveryWords: 'Palabras de recuperación',
		openedNow: '{label} (en uso en esta sesión)',
		added: 'añadida el {date}',
		reallyRemove: 'Sí, quitar {label}',
		keep: 'Conservar',
		remove: 'Quitar {label}',
		name: 'Nombre de la nueva llave de acceso (opcional)',
		namePlaceholder: 'p. ej., Llave de seguridad',
		add: 'Añadir una llave de acceso',
		// a passkey that belongs to another domain than the one new passkeys are made for (passkey-domains.js)
		domain: 'de {domain}',
		writeDown:
			'Anota estas 24 palabras, en este orden, y guárdalas en un lugar seguro. Solo se muestran ahora y no se almacenan en ningún sitio.',
		oldWordsStay:
			'Tus palabras antiguas siguen abriendo copias anteriores de los datos de tu caja fuerte y, con ellas, tu identidad. Destrúyelas en cuanto hayas anotado estas.',
		wroteDown: 'He anotado las palabras',
		keepWords: 'Conservar estas palabras de recuperación',
		replaceWords: 'Reemplazar las palabras de recuperación',
		setUpWords: 'Configurar palabras de recuperación',
		linkDevice: 'Vincular otro dispositivo',
		download: 'Descargar archivo de caja fuerte',
		linkHint:
			'Abre este enlace en el otro dispositivo y desbloquea allí con una de las llaves de acceso o con las palabras de recuperación. El registro de la caja fuerte no contiene ningún secreto.',
		deviceLink: 'Enlace de dispositivo',
		deviceLinkQr: 'Código QR del enlace de dispositivo',
		// whether a relay holds the address book and the vault record (PasskeySettings.svelte)
		onRelay: {
			asking: 'Preguntando a los relays si guardan tu libreta de direcciones y tu caja fuerte…',
			held: 'Un relay guarda tu libreta de direcciones y tu caja fuerte, para cada llave de acceso y para las palabras de recuperación: un dispositivo vacío las encuentra.',
			notHeld:
				'Ahora mismo ningún relay guarda tu libreta de direcciones ni tu caja fuerte, así que un dispositivo vacío no las encontraría con una llave de acceso ni con las palabras de recuperación. Deja la app abierta y conectada un momento, o descarga el archivo de caja fuerte.',
			again: 'Preguntar de nuevo a los relays'
		}
	},
	// the passkey after the exchange (#97): a temporary identity until it is secured
	secure: {
		// where the person is after the invitation: the card saved, the passkey, installing (SecureOffer.svelte)
		way: { label: 'Tus próximos pasos', saved: 'Tarjeta guardada', secure: 'Proteger con llave de acceso', install: 'Instalar la app' },
		title: {
			one: '¿Conservar este contacto?',
			other: '¿Conservar estos contactos?'
		},
		text: 'Protege tu libreta de direcciones con una llave de acceso. Hasta entonces solo vive en esta pestaña: si la cierras, pierdes tu parte del intercambio.',
		button: 'Proteger con llave de acceso',
		notNow: 'Ahora no',
		busy: 'Creando la llave de acceso…',
		settingsTitle: 'Aún sin proteger',
		settingsText: 'Esta libreta de direcciones solo vive en esta pestaña. Protégela con una llave de acceso para volver a abrirla más adelante.',
		installTitle: 'Un paso más: instalar deContact',
		installWhy: 'Una vez instalada, tus contactos se quedan en este teléfono, y sus nuevas direcciones y números te llegan solos, sin un servidor al que pertenezcan.',
		words: 'Anotar palabras de recuperación',
		signIn: '¿Ya tienes una llave de acceso de deContact? Inicia sesión',
		// an iPhone: the installed app keeps its address book apart from Safari's
		signInHere: '¿Ya usas deContact en este dispositivo? Inicia sesión y esta tarjeta de visita pasa a tu libreta de direcciones.',
		signInWithPasskey: 'Iniciar sesión con llave de acceso'
	},
	// recovery words and a second passkey, once the address book has grown (SafeguardsOffer.svelte, safeguards.js)
	safeguards: {
		title: { one: '{count} contacto: mantenlo a salvo', other: '{count} contactos: mantenlos a salvo' },
		text: 'Si esta llave de acceso se perdiera, las palabras de recuperación en papel o una segunda llave de acceso (otro dispositivo, una llave de seguridad) vuelven a abrir tu libreta de direcciones.',
		passkey: 'Añadir una segunda llave de acceso',
		later: 'Más tarde',
		settings: 'Las dos opciones están también en Ajustes → Llaves de acceso y recuperación.'
	},
	// opened with a passkey of a former passkey domain (PasskeyMove.svelte, passkey-domains.js)
	passkeyMove: {
		text: 'Tu llave de acceso pertenece a {domain}. Crea también una para {current}: abre tu libreta de direcciones aquí y en las demás apps de este tipo.',
		move: 'Crear la nueva llave de acceso',
		later: 'Más tarde',
		done: 'Listo: a partir de ahora, tu nueva llave de acceso abre tu libreta de direcciones.',
		refused: 'Este navegador aún no puede crear esa llave de acceso aquí. Tu llave de acceso sigue funcionando.'
	},
	// an invitation that opened in one instance, for whoever uses another (OpenElsewhere.svelte)
	elsewhere: {
		lead: '¿Usas otra app de este tipo y el inicio de sesión de arriba no encuentra tu llave de acceso? Abre la invitación allí:',
		open: 'Abrir en {name}'
	},
	// an invitation that opened in an app's own browser (in-app-browser.js)
	inApp: {
		title: 'Esta tarjeta de visita se abre mejor en {browser}',
		titleBrowser: 'Esta tarjeta de visita se abre mejor en tu navegador',
		where: 'Estás en el navegador integrado de {app}.',
		whereNameless: 'Estás en el navegador integrado de una app.',
		// the link is good once without asking: what opens here does not stay, so the hint comes before the card
		why: 'Para conservar la tarjeta, abre el enlace en {browser}: aquí las llaves de acceso no suelen funcionar, así que la tarjeta no se quedaría contigo. Tampoco se puede instalar deContact desde aquí.',
		whyBrowser: 'Para conservar la tarjeta, abre el enlace en tu navegador: aquí las llaves de acceso no suelen funcionar, así que la tarjeta no se quedaría contigo. Tampoco se puede instalar deContact desde aquí.',
		open: 'Abrir en {browser}',
		openBrowser: 'Abrir en el navegador',
		copy: 'Copiar el enlace',
		copied: 'Copiado. Pégalo en la barra de direcciones de {browser}.',
		copiedBrowser: 'Copiado. Pégalo en la barra de direcciones de tu navegador.',
		copyByHand: 'Aquí no se puede copiar. Selecciona el enlace y cópialo:',
		link: 'El enlace de invitación',
		menu: 'O usa el menú de esta app (⋯ o la brújula): “Abrir en el navegador”.',
		continue: 'Continuar aquí'
	},
	wordsProblem: {
		count: { one: 'Es 1 palabra; hacen falta exactamente 24.', other: 'Son {count} palabras; hacen falta exactamente 24.' },
		unknown: 'La palabra {position} (“{word}”) no es una palabra de recuperación.',
		quoted: '“{word}”',
		or: ' o ',
		meant: '¿Querías decir {words}?',
		more: { one: '1 palabra más no es una palabra de recuperación.', other: '{count} palabras más no son palabras de recuperación.' },
		checksum: 'Las 24 son palabras de recuperación, pero no encajan entre sí: probablemente una se copió mal o dos están intercambiadas.'
	},
	// how many of the 24 words are typed. `one` takes the number too: French counts none as one
	wordsCount: { one: '{count} de 24 palabras', other: '{count} de 24 palabras' },
	passkeyProblem: {
		cancelledOrTimedOut: 'La solicitud de la llave de acceso se ha cancelado o ha tardado demasiado.',
		// added on an iPhone or iPad, and on Android (identity/passkeys.js passkeyProblem)
		hintIos: 'Si vuelve a pasar: comprueba en Ajustes → Contraseñas que el llavero de iCloud puede guardar llaves de acceso, y abre deContact directamente en Safari, no dentro de otra app.',
		hintAndroid: 'Si vuelve a pasar: comprueba que el teléfono tiene bloqueo de pantalla y que el Gestor de contraseñas de Google puede guardar llaves de acceso, y abre deContact directamente en Chrome, no dentro de otra app.',
		alreadyThere: 'Este dispositivo ya tiene una llave de acceso para esta libreta de direcciones: úsala para iniciar sesión.',
		cancelled: 'Cancelado.',
		noPrf:
			'Esta llave de acceso no puede derivar un secreto (no admite PRF). Usa otra llave de acceso, un gestor de contraseñas o una llave de seguridad con PRF.',
		// on an iPhone or iPad instead of noPrf (identity/passkeys.js passkeyProblem)
		noPrfIos:
			'Esta llave de acceso no puede derivar un secreto (no admite PRF). En un iPhone o iPad solo puede hacerlo una llave de acceso del llavero de iCloud (iOS 18 o posterior): allí deContact no puede usar una llave de seguridad como una YubiKey, porque iOS no le pasa esta solicitud.',
		slotRemoved: 'Esta llave de acceso se ha quitado de la libreta de direcciones guardada aquí.',
		locked: 'Esta llave no abre la libreta de direcciones.',
		slotExists: 'Esta llave de acceso ya abre una libreta de direcciones aquí.',
		slotInUse:
			'Lo que ha abierto la caja fuerte en esta sesión no se puede quitar ni reemplazar ahora. Abre primero la caja fuerte con otra llave de acceso.',
		storeUnreadable: 'La caja fuerte guardada en este navegador no se puede leer; se ha dejado como está.',
		// the words are right, but nothing they open is here, in a file or with a relay (session.js unlockWithWords)
		wordsNoVault:
			'No se ha encontrado ninguna libreta de direcciones para estas palabras de recuperación: ni en este navegador, ni la tiene ningún relay ahora mismo. En un dispositivo donde tu libreta de direcciones esté abierta, descarga el archivo de caja fuerte o abre un enlace de dispositivo (Ajustes → Llaves de acceso y recuperación), ábrelo aquí y vuelve a escribir las palabras. O bien son palabras antiguas, reemplazadas desde entonces.'
	},
	// what <passkey-step-dialog> says before the passkey prompts deContact asks for
	passkeyStep: {
		create: {
			title: 'Ahora crea tu llave de acceso',
			why: 'Tu dispositivo crea una llave de acceso para esta app, con Touch ID o tu PIN, por ejemplo.'
		},
		prf: {
			title: 'Ahora, la clave de tus datos',
			why: 'Tu llave de acceso le da a la app un secreto, y de él sale la clave de tus datos.'
		}
	},
	// other apps paired with this address book (lib/apps, docs/connected-apps.md)
	apps: {
		intro: 'Las apps que conectas, como una app de facturación, pueden buscar en todos tus contactos, también familia y amigos, leer la tarjeta completa de un contacto, añadir contactos nuevos, crear enlaces a formularios con las plantillas que hayas añadido y ver qué apps te muestran tus contactos. Solo acceden a tu libreta de direcciones mientras deContact está abierto en este dispositivo, y solo después de que confirmes quién las usa.',
		notSecured: 'Primero protege tu libreta de direcciones con una llave de acceso. Después podrás conectar apps.',
		connectWithLink: 'Conectar con un enlace',
		connectWithCode: 'Conectar con un código',
		link: {
			title: 'Un enlace para una app',
			help: 'Abre el enlace en la app o escanea el código con ella. Después escribe aquí los seis dígitos que muestra la app.',
			label: 'Enlace para la app',
			qr: 'Código QR del enlace para la app',
			until: 'Funciona una vez, hasta {time}.',
			copy: 'Copiar enlace',
			copied: 'Copiado',
			close: 'Cerrar'
		},
		window: {
			title: 'Las apps pueden preguntar durante dos minutos',
			help: 'En la app, añade esta libreta de direcciones con la dirección de abajo y conecta. Después escribe aquí los seis dígitos que muestra la app.',
			address: 'Dirección de esta libreta de direcciones',
			until: 'Abierto hasta {time}.',
			close: 'Cerrar ahora'
		},
		list: 'Apps conectadas',
		none: 'Aún no hay ninguna app conectada.',
		usedBy: 'Usada por {who}',
		you: 'ti',
		connected: 'Conectada el {date}',
		lastUsed: 'Último uso el {date}',
		neverUsed: 'Aún sin usar',
		disconnect: 'Desconectar',
		scopes: {
			'contacts:card:search': 'Buscar en todos tus contactos por nombre, organización o ciudad',
			'contacts:card:read': 'Leer la tarjeta completa de un contacto',
			'contacts:card:create': 'Añadir contactos nuevos a tu libreta de direcciones, marcados con el nombre de la app, también mientras está cerrada (esperan sellados en un relay); nunca cambiar ni quitar ninguno',
			'contacts:form-link:create': 'Crear enlaces a formularios con las plantillas que hayas añadido, con los que alguien añade su tarjeta a tu libreta de direcciones',
			'contacts:app:read': 'Ver qué apps te muestran tus contactos, con los nombres de tus contactos'
		},
		request: {
			title: '{app} quiere conectarse',
			who: 'Usada por {who}',
			device: 'Dispositivo {peer}',
			asks: 'Pide lo siguiente (desmarca lo que no deba hacer):',
			noScope: 'Deja al menos una opción marcada, o rechaza.',
			code: 'Código que muestra la app',
			codeHelp: 'Seis dígitos. Conecta solo si son los que muestra la app.',
			wrongCode: 'Ese no es el código que muestra la app. Míralo de nuevo, o rechaza.',
			connect: 'Conectar',
			decline: 'Rechazar'
		}
	},
	// the apps we show on our card, and those a contact shows us (#341, lib/card/card-apps.js)
	cardApps: {
		title: 'Apps en tu tarjeta de visita',
		intro: 'Muestra a tus contactos qué apps usas, como una app de facturación. Así sus apps pueden ofrecer trabajar con las tuyas. Nadie ve una app hasta que marques quién la ve.',
		online: 'Quien ve aquí una app también puede averiguar si está abierta en ese momento.',
		none: 'Aún no hay ninguna app en tu tarjeta de visita.',
		offers: 'Ofrece: {extensions}',
		shownTo: 'Quién ve {name}',
		noCircle: 'Contactos sin círculo',
		remove: 'Quitar',
		removeNamed: 'Quitar {name}',
		add: {
			title: 'Añadir una app',
			help: 'Busca en la app el enlace para compartirla (a menudo en “Compartir” o “Conectar”), cópialo y pégalo aquí. El enlace dice dónde está la app y qué ofrece. No contiene ningún secreto.',
			link: 'Enlace de la app',
			label: 'Nombre que ven tus contactos',
			labelPlaceholder: 'Facturas',
			button: 'Añadir'
		},
		problem: {
			invitation: 'Esto es una invitación para conectar. Quien lea tu tarjeta podría conectarse con ella. Pega en su lugar el enlace que la app muestra para compartir.',
			link: 'Esto no es el enlace de una app. Un enlace así empieza por web+ucep:peer, o es una dirección web que contiene uno.',
			extension: 'Este enlace no dice qué ofrece la app. Copia el enlace que la app muestra para compartir.',
			label: 'Ponle a la app un nombre de 1 a 60 caracteres.',
			known: 'Esta app ya está en tu tarjeta de visita.',
			full: 'En tu tarjeta de visita caben 8 apps como máximo. Quita una primero.',
			save: 'No se pudo guardar. Inténtalo de nuevo.'
		},
		theirs: {
			title: 'Apps que usa {name}',
			titleNameless: 'Apps que usa este contacto',
			help: 'Tu contacto te muestra estas apps para que tus apps puedan ofrecer trabajar con ellas. Nada se conecta por sí solo.',
			copy: 'Copiar enlace',
			copied: 'Copiado'
		}
	},
	settings: {
		did: 'DID',
		didHelp: 'Derivado de tu caja fuerte de llaves de acceso: el mismo para todas tus llaves de acceso',
		peerId: 'PeerId (LibP2P)',
		peerIdHelp: 'Cada dispositivo tiene un ID de peer único, independiente de tu identidad',
		peers: 'Peers conectados',
		peersHelp: 'Es el número de peers conectados en nuestra red peer-to-peer',
		webrtc: 'WebRTC',
		webrtcHelp: 'Conexiones directas con otros navegadores. Desactivado: solo a través del relay.',
		// a browser without WebRTC, e.g. Firefox with media.peerconnection.enabled off (webrtc-support.js)
		webrtcMissing: 'Este navegador no ofrece WebRTC o lo tiene desactivado: a los demás navegadores se llega a través del relay.',
		// the network reads WebRTC only when it starts (NetworkSettings.svelte)
		webrtcAfterReload: 'Se aplica al recargar.',
		reloadNow: 'Recargar ahora',
		webrtcSecureFirst: 'Se aplica al recargar. Protege antes tu libreta de direcciones: hasta entonces solo vive en esta pestaña, y al recargar se perdería.',
		// a relay of the person's own (#228, OwnRelays.svelte, lib/network/own-relays.js)
		ownRelay: {
			title: 'Tu propio relay',
			help: 'Un relay conecta tus dispositivos con los de tus contactos y guarda tu libreta de direcciones mientras tus dispositivos están apagados. Además de los relays integrados, deContact puede usar uno que gestionas tú o alguien de tu confianza. Tu tarjeta de visita lo indica entonces, para que tus otros dispositivos y las apps de tus contactos también lo usen.',
			guide: 'Cómo poner en marcha un relay propio',
			// the guide's first step: the relay's RELAY_OWNER_DIDS
			did: 'A un relay que configuras se le dice para quién funciona: necesita tu DID en sus ajustes.',
			copyDid: 'Copiar mi DID',
			address: 'La dirección del relay',
			addressHelp: 'Pega lo que muestra el relay. Empieza por /dns4/ o /ip4/ y termina con /p2p/ y el ID de peer del relay. Puedes pegar varias direcciones: deContact toma las que un navegador puede usar.',
			add: 'Comprobar y guardar',
			step: {
				dialling: 'Conectando con el relay…',
				asking: 'Pidiendo al relay que guarde tu libreta de direcciones…'
			},
			saved: 'Guardado. A partir de ahora, deContact se conecta primero a este relay, y tu tarjeta de visita lo indica: tus otros dispositivos también lo usan, y tus contactos te encuentran a través de él.',
			waiting: 'aún sin conectar',
			remove: 'Quitar',
			removeOf: 'Quitar el relay {id}',
			full: 'Puedes tener como máximo {max} relays propios. Quita uno para introducir otro.',
			error: {
				empty: 'Introduce la dirección del relay.',
				notAddress: 'Esto no es una dirección de relay. Una empieza por /dns4/ o /ip4/ y termina con /p2p/ y un ID de peer.',
				noPeerId: 'La dirección no dice qué relay es: al final faltan /p2p/ y el ID de peer del relay.',
				notWebSocket: 'Un navegador no puede conectarse a esta dirección. Usa la que contiene /tls/ws o /wss.',
				insecure: 'Esta dirección no está cifrada (/ws). deContact solo se conecta a un relay por una dirección cifrada, con /tls/ws o /wss: el relay necesita un certificado.',
				full: 'Puedes tener como máximo {max} relays propios. Quita uno para introducir otro.',
				notStarted: 'La red aún no se ha iniciado. Inténtalo de nuevo en un momento.',
				unreachable: 'El relay no ha respondido en esta dirección.',
				notRelay: 'Algo responde en esta dirección, pero no retransmite conexiones.',
				noBooks: 'El relay responde, pero no guarda tu libreta de direcciones. O no guarda ninguna libreta de direcciones de deContact (tiene que funcionar con el controlador de acceso de deContact), o solo las del círculo de contactos de quien lo gestiona, y tú no estás en él.'
			}
		},
		dropFollowers: 'Borrar las DB de seguidos y seguidores',
		dropAddressBook: 'Borrar la DB de direcciones',
		// the sections of Settings, each a page of its own (#110)
		sections: {
			appearance: 'Apariencia',
			security: 'Llaves de acceso y recuperación',
			circles: 'Círculos',
			apps: 'Apps conectadas',
			forms: 'Enlaces a formularios',
			network: 'Red',
			// what only a developer needs
			developer: 'Desarrollo'
		},
		sectionsLabel: 'Secciones de Ajustes',
		// back to the list, where it is not beside the section
		back: 'Todos los ajustes',
		// the line under each section in the list: where it stands
		state: {
			appearance: '{theme} · {accent}',
			theme: {
				system: 'claro u oscuro, como el dispositivo',
				light: 'Claro',
				dark: 'Oscuro'
			},
			security: '{passkeys} · {words}',
			passkeys: { one: '{count} llave de acceso', other: '{count} llaves de acceso' },
			words: 'palabras de recuperación configuradas',
			noWords: 'sin palabras de recuperación',
			notSecured: 'Aún sin proteger: solo esta pestaña',
			circles: '{circles} · códigos nuevos: {newCodes}',
			circleCount: { one: '{count} círculo', other: '{count} círculos' },
			wholeCard: 'tu tarjeta completa',
			apps: { one: '{count} app conectada', other: '{count} apps conectadas' },
			noApps: 'Ninguna app conectada',
			forms: '{templates} · {open}',
			formTemplates: { one: '{count} plantilla de formulario', other: '{count} plantillas de formulario' },
			openLinks: { one: '{count} enlace abierto', other: '{count} enlaces abiertos' },
			noOpenLinks: 'ningún enlace abierto',
			network: '{peers} · {webrtc}',
			webrtcOn: 'WebRTC activado',
			webrtcOff: 'WebRTC desactivado',
			developer: 'DID, ID de peer, borrar las bases de datos'
		},
		drop: 'Borrar',
		dropFollowersTitle: '¿Borrar las copias de otras libretas de direcciones?',
		dropFollowersText: 'Este dispositivo olvida sus copias de las libretas de direcciones de tus contactos. Tu propia tarjeta de visita y tus llaves de acceso se quedan.',
		dropAddressBookTitle: '¿Borrar tu libreta de direcciones en este dispositivo?',
		dropAddressBookText: 'Este dispositivo olvida tu libreta de direcciones: tu tarjeta de visita y tus contactos. Lo que otros dispositivos y relays guarden de ella se queda.'
	},
	// the toasts: sentences, without hashes, DIDs or command names (those go to the console, #110)
	notify: {
		contactAdded: 'Guardado en tu libreta de direcciones.',
		// another place was opened while the card form had changes (operations.js leaveMyCard)
		cardChangesWait: 'Tus cambios aún no están guardados. Te esperan en “Mi tarjeta de visita”.',
		cardUpdated: 'Tu tarjeta de visita está actualizada. Tus contactos reciben la nueva versión automáticamente.',
		cardUpdatedWithChangesElsewhere: 'Tu tarjeta de visita está actualizada. Mientras tanto había cambiado en otro lugar, en otro dispositivo o por la app: esos cambios también se conservan.',
		cardChangedTooMany: 'Mientras tanto se han añadido tarjetas de visita en otro dispositivo. Ahora hay más de cinco: quita las que no necesites y luego actualiza.',
		contactUpdated: 'Guardado.',
		contactRemoved: 'Se ha quitado a {name}: ya no recibe tus actualizaciones.',
		contactRemovedNameless: 'Quitado: ya no recibe tus actualizaciones.',
		contactRemovedKept: 'Se ha quitado a {name}. Conserva tu tarjeta de visita.',
		contactRemovedKeptNameless: 'Quitado. Conserva tu tarjeta de visita.',
		sharingStopped: 'Ya no compartes tu tarjeta de visita con {name}.',
		sharingStoppedNameless: 'Ya no compartes tu tarjeta de visita allí.',
		merged: 'Se han combinado las entradas de {name}.',
		mergedNameless: 'Entradas combinadas.',
		contactDeleted: 'Se ha eliminado {name}.',
		contactDeletedNameless: 'Eliminado.',
		invitationCopied: 'Enlace de invitación copiado.',
		addressCopied: 'Código copiado. La otra persona lo pega en Intercambio.',
		didCopied: 'Tu DID se ha copiado.',
		cardAddressCopied: 'Dirección copiada.',
		cardTooLong: 'No se ha guardado: un campo es demasiado largo. Está marcado en el formulario.',
		noteSaved: 'Nota guardada.',
		circleChanged: 'Guardado. Recibe lo que muestra este círculo.',
		fontTooLarge: 'No se ha guardado: la fuente {name} es demasiado grande para tu tarjeta, incluso solo con sus letras. Elige otra.',
		fontProblem: 'No se ha guardado: no se ha podido usar una fuente de tu tarjeta.',
		businessCardChanged: 'Guardado. A partir de ahora recibe esta tarjeta de visita.',
		circlesSaved: 'Círculos guardados. Tus contactos reciben lo que muestra su círculo.',
		cardAppsSaved: 'Guardado. Tus contactos reciben las apps que ve su círculo.',
		mainBusinessCard: 'Guardado. Quien recibía tu tarjeta de visita principal recibe esta a partir de ahora.',
		requestSent: 'Solicitud enviada. Su tarjeta de visita llega en cuanto responda.',
		// the code of somebody we have, scanned or pasted again (#263)
		requestKnown: '{name} ya está en tus contactos. Su tarjeta de visita se mantiene al día sola.',
		requestKnownNameless: 'Este contacto ya está en tu libreta de direcciones. Su tarjeta de visita se mantiene al día sola.',
		requestNotDelivered: 'Aún no ha llegado. La app sigue intentándolo mientras está abierta.',
		noDevice: 'Este código no indica ningún dispositivo. Escanea el código QR de la persona a la que quieres preguntar.',
		noContactAddress: 'Esto no es un código de deContact. Escanea el código QR de la persona a la que quieres preguntar.',
		cardWritten: 'Tu tarjeta de visita va de camino a {name}.',
		cardWrittenNameless: 'Tu tarjeta de visita va de camino.',
		designsOffered: '{name} ha creado diseños de tarjeta de visita para ti. Te esperan en “Mi tarjeta de visita”.',
		designsOfferedNameless: 'Un contacto ha creado diseños de tarjeta de visita para ti. Te esperan en “Mi tarjeta de visita”.',
		requestDeclined: 'Rechazada. No recibe tu tarjeta de visita.',
		postAnswers: 'Alguien ha respondido a tu enlace para una publicación. Las respuestas te esperan en Intercambio.',
		openedWithWords: 'Abierta con tus palabras de recuperación. Añade una llave de acceso para este dispositivo en Ajustes.',
		passkeyAdded: 'Llave de acceso añadida. Abre la misma libreta de direcciones.',
		slotRemoved: 'Hecho: ya no abre tu libreta de direcciones.',
		wordsKept: 'Ahora tus palabras de recuperación también abren tu libreta de direcciones.',
		secured: 'Tu libreta de direcciones está protegida con una llave de acceso.',
		// a request came with an invitation link that is not good: the dialog asks instead
		invitationLink: {
			malformed: 'Ha llegado una solicitud con un enlace de invitación dañado, así que decides tú.',
			notOurs: 'Ha llegado una solicitud con un enlace de invitación que no es tuyo, así que decides tú.',
			expired: 'Ha llegado una solicitud con un enlace de invitación caducado, así que decides tú.',
			notIssuedHere: 'Ha llegado una solicitud con un enlace de invitación de otro dispositivo, así que decides tú.',
			alreadyUsed: 'Ha llegado una solicitud con un enlace de invitación que ya se había usado, así que decides tú.',
			other: 'Ha llegado una solicitud con un enlace de invitación que no se puede usar, así que decides tú.'
		}
	},
	// a card as a vCard for the phone's own address book (VCardButton.svelte, lib/card/vcard.js, #146)
	merge: {
		title: 'Combinar',
		lead: 'Una persona con dos identidades. ¿Qué entrada se queda?',
		seen: 'visto por última vez el {value}',
		neverSeen: 'aún no visto',
		carried: 'Lo que solo dice la otra entrada pasa a tu nota:',
		nothingCarried: 'La otra entrada no dice nada que esta no diga.',
		noteHeader: 'De la tarjeta anterior:',
		warning: 'La otra entrada se quita: su identidad ya no recibe tus actualizaciones, y tu tarjeta de visita sale de su libreta de direcciones.',
		confirm: 'Combinar'
	},
	// a set of business card designs handed over by a link (#215, card/design-set.js)
	designs: {
		// the receiver (DesignSet.svelte)
		title: 'Diseños para tu tarjeta de visita',
		titleNamed: 'Diseños para tu tarjeta de visita: {name}',
		from: '{name} los ha creado para ti.',
		fromYou: 'Tú has creado esta colección. Esto es lo que muestra el enlace, aquí con tu propia tarjeta.',
		fromUnknown: 'Los ha creado alguien que tiene este enlace. Por mirarlos no se comparte nada tuyo.',
		lead: 'Cada diseño se muestra con tu propia tarjeta. Elige lo que te guste; si cierras esta página, no cambia nada.',
		looking: 'Buscando los diseños…',
		some: '{count} de {of} diseños están aquí; los demás aún están en camino.',
		none: 'No se ha encontrado ningún diseño para este enlace. Puede que el dispositivo que lo creó esté sin conexión y que ningún relay los tenga todavía: inténtalo más tarde.',
		incomplete: 'Han llegado {count} de {of} diseños. Vuelve a abrir el enlace más tarde para ver los demás.',
		badLink: 'Este enlace no está completo. Pídelo de nuevo.',
		noCard: 'Tu tarjeta de visita aún está vacía. Complétala primero: los diseños se muestran con tus propios datos.',
		fillIn: 'Completar mi tarjeta de visita',
		untitled: 'Diseño {n}',
		landscape: 'Horizontal',
		portrait: 'Vertical',
		where: 'Usarlo para',
		newCard: 'Una tarjeta de visita nueva',
		mainCard: 'Mi tarjeta de visita principal',
		name: 'Nombre de la nueva tarjeta de visita',
		take: 'Usar este diseño',
		// the dialog after the tap (DesignChoices.svelte)
		takeTitle: 'Usar “{name}”',
		takeConfirm: 'Usarlo',
		noRoom: 'En tu tarjeta no cabe otra tarjeta de visita: usa el diseño para una que ya tengas o quita una antes.',
		room: 'En tu tarjeta caben {count} tarjetas de visita más.',
		taken: 'Añadido como tarjeta de visita “{name}”.',
		takenFor: 'La tarjeta de visita “{name}” tiene ahora este diseño.',
		takenForMain: 'Tu tarjeta de visita principal tiene ahora este diseño.',
		// asked at once when a design became a new business card (DesignChoices.svelte)
		askMain: '¿Usar “{name}” como tu tarjeta de visita principal? Todas las personas que reciben tu tarjeta principal, y para las que no has elegido otra, la recibirán a partir de ahora.',
		askMainContact: '¿Usar “{name}” como tu tarjeta de visita principal o dársela solo a {contact}? Tu tarjeta principal va a todas las personas para las que no has elegido otra.',
		makeMain: 'Usarla como principal',
		onlyFor: 'Solo para {name}',
		keepOther: 'Dejarla como otra tarjeta',
		madeMain: '“{name}” es ahora tu tarjeta de visita principal. La anterior se queda como otra tarjeta de visita.',
		givenTo: '{contact} recibe “{name}” a partir de ahora. Los demás siguen con tu tarjeta principal.',
		kept: '“{name}” se queda como otra tarjeta de visita. En la página de un contacto eliges qué tarjeta de visita recibe.',
		answerProblem: 'No se ha podido guardar. Inténtalo de nuevo.',
		show: 'Mostrar mis tarjetas de visita',
		problem: 'No se ha podido guardar el diseño.',
		// on My business card, once it is saved (MyCard.svelte)
		waiting: 'Te esperan diseños que alguien ha creado para ti.',
		look: 'Verlos',
		// designs a contact made for us (MyCard.svelte, ContactPage.svelte, card/design-offer.js)
		offered: '{name} ha creado diseños de tarjeta de visita para ti.',
		offeredNameless: 'Un contacto ha creado diseños de tarjeta de visita para ti.',
		offeredNamed: '{name} ha creado diseños de tarjeta de visita para ti: “{set}”.',
		// designs we made for a contact (ContactPage.svelte)
		sent: 'Has creado diseños de tarjeta de visita para este contacto.',
		sentNamed: 'Has creado diseños de tarjeta de visita para este contacto: “{set}”.',
		withdraw: 'Retirarlos',
		sendDesigns: 'Enviar diseños',
		// the maker (ShareDesigns.svelte)
		share: 'Compartir diseños',
		shareTitle: 'Compartir tus diseños',
		shareLead: 'Tus diseños como colección: quien la recibe ve cada diseño con su propia tarjeta y elige lo que le guste. Solo viajan los diseños, nada de tu tarjeta.',
		noDesigns: 'Aún no tienes ningún diseño propio: importa uno hecho por ti con “{where}” en la pestaña Diseño. Abajo puedes recomendar uno de los diseños de la app.',
		toDesign: 'Al diseño de mi tarjeta',
		shareLeadApp: 'Recibe un enlace, ve cada diseño con su propia tarjeta y elige lo que le guste. Solo viajan los diseños, nada de tu tarjeta.',
		// the app's own designs, recommended (card/design-set.js builtinDesigns)
		appDesigns: 'Recomendar uno de los diseños de la app',
		appLead: 'Todos los deContact los tienen: solo viaja cuál es. Quien tenga una app más antigua quizá no vea uno nuevo.',
		recommend: 'Recomendar “{name}”',
		tooMany: 'En una colección para una persona o un enlace caben como máximo {count} diseños.',
		tooManyPublic: 'Una colección admite como máximo {count} diseños.',
		shareLeadContact: 'Para {name}: ve cada diseño con su propia tarjeta y elige lo que le guste. Solo viajan los diseños, nada de tu tarjeta.',
		to: 'Para',
		toAnybody: 'Cualquiera que tenga el enlace',
		toAnybodyHelp: 'Obtienes un enlace para enviarlo tú.',
		toContactHelp: 'Sin enlace que enviar: los diseños aparecen en la página de su tarjeta de visita, en todos sus dispositivos.',
		toPublic: 'Todo el mundo: una colección pública',
		toPublicHelp: 'Una colección en IPFS: cualquiera que tenga su enlace o su CID ve los diseños, y no se puede retirar. Tus dispositivos la reparten mientras están en línea.',
		publish: 'Publicar colección',
		publishing: 'Publicando…',
		setName: 'Nombre de la colección (opcional)',
		setNamePlaceholder: 'p. ej., Tarjetas con arpa',
		include: 'Incluir “{name}”',
		designName: 'Nombre de este diseño',
		fonts: 'Las fuentes de un diseño viajan con él, reducidas a letras latinas, cifras y signos de puntuación. Su licencia tiene que permitirlo.',
		fontsNarrow: 'Una fuente es demasiado grande para todas las letras latinas: solo viajan las letras de tu propia tarjeta. Las demás se muestran con la fuente del sistema.',
		create: 'Crear enlace',
		creating: 'Creando el enlace…',
		sendTo: 'Enviar a {name}',
		sending: 'Enviando…',
		sentTo: 'Los diseños van de camino a {name}. Aparecen en la página de su tarjeta de visita.',
		heldFor: 'Un relay guarda los diseños: {name} puede verlos mientras este dispositivo está sin conexión.',
		notHeldFor: 'Ningún relay ha recogido aún los diseños: {name} puede verlos mientras este dispositivo está en línea.',
		tooLarge: 'Uno de estos diseños es demasiado grande para enviarlo por enlace.',
		createProblem: 'No se ha podido crear el enlace.',
		link: 'Enlace a los diseños',
		copy: 'Copiar enlace',
		copied: 'Enlace copiado',
		send: 'Compartir enlace',
		shareText: 'Diseños de tarjeta de visita para ti',
		handing: 'Entregando los diseños a un relay…',
		held: 'Un relay guarda los diseños: el enlace funciona mientras este dispositivo está sin conexión.',
		notHeld: 'Ningún relay ha recogido aún los diseños: el enlace funciona mientras este dispositivo está en línea.',
		done: 'Listo'
	},
	// a collection of designs on IPFS (#240, card/design-collection.js, DesignCollection.svelte)
	collection: {
		// the page Designs (#324): discover, yours, share
		backToCard: 'Volver a mi tarjeta de visita',
		backToDesigns: 'Todos los diseños',
		designsTitle: 'Diseños',
		designsLead: 'Diseños para tu tarjeta de visita: descubre más, encuentra los tuyos y compártelos.',
		discover: 'Descubrir',
		pasteHint: 'Un enlace a una colección se abre al pegarlo en cualquier lugar de esta página.',
		cidDetails: 'Detalles: abrir una colección por su CID',
		details: 'Detalles',
		yours: 'Tus diseños',
		yoursNone: 'Aún no has publicado ninguna colección. Un diseño propio llega a una tarjeta de visita con “Importar un diseño”.',
		shareTitle: 'Compartir y publicar',
		shareLead: 'Entrega tus diseños a una persona, pásalos con un enlace o publícalos como colección para todo el mundo. El diálogo pregunta para quién.',
		title: 'Una colección de diseños',
		titleNamed: 'Diseños: {name}',
		cid: 'CID o enlace de una colección',
		notACid: 'Esto no es el CID de una colección ni un enlace que lo contenga.',
		open: 'Mostrar',
		noGateway: 'La colección llega de los relays y dispositivos a los que está conectada tu app, y se comprueba con su CID. No se le pide a ningún servidor web.',
		mine: 'Tus colecciones publicadas',
		publishedAt: 'publicada el {date}',
		opened: 'Abiertas recientemente',
		openedAt: 'última vez el {date}',
		forget: 'Quitar “{name}” de la lista',
		openedPrivate: 'Esta lista es solo para ti: está sellada en tu tarjeta y aparece en cada uno de tus dispositivos, pero ningún contacto la recibe.',
		appCollections: 'Las colecciones propias de la app',
		christmas: 'Navidad: siete diseños de siete regiones',
		// a collection of one's own: how it comes about, and how it is passed on (DesignCollection.svelte)
		publishTitle: 'Publicar una colección propia',
		publishStep1: 'Importa tus diseños como archivos SVG en “{where}”, en la pestaña Diseño de tu tarjeta de visita, varios a la vez. Van a “Mis diseños”; tus tarjetas de visita se quedan como están. Después abre “{share}”: ahí están todos tus diseños para elegir.',
		publishStep2: 'En “Para”, elige “{to}”. Marca los diseños, ponle nombre a la colección y publica.',
		publishStep3: 'Recibes un enlace y el CID. Envía el enlace por mensajería o correo electrónico: quien lo abre ve cada diseño con su propia tarjeta. El CID también abre la colección, en “Detalles” de esta página.',
		publishFinal: 'Una colección publicada no se puede retirar ni cambiar: una colección cambiada es una colección nueva, con un CID nuevo.',
		toImport: 'Importar un diseño',
		looking: 'Buscando la colección…',
		incomplete: 'No se han encontrado {count} diseños de esta colección. Puede que el dispositivo que los tiene esté sin conexión: inténtalo más tarde.',
		empty: 'Esta colección no tiene diseños.',
		link: 'Enlace a la colección',
		cidIs: 'CID: {cid}',
		another: 'Abrir otra colección',
		publishedHeld: 'Tus dispositivos reparten la colección mientras están en línea, y también todos los que la han mirado. Tu tarjeta la menciona, así que los relays que guardan tu libreta de direcciones la guardan también, incluso mientras tus dispositivos están sin conexión.',
		problem: {
			'not-found': 'No se ha encontrado la colección. Puede que el dispositivo que la tiene esté sin conexión y que ningún relay la guarde: inténtalo más tarde.',
			'not-a-collection': 'Este CID corresponde a otra cosa, no a una colección de diseños.',
			'too-large': 'Esta colección es más grande de lo que puede ser una colección.',
			'not-json': 'Este CID corresponde a otra cosa, no a una colección de diseños.',
			cid: 'Esto no es el CID de una colección.'
		},
		refused: {
			'too-large': '“{name}” no se muestra: es más grande de lo que puede ser un diseño.',
			'not-a-design': '“{name}” no se muestra: no es un diseño de tarjeta de visita.',
			'not-json': '“{name}” no se muestra: no es un diseño de tarjeta de visita.',
			'not-found': 'No se ha encontrado “{name}”.',
			cid: '“{name}” no se muestra: su archivo no es el que indica su CID.'
		}
	},
	moved: {
		title: 'La invitación continúa en otra pestaña',
		text: 'Has vuelto a abrir el enlace de invitación. Continúa allí, con la misma identidad; puedes cerrar esta pestaña.'
	},
	vcard: {
		save: 'Guardar en mis contactos (vCard)',
		export: 'Exportar como vCard',
		help: 'Una copia para los contactos de tu teléfono. No se actualiza sola: deContact sí.',
		// the card as a picture and as a vCard, through the phone's share sheet (VCardButton.svelte)
		share: 'Compartir como imagen y vCard',
		// under the buttons on one's own card
		helpMine: 'Para quien no tenga deContact. La copia no se actualiza sola: deContact sí.',
		note: 'Guardado desde deContact. Allí está siempre al día: {link}',
		noteNoLink: 'Guardado desde deContact. Allí está siempre al día.'
	},
	// a business card on the whole screen (CardViewer.svelte)
	viewer: {
		open: 'Mostrar la tarjeta de visita de {name} a pantalla completa',
		close: 'Cerrar',
		languages: 'Idiomas de esta tarjeta',
		defaultLanguage: 'Tal como se escribió',
		yourCardFor: 'Tu tarjeta para {name}',
		yourCard: 'Tu tarjeta',
		// a card with two sides and a melody (card-template/builtins.js EXTRAS)
		openMine: 'Mostrar tu tarjeta de visita a pantalla completa',
		cover: 'Portada de la tarjeta de visita',
		coverOf: 'Portada de la tarjeta de visita de {name}',
		turnToCard: 'Dar la vuelta a la tarjeta: la tarjeta de visita',
		turnToCover: 'Dar la vuelta a la tarjeta: la portada',
		tapToTurn: 'Toca la tarjeta para darle la vuelta',
		playMelody: 'Reproducir la melodía',
		stopMelody: 'Detener la melodía',
		// a sound and a film of the card, by IPFS address (card/media.js, #236): fetched only after a tap
		playSound: 'Reproducir el sonido de esta tarjeta ({size})',
		stopSound: 'Detener el sonido',
		playFilm: 'Reproducir el vídeo de esta tarjeta ({size})',
		closeFilm: 'Cerrar el vídeo',
		film: 'Vídeo de la tarjeta de visita',
		fetchingSound: 'Obteniendo el sonido… {percent} %',
		fetchingFilm: 'Obteniendo el vídeo… {percent} %',
		soundNotFound: 'Ahora no se encuentra el sonido: ningún dispositivo de su propietario está en línea y ningún relay lo guarda.',
		filmNotFound: 'Ahora no se encuentra el vídeo: ningún dispositivo de su propietario está en línea y ningún relay lo guarda.',
		soundRefused: 'El sonido no se reproduce: el archivo no es lo que la tarjeta dice que es.',
		filmRefused: 'El vídeo no se reproduce: el archivo no es lo que la tarjeta dice que es.'
	},
	// installing the app (InstallApp.svelte, lib/pwa/install.js, #146)
	install: {
		button: 'Instalar deContact',
		why: 'Así te llegan las actualizaciones de tus contactos, también después de cerrar esta pestaña.',
		secureFirst: 'Primero protege tu libreta de direcciones con una llave de acceso. En un iPhone, la app instalada empieza vacía y se abre con esa llave de acceso.',
		// where the installed app shares the browser's storage (Chrome, Android)
		secureFirstHere: 'Primero protege tu libreta de direcciones con una llave de acceso: hasta entonces solo vive en esta pestaña, y la app instalada se abriría sin ella.',
		wait: 'Tu libreta de direcciones va de camino a un relay. La app instalada la obtiene de allí, así que la instalación se ofrece en cuanto haya llegado.',
		iosAfter: 'La app de la pantalla de inicio empieza vacía. Ábrela con la llave de acceso “{passkey}”: tu libreta de direcciones vuelve desde la red.',
		iosAfterNameless: 'La app de la pantalla de inicio empieza vacía. Ábrela con la llave de acceso con la que protegiste tu libreta de direcciones: vuelve desde la red.',
		// Safari 26 and later (install.js iosInstallSteps)
		iosMenu: 'En Safari, toca el botón con tres puntos o tres líneas junto a la dirección y luego “Compartir”. Desplázate por la lista y toca “Añadir a pantalla de inicio”.',
		// Safari before 26
		iosShare: 'En Safari, toca Compartir (el cuadrado con la flecha) en la barra y luego “Añadir a pantalla de inicio”.',
		// another browser on iOS, or no Safari version said: both ways
		ios: 'En Safari, toca Compartir: el cuadrado con la flecha, o primero el botón con tres líneas o tres puntos junto a la dirección y luego “Compartir”. Desplázate por la lista y toca “Añadir a pantalla de inicio”.',
		// Android, where the browser offered no install dialog: its menu (install.js androidBrowser)
		android: {
			samsung: 'En Samsung Internet, toca el icono de instalación en la barra de direcciones. Si no hay ninguno, abre el menú (≡ abajo a la derecha) y luego “Añadir página a” y “Pantalla de inicio”.',
			chrome: 'En Chrome, abre el menú (⋮ arriba a la derecha) y toca “Instalar aplicación” o “Añadir a pantalla de inicio”. Si ahí dice “Abrir aplicación”, deContact ya está instalado.',
			firefox: 'En Firefox, abre el menú (⋮) y toca “Añadir aplicación a la pantalla de inicio” o “Instalar”.',
			other: 'Abre el menú de tu navegador y toca “Instalar aplicación” o “Añadir a pantalla de inicio”.'
		},
		// an app's own browser (Telegram's, Instagram's): the phone's browser installs
		browser: 'El navegador integrado de una app no puede instalar deContact; el navegador de tu teléfono sí. Abre deContact allí e inicia sesión con tu llave de acceso.',
		browserSecureFirst: 'El navegador integrado de una app no puede instalar deContact; el navegador de tu teléfono sí. Primero protege tu libreta de direcciones con una llave de acceso; después abre deContact allí e inicia sesión con ella.'
	},
	// a new version is out while the app runs (#121, UpdateBanner.svelte)
	update: {
		ready: 'Hay una nueva versión de deContact lista.',
		reload: 'Recargar',
		secureFirst: 'Primero protege tu libreta de direcciones y después recarga: hasta entonces solo vive en esta pestaña.',
		secure: 'Proteger con llave de acceso',
		busy: 'Creando la llave de acceso…',
		notNow: 'Ahora no'
	},
	// the section of a new photo (PhotoCrop.svelte)
	photoCrop: {
		title: 'Elegir el encuadre',
		hint: 'Arrastra la foto para moverla. Pellizca, usa la rueda o el control deslizante para hacer zoom; con el teclado, las flechas la mueven y + y − hacen zoom.',
		section: 'Encuadre de la foto',
		zoom: 'Zoom',
		opening: 'Abriendo la foto…',
		use: 'Usar foto',
		using: 'Preparando la foto…'
	}
};
