// Hindi (#89): the same keys as en.js; a key it lacks shows in English. Placeholders like {name}
// are filled in by t().
export default {
	// what search engines and link previews read (seo.js), and the picture of the preview
	// (scripts/brand/og-image.html): the page of each language has its own
	meta: {
		title: 'deContact – अपने आप अपडेट · लोकल · पीयर-टू-पीयर',
		description:
			'अपने आप अपडेट होने वाली, लोकल, पीयर-टू-पीयर पता पुस्तिका। QR कोड स्कैन करें, विज़िटिंग कार्ड का आदान-प्रदान करें, और आपके संपर्क अपने आप अपडेट रहते हैं, बिना किसी ऐसे सर्वर के जो उनका मालिक हो।',
		previewDescription: 'QR कोड स्कैन करें, विज़िटिंग कार्ड का आदान-प्रदान करें। आपके संपर्क अपने आप अपडेट रहते हैं, बिना किसी ऐसे सर्वर के जो उनका मालिक हो।',
		imageAlt: 'deContact: दो विज़िटिंग कार्ड जिनका आदान-प्रदान हो रहा है, और ये शब्द: अपने आप अपडेट, लोकल, पीयर-टू-पीयर।',
		imageLead: 'अपने आप अपडेट · लोकल ·<br />पीयर-टू-पीयर',
		noscript: 'अपने आप अपडेट होने वाली, लोकल, पीयर-टू-पीयर पता पुस्तिका। deContact आपके ब्राउज़र में चलता है और इसे JavaScript चाहिए।',
		source: 'GitHub पर सोर्स कोड और दस्तावेज़',
		// the page an invitation link leads over (lib/seo.js INVITATION_PAGES): what a messenger shows of it
		invitation: {
			title: 'आपको एक विज़िटिंग कार्ड मिला है',
			description: 'किसी ने आपको deContact से अपना विज़िटिंग कार्ड भेजा है। उसे देखने के लिए लिंक खोलें। चाहें तो अपना कार्ड वापस भेजें। न कोई खाता चाहिए, न कुछ इंस्टॉल करना है।',
			previewDescription: 'उसे देखने के लिए लिंक खोलें। चाहें तो अपना कार्ड वापस भेजें। न कोई खाता चाहिए, न कुछ इंस्टॉल करना है।',
			imageAlt: 'deContact: दो विज़िटिंग कार्ड जिनका आदान-प्रदान हो रहा है, और ये शब्द: आपको एक विज़िटिंग कार्ड मिला है।',
			imageLead: 'आपको एक विज़िटिंग कार्ड<br />मिला है'
		}
	},
	// the web app manifest (lib/web-manifest.js): the labels of its screenshots in the install dialog
	manifest: {
		screens: {
			exchange: 'आदान-प्रदान: अपना कोड दिखाएँ या सामने वाले का स्कैन करें',
			code: 'आपका कोड, और ऐप उसके लिए क्या-क्या तैयार करता है',
			contacts: 'आपके संपर्क, जो अपने आप अपडेट रहते हैं',
			card: 'आपका विज़िटिंग कार्ड, जैसा आपके संपर्कों को दिखता है'
		}
	},
	// what the app says about its build (AppInfo.svelte)
	about: {
		version: 'वर्शन {version}',
		versionNext: 'वर्शन {version} → {next}',
		published: '{date} को जारी',
		commit: 'कमिट {commit}',
		source: 'GitHub पर सोर्स कोड'
	},
	language: {
		label: 'भाषा',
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
			ask: 'आपकी भाषा यहाँ नहीं है?',
			text: 'deContact अभी अंग्रेज़ी, जर्मन, स्पैनिश, फ़्रेंच, हिन्दी, इतालवी, रूसी और चीनी में उपलब्ध है। एक और भाषा के लिए बस टेक्स्ट की एक फ़ाइल का अनुवाद करना होता है, प्रोग्रामिंग की कोई ज़रूरत नहीं। उसे हमें पुल रिक्वेस्ट के रूप में या ईमेल से भेजें।',
			guide: 'भाषा कैसे जोड़ें',
			mail: 'ईमेल लिखें',
			subject: 'deContact एक और भाषा में'
		}
	},
	// light or dark (#110, ThemeSwitch.svelte): as the system is set, or a choice
	theme: {
		label: 'थीम',
		system: 'सिस्टम',
		light: 'लाइट',
		dark: 'डार्क',
		help: 'सिस्टम: लाइट या डार्क, जैसा इस डिवाइस में सेट है।'
	},
	// the accent colour (#110, AccentSwitch.svelte): the colour of buttons, links and marks
	accent: {
		label: 'एक्सेंट रंग',
		blue: 'नीला',
		teal: 'फ़िरोज़ी',
		purple: 'बैंगनी',
		help: 'बटन, लिंक और निशानों का रंग।'
	},
	common: {
		cancel: 'रद्द करें',
		continue: 'जारी रखें',
		close: 'बंद करें',
		ok: 'ठीक है',
		on: 'चालू',
		off: 'बंद',
		openMenu: 'मेनू खोलें',
		closeMenu: 'मेनू बंद करें'
	},
	header: {
		peers: {
			none: 'नेटवर्क नहीं है या कनेक्ट हो रहा है…',
			seed: 'सीड नोड कनेक्ट है',
			swarm: 'स्वार्म कनेक्ट है',
			count: { one: '({count} पीयर)', other: '({count} पीयर)' }
		}
	},
	// which peers, and how they are connected: the header's toggletip and Settings → Network
	// (lib/network/peer-list.js, PeerList.svelte)
	// starting a relay of one's own from the app (RelayStart.svelte, lib/network/relay-start.js)
	relayStart: {
		offer: 'अभी एक बिल्ट-इन रिले इस्तेमाल हो रहा है। अपना रिले सिर्फ़ आपका होता है: वह आपके डिवाइस आपस में जोड़ता है और उनके बंद रहने पर आपकी पता पुस्तिका सँभालकर रखता है।',
		offerEnter: 'अभी एक बिल्ट-इन रिले इस्तेमाल हो रहा है। अगर आपका अपना रिले चल रहा है, तो उसका पता डालें।',
		start: 'रिले शुरू करें',
		enter: 'पता डालें',
		running: 'आपका रिले चल रहा है',
		notConnected: 'आपका रिले',
		manage: 'मैनेज करें',
		started: 'deContact से शुरू किया गया',
		days: { one: 'क्रेडिट लगभग {count} दिन चलेंगे', other: 'क्रेडिट लगभग {count} दिन चलेंगे' },
		settingsEnter: 'पहले से कोई रिले चल रहा है? उसका पता नीचे डालें।',
		dialog: {
			eyebrow: 'नेटवर्क',
			title: 'अपना रिले शुरू करें',
			intro: 'आपका अपना रिले नोड: किराये की एक छोटी वर्चुअल मशीन। deContact उसे आपके लिए सेट अप करके ऐप में दर्ज कर देता है।',
			close: 'बंद करें',
			cancel: 'रद्द करें'
		},
		connect: {
			title: 'वॉलेट कनेक्ट करें',
			text: 'नोड Aleph Cloud पर चलता है और उसका भुगतान आपके वॉलेट के Aleph क्रेडिट से होता है। MetaMask इस्तेमाल किया जा सकता है।',
			none: 'इस ब्राउज़र में कोई वॉलेट नहीं मिला। कंप्यूटर पर यह MetaMask एक्सटेंशन से चलता है, फ़ोन पर MetaMask ऐप के ब्राउज़र में।',
			again: 'फिर से खोजें',
			connected: '{account} कनेक्ट है',
			button: 'वॉलेट कनेक्ट करें',
			connecting: 'कनेक्ट हो रहा है…'
		},
		costs: {
			title: 'खर्च जाँचें',
			server: 'नोड',
			serverSpec: '{vcpus} vCPU · {memory} GB RAM',
			perDay: 'खर्च',
			perDayValue: 'हर दिन {credits} क्रेडिट',
			perMonth: '30 दिन में',
			sources: {
				ratio: '{credits} क्रेडिट 1 अमेरिकी डॉलर के बराबर हैं',
				ratioLink: 'Aleph का कमांड-लाइन टूल',
				price: 'प्रति घंटा कीमत का स्रोत:',
				priceLink: 'Aleph की मूल्य सूची',
				rate: 'यूरो, ECB की {date} की संदर्भ दर के अनुसार',
				noRate: 'यूरो की दर नहीं मिल सकी: सिर्फ़ डॉलर।'
			},
			balance: 'आपके क्रेडिट',
			balanceValue: '{credits} क्रेडिट',
			lasts: 'लगभग इतने दिन चलेंगे',
			lastsValue: { one: '{count} दिन', other: '{count} दिन' },
			end: 'क्रेडिट खत्म होने पर रिले बंद हो जाता है। आपकी पता पुस्तिका आपके डिवाइस पर बनी रहती है।',
			short: 'आपके क्रेडिट पूरे एक दिन भी नहीं चलेंगे। रिले शुरू करने से पहले Aleph पर इन्हें टॉप अप करें।',
			loading: 'खर्च पढ़ा जा रहा है…',
			summary: 'हर दिन {credits} क्रेडिट · लगभग {days} चलेंगे',
			back: 'वापस'
		},
		run: {
			title: 'शुरू करें',
			parts: {
				server: 'नोड बनाया जा रहा है',
				relay: 'रिले शुरू हो रहा है',
				dial: 'deContact उससे जुड़ रहा है',
				books: 'रिले आपकी पता पुस्तिका सँभालकर रखता है'
			},
			wait: 'इसमें कुछ मिनट लग सकते हैं। चाहें तो विंडो बंद कर दें: रिले के जवाब देते ही deContact उसे दर्ज कर लेगा।',
			closeRunning: 'बंद करें, काम चलता रहेगा',
			done: 'अब से deContact सबसे पहले इसी से जुड़ेगा, और आपके विज़िटिंग कार्ड में इसका पता दर्ज है: आपके दूसरे डिवाइस भी इसे इस्तेमाल करेंगे।',
			view: 'रिले देखें',
			failed: 'रिले शुरू नहीं हो सका।',
			noAnswer: 'वर्चुअल मशीन बन गई, लेकिन रिले नोड ने समय पर जवाब नहीं दिया। बाद में सेटिंग → नेटवर्क में देखें कि वह चल रहा है या नहीं।',
			again: 'फिर से कोशिश करें'
		}
	},
	peers: {
		title: 'कनेक्ट हुए पीयर',
		// to Settings → Network, where the address of a relay of one's own is entered
		addRelay: 'रिले जोड़ें',
		none: 'अभी कोई पीयर नहीं: deContact रिले खोजता जा रहा है।',
		offline: 'इस डिवाइस पर नेटवर्क नहीं है: नेटवर्क लौटते ही deContact फिर से कनेक्ट हो जाएगा।',
		reconnect: 'फिर से कनेक्ट करें',
		reconnecting: 'कनेक्ट हो रहा है…',
		summary: '{peers}: {parts}',
		total: { one: '{count} पीयर', other: '{count} पीयर' },
		relays: { one: '{count} रिले', other: '{count} रिले' },
		noRelay: 'कोई रिले नहीं',
		browsers: { one: '{count} ब्राउज़र', other: '{count} ब्राउज़र' },
		browsersWays: '{browsers} ({ways})',
		wayCount: '{count} {way}',
		directWay: 'सीधे, {transport}',
		relayed: 'रिले के ज़रिए',
		directOver: '{transport}, सीधे',
		relayedVia: 'रिले {relay} के ज़रिए ({transport})',
		relayedOver: 'रिले के ज़रिए ({transport})',
		also: 'ये भी खुले हैं: {ways}',
		kind: { relay: 'रिले', browser: 'ब्राउज़र' },
		version: 'orbitdb-relay {version} पर चल रहा है',
		transport: {
			webrtc: 'WebRTC',
			webtransport: 'WebTransport',
			wss: 'WebSocket Secure',
			ws: 'WebSocket',
			'webrtc-direct': 'WebRTC Direct',
			quic: 'QUIC',
			tcp: 'TCP',
			other: 'कोई और ट्रांसपोर्ट'
		},
		copy: '{id} की पूरी पीयर आईडी कॉपी करें',
		copied: 'पीयर आईडी कॉपी हो गई',
		copyFailed: 'कॉपी नहीं हो सका'
	},
	// what the search for relays did: the header's toggletip and Settings → Network
	// (lib/network/relay-search.js, RelaySearch.svelte); error messages come as the browser or
	// libp2p gives them
	relaySearch: {
		title: 'रिले की खोज',
		remembered: { one: 'पहले से याद रिले: {count}', other: 'पहले से याद रिले: {count}' },
		alephNotAsked: 'Aleph से अभी पूछा नहीं गया',
		alephAsking: 'Aleph से पूछा जा रहा है… {time} से',
		alephFailed: 'Aleph तक पहुँच नहीं हो सकी ({time}): {error}',
		alephSkipped: 'जवाब नहीं मिला: {error}',
		alephAnswered: 'Aleph ने जवाब दिया ({host}, {time})। रजिस्ट्रेशन: {posts}; मौजूदा: {current}; deContact के लिए: {ours}; जाँच में पास: {trusted}',
		alephFound: { one: 'लिए गए रिले: {count}', other: 'लिए गए रिले: {count}' },
		checkFailed: 'हस्ताक्षरों की जाँच नहीं हो सकी: {error}',
		clock: 'इस डिवाइस की घड़ी के हिसाब से सबसे नया रजिस्ट्रेशन {hours} घंटे पुराना है; सिर्फ़ पिछले 24 घंटों के रजिस्ट्रेशन गिने जाते हैं। क्या घड़ी सही है?',
		relay: '{state} ({time})',
		state: {
			unreachable: 'पहुँच से बाहर',
			connected: 'कनेक्ट है',
			reserved: 'जगह रिज़र्व है',
			refused: 'रिज़र्वेशन नामंज़ूर',
			'no-hop': 'कनेक्ट है, पर रिले सेवा नहीं',
			closed: 'डिस्कनेक्ट हो गया'
		}
	},
	// the four places (#110), at the bottom on a phone, a rail on a desktop
	// the business card or the photo, name and details (CardViewSwitch.svelte, lib/card/card-view.js)
	cardView: {
		label: 'ऐसे दिखाएँ',
		card: 'विज़िटिंग कार्ड',
		profile: 'फ़ोटो, नाम और विवरण'
	},
	nav: {
		label: 'मुख्य',
		exchange: 'आदान-प्रदान',
		contacts: 'संपर्क',
		card: 'मेरा विज़िटिंग कार्ड',
		settings: 'सेटिंग',
		// said to a screen reader after My business card, where the dot is (MainNav.svelte)
		unsaved: 'बदलाव अभी सेव नहीं हुए'
	},
	// the checklist of Show my code (#110, readiness.js)
	readiness: {
		title: 'तैयारी',
		book: 'पता पुस्तिका खुली है',
		network: 'नेटवर्क शुरू हो गया',
		relay: 'रिले मिल गया और कनेक्ट है',
		reachable: 'दूसरे फ़ोन की पहुँच में',
		link: 'आमंत्रण लिंक पर हस्ताक्षर हो गए',
		card: 'आपके विज़िटिंग कार्ड में नाम है',
		fillCard: 'मेरा विज़िटिंग कार्ड भरें',
		ready: 'स्कैन के लिए तैयार',
		// the checklist in one line (ReadinessList.svelte): the step under way, how far it is
		count: '{total} में से {n}',
		doing: {
			book: 'पता पुस्तिका खुल रही है…',
			network: 'नेटवर्क शुरू हो रहा है…',
			relay: 'रिले खोजा जा रहा है…',
			reachable: 'दूसरे फ़ोन के लिए पहुँच बन रही है…',
			link: 'आमंत्रण लिंक पर हस्ताक्षर हो रहे हैं…'
		},
		problem: {
			relay: 'अभी कोई रिले नहीं मिला',
			reachable: 'अभी पहुँच में नहीं',
			card: 'आपके विज़िटिंग कार्ड में नाम ज़रूरी है'
		},
		gettingReady: 'आपका कोड तैयार हो रहा है…',
		notReachable:
			'अभी पहुँच में नहीं। कोड अभी स्कैन किया जा सकता है, और आप दोनों के ऑनलाइन होते ही आदान-प्रदान पूरा हो जाएगा (लिंक 24 घंटे चलता है)।',
		state: {
			done: 'पूरा',
			waiting: 'जारी है',
			problem: 'आपका ध्यान चाहिए'
		}
	},
	// circles (#100): which fields of our card a group of contacts sees
	circles: {
		hint: 'हर संपर्क एक सर्कल में हो सकता है, और उसे आपके विज़िटिंग कार्ड के सिर्फ़ वही फ़ील्ड मिलते हैं जो उसका सर्कल दिखाता है। आपका नाम उस पर हमेशा रहता है।',
		newCircle: 'सर्कल {n}',
		nameOf: 'सर्कल {n} का नाम',
		remove: 'सर्कल {name} हटाएँ',
		add: 'सर्कल जोड़ें',
		// removing a circle that has members, or is the one new codes are for
		removeMembers: {
			one: '{name} में {count} संपर्क है। सर्कल हटाने से पहले चुनें कि उसे कहाँ रखना है।',
			other: '{name} में {count} संपर्क हैं। सर्कल हटाने से पहले चुनें कि उन्हें कहाँ रखना है।'
		},
		removeDefault: 'नए कोड {name} के लिए हैं। अब वे यहाँ चुने गए सर्कल के लिए होंगे।',
		moveTo: 'यहाँ ले जाएँ',
		removeConfirm: 'सर्कल हटाएँ',
		matrix: 'हर सर्कल को क्या दिखता है',
		field: 'फ़ील्ड',
		name: 'नाम',
		photo: 'फ़ोटो',
		// the job title goes with the organisation (circles.js cardForCircle)
		organization: 'संगठन और पद',
		shows: '{circle} को दिखता है: {field}',
		defaultCircle: 'नया कोड इस सर्कल के लिए है',
		defaultCircleHelp: 'आपका कोड खोलने वाला हर व्यक्ति इस सर्कल में जुड़ जाता है। शुरुआती स्क्रीन पर कोई और सर्कल चुना जा सकता है, और वह इस डिवाइस पर याद रहता है।',
		// a business card per circle (circles.js businessCard), when there are other business cards
		businessCards: 'हर सर्कल का विज़िटिंग कार्ड',
		businessCardsHelp: 'इसके सदस्यों को यही कार्ड मिलता है, जब तक उनके पेज पर उनके लिए कोई और न चुना गया हो।',
		businessCardFor: '{circle} के लिए विज़िटिंग कार्ड',
		save: 'सर्कल सेव करें',
		// how many changes "Save circles" would save, in the bar that stays in view meanwhile
		unsaved: { one: '{count} बदलाव, अभी सेव नहीं हुआ', other: '{count} बदलाव, अभी सेव नहीं हुए' },
		// the name is always on the card: its row in place of a checkbox
		always: 'हमेशा',
		// a phone: one circle at a time (#110)
		sees: '{name} को दिखता है',
		rename: '{name} का नाम बदलें',
		renameDone: 'हो गया',
		removeShort: 'हटाएँ',
		// the start screen: the circle whoever opens the code joins (Exchange.svelte)
		codeFor: 'कोड किसके लिए है?',
		all: 'सब कुछ',
		codeShowsAll: 'ऊपर का कार्ड दिखाता है कि उन्हें क्या मिलेगा: आपका पूरा विवरण।',
		codeLeavesOut: 'ऊपर का कार्ड दिखाता है कि उन्हें क्या मिलेगा। शामिल नहीं: {fields}।',
		// the request dialog
		codeForHelp: 'उन्हें वही मिलता है जो यह सर्कल दिखाता है। हर सर्कल को क्या दिखता है, यह सेटिंग में है।',
		defaults: {
			family: 'परिवार',
			friends: 'दोस्त',
			acquaintances: 'परिचित',
			business: 'बिज़नेस'
		},
		// a contact's page
		circleOf: 'सर्कल',
		wholeCard: 'कोई सर्कल नहीं: आपका पूरा विज़िटिंग कार्ड',
		narrower: '{name} को जो पहले मिल चुका है, वह उनके पास रहेगा। अब से उन्हें सिर्फ़ वही मिलेगा जो यह सर्कल दिखाता है।',
		narrowerNameless: 'उन्हें जो पहले मिल चुका है, वह उनके पास रहेगा। अब से उन्हें सिर्फ़ वही मिलेगा जो यह सर्कल दिखाता है।',
		// a contact whose circle we no longer have (removed on another device, or our circles unreadable)
		gone: 'ऐसा सर्कल जो अब आपके पास नहीं है: सिर्फ़ आपका नाम'
	},
	// the start screen (#110)
	// My card (MyCard.svelte, #110): the card as others see it; before the first save, why
	card: {
		// the heading of My business card while the form is open
		editing: 'विज़िटिंग कार्ड में बदलाव करें',
		whyWhat: 'यह आपका विज़िटिंग कार्ड है: कोड के आदान-प्रदान पर लोगों को यही मिलता है।',
		whyWho: 'इसे सिर्फ़ वही लोग पढ़ सकते हैं जिनसे आपने आदान-प्रदान किया है। यह हर एक के लिए अलग से सील किया जाता है।',
		whyUpdates: 'कुछ बदलने पर नया वर्शन उन्हें अपने आप मिल जाता है।',
		later: 'बाद में',
		asOthersSeeIt: 'आपके संपर्कों को आपका विज़िटिंग कार्ड ऐसा दिखता है।',
		// another business card made the main one (business-cards.js withMainBusinessCard)
		makeMain: 'इसे मुख्य विज़िटिंग कार्ड बनाएँ',
		makeMainConfirm: 'जिन्हें भी आपका मुख्य विज़िटिंग कार्ड मिलता है और जिनके लिए कोई और कार्ड नहीं चुना गया है, उन्हें अब से “{name}” मिलेगा। आपका मौजूदा मुख्य कार्ड एक और विज़िटिंग कार्ड के रूप में बना रहेगा।',
		makeMainYes: 'मुख्य कार्ड बनाएँ',
		previousMain: 'पिछला मुख्य कार्ड',
		recipients: 'इनके पास भी आपका विज़िटिंग कार्ड है',
		recipientsHelp: 'वे लोग जो आपके संपर्कों में नहीं हैं: आपने उनसे सिर्फ़ अपना विज़िटिंग कार्ड शेयर किया, या संपर्क हटा दिया।',
		recipientNameless: 'बिना नाम का कोई व्यक्ति ({id})',
		edit: 'बदलाव करें',
		// the photo or the initials on My card, a button (MyCard.svelte)
		addPhoto: 'फ़ोटो जोड़ें',
		photoMenu: 'आपकी फ़ोटो: बदलें या हटाएँ',
		changePhoto: 'फ़ोटो बदलें',
		removePhoto: 'फ़ोटो हटाएँ',
		// the entries of a card (#109, CardEntries.svelte): "Phone · Mobile"
		entryLabel: '{kind} · {label}',
		kinds: {
			phone: 'फ़ोन',
			email: 'ईमेल',
			address: 'पता',
			social: 'प्रोफ़ाइल'
		},
		labels: {
			mobile: 'मोबाइल',
			home: 'घर',
			work: 'ऑफ़िस',
			private: 'निजी',
			other: 'अन्य'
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
			website: 'वेबसाइट',
			other: 'अन्य'
		},
		copyAddress: 'पता कॉपी करें',
		// our other business cards on My card (business-cards.js)
		otherCards: 'अन्य विज़िटिंग कार्ड: {names}',
		// the card as a picture (BusinessCard.svelte)
		businessCard: 'विज़िटिंग कार्ड',
		businessCardOf: '{name} का विज़िटिंग कार्ड'
	},
	exchange: {
		ready: 'आदान-प्रदान के लिए तैयार',
		connecting: 'कनेक्ट हो रहा है…',
		notReachable: 'अभी रिले के ज़रिए पहुँच में नहीं',
		fillCard: 'अपना विज़िटिंग कार्ड भरें: इसी से लोगों को आपका नाम मिलता है',
		// not "my card": the navigation's link has that name
		fillCardNow: 'अभी भरें',
		showCode: 'मेरा कोड दिखाएँ',
		// the business cards, one after the other on the start screen (Exchange.svelte)
		cards: 'आपके विज़िटिंग कार्ड',
		previousCard: 'पिछला विज़िटिंग कार्ड',
		nextCard: 'अगला विज़िटिंग कार्ड',
		cardOf: '{name} · {total} में से {n}',
		scan: 'कोड स्कैन करें',
		// the text of a QR code, copied with a tap on it and sent by its owner (contact-address.js)
		paste: 'इसके बजाय कॉपी किया हुआ कोड पेस्ट करें',
		pasteLabel: 'कॉपी किया हुआ कोड',
		pastePlaceholder: 'did:key: या https:// से शुरू होता है',
		pasteHelp: 'यह टेक्स्ट तब मिलता है जब कोई “मेरा कोड दिखाएँ” में QR कोड पर टैप करके उसे आपको भेजे।',
		ask: 'अनुरोध भेजें'
	},
	home: {
		waiting: '{name} के फ़ोन का इंतज़ार है…',
		waitingNameless: 'जिसने आपको आमंत्रित किया, उसके फ़ोन का इंतज़ार है…',
		// the other side: somebody opened our code with a two-way exchange (link-outcomes.js)
		given: '{name} को आपका विज़िटिंग कार्ड मिल गया है। अब उनका कार्ड आपको भेजा जा सकता है।',
		givenNameless: 'आपका विज़िटिंग कार्ड पहुँच गया है। अब सामने वाले का कार्ड आपको भेजा जा सकता है।',
		// a link for a post of ours that still works (#298)
		postLink: 'पोस्ट के लिए आपका लिंक {date} तक चलेगा।',
		withdrawPostLink: 'वापस लें',
		// how many got our card through it, and the answers that wait for our choice (#298)
		postShared: 'इसके ज़रिए शेयर हुआ: {count}',
		postAnswersWaiting: 'आपके फ़ैसले के इंतज़ार में जवाब: {count}',
		postAnswerSwap: '{who} की ओर से विज़िटिंग कार्ड के आदान-प्रदान का अनुरोध आया है।',
		postAnswerOnlyYours: '{who} की ओर से आपके विज़िटिंग कार्ड का अनुरोध आया है।',
		postAnswerShare: '{who} के साथ शेयर करें',
		postAnswerDecline: '{who} का जवाब अस्वीकार करें',
		shareWithAll: 'सबके साथ शेयर करें',
		postAnswerFailed: 'अभी यह नहीं हो सका। जवाब सूची में बना रहेगा: थोड़ी देर में फिर से कोशिश करें।'
	},
	// what became of the code we showed (ExchangeNotices.svelte, link-outcomes.js)
	exchangeDone: {
		given: '{name} के पास आपका विज़िटिंग कार्ड है',
		givenNameless: 'आपका विज़िटिंग कार्ड पहुँच गया',
		complete: '{name} का विज़िटिंग कार्ड आपके संपर्कों में है',
		completeNameless: 'उनका विज़िटिंग कार्ड आपके संपर्कों में है',
		open: 'उनका कार्ड खोलें',
		// somebody we had already opened a code of ours (#263)
		again: '{name} ने आपका आमंत्रण खोला। उनका विज़िटिंग कार्ड पहले से आपके संपर्कों में है।',
		againNameless: 'आपके संपर्कों में से किसी ने आपका आमंत्रण खोला।',
		// a card arrived under a new identity, with the name or an email of a contact we have (#263, duplicates.js)
		twice: '{name} अब आपके संपर्कों में दो बार हैं',
		twiceWhy: 'शायद यह वही व्यक्ति है, नई पहचान के साथ, ऐसे ब्राउज़र से जिसमें उनका कुछ भी नहीं था। उनके कार्ड पर दोनों को मर्ज किया जा सकता है।'
	},
	// the camera that reads a contact's QR code (QrScanner.svelte, <qr-scanner> of
	// @le-space/libp2p-webrtc-qr)
	scanner: {
		label: 'किसी संपर्क का QR कोड स्कैन करें',
		close: 'बंद करें',
		unsupported: 'यह ब्राउज़र कैमरा नहीं खोल सकता। इसके बजाय कॉपी किया हुआ कोड पेस्ट करें।',
		insecure: 'कैमरा सिर्फ़ सुरक्षित पेज (https) पर चल सकता है। इसके बजाय कॉपी किया हुआ कोड पेस्ट करें।',
		denied: 'कैमरे की अनुमति नहीं मिली। एड्रेस बार में अनुमति दें और दोबारा स्कैन करें।',
		noDevice: 'किसी कैमरे ने जवाब नहीं दिया। अगर कोई और ऐप उसे इस्तेमाल कर रहा है, तो पहले उसे बंद करें।',
		starting: 'कैमरा शुरू हो रहा है…',
		looking: 'कोड खोजा जा रहा है… उसे स्थिर रखें और फ़्रेम का लगभग आधा हिस्सा भरें।',
		stillLooking: 'खोज अब भी जारी है… अब तक {attempts} बार कोशिश हुई। थोड़ा पास लाएँ और चमक से बचें।',
		notContact: 'यह deContact का संपर्क या आमंत्रण नहीं है।',
		animated: 'एनिमेटेड कोड: हिस्सा {received} / {total}। इसे स्थिर रखे रहें।',
		animatedUnknown: 'एनिमेटेड कोड। इसे स्थिर रखे रहें।'
	},
	toast: {
		success: 'हो गया',
		warning: 'ध्यान दें',
		error: 'गड़बड़ी',
		close: 'सूचना बंद करें'
	},
	contacts: {
		// a contact's page: their business card, or everything else (ContactPage.svelte)
		// the chips above the list (ContactList.svelte): a circle's contacts only
		circles: { label: 'सर्कल', all: 'सभी', none: 'कोई सर्कल नहीं', edit: 'सर्कल में बदलाव करें' },
		tabs: { label: '{name} का कार्ड और विवरण', card: 'कार्ड', details: 'विवरण', cardHint: 'कार्ड को पूरी स्क्रीन पर देखने के लिए उस पर टैप करें।' },
		search: 'खोजें…',
		searchLabel: 'संपर्क खोजें',
		// the search found nobody (ContactList.svelte); with a circle chosen, a way to all contacts
		noMatch: '“{query}” से मेल खाता कोई संपर्क नहीं है।',
		noMatchInCircle: '{circle} में “{query}” से मेल खाता कोई संपर्क नहीं है।',
		searchAll: 'सभी संपर्कों में खोजें',
		add: 'संपर्क जोड़ें',
		back: 'सभी संपर्क',
		// beside the list on a desktop, before a contact is open (#110)
		choose: 'किसी का विज़िटिंग कार्ड देखने के लिए बाईं ओर से संपर्क चुनें।',
		remove: 'संपर्क हटाएँ',
		empty: 'अभी कोई संपर्क नहीं। “आदान-प्रदान” में अपना कोड दिखाएँ या सामने वाले का कोड स्कैन करें।',
		nameless: 'कोई व्यक्ति, जिसके विज़िटिंग कार्ड पर नाम नहीं है',
		// a contact's page: the card in words, the technical parts collapsed (#110)
		// my notes on a contact (#109): ours alone
		notes: {
			label: 'मेरे नोट',
			hint: 'ये सिर्फ़ आपको दिखते हैं। ये {name} के विज़िटिंग कार्ड का हिस्सा नहीं हैं।',
			hintNameless: 'ये सिर्फ़ आपको दिखते हैं। ये विज़िटिंग कार्ड का हिस्सा नहीं हैं।',
			save: 'नोट सेव करें'
		},
		details: {
			technical: 'तकनीकी विवरण',
			did: 'DID',
			book: 'पता पुस्तिका'
		},
		clearSearch: 'खोज का टेक्स्ट मिटाएँ',
		removeLead: 'यह संपर्क आपकी पता पुस्तिका से हट जाएगा, और उनके अपडेट आप तक नहीं पहुँचेंगे।',
		removeWithdraw: '{name} के पास से मेरा विज़िटिंग कार्ड भी हटाएँ',
		removeWithdrawNameless: 'वहाँ से मेरा विज़िटिंग कार्ड भी हटाएँ',
		removeWithdrawHelp: 'चुनने पर आपके अपडेट उन तक नहीं पहुँचेंगे। न चुनने पर आपका विज़िटिंग कार्ड उनके पास रहेगा, और उनका नाम “मेरा विज़िटिंग कार्ड” में दिखेगा। जो उन्हें पहले मिल चुका है, वह दोनों सूरतों में उनके पास रहेगा।',
		stopSharing: 'शेयर करना बंद करें',
		stopSharingTitle: '{name} के साथ अपना विज़िटिंग कार्ड शेयर करना बंद करें?',
		stopSharingTitleNameless: 'अपना विज़िटिंग कार्ड शेयर करना बंद करें?',
		stopSharingText: 'आपका विज़िटिंग कार्ड उनकी पता पुस्तिका से हट जाएगा, और आपके अपडेट उन तक नहीं पहुँचेंगे। जो उन्हें पहले मिल चुका है, वह उनके पास रहेगा।',
		stopSharingKept: 'संपर्क आपकी पता पुस्तिका में बना रहेगा, और उनके अपडेट आप तक पहुँचते रहेंगे।',
		withheld: '{name} को आपका विज़िटिंग कार्ड नहीं मिलता।',
		withheldNameless: 'इस संपर्क को आपका विज़िटिंग कार्ड नहीं मिलता।',
		withheldHelp: 'फिर से शेयर करने के लिए कोड का आदान-प्रदान एक बार और करें।',
		// which of our business cards they get (ContactBusinessCard.svelte, business-cards.js)
		businessCard: {
			label: 'उन्हें मिलने वाला विज़िटिंग कार्ड',
			help: 'डिफ़ॉल्ट: उनके सर्कल का कार्ड, नहीं तो आपका मुख्य विज़िटिंग कार्ड। उसके कौन-से विवरण उन्हें दिखेंगे, यह अब भी उनका सर्कल तय करता है।',
			// none chosen for them: the one of their circle, else the main one (circles.js businessCardOfContact)
			follow: 'डिफ़ॉल्ट ({name})',
			default: 'आपका मुख्य विज़िटिंग कार्ड',
			gone: 'ऐसा विज़िटिंग कार्ड जो अब आपके पास नहीं है'
		},
		duplicate: '{name} आपके संपर्कों में दो बार हैं।',
		duplicateNameless: 'यह संपर्क यहाँ दो बार है।',
		merge: 'मर्ज करें…',
		invited: 'आमंत्रित',
		// when they changed their card (their clock) and when it reached this device (ContactPage.svelte)
		// a card made from a form link of ours (lib/forms)
		fromForm: 'फ़ॉर्म “{template}” में भरा गया',
		fromFormLink: 'फ़ॉर्म लिंक “{label}” ({template}) से भरा गया',
		// a card a connected app added (lib/apps, `add`)
		fromApp: '{app} ने जोड़ा',
		changedAt: '{time} को बदला गया',
		arrivedAt: '{time} को यहाँ पहुँचा',
		canceled: 'अनुरोध अस्वीकार किया गया',
		itemRange: {
			one: '{total} आइटम में से {min}–{max}',
			other: '{total} आइटम में से {min}–{max}'
		},
		pageRange: {
			one: '{total} पेज में से',
			other: '{total} पेज में से'
		}
	},
	form: {
		photo: 'फ़ोटो',
		choosePhoto: 'फ़ोटो चुनें',
		removePhoto: 'फ़ोटो हटाएँ',
		photoProblem: 'यह इमेज इस्तेमाल नहीं की जा सकी।',
		firstName: 'पहला नाम',
		firstNamePlaceholder: 'पहला नाम लिखें…',
		lastName: 'उपनाम',
		lastNamePlaceholder: 'उपनाम लिखें…',
		organization: 'संगठन (वैकल्पिक)',
		title: 'पद (वैकल्पिक)',
		// the parts of our own card, each behind a tab (ContactForm.svelte)
		tabs: {
			label: 'आपके विज़िटिंग कार्ड के हिस्से',
			details: 'विवरण',
			design: 'डिज़ाइन',
			cards: 'अन्य कार्ड'
		},
		// the bar at the lower edge of the form
		preview: 'प्रीव्यू',
		previewOpen: 'प्रीव्यू पूरी स्क्रीन पर दिखाएँ',
		previewHint: 'आपके संपर्कों को यह ऐसा दिखेगा।',
		unsaved: 'अभी सेव नहीं हुआ',
		discardTitle: 'बदलाव खारिज करें?',
		discardText: 'पिछली बार सेव करने के बाद जो भी बदला गया है, वह मिट जाएगा।',
		discard: 'बदलाव खारिज करें',
		keepEditing: 'बदलाव जारी रखें',
		// the design of a business card (DesignPicker.svelte)
		design: {
			legend: 'डिज़ाइन',
			templates: {
				classic: 'क्लासिक',
				bold: 'बोल्ड',
				minimal: 'सादा',
				// two sides and a melody (card-template/builtins.js EXTRAS)
				'christmas-pyramid': 'क्रिसमस पिरामिड (दो तरफ़, धुन)',
				'christmas-nativity': 'क्रिसमस की चरनी (दो तरफ़, धुन)',
				'christmas-robin': 'क्रिसमस की रॉबिन चिड़िया (दो तरफ़, धुन)',
				'christmas-pipers': 'क्रिसमस के मशकबीन वादक (दो तरफ़, धुन)',
				'christmas-santons': 'क्रिसमस के सांतों (दो तरफ़, धुन)',
				'christmas-kings': 'तीन राजा (दो तरफ़, धुन)',
				'christmas-koliada': 'कोल्यादा: रूसी क्रिसमस (दो तरफ़, धुन)'
			},
			own: 'आपका अपना डिज़ाइन',
			// a design of one's own (card-template/import.js)
			import: 'अपने डिज़ाइन इंपोर्ट करें (SVG)',
			// where designs are, and how one is built: links to the app's repository on GitHub
			where: 'अभी कोई डिज़ाइन नहीं? GitHub पर:',
			whereDesigns: 'इंपोर्ट करने लायक डिज़ाइन',
			whereGuide: 'अपना डिज़ाइन कैसे बनाएँ',
			addPortrait: 'पोर्ट्रेट वर्शन जोड़ें',
			addLandscape: 'लैंडस्केप वर्शन जोड़ें',
			removeOwn: 'अपना डिज़ाइन हटाएँ',
			// "Meine Designs" (#321): all designs of one's own, kept in the address book
			mineUntitled: 'आपका डिज़ाइन {n}',
			added: { one: '{count} डिज़ाइन अब “मेरे डिज़ाइन” में है।', other: '{count} डिज़ाइन अब “मेरे डिज़ाइन” में हैं।' },
			addedNone: 'कोई नया डिज़ाइन नहीं।',
			addedKnown: { one: '{count} पहले से मौजूद था।', other: '{count} पहले से मौजूद थे।' },
			addedFull: { one: '{count} के लिए जगह नहीं बची: “मेरे डिज़ाइन” में {most} ही आ सकते हैं।', other: '{count} के लिए जगह नहीं बची: “मेरे डिज़ाइन” में {most} ही आ सकते हैं।' },
			addedUse: 'इस्तेमाल करने के लिए ऊपर किसी डिज़ाइन पर टैप करें।',
			notDesigns: 'ऐसा कोई डिज़ाइन नहीं जिसे deContact दिखा सके: {problems}।',
			notKept: 'डिज़ाइन सेव नहीं हो सके। क्या आपकी पता पुस्तिका खुली है?',
			removeMine: '“मेरे डिज़ाइन” से हटाएँ',
			removeMineTitle: 'डिज़ाइन हटाएँ?',
			removeMineText: '“{name}” “मेरे डिज़ाइन” से हट जाएगा, आपके दूसरे डिवाइस पर भी। जो विज़िटिंग कार्ड इसे इस्तेमाल करते हैं, उनमें यह तब तक रहेगा जब तक कोई और डिज़ाइन न चुना जाए।',
			removeMineConfirm: 'हटाएँ',
			removed: '“{name}” अब “मेरे डिज़ाइन” में नहीं है।',
			// the Design tab's last entry: the page Designs (#324)
			allDesigns: 'सभी डिज़ाइन: नए खोजें, अपने शेयर करें',
			more: 'फ़ॉन्ट, साउंड और वीडियो',
			// after the tiles: the app's collection, where its seasonal designs are all year (#324)
			moreDesigns: 'और डिज़ाइन',
			problem: 'यह फ़ाइल ऐसा SVG डिज़ाइन नहीं है जिसे deContact दिखा सके।',
			bound: 'आपके डिज़ाइन के {count} टेक्स्ट अब आपका कार्ड दिखाते हैं। नीचे जाँचें कि हर टेक्स्ट क्या दिखाता है।',
			noneBound: 'नीचे चुनें कि आपके डिज़ाइन का हर टेक्स्ट क्या दिखाए।',
			bindings: 'आपके डिज़ाइन का हर टेक्स्ट क्या दिखाता है',
			fixedText: 'तय टेक्स्ट',
			fields: {
				fn: 'नाम',
				phone: 'फ़ोन (पहला)',
				email: 'ईमेल (पहला)',
				address: 'एक पंक्ति में पता'
			},
			landscape: 'लैंडस्केप',
			portrait: 'पोर्ट्रेट',
			turns: 'फ़ोन के साथ घूमता है'
		},
		// the font of a business card (DesignPicker.svelte, lib/fonts)
		font: {
			label: 'फ़ॉन्ट',
			help: 'कार्ड के साथ सिर्फ़ वही अक्षर जाते हैं जो आपके कार्ड पर दिखते हैं।',
			system: 'फ़ोन का अपना फ़ॉन्ट',
			elsewhere: '{family} (किसी और डिवाइस पर जोड़ा गया)',
			add: 'फ़ॉन्ट जोड़ें (TTF या OTF)',
			woff: 'यह WOFF फ़ाइल है: कृपया इस फ़ॉन्ट की TTF या OTF फ़ाइल चुनें।',
			notAFont: 'यह फ़ाइल फ़ॉन्ट नहीं है।',
			problem: 'यह फ़ॉन्ट इस्तेमाल नहीं किया जा सका।',
			licenceTitle: 'क्या आपको यह फ़ॉन्ट एम्बेड करने की अनुमति है?',
			licence: '{family} के जो अक्षर आपके कार्ड पर दिखते हैं, वे आपके कार्ड के साथ हर संपर्क तक जाते हैं। कई फ़ॉन्ट इसकी अनुमति देते हैं, जैसे SIL Open Font License वाले और ज़्यादातर Google Fonts; खरीदे गए कई फ़ॉन्ट नहीं देते।',
			licenceConfirm: 'इसका लाइसेंस मुझे इसे अपने विज़िटिंग कार्ड में एम्बेड करने की अनुमति देता है',
			addFont: 'फ़ॉन्ट जोड़ें'
		},
		// a sound and a film of one's own, by IPFS address (card/media.js, #236)
		media: {
			label: 'साउंड और वीडियो',
			help: 'एक साउंड (MP3, Ogg या M4A, 2 MB तक) और एक वीडियो (MP4 या WebM, 10 MB तक), जो सिर्फ़ किसी के टैप करने पर चलते हैं। ये इस डिवाइस पर रखे जाते हैं और अपने IPFS पते से लाए जाते हैं, किसी वेबसाइट से कभी नहीं: पता जिसके भी पास हो, उसे ये मिल सकते हैं, यानी असल में ये सार्वजनिक हैं। इन्हें रखने वाले रिले के बिना ये तभी चलते हैं जब आपका कोई डिवाइस ऑनलाइन हो।',
			addSound: 'साउंड जोड़ें',
			addFilm: 'वीडियो जोड़ें',
			sound: 'साउंड, {size}',
			film: 'वीडियो, {size}',
			remove: 'हटाएँ',
			notSound: 'यह फ़ाइल ऐसा साउंड नहीं है जिसे ऐप चला सके (MP3, Ogg, M4A)।',
			notFilm: 'यह फ़ाइल ऐसा वीडियो नहीं है जिसे ऐप चला सके (MP4, WebM)।',
			tooLarge: 'यह फ़ाइल {size} से बड़ी है।',
			problem: 'यह फ़ाइल सेव नहीं हो सकी।',
			notReady: 'नेटवर्क अभी शुरू नहीं हुआ है: कृपया थोड़ी देर में फिर से कोशिश करें।'
		},
		// a field in one of the card's other languages (languages.js): "In Arabic"
		inLanguage: '{language} में',
		// an address in another language, folded below the address (EntriesEditor.svelte)
		addressIn: '{language} में पता',
		// a bilingual card (docs/business-card-templates.md, decision 4)
		languages: {
			// the one line the part is folded behind (ContactForm.svelte)
			ask: 'नाम और पद किसी और भाषा या लिपि में भी?',
			legend: 'आपका कार्ड किसी और भाषा या लिपि में',
			help: 'उन संपर्कों के लिए जो कोई और लिपि पढ़ते हैं। हर फ़ील्ड आपको खुद लिखना होता है: deContact कुछ भी अनुवाद नहीं करता। उदाहरण: Wang Wei, प्रोडक्ट मैनेजर, के कार्ड में चीनी जोड़कर 王伟 और 产品经理 लिखा गया है। जिस संपर्क का फ़ोन या ब्राउज़र चीनी पर सेट है, उसे वही वर्शन मिलता है; बाकी सबको ऊपर के फ़ील्ड मिलते हैं। कार्ड पर भाषा कभी भी बदली जा सकती है। खाली छोड़े गए फ़ील्ड की जगह ऊपर वाला दिखता है।',
			default: 'ऊपर के फ़ील्ड की भाषा',
			// under that select: why it is worth choosing
			defaultHelp: 'ताकि यह भाषा पढ़ने वाले संपर्क को ऊपर के फ़ील्ड मिलें, दूसरा वर्शन नहीं।',
			notSet: 'सेट नहीं है',
			another: 'कोई और भाषा',
			add: 'भाषा जोड़ें',
			// folds the part again while no language was added
			fold: 'अभी नहीं',
			remove: '{language} हटाएँ'
		},
		// other business cards: one per company or project (business-cards.js)
		businessCards: {
			help: 'हर कंपनी या प्रोजेक्ट के लिए एक, उसके अपने संगठन, पद, फ़ोटो और काम के संपर्क विवरण के साथ। आपके संपर्कों को ऊपर वाला कार्ड मिलता है, जब तक आप उनके लिए कोई और न चुनें।',
			name: 'इस कार्ड का नाम (सिर्फ़ आपको दिखता है)',
			namePlaceholder: 'जैसे कंपनी का नाम',
			untitled: 'विज़िटिंग कार्ड {n}',
			add: 'विज़िटिंग कार्ड जोड़ें',
			remove: 'यह विज़िटिंग कार्ड हटाएँ',
			// the list of them, and one of them open
			edit: '{name} में बदलाव करें',
			back: 'सभी अन्य विज़िटिंग कार्ड',
			// business cards an earlier version of our card had (card/earlier-business-cards.js)
			earlier: {
				title: 'पहले के विज़िटिंग कार्ड',
				help: 'ये आपके कार्ड में थे, फिर इस या किसी और डिवाइस पर कार्ड इनके बिना सेव हो गया। किसी को वापस लाएँ, फिर “अपडेट करें” से सेव करें।',
				untitled: 'बिना नाम का विज़िटिंग कार्ड',
				savedAt: 'जैसा {date} को सेव हुआ था',
				restore: 'वापस लाएँ',
				full: 'आपके पास {max} अन्य विज़िटिंग कार्ड हैं, इससे ज़्यादा नहीं हो सकते। किसी और को वापस लाने के लिए पहले एक हटाएँ।'
			}
		},
		// the entries of #109: each kind with its entries, "Add …" for more
		kinds: {
			phones: 'फ़ोन',
			emails: 'ईमेल',
			addresses: 'पता',
			social: 'सोशल मीडिया'
		},
		labelOf: {
			phone: 'फ़ोन {n} का लेबल',
			email: 'ईमेल {n} का लेबल',
			address: 'पता {n} का लेबल'
		},
		networkOf: 'प्रोफ़ाइल {n} का नेटवर्क',
		entryOf: {
			phone: 'फ़ोन {n}',
			email: 'ईमेल {n}',
			profile: 'प्रोफ़ाइल {n}'
		},
		removeEntry: {
			phone: 'फ़ोन {n} हटाएँ',
			email: 'ईमेल {n} हटाएँ',
			address: 'पता {n} हटाएँ',
			profile: 'प्रोफ़ाइल {n} हटाएँ'
		},
		more: {
			phone: 'फ़ोन जोड़ें',
			email: 'ईमेल जोड़ें',
			address: 'पता जोड़ें',
			profile: 'प्रोफ़ाइल जोड़ें'
		},
		phonePlaceholder: 'फ़ोन नंबर',
		emailPlaceholder: 'name@example.com',
		// what a handle looks like, as the field's placeholder
		handles: {
			mastodon: '@name@server.example',
			bluesky: 'name.bsky.social',
			telegram: '@name या +91 …',
			whatsapp: '+91 …',
			signal: 'name.01 या +91 …',
			website: 'https://…',
			other: 'वहाँ आपका नाम'
		},
		notALink: 'टेक्स्ट के रूप में दिखेगा: यह {network} का प्रोफ़ाइल नाम नहीं है।',
		tooLong: 'ज़्यादा से ज़्यादा {max} अक्षर।',
		street: 'सड़क',
		streetPlaceholder: 'सड़क लिखें…',
		zipCode: 'पिन कोड',
		zipCodePlaceholder: 'पिन कोड लिखें…',
		city: 'शहर',
		cityPlaceholder: 'शहर लिखें…',
		country: 'देश',
		countryPlaceholder: 'देश चुनें…',
		// a country typed as text before it was chosen from a list (card/countries.js): it stays until one is chosen
		countryAsWritten: 'पहले टेक्स्ट के रूप में लिखा गया था: सूची से देश चुनें, नहीं तो यह ऐसा ही रहेगा।',
		// the list of countries (CountryPicker.svelte), for a screen reader
		countryList: {
			open: 'देशों की सूची खोलें',
			close: 'देशों की सूची बंद करें',
			clear: 'देश हटाएँ',
			cleared: 'देश हटा दिया गया',
			found: { one: '{count} देश मिला', other: '{count} देश मिले' },
			none: 'कोई देश नहीं मिला'
		},
		update: 'अपडेट करें',
		delete: 'मिटाएँ',
		save: 'सेव करें',
		// asked before Delete (#110): a contact of somebody else is removed, one of ours deleted
		removeTitle: '{name} को हटाएँ?',
		removeTitleNameless: 'यह संपर्क हटाएँ?',
		removeText: 'उन्हें आपके अपडेट मिलने बंद हो जाएँगे, और आपका विज़िटिंग कार्ड उनकी पता पुस्तिका से हट जाएगा।',
		remove: 'हटाएँ',
		deleteTitle: '{name} को मिटाएँ?',
		deleteTitleNameless: 'यह विज़िटिंग कार्ड मिटाएँ?',
		deleteText: 'यह विज़िटिंग कार्ड आपकी पता पुस्तिका से हट जाएगा।'
	},
	// a form link (lib/forms, docs/form-links.md): the page whoever opens it sees, and Settings → Form links
	formLink: {
		invalid: {
			title: 'यह लिंक अधूरा है',
			text: 'लिंक का कुछ हिस्सा गायब है। जिसने इसे भेजा है, उससे पूरा लिंक माँगें।'
		},
		waiting: 'फ़ॉर्म खोजा जा रहा है…',
		waitingWhy: 'फ़ॉर्म नेटवर्क के ज़रिए उसी से आता है जिसने लिंक भेजा है। इसमें थोड़ा समय लग सकता है।',
		kept: 'यहाँ भरी गई जानकारी {name} की पता पुस्तिका में रखी जाती है, और कहीं नहीं। इसका कुछ भी इस ब्राउज़र में नहीं रहता।',
		sending: 'भेजा जा रहा है…',
		failed: 'आपका विवरण भेजा नहीं जा सका। कनेक्शन जाँचें और फिर से कोशिश करें।',
		optional: '(वैकल्पिक)',
		sent: { title: 'धन्यवाद', text: '{name} को आपका विवरण मिल जाएगा।' },
		used: { title: 'यह लिंक पहले ही इस्तेमाल हो चुका है', text: 'हर लिंक एक ही बार चलता है। {name} से नया लिंक माँगें।' },
		cancelled: { title: 'यह लिंक रद्द कर दिया गया है', text: '{name} ने इसे रद्द कर दिया। नया लिंक माँगें।' },
		expired: { title: 'इस लिंक की समय-सीमा खत्म हो गई है', text: '{name} से नया लिंक माँगें।' },
		broken: {
			title: 'यह फ़ॉर्म दिखाया नहीं जा सकता',
			text: 'इसका टेम्पलेट जाँच में सही नहीं निकला। {name} से नया लिंक माँगें।'
		},
		// deContact's own template (lib/forms/neutral-template.js): a new text there makes a new template
		template: {
			name: 'पता',
			title: 'आपका संपर्क विवरण',
			intro: '{inviter} ने आपका संपर्क विवरण माँगा है।',
			button: 'सेव करें'
		},
		// the fields a template may ask for (extensions/contacts.md of UCEP)
		field: {
			name: 'नाम',
			givenName: 'पहला नाम',
			familyName: 'उपनाम',
			organization: 'संगठन',
			title: 'पद',
			street: 'सड़क और मकान नंबर',
			postalCode: 'पिन कोड',
			city: 'शहर',
			region: 'राज्य या क्षेत्र',
			country: 'देश',
			email: 'ईमेल',
			phone: 'फ़ोन'
		},
		// a value that does not fit the template, by the rule it breaks (lib/forms/form-template.js)
		problem: {
			'value-required': 'कृपया इसे भरें।',
			'value-too-long': 'यह बहुत लंबा है।',
			'value-not-an-email': 'यह ईमेल पता नहीं है।',
			'value-not-a-country': 'सूची से कोई देश चुनें।',
			'value-pattern-mismatch': 'यह माँगे गए रूप में नहीं है।',
			'value-control-character': 'इसमें ऐसे अक्षर हैं जो रखे नहीं जा सकते।',
			'value-not-asked': 'यह नहीं माँगा गया था।',
			'wrong-type': 'इसे रखा नहीं जा सकता।'
		},
		// a connected app asks for a link from a template not added yet (TemplateQuestion.svelte)
		question: {
			title: '{app} एक फ़ॉर्म टेम्पलेट इस्तेमाल करना चाहता है',
			anApp: 'एक ऐप',
			text: 'यह टेम्पलेट “{name}” से बने फ़ॉर्म लिंक माँग रहा है। फ़ॉर्म में यह पूछा जाता है:',
			hint: 'इसे जोड़ें, तो ऐप इससे लिंक बना सकेगा। इसे सेटिंग → फ़ॉर्म लिंक में कभी भी हटाया जा सकता है।',
			add: 'टेम्पलेट जोड़ें',
			decline: 'अस्वीकार करें'
		},
		settings: {
			intro: 'फ़ॉर्म लिंक किसी ऐसे व्यक्ति से उसका संपर्क विवरण माँगता है जो deContact इस्तेमाल नहीं करता। वहाँ भरी गई जानकारी आपकी पता पुस्तिका में एक संपर्क बन जाती है। टेम्पलेट बताता है कि फ़ॉर्म में कौन-से फ़ील्ड पूछे जाते हैं और वह कैसा दिखता है। हर लिंक एक बार चलता है, 14 दिन तक।',
			notSecured: 'पहले अपनी पता पुस्तिका को पासकी से सुरक्षित करें। उसके बाद फ़ॉर्म लिंक बनाए जा सकते हैं।',
			templates: 'टेम्पलेट',
			builtin: 'deContact',
			noTemplates: 'अभी कोई टेम्पलेट नहीं।',
			makeLink: 'लिंक बनाएँ',
			preview: 'फ़ॉर्म दिखाएँ',
			hidePreview: 'फ़ॉर्म छिपाएँ',
			remove: 'हटाएँ',
			link: 'एक व्यक्ति के लिए लिंक',
			copy: 'लिंक कॉपी करें',
			copied: 'कॉपी हो गया',
			cid: 'CID से टेम्पलेट जोड़ें',
			cidHelp: 'टेम्पलेट एक छोटी सार्वजनिक फ़ाइल है। इसका CID आपको इसे बनाने वाले से मिलता है।',
			add: 'जोड़ें',
			addFile: 'फ़ाइल से जोड़ें',
			unreachable: 'अभी किसी पीयर के पास यह टेम्पलेट नहीं है। बाद में फिर से कोशिश करें, या इसे फ़ाइल से जोड़ें।',
			notACid: 'यह किसी फ़ॉर्म टेम्पलेट का CID नहीं है।',
			refused: 'यह ऐसा फ़ॉर्म टेम्पलेट नहीं है जिसे deContact इस्तेमाल कर सके ({rule})।',
			addFailed: 'टेम्पलेट जोड़ा नहीं जा सका।',
			links: 'लिंक',
			noLinks: 'अभी कोई लिंक नहीं।',
			byApp: '{app} ने बनाया',
			openUntil: '{date} तक खुला है',
			used: '{date} को इस्तेमाल हुआ',
			cancelled: 'रद्द किया गया',
			expired: 'समय-सीमा खत्म',
			cancel: 'लिंक रद्द करें'
		}
	},
	qr: {
		heading: 'अपना संपर्क शेयर करें',
		// what the code gives, chosen on the start screen: the business card and the circle
		cardFor: '{card} · {circle} के लिए',
		cardForAll: '{card} · सब कुछ',
		change: 'बदलें',
		scan: 'सामने वाले को अपने कैमरे से यह कोड स्कैन करने दें।',
		scanAsk: 'सामने वाले को अपने ऐप में “कोड स्कैन करें” से यह कोड स्कैन करने दें।',
		// a link for a post (#298): shared with many, e.g. on social media
		scanPost: 'यह लिंक किसी पोस्ट में शेयर करें, या लोगों को कोड स्कैन करने दें।',
		// the card waits on the relay, sealed to the code, for whoever opens it (#163)
		summaryBoth:
			'यह कोड जिसके भी पास हो, उसके लिए यह विज़िटिंग कार्ड 24 घंटे तक खुला रहता है, तब भी जब आपका फ़ोन ऑफ़लाइन हो। पहला व्यक्ति आपको अपना कार्ड तुरंत भेज सकता है; उसके बाद हर किसी के लिए आपसे पूछा जाता है।',
		summaryNow: 'यह कोड जिसके भी पास हो, उसके लिए यह विज़िटिंग कार्ड 24 घंटे तक खुला रहता है, तब भी जब आपका फ़ोन ऑफ़लाइन हो।',
		summaryPost:
			'यह लिंक जिसके भी पास हो, उसके लिए यह विज़िटिंग कार्ड {date} तक खुला रहता है, तब भी जब आपका फ़ोन ऑफ़लाइन हो। आपकी मर्ज़ी के बिना कोई आपका संपर्क नहीं बनता: जो भी आपको अपना कार्ड भेजे, उस पर फ़ैसला आपका होता है। यह डायलॉग दोबारा खोलने पर वही लिंक दिखता है।',
		summaryAsk:
			'यह कोड सिर्फ़ deContact स्कैन कर सकता है: सामने से आपको एक अनुरोध आता है, और अपना संपर्क विवरण शेयर करना है या नहीं, यह फ़ैसला आपका होता है।',
		copyLink: 'लिंक कॉपी करने के लिए कोड पर टैप करें',
		copyLinkHint: 'एक ही कमरे में नहीं हैं? लिंक कॉपी करने के लिए कोड पर टैप करें, और उसे मैसेंजर या ईमेल से भेजें।',
		// the link and the card as a picture, through the phone's share sheet (#213)
		shareLink: 'लिंक शेयर करने के लिए कोड पर टैप करें',
		shareLinkHint:
			'एक ही कमरे में नहीं हैं? कोड पर टैप करके लिंक को अपने कार्ड की तस्वीर के साथ मैसेंजर, ईमेल या सोशल मीडिया से भेजें। लिंक कॉपी भी हो जाता है।',
		// on a computer, under the code: the link and the card as a picture, through the share sheet
		sharePicture: 'कार्ड की तस्वीर के साथ शेयर करें',
		// the words sent with the link through the share sheet (QRCodeModal.svelte)
		shareMine: 'यह रहा मेरा विज़िटिंग कार्ड ({name})। देखने के लिए लिंक खोलें।',
		shareMineNameless: 'यह रहा मेरा विज़िटिंग कार्ड। देखने के लिए लिंक खोलें।',
		shareBack: 'चाहें तो अपना कार्ड मुझे वापस भेजें।',
		// the share sheet did not open for the link with the card's picture: said under the code
		shareFailedCopied: 'शेयर शीट नहीं खुली। लिंक कॉपी हो गया है: उसे अपने मैसेंजर में पेस्ट करें। वह आपके कार्ड की तस्वीर के बिना जाएगा।',
		shareFailed: 'शेयर शीट नहीं खुली, और लिंक कॉपी नहीं हो सका। सामने वाले को कोड स्कैन करने दें।',
		copyAddress: 'कोड को टेक्स्ट के रूप में कॉपी करने के लिए उस पर टैप करें, जैसे किसी मैसेंजर के लिए',
		mode: 'आपका संपर्क विवरण',
		shareNow: 'तुरंत शेयर करें',
		letThemAsk: 'पहले उन्हें पूछने दें',
		forPost: 'पोस्ट के लिए, कई लोगों को',
		postFor: 'लिंक इतने समय चलेगा',
		postWeek: 'एक हफ़्ता',
		postMonth: 'एक महीना',
		twoWay: 'उनका संपर्क विवरण भी माँगें',
		twoWayHelp: 'अपना भेजना या न भेजना उनका फ़ैसला है।',
		// the options, folded into one line that says what is chosen
		options: 'विकल्प',
		optionsNow: 'तुरंत शेयर करें',
		optionsAsk: 'पहले उन्हें पूछने दें',
		optionsPost: 'पोस्ट के लिए, {duration}',
		optionsTwoWay: 'दोनों तरफ़ से'
	},
	// the request dialog (AddressModal.svelte): somebody asks for our card
	request: {
		label: 'संपर्क अनुरोध',
		wants: '{who} ने आपका संपर्क विवरण माँगा है।',
		wantsBack: '{who} ने आपके साथ अपना विज़िटिंग कार्ड शेयर किया है और आपका कार्ड माँगा है।',
		what: 'शेयर करने पर उन्हें आपका विज़िटिंग कार्ड मिलेगा, और आगे उसका हर बदलाव अपने आप।',
		whatBack: 'उनका विज़िटिंग कार्ड आपकी पता पुस्तिका में है। अपना शेयर करने पर वह उन्हें मिलेगा, और आगे उसका हर बदलाव अपने आप।',
		nameAndCity: '{name} ({city})',
		nameless: 'कोई व्यक्ति, जिसके विज़िटिंग कार्ड पर नाम नहीं है',
		shareAndAsk: 'शेयर करें और उनका माँगें',
		onlyShare: 'सिर्फ़ मेरा शेयर करें',
		shareMine: 'मेरा शेयर करें',
		// a request with a code of ours whose choice is known (AddressModal.svelte askedBack)
		share: 'शेयर करें',
		codeAskedBack: 'आपके कोड ने उनका कार्ड भी माँगा था: शेयर करने पर उनका विज़िटिंग कार्ड आपको भेजा जा सकता है।',
		codeOnlyMine: 'आपका कोड सिर्फ़ आपका कार्ड शेयर करता है: उन्हें आपका विज़िटिंग कार्ड मिलता है, और उनसे उनका नहीं माँगा जाता।',
		decline: 'अस्वीकार करें',
		details: 'विवरण',
		asked: '{value} को माँगा गया',
		sealed: 'इस अनुरोध पर उनकी पता पुस्तिका के हस्ताक्षर हैं, और यह सिर्फ़ आपके पढ़ने के लिए है।',
		usedBefore: 'आपका आमंत्रण लिंक पहले ही इस्तेमाल हो चुका है',
		usedBy: '{name} द्वारा: शायद वही व्यक्ति, किसी और ब्राउज़र या टैब में।',
		usedByOther: '{name} द्वारा। यह अनुरोध किसी और का है, जिसके पास यह लिंक है।',
		usedByNameless: 'किसी और ब्राउज़र या टैब में, जहाँ से आपको कोई विज़िटिंग कार्ड नहीं भेजा गया।',
		merge: '{name} के साथ मर्ज करें',
		mergeNameless: 'दूसरा ब्राउज़र हटाएँ',
		mergeHelp: 'आपके नोट और सर्कल इस अनुरोध में आ जाते हैं, और पुरानी एंट्री हट जाती है। अगर दोनों इस्तेमाल में हैं, तो पुरानी वाली को आपसे अपडेट मिलने बंद हो जाएँगे।',
		circle: 'सर्कल'
	},
	onboarding: {
		shared: 'आपके साथ संपर्क विवरण शेयर किया गया है',
		added: '{name} को आपकी पता पुस्तिका में जोड़ दिया गया',
		email: 'ईमेल',
		emailPlaceholder: 'ईमेल लिखें…',
		firstName: 'पहला नाम',
		firstNamePlaceholder: 'पहला नाम लिखें…',
		lastName: 'उपनाम',
		lastNamePlaceholder: 'उपनाम लिखें…',
		street: 'सड़क',
		streetPlaceholder: 'सड़क लिखें…',
		zipCode: 'पिन कोड',
		zipCodePlaceholder: 'पिन कोड लिखें…',
		city: 'शहर',
		cityPlaceholder: 'शहर लिखें…',
		country: 'देश',
		countryPlaceholder: 'देश चुनें…',
		phone: 'फ़ोन',
		phonePlaceholder: 'फ़ोन नंबर',
		saveAndShare: 'सेव करें और {name} के साथ शेयर करें',
		saveAndShareNameless: 'सेव करें और शेयर करें',
		// until the inviter's card is here: their name is not known yet, and the DID is no name (#110)
		onTheWay: 'किसी ने आपको विज़िटिंग कार्ड भेजा है। वह आ रहा है…',
		// under the card that arrived: who sent it, and the ways on from here
		sent: '{name} ने आपको यह विज़िटिंग कार्ड भेजा है।',
		sentNameless: 'यह विज़िटिंग कार्ड आपको भेजा गया है।',
		giveBack: 'अपना संपर्क विवरण वापस भेजें',
		// a link of somebody whose card was here before it was opened (#263, OnBoarding.svelte)
		known: {
			title: '{name} पहले से आपके संपर्कों में हैं',
			shared: '{name} के पास भी आपका विज़िटिंग कार्ड है। दोनों कार्ड अपने आप अपडेट रहते हैं।',
			mayGive: 'अगर {name} के पास अभी आपका विज़िटिंग कार्ड नहीं है, तो उसे अभी भेजा जा सकता है।',
			open: '{name} का कार्ड खोलें'
		},
		// above the form's first step, where no address book is kept (#263): the way back to one
		usedBefore: 'पहले deContact इस्तेमाल किया है? अपनी पासकी से साइन इन करें: आपके संपर्क वहीं हैं, और कुछ भी दोबारा भरना नहीं पड़ेगा।',
		keep: 'मेरे संपर्कों में सेव करें',
		what: {
			ask: 'यह क्या है?',
			title: 'विज़िटिंग कार्ड, जो अपने आप अपडेट रहता है',
			card: 'यह {name} का डिजिटल विज़िटिंग कार्ड है। अब यह इस ब्राउज़र में आपकी पता पुस्तिका में है: न कोई खाता, न कोई सर्वर जो आपके संपर्कों का मालिक हो।',
			cardNameless: 'यह एक डिजिटल विज़िटिंग कार्ड है। अब यह इस ब्राउज़र में आपकी पता पुस्तिका में है: न कोई खाता, न कोई सर्वर जो आपके संपर्कों का मालिक हो।',
			updates: 'कार्ड में कुछ बदलने पर वह यहाँ अपने आप अपडेट हो जाता है।',
			back: 'अपना संपर्क विवरण वापस भेजने पर वह सिर्फ़ {name} को मिलता है, और आपका कार्ड वहाँ भी अपने आप अपडेट रहता है।',
			backNameless: 'अपना संपर्क विवरण वापस भेजने पर वह सिर्फ़ उसी को मिलता है जिसने आपको यह कार्ड भेजा है, और आपका कार्ड वहाँ भी अपने आप अपडेट रहता है।',
			close: 'ठीक है'
		},
		// under "on its way": how far the request got, so that a long wait says why (#86)
		net: {
			connecting: 'नेटवर्क से कनेक्ट हो रहा है…',
			noRelay: 'रिले खोजा जा रहा है…',
			asking: { one: '{count} रिले से कनेक्ट है। दूसरे फ़ोन से पूछा जा रहा है…', other: '{count} रिले से कनेक्ट है। दूसरे फ़ोन से पूछा जा रहा है…' },
			delivered: 'दूसरे फ़ोन को अनुरोध मिल गया। उसका कार्ड रिले के ज़रिए आ रहा है…',
			// a link that expired or lost a part: the inviter answers the request themselves
			asked: 'दूसरे फ़ोन को अनुरोध मिल गया। जिसने आपको आमंत्रित किया, उससे पूछा जा रहा है कि आपको उनका विज़िटिंग कार्ड मिले या नहीं।',
			noAnswerAsked: {
				one: 'दूसरा फ़ोन अभी जवाब नहीं दे रहा ({count} बार पूछा गया)। उस पर deContact खुला होना चाहिए।',
				other: 'दूसरा फ़ोन अभी जवाब नहीं दे रहा ({count} बार पूछा गया)। उस पर deContact खुला होना चाहिए।'
			},
			noAnswer: {
				one: 'दूसरा फ़ोन अभी जवाब नहीं दे रहा ({count} बार पूछा गया)। क्या उस पर deContact खुला है, और स्क्रीन पर QR कोड है?',
				other: 'दूसरा फ़ोन अभी जवाब नहीं दे रहा ({count} बार पूछा गया)। क्या उस पर deContact खुला है, और स्क्रीन पर QR कोड है?'
			}
		},
		// the step it is at, in one line (CardArriving.svelte): words that need no relay; the steps open on a tap
		now: {
			identity: 'एक पल…',
			node: 'कनेक्ट हो रहा है…',
			relay: 'कनेक्ट हो रहा है…',
			request: 'विज़िटिंग कार्ड माँगा जा रहा है…',
			card: 'विज़िटिंग कार्ड आ रहा है…',
			asked: 'जवाब का इंतज़ार है…'
		},
		// a link that expired, or lost a part on its way: said instead of "on its way" (onboarding-steps.js)
		link: {
			expired: {
				title: 'इस आमंत्रण लिंक की समय-सीमा खत्म हो गई है',
				text: 'आमंत्रण लिंक {hours} घंटे चलता है। जिसने आपको आमंत्रित किया, उससे अब पूछा जा रहा है कि आपको उनका विज़िटिंग कार्ड फिर भी मिले या नहीं: यह तभी हो सकता है जब उनके यहाँ deContact खुला हो। अगर कुछ न आए, तो उनसे नया लिंक माँगें।',
				step: 'आमंत्रण लिंक की समय-सीमा खत्म हो गई है'
			},
			invalid: {
				title: 'यह आमंत्रण लिंक अधूरा है',
				text: 'लिंक का कोई हिस्सा गायब है या बदल गया है, जैसा कॉपी करने या आगे भेजने पर हो सकता है। जिसने आपको आमंत्रित किया, उससे अब पूछा जा रहा है कि आपको उनका विज़िटिंग कार्ड फिर भी मिले या नहीं: यह तभी हो सकता है जब उनके यहाँ deContact खुला हो। अगर कुछ न आए, तो उनसे लिंक दोबारा माँगें।',
				step: 'आमंत्रण लिंक अधूरा है'
			}
		},
		// the person's own card, in steps (OnBoarding.svelte)
		wizard: {
			steps: 'आपके कार्ड के चरण',
			next: 'आगे',
			back: 'वापस',
			enough: 'इतना काफ़ी है: सेव करें',
			meanwhile: 'इसमें थोड़ा समय लग सकता है। तब तक चाहें तो अपना कार्ड भर लें।',
			fillMine: 'मेरा कार्ड भरें',
			name: { short: 'नाम', title: 'आप कौन हैं?', lead: 'सब कुछ आपकी मर्ज़ी पर है: एक नाम या ईमेल काफ़ी है।' },
			contact: { short: 'संपर्क', title: 'आपसे संपर्क कैसे किया जाए?', lead: 'फ़ोन, मैसेंजर या प्रोफ़ाइल, जो चाहें।' },
			address: { short: 'पता', title: 'साथ में पता भी?', lead: 'जैसे आपके काम का पता। चाहें तो इसे छोड़ दें।' },
			save: {
				short: 'पूरा करें',
				lead: 'उन्हें यही मिलेगा। इसे कभी भी बदला जा सकता है, और बदलाव अपने आप पहुँच जाता है।',
				nothingYet: 'आपके कार्ड पर अभी कुछ नहीं है: एक नाम, ईमेल, फ़ोन या प्रोफ़ाइल से वह कार्ड बन जाता है।'
			}
		},
		// the steps the inviter's card takes, and where it waits after 20 s without one (onboarding-steps.js)
		stall: {
			title: 'विज़िटिंग कार्ड के पहुँचने के चरण',
			link: 'आमंत्रण लिंक मान्य है',
			identity: 'इस डिवाइस पर पता पुस्तिका',
			node: 'यह डिवाइस नेटवर्क से जुड़ता है',
			relay: 'रिले तक पहुँच बनती है',
			request: 'दूसरे फ़ोन को अनुरोध मिलता है',
			card: 'विज़िटिंग कार्ड पहुँचता है',
			since: '({time} से)',
			hint: {
				identity: 'अगर यह यहीं रुका रहे: पेज रीलोड करें, या लिंक को किसी और ऐप के अंदर के बजाय सीधे Safari या Chrome में खोलें।',
				node: 'अगर यह यहीं रुका रहे: पेज रीलोड करें, या लिंक को किसी और ऐप के अंदर के बजाय सीधे Safari या Chrome में खोलें।',
				relay: 'रिले तक किसी वेबसाइट की तरह, पोर्ट 443 से पहुँचा जाता है। अगर कोई जवाब न दे, तो दूसरा नेटवर्क आज़माएँ: मोबाइल डेटा की जगह वाई-फ़ाई, या इसका उल्टा। iPhone पर Private Relay या “Limit IP Address Tracking” रुकावट बन सकते हैं।',
				request: 'अनुरोध रिले के ज़रिए दूसरे फ़ोन तक जाता है। वहाँ deContact खुला होना चाहिए, और स्क्रीन पर QR कोड दिख रहा हो।',
				card: 'दूसरे फ़ोन को अनुरोध मिल गया है और वह अपना विज़िटिंग कार्ड लिख रहा है। अगर यह यहीं रुका रहे: कार्ड पूरा पहुँचने तक वहाँ deContact खुला रहना चाहिए।'
			}
		},
		inviter: 'आपको आमंत्रित करने वाला व्यक्ति',
		saving: 'आपका विज़िटिंग कार्ड सेव हो रहा है…',
		savingAndSharing: 'आपका विज़िटिंग कार्ड सेव करके भेजा जा रहा है…',
		saveOnly: 'सिर्फ़ सेव करें',
		save: 'सेव करें',
		problem: 'आपका विज़िटिंग कार्ड सेव नहीं हो सका। कृपया फिर से कोशिश करें।',
		// the link opened again after the person chose (OnBoarding.svelte): no form, what was done
		again: {
			title: 'आपने यह आमंत्रण पहले ही स्वीकार कर लिया है',
			shared: '{name} के पास आपका विज़िटिंग कार्ड है।',
			sharing: 'दूसरे फ़ोन के जवाब देते ही आपका विज़िटिंग कार्ड {name} को चला जाएगा।',
			only: 'आपने अपना विज़िटिंग कार्ड शेयर किए बिना सेव किया है: वह {name} के पास नहीं है।',
			saved: 'आपका विज़िटिंग कार्ड सेव हो गया है।',
			contacts: 'मेरे संपर्कों पर जाएँ',
			change: '{name} को क्या मिले, यह बदलें'
		},
		// the link taken under another identity, or by somebody it was passed on to (OnBoarding.svelte)
		taken: {
			title: 'यह आमंत्रण पहले ही स्वीकार किया जा चुका है',
			you: 'क्या वह आपने किया था? तब {name} के पास आपका विज़िटिंग कार्ड है। आपकी पता पुस्तिका वहीं है जहाँ आपने इसे स्वीकार किया था: आपके फ़ोन के ब्राउज़र में, या होम स्क्रीन वाले ऐप में। उसे वहाँ खोलें, या अपनी पासकी से साइन इन करें।',
			youNameless: 'क्या वह आपने किया था? तब आपका विज़िटिंग कार्ड पहले ही भेजा जा चुका है। आपकी पता पुस्तिका वहीं है जहाँ आपने इसे स्वीकार किया था: आपके फ़ोन के ब्राउज़र में, या होम स्क्रीन वाले ऐप में। उसे वहाँ खोलें, या अपनी पासकी से साइन इन करें।',
			again: 'क्या वह अब वहाँ नहीं है, या वह किसी और ने किया था? तब यहाँ जारी रखें: {name} से पूछा जाएगा कि शेयर करना है या नहीं।',
			againNameless: 'क्या वह अब वहाँ नहीं है, या वह किसी और ने किया था? तब यहाँ जारी रखें: जिसने आपको आमंत्रित किया, उससे पूछा जाएगा कि शेयर करना है या नहीं।',
			continue: 'यहाँ जारी रखें'
		},
		// a link for a post that its inviter withdrew (#298)
		withdrawn: {
			title: 'यह लिंक वापस ले लिया गया है',
			text: '{name} ने यह लिंक वापस ले लिया है। {name} से नया लिंक माँगें।',
			textNameless: 'जिसने यह लिंक शेयर किया था, उसने इसे वापस ले लिया है। उनसे नया लिंक माँगें।'
		}
	},
	// the terms of use, the privacy policy and the imprint (lib/legal/, LegalPage.svelte, AcceptTerms.svelte)
	legal: {
		back: 'वापस',
		updated: 'अंतिम अपडेट: {date}',
		others: 'अन्य कानूनी दस्तावेज़',
		terms: 'उपयोग की शर्तें',
		privacy: 'गोपनीयता',
		imprint: 'प्रकाशक की जानकारी',
		// the checkbox before an address book starts; the privacy policy is linked, not agreed to
		accept: { before: 'मुझे स्वीकार हैं: ', after: '।', privacyBefore: 'deContact डेटा के साथ क्या करता है: ', privacyAfter: '।' }
	},
	// how anybody checks that this is the published app (VerifyNote.svelte)
	verify: {
		title: 'क्या यह असली ऐप है? ख़ुद जाँचें।',
		text: 'इस ऐप का कोड सार्वजनिक है। आप ख़ुद जाँच सकते हैं कि यह साइट ठीक वही देती है जो इस कोड से प्रकाशित हुआ था, कुछ ही चरणों में, जिन्हें कोई भी दोहरा सकता है।',
		link: 'जाँचने का तरीका',
		forged:
			'बेहतर है कि GitHub पर गाइड ख़ुद खोलें ({repository}): नकली ऐप यहाँ से कहीं भी लिंक कर सकता है।'
	},
	gate: {
		title: 'आपकी पता पुस्तिका, जो अपने आप अपडेट रहती है',
		// the start screen says what deContact is, what it is good for, and why it asks for a
		// passkey (#110); the examples are behind "Why is this useful?"
		tagline: 'अपने आप अपडेट · लोकल · पीयर-टू-पीयर',
		lead: 'विज़िटिंग कार्ड का आदान-प्रदान QR कोड से होता है, और आपके संपर्कों को हर बदलाव अपने आप मिल जाता है।',
		useful: 'ताकि घर या नौकरी बदलने के बाद भी वे आप तक पहुँच सकें।',
		// the four whose address books people know; what the sentence does not say about them is in
		// docs/threat-model.md ("Not stored with Google, Apple, Microsoft or Meta")
		private:
			'आपका संपर्क विवरण Google, Apple, Microsoft या Meta के पास नहीं रहता। वह एंड-टू-एंड एन्क्रिप्टेड है: उसे सिर्फ़ आप और आपके संपर्क पढ़ सकते हैं।',
		why: 'पासकी आपकी पता पुस्तिका खोलती है: न खाता, न पासवर्ड।',
		usefulTitle: 'यह किस काम का है?',
		usefulText:
			'कॉन्फ़्रेंस, ट्रेनिंग, यूनिवर्सिटी या काम पर मिले लोगों से संपर्क आसानी से छूट जाता है: बाद में घर बदल जाता है, नौकरी, फ़ोन नंबर या ईमेल पता बदल जाता है, या कोई सोशल नेटवर्क छूट जाता है। deContact से उन्हें आपका नया विवरण अपने आप मिल जाता है, और आपको उनका।',
		otherWays: 'खोलने के और तरीके',
		legacySeedRemoved:
			'deContact अब आपकी पहचान पासकी से खोलता है। इस ब्राउज़र में रखा सीड फ़्रेज़ हटा दिया गया है; उसका DID और उसकी पता पुस्तिका आगे नहीं लाई गई।',
		unsupported: 'यह ब्राउज़र पासकी इस्तेमाल नहीं कर सकता।',
		askNewTitle: 'इस पासकी से खुलने वाली कोई पता पुस्तिका हमें नहीं मिली',
		askNewText:
			'अगर आपने अपनी deContact पता पुस्तिका इसी पासकी से इसी स्क्रीन पर बनाई थी, तो जारी रखें: वही पहचान और वही पता पुस्तिका नेटवर्क से वापस आ जाएगी। अगर आपने आमंत्रण लिंक के बाद इससे किसी पता पुस्तिका को सुरक्षित किया था, तो जारी न रखें, क्योंकि उससे एक नई, खाली पता पुस्तिका शुरू हो जाती है: हो सकता है उसका वॉल्ट रिकॉर्ड अभी नेटवर्क तक न पहुँचा हो, इसलिए थोड़ी देर में फिर से देखें। नहीं तो रद्द करें, और डिवाइस लिंक खोलें, वॉल्ट फ़ाइल इंपोर्ट करें या अपने रिकवरी शब्द इस्तेमाल करें।',
		continueWithPasskey: 'इसी पासकी से जारी रखें',
		lookAgain: 'फिर से देखें',
		installedHint:
			'deContact यहाँ खाली शुरू होता है: होम स्क्रीन वाला ऐप Safari का कुछ भी नहीं रखता। उस पासकी से साइन इन करें जिससे आपने अपनी पता पुस्तिका सुरक्षित की थी, यानी जो सबसे आखिर में बनाई थी, और आपकी पता पुस्तिका नेटवर्क से वापस आ जाएगी।',
		// installed before the address book was secured: there is no passkey to sign in with yet
		installedNotSecured:
			'अभी सुरक्षित नहीं की? Safari में वापस जाएँ, जहाँ आपकी पता पुस्तिका अब भी खुली है, वहाँ उसे पासकी से सुरक्षित करें, और फिर यह ऐप दोबारा खोलें।',
		onboardingHint: 'अपनी पता पुस्तिका खोलने के लिए पासकी बनाएँ, फिर संपर्क विवरण आ जाएगा।',
		handedOver:
			'किसी और डिवाइस का वॉल्ट यहाँ मौजूद है: उसे उसकी किसी पासकी से या रिकवरी शब्दों से खोलें।',
		unlock: 'पासकी से अनलॉक करें',
		anotherPasskey: 'कोई और पासकी इस्तेमाल करें',
		// a passkey of a former passkey domain, or of this address only (passkey-domains.js)
		olderPasskey: '{domain} की पासकी इस्तेमाल करें',
		passkeyName: 'नई पासकी का नाम (वैकल्पिक)',
		passkeyNamePlaceholder: 'जैसे लैपटॉप',
		create: 'नई पता पुस्तिका बनाएँ',
		signIn: 'मौजूदा पासकी से साइन इन करें',
		restoreWords: 'रिकवरी शब्दों से रीस्टोर करें',
		wordsLabel: 'आपके 24 रिकवरी शब्द',
		openWithWords: 'रिकवरी शब्दों से खोलें',
		chooseFile: 'किसी और डिवाइस की वॉल्ट फ़ाइल खोलें',
		opening: 'वॉल्ट खुल रहा है…',
		noneCreated:
			'कोई पता पुस्तिका नहीं बनाई गई। डिवाइस लिंक खोलें, वॉल्ट फ़ाइल इंपोर्ट करें या अपने रिकवरी शब्द इस्तेमाल करें।',
		noVault: 'इस फ़ाइल में कोई deContact वॉल्ट नहीं है।'
	},
	passkeys: {
		hint: 'इनमें से हर एक वही वॉल्ट खोलती है, और उसके साथ वही पहचान और वही पता पुस्तिका।',
		recoveryWords: 'रिकवरी शब्द',
		openedNow: '{label} (इस सेशन में इसी से खोला गया)',
		added: 'जोड़ने की तारीख: {date}',
		reallyRemove: '{label} को सचमुच हटाएँ',
		keep: 'रहने दें',
		remove: '{label} हटाएँ',
		name: 'नई पासकी का नाम (वैकल्पिक)',
		namePlaceholder: 'जैसे सिक्योरिटी की',
		add: 'पासकी जोड़ें',
		// a passkey that belongs to another domain than the one new passkeys are made for (passkey-domains.js)
		domain: '{domain} की',
		writeDown:
			'ये 24 शब्द इसी क्रम में लिख लें और सुरक्षित रखें। ये सिर्फ़ अभी दिखाए जा रहे हैं और कहीं सेव नहीं होते।',
		oldWordsStay:
			'आपके पुराने शब्द अब भी आपके वॉल्ट डेटा की पुरानी कॉपी खोलते हैं, और उनके साथ आपकी पहचान। नए शब्द लिख लेने के बाद पुराने शब्द नष्ट कर दें।',
		wroteDown: 'मैंने शब्द लिख लिए हैं',
		keepWords: 'ये रिकवरी शब्द रखें',
		replaceWords: 'रिकवरी शब्द बदलें',
		setUpWords: 'रिकवरी शब्द सेट अप करें',
		linkDevice: 'दूसरा डिवाइस लिंक करें',
		download: 'वॉल्ट फ़ाइल डाउनलोड करें',
		linkHint:
			'यह लिंक दूसरे डिवाइस पर खोलें, फिर वहाँ किसी पासकी या रिकवरी शब्दों से अनलॉक करें। वॉल्ट रिकॉर्ड में कोई गुप्त जानकारी नहीं होती।',
		deviceLink: 'डिवाइस लिंक',
		deviceLinkQr: 'डिवाइस लिंक का QR कोड',
		// whether a relay holds the address book and the vault record (PasskeySettings.svelte)
		onRelay: {
			asking: 'रिले से पूछा जा रहा है कि उनके पास आपकी पता पुस्तिका और वॉल्ट है या नहीं…',
			held: 'एक रिले के पास आपकी पता पुस्तिका और आपका वॉल्ट है, हर पासकी और रिकवरी शब्दों के लिए: खाली डिवाइस भी इन्हें ढूँढ़ लेता है।',
			notHeld:
				'अभी किसी रिले के पास आपकी पता पुस्तिका और आपका वॉल्ट नहीं है, इसलिए खाली डिवाइस इन्हें पासकी या रिकवरी शब्दों से नहीं ढूँढ़ पाएगा। ऐप को थोड़ी देर खुला और कनेक्ट रखें, या वॉल्ट फ़ाइल डाउनलोड करें।',
			again: 'रिले से फिर पूछें'
		}
	},
	// the passkey after the exchange (#97): a temporary identity until it is secured
	secure: {
		// where the person is after the invitation: the card saved, the passkey, installing (SecureOffer.svelte)
		way: { label: 'आपके अगले कदम', saved: 'कार्ड सेव हो गया', secure: 'पासकी से सुरक्षित करें', install: 'ऐप इंस्टॉल करें' },
		title: {
			one: 'यह संपर्क रखें?',
			other: 'ये संपर्क रखें?'
		},
		text: 'अपनी पता पुस्तिका को पासकी से सुरक्षित करें। तब तक वह सिर्फ़ इस टैब में है: टैब बंद करने पर आदान-प्रदान का आपका हिस्सा खो जाएगा।',
		button: 'पासकी से सुरक्षित करें',
		notNow: 'अभी नहीं',
		busy: 'पासकी बन रही है…',
		settingsTitle: 'अभी सुरक्षित नहीं है',
		settingsText: 'यह पता पुस्तिका सिर्फ़ इस टैब में है। बाद में इसे फिर से खोलने के लिए पासकी से सुरक्षित करें।',
		installTitle: 'एक और कदम: deContact इंस्टॉल करें',
		installWhy: 'इंस्टॉल करने पर आपके संपर्क इस फ़ोन पर रहते हैं, और उनके नए पते और नंबर आप तक अपने आप पहुँचते हैं, बिना किसी ऐसे सर्वर के जो उनका मालिक हो।',
		words: 'रिकवरी शब्द लिख लें',
		signIn: 'पहले से deContact पासकी है? साइन इन करें',
		// an iPhone: the installed app keeps its address book apart from Safari's
		signInHere: 'इस डिवाइस पर पहले से deContact इस्तेमाल हो रहा है? साइन इन करें, और यह विज़िटिंग कार्ड आपकी पता पुस्तिका में आ जाएगा।',
		signInWithPasskey: 'पासकी से साइन इन करें'
	},
	// recovery words and a second passkey, once the address book has grown (SafeguardsOffer.svelte, safeguards.js)
	safeguards: {
		title: { one: '{count} संपर्क: इसे सुरक्षित रखें', other: '{count} संपर्क: इन्हें सुरक्षित रखें' },
		text: 'अगर यह पासकी खो जाए, तो कागज़ पर लिखे रिकवरी शब्द या दूसरी पासकी (कोई और डिवाइस, सिक्योरिटी की) आपकी पता पुस्तिका फिर से खोल देते हैं।',
		passkey: 'दूसरी पासकी जोड़ें',
		later: 'बाद में',
		settings: 'दोनों सेटिंग → पासकी और रिकवरी में भी हैं।'
	},
	// opened with a passkey of a former passkey domain (PasskeyMove.svelte, passkey-domains.js)
	passkeyMove: {
		text: 'आपकी पासकी {domain} की है। {current} के लिए भी एक बनाएँ: वह आपकी पता पुस्तिका यहाँ और इस तरह के दूसरे ऐप में खोलती है।',
		move: 'नई पासकी बनाएँ',
		later: 'बाद में',
		done: 'हो गया: अब से आपकी नई पासकी आपकी पता पुस्तिका खोलती है।',
		refused: 'यह ब्राउज़र अभी यहाँ वह पासकी नहीं बना सकता। आपकी पासकी काम करती रहेगी।'
	},
	// an invitation that opened in one instance, for whoever uses another (OpenElsewhere.svelte)
	elsewhere: {
		lead: 'इस तरह का कोई और ऐप इस्तेमाल में है, और ऊपर का साइन-इन आपकी पासकी नहीं ढूँढ़ पा रहा? आमंत्रण वहाँ खोलें:',
		open: '{name} में खोलें'
	},
	// an invitation that opened in an app's own browser (in-app-browser.js)
	inApp: {
		title: 'यह विज़िटिंग कार्ड {browser} में सबसे अच्छी तरह खुलता है',
		titleBrowser: 'यह विज़िटिंग कार्ड आपके ब्राउज़र में सबसे अच्छी तरह खुलता है',
		where: 'आप {app} के बिल्ट-इन ब्राउज़र में हैं।',
		whereNameless: 'आप किसी ऐप के बिल्ट-इन ब्राउज़र में हैं।',
		// the link is good once without asking: what opens here does not stay, so the hint comes before the card
		why: 'कार्ड अपने पास रखने के लिए लिंक को {browser} में खोलें: यहाँ पासकी आम तौर पर काम नहीं करतीं, इसलिए कार्ड आपके पास नहीं रहेगा। यहाँ से deContact इंस्टॉल भी नहीं हो सकता।',
		whyBrowser: 'कार्ड अपने पास रखने के लिए लिंक को अपने ब्राउज़र में खोलें: यहाँ पासकी आम तौर पर काम नहीं करतीं, इसलिए कार्ड आपके पास नहीं रहेगा। यहाँ से deContact इंस्टॉल भी नहीं हो सकता।',
		open: '{browser} में खोलें',
		openBrowser: 'ब्राउज़र में खोलें',
		copy: 'लिंक कॉपी करें',
		copied: 'कॉपी हो गया। इसे {browser} के एड्रेस बार में पेस्ट करें।',
		copiedBrowser: 'कॉपी हो गया। इसे अपने ब्राउज़र के एड्रेस बार में पेस्ट करें।',
		copyByHand: 'यहाँ कॉपी करना संभव नहीं है। लिंक चुनकर कॉपी करें:',
		link: 'आमंत्रण लिंक',
		menu: 'या इस ऐप का मेनू (⋯ या कंपास) इस्तेमाल करें: “ब्राउज़र में खोलें”।',
		continue: 'यहाँ जारी रखें'
	},
	wordsProblem: {
		count: { one: 'यह {count} शब्द है; ठीक 24 चाहिए।', other: 'ये {count} शब्द हैं; ठीक 24 चाहिए।' },
		unknown: 'शब्द {position} (“{word}”) कोई रिकवरी शब्द नहीं है।',
		quoted: '“{word}”',
		or: ' या ',
		meant: 'क्या आपका मतलब {words} था?',
		more: { one: '{count} और शब्द रिकवरी शब्द नहीं है।', other: '{count} और शब्द रिकवरी शब्द नहीं हैं।' },
		checksum: 'सभी 24 रिकवरी शब्द हैं, पर आपस में मेल नहीं खाते: शायद कोई एक गलत लिखा गया है, या दो की जगह आपस में बदल गई है।'
	},
	// how many of the 24 words are typed. `one` takes the number too: French counts none as one
	wordsCount: { one: '24 में से {count} शब्द', other: '24 में से {count} शब्द' },
	passkeyProblem: {
		cancelledOrTimedOut: 'पासकी का अनुरोध रद्द हो गया या उसका समय खत्म हो गया।',
		// added on an iPhone or iPad, and on Android (identity/passkeys.js passkeyProblem)
		hintIos: 'अगर ऐसा फिर हो: डिवाइस की सेटिंग → पासवर्ड में देखें कि iCloud Keychain को पासकी रखने की अनुमति है, और deContact को किसी और ऐप के अंदर के बजाय सीधे Safari में खोलें।',
		hintAndroid: 'अगर ऐसा फिर हो: देखें कि फ़ोन में स्क्रीन लॉक लगा है और Google Password Manager को पासकी रखने की अनुमति है, और deContact को किसी और ऐप के अंदर के बजाय सीधे Chrome में खोलें।',
		alreadyThere: 'इस डिवाइस पर इस पता पुस्तिका की पासकी पहले से है: साइन इन करने के लिए उसी का इस्तेमाल करें।',
		cancelled: 'रद्द किया गया।',
		noPrf:
			'यह पासकी कोई गुप्त मान नहीं बना सकती (PRF सपोर्ट नहीं है)। कोई और पासकी, पासवर्ड मैनेजर या PRF वाली सिक्योरिटी की इस्तेमाल करें।',
		// on an iPhone or iPad instead of noPrf (identity/passkeys.js passkeyProblem)
		noPrfIos:
			'यह पासकी कोई गुप्त मान नहीं बना सकती (PRF सपोर्ट नहीं है)। iPhone या iPad पर यह सिर्फ़ iCloud Keychain की पासकी कर सकती है (iOS 18 या उसके बाद): वहाँ deContact YubiKey जैसी सिक्योरिटी की इस्तेमाल नहीं कर सकता, क्योंकि iOS यह अनुरोध उस तक नहीं पहुँचाता।',
		slotRemoved: 'यह पासकी यहाँ रखी पता पुस्तिका से हटा दी गई थी।',
		locked: 'यह कुंजी इस पता पुस्तिका को नहीं खोलती।',
		slotExists: 'यह पासकी यहाँ पहले से एक पता पुस्तिका खोलती है।',
		slotInUse:
			'इस सेशन में जिससे वॉल्ट खोला गया है, उसे अभी हटाया या बदला नहीं जा सकता। पहले वॉल्ट को किसी और पासकी से खोलें।',
		storeUnreadable: 'इस ब्राउज़र में रखा वॉल्ट पढ़ा नहीं जा सकता; उसे जैसा है वैसा छोड़ दिया गया है।',
		// the words are right, but nothing they open is here, in a file or with a relay (session.js unlockWithWords)
		wordsNoVault:
			'इन रिकवरी शब्दों के लिए कोई पता पुस्तिका नहीं मिली: न इस ब्राउज़र में, और न अभी किसी रिले के पास। जिस डिवाइस पर आपकी पता पुस्तिका खुली है, वहाँ वॉल्ट फ़ाइल डाउनलोड करें या डिवाइस लिंक खोलें (सेटिंग → पासकी और रिकवरी), उसे यहाँ खोलें, फिर शब्द दोबारा डालें। या फिर ये पुराने शब्द हैं, जो बाद में बदल दिए गए।'
	},
	// what <passkey-step-dialog> says before the passkey prompts deContact asks for
	passkeyStep: {
		create: {
			title: 'अब अपनी पासकी बनाएँ',
			why: 'आपका डिवाइस इस ऐप के लिए पासकी बनाता है, जैसे Touch ID या आपके PIN से।'
		},
		prf: {
			title: 'अब आपके डेटा की कुंजी',
			why: 'आपकी पासकी ऐप को एक गुप्त मान देती है, और आपके डेटा की कुंजी उसी से बनती है।'
		}
	},
	// other apps paired with this address book (lib/apps, docs/connected-apps.md)
	apps: {
		intro: 'कनेक्ट किए गए ऐप, जैसे कोई इनवॉइस ऐप, आपके सभी संपर्कों में खोज सकते हैं, परिवार और दोस्तों में भी, किसी संपर्क का पूरा कार्ड पढ़ सकते हैं, नए संपर्क जोड़ सकते हैं, आपके जोड़े टेम्पलेट से फ़ॉर्म लिंक बना सकते हैं, और देख सकते हैं कि आपके संपर्क आपको कौन से ऐप दिखाते हैं। वे आपकी पता पुस्तिका तक तभी पहुँचते हैं जब इस डिवाइस पर deContact खुला हो, और तभी जब आपने पुष्टि कर दी हो कि उनका उपयोगकर्ता कौन है।',
		notSecured: 'पहले अपनी पता पुस्तिका को पासकी से सुरक्षित करें। उसके बाद ऐप कनेक्ट किए जा सकते हैं।',
		connectWithLink: 'लिंक से कनेक्ट करें',
		connectWithCode: 'कोड से कनेक्ट करें',
		link: {
			title: 'एक ऐप के लिए लिंक',
			help: 'लिंक को ऐप में खोलें, या ऐप से कोड स्कैन करें। फिर ऐप में दिख रहे छह अंक यहाँ लिखें।',
			label: 'ऐप के लिए लिंक',
			qr: 'ऐप के लिंक का QR कोड',
			until: 'एक बार चलता है, {time} तक।',
			copy: 'लिंक कॉपी करें',
			copied: 'कॉपी हो गया',
			close: 'बंद करें'
		},
		window: {
			title: 'ऐप दो मिनट तक अनुरोध भेज सकते हैं',
			help: 'ऐप में इस पता पुस्तिका को नीचे दिए पते से जोड़ें और कनेक्ट करें। फिर ऐप में दिख रहे छह अंक यहाँ लिखें।',
			address: 'इस पता पुस्तिका का पता',
			until: '{time} तक खुला है।',
			close: 'अभी बंद करें'
		},
		list: 'कनेक्ट किए गए ऐप',
		none: 'अभी कोई ऐप कनेक्ट नहीं है।',
		usedBy: 'उपयोगकर्ता: {who}',
		you: 'आप',
		connected: '{date} को कनेक्ट किया गया',
		lastUsed: 'पिछला इस्तेमाल: {date}',
		neverUsed: 'अभी तक इस्तेमाल नहीं',
		disconnect: 'डिस्कनेक्ट करें',
		scopes: {
			'contacts:card:search': 'आपके सभी संपर्कों में नाम, संगठन या शहर से खोजना',
			'contacts:card:read': 'किसी संपर्क का पूरा कार्ड पढ़ना',
			'contacts:card:create': 'आपकी पता पुस्तिका में नए संपर्क जोड़ना, जिन पर ऐप का नाम दर्ज रहता है, तब भी जब वह बंद हो (वे एक रिले पर सील होकर इंतज़ार करते हैं); किसी को बदलना या हटाना कभी नहीं',
			'contacts:form-link:create': 'आपके जोड़े टेम्पलेट से फ़ॉर्म लिंक बनाना, जिनसे किसी का कार्ड आपकी पता पुस्तिका में जुड़ता है',
			'contacts:app:read': 'देखना कि आपके संपर्क आपको कौन से ऐप दिखाते हैं, आपके संपर्कों के नामों के साथ'
		},
		request: {
			title: '{app} कनेक्ट करना चाहता है',
			who: 'उपयोगकर्ता: {who}',
			device: 'डिवाइस {peer}',
			asks: 'यह इन कामों की अनुमति माँग रहा है (जो नहीं करने देना, उसका निशान हटाएँ):',
			noScope: 'कम से कम एक चुना रहने दें, या अस्वीकार करें।',
			code: 'ऐप में दिख रहा कोड',
			codeHelp: 'छह अंक। तभी कनेक्ट करें जब ये वही हों जो ऐप दिखा रहा है।',
			wrongCode: 'यह वह कोड नहीं है जो ऐप दिखा रहा है। दोबारा देखें, या अस्वीकार करें।',
			connect: 'कनेक्ट करें',
			decline: 'अस्वीकार करें'
		}
	},
	// the apps we show on our card, and those a contact shows us (#341, lib/card/card-apps.js)
	cardApps: {
		title: 'आपके विज़िटिंग कार्ड पर ऐप',
		intro: 'अपने संपर्कों को दिखाएँ कि आप कौन से ऐप इस्तेमाल करते हैं, जैसे कोई इनवॉइस ऐप। तब उनके ऐप आपके ऐप के साथ काम करने की पेशकश कर सकते हैं। कोई भी ऐप तब तक किसी को नहीं दिखता जब तक आप यह न चुनें कि उसे कौन देखे।',
		online: 'जिसे यहाँ कोई ऐप दिखता है, वह यह भी पता लगा सकता है कि ऐप इस समय खुला है या नहीं।',
		none: 'आपके विज़िटिंग कार्ड पर अभी कोई ऐप नहीं है।',
		offers: 'सुविधाएँ: {extensions}',
		shownTo: '{name} किसे दिखे',
		noCircle: 'बिना सर्कल वाले संपर्क',
		remove: 'हटाएँ',
		removeNamed: '{name} हटाएँ',
		add: {
			title: 'ऐप जोड़ें',
			help: 'ऐप में उसे शेयर करने का लिंक खोजें (अक्सर “शेयर करें” या “कनेक्ट करें” के नीचे), उसे कॉपी करें और यहाँ पेस्ट करें। लिंक बताता है कि ऐप कहाँ है और क्या सुविधा देता है। उसमें कोई गोपनीय जानकारी नहीं होती।',
			link: 'ऐप का लिंक',
			label: 'नाम, जो आपके संपर्कों को दिखेगा',
			labelPlaceholder: 'इनवॉइस',
			button: 'जोड़ें'
		},
		problem: {
			invitation: 'यह कनेक्ट करने का निमंत्रण है। आपका कार्ड पढ़ने वाला कोई भी इससे कनेक्ट हो सकता है। इसकी जगह वह लिंक पेस्ट करें जो ऐप शेयर करने के लिए दिखाता है।',
			link: 'यह किसी ऐप का लिंक नहीं है। ऐसा लिंक web+ucep:peer से शुरू होता है, या वह ऐसा वेब पता होता है जिसमें यह लिंक हो।',
			extension: 'यह लिंक नहीं बताता कि ऐप क्या सुविधा देता है। वह लिंक कॉपी करें जो ऐप शेयर करने के लिए दिखाता है।',
			label: 'ऐप को 1 से 60 अक्षरों का नाम दें।',
			known: 'यह ऐप आपके विज़िटिंग कार्ड पर पहले से है।',
			full: 'आपके विज़िटिंग कार्ड पर अधिकतम 8 ऐप आ सकते हैं। पहले एक हटाएँ।',
			save: 'सेव नहीं हो सका। फिर से कोशिश करें।'
		},
		theirs: {
			title: '{name} के ऐप',
			titleNameless: 'इस संपर्क के ऐप',
			help: 'आपका संपर्क आपको ये ऐप इसलिए दिखाता है कि आपके ऐप उनके साथ काम करने की पेशकश कर सकें। अपने आप कुछ भी कनेक्ट नहीं होता।',
			copy: 'लिंक कॉपी करें',
			copied: 'कॉपी हो गया'
		}
	},
	settings: {
		did: 'DID',
		didHelp: 'आपके पासकी वॉल्ट से बनता है: आपकी हर पासकी के लिए एक ही',
		peerId: 'PeerId (LibP2P)',
		peerIdHelp: 'हर डिवाइस की अपनी अलग पीयर आईडी होती है, जो आपकी पहचान से जुड़ी नहीं होती',
		peers: 'कनेक्ट हुए पीयर',
		peersHelp: 'हमारे पीयर-टू-पीयर नेटवर्क में कनेक्ट हुए पीयर की संख्या',
		webrtc: 'WebRTC',
		webrtcHelp: 'दूसरे ब्राउज़र से सीधे कनेक्शन। बंद: सिर्फ़ रिले के ज़रिए।',
		// a browser without WebRTC, e.g. Firefox with media.peerconnection.enabled off (webrtc-support.js)
		webrtcMissing: 'इस ब्राउज़र में WebRTC नहीं है, या बंद है: दूसरे ब्राउज़र तक रिले के ज़रिए पहुँचा जाता है।',
		// the network reads WebRTC only when it starts (NetworkSettings.svelte)
		webrtcAfterReload: 'रीलोड के बाद लागू होगा।',
		reloadNow: 'अभी रीलोड करें',
		webrtcSecureFirst: 'रीलोड के बाद लागू होगा। पहले अपनी पता पुस्तिका सुरक्षित करें: तब तक वह सिर्फ़ इस टैब में है, और रीलोड करने पर खो जाएगी।',
		// a relay of the person's own (#228, OwnRelays.svelte, lib/network/own-relays.js)
		ownRelay: {
			title: 'आपका अपना रिले',
			help: 'रिले आपके डिवाइस को आपके संपर्कों के डिवाइस से जोड़ता है और आपके डिवाइस बंद रहने पर आपकी पता पुस्तिका सँभालकर रखता है। बिल्ट-इन रिले के अलावा deContact ऐसा रिले भी इस्तेमाल कर सकता है जो आपका अपना हो, या किसी भरोसेमंद व्यक्ति का। तब आपके विज़िटिंग कार्ड में उसका पता दर्ज रहता है, ताकि आपके दूसरे डिवाइस और आपके संपर्कों के ऐप भी उसे इस्तेमाल करें।',
			guide: 'अपना रिले कैसे चलाएँ',
			// the guide's first step: the relay's RELAY_OWNER_DIDS
			did: 'आपके सेट अप किए रिले को बताया जाता है कि वह किसके लिए चल रहा है: उसकी सेटिंग में आपका DID चाहिए।',
			copyDid: 'मेरा DID कॉपी करें',
			address: 'रिले का पता',
			addressHelp: 'रिले जो पता दिखाता है, उसे यहाँ पेस्ट करें। वह /dns4/ या /ip4/ से शुरू होता है और /p2p/ तथा रिले की पीयर आईडी पर खत्म होता है। कई पते भी चलेंगे: deContact वे पते ले लेता है जिनसे ब्राउज़र जुड़ सकता है।',
			add: 'जाँचें और सेव करें',
			step: {
				dialling: 'रिले से जुड़ा जा रहा है…',
				asking: 'रिले से आपकी पता पुस्तिका रखने को कहा जा रहा है…'
			},
			saved: 'सेव हो गया। अब से deContact सबसे पहले इसी रिले से जुड़ेगा, और आपके विज़िटिंग कार्ड में इसका पता दर्ज है: आपके दूसरे डिवाइस भी इसे इस्तेमाल करेंगे, और आपके संपर्क इसके ज़रिए आप तक पहुँचेंगे।',
			waiting: 'अभी कनेक्ट नहीं है',
			remove: 'हटाएँ',
			removeOf: 'रिले {id} हटाएँ',
			full: 'अपने ज़्यादा से ज़्यादा {max} रिले रखे जा सकते हैं। दूसरा डालने के लिए पहले एक हटाएँ।',
			error: {
				empty: 'रिले का पता डालें।',
				notAddress: 'यह रिले का पता नहीं है। रिले का पता /dns4/ या /ip4/ से शुरू होता है और /p2p/ तथा पीयर आईडी पर खत्म होता है।',
				noPeerId: 'पते से पता नहीं चलता कि यह कौन-सा रिले है: उसके अंत में /p2p/ और रिले की पीयर आईडी नहीं है।',
				notWebSocket: 'ब्राउज़र इस पते से नहीं जुड़ सकता। वह पता लें जिसमें /tls/ws या /wss हो।',
				insecure: 'यह पता एन्क्रिप्टेड नहीं है (/ws)। deContact रिले से सिर्फ़ एन्क्रिप्टेड पते पर जुड़ता है, जिसमें /tls/ws या /wss हो: रिले को सर्टिफ़िकेट चाहिए।',
				full: 'अपने ज़्यादा से ज़्यादा {max} रिले रखे जा सकते हैं। दूसरा डालने के लिए पहले एक हटाएँ।',
				notStarted: 'नेटवर्क अभी शुरू नहीं हुआ है। थोड़ी देर में फिर से कोशिश करें।',
				unreachable: 'इस पते पर रिले ने जवाब नहीं दिया।',
				notRelay: 'इस पते पर कुछ जवाब तो देता है, पर वह कनेक्शन रिले नहीं करता।',
				noBooks: 'रिले जवाब देता है, पर आपकी पता पुस्तिका नहीं रखता। या तो वह deContact की कोई भी पता पुस्तिका नहीं रखता (उसे deContact के एक्सेस कंट्रोलर के साथ चलना होगा), या सिर्फ़ अपने ऑपरेटर के संपर्कों के सर्कल की, और आप उसमें नहीं हैं।'
			}
		},
		dropFollowers: 'Followed और Follower DB मिटाएँ',
		dropAddressBook: 'AddressDB मिटाएँ',
		// the sections of Settings, each a page of its own (#110)
		sections: {
			appearance: 'दिखावट',
			security: 'पासकी और रिकवरी',
			circles: 'सर्कल',
			apps: 'कनेक्ट किए गए ऐप',
			forms: 'फ़ॉर्म लिंक',
			network: 'नेटवर्क',
			// what only a developer needs
			developer: 'डेवलपर'
		},
		sectionsLabel: 'सेटिंग के सेक्शन',
		// back to the list, where it is not beside the section
		back: 'सभी सेटिंग',
		// the line under each section in the list: where it stands
		state: {
			appearance: '{theme} · {accent}',
			theme: {
				system: 'डिवाइस के अनुसार लाइट या डार्क',
				light: 'लाइट',
				dark: 'डार्क'
			},
			security: '{passkeys} · {words}',
			passkeys: { one: '{count} पासकी', other: '{count} पासकी' },
			words: 'रिकवरी शब्द सेट हैं',
			noWords: 'रिकवरी शब्द नहीं',
			notSecured: 'अभी सुरक्षित नहीं: सिर्फ़ इस टैब में',
			circles: '{circles} · नए कोड: {newCodes}',
			circleCount: { one: '{count} सर्कल', other: '{count} सर्कल' },
			wholeCard: 'आपका पूरा कार्ड',
			apps: { one: '{count} ऐप कनेक्ट है', other: '{count} ऐप कनेक्ट हैं' },
			noApps: 'कोई ऐप कनेक्ट नहीं',
			forms: '{templates} · {open}',
			formTemplates: { one: '{count} फ़ॉर्म टेम्पलेट', other: '{count} फ़ॉर्म टेम्पलेट' },
			openLinks: { one: '{count} लिंक खुला है', other: '{count} लिंक खुले हैं' },
			noOpenLinks: 'कोई लिंक खुला नहीं',
			network: '{peers} · {webrtc}',
			webrtcOn: 'WebRTC चालू',
			webrtcOff: 'WebRTC बंद',
			developer: 'DID, पीयर आईडी, डेटाबेस मिटाना'
		},
		drop: 'मिटाएँ',
		dropFollowersTitle: 'दूसरी पता पुस्तिकाओं की कॉपी मिटाएँ?',
		dropFollowersText: 'यह डिवाइस आपके संपर्कों की पता पुस्तिकाओं की अपनी कॉपी भूल जाएगा। आपका अपना विज़िटिंग कार्ड और आपकी पासकी बनी रहेंगी।',
		dropAddressBookTitle: 'इस डिवाइस पर अपनी पता पुस्तिका मिटाएँ?',
		dropAddressBookText: 'यह डिवाइस आपकी पता पुस्तिका भूल जाएगा: आपका विज़िटिंग कार्ड और आपके संपर्क। दूसरे डिवाइस और रिले पर उसका जो कुछ रखा है, वह बना रहेगा।'
	},
	// the toasts: sentences, without hashes, DIDs or command names (those go to the console, #110)
	notify: {
		contactAdded: 'आपकी पता पुस्तिका में सेव हो गया।',
		// another place was opened while the card form had changes (operations.js leaveMyCard)
		cardChangesWait: 'आपके बदलाव अभी सेव नहीं हुए हैं। वे “मेरा विज़िटिंग कार्ड” में आपका इंतज़ार कर रहे हैं।',
		cardUpdated: 'आपका विज़िटिंग कार्ड अपडेट हो गया। आपके संपर्कों को नया वर्शन अपने आप मिल जाएगा।',
		cardUpdatedWithChangesElsewhere: 'आपका विज़िटिंग कार्ड अपडेट हो गया। इस बीच वह कहीं और भी बदला था, किसी और डिवाइस पर या ऐप से: वे बदलाव भी रखे गए हैं।',
		cardChangedTooMany: 'इस बीच किसी और डिवाइस पर विज़िटिंग कार्ड जोड़े गए। अब पाँच से ज़्यादा हैं: जो नहीं चाहिए उन्हें हटाएँ, फिर अपडेट करें।',
		contactUpdated: 'सेव हो गया।',
		contactRemoved: '{name} को हटा दिया गया: अब उन्हें आपके अपडेट नहीं मिलेंगे।',
		contactRemovedNameless: 'हटा दिया गया: अब उन्हें आपके अपडेट नहीं मिलेंगे।',
		contactRemovedKept: '{name} को हटा दिया गया। आपका विज़िटिंग कार्ड उनके पास रहेगा।',
		contactRemovedKeptNameless: 'हटा दिया गया। आपका विज़िटिंग कार्ड उनके पास रहेगा।',
		sharingStopped: 'अब आपका विज़िटिंग कार्ड {name} के साथ शेयर नहीं होता।',
		sharingStoppedNameless: 'अब आपका विज़िटिंग कार्ड वहाँ शेयर नहीं होता।',
		merged: '{name} को मर्ज कर दिया गया।',
		mergedNameless: 'मर्ज कर दिया गया।',
		contactDeleted: '{name} को मिटा दिया गया।',
		contactDeletedNameless: 'मिटा दिया गया।',
		invitationCopied: 'आमंत्रण लिंक कॉपी हो गया।',
		addressCopied: 'कोड कॉपी हो गया। सामने वाले को इसे “आदान-प्रदान” में पेस्ट करना है।',
		didCopied: 'आपका DID कॉपी हो गया।',
		cardAddressCopied: 'पता कॉपी हो गया।',
		cardTooLong: 'सेव नहीं हुआ: एक फ़ील्ड बहुत लंबा है। फ़ॉर्म में उस पर निशान लगा है।',
		noteSaved: 'नोट सेव हो गया।',
		circleChanged: 'सेव हो गया। उन्हें वही मिलेगा जो यह सर्कल दिखाता है।',
		fontTooLarge: 'सेव नहीं हुआ: फ़ॉन्ट {name} आपके कार्ड के लिए बहुत बड़ा है, सिर्फ़ उसके अक्षरों के साथ भी। कृपया कोई और चुनें।',
		fontProblem: 'सेव नहीं हुआ: आपके कार्ड का एक फ़ॉन्ट इस्तेमाल नहीं हो सका।',
		businessCardChanged: 'सेव हो गया। अब से उन्हें यही विज़िटिंग कार्ड मिलेगा।',
		circlesSaved: 'सर्कल सेव हो गए। आपके संपर्कों को वही मिलेगा जो उनका सर्कल दिखाता है।',
		cardAppsSaved: 'सेव हो गया। आपके संपर्कों को वे ऐप मिलेंगे जो उनके सर्कल को दिखते हैं।',
		mainBusinessCard: 'सेव हो गया। जिन्हें भी आपका मुख्य विज़िटिंग कार्ड मिला था, उन्हें अब से यही मिलेगा।',
		requestSent: 'अनुरोध भेज दिया गया। उनके जवाब देते ही उनका विज़िटिंग कार्ड आ जाएगा।',
		// the code of somebody we have, scanned or pasted again (#263)
		requestKnown: '{name} पहले से आपके संपर्कों में हैं। उनका विज़िटिंग कार्ड अपने आप अपडेट रहता है।',
		requestKnownNameless: 'यह संपर्क पहले से आपकी पता पुस्तिका में है। उनका विज़िटिंग कार्ड अपने आप अपडेट रहता है।',
		requestNotDelivered: 'अभी तक पहुँचा नहीं। जब तक ऐप खुला है, वह कोशिश करता रहेगा।',
		noDevice: 'इस कोड में कोई डिवाइस दर्ज नहीं है। जिससे अनुरोध करना है, उसका QR कोड स्कैन करें।',
		noContactAddress: 'यह deContact का कोड नहीं है। जिससे अनुरोध करना है, उसका QR कोड स्कैन करें।',
		cardWritten: 'आपका विज़िटिंग कार्ड {name} के पास जा रहा है।',
		cardWrittenNameless: 'आपका विज़िटिंग कार्ड भेजा जा रहा है।',
		designsOffered: '{name} ने आपके लिए विज़िटिंग कार्ड के डिज़ाइन बनाए हैं। वे “मेरा विज़िटिंग कार्ड” में मिलेंगे।',
		designsOfferedNameless: 'एक संपर्क ने आपके लिए विज़िटिंग कार्ड के डिज़ाइन बनाए हैं। वे “मेरा विज़िटिंग कार्ड” में मिलेंगे।',
		requestDeclined: 'अस्वीकार कर दिया गया। उन्हें आपका विज़िटिंग कार्ड नहीं मिलेगा।',
		postAnswers: 'किसी ने पोस्ट वाले आपके लिंक का जवाब दिया है। जवाब “आदान-प्रदान” में मिलेंगे।',
		openedWithWords: 'आपके रिकवरी शब्दों से खोला गया। सेटिंग में इस डिवाइस के लिए पासकी जोड़ें।',
		passkeyAdded: 'पासकी जोड़ दी गई। वह वही पता पुस्तिका खोलती है।',
		slotRemoved: 'हटा दिया गया: इससे अब आपकी पता पुस्तिका नहीं खुलती।',
		wordsKept: 'अब आपके रिकवरी शब्द भी आपकी पता पुस्तिका खोलते हैं।',
		secured: 'आपकी पता पुस्तिका पासकी से सुरक्षित हो गई है।',
		// a request came with an invitation link that is not good: the dialog asks instead
		invitationLink: {
			malformed: 'एक अनुरोध खराब आमंत्रण लिंक के साथ आया है, इसलिए फ़ैसला आपको खुद करना है।',
			notOurs: 'एक अनुरोध ऐसे आमंत्रण लिंक के साथ आया है जो आपका नहीं है, इसलिए फ़ैसला आपको खुद करना है।',
			expired: 'एक अनुरोध ऐसे आमंत्रण लिंक के साथ आया है जिसकी समय-सीमा खत्म हो चुकी है, इसलिए फ़ैसला आपको खुद करना है।',
			notIssuedHere: 'एक अनुरोध किसी और डिवाइस के आमंत्रण लिंक के साथ आया है, इसलिए फ़ैसला आपको खुद करना है।',
			alreadyUsed: 'एक अनुरोध ऐसे आमंत्रण लिंक के साथ आया है जो पहले ही इस्तेमाल हो चुका है, इसलिए फ़ैसला आपको खुद करना है।',
			other: 'एक अनुरोध ऐसे आमंत्रण लिंक के साथ आया है जो इस्तेमाल नहीं हो सकता, इसलिए फ़ैसला आपको खुद करना है।'
		}
	},
	// a card as a vCard for the phone's own address book (VCardButton.svelte, lib/card/vcard.js, #146)
	merge: {
		title: 'मर्ज करें',
		lead: 'एक व्यक्ति, दो पहचान। कौन-सी एंट्री रखनी है?',
		seen: 'पिछली बार {value} को देखा गया',
		neverSeen: 'अभी तक नहीं देखा गया',
		carried: 'जो सिर्फ़ दूसरी एंट्री में है, वह आपके नोट में चला जाएगा:',
		nothingCarried: 'दूसरी एंट्री में ऐसा कुछ नहीं है जो इसमें न हो।',
		noteHeader: 'पुराने कार्ड से:',
		warning: 'दूसरी एंट्री हटा दी जाएगी: उसकी पहचान को आपसे अपडेट मिलने बंद हो जाएँगे, और आपका विज़िटिंग कार्ड उसकी पता पुस्तिका से हट जाएगा।',
		confirm: 'मर्ज करें'
	},
	// a set of business card designs handed over by a link (#215, card/design-set.js)
	designs: {
		// the receiver (DesignSet.svelte)
		title: 'आपके विज़िटिंग कार्ड के लिए डिज़ाइन',
		titleNamed: 'आपके विज़िटिंग कार्ड के लिए डिज़ाइन: {name}',
		from: '{name} ने इन्हें आपके लिए बनाया है।',
		fromYou: 'यह संग्रह आपने बनाया है। लिंक यही दिखाता है, यहाँ आपके अपने कार्ड के साथ।',
		fromUnknown: 'इन्हें किसी ऐसे व्यक्ति ने बनाया है जिसके पास यह लिंक है। इन्हें देखने से आपका कुछ भी शेयर नहीं होता।',
		lead: 'हर डिज़ाइन आपके अपने कार्ड के साथ दिखाया गया है। जो पसंद आए, ले लें; यह पेज बंद करने से कुछ नहीं लिया जाता।',
		looking: 'डिज़ाइन खोजे जा रहे हैं…',
		some: '{of} में से {count} डिज़ाइन आ गए हैं; बाकी अभी रास्ते में हैं।',
		none: 'इस लिंक के लिए कोई डिज़ाइन नहीं मिला। हो सकता है इसे बनाने वाला डिवाइस ऑफ़लाइन हो और अभी किसी रिले के पास ये न हों: बाद में फिर से कोशिश करें।',
		incomplete: '{of} में से {count} डिज़ाइन पहुँचे। बाकी के लिए लिंक बाद में फिर से खोलें।',
		badLink: 'यह लिंक पूरा नहीं है। इसे दोबारा माँगें।',
		noCard: 'आपका विज़िटिंग कार्ड अभी खाली है। पहले उसे भरें: डिज़ाइन आपके अपने विवरण के साथ दिखाए जाते हैं।',
		fillIn: 'मेरा विज़िटिंग कार्ड भरें',
		untitled: 'डिज़ाइन {n}',
		landscape: 'लैंडस्केप',
		portrait: 'पोर्ट्रेट',
		where: 'किस कार्ड के लिए',
		newCard: 'नया विज़िटिंग कार्ड',
		mainCard: 'मेरा मुख्य विज़िटिंग कार्ड',
		name: 'नए विज़िटिंग कार्ड का नाम',
		take: 'यह डिज़ाइन इस्तेमाल करें',
		// the dialog after the tap (DesignChoices.svelte)
		takeTitle: '“{name}” इस्तेमाल करें',
		takeConfirm: 'इस्तेमाल करें',
		noRoom: 'आपके कार्ड में एक और विज़िटिंग कार्ड की जगह नहीं है: डिज़ाइन को किसी मौजूदा कार्ड के लिए इस्तेमाल करें, या पहले एक हटाएँ।',
		room: 'आपके कार्ड में {count} और विज़िटिंग कार्ड की जगह है।',
		taken: 'विज़िटिंग कार्ड “{name}” के रूप में जोड़ा गया।',
		takenFor: 'विज़िटिंग कार्ड “{name}” में अब यह डिज़ाइन है।',
		takenForMain: 'आपके मुख्य विज़िटिंग कार्ड में अब यह डिज़ाइन है।',
		// asked at once when a design became a new business card (DesignChoices.svelte)
		askMain: '“{name}” को अपना मुख्य विज़िटिंग कार्ड बनाएँ? जिन्हें भी आपका मुख्य कार्ड मिलता है और जिनके लिए कोई और नहीं चुना गया है, उन्हें अब से यही मिलेगा।',
		askMainContact: '“{name}” को अपना मुख्य विज़िटिंग कार्ड बनाएँ, या सिर्फ़ {contact} को दें? आपका मुख्य कार्ड उन सबको जाता है जिनके लिए कोई और नहीं चुना गया है।',
		makeMain: 'इसे मेरा मुख्य कार्ड बनाएँ',
		onlyFor: 'सिर्फ़ {name} के लिए',
		keepOther: 'इसे एक और कार्ड के रूप में रखें',
		madeMain: '“{name}” अब आपका मुख्य विज़िटिंग कार्ड है। पिछला वाला एक और विज़िटिंग कार्ड के रूप में बना रहेगा।',
		givenTo: '{contact} को अब से “{name}” मिलेगा। बाकी सबके पास आपका मुख्य कार्ड रहेगा।',
		kept: '“{name}” एक और विज़िटिंग कार्ड बना रहेगा। किसी संपर्क के पेज पर चुना जा सकता है कि उन्हें कौन-सा विज़िटिंग कार्ड मिले।',
		answerProblem: 'यह सेव नहीं हो सका। फिर से कोशिश करें।',
		show: 'मेरे विज़िटिंग कार्ड दिखाएँ',
		problem: 'डिज़ाइन सेव नहीं हो सका।',
		// on My business card, once it is saved (MyCard.svelte)
		waiting: 'किसी के आपके लिए बनाए डिज़ाइन आपका इंतज़ार कर रहे हैं।',
		look: 'इन्हें देखें',
		// designs a contact made for us (MyCard.svelte, ContactPage.svelte, card/design-offer.js)
		offered: '{name} ने आपके लिए विज़िटिंग कार्ड के डिज़ाइन बनाए हैं।',
		offeredNameless: 'एक संपर्क ने आपके लिए विज़िटिंग कार्ड के डिज़ाइन बनाए हैं।',
		offeredNamed: '{name} ने आपके लिए विज़िटिंग कार्ड के डिज़ाइन बनाए हैं: “{set}”।',
		// designs we made for a contact (ContactPage.svelte)
		sent: 'आपने इस संपर्क के लिए विज़िटिंग कार्ड के डिज़ाइन बनाए हैं।',
		sentNamed: 'आपने इस संपर्क के लिए विज़िटिंग कार्ड के डिज़ाइन बनाए हैं: “{set}”।',
		withdraw: 'इन्हें वापस लें',
		sendDesigns: 'डिज़ाइन भेजें',
		// the maker (ShareDesigns.svelte)
		share: 'डिज़ाइन शेयर करें',
		shareTitle: 'अपने डिज़ाइन शेयर करें',
		shareLead: 'आपके डिज़ाइन एक संग्रह के रूप में: जिसे भी यह मिलता है, उसे हर डिज़ाइन अपने कार्ड के साथ दिखता है, और जो पसंद आए वह लिया जा सकता है। सिर्फ़ डिज़ाइन जाते हैं, आपके कार्ड का कुछ नहीं।',
		noDesigns: 'अभी आपका अपना कोई डिज़ाइन नहीं है: खुद बनाया डिज़ाइन “डिज़ाइन” टैब पर “{where}” से इंपोर्ट करें। नीचे ऐप के किसी डिज़ाइन की सिफ़ारिश की जा सकती है।',
		toDesign: 'मेरे कार्ड के डिज़ाइन पर जाएँ',
		shareLeadApp: 'उन्हें एक लिंक मिलता है, हर डिज़ाइन अपने कार्ड के साथ दिखता है, और जो पसंद आए वह लिया जा सकता है। सिर्फ़ डिज़ाइन जाते हैं, आपके कार्ड का कुछ नहीं।',
		// the app's own designs, recommended (card/design-set.js builtinDesigns)
		appDesigns: 'ऐप के किसी डिज़ाइन की सिफ़ारिश करें',
		appLead: 'ये हर deContact में हैं: साथ में सिर्फ़ यह जाता है कि कौन-सा। पुराने ऐप वाले को नया डिज़ाइन शायद न दिखे।',
		recommend: '“{name}” की सिफ़ारिश करें',
		tooMany: 'एक व्यक्ति या एक लिंक के संग्रह में ज़्यादा से ज़्यादा {count} डिज़ाइन आ सकते हैं।',
		tooManyPublic: 'एक संग्रह में ज़्यादा से ज़्यादा {count} डिज़ाइन आ सकते हैं।',
		shareLeadContact: '{name} के लिए: उन्हें हर डिज़ाइन अपने कार्ड के साथ दिखता है, और जो पसंद आए वह लिया जा सकता है। सिर्फ़ डिज़ाइन जाते हैं, आपके कार्ड का कुछ नहीं।',
		to: 'किसके लिए',
		toAnybody: 'जिसके पास भी लिंक हो',
		toAnybodyHelp: 'आपको एक लिंक मिलता है, जिसे आगे भेजना आपका काम है।',
		toContactHelp: 'आगे भेजने के लिए कोई लिंक नहीं: डिज़ाइन उनके विज़िटिंग कार्ड वाले पेज पर दिखते हैं, उनके हर डिवाइस पर।',
		toPublic: 'सबके लिए: सार्वजनिक संग्रह',
		toPublicHelp: 'IPFS पर एक संग्रह: जिसके पास भी इसका लिंक या CID है, उसे डिज़ाइन दिखते हैं, और इसे वापस नहीं लिया जा सकता। आपके डिवाइस ऑनलाइन रहने पर इसे उपलब्ध कराते हैं।',
		publish: 'संग्रह पब्लिश करें',
		publishing: 'पब्लिश हो रहा है…',
		setName: 'संग्रह का नाम (वैकल्पिक)',
		setNamePlaceholder: 'जैसे सितार वाले कार्ड',
		include: '“{name}” शामिल करें',
		designName: 'इस डिज़ाइन का नाम',
		fonts: 'डिज़ाइन के फ़ॉन्ट साथ जाते हैं, सिर्फ़ लैटिन अक्षरों, अंकों और विराम चिह्नों तक सीमित। उनके लाइसेंस में इसकी अनुमति होनी चाहिए।',
		fontsNarrow: 'एक फ़ॉन्ट सभी लैटिन अक्षरों के लिए बहुत बड़ा है: सिर्फ़ आपके अपने कार्ड के अक्षर साथ जाते हैं। बाकी अक्षर सिस्टम फ़ॉन्ट में दिखते हैं।',
		create: 'लिंक बनाएँ',
		creating: 'लिंक बन रहा है…',
		sendTo: '{name} को भेजें',
		sending: 'भेजा जा रहा है…',
		sentTo: 'डिज़ाइन {name} के पास जा रहे हैं। वे उनके विज़िटिंग कार्ड वाले पेज पर दिखेंगे।',
		heldFor: 'डिज़ाइन एक रिले के पास हैं: {name} को ये तब भी दिखेंगे जब यह डिवाइस ऑफ़लाइन हो।',
		notHeldFor: 'अभी किसी रिले ने डिज़ाइन नहीं लिए हैं: {name} को ये तभी दिखेंगे जब यह डिवाइस ऑनलाइन हो।',
		tooLarge: 'इनमें से एक डिज़ाइन इतना बड़ा है कि लिंक से नहीं भेजा जा सकता।',
		createProblem: 'लिंक नहीं बन सका।',
		link: 'डिज़ाइन का लिंक',
		copy: 'लिंक कॉपी करें',
		copied: 'लिंक कॉपी हो गया',
		send: 'लिंक शेयर करें',
		shareText: 'आपके लिए विज़िटिंग कार्ड के डिज़ाइन',
		handing: 'डिज़ाइन रिले को सौंपे जा रहे हैं…',
		held: 'डिज़ाइन एक रिले के पास हैं: इस डिवाइस के ऑफ़लाइन रहने पर भी लिंक चलता है।',
		notHeld: 'अभी किसी रिले ने डिज़ाइन नहीं लिए हैं: लिंक तभी चलता है जब यह डिवाइस ऑनलाइन हो।',
		done: 'हो गया'
	},
	// a collection of designs on IPFS (#240, card/design-collection.js, DesignCollection.svelte)
	collection: {
		// the page Designs (#324): discover, yours, share
		backToCard: 'मेरे विज़िटिंग कार्ड पर वापस',
		backToDesigns: 'सभी डिज़ाइन',
		designsTitle: 'डिज़ाइन',
		designsLead: 'आपके विज़िटिंग कार्ड के लिए डिज़ाइन: नए खोजें, अपने देखें, और आगे भेजें।',
		discover: 'एक्सप्लोर करें',
		pasteHint: 'किसी संग्रह का लिंक इस पेज पर कहीं भी पेस्ट करने पर खुल जाता है।',
		cidDetails: 'विवरण: CID से संग्रह खोलें',
		details: 'विवरण',
		yours: 'आपके डिज़ाइन',
		yoursNone: 'आपने अभी कोई संग्रह पब्लिश नहीं किया है। अपना डिज़ाइन “डिज़ाइन इंपोर्ट करें” से विज़िटिंग कार्ड पर आता है।',
		shareTitle: 'शेयर और पब्लिश करें',
		shareLead: 'अपने डिज़ाइन किसी एक व्यक्ति को दें, लिंक से आगे भेजें, या सबके लिए संग्रह के रूप में पब्लिश करें। किसके लिए, यह डायलॉग पूछता है।',
		title: 'डिज़ाइन का संग्रह',
		titleNamed: 'डिज़ाइन: {name}',
		cid: 'संग्रह का CID या लिंक',
		notACid: 'यह न किसी संग्रह का CID है, न ऐसा लिंक जिसमें CID हो।',
		open: 'दिखाएँ',
		noGateway: 'संग्रह उन रिले और डिवाइस से आता है जिनसे आपका ऐप कनेक्ट है, और उसके CID से जाँचा जाता है। इसके लिए किसी वेब सर्वर से नहीं पूछा जाता।',
		mine: 'आपके पब्लिश किए संग्रह',
		publishedAt: '{date} को पब्लिश किया गया',
		opened: 'हाल में खोले गए',
		openedAt: 'पिछली बार {date} को',
		forget: '“{name}” को सूची से हटाएँ',
		openedPrivate: 'यह सूची सिर्फ़ आपके लिए है: यह आपके कार्ड पर सील होकर रहती है और आपके हर डिवाइस पर दिखती है, पर किसी संपर्क को नहीं मिलती।',
		appCollections: 'ऐप के अपने संग्रह',
		christmas: 'क्रिसमस: सात इलाकों के सात डिज़ाइन',
		// a collection of one's own: how it comes about, and how it is passed on (DesignCollection.svelte)
		publishTitle: 'अपना संग्रह पब्लिश करें',
		publishStep1: 'अपने डिज़ाइन SVG फ़ाइलों के रूप में अपने विज़िटिंग कार्ड के “डिज़ाइन” टैब पर “{where}” से इंपोर्ट करें, कई एक साथ भी। वे “मेरे डिज़ाइन” में चले जाते हैं, आपके विज़िटिंग कार्ड जैसे हैं वैसे रहते हैं। फिर “{share}” खोलें: वहाँ आपके सभी डिज़ाइन चुनने के लिए मौजूद हैं।',
		publishStep2: '“किसके लिए” में “{to}” चुनें। डिज़ाइन पर निशान लगाएँ, संग्रह को नाम दें, पब्लिश करें।',
		publishStep3: 'आपको एक लिंक और CID मिलता है। लिंक मैसेंजर या ईमेल से भेजें: उसे खोलने वाले को हर डिज़ाइन अपने कार्ड के साथ दिखता है। CID से भी संग्रह खुलता है, इस पेज पर “विवरण” में।',
		publishFinal: 'पब्लिश किया गया संग्रह न वापस लिया जा सकता है, न बदला जा सकता है: बदला हुआ संग्रह एक नया संग्रह होता है, नए CID के साथ।',
		toImport: 'डिज़ाइन इंपोर्ट करें',
		looking: 'संग्रह खोजा जा रहा है…',
		incomplete: 'इस संग्रह के {count} डिज़ाइन नहीं मिले। हो सकता है उन्हें रखने वाला डिवाइस ऑफ़लाइन हो: बाद में फिर से कोशिश करें।',
		empty: 'इस संग्रह में कोई डिज़ाइन नहीं है।',
		link: 'संग्रह का लिंक',
		cidIs: 'CID: {cid}',
		another: 'कोई और संग्रह खोलें',
		publishedHeld: 'आपके डिवाइस ऑनलाइन रहने पर संग्रह उपलब्ध कराते हैं, और वे सब भी जिन्होंने इसे देखा है। आपके कार्ड में इसका पता दर्ज है, इसलिए जो रिले आपकी पता पुस्तिका रखते हैं वे इसे भी रखते हैं, आपके डिवाइस ऑफ़लाइन होने पर भी।',
		problem: {
			'not-found': 'संग्रह नहीं मिला। हो सकता है उसे रखने वाला डिवाइस ऑफ़लाइन हो, और कोई रिले उसे न रखता हो: बाद में फिर से कोशिश करें।',
			'not-a-collection': 'यह CID किसी और चीज़ का है, डिज़ाइन के संग्रह का नहीं।',
			'too-large': 'यह संग्रह तय सीमा से बड़ा है।',
			'not-json': 'यह CID किसी और चीज़ का है, डिज़ाइन के संग्रह का नहीं।',
			cid: 'यह किसी संग्रह का CID नहीं है।'
		},
		refused: {
			'too-large': '“{name}” नहीं दिखाया गया: यह डिज़ाइन की तय सीमा से बड़ा है।',
			'not-a-design': '“{name}” नहीं दिखाया गया: यह विज़िटिंग कार्ड का डिज़ाइन नहीं है।',
			'not-json': '“{name}” नहीं दिखाया गया: यह विज़िटिंग कार्ड का डिज़ाइन नहीं है।',
			'not-found': '“{name}” नहीं मिला।',
			cid: '“{name}” नहीं दिखाया गया: इसकी फ़ाइल वह नहीं है जो इसका CID बताता है।'
		}
	},
	moved: {
		title: 'आमंत्रण दूसरे टैब में आगे बढ़ रहा है',
		text: 'आपने आमंत्रण लिंक दोबारा खोला है। वह वहीं आगे बढ़ रहा है, उसी पहचान के साथ; यह टैब बंद किया जा सकता है।'
	},
	vcard: {
		save: 'मेरे संपर्कों में सेव करें (vCard)',
		export: 'vCard एक्सपोर्ट करें',
		help: 'आपके फ़ोन की अपनी पता पुस्तिका के लिए एक कॉपी। यह कॉपी अपने आप अपडेट नहीं होती: deContact में कार्ड अपडेट होता रहता है।',
		// the card as a picture and as a vCard, through the phone's share sheet (VCardButton.svelte)
		share: 'तस्वीर और vCard शेयर करें',
		// under the buttons on one's own card
		helpMine: 'उनके लिए जिनके पास deContact नहीं है। यह कॉपी अपने आप अपडेट नहीं होती: deContact में कार्ड अपडेट होता रहता है।',
		note: 'deContact से सेव किया गया। वहाँ हमेशा अपडेट रहता है: {link}',
		noteNoLink: 'deContact से सेव किया गया। वहाँ यह हमेशा अपडेट रहता है।'
	},
	// a business card on the whole screen (CardViewer.svelte)
	viewer: {
		open: '{name} का विज़िटिंग कार्ड पूरी स्क्रीन पर दिखाएँ',
		close: 'बंद करें',
		languages: 'इस कार्ड की भाषाएँ',
		defaultLanguage: 'जैसा लिखा गया है',
		yourCardFor: '{name} के लिए आपका कार्ड',
		yourCard: 'आपका कार्ड',
		// a card with two sides and a melody (card-template/builtins.js EXTRAS)
		openMine: 'अपना विज़िटिंग कार्ड पूरी स्क्रीन पर दिखाएँ',
		cover: 'विज़िटिंग कार्ड का कवर',
		coverOf: '{name} के विज़िटिंग कार्ड का कवर',
		turnToCard: 'कार्ड पलटें: विज़िटिंग कार्ड',
		turnToCover: 'कार्ड पलटें: कवर',
		tapToTurn: 'पलटने के लिए कार्ड पर टैप करें',
		playMelody: 'धुन चलाएँ',
		stopMelody: 'धुन रोकें',
		// a sound and a film of the card, by IPFS address (card/media.js, #236): fetched only after a tap
		playSound: 'इस कार्ड का साउंड चलाएँ ({size})',
		stopSound: 'साउंड रोकें',
		playFilm: 'इस कार्ड का वीडियो चलाएँ ({size})',
		closeFilm: 'वीडियो बंद करें',
		film: 'विज़िटिंग कार्ड का वीडियो',
		fetchingSound: 'साउंड लाया जा रहा है… {percent} %',
		fetchingFilm: 'वीडियो लाया जा रहा है… {percent} %',
		soundNotFound: 'साउंड अभी नहीं मिल रहा: मालिक का कोई डिवाइस ऑनलाइन नहीं है, और कोई रिले इसे नहीं रखता।',
		filmNotFound: 'वीडियो अभी नहीं मिल रहा: मालिक का कोई डिवाइस ऑनलाइन नहीं है, और कोई रिले इसे नहीं रखता।',
		soundRefused: 'साउंड नहीं चलाया गया: फ़ाइल वह नहीं है जो कार्ड बताता है।',
		filmRefused: 'वीडियो नहीं चलाया गया: फ़ाइल वह नहीं है जो कार्ड बताता है।'
	},
	// installing the app (InstallApp.svelte, lib/pwa/install.js, #146)
	install: {
		button: 'deContact इंस्टॉल करें',
		why: 'तब आपके संपर्कों के अपडेट आप तक पहुँचते हैं, यह टैब बंद होने के बाद भी।',
		secureFirst: 'पहले अपनी पता पुस्तिका को पासकी से सुरक्षित करें। iPhone पर इंस्टॉल किया गया ऐप खाली शुरू होता है और उसी पासकी से खुलता है।',
		// where the installed app shares the browser's storage (Chrome, Android)
		secureFirstHere: 'पहले अपनी पता पुस्तिका को पासकी से सुरक्षित करें: तब तक वह सिर्फ़ इस टैब में है, और इंस्टॉल किया गया ऐप उसके बिना खुलेगा।',
		wait: 'आपकी पता पुस्तिका एक रिले तक जा रही है। इंस्टॉल किया गया ऐप उसे वहीं से लेता है, इसलिए इंस्टॉल का विकल्प उसके पहुँचने के बाद मिलेगा।',
		iosAfter: 'होम स्क्रीन वाला ऐप खाली शुरू होता है। उसे पासकी “{passkey}” से खोलें: आपकी पता पुस्तिका नेटवर्क से वापस आ जाएगी।',
		iosAfterNameless: 'होम स्क्रीन वाला ऐप खाली शुरू होता है। उसे उस पासकी से खोलें जिससे आपने अपनी पता पुस्तिका सुरक्षित की थी: वह नेटवर्क से वापस आ जाएगी।',
		// Safari 26 and later (install.js iosInstallSteps)
		iosMenu: 'Safari में पते के पास तीन बिंदुओं या तीन लाइनों वाले बटन पर टैप करें, फिर “शेयर करें” (Share) पर। सूची में नीचे स्क्रॉल करें और “होम स्क्रीन में जोड़ें” (Add to Home Screen) पर टैप करें।',
		// Safari before 26
		iosShare: 'Safari में बार के “शेयर करें” (Share, तीर वाला चौकोर) पर टैप करें, फिर “होम स्क्रीन में जोड़ें” (Add to Home Screen) पर।',
		// another browser on iOS, or no Safari version said: both ways
		ios: 'Safari में “शेयर करें” (Share) पर टैप करें: तीर वाला चौकोर, या पहले पते के पास तीन लाइनों या तीन बिंदुओं वाला बटन, फिर “शेयर करें”। सूची में नीचे स्क्रॉल करें और “होम स्क्रीन में जोड़ें” (Add to Home Screen) पर टैप करें।',
		// Android, where the browser offered no install dialog: its menu (install.js androidBrowser)
		android: {
			samsung: 'Samsung Internet में एड्रेस बार के इंस्टॉल आइकन पर टैप करें। अगर वह न हो, तो मेनू खोलें (नीचे दाईं ओर ≡), फिर “पेज को इसमें जोड़ें” (Add page to) और “होम स्क्रीन” (Home screen)।',
			chrome: 'Chrome में मेनू खोलें (ऊपर दाईं ओर ⋮) और “ऐप इंस्टॉल करें” (Install app) या “होम स्क्रीन में जोड़ें” (Add to Home screen) पर टैप करें। अगर वहाँ “ऐप खोलें” (Open app) लिखा है, तो deContact पहले से इंस्टॉल है।',
			firefox: 'Firefox में मेनू खोलें (⋮) और “ऐप को होम स्क्रीन में जोड़ें” (Add app to Home screen) या “इंस्टॉल करें” (Install) पर टैप करें।',
			other: 'अपने ब्राउज़र का मेनू खोलें और “ऐप इंस्टॉल करें” (Install app) या “होम स्क्रीन में जोड़ें” (Add to Home screen) पर टैप करें।'
		},
		// an app's own browser (Telegram's, Instagram's): the phone's browser installs
		browser: 'किसी ऐप का बिल्ट-इन ब्राउज़र deContact इंस्टॉल नहीं कर सकता; आपके फ़ोन का ब्राउज़र कर सकता है। deContact वहाँ खोलें और अपनी पासकी से साइन इन करें।',
		browserSecureFirst: 'किसी ऐप का बिल्ट-इन ब्राउज़र deContact इंस्टॉल नहीं कर सकता; आपके फ़ोन का ब्राउज़र कर सकता है। पहले अपनी पता पुस्तिका को पासकी से सुरक्षित करें, फिर deContact वहाँ खोलें और उसी से साइन इन करें।'
	},
	// a new version is out while the app runs (#121, UpdateBanner.svelte)
	update: {
		ready: 'deContact का नया वर्शन तैयार है।',
		reload: 'रीलोड करें',
		secureFirst: 'पहले अपनी पता पुस्तिका सुरक्षित करें, फिर रीलोड करें: तब तक वह सिर्फ़ इस टैब में है।',
		secure: 'पासकी से सुरक्षित करें',
		busy: 'पासकी बन रही है…',
		notNow: 'अभी नहीं'
	},
	// the section of a new photo (PhotoCrop.svelte)
	photoCrop: {
		title: 'फ़ोटो का हिस्सा चुनें',
		hint: 'फ़ोटो को खिसकाने के लिए खींचें। ज़ूम करने के लिए पिंच करें, स्क्रॉल करें या स्लाइडर इस्तेमाल करें; कीबोर्ड पर तीर वाली कुंजियाँ उसे खिसकाती हैं और + तथा − ज़ूम करते हैं।',
		section: 'फ़ोटो का हिस्सा',
		zoom: 'ज़ूम',
		opening: 'फ़ोटो खुल रही है…',
		use: 'फ़ोटो लगाएँ',
		using: 'फ़ोटो तैयार हो रही है…'
	}
};
