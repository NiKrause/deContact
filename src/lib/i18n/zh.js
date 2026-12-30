// Chinese, simplified (#89): the same keys as en.js; a key it lacks shows in English. Placeholders like {name}
// are filled in by t().
export default {
	// what search engines and link previews read (seo.js), and the picture of the preview
	// (scripts/brand/og-image.html): the page of each language has its own
	meta: {
		title: 'deContact – 自动更新 · 本地 · 点对点',
		description:
			'能自动更新的本地点对点通讯录。扫描二维码，交换名片，联系人信息会自己保持最新，而且不归任何服务器所有。',
		previewDescription: '扫描二维码，交换名片。联系人信息会自己保持最新，而且不归任何服务器所有。',
		imageAlt: 'deContact：两张名片正在交换，配有文字：自动更新、本地、点对点。',
		imageLead: '自动更新 · 本地 ·<br />点对点',
		noscript: '能自动更新的本地点对点通讯录。deContact 在你的浏览器中运行，需要 JavaScript。',
		source: 'GitHub 上的源代码和文档',
		// the page an invitation link leads over (lib/seo.js INVITATION_PAGES): what a messenger shows of it
		invitation: {
			title: '你收到了一张名片',
			description: '有人通过 deContact 把名片发给了你。打开链接就能查看，愿意的话也可以回发你的名片。无需账号，也无需安装。',
			previewDescription: '打开链接就能查看，愿意的话也可以回发你的名片。无需账号，也无需安装。',
			imageAlt: 'deContact：两张名片正在交换，配有文字：你收到了一张名片。',
			imageLead: '你收到了<br />一张名片'
		}
	},
	// the web app manifest (lib/web-manifest.js): the labels of its screenshots in the install dialog
	manifest: {
		screens: {
			exchange: '交换：出示你的二维码，或扫描对方的',
			code: '你的二维码，以及应用为它做好的准备',
			contacts: '你的联系人，自动保持最新',
			card: '你的名片，联系人看到的样子'
		}
	},
	// what the app says about its build (AppInfo.svelte)
	about: {
		version: '版本 {version}',
		versionNext: '版本 {version} → {next}',
		published: '发布于 {date}',
		commit: '提交 {commit}',
		source: 'GitHub 上的源代码'
	},
	language: {
		label: '语言',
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
			ask: '没有你的语言？',
			text: 'deContact 目前支持英语、德语、西班牙语、法语、印地语、意大利语、俄语和中文。再加一种语言，只需翻译一个文本文件，不用写代码。可以通过 Pull Request 或电子邮件发给我们。',
			guide: '如何添加一种语言',
			mail: '写邮件',
			subject: 'deContact 再添一种语言'
		}
	},
	// light or dark (#110, ThemeSwitch.svelte): as the system is set, or a choice
	theme: {
		label: '主题',
		system: '跟随系统',
		light: '浅色',
		dark: '深色',
		help: '跟随系统：按这台设备的设置显示浅色或深色。'
	},
	// the accent colour (#110, AccentSwitch.svelte): the colour of buttons, links and marks
	accent: {
		label: '强调色',
		blue: '蓝色',
		teal: '青绿色',
		purple: '紫色',
		help: '按钮、链接和标记的颜色。'
	},
	common: {
		cancel: '取消',
		continue: '继续',
		close: '关闭',
		ok: '确定',
		on: '开',
		off: '关',
		openMenu: '打开菜单',
		closeMenu: '关闭菜单'
	},
	header: {
		peers: {
			none: '无网络或正在连接…',
			seed: '已连接种子节点',
			swarm: '已连接节点群',
			count: { one: '（{count} 个节点）', other: '（{count} 个节点）' }
		}
	},
	// which peers, and how they are connected: the header's toggletip and Settings → Network
	// (lib/network/peer-list.js, PeerList.svelte)
	// starting a relay of one's own from the app (RelayStart.svelte, lib/network/relay-start.js)
	relayStart: {
		offer: '你现在用的是内置中继。自己的中继归你所有：它把你的设备连在一起，并在设备关机时替你保管通讯录。',
		offerEnter: '你现在用的是内置中继。如果你自己运行着一个，请输入它的地址。',
		start: '启动中继',
		enter: '输入地址',
		running: '你的中继正在运行',
		notConnected: '你的中继',
		manage: '管理',
		started: '由 deContact 启动',
		days: { one: '积分大约还能用 {count} 天', other: '积分大约还能用 {count} 天' },
		settingsEnter: '已经有一个在运行？在下方输入它的地址。',
		dialog: {
			eyebrow: '网络',
			title: '启动你自己的中继',
			intro: '你自己的中继节点：一台你租用的小型虚拟机。deContact 会替你设置好，并自动填入地址。',
			close: '关闭',
			cancel: '取消'
		},
		connect: {
			title: '连接钱包',
			text: '节点运行在 Aleph Cloud 上，用你钱包里的 Aleph 积分支付。支持 MetaMask。',
			none: '在这个浏览器里没有找到钱包。在电脑上请使用 MetaMask 扩展程序，在手机上请使用 MetaMask 应用内的浏览器。',
			again: '重新查找',
			connected: '{account} 已连接',
			button: '连接钱包',
			connecting: '正在连接…'
		},
		costs: {
			title: '查看费用',
			server: '节点',
			serverSpec: '{vcpus} vCPU · {memory} GB RAM',
			perDay: '费用',
			perDayValue: '每天 {credits} 积分',
			perMonth: '30 天合计',
			sources: {
				ratio: '{credits} 积分合 1 美元',
				ratioLink: 'Aleph 的命令行工具',
				price: '每小时价格来自',
				priceLink: 'Aleph 的价目表',
				rate: '欧元按 {date} 的欧洲央行参考汇率折算',
				noRate: '未能读取欧元汇率：仅显示美元。'
			},
			balance: '你的积分',
			balanceValue: '{credits} 积分',
			lasts: '大约可用',
			lastsValue: { one: '{count} 天', other: '{count} 天' },
			end: '积分用完后，中继就会停止。你的通讯录仍保留在你的设备上。',
			short: '你的积分撑不到一整天。启动中继前，请先在 Aleph 上充值。',
			loading: '正在读取费用…',
			summary: '每天 {credits} 积分 · 大约可用 {days}',
			back: '返回'
		},
		run: {
			title: '启动',
			parts: {
				server: '创建节点',
				relay: '启动中继',
				dial: 'deContact 连接中继',
				books: '中继保管你的通讯录'
			},
			wait: '这可能需要几分钟。你可以关闭窗口：中继一有回应，deContact 就会自动填入它。',
			closeRunning: '关闭，后台继续',
			done: '从现在起，deContact 会优先连接它，你的名片上也会写明它：你的其他设备也会用它。',
			view: '查看中继',
			failed: '中继未能启动。',
			noAnswer: '虚拟机已创建，但中继节点没有及时回应。请稍后在“设置 → 网络”中查看它是否在运行。',
			again: '重试'
		}
	},
	peers: {
		title: '已连接的节点',
		// to Settings → Network, where the address of a relay of one's own is entered
		addRelay: '添加中继',
		none: '还没有节点：deContact 会继续寻找中继。',
		offline: '此设备没有网络：网络恢复后 deContact 会重新连接。',
		reconnect: '重新连接',
		reconnecting: '正在连接…',
		summary: '{peers}：{parts}',
		total: { one: '{count} 个节点', other: '{count} 个节点' },
		relays: { one: '{count} 个中继', other: '{count} 个中继' },
		noRelay: '没有中继',
		browsers: { one: '{count} 个浏览器', other: '{count} 个浏览器' },
		browsersWays: '{browsers}（{ways}）',
		wayCount: '{count} × {way}',
		directWay: '直连，{transport}',
		relayed: '经中继',
		directOver: '{transport}，直连',
		relayedVia: '经 {relay} 中继（{transport}）',
		relayedOver: '经中继（{transport}）',
		also: '其他连接：{ways}',
		kind: { relay: '中继', browser: '浏览器' },
		version: '运行 orbitdb-relay {version}',
		transport: {
			webrtc: 'WebRTC',
			webtransport: 'WebTransport',
			wss: 'WebSocket Secure',
			ws: 'WebSocket',
			'webrtc-direct': 'WebRTC Direct',
			quic: 'QUIC',
			tcp: 'TCP',
			other: '其他传输方式'
		},
		copy: '复制 {id} 的完整节点 ID',
		copied: '节点 ID 已复制',
		copyFailed: '复制失败'
	},
	// what the search for relays did: the header's toggletip and Settings → Network
	// (lib/network/relay-search.js, RelaySearch.svelte); error messages come as the browser or
	// libp2p gives them
	relaySearch: {
		title: '寻找中继',
		remembered: { one: '之前记住的：{count} 个中继', other: '之前记住的：{count} 个中继' },
		alephNotAsked: '尚未询问 Aleph',
		alephAsking: '正在询问 Aleph…（{time} 开始）',
		alephFailed: '无法连接 Aleph（{time}）：{error}',
		alephSkipped: '没有回应：{error}',
		alephAnswered: 'Aleph 已回应（{host}，{time}）。登记：{posts}；当前有效：{current}；属于 deContact：{ours}；通过检查：{trusted}',
		alephFound: { one: '采用：{count} 个中继', other: '采用：{count} 个中继' },
		checkFailed: '签名检查失败：{error}',
		clock: '按这台设备的时钟，最新的登记已是 {hours} 小时前；只有最近 24 小时内的才算数。设备的时钟准吗？',
		relay: '{state}（{time}）',
		state: {
			unreachable: '无法连接',
			connected: '已连接',
			reserved: '已预留位置',
			refused: '预留被拒绝',
			'no-hop': '已连接，但不提供中继服务',
			closed: '已断开'
		}
	},
	// the four places (#110), at the bottom on a phone, a rail on a desktop
	// the business card or the photo, name and details (CardViewSwitch.svelte, lib/card/card-view.js)
	cardView: {
		label: '显示为',
		card: '名片',
		profile: '照片、姓名和详情'
	},
	nav: {
		label: '主导航',
		exchange: '交换',
		contacts: '联系人',
		card: '我的名片',
		settings: '设置',
		// said to a screen reader after My business card, where the dot is (MainNav.svelte)
		unsaved: '更改尚未保存'
	},
	// the checklist of Show my code (#110, readiness.js)
	readiness: {
		title: '准备中',
		book: '通讯录已打开',
		network: '网络已启动',
		relay: '已找到并连接中继',
		reachable: '对方手机能连上你',
		link: '邀请链接已签名',
		card: '名片已填写姓名',
		fillCard: '填写我的名片',
		ready: '可以扫码了',
		// the checklist in one line (ReadinessList.svelte): the step under way, how far it is
		count: '{n} / {total}',
		doing: {
			book: '正在打开通讯录…',
			network: '正在启动网络…',
			relay: '正在寻找中继…',
			reachable: '正在让对方手机能连上你…',
			link: '正在为邀请链接签名…'
		},
		problem: {
			relay: '还没有找到中继',
			reachable: '对方暂时连不上你',
			card: '你的名片还缺姓名'
		},
		gettingReady: '正在准备你的二维码…',
		notReachable:
			'对方暂时连不上你。对方现在就可以扫码，等你们都在线时，交换就会完成（链接 24 小时内有效）。',
		state: {
			done: '已完成',
			waiting: '进行中',
			problem: '需要处理'
		}
	},
	// circles (#100): which fields of our card a group of contacts sees
	circles: {
		hint: '每位联系人都可以属于一个圈子，只会收到你名片上该圈子可见的字段。你的姓名始终在名片上。',
		newCircle: '圈子 {n}',
		nameOf: '圈子 {n} 的名称',
		remove: '移除圈子 {name}',
		add: '添加圈子',
		// removing a circle that has members, or is the one new codes are for
		removeMembers: {
			one: '{name} 里有 {count} 位联系人。移除圈子前，请先选择把他们移到哪里。',
			other: '{name} 里有 {count} 位联系人。移除圈子前，请先选择把他们移到哪里。'
		},
		removeDefault: '新二维码目前是给 {name} 的。之后会改为你在这里选的圈子。',
		moveTo: '移到',
		removeConfirm: '移除圈子',
		matrix: '每个圈子能看到什么',
		field: '字段',
		name: '姓名',
		photo: '照片',
		// the job title goes with the organisation (circles.js cardForCircle)
		organization: '公司和职位',
		shows: '{circle} 能看到 {field}',
		defaultCircle: '新二维码默认给',
		defaultCircleHelp: '打开你二维码的人会加入这个圈子。在首页可以另选一个，这台设备会记住你的选择。',
		// a business card per circle (circles.js businessCard), when there are other business cards
		businessCards: '各圈子的名片',
		businessCardsHelp: '圈子成员会收到这张名片，除非你在对方的页面上为其另选了一张。',
		businessCardFor: '给 {circle} 的名片',
		save: '保存圈子',
		// how many changes "Save circles" would save, in the bar that stays in view meanwhile
		unsaved: { one: '{count} 处更改尚未保存', other: '{count} 处更改尚未保存' },
		// the name is always on the card: its row in place of a checkbox
		always: '始终',
		// a phone: one circle at a time (#110)
		sees: '{name} 能看到',
		rename: '重命名 {name}',
		renameDone: '完成',
		removeShort: '移除',
		// the start screen: the circle whoever opens the code joins (Exchange.svelte)
		codeFor: '这个二维码给谁？',
		all: '全部',
		codeShowsAll: '上面的名片就是对方会收到的内容：你的全部信息。',
		codeLeavesOut: '上面的名片就是对方会收到的内容。未包含：{fields}。',
		// the request dialog
		codeForHelp: '对方会收到这个圈子可见的内容。每个圈子能看到什么，可以在“设置”里查看。',
		defaults: {
			family: '家人',
			friends: '朋友',
			acquaintances: '熟人',
			business: '商务'
		},
		// a contact's page
		circleOf: '圈子',
		wholeCard: '无圈子：你的完整名片',
		narrower: '{name} 已经收到的内容仍会留在对方那里。从现在起，对方只会收到这个圈子可见的内容。',
		narrowerNameless: '对方已经收到的内容仍会留在对方那里。从现在起，对方只会收到这个圈子可见的内容。',
		// a contact whose circle we no longer have (removed on another device, or our circles unreadable)
		gone: '这个圈子已经不存在：只有你的姓名'
	},
	// the start screen (#110)
	// My card (MyCard.svelte, #110): the card as others see it; before the first save, why
	card: {
		// the heading of My business card while the form is open
		editing: '编辑名片',
		whyWhat: '这是你的名片：和别人交换二维码时，对方收到的就是它。',
		whyWho: '只有和你交换的人才能读到它。名片会为每个人单独加密。',
		whyUpdates: '内容有变动时，对方会自动收到新版本。',
		later: '稍后',
		asOthersSeeIt: '这就是联系人看到的你的名片。',
		// another business card made the main one (business-cards.js withMainBusinessCard)
		makeMain: '设为主名片',
		makeMainConfirm: '从现在起，所有收到你主名片、且你没有为其另选名片的人，都会收到“{name}”。你当前的主名片会保留为另一张名片。',
		makeMainYes: '设为主名片',
		previousMain: '原主名片',
		recipients: '还持有你名片的人',
		recipientsHelp: '不在你联系人里的人：你只向对方分享了名片，或者已把对方从联系人中移除。',
		recipientNameless: '未留姓名的人（{id}）',
		edit: '编辑',
		// the photo or the initials on My card, a button (MyCard.svelte)
		addPhoto: '添加照片',
		photoMenu: '你的照片：更换或移除',
		changePhoto: '更换照片',
		removePhoto: '移除照片',
		// the entries of a card (#109, CardEntries.svelte): "Phone · Mobile"
		entryLabel: '{kind} · {label}',
		kinds: {
			phone: '电话',
			email: '邮箱',
			address: '地址',
			social: '社交账号'
		},
		labels: {
			mobile: '手机',
			home: '住宅',
			work: '工作',
			private: '私人',
			other: '其他'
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
			website: '网站',
			other: '其他'
		},
		copyAddress: '复制地址',
		// our other business cards on My card (business-cards.js)
		otherCards: '其他名片：{names}',
		// the card as a picture (BusinessCard.svelte)
		businessCard: '名片',
		businessCardOf: '{name} 的名片'
	},
	exchange: {
		ready: '可以交换了',
		connecting: '正在连接…',
		notReachable: '暂时还无法通过中继连上你',
		fillCard: '填写你的名片：对方会从名片上看到你的姓名',
		// not "my card": the navigation's link has that name
		fillCardNow: '现在填写',
		showCode: '出示我的二维码',
		// the business cards, one after the other on the start screen (Exchange.svelte)
		cards: '你的名片',
		previousCard: '上一张名片',
		nextCard: '下一张名片',
		cardOf: '{name} · {n} / {total}',
		scan: '扫码',
		// the text of a QR code, copied with a tap on it and sent by its owner (contact-address.js)
		paste: '或者粘贴复制来的码',
		pasteLabel: '复制来的码',
		pastePlaceholder: '以 did:key: 或 https:// 开头',
		pasteHelp: '对方在“出示我的二维码”下点一下二维码，再把复制到的内容发给你，就是这段文本。',
		ask: '请求'
	},
	home: {
		waiting: '正在等待 {name} 的手机…',
		waitingNameless: '正在等待邀请人的手机…',
		// the other side: somebody opened our code with a two-way exchange (link-outcomes.js)
		given: '{name} 已收到你的名片，可以把自己的发给你。',
		givenNameless: '你的名片已被收到。对方可以把自己的发给你。',
		// a link for a post of ours that still works (#298)
		postLink: '你用于帖子的链接在 {date} 前有效。',
		withdrawPostLink: '撤回',
		// how many got our card through it, and the answers that wait for our choice (#298)
		postShared: '已通过它分享：{count}',
		postAnswersWaiting: '等你处理的回复：{count}',
		postAnswerSwap: '{who} 想和你交换名片。',
		postAnswerOnlyYours: '{who} 想要你的名片。',
		postAnswerShare: '分享给 {who}',
		postAnswerDecline: '拒绝 {who} 的回复',
		shareWithAll: '全部分享',
		postAnswerFailed: '刚才没有成功。这条回复还在列表里：请稍后再试。'
	},
	// what became of the code we showed (ExchangeNotices.svelte, link-outcomes.js)
	exchangeDone: {
		given: '{name} 已收到你的名片',
		givenNameless: '你的名片已被收到',
		complete: '{name} 的名片已存入你的联系人',
		completeNameless: '对方的名片已存入你的联系人',
		open: '打开对方的名片',
		// somebody we had already opened a code of ours (#263)
		again: '{name} 打开了你的邀请。对方的名片已经在你的联系人里了。',
		againNameless: '你的一位联系人打开了你的邀请。',
		// a card arrived under a new identity, with the name or an email of a contact we have (#263, duplicates.js)
		twice: '{name} 现在在你的联系人里有两份',
		twiceWhy: '很可能是同一个人换了新身份：对方用的浏览器里没有自己原来的数据。你可以在对方的名片上把两份合并。'
	},
	// the camera that reads a contact's QR code (QrScanner.svelte, <qr-scanner> of
	// @le-space/libp2p-webrtc-qr)
	scanner: {
		label: '扫描联系人的二维码',
		close: '关闭',
		unsupported: '这个浏览器无法打开摄像头。请改为粘贴复制来的码。',
		insecure: '只有安全页面（https）才能使用摄像头。请改为粘贴复制来的码。',
		denied: '摄像头被拒绝使用。请在地址栏里允许，然后再点一次“扫码”。',
		noDevice: '没有摄像头响应。如果有其他应用正在使用它，请先关闭那个应用。',
		starting: '正在启动摄像头…',
		looking: '正在寻找二维码…请拿稳，让它占取景框的一半左右。',
		stillLooking: '还在寻找…已尝试 {attempts} 次。请靠近一点，并避开反光。',
		notContact: '这不是 deContact 的联系人或邀请。',
		animated: '动态二维码：已读取 {total} 段中的 {received} 段。请继续拿稳。',
		animatedUnknown: '动态二维码。请继续拿稳。'
	},
	toast: {
		success: '完成',
		warning: '提示',
		error: '错误',
		close: '关闭通知'
	},
	contacts: {
		// a contact's page: their business card, or everything else (ContactPage.svelte)
		// the chips above the list (ContactList.svelte): a circle's contacts only
		circles: { label: '圈子', all: '全部', none: '无圈子', edit: '编辑圈子' },
		tabs: { label: '{name} 的名片和详情', card: '名片', details: '详情', cardHint: '点一下名片，可全屏查看。' },
		search: '搜索…',
		searchLabel: '搜索联系人',
		// the search found nobody (ContactList.svelte); with a circle chosen, a way to all contacts
		noMatch: '没有与“{query}”匹配的联系人。',
		noMatchInCircle: '{circle} 里没有与“{query}”匹配的联系人。',
		searchAll: '搜索全部联系人',
		add: '添加联系人',
		back: '全部联系人',
		// beside the list on a desktop, before a contact is open (#110)
		choose: '在左侧选一位联系人，查看对方的名片。',
		remove: '移除联系人',
		empty: '还没有联系人。在“交换”里出示你的二维码，或扫描对方的。',
		nameless: '名片上没有姓名的人',
		// a contact's page: the card in words, the technical parts collapsed (#110)
		// my notes on a contact (#109): ours alone
		notes: {
			label: '我的备注',
			hint: '只有你能看到。备注不属于 {name} 的名片。',
			hintNameless: '只有你能看到。备注不属于名片。',
			save: '保存备注'
		},
		details: {
			technical: '技术详情',
			did: 'DID',
			book: '通讯录'
		},
		clearSearch: '清空搜索内容',
		removeLead: '这位联系人会从你的通讯录中移除，对方的更新也不会再发给你。',
		removeWithdraw: '同时从 {name} 那里移除我的名片',
		removeWithdrawNameless: '同时从对方那里移除我的名片',
		removeWithdrawHelp: '勾选后，你的更新不会再发给对方。不勾选，对方会保留你的名片，你可以在“我的名片”下找到对方。无论哪种情况，对方已经收到的内容都会留在对方那里。',
		stopSharing: '停止分享',
		stopSharingTitle: '停止向 {name} 分享你的名片？',
		stopSharingTitleNameless: '停止分享你的名片？',
		stopSharingText: '你的名片会从对方的通讯录中移除，你的更新也不会再发给对方。对方已经收到的内容仍会留在对方那里。',
		stopSharingKept: '这位联系人仍留在你的通讯录里，对方的更新也照常发给你。',
		withheld: '{name} 不会收到你的名片。',
		withheldNameless: '这位联系人不会收到你的名片。',
		withheldHelp: '想重新分享，再交换一次二维码就行。',
		// which of our business cards they get (ContactBusinessCard.svelte, business-cards.js)
		businessCard: {
			label: '对方收到的名片',
			help: '默认：对方所在圈子的名片，没有的话就是你的主名片。对方能看到其中哪些信息，仍由其圈子决定。',
			// none chosen for them: the one of their circle, else the main one (circles.js businessCardOfContact)
			follow: '默认（{name}）',
			default: '你的主名片',
			gone: '一张已经不存在的名片'
		},
		duplicate: '{name} 在你的联系人里有两份。',
		duplicateNameless: '这位联系人在这里有两份。',
		merge: '合并…',
		invited: '已邀请',
		// when they changed their card (their clock) and when it reached this device (ContactPage.svelte)
		// a card made from a form link of ours (lib/forms)
		fromForm: '通过表单“{template}”填写',
		fromFormLink: '通过表单链接“{label}”（{template}）填写',
		// a card a connected app added (lib/apps, `add`)
		fromApp: '由 {app} 添加',
		changedAt: '更改于 {time}',
		arrivedAt: '送达本设备于 {time}',
		canceled: '请求已被拒绝',
		itemRange: {
			one: '第 {min}–{max} 项，共 {total} 项',
			other: '第 {min}–{max} 项，共 {total} 项'
		},
		pageRange: {
			one: '/ 共 {total} 页',
			other: '/ 共 {total} 页'
		}
	},
	form: {
		photo: '照片',
		choosePhoto: '选择照片',
		removePhoto: '移除照片',
		photoProblem: '这张图片无法使用。',
		firstName: '名',
		firstNamePlaceholder: '输入名字…',
		lastName: '姓',
		lastNamePlaceholder: '输入姓氏…',
		organization: '公司（选填）',
		title: '职位（选填）',
		// the parts of our own card, each behind a tab (ContactForm.svelte)
		tabs: {
			label: '名片的各个部分',
			details: '资料',
			design: '设计',
			cards: '其他名片'
		},
		// the bar at the lower edge of the form
		preview: '预览',
		previewOpen: '全屏显示预览',
		previewHint: '联系人看到的就是这个样子。',
		unsaved: '尚未保存',
		discardTitle: '放弃更改？',
		discardText: '上次保存之后的更改都会丢失。',
		discard: '放弃更改',
		keepEditing: '继续编辑',
		// the design of a business card (DesignPicker.svelte)
		design: {
			legend: '设计',
			templates: {
				classic: '经典',
				bold: '醒目',
				minimal: '简约',
				// two sides and a melody (card-template/builtins.js EXTRAS)
				'christmas-pyramid': '圣诞金字塔（双面，带旋律）',
				'christmas-nativity': '圣诞马槽（双面，带旋律）',
				'christmas-robin': '圣诞知更鸟（双面，带旋律）',
				'christmas-pipers': '圣诞风笛手（双面，带旋律）',
				'christmas-santons': '普罗旺斯圣诞泥人（双面，带旋律）',
				'christmas-kings': '东方三王（双面，带旋律）',
				'christmas-koliada': '科利亚达：俄罗斯圣诞节（双面，带旋律）'
			},
			own: '你自己的设计',
			// a design of one's own (card-template/import.js)
			import: '导入你自己的设计（SVG）',
			// where designs are, and how one is built: links to the app's repository on GitHub
			where: '还没有设计？GitHub 上有：',
			whereDesigns: '可导入的设计',
			whereGuide: '自己制作的方法',
			addPortrait: '添加竖版',
			addLandscape: '添加横版',
			removeOwn: '移除你自己的设计',
			// "Meine Designs" (#321): all designs of one's own, kept in the address book
			mineUntitled: '你的设计 {n}',
			added: { one: '{count} 个设计已加入“我的设计”。', other: '{count} 个设计已加入“我的设计”。' },
			addedNone: '没有新设计。',
			addedKnown: { one: '{count} 个原来就有。', other: '{count} 个原来就有。' },
			addedFull: { one: '{count} 个放不下了：“我的设计”最多容纳 {most} 个。', other: '{count} 个放不下了：“我的设计”最多容纳 {most} 个。' },
			addedUse: '点一下上面的设计就能使用。',
			notDesigns: '不是 deContact 能显示的设计：{problems}。',
			notKept: '设计未能保存。你的通讯录打开了吗？',
			removeMine: '从“我的设计”中移除',
			removeMineTitle: '移除这个设计？',
			removeMineText: '“{name}”会从“我的设计”中移除，你的其他设备上也一样。正在使用它的名片会继续保留它，直到你换用别的设计。',
			removeMineConfirm: '移除',
			removed: '“{name}”已不在“我的设计”中。',
			// the Design tab's last entry: the page Designs (#324)
			allDesigns: '全部设计：发现更多，分享你的作品',
			more: '字体、声音和视频',
			// after the tiles: the app's collection, where its seasonal designs are all year (#324)
			moreDesigns: '更多设计',
			problem: '这个文件不是 deContact 能显示的 SVG 设计。',
			bound: '你的设计中有 {count} 处文本现在显示你名片上的内容。请在下方检查每处文本显示什么。',
			noneBound: '请在下方选择你的设计中每处文本显示什么。',
			bindings: '你的设计中每处文本显示什么',
			fixedText: '固定文本',
			fields: {
				fn: '姓名',
				phone: '电话（第一个）',
				email: '邮箱（第一个）',
				address: '单行地址'
			},
			landscape: '横版',
			portrait: '竖版',
			turns: '随手机旋转'
		},
		// the font of a business card (DesignPicker.svelte, lib/fonts)
		font: {
			label: '字体',
			help: '只有你名片上用到的字符会随名片一起发出。',
			system: '手机自带的字体',
			elsewhere: '{family}（在另一台设备上添加）',
			add: '添加字体（TTF 或 OTF）',
			woff: '这是 WOFF 文件：请选择这款字体的 TTF 或 OTF 文件。',
			notAFont: '这个文件不是字体。',
			problem: '这款字体无法使用。',
			licenceTitle: '你可以嵌入这款字体吗？',
			licence: '你名片上用到的 {family} 字符会随名片发给每一位联系人。许多字体允许这样做，比如采用 SIL Open Font License 的字体和大多数 Google Fonts；许多付费购买的字体则不允许。',
			licenceConfirm: '它的许可协议允许我把它嵌入名片',
			addFont: '添加字体'
		},
		// a sound and a film of one's own, by IPFS address (card/media.js, #236)
		media: {
			label: '声音和视频',
			help: '一段声音（MP3、Ogg 或 M4A，最大 2 MB）和一段视频（MP4 或 WebM，最大 10 MB），只在有人点击时播放。文件保存在这台设备上，通过 IPFS 地址获取，绝不来自某个网站：谁有这个地址，谁就能获取，所以它实际上是公开的。如果没有中继替你保管，就只有你的某台设备在线时才能播放。',
			addSound: '添加声音',
			addFilm: '添加视频',
			sound: '声音，{size}',
			film: '视频，{size}',
			remove: '移除',
			notSound: '这个文件不是应用能播放的声音（MP3、Ogg、M4A）。',
			notFilm: '这个文件不是应用能播放的视频（MP4、WebM）。',
			tooLarge: '这个文件超过了 {size}。',
			problem: '这个文件未能保存。',
			notReady: '网络还没有启动：请稍后再试。'
		},
		// a field in one of the card's other languages (languages.js): "In Arabic"
		inLanguage: '语言：{language}',
		// an address in another language, folded below the address (EntriesEditor.svelte)
		addressIn: '地址（{language}）',
		// a bilingual card (docs/business-card-templates.md, decision 4)
		languages: {
			// the one line the part is folded behind (ContactForm.svelte)
			ask: '姓名和职位也要用另一种语言或文字填写吗？',
			legend: '名片的另一种语言或文字版本',
			help: '给阅读另一种文字的联系人。每个字段都由你自己填写：deContact 不做任何翻译。例如：产品经理王伟添加英语，再填上 Wang Wei 和 Product Manager。手机或浏览器设为英语的联系人就会收到这个版本；其他人收到的是上面的字段。在名片上，任何人都可以切换。留空的字段会显示上面对应的内容。',
			default: '上面字段所用的语言',
			// under that select: why it is worth choosing
			defaultHelp: '这样，读这种语言的联系人会收到上面的字段，而不是另一个版本。',
			notSet: '未设置',
			another: '其他语言',
			add: '添加语言',
			// folds the part again while no language was added
			fold: '以后再说',
			remove: '移除 {language}'
		},
		// other business cards: one per company or project (business-cards.js)
		businessCards: {
			help: '每家公司或每个项目一张，各有自己的公司、职位、照片和工作联系方式。除非你为联系人另选一张，否则对方收到的是上面那张名片。',
			name: '这张名片的名称（只有你能看到）',
			namePlaceholder: '例如：公司名',
			untitled: '名片 {n}',
			add: '添加名片',
			remove: '移除这张名片',
			// the list of them, and one of them open
			edit: '编辑 {name}',
			back: '全部其他名片',
			// business cards an earlier version of our card had (card/earlier-business-cards.js)
			earlier: {
				title: '以前的名片',
				help: '你的名片以前包含这些，后来在这台或另一台设备上保存时去掉了。恢复其中一张，然后点“更新”保存。',
				untitled: '未命名的名片',
				savedAt: '{date} 保存的版本',
				restore: '恢复',
				full: '你已有 {max} 张其他名片，已达上限。先移除一张，才能恢复另一张。'
			}
		},
		// the entries of #109: each kind with its entries, "Add …" for more
		kinds: {
			phones: '电话',
			emails: '邮箱',
			addresses: '地址',
			social: '社交媒体'
		},
		labelOf: {
			phone: '电话 {n} 的标签',
			email: '邮箱 {n} 的标签',
			address: '地址 {n} 的标签'
		},
		networkOf: '社交账号 {n} 的平台',
		entryOf: {
			phone: '电话 {n}',
			email: '邮箱 {n}',
			profile: '社交账号 {n}'
		},
		removeEntry: {
			phone: '移除电话 {n}',
			email: '移除邮箱 {n}',
			address: '移除地址 {n}',
			profile: '移除社交账号 {n}'
		},
		more: {
			phone: '添加电话',
			email: '添加邮箱',
			address: '添加地址',
			profile: '添加社交账号'
		},
		phonePlaceholder: '电话号码',
		emailPlaceholder: 'name@example.com',
		// what a handle looks like, as the field's placeholder
		handles: {
			mastodon: '@name@server.example',
			bluesky: 'name.bsky.social',
			telegram: '@name 或 +86 …',
			whatsapp: '+86 …',
			signal: 'name.01 或 +86 …',
			website: 'https://…',
			other: '你在那里的用户名'
		},
		notALink: '按文本显示：这不是 {network} 的用户名。',
		tooLong: '最多 {max} 个字符。',
		street: '街道',
		streetPlaceholder: '输入街道…',
		zipCode: '邮政编码',
		zipCodePlaceholder: '输入邮政编码…',
		city: '城市',
		cityPlaceholder: '输入城市…',
		country: '国家/地区',
		countryPlaceholder: '选择国家/地区…',
		// a country typed as text before it was chosen from a list (card/countries.js): it stays until one is chosen
		countryAsWritten: '这是以前按文本填写的：请从列表中选择国家/地区，否则它会保持原样。',
		// the list of countries (CountryPicker.svelte), for a screen reader
		countryList: {
			open: '打开国家/地区列表',
			close: '关闭国家/地区列表',
			clear: '移除国家/地区',
			cleared: '已移除国家/地区',
			found: { one: '找到 {count} 个国家/地区', other: '找到 {count} 个国家/地区' },
			none: '没有找到国家/地区'
		},
		update: '更新',
		delete: '删除',
		save: '保存',
		// asked before Delete (#110): a contact of somebody else is removed, one of ours deleted
		removeTitle: '移除 {name}？',
		removeTitleNameless: '移除这位联系人？',
		removeText: '对方不会再收到你的更新，你的名片也会从对方的通讯录中移除。',
		remove: '移除',
		deleteTitle: '删除 {name}？',
		deleteTitleNameless: '删除这张名片？',
		deleteText: '这张名片会从你的通讯录中删除。'
	},
	// a form link (lib/forms, docs/form-links.md): the page whoever opens it sees, and Settings → Form links
	formLink: {
		invalid: {
			title: '这个链接不完整',
			text: '链接缺了一部分。请向发送者要一份完整的链接。'
		},
		waiting: '正在查找表单…',
		waitingWhy: '表单通过网络从发送链接的人那里传来，可能需要一点时间。',
		kept: '你填写的内容只保存在 {name} 的通讯录里，不会存到别处。这个浏览器里也不会留下任何内容。',
		sending: '正在发送…',
		failed: '你的信息未能发送。请检查网络连接后重试。',
		optional: '（选填）',
		sent: { title: '谢谢', text: '{name} 会收到你的信息。' },
		used: { title: '这个链接已被使用', text: '每个链接只能用一次。请向 {name} 要一个新的。' },
		cancelled: { title: '这个链接已被撤销', text: '{name} 撤销了它。请要一个新的。' },
		expired: { title: '这个链接已过期', text: '请向 {name} 要一个新的。' },
		broken: {
			title: '这个表单无法显示',
			text: '它的模板没有通过校验。请向 {name} 要一个新的链接。'
		},
		// deContact's own template (lib/forms/neutral-template.js): a new text there makes a new template
		template: {
			name: '地址',
			title: '你的联系方式',
			intro: '{inviter} 请你填写联系方式。',
			button: '保存'
		},
		// the fields a template may ask for (extensions/contacts.md of UCEP)
		field: {
			name: '姓名',
			givenName: '名',
			familyName: '姓',
			organization: '公司',
			title: '职位',
			street: '街道和门牌号',
			postalCode: '邮政编码',
			city: '城市',
			region: '省份或地区',
			country: '国家/地区',
			email: '邮箱',
			phone: '电话'
		},
		// a value that does not fit the template, by the rule it breaks (lib/forms/form-template.js)
		problem: {
			'value-required': '请填写此项。',
			'value-too-long': '内容太长。',
			'value-not-an-email': '这不是电子邮件地址。',
			'value-not-a-country': '请从列表中选择国家/地区。',
			'value-pattern-mismatch': '格式不符合要求。',
			'value-control-character': '其中含有无法保存的字符。',
			'value-not-asked': '表单没有要求填写此项。',
			'wrong-type': '这项内容无法保存。'
		},
		// a connected app asks for a link from a template not added yet (TemplateQuestion.svelte)
		question: {
			title: '{app} 想使用一个表单模板',
			anApp: '某个应用',
			text: '它请求用模板“{name}”生成表单链接。这个表单会询问：',
			hint: '添加后，这个应用就能用它生成链接。你可以随时在“设置 → 表单链接”中移除它。',
			add: '添加模板',
			decline: '拒绝'
		},
		settings: {
			intro: '表单链接用来向不使用 deContact 的人索取联系方式。对方填写的内容会成为你通讯录里的一位联系人。模板决定表单询问哪些字段、长什么样。每个链接只能用一次，14 天内有效。',
			notSecured: '请先用通行密钥保护你的通讯录，然后就能生成表单链接。',
			templates: '模板',
			builtin: 'deContact',
			noTemplates: '还没有模板。',
			makeLink: '生成链接',
			preview: '显示表单',
			hidePreview: '隐藏表单',
			remove: '移除',
			link: '给一个人用的链接',
			copy: '复制链接',
			copied: '已复制',
			cid: '通过 CID 添加模板',
			cidHelp: '模板是一个公开的小文件。制作者会把它的 CID 告诉你。',
			add: '添加',
			addFile: '从文件添加',
			unreachable: '目前没有节点持有这个模板。请稍后再试，或从文件添加。',
			notACid: '这不是表单模板的 CID。',
			refused: '这不是 deContact 能使用的表单模板（{rule}）。',
			addFailed: '模板未能添加。',
			links: '链接',
			noLinks: '还没有链接。',
			byApp: '由 {app} 生成',
			openUntil: '有效期至 {date}',
			used: '{date} 已使用',
			cancelled: '已撤销',
			expired: '已过期',
			cancel: '撤销链接'
		}
	},
	qr: {
		heading: '分享你的联系方式',
		// what the code gives, chosen on the start screen: the business card and the circle
		cardFor: '{card} · 给 {circle}',
		cardForAll: '{card} · 全部',
		change: '更改',
		scan: '让对方用相机扫描这个二维码。',
		scanAsk: '让对方用应用里的“扫码”扫描这个二维码。',
		// a link for a post (#298): shared with many, e.g. on social media
		scanPost: '把这个链接发到帖子里，或者让大家扫码。',
		// the card waits on the relay, sealed to the code, for whoever opens it (#163)
		summaryBoth:
			'拿到这个二维码的人，24 小时内都能读到这张名片，你的手机离线时也可以。第一个人可以马上把自己的名片发给你；之后的每一个人，都会先问你是否同意。',
		summaryNow: '拿到这个二维码的人，24 小时内都能读到这张名片，你的手机离线时也可以。',
		summaryPost:
			'拿到这个链接的人，在 {date} 之前都能读到这张名片，你的手机离线时也可以。没有你的同意，谁也不会成为你的联系人：每个把名片发给你的人，都由你来决定。再次打开这个对话框，显示的还是同一个链接。',
		summaryAsk:
			'只有 deContact 能扫描这个二维码：对方会向你发送请求，由你决定是否分享联系方式。',
		copyLink: '点一下二维码，复制链接',
		copyLinkHint: '不在同一个房间？点一下二维码复制链接，再用聊天应用或电子邮件发过去。',
		// the link and the card as a picture, through the phone's share sheet (#213)
		shareLink: '点一下二维码，分享链接',
		shareLinkHint:
			'不在同一个房间？点一下二维码，就能把链接连同名片图片一起，通过聊天应用、电子邮件或社交媒体发出去。链接也会同时复制。',
		// on a computer, under the code: the link and the card as a picture, through the share sheet
		sharePicture: '连同名片图片一起分享',
		// the words sent with the link through the share sheet (QRCodeModal.svelte)
		shareMine: '这是我的名片（{name}）。打开链接就能查看。',
		shareMineNameless: '这是我的名片。打开链接就能查看。',
		shareBack: '愿意的话，也把你的发给我。',
		// the share sheet did not open for the link with the card's picture: said under the code
		shareFailedCopied: '分享面板没有打开。链接已复制：把它粘贴到聊天应用里。这样发出去的链接不带名片图片。',
		shareFailed: '分享面板没有打开，链接也未能复制。请让对方扫描二维码。',
		copyAddress: '点一下二维码，把它复制为文本，例如发到聊天应用里',
		mode: '你的联系方式',
		shareNow: '立即分享',
		letThemAsk: '让对方先请求',
		forPost: '用于帖子，发给很多人',
		postFor: '链接有效期',
		postWeek: '一周',
		postMonth: '一个月',
		twoWay: '同时请求对方的联系方式',
		twoWayHelp: '是否发送，由对方决定。',
		// the options, folded into one line that says what is chosen
		options: '选项',
		optionsNow: '立即分享',
		optionsAsk: '让对方先请求',
		optionsPost: '用于帖子，{duration}',
		optionsTwoWay: '双向'
	},
	// the request dialog (AddressModal.svelte): somebody asks for our card
	request: {
		label: '联系人请求',
		wants: '{who} 想要你的联系方式。',
		wantsBack: '{who} 把名片分享给了你，并想要你的名片。',
		what: '如果你分享，对方会收到你的名片，以后的每次更改也会自动收到。',
		whatBack: '对方的名片已在你的通讯录里。如果你分享自己的名片，对方会收到它，以后的每次更改也会自动收到。',
		nameAndCity: '{name}（{city}）',
		nameless: '名片上没有姓名的人',
		shareAndAsk: '分享并请求对方的',
		onlyShare: '只分享我的',
		shareMine: '分享我的',
		// a request with a code of ours whose choice is known (AddressModal.svelte askedBack)
		share: '分享',
		codeAskedBack: '你的二维码同时也请求了对方的名片：如果你分享，对方可以把名片发给你。',
		codeOnlyMine: '你的二维码只分享你的名片：对方会收到你的名片，但不会被请求提供自己的。',
		decline: '拒绝',
		details: '详情',
		asked: '请求于 {value}',
		sealed: '这个请求由对方的通讯录签名，只有你能读到。',
		usedBefore: '你的邀请链接已经被用过了',
		usedBy: '用过它的是 {name}：很可能是同一个人在另一个浏览器或标签页里打开的。',
		usedByOther: '用过它的是 {name}。这个请求来自另一个拿到链接的人。',
		usedByNameless: '是在另一个浏览器或标签页里用的，那边没有给你发来名片。',
		merge: '与 {name} 合并',
		mergeNameless: '移除另一个浏览器',
		mergeHelp: '你的备注和圈子会转到这个请求上，之前的条目会被移除。如果对方两个都在用，之前那个将不再收到你的更新。',
		circle: '圈子'
	},
	onboarding: {
		shared: '有人向你分享了联系方式',
		added: '{name} 已添加到你的通讯录',
		email: '邮箱',
		emailPlaceholder: '输入邮箱…',
		firstName: '名',
		firstNamePlaceholder: '输入名字…',
		lastName: '姓',
		lastNamePlaceholder: '输入姓氏…',
		street: '街道',
		streetPlaceholder: '输入街道…',
		zipCode: '邮政编码',
		zipCodePlaceholder: '输入邮政编码…',
		city: '城市',
		cityPlaceholder: '输入城市…',
		country: '国家/地区',
		countryPlaceholder: '选择国家/地区…',
		phone: '电话',
		phonePlaceholder: '电话号码',
		saveAndShare: '保存并分享给 {name}',
		saveAndShareNameless: '保存并分享',
		// until the inviter's card is here: their name is not known yet, and the DID is no name (#110)
		onTheWay: '有人给你发了一张名片，正在路上…',
		// under the card that arrived: who sent it, and the ways on from here
		sent: '{name} 给你发来了这张名片。',
		sentNameless: '这张名片是发给你的。',
		giveBack: '回发我的联系方式',
		// a link of somebody whose card was here before it was opened (#263, OnBoarding.svelte)
		known: {
			title: '{name} 已经在你的联系人里了',
			shared: '{name} 也有你的名片。两张名片都会自动保持最新。',
			mayGive: '如果 {name} 还没有你的名片，你现在可以发过去。',
			open: '打开 {name} 的名片'
		},
		// above the form's first step, where no address book is kept (#263): the way back to one
		usedBefore: '以前用过 deContact？用通行密钥登录：你的联系人都在，什么都不用重新填写。',
		keep: '保存到我的联系人',
		what: {
			ask: '这是什么？',
			title: '一张会自动更新的名片',
			card: '这是 {name} 的电子名片。它现在已存入这个浏览器里你的通讯录：无需账号，也没有任何服务器掌管你的联系人。',
			cardNameless: '这是一张电子名片。它现在已存入这个浏览器里你的通讯录：无需账号，也没有任何服务器掌管你的联系人。',
			updates: '名片上的内容有变动时，这里会自动更新。',
			back: '如果你回发联系方式，只有 {name} 会收到，你的名片在对方那里也会自动保持最新。',
			backNameless: '如果你回发联系方式，只有发给你这张名片的人会收到，你的名片在对方那里也会自动保持最新。',
			close: '知道了'
		},
		// under "on its way": how far the request got, so that a long wait says why (#86)
		net: {
			connecting: '正在连接网络…',
			noRelay: '正在寻找中继…',
			asking: { one: '已连接 {count} 个中继。正在询问对方的手机…', other: '已连接 {count} 个中继。正在询问对方的手机…' },
			delivered: '对方的手机已收到请求。名片正通过中继传来…',
			// a link that expired or lost a part: the inviter answers the request themselves
			asked: '对方的手机已收到请求。正在询问邀请你的人，是否把名片给你。',
			noAnswerAsked: {
				one: '对方的手机还没有回应（已询问 {count} 次）。那边需要开着 deContact。',
				other: '对方的手机还没有回应（已询问 {count} 次）。那边需要开着 deContact。'
			},
			noAnswer: {
				one: '对方的手机还没有回应（已询问 {count} 次）。那边开着 deContact、屏幕上显示着二维码吗？',
				other: '对方的手机还没有回应（已询问 {count} 次）。那边开着 deContact、屏幕上显示着二维码吗？'
			}
		},
		// the step it is at, in one line (CardArriving.svelte): words that need no relay; the steps open on a tap
		now: {
			identity: '请稍候…',
			node: '正在连接…',
			relay: '正在连接…',
			request: '正在请求名片…',
			card: '名片正在传来…',
			asked: '正在等待答复…'
		},
		// a link that expired, or lost a part on its way: said instead of "on its way" (onboarding-steps.js)
		link: {
			expired: {
				title: '这个邀请链接已过期',
				text: '邀请链接的有效期是 {hours} 小时。现在正在询问邀请你的人，是否仍然把名片给你：这只有在对方开着 deContact 时才行得通。如果什么都没收到，请向对方要一个新链接。',
				step: '邀请链接已过期'
			},
			invalid: {
				title: '这个邀请链接不完整',
				text: '链接缺了一部分或被改动了，复制或转发时可能会出现这种情况。现在正在询问邀请你的人，是否仍然把名片给你：这只有在对方开着 deContact 时才行得通。如果什么都没收到，请向对方再要一次链接。',
				step: '邀请链接不完整'
			}
		},
		// the person's own card, in steps (OnBoarding.svelte)
		wizard: {
			steps: '填写名片的步骤',
			next: '下一步',
			back: '上一步',
			enough: '这些就够了：保存',
			meanwhile: '这可能需要一点时间。你可以趁这会儿先填写自己的名片。',
			fillMine: '填写我的名片',
			name: { short: '姓名', title: '你是谁？', lead: '填什么都由你决定：一个名字或一个邮箱就够了。' },
			contact: { short: '联系方式', title: '怎么联系你？', lead: '电话、聊天应用或社交账号，想填就填。' },
			address: { short: '地址', title: '要加上地址吗？', lead: '比如你的办公地址。也可以不填。' },
			save: {
				short: '完成',
				lead: '这就是对方会收到的内容。你随时可以修改，修改后会自动送达。',
				nothingYet: '你的名片上还什么都没有：填上姓名、邮箱、电话或社交账号，才算一张名片。'
			}
		},
		// the steps the inviter's card takes, and where it waits after 20 s without one (onboarding-steps.js)
		stall: {
			title: '名片送达要经过的步骤',
			link: '邀请链接有效',
			identity: '这台设备上的通讯录',
			node: '这台设备加入网络',
			relay: '连上中继',
			request: '对方的手机收到请求',
			card: '名片送达',
			since: '（自 {time} 起）',
			hint: {
				identity: '如果一直停在这里：请重新加载页面，或者直接在 Safari 或 Chrome 里打开链接，不要在其他应用内打开。',
				node: '如果一直停在这里：请重新加载页面，或者直接在 Safari 或 Chrome 里打开链接，不要在其他应用内打开。',
				relay: '连接中继和访问网站一样，走 443 端口。如果都没有回应，请换一个网络试试：把移动数据换成 Wi-Fi，或者反过来。在 iPhone 上，“专用代理”或“限制 IP 地址跟踪”可能会造成妨碍。',
				request: '请求会经中继发到对方的手机。那边需要开着 deContact，屏幕上显示着二维码。',
				card: '对方的手机已收到请求，正在写入名片。如果一直停在这里：那边需要一直开着 deContact，直到名片传完。'
			}
		},
		inviter: '邀请你的人',
		saving: '正在保存你的名片…',
		savingAndSharing: '正在保存并发送你的名片…',
		saveOnly: '仅保存',
		save: '保存',
		problem: '你的名片未能保存。请重试。',
		// the link opened again after the person chose (OnBoarding.svelte): no form, what was done
		again: {
			title: '你已经接受过这个邀请',
			shared: '{name} 已有你的名片。',
			sharing: '对方的手机一有回应，你的名片就会发给 {name}。',
			only: '你保存了名片，但没有分享：{name} 没有收到它。',
			saved: '你的名片已保存。',
			contacts: '前往我的联系人',
			change: '更改 {name} 收到的内容'
		},
		// the link taken under another identity, or by somebody it was passed on to (OnBoarding.svelte)
		taken: {
			title: '这个邀请已被接受',
			you: '是你吗？那么 {name} 已有你的名片。你的通讯录就在你接受邀请的地方：手机的浏览器里，或者主屏幕上的应用里。请在那里打开，或者用通行密钥登录。',
			youNameless: '是你吗？那么你的名片已经发出去了。你的通讯录就在你接受邀请的地方：手机的浏览器里，或者主屏幕上的应用里。请在那里打开，或者用通行密钥登录。',
			again: '那里已经没有了，或者是别人接受的？那就在这里继续：会询问 {name} 是否分享。',
			againNameless: '那里已经没有了，或者是别人接受的？那就在这里继续：会询问邀请你的人是否分享。',
			continue: '在这里继续'
		},
		// a link for a post that its inviter withdrew (#298)
		withdrawn: {
			title: '这个链接已被撤回',
			text: '{name} 撤回了这个链接。请向 {name} 要一个新的。',
			textNameless: '分享这个链接的人撤回了它。请向对方要一个新的。'
		}
	},
	// the terms of use, the privacy policy and the imprint (lib/legal/, LegalPage.svelte, AcceptTerms.svelte)
	legal: {
		back: '返回',
		updated: '更新日期：{date}',
		others: '其他法律文本',
		terms: '使用条款',
		privacy: '隐私政策',
		imprint: '法律声明',
		// the checkbox before an address book starts; the privacy policy is linked, not agreed to
		accept: { before: '我接受 ', after: '。', privacyBefore: 'deContact 如何处理数据，请见 ', privacyAfter: '。' }
	},
	// how anybody checks that this is the published app (VerifyNote.svelte)
	verify: {
		title: '这是真的应用吗？检查一下。',
		text: '这个应用的代码是公开的。你可以自己检查，本站提供的内容是否正是由这份代码发布的内容，只需几个人人都能照做的步骤。',
		link: '如何检查',
		forged: '最好自己到 GitHub 上打开指南（{repository}）：伪造的应用可以从这里链接到任何地方。'
	},
	gate: {
		title: '你的通讯录，自动保持最新',
		// the start screen says what deContact is, what it is good for, and why it asks for a
		// passkey (#110); the examples are behind "Why is this useful?"
		tagline: '自动更新 · 本地 · 点对点',
		lead: '用二维码交换名片，你的每次更改，联系人都会自动收到。',
		useful: '这样，你搬家或换工作之后，他们还能联系到你。',
		// the four whose address books people know; what the sentence does not say about them is in
		// docs/threat-model.md ("Not stored with Google, Apple, Microsoft or Meta")
		private:
			'你的联系方式不存放在 Google、Apple、Microsoft 或 Meta 那里。它们经过端到端加密：只有你和你的联系人能读取。',
		why: '通行密钥打开你的通讯录：无需账号，无需密码。',
		usefulTitle: '这有什么用？',
		usefulText:
			'在会议、培训、大学或工作中认识的人，很容易就断了联系：之后你搬了家，换了工作、电话号码或邮箱，或者离开了某个社交网络。有了 deContact，他们会自动收到你的新信息，你也会收到他们的。',
		otherWays: '其他打开方式',
		legacySeedRemoved:
			'deContact 现在用通行密钥打开你的身份。保存在这个浏览器里的助记词已被移除；它对应的 DID 和通讯录不会沿用。',
		unsupported: '这个浏览器无法使用通行密钥。',
		askNewTitle: '没有找到这个通行密钥能打开的通讯录',
		askNewText:
			'如果你是在这个页面上用这个通行密钥创建的 deContact 通讯录，请继续：同一个身份和通讯录会从网络上恢复。如果你是在打开邀请链接之后用它保护的通讯录，请不要继续，否则会新建一个空的通讯录：它的保险库记录可能还没有传到网络上，请稍后再查找一次。其他情况请取消，然后打开设备链接、导入保险库文件或使用恢复词。',
		continueWithPasskey: '用这个通行密钥继续',
		lookAgain: '再查找一次',
		installedHint:
			'deContact 在这里是空的：主屏幕上的应用不会保留 Safari 里的任何数据。用你保护通讯录时的那个通行密钥（也就是最后创建的那个）登录，你的通讯录就会从网络上恢复。',
		// installed before the address book was secured: there is no passkey to sign in with yet
		installedNotSecured:
			'还没有保护？回到 Safari，你的通讯录还在那里开着；在那里用通行密钥保护它，然后再打开这个应用。',
		onboardingHint: '创建一个通行密钥来打开你自己的通讯录，然后联系方式就会送达。',
		handedOver:
			'这里有一个来自另一台设备的保险库：用它的某个通行密钥或恢复词打开。',
		unlock: '用通行密钥解锁',
		anotherPasskey: '使用其他通行密钥',
		// a passkey of a former passkey domain, or of this address only (passkey-domains.js)
		olderPasskey: '使用 {domain} 的通行密钥',
		passkeyName: '新通行密钥的名称（选填）',
		passkeyNamePlaceholder: '例如：笔记本',
		create: '新建通讯录',
		signIn: '用已有的通行密钥登录',
		restoreWords: '用恢复词恢复',
		wordsLabel: '你的 24 个恢复词',
		openWithWords: '用恢复词打开',
		chooseFile: '打开来自另一台设备的保险库文件',
		opening: '正在打开保险库…',
		noneCreated:
			'没有创建通讯录。请打开设备链接、导入保险库文件或使用恢复词。',
		noVault: '这个文件里没有 deContact 保险库。'
	},
	passkeys: {
		hint: '每一个都能打开同一个保险库，也就是同一个身份和通讯录。',
		recoveryWords: '恢复词',
		openedNow: '{label}（本次用它打开）',
		added: '添加于 {date}',
		reallyRemove: '确认移除 {label}',
		keep: '保留',
		remove: '移除 {label}',
		name: '新通行密钥的名称（选填）',
		namePlaceholder: '例如：安全密钥',
		add: '添加通行密钥',
		// a passkey that belongs to another domain than the one new passkeys are made for (passkey-domains.js)
		domain: '属于 {domain}',
		writeDown:
			'请按顺序抄下这 24 个词，并妥善保管。它们只在此刻显示，不会保存在任何地方。',
		oldWordsStay:
			'旧的恢复词仍能打开你保险库数据的旧副本，也就能打开你的身份。抄好新词后，请把旧词销毁。',
		wroteDown: '我已抄下这些词',
		keepWords: '启用这些恢复词',
		replaceWords: '更换恢复词',
		setUpWords: '设置恢复词',
		linkDevice: '关联另一台设备',
		download: '下载保险库文件',
		linkHint:
			'在另一台设备上打开这个链接，然后在那里用某个通行密钥或恢复词解锁。保险库记录里不含任何秘密。',
		deviceLink: '设备链接',
		deviceLinkQr: '设备链接的二维码',
		// whether a relay holds the address book and the vault record (PasskeySettings.svelte)
		onRelay: {
			asking: '正在询问中继是否保管着你的通讯录和保险库…',
			held: '有中继保管着你的通讯录和保险库，每个通行密钥和恢复词都适用：一台空设备也能找到它们。',
			notHeld:
				'目前没有中继保管你的通讯录和保险库，所以空设备用通行密钥或恢复词都找不到它们。请让应用保持打开并联网一会儿，或者下载保险库文件。',
			again: '再次询问中继'
		}
	},
	// the passkey after the exchange (#97): a temporary identity until it is secured
	secure: {
		// where the person is after the invitation: the card saved, the passkey, installing (SecureOffer.svelte)
		way: { label: '接下来的步骤', saved: '名片已保存', secure: '用通行密钥保护', install: '安装应用' },
		title: {
			one: '保留联系人？',
			other: '保留联系人？'
		},
		text: '用通行密钥保护你的通讯录。在此之前，它只存在于这个标签页里：关掉标签页，你这一边的交换就丢失了。',
		button: '用通行密钥保护',
		notNow: '以后再说',
		busy: '正在创建通行密钥…',
		settingsTitle: '尚未保护',
		settingsText: '这个通讯录只存在于这个标签页里。用通行密钥保护它，以后才能再次打开。',
		installTitle: '还差一步：安装 deContact',
		installWhy: '安装后，你的联系人会留在这部手机上，他们的新地址和新号码会自动送到你这里，而且不归任何服务器所有。',
		words: '抄下恢复词',
		signIn: '已经有 deContact 通行密钥？登录',
		// an iPhone: the installed app keeps its address book apart from Safari's
		signInHere: '已经在这台设备上使用 deContact？登录后，这张名片会存入你的通讯录。',
		signInWithPasskey: '用通行密钥登录'
	},
	// recovery words and a second passkey, once the address book has grown (SafeguardsOffer.svelte, safeguards.js)
	safeguards: {
		title: { one: '{count} 位联系人：妥善保管', other: '{count} 位联系人：妥善保管' },
		text: '万一这个通行密钥丢失，写在纸上的恢复词或第二个通行密钥（另一台设备、安全密钥）可以重新打开你的通讯录。',
		passkey: '添加第二个通行密钥',
		later: '稍后',
		settings: '两者也都在“设置 → 通行密钥和恢复”里。'
	},
	// opened with a passkey of a former passkey domain (PasskeyMove.svelte, passkey-domains.js)
	passkeyMove: {
		text: '你的通行密钥属于 {domain}。请为 {current} 也创建一个：它可以在这里和其他同类应用中打开你的通讯录。',
		move: '创建新通行密钥',
		later: '稍后',
		done: '完成：从现在起，你的新通行密钥可以打开你的通讯录。',
		refused: '这个浏览器暂时还无法在这里创建这个通行密钥。你原来的通行密钥仍然可用。'
	},
	// an invitation that opened in one instance, for whoever uses another (OpenElsewhere.svelte)
	elsewhere: {
		lead: '你用的是另一个同类应用，上面的登录找不到你的通行密钥？在那里打开邀请：',
		open: '在 {name} 中打开'
	},
	// an invitation that opened in an app's own browser (in-app-browser.js)
	inApp: {
		title: '这张名片最好在 {browser} 中打开',
		titleBrowser: '这张名片最好在你的浏览器中打开',
		where: '你现在在 {app} 的内置浏览器里。',
		whereNameless: '你现在在某个应用的内置浏览器里。',
		// the link is good once without asking: what opens here does not stay, so the hint comes before the card
		why: '想留住这张名片，请在 {browser} 中打开链接：通行密钥在这里通常用不了，名片也就留不下来。在这里也无法安装 deContact。',
		whyBrowser: '想留住这张名片，请在你的浏览器中打开链接：通行密钥在这里通常用不了，名片也就留不下来。在这里也无法安装 deContact。',
		open: '在 {browser} 中打开',
		openBrowser: '在浏览器中打开',
		copy: '复制链接',
		copied: '已复制。请粘贴到 {browser} 的地址栏。',
		copiedBrowser: '已复制。请粘贴到浏览器的地址栏。',
		copyByHand: '这里无法复制。请选中链接，手动复制：',
		link: '邀请链接',
		menu: '或者使用这个应用的菜单（⋯ 或指南针图标）：“在浏览器中打开”。',
		continue: '在这里继续'
	},
	wordsProblem: {
		count: { one: '这里有 {count} 个词；需要正好 24 个。', other: '这里有 {count} 个词；需要正好 24 个。' },
		unknown: '第 {position} 个词（“{word}”）不是恢复词。',
		quoted: '“{word}”',
		or: ' 或 ',
		meant: '你是想输入 {words} 吗？',
		more: { one: '还有 {count} 个词不是恢复词。', other: '还有 {count} 个词不是恢复词。' },
		checksum: '这 24 个都是恢复词，但组合起来不对：可能有一个抄错了，或者有两个顺序颠倒了。'
	},
	// how many of the 24 words are typed. `one` takes the number too: French counts none as one
	wordsCount: { one: '{count} / 24 个词', other: '{count} / 24 个词' },
	passkeyProblem: {
		cancelledOrTimedOut: '通行密钥的验证被取消或已超时。',
		// added on an iPhone or iPad, and on Android (identity/passkeys.js passkeyProblem)
		hintIos: '如果再次出现：请在“设置 → 密码”中确认 iCloud 钥匙串可以保存通行密钥，并直接在 Safari 里打开 deContact，不要在其他应用内打开。',
		hintAndroid: '如果再次出现：请确认手机已设置屏幕锁定、Google 密码管理工具可以保存通行密钥，并直接在 Chrome 里打开 deContact，不要在其他应用内打开。',
		alreadyThere: '这台设备上已有这个通讯录的通行密钥：请用它登录。',
		cancelled: '已取消。',
		noPrf:
			'这个通行密钥无法派生出密钥（不支持 PRF）。请使用其他通行密钥、密码管理器或支持 PRF 的安全密钥。',
		// on an iPhone or iPad instead of noPrf (identity/passkeys.js passkeyProblem)
		noPrfIos:
			'这个通行密钥无法派生出密钥（不支持 PRF）。在 iPhone 或 iPad 上，只有 iCloud 钥匙串里的通行密钥可以（iOS 18 或更高版本）：deContact 在那里无法使用 YubiKey 这类安全密钥，因为 iOS 不会把这个请求转交给它。',
		slotRemoved: '这个通行密钥已从保存在这里的通讯录中移除。',
		locked: '这个密钥打不开这个通讯录。',
		slotExists: '这个通行密钥已经能打开这里的一个通讯录。',
		slotInUse:
			'本次用来打开保险库的那一个，现在不能移除或更换。请先用另一个通行密钥打开保险库。',
		storeUnreadable: '保存在这个浏览器里的保险库无法读取；已保持原样。',
		// the words are right, but nothing they open is here, in a file or with a relay (session.js unlockWithWords)
		wordsNoVault:
			'没有找到这些恢复词对应的通讯录：这个浏览器里没有，目前也没有中继保管着它。请在一台开着你通讯录的设备上下载保险库文件或打开设备链接（设置 → 通行密钥和恢复），在这里打开它，然后再输入一次恢复词。也可能这些是旧的恢复词，后来已被更换。'
	},
	// what <passkey-step-dialog> says before the passkey prompts deContact asks for
	passkeyStep: {
		create: {
			title: '现在创建你的通行密钥',
			why: '你的设备会为这个应用创建一个通行密钥，例如通过 Touch ID 或你的 PIN 码。'
		},
		prf: {
			title: '接下来是你数据的密钥',
			why: '你的通行密钥会交给应用一个秘密值，你数据的密钥就由它生成。'
		}
	},
	// other apps paired with this address book (lib/apps, docs/connected-apps.md)
	apps: {
		intro: '你连接的应用（比如开票应用）可以搜索你的全部联系人（包括家人和朋友）、完整读取联系人的名片、添加新联系人、用你添加的模板生成表单链接，并查看联系人向你展示了哪些应用。只有 deContact 在这台设备上开着时，它们才能访问你的通讯录，而且要先经你确认是谁在使用。',
		notSecured: '请先用通行密钥保护你的通讯录，然后就能连接应用。',
		connectWithLink: '用链接连接',
		connectWithCode: '用验证码连接',
		link: {
			title: '供一个应用使用的链接',
			help: '在应用里打开这个链接，或用应用扫描二维码。然后在这里输入应用显示的六位数字。',
			label: '给应用的链接',
			qr: '应用链接的二维码',
			until: '只能用一次，{time} 前有效。',
			copy: '复制链接',
			copied: '已复制',
			close: '关闭'
		},
		window: {
			title: '两分钟内，应用可以发起请求',
			help: '在应用里，用下面的地址添加这个通讯录并连接。然后在这里输入应用显示的六位数字。',
			address: '这个通讯录的地址',
			until: '开放至 {time}。',
			close: '立即关闭'
		},
		list: '已连接的应用',
		none: '还没有连接任何应用。',
		usedBy: '使用者：{who}',
		you: '你',
		connected: '连接于 {date}',
		lastUsed: '最近使用于 {date}',
		neverUsed: '尚未使用',
		disconnect: '断开连接',
		scopes: {
			'contacts:card:search': '按姓名、公司或城市搜索你的全部联系人',
			'contacts:card:read': '完整读取联系人的名片',
			'contacts:card:create': '向你的通讯录添加新联系人，并标上应用的名称，通讯录关闭时也可以（联系人加密存放在中继上等待）；绝不更改或移除任何联系人',
			'contacts:form-link:create': '用你添加的模板生成表单链接，别人可以通过链接把自己的名片加入你的通讯录',
			'contacts:app:read': '查看联系人向你展示了哪些应用，以及这些联系人的姓名'
		},
		request: {
			title: '{app} 想要连接',
			who: '使用者：{who}',
			device: '设备 {peer}',
			asks: '它请求以下权限（不想让它做的，请取消勾选）：',
			noScope: '请至少保留一项，或者拒绝。',
			code: '应用显示的验证码',
			codeHelp: '六位数字。只有和应用显示的一致时才连接。',
			wrongCode: '这不是应用显示的验证码。请再看一下，或者拒绝。',
			connect: '连接',
			decline: '拒绝'
		}
	},
	// the apps we show on our card, and those a contact shows us (#341, lib/card/card-apps.js)
	cardApps: {
		title: '名片上的应用',
		intro: '让联系人看到你在用哪些应用，比如开票应用。这样，他们的应用就可以提出与你的应用协作。在你勾选谁能看到之前，没有人能看到任何应用。',
		online: '能在这里看到某个应用的人，也能查出它此刻是否开着。',
		none: '你的名片上还没有应用。',
		offers: '提供：{extensions}',
		shownTo: '谁能看到 {name}',
		noCircle: '不属于任何圈子的联系人',
		remove: '移除',
		removeNamed: '移除 {name}',
		add: {
			title: '添加应用',
			help: '在应用里找到用于分享的链接（通常在“分享”或“连接”下），复制后粘贴到这里。链接只说明应用在哪里、提供什么，不含任何秘密。',
			link: '应用的链接',
			label: '联系人看到的名称',
			labelPlaceholder: '发票',
			button: '添加'
		},
		problem: {
			invitation: '这是一条连接邀请。任何读到你名片的人都能用它来连接。请改为粘贴应用用于分享的链接。',
			link: '这不是应用的链接。应用的链接以 web+ucep:peer 开头，或者是包含这种链接的网址。',
			extension: '这个链接没有说明应用提供什么。请复制应用用于分享的链接。',
			label: '请给应用起一个 1 到 60 个字符的名称。',
			known: '这个应用已经在你的名片上了。',
			full: '你的名片上最多放 8 个应用。请先移除一个。',
			save: '没能保存。请再试一次。'
		},
		theirs: {
			title: '{name} 在用的应用',
			titleNameless: '这位联系人在用的应用',
			help: '联系人向你展示这些应用，是为了让你的应用可以提出与它们协作。不会自动连接任何东西。',
			copy: '复制链接',
			copied: '已复制'
		}
	},
	settings: {
		did: 'DID',
		didHelp: '由你的通行密钥保险库派生：你的每个通行密钥对应的都是同一个',
		peerId: '节点 ID（libp2p）',
		peerIdHelp: '每台设备都有一个唯一的节点 ID，与你的身份无关',
		peers: '已连接的节点',
		peersHelp: '这是我们的点对点网络中已连接的节点数量',
		webrtc: 'WebRTC',
		webrtcHelp: '与其他浏览器直接连接。关闭后：只通过中继连接。',
		// a browser without WebRTC, e.g. Firefox with media.peerconnection.enabled off (webrtc-support.js)
		webrtcMissing: '这个浏览器不提供 WebRTC，或已将它关闭：与其他浏览器的连接会经过中继。',
		// the network reads WebRTC only when it starts (NetworkSettings.svelte)
		webrtcAfterReload: '重新加载后生效。',
		reloadNow: '立即重新加载',
		webrtcSecureFirst: '重新加载后生效。请先保护你的通讯录：在此之前它只存在于这个标签页里，重新加载会把它弄丢。',
		// a relay of the person's own (#228, OwnRelays.svelte, lib/network/own-relays.js)
		ownRelay: {
			title: '你自己的中继',
			help: '中继把你的设备和联系人的设备连接起来，并在你的设备关机时保管你的通讯录。除了内置中继，deContact 还可以使用你自己运行的中继，或者你信任的人运行的中继。你的名片上会写明它，这样你的其他设备和联系人的应用也会用它。',
			guide: '如何运行自己的中继',
			// the guide's first step: the relay's RELAY_OWNER_DIDS
			did: '你搭建的中继需要知道它是为谁运行的：它的设置里要填上你的 DID。',
			copyDid: '复制我的 DID',
			address: '中继的地址',
			addressHelp: '粘贴中继输出的内容。它以 /dns4/ 或 /ip4/ 开头，以 /p2p/ 加中继的节点 ID 结尾。可以有多个地址：deContact 会选用浏览器能连接的那些。',
			add: '检查并保存',
			step: {
				dialling: '正在连接中继…',
				asking: '正在请中继保管你的通讯录…'
			},
			saved: '已保存。从现在起，deContact 会优先连接这个中继，你的名片上也会写明它：你的其他设备也会用它，联系人也会通过它找到你。',
			waiting: '尚未连接',
			remove: '移除',
			removeOf: '移除中继 {id}',
			full: '你最多可以保留 {max} 个自己的中继。先移除一个，才能再输入一个。',
			error: {
				empty: '请输入中继的地址。',
				notAddress: '这不是中继地址。中继地址以 /dns4/ 或 /ip4/ 开头，以 /p2p/ 加节点 ID 结尾。',
				noPeerId: '这个地址没有说明是哪个中继：末尾缺少 /p2p/ 和中继的节点 ID。',
				notWebSocket: '浏览器无法连接这个地址。请使用带有 /tls/ws 或 /wss 的那个。',
				insecure: '这个地址没有加密（/ws）。deContact 只连接带有 /tls/ws 或 /wss 的加密地址：中继需要有证书。',
				full: '你最多可以保留 {max} 个自己的中继。先移除一个，才能再输入一个。',
				notStarted: '网络还没有启动。请稍后再试。',
				unreachable: '中继在这个地址上没有回应。',
				notRelay: '这个地址上有回应，但它不提供中继服务。',
				noBooks: '中继有回应，但它不保管你的通讯录。要么它根本不保管 deContact 通讯录（它需要搭配 deContact 的访问控制器运行），要么只保管其运营者联系人圈子里的通讯录，而你不在其中。'
			}
		},
		dropFollowers: '清除关注与被关注数据库',
		dropAddressBook: '清除通讯录数据库',
		// the sections of Settings, each a page of its own (#110)
		sections: {
			appearance: '外观',
			security: '通行密钥和恢复',
			circles: '圈子',
			apps: '已连接的应用',
			forms: '表单链接',
			network: '网络',
			// what only a developer needs
			developer: '开发者'
		},
		sectionsLabel: '设置的各个部分',
		// back to the list, where it is not beside the section
		back: '全部设置',
		// the line under each section in the list: where it stands
		state: {
			appearance: '{theme} · {accent}',
			theme: {
				system: '浅色或深色，跟随设备',
				light: '浅色',
				dark: '深色'
			},
			security: '{passkeys} · {words}',
			passkeys: { one: '{count} 个通行密钥', other: '{count} 个通行密钥' },
			words: '已设置恢复词',
			noWords: '未设置恢复词',
			notSecured: '尚未保护：只在这个标签页里',
			circles: '{circles} · 新二维码：{newCodes}',
			circleCount: { one: '{count} 个圈子', other: '{count} 个圈子' },
			wholeCard: '你的完整名片',
			apps: { one: '已连接 {count} 个应用', other: '已连接 {count} 个应用' },
			noApps: '未连接应用',
			forms: '{templates} · {open}',
			formTemplates: { one: '{count} 个表单模板', other: '{count} 个表单模板' },
			openLinks: { one: '{count} 个有效链接', other: '{count} 个有效链接' },
			noOpenLinks: '没有有效链接',
			network: '{peers} · {webrtc}',
			webrtcOn: 'WebRTC 已开启',
			webrtcOff: 'WebRTC 已关闭',
			developer: 'DID、节点 ID、清除数据库'
		},
		drop: '清除',
		dropFollowersTitle: '清除其他通讯录的副本？',
		dropFollowersText: '这台设备会忘掉它保存的联系人通讯录副本。你自己的名片和通行密钥都会保留。',
		dropAddressBookTitle: '清除这台设备上的通讯录？',
		dropAddressBookText: '这台设备会忘掉你的通讯录：你的名片和联系人。其他设备和中继上保存的内容不受影响。'
	},
	// the toasts: sentences, without hashes, DIDs or command names (those go to the console, #110)
	notify: {
		contactAdded: '已保存到你的通讯录。',
		// another place was opened while the card form had changes (operations.js leaveMyCard)
		cardChangesWait: '你的更改还没有保存。它们在“我的名片”里等着你。',
		cardUpdated: '你的名片已更新。联系人会自动收到新版本。',
		cardUpdatedWithChangesElsewhere: '你的名片已更新。在此期间，它在别处（另一台设备上，或由应用）也有改动：那些改动也都保留了。',
		cardChangedTooMany: '在此期间，另一台设备上添加了名片。现在超过五张了：请移除不需要的，然后再更新。',
		contactUpdated: '已保存。',
		contactRemoved: '已移除 {name}：对方不会再收到你的更新。',
		contactRemovedNameless: '已移除：对方不会再收到你的更新。',
		contactRemovedKept: '已移除 {name}。对方仍保留你的名片。',
		contactRemovedKeptNameless: '已移除。对方仍保留你的名片。',
		sharingStopped: '你已不再向 {name} 分享名片。',
		sharingStoppedNameless: '你已不再向对方分享名片。',
		merged: '已合并 {name}。',
		mergedNameless: '已合并。',
		contactDeleted: '已删除 {name}。',
		contactDeletedNameless: '已删除。',
		invitationCopied: '邀请链接已复制。',
		addressCopied: '码已复制。对方在“交换”里粘贴即可。',
		didCopied: '你的 DID 已复制。',
		cardAddressCopied: '地址已复制。',
		cardTooLong: '未保存：有一个字段太长。表单里已标出。',
		noteSaved: '备注已保存。',
		circleChanged: '已保存。对方会收到这个圈子可见的内容。',
		fontTooLarge: '未保存：字体 {name} 对你的名片来说太大了，即使只带上用到的字符也一样。请另选一款。',
		fontProblem: '未保存：你名片上的一款字体无法使用。',
		businessCardChanged: '已保存。从现在起，对方会收到这张名片。',
		circlesSaved: '圈子已保存。联系人会收到各自圈子可见的内容。',
		cardAppsSaved: '已保存。联系人会收到各自圈子可见的应用。',
		mainBusinessCard: '已保存。从现在起，原来收到你主名片的人会收到这一张。',
		requestSent: '请求已发送。对方答复后，名片就会送达。',
		// the code of somebody we have, scanned or pasted again (#263)
		requestKnown: '{name} 已经在你的联系人里了。对方的名片会自动保持最新。',
		requestKnownNameless: '这位联系人已经在你的通讯录里了。对方的名片会自动保持最新。',
		requestNotDelivered: '暂时还没有送达。应用开着的时候会继续尝试。',
		noDevice: '这个码没有指明任何设备。请扫描你想请求的那个人的二维码。',
		noContactAddress: '这不是 deContact 的码。请扫描你想请求的那个人的二维码。',
		cardWritten: '你的名片正在发往 {name}。',
		cardWrittenNameless: '你的名片正在发送中。',
		designsOffered: '{name} 为你做了名片设计。它们在“我的名片”里等着你。',
		designsOfferedNameless: '一位联系人为你做了名片设计。它们在“我的名片”里等着你。',
		requestDeclined: '已拒绝。对方不会收到你的名片。',
		postAnswers: '有人回复了你用于帖子的链接。回复在“交换”里等着你。',
		openedWithWords: '已用恢复词打开。请在“设置”里为这台设备添加一个通行密钥。',
		passkeyAdded: '通行密钥已添加。它打开的是同一个通讯录。',
		slotRemoved: '已移除：它不能再打开你的通讯录。',
		wordsKept: '现在，你的恢复词也能打开你的通讯录了。',
		secured: '你的通讯录已用通行密钥保护。',
		// a request came with an invitation link that is not good: the dialog asks instead
		invitationLink: {
			malformed: '收到一个请求，但它附带的邀请链接已损坏，所以由你自己决定。',
			notOurs: '收到一个请求，但它附带的邀请链接不是你的，所以由你自己决定。',
			expired: '收到一个请求，但它附带的邀请链接已过期，所以由你自己决定。',
			notIssuedHere: '收到一个请求，但它附带的邀请链接来自另一台设备，所以由你自己决定。',
			alreadyUsed: '收到一个请求，但它附带的邀请链接已经被用过，所以由你自己决定。',
			other: '收到一个请求，但它附带的邀请链接无法使用，所以由你自己决定。'
		}
	},
	// a card as a vCard for the phone's own address book (VCardButton.svelte, lib/card/vcard.js, #146)
	merge: {
		title: '合并',
		lead: '同一个人，两个身份。保留哪个条目？',
		seen: '上次出现：{value}',
		neverSeen: '尚未出现',
		carried: '只有另一个条目里才有的内容，会写进你的备注：',
		nothingCarried: '另一个条目里的内容，这个条目都有。',
		noteHeader: '来自之前的名片：',
		warning: '另一个条目会被移除：它的身份不会再收到你的更新，你的名片也会从它的通讯录中移除。',
		confirm: '合并'
	},
	// a set of business card designs handed over by a link (#215, card/design-set.js)
	designs: {
		// the receiver (DesignSet.svelte)
		title: '为你的名片准备的设计',
		titleNamed: '为你的名片准备的设计：{name}',
		from: '{name} 为你制作了这些设计。',
		fromYou: '这个合集是你制作的。链接展示的就是这些，这里配的是你自己的名片。',
		fromUnknown: '这些设计出自某个持有这个链接的人。只是查看，不会分享你的任何信息。',
		lead: '每个设计都配上你自己的名片来展示。喜欢的就拿去用；关闭这个页面不会采用任何设计。',
		looking: '正在查找设计…',
		some: '{of} 个设计中已到 {count} 个；其余的还在路上。',
		none: '没有找到这个链接对应的设计。制作它的设备可能离线了，而且还没有中继保管这些设计：请稍后再试。',
		incomplete: '{of} 个设计中到了 {count} 个。稍后再打开链接，查看其余的。',
		badLink: '这个链接不完整。请重新要一次。',
		noCard: '你的名片还是空的。请先填写：设计会配上你自己的信息来展示。',
		fillIn: '填写我的名片',
		untitled: '设计 {n}',
		landscape: '横版',
		portrait: '竖版',
		where: '用于',
		newCard: '一张新名片',
		mainCard: '我的主名片',
		name: '新名片的名称',
		take: '使用这个设计',
		// the dialog after the tap (DesignChoices.svelte)
		takeTitle: '使用“{name}”',
		takeConfirm: '使用',
		noRoom: '你已经不能再添加名片了：把这个设计用在已有的某张名片上，或者先移除一张。',
		room: '你还可以再添加 {count} 张名片。',
		taken: '已添加为名片“{name}”。',
		takenFor: '名片“{name}”现在用上了这个设计。',
		takenForMain: '你的主名片现在用上了这个设计。',
		// asked at once when a design became a new business card (DesignChoices.svelte)
		askMain: '把“{name}”设为你的主名片吗？从现在起，所有收到你主名片、且你没有为其另选名片的人，都会收到它。',
		askMainContact: '把“{name}”设为你的主名片，还是只给 {contact}？你的主名片会发给所有你没有为其另选名片的人。',
		makeMain: '设为我的主名片',
		onlyFor: '只给 {name}',
		keepOther: '保留为另一张名片',
		madeMain: '“{name}”现在是你的主名片。原来的那张保留为另一张名片。',
		givenTo: '从现在起，{contact} 会收到“{name}”。其他人仍然收到你的主名片。',
		kept: '“{name}”仍是另一张名片。在联系人的页面上，你可以选择对方收到哪张名片。',
		answerProblem: '未能保存。请重试。',
		show: '显示我的名片',
		problem: '设计未能保存。',
		// on My business card, once it is saved (MyCard.svelte)
		waiting: '有人为你制作的设计正等着你。',
		look: '看一看',
		// designs a contact made for us (MyCard.svelte, ContactPage.svelte, card/design-offer.js)
		offered: '{name} 为你制作了名片设计。',
		offeredNameless: '一位联系人为你制作了名片设计。',
		offeredNamed: '{name} 为你制作了名片设计：“{set}”。',
		// designs we made for a contact (ContactPage.svelte)
		sent: '你为这位联系人制作了名片设计。',
		sentNamed: '你为这位联系人制作了名片设计：“{set}”。',
		withdraw: '收回',
		sendDesigns: '发送设计',
		// the maker (ShareDesigns.svelte)
		share: '分享设计',
		shareTitle: '分享你的设计',
		shareLead: '把你的设计做成一个合集：收到的人会看到每个设计配上自己名片的样子，喜欢的就拿去用。发出去的只有设计，不含你名片上的任何内容。',
		noDesigns: '你还没有自己的设计：在“设计”标签页用“{where}”导入一个你自己制作的。你也可以在下方推荐应用自带的设计。',
		toDesign: '前往我的名片设计',
		shareLeadApp: '对方会收到一个链接，看到每个设计配上自己名片的样子，喜欢的就拿去用。发出去的只有设计，不含你名片上的任何内容。',
		// the app's own designs, recommended (card/design-set.js builtinDesigns)
		appDesigns: '推荐一个应用自带的设计',
		appLead: '每个 deContact 都自带这些设计：发出去的只是选了哪一个。使用旧版应用的人可能看不到新的设计。',
		recommend: '推荐“{name}”',
		tooMany: '给一个人或一个链接的合集，最多包含 {count} 个设计。',
		tooManyPublic: '一个合集最多包含 {count} 个设计。',
		shareLeadContact: '给 {name}：对方会看到每个设计配上自己名片的样子，喜欢的就拿去用。发出去的只有设计，不含你名片上的任何内容。',
		to: '发给',
		toAnybody: '任何持有链接的人',
		toAnybodyHelp: '你会得到一个链接，由你自己转发。',
		toContactHelp: '不用转发链接：设计会显示在对方的名片页面上，对方的每台设备上都有。',
		toPublic: '所有人：公开合集',
		toPublicHelp: '存放在 IPFS 上的合集：任何有它的链接或 CID 的人都能看到这些设计，而且无法收回。你的设备在线时会对外提供它。',
		publish: '发布合集',
		publishing: '正在发布…',
		setName: '合集名称（选填）',
		setNamePlaceholder: '例如：竖琴名片',
		include: '包含“{name}”',
		designName: '这个设计的名称',
		fonts: '设计所用的字体会一并发出，但只保留拉丁字母、数字和标点。字体的许可协议必须允许这样做。',
		fontsNarrow: '有一款字体太大，带不上全部拉丁字母：只会带上你自己名片用到的字符。其他字符会用系统字体显示。',
		create: '创建链接',
		creating: '正在创建链接…',
		sendTo: '发送给 {name}',
		sending: '正在发送…',
		sentTo: '设计正在发往 {name}。它们会显示在对方的名片页面上。',
		heldFor: '有中继保管着这些设计：这台设备离线时，{name} 也能查看。',
		notHeldFor: '还没有中继接收这些设计：只有这台设备在线时，{name} 才能查看。',
		tooLarge: '其中一个设计太大，无法通过链接发送。',
		createProblem: '链接未能创建。',
		link: '设计的链接',
		copy: '复制链接',
		copied: '链接已复制',
		send: '分享链接',
		shareText: '给你的名片设计',
		handing: '正在把设计交给中继…',
		held: '有中继保管着这些设计：这台设备离线时，链接也能用。',
		notHeld: '还没有中继接收这些设计：只有这台设备在线时，链接才能用。',
		done: '完成'
	},
	// a collection of designs on IPFS (#240, card/design-collection.js, DesignCollection.svelte)
	collection: {
		// the page Designs (#324): discover, yours, share
		backToCard: '返回我的名片',
		backToDesigns: '全部设计',
		designsTitle: '设计',
		designsLead: '为你的名片准备的设计：发现更多，找到你自己的，再传给别人。',
		discover: '发现',
		pasteHint: '在这个页面的任意位置粘贴合集的链接，就能打开它。',
		cidDetails: '详情：通过 CID 打开合集',
		details: '详情',
		yours: '你的设计',
		yoursNone: '你还没有发布过合集。用“导入设计”可以把自己的设计用到名片上。',
		shareTitle: '分享和发布',
		shareLead: '把你的设计交给某一个人、用链接转发，或者发布成所有人都能看到的合集。对话框会问你发给谁。',
		title: '一个设计合集',
		titleNamed: '设计：{name}',
		cid: '合集的 CID 或链接',
		notACid: '这不是合集的 CID，也不是带有 CID 的链接。',
		open: '显示',
		noGateway: '合集来自你的应用所连接的中继和设备，并按它的 CID 校验过。不会向任何网页服务器请求。',
		mine: '你发布的合集',
		publishedAt: '发布于 {date}',
		opened: '最近打开',
		openedAt: '上次打开：{date}',
		forget: '把“{name}”从列表中去掉',
		openedPrivate: '这个列表只属于你：它加密保存在你的名片上，在你的每台设备上都会显示，但不会发给任何联系人。',
		appCollections: '应用自带的合集',
		christmas: '圣诞节：来自七个地区的七款设计',
		// a collection of one's own: how it comes about, and how it is passed on (DesignCollection.svelte)
		publishTitle: '发布你自己的合集',
		publishStep1: '在名片的“设计”标签页里，通过“{where}”把你的设计作为 SVG 文件导入，可以一次导入多个。它们会进入“我的设计”，你的名片保持不变。然后打开“{share}”：你的全部设计都在那里供你选择。',
		publishStep2: '在“发给”下选择“{to}”。勾选设计，给合集起个名字，然后发布。',
		publishStep3: '你会得到一个链接和 CID。用聊天应用或电子邮件把链接发出去：打开它的人会看到每个设计配上自己名片的样子。用 CID 也能打开合集，就在这个页面的“详情”下。',
		publishFinal: '已发布的合集无法收回，也无法更改：改动后的就是一个新合集，有新的 CID。',
		toImport: '导入设计',
		looking: '正在查找合集…',
		incomplete: '这个合集里有 {count} 个设计没有找到。保存它们的设备可能离线了：请稍后再试。',
		empty: '这个合集里没有设计。',
		link: '合集的链接',
		cidIs: 'CID：{cid}',
		another: '打开另一个合集',
		publishedHeld: '你的设备在线时会对外提供这个合集，每个看过它的人也一样。你的名片上会写明它，所以保管你通讯录的中继也会保管它，你的设备离线时也是如此。',
		problem: {
			'not-found': '没有找到这个合集。保存它的设备可能离线了，而且没有中继保管它：请稍后再试。',
			'not-a-collection': '这个 CID 指向的是别的东西，不是设计合集。',
			'too-large': '这个合集超出了合集允许的大小。',
			'not-json': '这个 CID 指向的是别的东西，不是设计合集。',
			cid: '这不是合集的 CID。'
		},
		refused: {
			'too-large': '“{name}”没有显示：它超出了设计允许的大小。',
			'not-a-design': '“{name}”没有显示：它不是名片设计。',
			'not-json': '“{name}”没有显示：它不是名片设计。',
			'not-found': '没有找到“{name}”。',
			cid: '“{name}”没有显示：它的文件不是 CID 指向的那个。'
		}
	},
	moved: {
		title: '邀请在另一个标签页里继续',
		text: '你又打开了一次邀请链接。它会在那边以同一个身份继续；这个标签页可以关掉了。'
	},
	vcard: {
		save: '保存到手机联系人（vCard）',
		export: '导出为 vCard',
		help: '给你手机通讯录的一份副本。它不会自动更新：deContact 里的才会。',
		// the card as a picture and as a vCard, through the phone's share sheet (VCardButton.svelte)
		share: '以图片和 vCard 分享',
		// under the buttons on one's own card
		helpMine: '给没有 deContact 的人。这份副本不会自动更新：deContact 里的才会。',
		note: '保存自 deContact。那里始终是最新的：{link}',
		noteNoLink: '保存自 deContact。那里始终是最新的。'
	},
	// a business card on the whole screen (CardViewer.svelte)
	viewer: {
		open: '全屏显示 {name} 的名片',
		close: '关闭',
		languages: '这张名片的语言',
		defaultLanguage: '原文',
		yourCardFor: '你给 {name} 的名片',
		yourCard: '你的名片',
		// a card with two sides and a melody (card-template/builtins.js EXTRAS)
		openMine: '全屏显示你的名片',
		cover: '名片的封面',
		coverOf: '{name} 的名片封面',
		turnToCard: '翻面：显示名片',
		turnToCover: '翻面：显示封面',
		tapToTurn: '点一下名片可以翻面',
		playMelody: '播放旋律',
		stopMelody: '停止旋律',
		// a sound and a film of the card, by IPFS address (card/media.js, #236): fetched only after a tap
		playSound: '播放这张名片的声音（{size}）',
		stopSound: '停止声音',
		playFilm: '播放这张名片的视频（{size}）',
		closeFilm: '关闭视频',
		film: '名片的视频',
		fetchingSound: '正在获取声音… {percent}%',
		fetchingFilm: '正在获取视频… {percent}%',
		soundNotFound: '现在找不到这段声音：名片主人没有设备在线，也没有中继保管它。',
		filmNotFound: '现在找不到这段视频：名片主人没有设备在线，也没有中继保管它。',
		soundRefused: '声音没有播放：这个文件和名片上写的不是同一个。',
		filmRefused: '视频没有播放：这个文件和名片上写的不是同一个。'
	},
	// installing the app (InstallApp.svelte, lib/pwa/install.js, #146)
	install: {
		button: '安装 deContact',
		why: '这样，关掉这个标签页之后，联系人的更新也能送到你这里。',
		secureFirst: '请先用通行密钥保护你的通讯录。在 iPhone 上，安装后的应用一开始是空的，要用这个通行密钥打开。',
		// where the installed app shares the browser's storage (Chrome, Android)
		secureFirstHere: '请先用通行密钥保护你的通讯录：在此之前它只存在于这个标签页里，安装后的应用打开时不会有它。',
		wait: '你的通讯录正在传往中继。安装后的应用会从那里取回它，所以要等它送达之后才能安装。',
		iosAfter: '主屏幕上的应用一开始是空的。用通行密钥“{passkey}”打开它：你的通讯录会从网络上恢复。',
		iosAfterNameless: '主屏幕上的应用一开始是空的。用你保护通讯录时的那个通行密钥打开它：通讯录会从网络上恢复。',
		// Safari 26 and later (install.js iosInstallSteps)
		iosMenu: '在 Safari 里，点地址旁边带三个点或三条线的按钮，再点“共享”。向下滚动列表，点“添加到主屏幕”。',
		// Safari before 26
		iosShare: '在 Safari 里，点工具栏上的“共享”（带箭头的方框），再点“添加到主屏幕”。',
		// another browser on iOS, or no Safari version said: both ways
		ios: '在 Safari 里点“共享”：带箭头的方框；或者先点地址旁边带三条线或三个点的按钮，再点“共享”。向下滚动列表，点“添加到主屏幕”。',
		// Android, where the browser offered no install dialog: its menu (install.js androidBrowser)
		android: {
			samsung: '在 Samsung Internet 里，点地址栏中的安装图标。如果没有，打开菜单（右下角的 ≡），再依次点“将网页添加到”和“主屏幕”。',
			chrome: '在 Chrome 里，打开菜单（右上角的 ⋮），点“安装应用”或“添加到主屏幕”。如果那里显示的是“打开应用”，说明 deContact 已经安装好了。',
			firefox: '在 Firefox 里，打开菜单（⋮），点“将应用添加到主屏幕”或“安装”。',
			other: '打开浏览器的菜单，点“安装应用”或“添加到主屏幕”。'
		},
		// an app's own browser (Telegram's, Instagram's): the phone's browser installs
		browser: '应用的内置浏览器无法安装 deContact；手机自己的浏览器可以。在那里打开 deContact，并用你的通行密钥登录。',
		browserSecureFirst: '应用的内置浏览器无法安装 deContact；手机自己的浏览器可以。请先用通行密钥保护你的通讯录，然后在那里打开 deContact，并用它登录。'
	},
	// a new version is out while the app runs (#121, UpdateBanner.svelte)
	update: {
		ready: 'deContact 有新版本了。',
		reload: '重新加载',
		secureFirst: '请先保护你的通讯录，再重新加载：在此之前它只存在于这个标签页里。',
		secure: '用通行密钥保护',
		busy: '正在创建通行密钥…',
		notNow: '以后再说'
	},
	// the section of a new photo (PhotoCrop.svelte)
	photoCrop: {
		title: '选择裁剪区域',
		hint: '拖动照片可以移动。双指捏合、滚动或用滑块可以缩放；用键盘时，方向键移动，+ 和 − 缩放。',
		section: '照片的裁剪区域',
		zoom: '缩放',
		opening: '正在打开照片…',
		use: '使用照片',
		using: '正在生成照片…'
	}
};
