// Russian (#89): the keys of en.js, and the forms few and many beside one and other where a text depends on a
// number; a key it lacks shows in English. Placeholders like {name} are filled in by t().
export default {
	// what search engines and link previews read (seo.js), and the picture of the preview
	// (scripts/brand/og-image.html): the page of each language has its own
	meta: {
		title: 'deContact — обновляется сама · локальная · peer-to-peer',
		description:
			'Адресная книга, которая обновляется сама: локальная, peer-to-peer. Отсканируй QR-код, обменяйся визитками — и твои контакты сами остаются актуальными, без сервера, которому они принадлежат.',
		previewDescription: 'Отсканируй QR-код, обменяйся визитками. Твои контакты сами остаются актуальными, без сервера, которому они принадлежат.',
		imageAlt: 'deContact: обмен двумя визитками и слова: обновляется сама, локальная, peer-to-peer.',
		imageLead: 'обновляется сама ·<br />локальная · peer-to-peer',
		noscript: 'Адресная книга, которая обновляется сама: локальная, peer-to-peer. deContact работает в твоём браузере, и ему нужен JavaScript.',
		source: 'Исходный код и документация на GitHub',
		// the page an invitation link leads over (lib/seo.js INVITATION_PAGES): what a messenger shows of it
		invitation: {
			title: 'Тебе прислали визитку',
			description: 'Кто-то отправил тебе свою визитку через deContact. Открой ссылку, чтобы посмотреть её. Если хочешь, отправь в ответ свою. Без учётной записи и без установки.',
			previewDescription: 'Открой ссылку, чтобы посмотреть её. Если хочешь, отправь в ответ свою. Без учётной записи и без установки.',
			imageAlt: 'deContact: обмен двумя визитками и слова: «Тебе прислали визитку».',
			imageLead: 'Тебе прислали<br />визитку'
		}
	},
	// the web app manifest (lib/web-manifest.js): the labels of its screenshots in the install dialog
	manifest: {
		screens: {
			exchange: 'Обмен: покажи свой код или отсканируй чужой',
			code: 'Твой код и то, что приложение для него готовит',
			contacts: 'Твои контакты, которые обновляются сами',
			card: 'Твоя визитка, какой её видят твои контакты'
		}
	},
	// what the app says about its build (AppInfo.svelte)
	about: {
		version: 'Версия {version}',
		versionNext: 'Версия {version} → {next}',
		published: 'опубликовано {date}',
		commit: 'коммит {commit}',
		source: 'Исходный код на GitHub'
	},
	language: {
		label: 'Язык',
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
			ask: 'Нет твоего языка?',
			text: 'Пока deContact говорит на английском, немецком, испанском, французском, хинди, итальянском, русском и китайском. Ещё один язык — это один файл с текстами для перевода, программировать не нужно. Пришли его нам как pull request или по электронной почте.',
			guide: 'Как добавить язык',
			mail: 'Написать письмо',
			subject: 'deContact ещё на одном языке'
		}
	},
	// light or dark (#110, ThemeSwitch.svelte): as the system is set, or a choice
	theme: {
		label: 'Тема',
		system: 'Системная',
		light: 'Светлая',
		dark: 'Тёмная',
		help: 'Системная: светлая или тёмная, как настроено на этом устройстве.'
	},
	// the accent colour (#110, AccentSwitch.svelte): the colour of buttons, links and marks
	accent: {
		label: 'Цвет акцента',
		blue: 'Синий',
		teal: 'Бирюзовый',
		purple: 'Фиолетовый',
		help: 'Цвет кнопок, ссылок и отметок.'
	},
	common: {
		cancel: 'Отмена',
		continue: 'Продолжить',
		close: 'Закрыть',
		ok: 'OK',
		on: 'Вкл.',
		off: 'Выкл.',
		openMenu: 'Открыть меню',
		closeMenu: 'Закрыть меню'
	},
	header: {
		peers: {
			none: 'Нет сети или идёт подключение…',
			seed: 'Seed-узел подключён',
			swarm: 'Рой подключён',
			count: { one: '({count} узел)', few: '({count} узла)', many: '({count} узлов)', other: '({count} узлов)' }
		}
	},
	// which peers, and how they are connected: the header's toggletip and Settings → Network
	// (lib/network/peer-list.js, PeerList.svelte)
	// starting a relay of one's own from the app (RelayStart.svelte, lib/network/relay-start.js)
	relayStart: {
		offer: 'Сейчас ты используешь встроенный релей. Свой собственный принадлежит тебе: он связывает твои устройства и хранит твою адресную книгу, пока они выключены.',
		offerEnter: 'Сейчас ты используешь встроенный релей. Если у тебя работает свой, введи его адрес.',
		start: 'Запустить релей',
		enter: 'Ввести адрес',
		running: 'Твой релей работает',
		notConnected: 'Твой релей',
		manage: 'Управлять',
		started: 'запущен из deContact',
		days: {
			one: 'Кредитов хватит примерно на {count} день',
			few: 'Кредитов хватит примерно на {count} дня',
			many: 'Кредитов хватит примерно на {count} дней',
			other: 'Кредитов хватит примерно на {count} дней'
		},
		settingsEnter: 'Свой уже работает? Введи его адрес ниже.',
		dialog: {
			eyebrow: 'Сеть',
			title: 'Запустить свой релей',
			intro: 'Свой узел-релей: небольшая виртуальная машина, которую ты арендуешь. deContact настроит её и сам впишет её адрес.',
			close: 'Закрыть',
			cancel: 'Отмена'
		},
		connect: {
			title: 'Подключить кошелёк',
			text: 'Узел работает в Aleph Cloud и оплачивается кредитами Aleph из твоего кошелька. Поддерживается MetaMask.',
			none: 'В этом браузере кошелёк не найден. На компьютере нужно расширение MetaMask, на телефоне — браузер в приложении MetaMask.',
			again: 'Искать снова',
			connected: 'Кошелёк {account} подключён',
			button: 'Подключить кошелёк',
			connecting: 'Подключение…'
		},
		costs: {
			title: 'Проверить стоимость',
			server: 'Узел',
			serverSpec: '{vcpus} vCPU · {memory} ГБ ОЗУ',
			perDay: 'Стоимость',
			perDayValue: 'Кредитов в день: {credits}',
			perMonth: 'За 30 дней',
			sources: {
				ratio: 'Кредитов за 1 доллар США: {credits}',
				ratioLink: 'инструмент командной строки Aleph',
				price: 'Цена за час — из',
				priceLink: 'прайс-листа Aleph',
				rate: 'Евро — по справочному курсу ЕЦБ на {date}',
				noRate: 'Не удалось получить курс евро: только доллары.'
			},
			balance: 'Твой баланс',
			balanceValue: 'Кредитов: {credits}',
			lasts: 'Хватит примерно на',
			lastsValue: { one: '{count} день', few: '{count} дня', many: '{count} дней', other: '{count} дней' },
			end: 'Когда кредиты закончатся, релей остановится. Твоя адресная книга останется на твоих устройствах.',
			short: 'Твоих кредитов не хватит и на день. Пополни их на Aleph, прежде чем запускать релей.',
			loading: 'Узнаём стоимость…',
			summary: 'Кредитов в день: {credits} · хватит примерно на {days}',
			back: 'Назад'
		},
		run: {
			title: 'Запустить',
			parts: {
				server: 'Создаём узел',
				relay: 'Запускаем релей',
				dial: 'deContact подключается к нему',
				books: 'Релей хранит твою адресную книгу'
			},
			wait: 'Это может занять несколько минут. Окно можно закрыть: deContact впишет релей, как только он ответит.',
			closeRunning: 'Закрыть, запуск продолжится',
			done: 'Теперь deContact подключается к нему в первую очередь, и он указан в твоей визитке: твои другие устройства тоже будут им пользоваться.',
			view: 'Посмотреть релей',
			failed: 'Не удалось запустить релей.',
			noAnswer: 'Виртуальная машина создана, но узел-релей не ответил вовремя. Проверь позже в разделе «Настройки → Сеть», работает ли он.',
			again: 'Повторить'
		}
	},
	peers: {
		title: 'Подключённые узлы',
		// to Settings → Network, where the address of a relay of one's own is entered
		addRelay: 'Добавить релей',
		none: 'Узлов пока нет: deContact продолжает искать релей.',
		offline: 'У этого устройства нет сети: deContact подключится снова, как только она появится.',
		reconnect: 'Подключиться снова',
		reconnecting: 'Подключение…',
		summary: '{peers}: {parts}',
		total: { one: '{count} узел', few: '{count} узла', many: '{count} узлов', other: '{count} узлов' },
		relays: { one: '{count} релей', few: '{count} релея', many: '{count} релеев', other: '{count} релеев' },
		noRelay: 'без релея',
		browsers: { one: '{count} браузер', few: '{count} браузера', many: '{count} браузеров', other: '{count} браузеров' },
		browsersWays: '{browsers} ({ways})',
		wayCount: '{count} {way}',
		directWay: 'напрямую, {transport}',
		relayed: 'через релей',
		directOver: '{transport}, напрямую',
		relayedVia: 'через релей {relay} ({transport})',
		relayedOver: 'через релей ({transport})',
		also: 'также открыто: {ways}',
		kind: { relay: 'Релей', browser: 'Браузер' },
		version: 'Работает на orbitdb-relay {version}',
		transport: {
			webrtc: 'WebRTC',
			webtransport: 'WebTransport',
			wss: 'WebSocket Secure',
			ws: 'WebSocket',
			'webrtc-direct': 'WebRTC Direct',
			quic: 'QUIC',
			tcp: 'TCP',
			other: 'другой транспорт'
		},
		copy: 'Скопировать полный ID узла {id}',
		copied: 'ID узла скопирован',
		copyFailed: 'Не удалось скопировать'
	},
	// what the search for relays did: the header's toggletip and Settings → Network
	// (lib/network/relay-search.js, RelaySearch.svelte); error messages come as the browser or
	// libp2p gives them
	relaySearch: {
		title: 'Поиск релеев',
		remembered: {
			one: 'Помним с прошлого раза: {count} релей',
			few: 'Помним с прошлого раза: {count} релея',
			many: 'Помним с прошлого раза: {count} релеев',
			other: 'Помним с прошлого раза: {count} релеев'
		},
		alephNotAsked: 'Aleph ещё не опрошен',
		alephAsking: 'Опрашиваем Aleph… с {time}',
		alephFailed: 'Aleph недоступен ({time}): {error}',
		alephSkipped: 'Нет ответа: {error}',
		alephAnswered: 'Aleph ответил ({host}, {time}). Регистраций: {posts}; актуальных: {current}; для deContact: {ours}; прошли проверку: {trusted}',
		alephFound: { one: 'Берём {count} релей', few: 'Берём {count} релея', many: 'Берём {count} релеев', other: 'Берём {count} релеев' },
		checkFailed: 'Не удалось проверить подписи: {error}',
		clock: 'По часам этого устройства самой новой регистрации {hours} ч; учитываются только регистрации за последние 24 ч. Часы идут верно?',
		relay: '{state} ({time})',
		state: {
			unreachable: 'недоступен',
			connected: 'подключён',
			reserved: 'место зарезервировано',
			refused: 'в резервировании отказано',
			'no-hop': 'подключён, но без службы релея',
			closed: 'отключён'
		}
	},
	// the four places (#110), at the bottom on a phone, a rail on a desktop
	// the business card or the photo, name and details (CardViewSwitch.svelte, lib/card/card-view.js)
	cardView: {
		label: 'Показывать как',
		card: 'Визитка',
		profile: 'Фото, имя и данные'
	},
	nav: {
		label: 'Главное меню',
		exchange: 'Обмен',
		contacts: 'Контакты',
		card: 'Моя визитка',
		settings: 'Настройки',
		// said to a screen reader after My business card, where the dot is (MainNav.svelte)
		unsaved: 'изменения ещё не сохранены'
	},
	// the checklist of Show my code (#110, readiness.js)
	readiness: {
		title: 'Подготовка',
		book: 'Адресная книга открыта',
		network: 'Сеть запущена',
		relay: 'Релей найден и подключён',
		reachable: 'Доступно для другого телефона',
		link: 'Ссылка-приглашение подписана',
		card: 'В твоей визитке есть имя',
		fillCard: 'Заполнить мою визитку',
		ready: 'Можно сканировать',
		// the checklist in one line (ReadinessList.svelte): the step under way, how far it is
		count: '{n} из {total}',
		doing: {
			book: 'Открываем адресную книгу…',
			network: 'Запускаем сеть…',
			relay: 'Ищем релей…',
			reachable: 'Открываем доступ для другого телефона…',
			link: 'Подписываем ссылку-приглашение…'
		},
		problem: {
			relay: 'Релей пока не найден',
			reachable: 'Пока недоступно',
			card: 'В твоей визитке нужно имя'
		},
		gettingReady: 'Готовим твой код…',
		notReachable:
			'Пока недоступно. Код уже можно сканировать: обмен завершится, как только оба телефона будут онлайн (ссылка действует 24 часа).',
		state: {
			done: 'готово',
			waiting: 'в процессе',
			problem: 'требует внимания'
		}
	},
	// circles (#100): which fields of our card a group of contacts sees
	circles: {
		hint: 'Каждый контакт может быть в круге и получает только те поля твоей визитки, которые показывает его круг. Твоё имя есть на ней всегда.',
		newCircle: 'Круг {n}',
		nameOf: 'Название круга {n}',
		remove: 'Удалить круг «{name}»',
		add: 'Добавить круг',
		// removing a circle that has members, or is the one new codes are for
		removeMembers: {
			one: 'В круге «{name}» {count} контакт. Выбери для его участников новый круг, прежде чем удалять этот.',
			few: 'В круге «{name}» {count} контакта. Выбери для его участников новый круг, прежде чем удалять этот.',
			many: 'В круге «{name}» {count} контактов. Выбери для его участников новый круг, прежде чем удалять этот.',
			other: 'В круге «{name}» {count} контактов. Выбери для его участников новый круг, прежде чем удалять этот.'
		},
		removeDefault: 'Новые коды сейчас — для круга «{name}». Дальше они будут для круга, который ты выберешь здесь.',
		moveTo: 'Куда перенести',
		removeConfirm: 'Удалить круг',
		matrix: 'Что видит каждый круг',
		field: 'Поле',
		name: 'Имя',
		photo: 'Фото',
		// the job title goes with the organisation (circles.js cardForCircle)
		organization: 'Организация и должность',
		shows: 'Круг «{circle}» видит: {field}',
		defaultCircle: 'Для кого новый код',
		defaultCircleHelp: 'Кто откроет твой код, попадёт в этот круг. На стартовом экране можно выбрать другой — он запомнится на этом устройстве.',
		// a business card per circle (circles.js businessCard), when there are other business cards
		businessCards: 'Визитка для каждого круга',
		businessCardsHelp: 'Участники круга получают эту, если на странице контакта для них не выбрана другая.',
		businessCardFor: 'Визитка для круга «{circle}»',
		save: 'Сохранить круги',
		// how many changes "Save circles" would save, in the bar that stays in view meanwhile
		unsaved: {
			one: '{count} изменение, ещё не сохранено',
			few: '{count} изменения, ещё не сохранены',
			many: '{count} изменений, ещё не сохранено',
			other: '{count} изменений, ещё не сохранено'
		},
		// the name is always on the card: its row in place of a checkbox
		always: 'всегда',
		// a phone: one circle at a time (#110)
		sees: 'Круг «{name}» видит',
		rename: 'Переименовать «{name}»',
		renameDone: 'Готово',
		removeShort: 'Удалить',
		// the start screen: the circle whoever opens the code joins (Exchange.svelte)
		codeFor: 'Для кого код?',
		all: 'Всё',
		codeShowsAll: 'Визитка выше показывает, что они получат: все твои данные.',
		codeLeavesOut: 'Визитка выше показывает, что они получат. Не войдёт: {fields}.',
		// the request dialog
		codeForHelp: 'Они получат то, что показывает этот круг. Что видит каждый круг, задаётся в настройках.',
		defaults: {
			family: 'Семья',
			friends: 'Друзья',
			acquaintances: 'Знакомые',
			business: 'Работа'
		},
		// a contact's page
		circleOf: 'Круг',
		wholeCard: 'Без круга: вся твоя визитка',
		narrower: 'То, что {name} уже знает, остаётся. Дальше приходит только то, что показывает этот круг.',
		narrowerNameless: 'То, что уже получено, остаётся. Дальше приходит только то, что показывает этот круг.',
		// a contact whose circle we no longer have (removed on another device, or our circles unreadable)
		gone: 'Круг, которого у тебя больше нет: только твоё имя'
	},
	// the start screen (#110)
	// My card (MyCard.svelte, #110): the card as others see it; before the first save, why
	card: {
		// the heading of My business card while the form is open
		editing: 'Изменить визитку',
		whyWhat: 'Это твоя визитка: её получают люди, с которыми ты обмениваешься кодами.',
		whyWho: 'Прочитать её могут только те, с кем ты обмениваешься. Для каждого из них она зашифрована отдельно.',
		whyUpdates: 'Когда что-то меняется, они сами получают новую версию.',
		later: 'Позже',
		asOthersSeeIt: 'Так твои контакты видят твою визитку.',
		// another business card made the main one (business-cards.js withMainBusinessCard)
		makeMain: 'Сделать основной визиткой',
		makeMainConfirm: 'Все, кто получает твою основную визитку и для кого не выбрана другая, с этого момента получают «{name}». Нынешняя основная останется как ещё одна визитка.',
		makeMainYes: 'Сделать основной',
		previousMain: 'Прежняя основная',
		recipients: 'Твоя визитка есть и у них',
		recipientsHelp: 'Люди, которых нет в твоих контактах: им отправлена только твоя визитка, или контакт был удалён.',
		recipientNameless: 'Кто-то без имени ({id})',
		edit: 'Изменить',
		// the photo or the initials on My card, a button (MyCard.svelte)
		addPhoto: 'Добавить фото',
		photoMenu: 'Твоё фото: сменить или удалить',
		changePhoto: 'Сменить фото',
		removePhoto: 'Удалить фото',
		// the entries of a card (#109, CardEntries.svelte): "Phone · Mobile"
		entryLabel: '{kind} · {label}',
		kinds: {
			phone: 'Телефон',
			email: 'Эл. почта',
			address: 'Адрес',
			social: 'Профиль'
		},
		labels: {
			mobile: 'Мобильный',
			home: 'Дом',
			work: 'Работа',
			private: 'Личное',
			other: 'Другое'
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
			website: 'Сайт',
			other: 'Другое'
		},
		copyAddress: 'Скопировать адрес',
		// our other business cards on My card (business-cards.js)
		otherCards: 'Другие визитки: {names}',
		// the card as a picture (BusinessCard.svelte)
		businessCard: 'Визитка',
		businessCardOf: 'Визитка: {name}'
	},
	exchange: {
		ready: 'Готово к обмену',
		connecting: 'Подключение…',
		notReachable: 'Пока недоступно через релей',
		fillCard: 'Заполни визитку: вместе с ней люди получат твоё имя',
		// not "my card": the navigation's link has that name
		fillCardNow: 'Заполнить сейчас',
		showCode: 'Показать мой код',
		// the business cards, one after the other on the start screen (Exchange.svelte)
		cards: 'Твои визитки',
		previousCard: 'Предыдущая визитка',
		nextCard: 'Следующая визитка',
		cardOf: '{name} · {n} из {total}',
		scan: 'Сканировать код',
		// the text of a QR code, copied with a tap on it and sent by its owner (contact-address.js)
		paste: 'Или вставить скопированный код',
		pasteLabel: 'Скопированный код',
		pastePlaceholder: 'Начинается с did:key: или https://',
		pasteHelp: 'Такой текст получается, когда кто-то нажимает на QR-код в «Показать мой код» и отправляет его тебе.',
		ask: 'Запросить'
	},
	home: {
		waiting: 'Ждём телефон, с которого тебя приглашает {name}…',
		waitingNameless: 'Ждём телефон, с которого пришло приглашение…',
		// the other side: somebody opened our code with a two-way exchange (link-outcomes.js)
		given: '{name} уже видит твою визитку и может прислать тебе свою.',
		givenNameless: 'Твоя визитка получена. Этот человек может прислать тебе свою.',
		// a link for a post of ours that still works (#298)
		postLink: 'Твоя ссылка для поста действует до {date}.',
		withdrawPostLink: 'Отозвать',
		// how many got our card through it, and the answers that wait for our choice (#298)
		postShared: 'Получили через неё: {count}',
		postAnswersWaiting: 'Ответы ждут твоего решения: {count}',
		postAnswerSwap: '{who} предлагает обменяться визитками.',
		postAnswerOnlyYours: '{who} просит твою визитку.',
		postAnswerShare: 'Поделиться: {who}',
		postAnswerDecline: 'Отклонить ответ: {who}',
		shareWithAll: 'Поделиться со всеми',
		postAnswerFailed: 'Сейчас не получилось. Ответ остаётся в списке: попробуй ещё раз чуть позже.'
	},
	// what became of the code we showed (ExchangeNotices.svelte, link-outcomes.js)
	exchangeDone: {
		given: '{name} уже видит твою визитку',
		givenNameless: 'Твоя визитка получена',
		complete: '{name} теперь в твоих контактах',
		completeNameless: 'Визитка теперь в твоих контактах',
		open: 'Открыть визитку',
		// somebody we had already opened a code of ours (#263)
		again: 'Твоё приглашение открыто ещё раз — это {name}. Эта визитка уже есть в твоих контактах.',
		againNameless: 'Твоё приглашение открыто кем-то из твоих контактов.',
		// a card arrived under a new identity, with the name or an email of a contact we have (#263, duplicates.js)
		twice: '{name} теперь в твоих контактах дважды',
		twiceWhy: 'Скорее всего, это тот же человек с новой идентичностью — из браузера, в котором не было его данных. На странице контакта оба можно объединить.'
	},
	// the camera that reads a contact's QR code (QrScanner.svelte, <qr-scanner> of
	// @le-space/libp2p-webrtc-qr)
	scanner: {
		label: 'Сканировать QR-код контакта',
		close: 'Закрыть',
		unsupported: 'Этот браузер не может открыть камеру. Вставь вместо этого скопированный код.',
		insecure: 'Камера разрешена только на защищённой странице (https). Вставь вместо этого скопированный код.',
		denied: 'Доступ к камере запрещён. Разреши его в адресной строке и снова нажми «Сканировать код».',
		noDevice: 'Ни одна камера не ответила. Если её использует другое приложение, сначала закрой его.',
		starting: 'Запускаем камеру…',
		looking: 'Ищем код… Держи его ровно, чтобы он занимал примерно половину рамки.',
		stillLooking: 'Всё ещё ищем… Попыток: {attempts}. Поднеси чуть ближе и избегай бликов.',
		notContact: 'Это не контакт и не приглашение deContact.',
		animated: 'Анимированный код: часть {received} из {total}. Продолжай держать ровно.',
		animatedUnknown: 'Анимированный код. Продолжай держать ровно.'
	},
	toast: {
		success: 'Готово',
		warning: 'Внимание',
		error: 'Ошибка',
		close: 'Закрыть уведомление'
	},
	contacts: {
		// a contact's page: their business card, or everything else (ContactPage.svelte)
		// the chips above the list (ContactList.svelte): a circle's contacts only
		circles: { label: 'Круги', all: 'Все', none: 'Без круга', edit: 'Изменить круги' },
		tabs: { label: 'Визитка и данные: {name}', card: 'Визитка', details: 'Данные', cardHint: 'Нажми на визитку, чтобы увидеть её на весь экран.' },
		search: 'Поиск…',
		searchLabel: 'Поиск по контактам',
		// the search found nobody (ContactList.svelte); with a circle chosen, a way to all contacts
		noMatch: 'По запросу «{query}» контактов нет.',
		noMatchInCircle: 'В круге «{circle}» по запросу «{query}» контактов нет.',
		searchAll: 'Искать по всем контактам',
		add: 'Добавить контакт',
		back: 'Все контакты',
		// beside the list on a desktop, before a contact is open (#110)
		choose: 'Выбери контакт слева, чтобы увидеть его визитку.',
		remove: 'Удалить контакт',
		empty: 'Контактов пока нет. Покажи свой код или отсканируй чужой на экране «Обмен».',
		nameless: 'Кто-то без имени на визитке',
		// a contact's page: the card in words, the technical parts collapsed (#110)
		// my notes on a contact (#109): ours alone
		notes: {
			label: 'Мои заметки',
			hint: 'Их видишь только ты. {name} их не видит: в визитку они не входят.',
			hintNameless: 'Их видишь только ты. В визитку они не входят.',
			save: 'Сохранить заметку'
		},
		details: {
			technical: 'Технические данные',
			did: 'DID',
			book: 'Адресная книга'
		},
		clearSearch: 'Очистить поиск',
		removeLead: 'Контакт уйдёт из твоей адресной книги, и его обновления больше не будут к тебе приходить.',
		removeWithdraw: 'Также удалить мою визитку у контакта ({name})',
		removeWithdrawNameless: 'Также удалить мою визитку у контакта',
		removeWithdrawHelp: 'С галочкой твои обновления больше не будут туда приходить. Без галочки твоя визитка там остаётся, а этого человека ты найдёшь в разделе «Моя визитка». То, что уже получено, остаётся там в любом случае.',
		stopSharing: 'Перестать делиться',
		stopSharingTitle: 'Перестать делиться визиткой: {name}?',
		stopSharingTitleNameless: 'Перестать делиться визиткой?',
		stopSharingText: 'Твоя визитка уйдёт из адресной книги этого человека, и твои обновления больше не будут туда приходить. То, что уже получено, там останется.',
		stopSharingKept: 'Контакт останется в твоей адресной книге, и его обновления по-прежнему будут к тебе приходить.',
		withheld: '{name} не получает твою визитку.',
		withheldNameless: 'Этот контакт не получает твою визитку.',
		withheldHelp: 'Чтобы снова делиться, обменяйтесь кодами ещё раз.',
		// which of our business cards they get (ContactBusinessCard.svelte, business-cards.js)
		businessCard: {
			label: 'Визитка для этого контакта',
			help: 'Стандартно: визитка его круга, а если её нет — твоя основная. Какие данные из неё видны, по-прежнему решает круг.',
			// none chosen for them: the one of their circle, else the main one (circles.js businessCardOfContact)
			follow: 'Стандартно ({name})',
			default: 'Твоя основная визитка',
			gone: 'Визитка, которой у тебя больше нет'
		},
		duplicate: '{name} в твоих контактах дважды.',
		duplicateNameless: 'Этот контакт здесь дважды.',
		merge: 'Объединить…',
		invited: 'запрос отправлен',
		// when they changed their card (their clock) and when it reached this device (ContactPage.svelte)
		// a card made from a form link of ours (lib/forms)
		fromForm: 'Введено в форме «{template}»',
		fromFormLink: 'Введено по ссылке на форму «{label}» ({template})',
		// a card a connected app added (lib/apps, `add`)
		fromApp: 'Кем добавлено: {app}',
		changedAt: 'Изменено: {time}',
		arrivedAt: 'Получено здесь: {time}',
		canceled: 'запрос отклонён',
		itemRange: {
			one: '{min}–{max} из {total} записи',
			few: '{min}–{max} из {total} записей',
			many: '{min}–{max} из {total} записей',
			other: '{min}–{max} из {total} записей'
		},
		pageRange: {
			one: 'из {total} страницы',
			few: 'из {total} страниц',
			many: 'из {total} страниц',
			other: 'из {total} страниц'
		}
	},
	form: {
		photo: 'Фото',
		choosePhoto: 'Выбрать фото',
		removePhoto: 'Удалить фото',
		photoProblem: 'Это изображение не удалось использовать.',
		firstName: 'Имя',
		firstNamePlaceholder: 'Введи имя…',
		lastName: 'Фамилия',
		lastNamePlaceholder: 'Введи фамилию…',
		organization: 'Организация (необязательно)',
		title: 'Должность (необязательно)',
		// the parts of our own card, each behind a tab (ContactForm.svelte)
		tabs: {
			label: 'Разделы твоей визитки',
			details: 'Данные',
			design: 'Дизайн',
			cards: 'Другие визитки'
		},
		// the bar at the lower edge of the form
		preview: 'Предпросмотр',
		previewOpen: 'Показать предпросмотр на весь экран',
		previewHint: 'Так её увидят твои контакты.',
		unsaved: 'Ещё не сохранено',
		discardTitle: 'Сбросить изменения?',
		discardText: 'Всё, что изменено после последнего сохранения, пропадёт.',
		discard: 'Сбросить изменения',
		keepEditing: 'Продолжить правку',
		// the design of a business card (DesignPicker.svelte)
		design: {
			legend: 'Дизайн',
			templates: {
				classic: 'Классический',
				bold: 'Смелый',
				minimal: 'Минималистичный',
				// two sides and a melody (card-template/builtins.js EXTRAS)
				'christmas-pyramid': 'Рождественская пирамида (две стороны, мелодия)',
				'christmas-nativity': 'Рождественский вертеп (две стороны, мелодия)',
				'christmas-robin': 'Рождественская зарянка (две стороны, мелодия)',
				'christmas-pipers': 'Рождественские волынщики (две стороны, мелодия)',
				'christmas-santons': 'Рождественские сантоны (две стороны, мелодия)',
				'christmas-kings': 'Три волхва (две стороны, мелодия)',
				'christmas-koliada': 'Коляда: русское Рождество (две стороны, мелодия)'
			},
			own: 'Свой дизайн',
			// a design of one's own (card-template/import.js)
			import: 'Импортировать свои дизайны (SVG)',
			// where designs are, and how one is built: links to the app's repository on GitHub
			where: 'Ещё нет дизайна? На GitHub:',
			whereDesigns: 'дизайны для импорта',
			whereGuide: 'как сделать свой',
			addPortrait: 'Добавить вертикальную версию',
			addLandscape: 'Добавить горизонтальную версию',
			removeOwn: 'Удалить свой дизайн',
			// "Meine Designs" (#321): all designs of one's own, kept in the address book
			mineUntitled: 'Твой дизайн {n}',
			added: {
				one: '{count} дизайн теперь в разделе «Мои дизайны».',
				few: '{count} дизайна теперь в разделе «Мои дизайны».',
				many: '{count} дизайнов теперь в разделе «Мои дизайны».',
				other: '{count} дизайнов теперь в разделе «Мои дизайны».'
			},
			addedNone: 'Новых дизайнов нет.',
			addedKnown: {
				one: 'Уже были там: {count}.',
				few: 'Уже были там: {count}.',
				many: 'Уже были там: {count}.',
				other: 'Уже были там: {count}.'
			},
			addedFull: {
				one: 'Не хватило места: {count}. Раздел «Мои дизайны» вмещает {most}.',
				few: 'Не хватило места: {count}. Раздел «Мои дизайны» вмещает {most}.',
				many: 'Не хватило места: {count}. Раздел «Мои дизайны» вмещает {most}.',
				other: 'Не хватило места: {count}. Раздел «Мои дизайны» вмещает {most}.'
			},
			addedUse: 'Нажми на дизайн выше, чтобы использовать его.',
			notDesigns: 'deContact не может показать как дизайн: {problems}.',
			notKept: 'Не удалось сохранить дизайны. Твоя адресная книга открыта?',
			removeMine: 'Удалить из раздела «Мои дизайны»',
			removeMineTitle: 'Удалить дизайн?',
			removeMineText: '«{name}» исчезнет из раздела «Мои дизайны», в том числе на твоих других устройствах. Визитки с этим дизайном сохранят его, пока ты не выберешь для них другой.',
			removeMineConfirm: 'Удалить',
			removed: 'Дизайн «{name}» удалён из раздела «Мои дизайны».',
			// the Design tab's last entry: the page Designs (#324)
			allDesigns: 'Все дизайны: найти новые, поделиться своими',
			more: 'Шрифт, звук и видео',
			// after the tiles: the app's collection, where its seasonal designs are all year (#324)
			moreDesigns: 'Ещё дизайны',
			problem: 'Этот файл — не SVG-дизайн, который deContact может показать.',
			bound: 'Текстов твоего дизайна, которые теперь показывают твою визитку: {count}. Проверь ниже, что показывает каждый текст.',
			noneBound: 'Выбери ниже, что показывает каждый текст твоего дизайна.',
			bindings: 'Что показывает каждый текст твоего дизайна',
			fixedText: 'Постоянный текст',
			fields: {
				fn: 'Имя',
				phone: 'Телефон (первый)',
				email: 'Эл. почта (первая)',
				address: 'Адрес одной строкой'
			},
			landscape: 'Горизонтально',
			portrait: 'Вертикально',
			turns: 'Поворачивается с телефоном'
		},
		// the font of a business card (DesignPicker.svelte, lib/fonts)
		font: {
			label: 'Шрифт',
			help: 'С визиткой отправляются только те буквы, которые на ней есть.',
			system: 'Системный шрифт телефона',
			elsewhere: '{family} (добавлен на другом устройстве)',
			add: 'Добавить шрифт (TTF или OTF)',
			woff: 'Это файл WOFF: выбери, пожалуйста, файл TTF или OTF этого шрифта.',
			notAFont: 'Этот файл — не шрифт.',
			problem: 'Этот шрифт не удалось использовать.',
			licenceTitle: 'Можно ли встраивать этот шрифт?',
			licence: 'Буквы шрифта {family}, которые есть на твоей визитке, отправляются вместе с ней каждому контакту. Многие шрифты это разрешают — например, с лицензией SIL Open Font License, как большинство Google Fonts; многие платные шрифты — нет.',
			licenceConfirm: 'Лицензия шрифта разрешает мне встроить его в визитку',
			addFont: 'Добавить шрифт'
		},
		// a sound and a film of one's own, by IPFS address (card/media.js, #236)
		media: {
			label: 'Звук и видео',
			help: 'Звук (MP3, Ogg или M4A, до 2 МБ) и видео (MP4 или WebM, до 10 МБ) воспроизводятся, только когда кто-то нажмёт. Они хранятся на этом устройстве и загружаются по своему IPFS-адресу, а не с сайта: получить их может любой, кто знает адрес, так что по сути они общедоступны. Без релея, который их хранит, они воспроизводятся, только пока одно из твоих устройств онлайн.',
			addSound: 'Добавить звук',
			addFilm: 'Добавить видео',
			sound: 'Звук, {size}',
			film: 'Видео, {size}',
			remove: 'Удалить',
			notSound: 'Этот файл — не звук, который приложение умеет воспроизводить (MP3, Ogg, M4A).',
			notFilm: 'Этот файл — не видео, которое приложение умеет воспроизводить (MP4, WebM).',
			tooLarge: 'Этот файл больше {size}.',
			problem: 'Этот файл не удалось сохранить.',
			notReady: 'Сеть ещё не запущена: попробуй ещё раз чуть позже.'
		},
		// a field in one of the card's other languages (languages.js): "In Arabic"
		inLanguage: 'Язык: {language}',
		// an address in another language, folded below the address (EntriesEditor.svelte)
		addressIn: 'Адрес ({language})',
		// a bilingual card (docs/business-card-templates.md, decision 4)
		languages: {
			// the one line the part is folded behind (ContactForm.svelte)
			ask: 'Имя и должность ещё на одном языке или в другой письменности?',
			legend: 'Твоя визитка на другом языке или в другой письменности',
			help: 'Для контактов, которые читают в другой письменности. Каждое поле ты вводишь самостоятельно: deContact ничего не переводит. Пример: Анна Иванова, менеджер по продукту, добавляет английский и вводит Anna Ivanova и Product manager. Контакт, у которого телефон или браузер настроен на английский, получит эту версию; все остальные — поля выше. На самой визитке любой может переключить язык. Вместо пустого поля показывается поле выше.',
			default: 'Язык полей выше',
			// under that select: why it is worth choosing
			defaultHelp: 'Чтобы контакт, который читает на этом языке, получил поля выше, а не другую версию.',
			notSet: 'Не задан',
			another: 'Другой язык',
			add: 'Добавить язык',
			// folds the part again while no language was added
			fold: 'Не сейчас',
			remove: 'Удалить язык: {language}'
		},
		// other business cards: one per company or project (business-cards.js)
		businessCards: {
			help: 'По одной для каждой компании или проекта — со своей организацией, должностью, фото и рабочими контактами. Твои контакты получают визитку выше, если ты не выберешь для них другую.',
			name: 'Название этой визитки (видишь только ты)',
			namePlaceholder: 'напр. компания',
			untitled: 'Визитка {n}',
			add: 'Добавить визитку',
			remove: 'Удалить эту визитку',
			// the list of them, and one of them open
			edit: 'Изменить: {name}',
			back: 'Все другие визитки',
			// business cards an earlier version of our card had (card/earlier-business-cards.js)
			earlier: {
				title: 'Прежние визитки',
				help: 'Они были в твоей визитке, пока её не сохранили без них — на этом устройстве или на другом. Верни нужную и сохрани кнопкой «Обновить».',
				untitled: 'Визитка без названия',
				savedAt: 'в версии от {date}',
				restore: 'Вернуть',
				full: 'Других визиток у тебя уже {max} — больше нельзя. Удали одну, чтобы вернуть другую.'
			}
		},
		// the entries of #109: each kind with its entries, "Add …" for more
		kinds: {
			phones: 'Телефон',
			emails: 'Эл. почта',
			addresses: 'Адрес',
			social: 'Соцсети'
		},
		labelOf: {
			phone: 'Метка телефона {n}',
			email: 'Метка эл. почты {n}',
			address: 'Метка адреса {n}'
		},
		networkOf: 'Сеть профиля {n}',
		entryOf: {
			phone: 'Телефон {n}',
			email: 'Эл. почта {n}',
			profile: 'Профиль {n}'
		},
		removeEntry: {
			phone: 'Удалить телефон {n}',
			email: 'Удалить эл. почту {n}',
			address: 'Удалить адрес {n}',
			profile: 'Удалить профиль {n}'
		},
		more: {
			phone: 'Добавить телефон',
			email: 'Добавить эл. почту',
			address: 'Добавить адрес',
			profile: 'Добавить профиль'
		},
		phonePlaceholder: 'Номер телефона',
		emailPlaceholder: 'name@example.com',
		// what a handle looks like, as the field's placeholder
		handles: {
			mastodon: '@name@server.example',
			bluesky: 'name.bsky.social',
			telegram: '@name или +7 …',
			whatsapp: '+7 …',
			signal: 'name.01 или +7 …',
			website: 'https://…',
			other: 'Твоё имя там'
		},
		notALink: 'Показывается как текст: это не имя профиля {network}.',
		tooLong: 'Максимум символов: {max}.',
		street: 'Улица',
		streetPlaceholder: 'Введи улицу…',
		zipCode: 'Индекс',
		zipCodePlaceholder: 'Введи индекс…',
		city: 'Город',
		cityPlaceholder: 'Введи город…',
		country: 'Страна',
		countryPlaceholder: 'Выбери страну…',
		// a country typed as text before it was chosen from a list (card/countries.js): it stays until one is chosen
		countryAsWritten: 'Раньше страна была введена текстом: выбери её из списка, иначе она останется как есть.',
		// the list of countries (CountryPicker.svelte), for a screen reader
		countryList: {
			open: 'Открыть список стран',
			close: 'Закрыть список стран',
			clear: 'Убрать страну',
			cleared: 'Страна убрана',
			found: { one: 'Найдена {count} страна', few: 'Найдено {count} страны', many: 'Найдено {count} стран', other: 'Найдено {count} стран' },
			none: 'Страна не найдена'
		},
		update: 'Обновить',
		delete: 'Удалить',
		save: 'Сохранить',
		// asked before Delete (#110): a contact of somebody else is removed, one of ours deleted
		removeTitle: 'Удалить контакт {name}?',
		removeTitleNameless: 'Удалить этот контакт?',
		removeText: 'Этот человек больше не будет получать твои обновления, а твоя визитка уйдёт из его адресной книги.',
		remove: 'Удалить',
		deleteTitle: 'Удалить визитку «{name}»?',
		deleteTitleNameless: 'Удалить эту визитку?',
		deleteText: 'Визитка уйдёт из твоей адресной книги.'
	},
	// a form link (lib/forms, docs/form-links.md): the page whoever opens it sees, and Settings → Form links
	formLink: {
		invalid: {
			title: 'Эта ссылка неполная',
			text: 'Часть ссылки потерялась. Попроси у отправителя ссылку целиком.'
		},
		waiting: 'Ищем форму…',
		waitingWhy: 'Форма приходит по сети от отправителя ссылки. Это может занять немного времени.',
		kept: 'Твои данные получит только {name}: они сохранятся в адресной книге этого человека и больше нигде. В этом браузере ничего не останется.',
		sending: 'Отправляем…',
		failed: 'Не удалось отправить твои данные. Проверь соединение и попробуй ещё раз.',
		optional: '(необязательно)',
		sent: { title: 'Спасибо', text: '{name} получит твои данные.' },
		used: { title: 'Эта ссылка уже использована', text: 'Каждая ссылка работает один раз. Попроси новую — её может прислать {name}.' },
		cancelled: { title: 'Эта ссылка отменена', text: 'Она больше не работает. Попроси новую — её может прислать {name}.' },
		expired: { title: 'Срок действия ссылки истёк', text: 'Попроси новую — её может прислать {name}.' },
		broken: {
			title: 'Эту форму нельзя показать',
			text: 'Её шаблон не прошёл проверку. Попроси новую ссылку — её может прислать {name}.'
		},
		// deContact's own template (lib/forms/neutral-template.js): a new text there makes a new template
		template: {
			name: 'Адрес',
			title: 'Твои контактные данные',
			intro: '{inviter} просит твои контактные данные.',
			button: 'Сохранить'
		},
		// the fields a template may ask for (extensions/contacts.md of UCEP)
		field: {
			name: 'Полное имя',
			givenName: 'Имя',
			familyName: 'Фамилия',
			organization: 'Организация',
			title: 'Должность',
			street: 'Улица и дом',
			postalCode: 'Индекс',
			city: 'Город',
			region: 'Область или регион',
			country: 'Страна',
			email: 'Эл. почта',
			phone: 'Телефон'
		},
		// a value that does not fit the template, by the rule it breaks (lib/forms/form-template.js)
		problem: {
			'value-required': 'Заполни это поле.',
			'value-too-long': 'Слишком длинно.',
			'value-not-an-email': 'Это не адрес электронной почты.',
			'value-not-a-country': 'Выбери страну из списка.',
			'value-pattern-mismatch': 'Это не соответствует нужному формату.',
			'value-control-character': 'Здесь есть символы, которые нельзя сохранить.',
			'value-not-asked': 'Это не запрашивалось.',
			'wrong-type': 'Это нельзя сохранить.'
		},
		// a connected app asks for a link from a template not added yet (TemplateQuestion.svelte)
		question: {
			title: '{app} хочет использовать шаблон формы',
			anApp: 'Приложение',
			text: 'Приложение просит ссылки на форму по шаблону «{name}». Форма запрашивает:',
			hint: 'Добавь его, и приложение сможет создавать по нему ссылки. Удалить шаблон можно в любой момент в разделе «Настройки → Ссылки на формы».',
			add: 'Добавить шаблон',
			decline: 'Отклонить'
		},
		settings: {
			intro: 'Ссылка на форму просит контактные данные у человека, который не пользуется deContact. То, что он введёт, станет контактом в твоей адресной книге. Шаблон определяет, какие поля запрашивает форма и как она выглядит. Каждая ссылка работает один раз, в течение 14 дней.',
			notSecured: 'Сначала защити адресную книгу ключом доступа. После этого можно создавать ссылки на формы.',
			templates: 'Шаблоны',
			builtin: 'deContact',
			noTemplates: 'Шаблонов пока нет.',
			makeLink: 'Создать ссылку',
			preview: 'Показать форму',
			hidePreview: 'Скрыть форму',
			remove: 'Удалить',
			link: 'Ссылка для одного человека',
			copy: 'Скопировать ссылку',
			copied: 'Скопировано',
			cid: 'Добавить шаблон по его CID',
			cidHelp: 'Шаблон — это небольшой общедоступный файл. Его CID ты получишь от автора шаблона.',
			add: 'Добавить',
			addFile: 'Добавить из файла',
			unreachable: 'Сейчас этого шаблона нет ни у одного узла. Попробуй позже или добавь его из файла.',
			notACid: 'Это не CID шаблона формы.',
			refused: 'deContact не может использовать это как шаблон формы ({rule}).',
			addFailed: 'Не удалось добавить шаблон.',
			links: 'Ссылки',
			noLinks: 'Ссылок пока нет.',
			byApp: 'из приложения {app}',
			openUntil: 'Действует до {date}',
			used: 'Использована {date}',
			cancelled: 'Отменена',
			expired: 'Срок истёк',
			cancel: 'Отменить ссылку'
		}
	},
	qr: {
		heading: 'Поделиться контактом',
		// what the code gives, chosen on the start screen: the business card and the circle
		cardFor: '{card} · для круга «{circle}»',
		cardForAll: '{card} · всё',
		change: 'Изменить',
		scan: 'Дай другому человеку отсканировать этот код камерой.',
		scanAsk: 'Дай другому человеку отсканировать этот код через «Сканировать код» в своём приложении.',
		// a link for a post (#298): shared with many, e.g. on social media
		scanPost: 'Поделись этой ссылкой в посте или дай людям отсканировать код.',
		// the card waits on the relay, sealed to the code, for whoever opens it (#163)
		summaryBoth:
			'Любой, у кого есть этот код, может прочитать эту визитку в течение 24 часов, даже когда твой телефон офлайн. Первый человек может сразу отправить тебе свою; обо всех следующих тебя спросят.',
		summaryNow: 'Любой, у кого есть этот код, может прочитать эту визитку в течение 24 часов, даже когда твой телефон офлайн.',
		summaryPost:
			'Любой, у кого есть эта ссылка, может прочитать эту визитку до {date}, даже когда твой телефон офлайн. Без тебя никто не станет твоим контактом: о каждом, кто пришлёт тебе свою визитку, решаешь ты. Если открыть это окно снова, в нём будет та же ссылка.',
		summaryAsk:
			'Этот код может отсканировать только deContact: человек отправит тебе запрос, а ты решишь, делиться ли своими контактными данными.',
		copyLink: 'Нажми на код, чтобы скопировать ссылку',
		copyLinkHint: 'Не рядом друг с другом? Нажми на код, чтобы скопировать ссылку, и отправь её в мессенджере или по электронной почте.',
		// the link and the card as a picture, through the phone's share sheet (#213)
		shareLink: 'Нажми на код, чтобы поделиться ссылкой',
		shareLinkHint:
			'Не рядом друг с другом? Нажми на код, чтобы отправить ссылку с изображением твоей визитки — в мессенджере, по электронной почте или в соцсетях. Ссылка заодно скопируется.',
		// on a computer, under the code: the link and the card as a picture, through the share sheet
		sharePicture: 'Поделиться с изображением визитки',
		// the words sent with the link through the share sheet (QRCodeModal.svelte)
		shareMine: 'Вот моя визитка ({name}). Она откроется по ссылке.',
		shareMineNameless: 'Вот моя визитка. Она откроется по ссылке.',
		shareBack: 'В ответ можно отправить мне свою.',
		// the share sheet did not open for the link with the card's picture: said under the code
		shareFailedCopied: 'Окно «Поделиться» не открылось. Ссылка скопирована: вставь её в мессенджер. Она уйдёт без изображения твоей визитки.',
		shareFailed: 'Окно «Поделиться» не открылось, и ссылку не удалось скопировать. Дай другому человеку отсканировать код.',
		copyAddress: 'Нажми на код, чтобы скопировать его как текст, например для мессенджера',
		mode: 'Твои контактные данные',
		shareNow: 'Поделиться сразу',
		letThemAsk: 'Пусть сначала спросят',
		forPost: 'Для поста, многим людям',
		postFor: 'Ссылка действует',
		postWeek: 'неделю',
		postMonth: 'месяц',
		twoWay: 'Попросить контактные данные в ответ',
		twoWayHelp: 'Отправлять ли свои, решает другой человек.',
		// the options, folded into one line that says what is chosen
		options: 'Параметры',
		optionsNow: 'поделиться сразу',
		optionsAsk: 'пусть сначала спросят',
		optionsPost: 'для поста, на {duration}',
		optionsTwoWay: 'в обе стороны'
	},
	// the request dialog (AddressModal.svelte): somebody asks for our card
	request: {
		label: 'Запрос на контакт',
		wants: '{who} просит твои контактные данные.',
		wantsBack: '{who} делится с тобой своей визиткой и просит твою.',
		what: 'Если поделишься, этот человек получит твою визитку и все её дальнейшие изменения — они придут сами.',
		whatBack: 'Присланная визитка уже в твоей адресной книге. Если поделишься своей, этот человек получит её и все её дальнейшие изменения — они придут сами.',
		nameAndCity: '{name} ({city})',
		nameless: 'Кто-то без имени на визитке',
		shareAndAsk: 'Поделиться и попросить в ответ',
		onlyShare: 'Только поделиться своей',
		shareMine: 'Поделиться своей',
		// a request with a code of ours whose choice is known (AddressModal.svelte askedBack)
		share: 'Поделиться',
		codeAskedBack: 'Твой код просил и ответную визитку: если поделишься, тебе смогут её прислать.',
		codeOnlyMine: 'Твой код делится только твоей визиткой: человек получит её, а ответную у него не попросят.',
		decline: 'Отклонить',
		details: 'Подробности',
		asked: 'Запрошено: {value}',
		sealed: 'Запрос подписан адресной книгой отправителя, и прочитать его можешь только ты.',
		usedBefore: 'Твоя ссылка-приглашение уже использовалась',
		usedBy: 'До этого — {name}: скорее всего, тот же человек в другом браузере или на другой вкладке.',
		usedByOther: 'До этого — {name}. Этот запрос — от другого человека, у которого есть ссылка.',
		usedByNameless: 'До этого — в другом браузере или на другой вкладке, откуда визитка тебе не приходила.',
		merge: 'Объединить с записью «{name}»',
		mergeNameless: 'Удалить другой браузер',
		mergeHelp: 'Твои заметки и круг перейдут к этому запросу, а прежняя запись будет удалена. Если человек пользуется обоими, прежний перестанет получать твои обновления.',
		circle: 'Круг'
	},
	onboarding: {
		shared: 'С тобой поделились контактными данными',
		added: '{name} теперь в твоей адресной книге',
		email: 'Эл. почта',
		emailPlaceholder: 'Введи эл. почту…',
		firstName: 'Имя',
		firstNamePlaceholder: 'Введи имя…',
		lastName: 'Фамилия',
		lastNamePlaceholder: 'Введи фамилию…',
		street: 'Улица',
		streetPlaceholder: 'Введи улицу…',
		zipCode: 'Индекс',
		zipCodePlaceholder: 'Введи индекс…',
		city: 'Город',
		cityPlaceholder: 'Введи город…',
		country: 'Страна',
		countryPlaceholder: 'Выбери страну…',
		phone: 'Телефон',
		phonePlaceholder: 'Номер телефона',
		saveAndShare: 'Сохранить и поделиться: {name}',
		saveAndShareNameless: 'Сохранить и поделиться',
		// until the inviter's card is here: their name is not known yet, and the DID is no name (#110)
		onTheWay: 'Тебе прислали визитку. Она уже в пути…',
		// under the card that arrived: who sent it, and the ways on from here
		sent: 'Эту визитку тебе отправляет {name}.',
		sentNameless: 'Эту визитку прислали тебе.',
		giveBack: 'Отправить в ответ мои контактные данные',
		// a link of somebody whose card was here before it was opened (#263, OnBoarding.svelte)
		known: {
			title: '{name} уже есть в твоих контактах',
			shared: '{name} тоже видит твою визитку. Обе визитки обновляются сами.',
			mayGive: 'Если {name} ещё не видит твою визитку, её можно отправить сейчас.',
			open: 'Открыть визитку: {name}'
		},
		// above the form's first step, where no address book is kept (#263): the way back to one
		usedBefore: 'Уже пользуешься deContact? Войди с ключом доступа: твои контакты там, и ничего не придётся заполнять заново.',
		keep: 'Сохранить в мои контакты',
		what: {
			ask: 'Что это?',
			title: 'Визитка, которая обновляется сама',
			card: 'Это цифровая визитка, её владелец — {name}. Теперь она в твоей адресной книге в этом браузере: без учётной записи и без сервера, которому принадлежат твои контакты.',
			cardNameless: 'Это цифровая визитка. Теперь она в твоей адресной книге в этом браузере: без учётной записи и без сервера, которому принадлежат твои контакты.',
			updates: 'Когда на визитке что-то меняется, здесь она обновляется сама.',
			back: 'Если отправишь в ответ свои контактные данные, их получит только {name}, и твоя визитка там тоже будет обновляться сама.',
			backNameless: 'Если отправишь в ответ свои контактные данные, их получит только отправитель этой визитки, и твоя визитка там тоже будет обновляться сама.',
			close: 'Понятно'
		},
		// under "on its way": how far the request got, so that a long wait says why (#86)
		net: {
			connecting: 'Подключаемся к сети…',
			noRelay: 'Ищем релей…',
			asking: {
				one: 'Подключён {count} релей. Спрашиваем другой телефон…',
				few: 'Подключено {count} релея. Спрашиваем другой телефон…',
				many: 'Подключено {count} релеев. Спрашиваем другой телефон…',
				other: 'Подключено {count} релеев. Спрашиваем другой телефон…'
			},
			delivered: 'Другой телефон получил запрос. Его визитка идёт через релей…',
			// a link that expired or lost a part: the inviter answers the request themselves
			asked: 'Другой телефон получил запрос. Автора приглашения спрашивают, отправлять ли тебе визитку.',
			noAnswerAsked: {
				one: 'Другой телефон пока не отвечает ({count} попытка). На нём должен быть открыт deContact.',
				few: 'Другой телефон пока не отвечает ({count} попытки). На нём должен быть открыт deContact.',
				many: 'Другой телефон пока не отвечает ({count} попыток). На нём должен быть открыт deContact.',
				other: 'Другой телефон пока не отвечает ({count} попыток). На нём должен быть открыт deContact.'
			},
			noAnswer: {
				one: 'Другой телефон пока не отвечает ({count} попытка). Открыт ли на нём deContact, с QR-кодом на экране?',
				few: 'Другой телефон пока не отвечает ({count} попытки). Открыт ли на нём deContact, с QR-кодом на экране?',
				many: 'Другой телефон пока не отвечает ({count} попыток). Открыт ли на нём deContact, с QR-кодом на экране?',
				other: 'Другой телефон пока не отвечает ({count} попыток). Открыт ли на нём deContact, с QR-кодом на экране?'
			}
		},
		// the step it is at, in one line (CardArriving.svelte): words that need no relay; the steps open on a tap
		now: {
			identity: 'Секунду…',
			node: 'Подключение…',
			relay: 'Подключение…',
			request: 'Запрашиваем визитку…',
			card: 'Визитка уже идёт…',
			asked: 'Ждём ответа…'
		},
		// a link that expired, or lost a part on its way: said instead of "on its way" (onboarding-steps.js)
		link: {
			expired: {
				title: 'Срок действия этой ссылки-приглашения истёк',
				text: 'Ссылка-приглашение действует {hours} ч. Сейчас автора приглашения спрашивают, можно ли всё равно отправить тебе визитку: это сработает, только пока deContact открыт на том телефоне. Если ничего не придёт, попроси новую ссылку.',
				step: 'Срок действия ссылки-приглашения истёк'
			},
			invalid: {
				title: 'Эта ссылка-приглашение неполная',
				text: 'Часть ссылки потерялась или изменилась — так бывает при копировании или пересылке. Сейчас автора приглашения спрашивают, можно ли всё равно отправить тебе визитку: это сработает, только пока deContact открыт на том телефоне. Если ничего не придёт, попроси прислать ссылку ещё раз.',
				step: 'Ссылка-приглашение неполная'
			}
		},
		// the person's own card, in steps (OnBoarding.svelte)
		wizard: {
			steps: 'Шаги твоей визитки',
			next: 'Далее',
			back: 'Назад',
			enough: 'Достаточно: сохранить',
			meanwhile: 'Это может занять немного времени. А пока можно заполнить свою визитку.',
			fillMine: 'Заполнить мою визитку',
			name: { short: 'Имя', title: 'Кто ты?', lead: 'Всё на твоё усмотрение: достаточно имени или электронной почты.' },
			contact: { short: 'Связь', title: 'Как с тобой связаться?', lead: 'Телефон, мессенджер или профиль — если хочешь.' },
			address: { short: 'Адрес', title: 'Добавить адрес?', lead: 'Например, рабочий. Можно и пропустить.' },
			save: {
				short: 'Готово',
				lead: 'Вот что будет отправлено. Изменить это можно в любой момент, и изменение дойдёт само.',
				nothingYet: 'На твоей визитке пока ничего нет: ей нужно имя, электронная почта, телефон или профиль.'
			}
		},
		// the steps the inviter's card takes, and where it waits after 20 s without one (onboarding-steps.js)
		stall: {
			title: 'Шаги, которые проходит визитка',
			link: 'Ссылка-приглашение действительна',
			identity: 'Адресная книга на этом устройстве',
			node: 'Это устройство подключается к сети',
			relay: 'Есть связь с релеем',
			request: 'Другой телефон получает запрос',
			card: 'Визитка приходит',
			since: '(с {time})',
			hint: {
				identity: 'Если на этом шаге всё остановилось: перезагрузи страницу или открой ссылку прямо в Safari или Chrome, а не внутри другого приложения.',
				node: 'Если на этом шаге всё остановилось: перезагрузи страницу или открой ссылку прямо в Safari или Chrome, а не внутри другого приложения.',
				relay: 'С релеями приложение связывается как с сайтом, через порт 443. Если ни один не отвечает, попробуй другую сеть: Wi-Fi вместо мобильного интернета или наоборот. На iPhone может мешать «Частный узел» или «Ограничение трекинга по IP-адресу».',
				request: 'Запрос идёт через релей на другой телефон. Там должен быть открыт deContact, с QR-кодом на экране.',
				card: 'Другой телефон получил запрос и записывает свою визитку. Если на этом шаге всё остановилось: deContact должен оставаться открытым там, пока визитка не дойдёт.'
			}
		},
		inviter: 'Автор приглашения',
		saving: 'Сохраняем твою визитку…',
		savingAndSharing: 'Сохраняем твою визитку и отправляем её…',
		saveOnly: 'Только сохранить',
		save: 'Сохранить',
		problem: 'Не удалось сохранить твою визитку. Попробуй ещё раз.',
		// the link opened again after the person chose (OnBoarding.svelte): no form, what was done
		again: {
			title: 'Это приглашение тобой уже принято',
			shared: '{name} видит твою визитку.',
			sharing: 'Твою визитку получит {name}, как только ответит другой телефон.',
			only: 'Твоя визитка сохранена, но не отправлена: {name} её не видит.',
			saved: 'Твоя визитка сохранена.',
			contacts: 'К моим контактам',
			change: 'Изменить, что получает {name}'
		},
		// the link taken under another identity, or by somebody it was passed on to (OnBoarding.svelte)
		taken: {
			title: 'Это приглашение уже принято',
			you: 'Приглашение принято тобой? Тогда {name} уже видит твою визитку. Твоя адресная книга там, где принято приглашение: в браузере телефона или в приложении на главном экране. Открой её там или войди с ключом доступа.',
			youNameless: 'Приглашение принято тобой? Тогда твоя визитка уже отправлена. Твоя адресная книга там, где принято приглашение: в браузере телефона или в приложении на главном экране. Открой её там или войди с ключом доступа.',
			again: 'Её там больше нет или это кто-то другой? Тогда продолжи здесь: {name} получит вопрос, делиться ли визиткой.',
			againNameless: 'Её там больше нет или это кто-то другой? Тогда продолжи здесь: автор приглашения получит вопрос, делиться ли визиткой.',
			continue: 'Продолжить здесь'
		},
		// a link for a post that its inviter withdrew (#298)
		withdrawn: {
			title: 'Эта ссылка отозвана',
			text: 'Ссылку отозвали: её автор — {name}. Попроси новую — её может прислать {name}.',
			textNameless: 'Ссылку отозвали. Попроси у её автора новую.'
		}
	},
	// the terms of use, the privacy policy and the imprint (lib/legal/, LegalPage.svelte, AcceptTerms.svelte)
	legal: {
		back: 'Назад',
		updated: 'Редакция от {date}',
		others: 'Другие юридические тексты',
		terms: 'Условия использования',
		privacy: 'Конфиденциальность',
		imprint: 'Выходные данные',
		// the checkbox before an address book starts; the privacy policy is linked, not agreed to
		accept: { before: 'Я принимаю ', after: '.', privacyBefore: 'Как deContact обращается с данными: ', privacyAfter: '.' }
	},
	// how anybody checks that this is the published app (VerifyNote.svelte)
	verify: {
		title: 'Это настоящее приложение? Проверь.',
		text: 'Код этого приложения открыт. Ты можешь самостоятельно проверить, отдаёт ли этот сайт в точности то, что было опубликовано из этого кода, — за несколько шагов, которые может повторить любой.',
		link: 'Как проверить',
		forged:
			'Лучше открой инструкцию на GitHub самостоятельно ({repository}): поддельное приложение может отсюда сослаться куда угодно.'
	},
	gate: {
		title: 'Твоя адресная книга, которая обновляется сама',
		// the start screen says what deContact is, what it is good for, and why it asks for a
		// passkey (#110); the examples are behind "Why is this useful?"
		tagline: 'обновляется сама · локальная · peer-to-peer',
		lead: 'Ты обмениваешься визитками по QR-коду, и твои контакты сами получают все изменения.',
		useful: 'Так с тобой смогут связаться и после переезда или смены работы.',
		// the four whose address books people know; what the sentence does not say about them is in
		// docs/threat-model.md ("Not stored with Google, Apple, Microsoft or Meta")
		private:
			'Твои контактные данные не хранятся ни у Google, ни у Apple, ни у Microsoft, ни у Meta. Они защищены сквозным шифрованием: прочитать их можете только ты и твои контакты.',
		why: 'Ключ доступа открывает твою адресную книгу: без учётной записи и без пароля.',
		usefulTitle: 'Чем это полезно?',
		usefulText:
			'С людьми, с которыми знакомишься на конференции, на курсах, в университете или на работе, легко потерять связь: потом ты переезжаешь, меняешь работу, номер телефона или адрес электронной почты, уходишь из соцсети. С deContact они сами получают твои новые данные, а ты — их.',
		otherWays: 'Другие способы открыть',
		legacySeedRemoved:
			'Теперь deContact открывает твою идентичность ключом доступа. Сид-фраза, которая хранилась в этом браузере, удалена; её DID и адресная книга не переносятся.',
		unsupported: 'Этот браузер не умеет работать с ключами доступа.',
		askNewTitle: 'Для этого ключа доступа не нашлось адресной книги',
		askNewText:
			'Если твоя адресная книга deContact создана этим ключом доступа на этом экране, продолжай: та же идентичность и адресная книга вернутся из сети. Если им защищена адресная книга после ссылки-приглашения, не продолжай — иначе начнётся новая, пустая адресная книга: запись её хранилища могла ещё не дойти до сети, так что поищи ещё раз чуть позже. В остальных случаях нажми «Отмена» и открой ссылку для устройства, импортируй файл хранилища или используй слова восстановления.',
		continueWithPasskey: 'Продолжить с этим ключом доступа',
		lookAgain: 'Поискать ещё раз',
		installedHint:
			'Здесь deContact начинает с нуля: приложение на экране «Домой» не хранит ничего из Safari. Войди с ключом доступа, которым защищена твоя адресная книга, — с тем, что создан последним, — и адресная книга вернётся из сети.',
		// installed before the address book was secured: there is no passkey to sign in with yet
		installedNotSecured:
			'Адресная книга ещё не защищена? Вернись в Safari, где она ещё открыта, защити её там ключом доступа, а потом снова открой это приложение.',
		onboardingHint: 'Создай ключ доступа, чтобы открыть свою адресную книгу, — и контактные данные придут.',
		handedOver:
			'Здесь есть хранилище с другого устройства: открой его одним из его ключей доступа или словами восстановления.',
		unlock: 'Открыть ключом доступа',
		anotherPasskey: 'Другой ключ доступа',
		// a passkey of a former passkey domain, or of this address only (passkey-domains.js)
		olderPasskey: 'Ключ доступа для {domain}',
		passkeyName: 'Название нового ключа доступа (необязательно)',
		passkeyNamePlaceholder: 'напр. Ноутбук',
		create: 'Создать новую адресную книгу',
		signIn: 'Войти с имеющимся ключом доступа',
		restoreWords: 'Использовать слова восстановления',
		wordsLabel: 'Твои 24 слова восстановления',
		openWithWords: 'Открыть словами восстановления',
		chooseFile: 'Открыть файл хранилища с другого устройства',
		opening: 'Открываем хранилище…',
		noneCreated:
			'Адресная книга не создана. Открой ссылку для устройства, импортируй файл хранилища или используй слова восстановления.',
		noVault: 'В этом файле нет хранилища deContact.'
	},
	passkeys: {
		hint: 'Каждый из них открывает одно и то же хранилище, а с ним — ту же идентичность и адресную книгу.',
		recoveryWords: 'Слова восстановления',
		openedNow: '{label} (вход в этом сеансе)',
		added: 'добавлено {date}',
		reallyRemove: 'Точно удалить: {label}',
		keep: 'Оставить',
		remove: 'Удалить: {label}',
		name: 'Название нового ключа доступа (необязательно)',
		namePlaceholder: 'напр. Ключ безопасности',
		add: 'Добавить ключ доступа',
		// a passkey that belongs to another domain than the one new passkeys are made for (passkey-domains.js)
		domain: 'для {domain}',
		writeDown:
			'Запиши эти 24 слова в этом порядке и храни их в надёжном месте. Они показываются только сейчас и нигде не сохраняются.',
		oldWordsStay:
			'Старые слова по-прежнему открывают более ранние копии данных твоего хранилища, а с ними — твою идентичность. Уничтожь их, как только запишешь новые.',
		wroteDown: 'Слова записаны',
		keepWords: 'Оставить эти слова восстановления',
		replaceWords: 'Заменить слова восстановления',
		setUpWords: 'Создать слова восстановления',
		linkDevice: 'Привязать другое устройство',
		download: 'Скачать файл хранилища',
		linkHint:
			'Открой эту ссылку на другом устройстве, а затем открой там хранилище одним из ключей доступа или словами восстановления. В записи хранилища нет ничего секретного.',
		deviceLink: 'Ссылка для устройства',
		deviceLinkQr: 'QR-код ссылки для устройства',
		// whether a relay holds the address book and the vault record (PasskeySettings.svelte)
		onRelay: {
			asking: 'Спрашиваем релеи, хранят ли они твою адресную книгу и хранилище…',
			held: 'Релей хранит твою адресную книгу и твоё хранилище — для каждого ключа доступа и для слов восстановления: пустое устройство их найдёт.',
			notHeld:
				'Сейчас ни один релей не хранит твою адресную книгу и твоё хранилище, поэтому пустое устройство не нашло бы их ни по ключу доступа, ни по словам восстановления. Подержи приложение открытым и на связи ещё немного или скачай файл хранилища.',
			again: 'Спросить релеи ещё раз'
		}
	},
	// the passkey after the exchange (#97): a temporary identity until it is secured
	secure: {
		// where the person is after the invitation: the card saved, the passkey, installing (SecureOffer.svelte)
		way: { label: 'Твои следующие шаги', saved: 'Визитка сохранена', secure: 'Защитить ключом доступа', install: 'Установить приложение' },
		title: {
			one: 'Сохранить {count} контакт?',
			few: 'Сохранить {count} контакта?',
			many: 'Сохранить {count} контактов?',
			other: 'Сохранить {count} контактов?'
		},
		text: 'Защити адресную книгу ключом доступа. До тех пор она живёт только в этой вкладке: если её закрыть, твоя часть обмена пропадёт.',
		button: 'Защитить ключом доступа',
		notNow: 'Не сейчас',
		busy: 'Создаём ключ доступа…',
		settingsTitle: 'Ещё не защищено',
		settingsText: 'Эта адресная книга живёт только в этой вкладке. Защити её ключом доступа, чтобы потом открыть снова.',
		installTitle: 'Ещё один шаг: установи deContact',
		installWhy: 'После установки твои контакты остаются на этом телефоне, а их новые адреса и номера приходят к тебе сами — без сервера, которому они принадлежат.',
		words: 'Записать слова восстановления',
		signIn: 'Уже есть ключ доступа deContact? Войти',
		// an iPhone: the installed app keeps its address book apart from Safari's
		signInHere: 'Уже пользуешься deContact на этом устройстве? Войди, и эта визитка попадёт в твою адресную книгу.',
		signInWithPasskey: 'Войти с ключом доступа'
	},
	// recovery words and a second passkey, once the address book has grown (SafeguardsOffer.svelte, safeguards.js)
	safeguards: {
		title: {
			one: '{count} контакт: позаботься о сохранности',
			few: '{count} контакта: позаботься о сохранности',
			many: '{count} контактов: позаботься о сохранности',
			other: '{count} контактов: позаботься о сохранности'
		},
		text: 'Если этот ключ доступа потеряется, адресную книгу снова откроют слова восстановления на бумаге или второй ключ доступа (другое устройство, ключ безопасности).',
		passkey: 'Добавить второй ключ доступа',
		later: 'Позже',
		settings: 'И то и другое есть также в разделе «Настройки → Ключи доступа и восстановление».'
	},
	// opened with a passkey of a former passkey domain (PasskeyMove.svelte, passkey-domains.js)
	passkeyMove: {
		text: 'Твой ключ доступа относится к {domain}. Создай ещё один для {current}: он открывает твою адресную книгу здесь и в других приложениях этого типа.',
		move: 'Создать новый ключ доступа',
		later: 'Позже',
		done: 'Готово: теперь твою адресную книгу открывает новый ключ доступа.',
		refused: 'Этот браузер пока не может создать здесь такой ключ доступа. Твой ключ доступа продолжает работать.'
	},
	// an invitation that opened in one instance, for whoever uses another (OpenElsewhere.svelte)
	elsewhere: {
		lead: 'Пользуешься другим приложением этого типа, и вход выше не находит твой ключ доступа? Открой приглашение там:',
		open: 'Открыть в {name}'
	},
	// an invitation that opened in an app's own browser (in-app-browser.js)
	inApp: {
		title: 'Эту визитку лучше открыть в {browser}',
		titleBrowser: 'Эту визитку лучше открыть в твоём браузере',
		where: 'Ты во встроенном браузере приложения {app}.',
		whereNameless: 'Ты во встроенном браузере какого-то приложения.',
		// the link is good once without asking: what opens here does not stay, so the hint comes before the card
		why: 'Чтобы сохранить визитку, открой ссылку в {browser}: ключи доступа здесь обычно не работают, так что визитка у тебя не останется. Установить deContact отсюда тоже нельзя.',
		whyBrowser: 'Чтобы сохранить визитку, открой ссылку в своём браузере: ключи доступа здесь обычно не работают, так что визитка у тебя не останется. Установить deContact отсюда тоже нельзя.',
		open: 'Открыть в {browser}',
		openBrowser: 'Открыть в браузере',
		copy: 'Скопировать ссылку',
		copied: 'Скопировано. Вставь её в адресную строку {browser}.',
		copiedBrowser: 'Скопировано. Вставь её в адресную строку браузера.',
		copyByHand: 'Скопировать здесь не получается. Выдели ссылку и скопируй её:',
		link: 'Ссылка-приглашение',
		menu: 'Или воспользуйся меню этого приложения (⋯ или значок компаса): «Открыть в браузере».',
		continue: 'Продолжить здесь'
	},
	wordsProblem: {
		count: {
			one: 'Это {count} слово, а нужно ровно 24.',
			few: 'Это {count} слова, а нужно ровно 24.',
			many: 'Это {count} слов, а нужно ровно 24.',
			other: 'Это {count} слов, а нужно ровно 24.'
		},
		unknown: 'Слово {position} («{word}») — не слово восстановления.',
		quoted: '«{word}»',
		or: ' или ',
		meant: 'Может быть, {words}?',
		more: {
			one: 'Ещё {count} слово — не слово восстановления.',
			few: 'Ещё {count} слова — не слова восстановления.',
			many: 'Ещё {count} слов — не слова восстановления.',
			other: 'Ещё {count} слов — не слова восстановления.'
		},
		checksum: 'Все 24 — слова восстановления, но они не сходятся друг с другом: вероятно, одно записано неверно или два переставлены местами.'
	},
	// how many of the 24 words are typed. `one` takes the number too: French counts none as one
	wordsCount: { one: '{count} из 24 слов', few: '{count} из 24 слов', many: '{count} из 24 слов', other: '{count} из 24 слов' },
	passkeyProblem: {
		cancelledOrTimedOut: 'Запрос ключа доступа отменён, или его время истекло.',
		// added on an iPhone or iPad, and on Android (identity/passkeys.js passkeyProblem)
		hintIos: 'Если это повторится: проверь в разделе «Настройки → Пароли», что Связке ключей iCloud разрешено хранить ключи доступа, и открой deContact прямо в Safari, а не внутри другого приложения.',
		hintAndroid: 'Если это повторится: проверь, что на телефоне включена блокировка экрана и что Google Менеджеру паролей разрешено хранить ключи доступа, и открой deContact прямо в Chrome, а не внутри другого приложения.',
		alreadyThere: 'На этом устройстве уже есть ключ доступа для этой адресной книги: войди с ним.',
		cancelled: 'Отменено.',
		noPrf:
			'Этот ключ доступа не может вывести секрет (нет поддержки PRF). Используй другой ключ доступа, менеджер паролей или ключ безопасности с PRF.',
		// on an iPhone or iPad instead of noPrf (identity/passkeys.js passkeyProblem)
		noPrfIos:
			'Этот ключ доступа не может вывести секрет (нет поддержки PRF). На iPhone или iPad это умеет только ключ доступа в Связке ключей iCloud (iOS 18 или новее): ключ безопасности вроде YubiKey deContact там использовать не может, потому что iOS не передаёт ему этот запрос.',
		slotRemoved: 'Этот ключ доступа удалён из адресной книги, которая хранится здесь.',
		locked: 'Этот ключ не открывает адресную книгу.',
		slotExists: 'Этот ключ доступа уже открывает здесь одну адресную книгу.',
		slotInUse:
			'То, чем хранилище открыто в этом сеансе, сейчас нельзя удалить или заменить. Сначала открой хранилище другим ключом доступа.',
		storeUnreadable: 'Хранилище в этом браузере не удаётся прочитать; оно оставлено как есть.',
		// the words are right, but nothing they open is here, in a file or with a relay (session.js unlockWithWords)
		wordsNoVault:
			'Для этих слов восстановления адресная книга не найдена: её нет в этом браузере, и сейчас её не хранит ни один релей. На устройстве, где твоя адресная книга открыта, скачай файл хранилища или открой ссылку для устройства («Настройки → Ключи доступа и восстановление»), открой это здесь, а потом снова введи слова. Или это старые слова, которые с тех пор заменены.'
	},
	// what <passkey-step-dialog> says before the passkey prompts deContact asks for
	passkeyStep: {
		create: {
			title: 'Теперь создай ключ доступа',
			why: 'Твоё устройство создаст ключ доступа для этого приложения — например, с Touch ID или PIN-кодом.'
		},
		prf: {
			title: 'Теперь ключ для твоих данных',
			why: 'Ключ доступа передаёт приложению секрет, а из него получается ключ для твоих данных.'
		}
	},
	// other apps paired with this address book (lib/apps, docs/connected-apps.md)
	apps: {
		intro: 'Приложения, которые ты подключаешь, например приложение для счетов, могут искать по всем твоим контактам, включая семью и друзей, читать визитку контакта целиком, добавлять новые контакты, создавать ссылки на формы по добавленным тобой шаблонам и видеть, какие приложения показывают тебе твои контакты. Доступ к твоей адресной книге у них есть, только пока deContact открыт на этом устройстве, и только после того, как ты подтвердишь, кто ими пользуется.',
		notSecured: 'Сначала защити адресную книгу ключом доступа. После этого можно подключать приложения.',
		connectWithLink: 'Подключить по ссылке',
		connectWithCode: 'Подключить по коду',
		link: {
			title: 'Ссылка для одного приложения',
			help: 'Открой ссылку в приложении или отсканируй им код. Затем введи здесь шесть цифр, которые покажет приложение.',
			label: 'Ссылка для приложения',
			qr: 'QR-код ссылки для приложения',
			until: 'Работает один раз, до {time}.',
			copy: 'Скопировать ссылку',
			copied: 'Скопировано',
			close: 'Закрыть'
		},
		window: {
			title: 'Две минуты для запросов от приложений',
			help: 'В приложении добавь эту адресную книгу по адресу ниже и подключись. Затем введи здесь шесть цифр, которые покажет приложение.',
			address: 'Адрес этой адресной книги',
			until: 'Открыто до {time}.',
			close: 'Закрыть сейчас'
		},
		list: 'Подключённые приложения',
		none: 'Пока не подключено ни одного приложения.',
		usedBy: 'Кто использует: {who}',
		you: 'ты',
		connected: 'Подключено {date}',
		lastUsed: 'Использовалось {date}',
		neverUsed: 'Ещё не использовалось',
		disconnect: 'Отключить',
		scopes: {
			'contacts:card:search': 'Искать по всем твоим контактам по имени, организации или городу',
			'contacts:card:read': 'Читать визитку контакта целиком',
			'contacts:card:create': 'Добавлять в твою адресную книгу новые контакты с пометкой своего названия, в том числе пока она закрыта (они ждут на релее в зашифрованном виде); никогда не менять и не удалять контакты',
			'contacts:form-link:create': 'Создавать ссылки на формы по добавленным тобой шаблонам, через которые кто-то добавляет свою визитку в твою адресную книгу',
			'contacts:app:read': 'Видеть, какие приложения показывают тебе твои контакты, вместе с именами контактов'
		},
		request: {
			title: '{app} хочет подключиться',
			who: 'Кто использует: {who}',
			device: 'Устройство {peer}',
			asks: 'Приложение просит разрешения (сними галочку с того, чего ему делать нельзя):',
			noScope: 'Оставь хотя бы одну галочку или отклони запрос.',
			code: 'Код из приложения',
			codeHelp: 'Шесть цифр. Подключай, только если это те самые, что показывает приложение.',
			wrongCode: 'Это не тот код, который показывает приложение. Посмотри ещё раз или отклони запрос.',
			connect: 'Подключить',
			decline: 'Отклонить'
		}
	},
	// the apps we show on our card, and those a contact shows us (#341, lib/card/card-apps.js)
	cardApps: {
		title: 'Приложения на твоей визитке',
		intro: 'Покажи своим контактам, какими приложениями ты пользуешься, например приложением для счетов. Тогда их приложения смогут предложить работать с твоими. Никто не видит приложение, пока ты не отметишь, кто его видит.',
		online: 'Кто видит здесь приложение, может также узнать, открыто ли оно сейчас.',
		none: 'На твоей визитке пока нет приложений.',
		offers: 'Предлагает: {extensions}',
		shownTo: 'Кто видит «{name}»',
		noCircle: 'Контакты без круга',
		remove: 'Удалить',
		removeNamed: 'Удалить «{name}»',
		add: {
			title: 'Добавить приложение',
			help: 'Найди в приложении ссылку, чтобы поделиться им (часто в разделе «Поделиться» или «Подключить»), скопируй её и вставь сюда. Ссылка говорит, где находится приложение и что оно предлагает. Секретов в ней нет.',
			link: 'Ссылка приложения',
			label: 'Название, которое видят твои контакты',
			labelPlaceholder: 'Счета',
			button: 'Добавить'
		},
		problem: {
			invitation: 'Это приглашение к подключению. Все, кто прочитает твою визитку, могли бы подключиться по нему. Вставь вместо него ссылку, которую приложение показывает, чтобы им поделиться.',
			link: 'Это не ссылка приложения. Такая ссылка начинается с web+ucep:peer, или это веб-адрес, в котором она есть.',
			extension: 'В этой ссылке не сказано, что предлагает приложение. Скопируй ссылку, которую приложение показывает, чтобы им поделиться.',
			label: 'Дай приложению название от 1 до 60 знаков.',
			known: 'Это приложение уже есть на твоей визитке.',
			full: 'На твоей визитке помещается не больше 8 приложений. Сначала удали одно.',
			save: 'Не удалось сохранить. Попробуй ещё раз.'
		},
		theirs: {
			title: 'Приложения, которыми пользуется {name}',
			titleNameless: 'Приложения, которыми пользуется этот контакт',
			help: 'Твой контакт показывает тебе эти приложения, чтобы твои приложения могли предложить работать с ними. Само ничего не подключается.',
			copy: 'Скопировать ссылку',
			copied: 'Скопировано'
		}
	},
	settings: {
		did: 'DID',
		didHelp: 'Получен из хранилища твоих ключей доступа: один и тот же для каждого из них',
		peerId: 'PeerId (LibP2P)',
		peerIdHelp: 'У каждого устройства свой уникальный ID узла, не зависящий от твоей идентичности',
		peers: 'Подключённые узлы',
		peersHelp: 'Число узлов, подключённых в нашей сети peer-to-peer',
		webrtc: 'WebRTC',
		webrtcHelp: 'Прямые соединения с другими браузерами. Выкл.: только через релей.',
		// a browser without WebRTC, e.g. Firefox with media.peerconnection.enabled off (webrtc-support.js)
		webrtcMissing: 'В этом браузере нет WebRTC или он отключён: связь с другими браузерами идёт через релей.',
		// the network reads WebRTC only when it starts (NetworkSettings.svelte)
		webrtcAfterReload: 'Применится после перезагрузки.',
		reloadNow: 'Перезагрузить сейчас',
		webrtcSecureFirst: 'Применится после перезагрузки. Сначала защити адресную книгу: до тех пор она живёт только в этой вкладке и при перезагрузке пропадёт.',
		// a relay of the person's own (#228, OwnRelays.svelte, lib/network/own-relays.js)
		ownRelay: {
			title: 'Свой релей',
			help: 'Релей соединяет твои устройства с устройствами твоих контактов и хранит твою адресную книгу, пока твои устройства выключены. Помимо встроенных релеев deContact может использовать тот, который держишь ты или кто-то, кому ты доверяешь. Тогда он указывается в твоей визитке, чтобы им пользовались и твои другие устройства, и приложения твоих контактов.',
			guide: 'Как запустить свой релей',
			// the guide's first step: the relay's RELAY_OWNER_DIDS
			did: 'Релею, который ты настраиваешь, нужно сообщить, для кого он работает: в его настройках должен быть твой DID.',
			copyDid: 'Скопировать мой DID',
			address: 'Адрес релея',
			addressHelp: 'Вставь то, что выводит релей. Адрес начинается с /dns4/ или /ip4/ и заканчивается на /p2p/ и ID узла релея. Адресов может быть несколько: deContact возьмёт те, к которым может подключиться браузер.',
			add: 'Проверить и сохранить',
			step: {
				dialling: 'Подключаемся к релею…',
				asking: 'Просим релей хранить твою адресную книгу…'
			},
			saved: 'Сохранено. Теперь deContact подключается к этому релею в первую очередь, и он указан в твоей визитке: им пользуются и твои другие устройства, а контакты связываются с тобой через него.',
			waiting: 'ещё не подключён',
			remove: 'Удалить',
			removeOf: 'Удалить релей {id}',
			full: 'Своих релеев может быть не больше {max}. Удали один, чтобы добавить другой.',
			error: {
				empty: 'Введи адрес релея.',
				notAddress: 'Это не адрес релея. Он начинается с /dns4/ или /ip4/ и заканчивается на /p2p/ и ID узла.',
				noPeerId: 'Из адреса не видно, какой это релей: в конце не хватает /p2p/ и ID узла релея.',
				notWebSocket: 'Браузер не может подключиться по этому адресу. Возьми тот, в котором есть /tls/ws или /wss.',
				insecure: 'Этот адрес не зашифрован (/ws). deContact подключается к релею только по зашифрованному адресу, с /tls/ws или /wss: релею нужен сертификат.',
				full: 'Своих релеев может быть не больше {max}. Удали один, чтобы добавить другой.',
				notStarted: 'Сеть ещё не запущена. Попробуй ещё раз чуть позже.',
				unreachable: 'Релей не ответил по этому адресу.',
				notRelay: 'По этому адресу что-то отвечает, но соединения оно не передаёт: это не релей.',
				noBooks: 'Релей отвечает, но твою адресную книгу не хранит. Либо он вообще не хранит адресные книги deContact (он должен работать с контроллером доступа deContact), либо только адресные книги круга контактов своего оператора, а тебя в нём нет.'
			}
		},
		dropFollowers: 'Удалить базы подписок и подписчиков',
		dropAddressBook: 'Удалить базу адресной книги',
		// the sections of Settings, each a page of its own (#110)
		sections: {
			appearance: 'Оформление',
			security: 'Ключи доступа и восстановление',
			circles: 'Круги',
			apps: 'Подключённые приложения',
			forms: 'Ссылки на формы',
			network: 'Сеть',
			// what only a developer needs
			developer: 'Для разработчиков'
		},
		sectionsLabel: 'Разделы настроек',
		// back to the list, where it is not beside the section
		back: 'Все настройки',
		// the line under each section in the list: where it stands
		state: {
			appearance: '{theme} · {accent}',
			theme: {
				system: 'светлая или тёмная, как на устройстве',
				light: 'Светлая',
				dark: 'Тёмная'
			},
			security: '{passkeys} · {words}',
			passkeys: { one: '{count} ключ доступа', few: '{count} ключа доступа', many: '{count} ключей доступа', other: '{count} ключей доступа' },
			words: 'слова восстановления созданы',
			noWords: 'слов восстановления нет',
			notSecured: 'Ещё не защищено: только эта вкладка',
			circles: '{circles} · новые коды: {newCodes}',
			circleCount: { one: '{count} круг', few: '{count} круга', many: '{count} кругов', other: '{count} кругов' },
			wholeCard: 'вся твоя визитка',
			apps: {
				one: '{count} приложение подключено',
				few: '{count} приложения подключено',
				many: '{count} приложений подключено',
				other: '{count} приложений подключено'
			},
			noApps: 'Нет подключённых приложений',
			forms: '{templates} · {open}',
			formTemplates: {
				one: '{count} шаблон формы',
				few: '{count} шаблона форм',
				many: '{count} шаблонов форм',
				other: '{count} шаблонов форм'
			},
			openLinks: {
				one: '{count} действующая ссылка',
				few: '{count} действующие ссылки',
				many: '{count} действующих ссылок',
				other: '{count} действующих ссылок'
			},
			noOpenLinks: 'нет действующих ссылок',
			network: '{peers} · {webrtc}',
			webrtcOn: 'WebRTC вкл.',
			webrtcOff: 'WebRTC выкл.',
			developer: 'DID, ID узла, удаление баз данных'
		},
		drop: 'Удалить',
		dropFollowersTitle: 'Удалить копии других адресных книг?',
		dropFollowersText: 'Это устройство забудет свои копии адресных книг твоих контактов. Твоя визитка и твои ключи доступа останутся.',
		dropAddressBookTitle: 'Удалить твою адресную книгу на этом устройстве?',
		dropAddressBookText: 'Это устройство забудет твою адресную книгу: твою визитку и твои контакты. То, что хранят другие устройства и релеи, останется.'
	},
	// the toasts: sentences, without hashes, DIDs or command names (those go to the console, #110)
	notify: {
		contactAdded: 'Сохранено в твоей адресной книге.',
		// another place was opened while the card form had changes (operations.js leaveMyCard)
		cardChangesWait: 'Твои изменения ещё не сохранены. Они ждут тебя в разделе «Моя визитка».',
		cardUpdated: 'Твоя визитка обновлена. Твои контакты сами получат новую версию.',
		cardUpdatedWithChangesElsewhere: 'Твоя визитка обновлена. Тем временем она изменилась и в другом месте — на другом устройстве или через приложение: эти изменения тоже сохранены.',
		cardChangedTooMany: 'Тем временем на другом устройстве добавились визитки. Теперь их больше пяти: удали ненужные, а затем обнови.',
		contactUpdated: 'Сохранено.',
		contactRemoved: 'Контакт {name} удалён: твои обновления туда больше не приходят.',
		contactRemovedNameless: 'Контакт удалён: твои обновления туда больше не приходят.',
		contactRemovedKept: 'Контакт {name} удалён. Твоя визитка там остаётся.',
		contactRemovedKeptNameless: 'Контакт удалён. Твоя визитка там остаётся.',
		sharingStopped: '{name} больше не получает твою визитку.',
		sharingStoppedNameless: 'Этот контакт больше не получает твою визитку.',
		merged: 'Контакт {name} объединён.',
		mergedNameless: 'Объединено.',
		contactDeleted: 'Визитка «{name}» удалена.',
		contactDeletedNameless: 'Удалено.',
		invitationCopied: 'Ссылка-приглашение скопирована.',
		addressCopied: 'Код скопирован. Другой человек вставит его на экране «Обмен».',
		didCopied: 'Твой DID скопирован.',
		cardAddressCopied: 'Адрес скопирован.',
		cardTooLong: 'Не сохранено: одно из полей слишком длинное. Оно отмечено в форме.',
		noteSaved: 'Заметка сохранена.',
		circleChanged: 'Сохранено. Контакт получает то, что показывает этот круг.',
		fontTooLarge: 'Не сохранено: шрифт {name} слишком велик для твоей визитки, даже если взять только её буквы. Выбери, пожалуйста, другой.',
		fontProblem: 'Не сохранено: один из шрифтов твоей визитки не удалось использовать.',
		businessCardChanged: 'Сохранено. Теперь контакт получает эту визитку.',
		circlesSaved: 'Круги сохранены. Твои контакты получают то, что показывает их круг.',
		cardAppsSaved: 'Сохранено. Твои контакты получают приложения, которые видит их круг.',
		mainBusinessCard: 'Сохранено. Все получатели твоей основной визитки теперь получают эту.',
		requestSent: 'Запрос отправлен. Визитка придёт, как только на него ответят.',
		// the code of somebody we have, scanned or pasted again (#263)
		requestKnown: '{name} уже есть в твоих контактах. Эта визитка обновляется сама.',
		requestKnownNameless: 'Этот контакт уже есть в твоей адресной книге. Его визитка обновляется сама.',
		requestNotDelivered: 'Пока не доставлено. Приложение продолжает попытки, пока оно открыто.',
		noDevice: 'В этом коде не указано устройство. Отсканируй QR-код человека, которому хочешь отправить запрос.',
		noContactAddress: 'Это не код deContact. Отсканируй QR-код человека, которому хочешь отправить запрос.',
		cardWritten: 'Твоя визитка уже в пути: её получит {name}.',
		cardWrittenNameless: 'Твоя визитка уже в пути.',
		designsOffered: 'Для тебя есть дизайны визитки, их автор — {name}. Они ждут в разделе «Моя визитка».',
		designsOfferedNameless: 'Для тебя есть дизайны визитки от одного из контактов. Они ждут в разделе «Моя визитка».',
		requestDeclined: 'Отклонено. Твою визитку этот человек не получит.',
		postAnswers: 'На твою ссылку для поста ответили. Ответы ждут на экране «Обмен».',
		openedWithWords: 'Открыто словами восстановления. Добавь ключ доступа для этого устройства в настройках.',
		passkeyAdded: 'Ключ доступа добавлен. Он открывает ту же адресную книгу.',
		slotRemoved: 'Удалено: твою адресную книгу это больше не открывает.',
		wordsKept: 'Теперь твою адресную книгу открывают и слова восстановления.',
		secured: 'Твоя адресная книга защищена ключом доступа.',
		// a request came with an invitation link that is not good: the dialog asks instead
		invitationLink: {
			malformed: 'Запрос пришёл с повреждённой ссылкой-приглашением, поэтому решаешь ты.',
			notOurs: 'Запрос пришёл с чужой ссылкой-приглашением, поэтому решаешь ты.',
			expired: 'Запрос пришёл с просроченной ссылкой-приглашением, поэтому решаешь ты.',
			notIssuedHere: 'Запрос пришёл со ссылкой-приглашением с другого устройства, поэтому решаешь ты.',
			alreadyUsed: 'Запрос пришёл с уже использованной ссылкой-приглашением, поэтому решаешь ты.',
			other: 'Запрос пришёл со ссылкой-приглашением, которую нельзя использовать, поэтому решаешь ты.'
		}
	},
	// a card as a vCard for the phone's own address book (VCardButton.svelte, lib/card/vcard.js, #146)
	merge: {
		title: 'Объединение',
		lead: 'Один человек с двумя идентичностями. Какую запись оставить?',
		seen: 'последний раз в сети: {value}',
		neverSeen: 'ещё ни разу в сети',
		carried: 'То, что есть только в другой записи, попадёт в твою заметку:',
		nothingCarried: 'В другой записи нет ничего, чего нет в этой.',
		noteHeader: 'Из прежней визитки:',
		warning: 'Другая запись будет удалена: её идентичность больше не получит от тебя обновлений, а твоя визитка уйдёт из её адресной книги.',
		confirm: 'Объединить'
	},
	// a set of business card designs handed over by a link (#215, card/design-set.js)
	designs: {
		// the receiver (DesignSet.svelte)
		title: 'Дизайны для твоей визитки',
		titleNamed: 'Дизайны для твоей визитки: {name}',
		from: 'Они сделаны для тебя. Автор: {name}.',
		fromYou: 'Это твоя коллекция. Вот что показывает ссылка — здесь с твоей собственной визиткой.',
		fromUnknown: 'Их автор — кто-то, у кого есть эта ссылка. Просмотр ничего твоего не раскрывает.',
		lead: 'Каждый дизайн показан с твоей собственной визиткой. Возьми то, что нравится; если просто закрыть страницу, ничего не изменится.',
		looking: 'Ищем дизайны…',
		some: 'Дизайнов здесь: {count} из {of}; остальные ещё в пути.',
		none: 'По этой ссылке дизайны не найдены. Возможно, устройство, на котором она создана, офлайн, а у релеев их пока нет: попробуй позже.',
		incomplete: 'Дизайнов получено: {count} из {of}. Открой ссылку позже, чтобы увидеть остальные.',
		badLink: 'Эта ссылка неполная. Попроси прислать её ещё раз.',
		noCard: 'Твоя визитка пока пуста. Сначала заполни её: дизайны показываются с твоими данными.',
		fillIn: 'Заполнить мою визитку',
		untitled: 'Дизайн {n}',
		landscape: 'Горизонтально',
		portrait: 'Вертикально',
		where: 'Где использовать',
		newCard: 'Новая визитка',
		mainCard: 'Моя основная визитка',
		name: 'Название новой визитки',
		take: 'Использовать этот дизайн',
		// the dialog after the tap (DesignChoices.svelte)
		takeTitle: 'Использовать «{name}»',
		takeConfirm: 'Использовать',
		noRoom: 'Для ещё одной визитки места нет: используй дизайн для одной из имеющихся или сначала удали одну.',
		room: 'Можно добавить ещё визиток: {count}.',
		taken: 'Добавлено как визитка «{name}».',
		takenFor: 'У визитки «{name}» теперь этот дизайн.',
		takenForMain: 'У твоей основной визитки теперь этот дизайн.',
		// asked at once when a design became a new business card (DesignChoices.svelte)
		askMain: 'Сделать «{name}» твоей основной визиткой? Тогда её будут получать все, кто получает основную и для кого не выбрана другая.',
		askMainContact: 'Сделать «{name}» твоей основной визиткой или отправлять её только одному контакту — {contact}? Основную получают все, для кого не выбрана другая.',
		makeMain: 'Сделать основной',
		onlyFor: 'Только для: {name}',
		keepOther: 'Оставить ещё одной визиткой',
		madeMain: '«{name}» теперь твоя основная визитка. Прежняя осталась как ещё одна визитка.',
		givenTo: '{contact} теперь получает «{name}». Все остальные по-прежнему получают основную.',
		kept: '«{name}» остаётся ещё одной визиткой. Какую визитку получает контакт, выбирается на его странице.',
		answerProblem: 'Не удалось сохранить. Попробуй ещё раз.',
		show: 'Показать мои визитки',
		problem: 'Не удалось сохранить дизайн.',
		// on My business card, once it is saved (MyCard.svelte)
		waiting: 'Тебя ждут дизайны, сделанные специально для тебя.',
		look: 'Посмотреть',
		// designs a contact made for us (MyCard.svelte, ContactPage.svelte, card/design-offer.js)
		offered: 'Для тебя есть дизайны визитки. Автор: {name}.',
		offeredNameless: 'Для тебя есть дизайны визитки от одного из контактов.',
		offeredNamed: 'Для тебя есть дизайны визитки «{set}». Автор: {name}.',
		// designs we made for a contact (ContactPage.svelte)
		sent: 'Этому контакту отправлены твои дизайны визитки.',
		sentNamed: 'Этому контакту отправлены твои дизайны визитки: «{set}».',
		withdraw: 'Забрать обратно',
		sendDesigns: 'Отправить дизайны',
		// the maker (ShareDesigns.svelte)
		share: 'Поделиться дизайнами',
		shareTitle: 'Поделиться своими дизайнами',
		shareLead: 'Твои дизайны в виде коллекции: тот, кто её получит, увидит каждый дизайн со своей визиткой и возьмёт то, что понравится. Передаются только дизайны, из твоей визитки — ничего.',
		noDesigns: 'Своих дизайнов у тебя пока нет: импортируй собственный через «{where}» на вкладке «Дизайн». Ниже можно порекомендовать один из дизайнов приложения.',
		toDesign: 'К дизайну моей визитки',
		shareLeadApp: 'Получатель открывает ссылку, видит каждый дизайн со своей визиткой и берёт то, что нравится. Передаются только дизайны, из твоей визитки — ничего.',
		// the app's own designs, recommended (card/design-set.js builtinDesigns)
		appDesigns: 'Порекомендовать один из дизайнов приложения',
		appLead: 'Они есть в каждом deContact: передаётся только то, какой из них выбран. В более старой версии приложения нового дизайна может не быть.',
		recommend: 'Порекомендовать «{name}»',
		tooMany: 'В коллекции для одного человека или для ссылки дизайнов может быть не больше {count}.',
		tooManyPublic: 'В коллекции дизайнов может быть не больше {count}.',
		shareLeadContact: 'Получатель: {name}. Каждый дизайн показывается с визиткой получателя, и можно взять то, что нравится. Передаются только дизайны, из твоей визитки — ничего.',
		to: 'Для кого',
		toAnybody: 'Любой, у кого есть ссылка',
		toAnybodyHelp: 'Ты получишь ссылку и передашь её самостоятельно.',
		toContactHelp: 'Ссылку передавать не нужно: дизайны появятся у этого контакта на странице «Моя визитка», на всех его устройствах.',
		toPublic: 'Все: общедоступная коллекция',
		toPublicHelp: 'Коллекция в IPFS: дизайны видит любой, у кого есть её ссылка или CID, и отозвать её нельзя. Твои устройства раздают её, пока они онлайн.',
		publish: 'Опубликовать коллекцию',
		publishing: 'Публикуем…',
		setName: 'Название коллекции (необязательно)',
		setNamePlaceholder: 'напр. Визитки с арфой',
		include: 'Включить «{name}»',
		designName: 'Название этого дизайна',
		fonts: 'Шрифты дизайна передаются вместе с ним, урезанные до латинских букв, цифр и знаков препинания. Их лицензия должна это разрешать.',
		fontsNarrow: 'Шрифт слишком велик, чтобы передать все латинские буквы: передаются только буквы твоей визитки. Остальные показываются системным шрифтом.',
		create: 'Создать ссылку',
		creating: 'Создаём ссылку…',
		sendTo: 'Отправить: {name}',
		sending: 'Отправляем…',
		sentTo: 'Дизайны уже в пути: их получит {name}. Они появятся на странице «Моя визитка» получателя.',
		heldFor: 'Дизайны хранит релей: {name} сможет посмотреть их, даже когда это устройство офлайн.',
		notHeldFor: 'Пока ни один релей не взял дизайны: {name} сможет посмотреть их, только пока это устройство онлайн.',
		tooLarge: 'Один из этих дизайнов слишком велик, чтобы отправить его по ссылке.',
		createProblem: 'Не удалось создать ссылку.',
		link: 'Ссылка на дизайны',
		copy: 'Скопировать ссылку',
		copied: 'Ссылка скопирована',
		send: 'Поделиться ссылкой',
		shareText: 'Дизайны для визитки',
		handing: 'Передаём дизайны релею…',
		held: 'Дизайны хранит релей: ссылка работает, даже когда это устройство офлайн.',
		notHeld: 'Пока ни один релей не взял дизайны: ссылка работает, только пока это устройство онлайн.',
		done: 'Готово'
	},
	// a collection of designs on IPFS (#240, card/design-collection.js, DesignCollection.svelte)
	collection: {
		// the page Designs (#324): discover, yours, share
		backToCard: 'Назад к моей визитке',
		backToDesigns: 'Все дизайны',
		designsTitle: 'Дизайны',
		designsLead: 'Дизайны для твоей визитки: находи новые, собирай свои и делись ими.',
		discover: 'Обзор',
		pasteHint: 'Ссылка на коллекцию откроется, если вставить её в любом месте этой страницы.',
		cidDetails: 'Подробности: открыть коллекцию по её CID',
		details: 'Подробности',
		yours: 'Твои дизайны',
		yoursNone: 'Опубликованных коллекций у тебя пока нет. Свой дизайн попадает на визитку через «Импортировать дизайн».',
		shareTitle: 'Поделиться и опубликовать',
		shareLead: 'Передай свои дизайны одному человеку, поделись ими по ссылке или опубликуй как коллекцию для всех. Для кого — выбирается в открывшемся окне.',
		title: 'Коллекция дизайнов',
		titleNamed: 'Дизайны: {name}',
		cid: 'CID или ссылка на коллекцию',
		notACid: 'Это не CID коллекции и не ссылка с ним.',
		open: 'Показать',
		noGateway: 'Коллекция приходит от релеев и устройств, к которым подключено твоё приложение, и сверяется со своим CID. Ни один веб-сервер о ней не спрашивают.',
		mine: 'Твои опубликованные коллекции',
		publishedAt: 'опубликована {date}',
		opened: 'Недавно открытые',
		openedAt: 'последний раз {date}',
		forget: 'Убрать «{name}» из списка',
		openedPrivate: 'Этот список только для тебя: он хранится в зашифрованном виде в твоей визитке и виден на каждом твоём устройстве, но ни один контакт его не получает.',
		appCollections: 'Коллекции самого приложения',
		christmas: 'Рождество: семь дизайнов из семи регионов',
		// a collection of one's own: how it comes about, and how it is passed on (DesignCollection.svelte)
		publishTitle: 'Опубликовать свою коллекцию',
		publishStep1: 'Импортируй свои дизайны как SVG-файлы через «{where}» на вкладке «Дизайн» своей визитки — можно несколько сразу. Они попадут в раздел «Мои дизайны», а твои визитки останутся как есть. Затем открой «{share}»: там можно выбрать любые из твоих дизайнов.',
		publishStep2: 'В поле «Для кого» выбери «{to}». Отметь дизайны, дай коллекции название и опубликуй.',
		publishStep3: 'Ты получишь ссылку и CID. Отправь ссылку в мессенджере или по электронной почте: каждый, кто её откроет, увидит дизайны со своей визиткой. По CID коллекция тоже открывается — в разделе «Подробности» на этой странице.',
		publishFinal: 'Опубликованную коллекцию нельзя отозвать или изменить: изменённая — это уже новая коллекция, с новым CID.',
		toImport: 'Импортировать дизайн',
		looking: 'Ищем коллекцию…',
		incomplete: 'Не найдено дизайнов этой коллекции: {count}. Возможно, устройство, где они хранятся, офлайн: попробуй позже.',
		empty: 'В этой коллекции нет дизайнов.',
		link: 'Ссылка на коллекцию',
		cidIs: 'CID: {cid}',
		another: 'Открыть другую коллекцию',
		publishedHeld: 'Твои устройства раздают коллекцию, пока они онлайн, — как и все, кто её смотрел. Она указана в твоей визитке, поэтому релеи, которые хранят твою адресную книгу, хранят и её, даже когда твои устройства офлайн.',
		problem: {
			'not-found': 'Коллекция не найдена. Возможно, устройство, где она хранится, офлайн, и ни один релей её не хранит: попробуй позже.',
			'not-a-collection': 'Этот CID указывает на что-то другое, а не на коллекцию дизайнов.',
			'too-large': 'Эта коллекция больше допустимого размера.',
			'not-json': 'Этот CID указывает на что-то другое, а не на коллекцию дизайнов.',
			cid: 'Это не CID коллекции.'
		},
		refused: {
			'too-large': 'Дизайн «{name}» не показывается: он больше допустимого размера.',
			'not-a-design': 'Дизайн «{name}» не показывается: это не дизайн визитки.',
			'not-json': 'Дизайн «{name}» не показывается: это не дизайн визитки.',
			'not-found': 'Дизайн «{name}» не найден.',
			cid: 'Дизайн «{name}» не показывается: его файл не тот, на который указывает его CID.'
		}
	},
	moved: {
		title: 'Приглашение продолжается в другой вкладке',
		text: 'Ссылка-приглашение открыта ещё раз. Всё продолжается там, с той же идентичностью; эту вкладку можно закрыть.'
	},
	vcard: {
		save: 'Сохранить в мои контакты (vCard)',
		export: 'Экспортировать как vCard',
		help: 'Копия для адресной книги телефона. Сама она не обновляется, в отличие от deContact.',
		// the card as a picture and as a vCard, through the phone's share sheet (VCardButton.svelte)
		share: 'Поделиться как изображением и vCard',
		// under the buttons on one's own card
		helpMine: 'Для тех, у кого нет deContact. Копия сама не обновляется, в отличие от deContact.',
		note: 'Сохранено из deContact. Там всегда актуальная версия: {link}',
		noteNoLink: 'Сохранено из deContact. Там всегда актуальная версия.'
	},
	// a business card on the whole screen (CardViewer.svelte)
	viewer: {
		open: 'Показать визитку на весь экран: {name}',
		close: 'Закрыть',
		languages: 'Языки этой визитки',
		defaultLanguage: 'Как написано',
		yourCardFor: 'Твоя визитка, как её видит {name}',
		yourCard: 'Твоя визитка',
		// a card with two sides and a melody (card-template/builtins.js EXTRAS)
		openMine: 'Показать твою визитку на весь экран',
		cover: 'Обложка визитки',
		coverOf: 'Обложка визитки: {name}',
		turnToCard: 'Перевернуть: к визитке',
		turnToCover: 'Перевернуть: к обложке',
		tapToTurn: 'Нажми на визитку, чтобы перевернуть её',
		playMelody: 'Включить мелодию',
		stopMelody: 'Остановить мелодию',
		// a sound and a film of the card, by IPFS address (card/media.js, #236): fetched only after a tap
		playSound: 'Включить звук этой визитки ({size})',
		stopSound: 'Остановить звук',
		playFilm: 'Включить видео этой визитки ({size})',
		closeFilm: 'Закрыть видео',
		film: 'Видео визитки',
		fetchingSound: 'Загружаем звук… {percent} %',
		fetchingFilm: 'Загружаем видео… {percent} %',
		soundNotFound: 'Сейчас звук недоступен: ни одно устройство владельца не онлайн, и ни один релей его не хранит.',
		filmNotFound: 'Сейчас видео недоступно: ни одно устройство владельца не онлайн, и ни один релей его не хранит.',
		soundRefused: 'Звук не воспроизводится: файл не тот, что указан в визитке.',
		filmRefused: 'Видео не воспроизводится: файл не тот, что указан в визитке.'
	},
	// installing the app (InstallApp.svelte, lib/pwa/install.js, #146)
	install: {
		button: 'Установить deContact',
		why: 'Тогда обновления твоих контактов будут приходить к тебе и после того, как эта вкладка закроется.',
		secureFirst: 'Сначала защити адресную книгу ключом доступа. На iPhone установленное приложение начинает с нуля и открывается этим ключом доступа.',
		// where the installed app shares the browser's storage (Chrome, Android)
		secureFirstHere: 'Сначала защити адресную книгу ключом доступа: до тех пор она живёт только в этой вкладке, и установленное приложение открылось бы без неё.',
		wait: 'Твоя адресная книга на пути к релею. Установленное приложение возьмёт её оттуда, поэтому установка станет доступна, как только она дойдёт.',
		iosAfter: 'Приложение на экране «Домой» начинает с нуля. Открой его ключом доступа «{passkey}»: твоя адресная книга вернётся из сети.',
		iosAfterNameless: 'Приложение на экране «Домой» начинает с нуля. Открой его ключом доступа, которым защищена твоя адресная книга: она вернётся из сети.',
		// Safari 26 and later (install.js iosInstallSteps)
		iosMenu: 'В Safari нажми кнопку с тремя точками или тремя линиями рядом с адресом, затем «Поделиться». Прокрути список вниз и нажми «На экран „Домой“».',
		// Safari before 26
		iosShare: 'В Safari нажми «Поделиться» (квадрат со стрелкой) на панели, затем «На экран „Домой“».',
		// another browser on iOS, or no Safari version said: both ways
		ios: 'В Safari нажми «Поделиться»: квадрат со стрелкой, либо сначала кнопку с тремя линиями или тремя точками рядом с адресом, затем «Поделиться». Прокрути список вниз и нажми «На экран „Домой“».',
		// Android, where the browser offered no install dialog: its menu (install.js androidBrowser)
		android: {
			samsung: 'В Samsung Internet нажми значок установки в адресной строке. Если его нет, открой меню (≡ справа внизу), затем «Добавить страницу в» и «Главный экран».',
			chrome: 'В Chrome открой меню (⋮ справа вверху) и нажми «Установить приложение» или «Добавить на главный экран». Если там написано «Открыть приложение», deContact уже установлен.',
			firefox: 'В Firefox открой меню (⋮) и нажми «Добавить приложение на домашний экран» или «Установить».',
			other: 'Открой меню браузера и нажми «Установить приложение» или «Добавить на главный экран».'
		},
		// an app's own browser (Telegram's, Instagram's): the phone's browser installs
		browser: 'Встроенный браузер приложения не может установить deContact, а браузер твоего телефона может. Открой deContact там и войди с ключом доступа.',
		browserSecureFirst: 'Встроенный браузер приложения не может установить deContact, а браузер твоего телефона может. Сначала защити адресную книгу ключом доступа, затем открой deContact там и войди с ним.'
	},
	// a new version is out while the app runs (#121, UpdateBanner.svelte)
	update: {
		ready: 'Готова новая версия deContact.',
		reload: 'Перезагрузить',
		secureFirst: 'Сначала защити адресную книгу, потом перезагрузи: до тех пор она живёт только в этой вкладке.',
		secure: 'Защитить ключом доступа',
		busy: 'Создаём ключ доступа…',
		notNow: 'Не сейчас'
	},
	// the section of a new photo (PhotoCrop.svelte)
	photoCrop: {
		title: 'Выбери фрагмент',
		hint: 'Перетаскивай фото, чтобы сдвинуть его. Масштаб меняется щипком, прокруткой или ползунком; с клавиатуры стрелки сдвигают фото, а + и − меняют масштаб.',
		section: 'Фрагмент фото',
		zoom: 'Масштаб',
		opening: 'Открываем фото…',
		use: 'Использовать фото',
		using: 'Готовим фото…'
	}
};
