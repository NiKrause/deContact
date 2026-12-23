/**
 * The terms of use, the privacy policy and the imprint, in German and English. Drafts written
 * from what the code does (how-it-works.md); a lawyer reviews them before they are relied on.
 * German is the binding version; the English one is a translation.
 *
 * A document is `{ title, updated, sections: [{ heading, body: (string | string[])[] }] }`:
 * a string is a paragraph, an array a list.
 */
import { INSTANCE } from '../instance.js';
import { PRIVACY_VERSION, TERMS_VERSION } from './legal.js';

/** the software every instance is built from, as its source names it */
const SOFTWARE = 'deContact';

/** an address as people write it: host and path, no scheme, no slash at the end */
const hostOf = ({ url }) => url.replace(/^https?:\/\//, '').replace(/\/$/, '');

const address = (o, lang) => [o.name, o.street, `${o.place}, ${o.country[lang]}`];
const email = (o, lang) => (o.email ? `${lang === 'de' ? 'E-Mail' : 'Email'}: ${o.email}` : '');
const contact = (o, lang) => [...address(o, lang), email(o, lang)].filter(Boolean).join(' · ');
/** a company's imprint: who represents it, its register entry, its VAT id */
const companyLines = (o, lang) =>
	o.kind === 'company'
		? [
				`${lang === 'de' ? 'Vertreten durch' : 'Represented by'}: ${o.representative}`,
				`${lang === 'de' ? 'Registergericht' : 'Register court'}: ${o.registerCourt}, ${o.register}`,
				...(o.vatId ? [`${lang === 'de' ? 'USt-IdNr.' : 'VAT ID'}: ${o.vatId}`] : [])
			]
		: [];
/** who answers for the content (§ 18(2) MStV): a person, or for a company its representative, at its address */
const responsible = (o, lang) =>
	(o.kind === 'company'
		? [o.representative, o.street, `${o.place}, ${o.country[lang]}`]
		: address(o, lang)
	).join(', ');
/** whom to ask about data protection: a company's representative, or the person */
/** whether the instance's passkeys belong to another domain than its own address (passkey-domains.js) */
const sharedPasskeys = (i) => Boolean(i.passkeyDomain) && i.passkeyDomain !== hostOf(i).split('/')[0];
/**
 * The former passkey domains at another address than the instance's own: whoever signs in
 * with a passkey of one has their browser ask that domain for its list of addresses.
 */
const formerElsewhere = (i) => (i.formerPasskeyDomains ?? []).filter((domain) => domain !== hostOf(i).split('/')[0]);
/** who serves a passkey domain's list of addresses */
const passkeyHost = (i, lang, domain = i.passkeyDomain) =>
	domain.endsWith('.github.io')
		? lang === 'de'
			? 'GitHub Pages, GitHub Inc., USA, zertifiziert nach dem EU-US Data Privacy Framework'
			: 'GitHub Pages, GitHub Inc., USA, certified under the EU-US Data Privacy Framework'
		: lang === 'de'
			? `betrieben von ${i.passkeyDomainOperator}`
			: `run by ${i.passkeyDomainOperator}`;
const privacyContact = (o) => (o.kind === 'company' ? o.representative : o.name);

const de = (i) => {
	const N = i.name;
	const host = hostOf(i);
	const source = hostOf({ url: i.source });
	return {
		terms: {
			title: 'Nutzungsbedingungen',
			updated: TERMS_VERSION,
			sections: [
				{
					heading: `1. Wer ${N} anbietet`,
					body: [
						`${N} wird ${i.operator.kind === 'company' ? '' : 'privat und '}unentgeltlich angeboten von: ${contact(i.operator, 'de')}.`,
						`Diese Bedingungen gelten für die Web-App unter ${host} und die installierte App (PWA). Für die Verbindung zwischen den Geräten nutzt ${N} Relays der Le Space UG (haftungsbeschränkt), die dafür kostenlos mitgenutzt werden können; jeder kann auch eigene Relays betreiben.`
					]
				},
				{
					heading: `2. Was ${N} ist`,
					body: [
						`${N} ist ein Adressbuch, das in deinem Browser läuft. Du tauschst Visitenkarten per QR-Code aus; deine Kontakte bekommen Änderungen deiner Karte von selbst. Es gibt kein Konto und keinen Server, der deine Daten verwaltet: Dein Adressbuch liegt auf deinem Gerät, Karten werden Ende-zu-Ende verschlüsselt zwischen den Geräten übertragen.`,
						`${N === SOFTWARE ? `${N} ist` : `${N} beruht auf ${SOFTWARE}, einer`} experimentelle${N === SOFTWARE ? '' : 'n'} Open-Source-Software (MIT-Lizenz) in Entwicklung. Funktionen können sich ändern, wegfallen oder Fehler haben.`
					]
				},
				{
					heading: '3. Kein Anspruch auf Verfügbarkeit',
					body: [
						'Die App wird ohne Entgelt und nach bestem Bemühen bereitgestellt, die Relays ebenso. Es besteht kein Anspruch darauf, dass sie jederzeit erreichbar sind, dass Karten zu einem bestimmten Zeitpunkt ankommen oder dass der Dienst dauerhaft angeboten wird.'
					]
				},
				{
					heading: '4. Deine Verantwortung für den Zugang',
					body: [
						'Dein Adressbuch öffnet ein Passkey auf deinem Gerät oder in deinem Passwort-Manager. Der Anbieter hat keinen Zugang dazu und kann es nicht wiederherstellen. Verlierst du alle Passkeys und deine Wiederherstellungswörter, ist das Adressbuch verloren.',
						'Lege deshalb einen zweiten Passkey an, verknüpfe ein weiteres Gerät oder bewahre deine Wiederherstellungswörter bzw. die Tresor-Datei sicher auf.'
					]
				},
				{
					heading: '5. Deine Inhalte',
					body: [
						'Was auf deiner Visitenkarte steht und mit wem du sie teilst, bestimmst du. Du bist dafür verantwortlich, dass du diese Angaben teilen darfst.',
						'Kontakte, die du von Hand anlegst, und Notizen zu Kontakten bleiben bei dir. Lege Angaben über andere Personen nur an, wenn du dazu berechtigt bist.',
						'Eigene Designs und Schriften lädst du nur hoch, wenn ihre Lizenz das erlaubt.'
					]
				},
				{
					heading: '6. Was nicht erlaubt ist',
					body: [
						[
							'Massenhafte oder unerwünschte Kontaktanfragen (Spam)',
							'sich als eine andere Person auszugeben',
							'rechtswidrige Inhalte zu verbreiten',
							`die Relays zu überlasten, anzugreifen oder für andere Zwecke als ${N} zu nutzen`
						],
						'Bei Verstößen können Geräte oder Adressbücher von den Relays ausgeschlossen werden.'
					]
				},
				{
					heading: '7. Haftung',
					body: [
						`Da ${N} unentgeltlich überlassen wird, haftet der Anbieter nur für Vorsatz und grobe Fahrlässigkeit. Für Schäden an Leben, Körper oder Gesundheit und nach dem Produkthaftungsgesetz haftet er nach den gesetzlichen Vorschriften. Im Übrigen ist die Haftung ausgeschlossen, soweit das Gesetz es zulässt.`,
						'Für Datenverluste haftet der Anbieter nur in dem Umfang, in dem sie bei Sicherung nach Abschnitt 4 nicht eingetreten wären.',
						'Für Mängel der App haftet der Anbieter nur, wenn er sie arglistig verschwiegen hat (§§ 524, 600 BGB).'
					]
				},
				{
					heading: '8. Quellcode',
					body: [
						`Der Quellcode von ${SOFTWARE} steht unter der MIT-Lizenz (${source}). Danach wird die Software bereitgestellt, wie sie ist, ohne Gewährleistung jeder Art. Diese Bedingungen regeln die Nutzung der vom Anbieter bereitgestellten App; wer den Code oder ein Relay selbst betreibt, tut das nach der MIT-Lizenz und in eigener Verantwortung.`
					]
				},
				{
					heading: '9. Änderungen',
					body: [
						`Ändern sich diese Bedingungen, fragt dich ${N} beim nächsten Öffnen erneut. Das Datum oben nennt die geltende Fassung.`
					]
				},
				{
					heading: '10. Recht',
					body: [
						'Es gilt deutsches Recht. Bist du Verbraucher, bleiben dir die zwingenden Schutzvorschriften des Staates, in dem du lebst, erhalten.',
						'Der Anbieter ist weder bereit noch verpflichtet, an Streitbeilegungsverfahren vor einer Verbraucherschlichtungsstelle teilzunehmen.'
					]
				}
			]
		},
		privacy: {
			title: 'Datenschutzerklärung',
			updated: PRIVACY_VERSION,
			sections: [
				{
					heading: 'Kurz gesagt',
					body: [
						[
							'Kein Konto, keine Cookies, kein Tracking, keine Werbung.',
							'Dein Adressbuch liegt auf deinem Gerät. Visitenkarten sind Ende-zu-Ende verschlüsselt: Nur du und die Kontakte, denen du sie gibst, können sie lesen. Der Anbieter kann sie nicht lesen.',
							'Relays verbinden Geräte und halten verschlüsselte Kopien bereit, wenn du offline bist. Dabei fallen technische Verbindungsdaten an (IP-Adresse, Geräte-ID).'
						]
					]
				},
				{
					heading: '1. Verantwortlicher',
					body: [
						[contact(i.operator, 'de'), ...companyLines(i.operator, 'de').slice(0, 1)].join(' · '),
						`Ansprechpartner für den Datenschutz: ${privacyContact(i.operator)}, Anschrift wie oben.`
					]
				},
				{
					heading: '2. Was auf deinem Gerät bleibt',
					body: [
						'Im Speicher deines Browsers (IndexedDB, localStorage) liegen dein Adressbuch, dein Tresor (mit deinem Passkey verschlüsselt), deine Einstellungen und die Zustimmung zu diesen Bedingungen. Der Anbieter erhält davon nichts.',
						`Du löschst diese Daten, indem du die Websitedaten von ${N} in deinem Browser löschst oder die installierte App entfernst.`
					]
				},
				{
					heading: '3. Was beim Austausch übertragen wird',
					body: [
						'Tauschst du Karten mit jemandem, wird deine Karte (so viel, wie dein Kreis für diesen Kontakt zeigt) verschlüsselt in sein Adressbuch geschrieben, seine in deines. Anfragen gehen direkt von Gerät zu Gerät. Dein Kontakt erfährt dabei die ID deines Geräts im Netz (libp2p-Peer-ID) und, bei einer direkten Verbindung, deine IP-Adresse.',
						'Rechtsgrundlage ist die Bereitstellung der von dir gewünschten Funktion (Art. 6 Abs. 1 lit. b DSGVO).'
					]
				},
				{
					heading: '4. Relays',
					body: [
						`Relays sind Server, die Geräte miteinander verbinden und Kopien der Adressbücher bereithalten, damit Änderungen auch ankommen, wenn ein Gerät offline war. ${N} nutzt Relays der Le Space UG (haftungsbeschränkt), betrieben bei Aleph Cloud (ein dezentrales Rechennetz mit Servern verschiedener Betreiber). Diese Relays dienen nicht nur ${N}; sie können kostenlos mitgenutzt werden. Du kannst auch eigene Relays betreiben, bei Aleph oder bei einem Hoster deiner Wahl.`,
						[
							'Gespeichert werden: verschlüsselte Einträge der Adressbücher und der Tresor-Einträge (lesbar nur mit den Schlüsseln der Beteiligten) und die Adressen dieser Datenbanken. Derzeit ohne feste Frist; vorgesehen ist, sie künftig nach etwa einer Woche zu löschen.',
							'Zeigst du einen Code mit „Sofort teilen“, liegt die Visitenkarte für diesen Code verschlüsselt auf dem Relay, damit sie auch ankommt, wenn dein Gerät offline ist. Lesen kann sie, wer den Code oder Link hat; die App nimmt sie 24 Stunden lang an. Ein Link „Für einen Post“ gilt eine Woche oder einen Monat, bis du ihn zurückziehst. Antworten darauf liegen dort ebenfalls verschlüsselt und sind nur für dich lesbar.',
							'Relays anderer: Hat ein Kontakt ein eigenes Relay eingetragen, nennen seine Visitenkarte und seine Einladungscodes es. Deine App verbindet sich dann auch mit diesem Relay, um ihn zu erreichen, bei einem Einladungslink schon beim Öffnen. Dabei verarbeitet dessen Betreiber deine IP-Adresse und die Peer-ID deines Geräts und erhält eine verschlüsselte Kopie deines Adressbuchs; lesen kann er sie nicht. Für ein solches Relay ist sein Betreiber verantwortlich, nicht der Anbieter dieser App. Trägst du selbst ein Relay ein, steht seine Adresse auf deiner Visitenkarte und in deinen Codes.',
							'Teilst du Designs für Visitenkarten per Link („Designs teilen“), liegen diese Designs verschlüsselt auf dem Relay, signiert mit deiner Kennung (DID). Lesen kann sie, wer den Link hat. Von deiner Visitenkarte geht dabei nichts mit.',
							'Bei der Verbindung verarbeitet werden: IP-Adresse, Peer-ID deines Geräts, Zeitpunkt der Verbindung, nur solange die Verbindung besteht. Die Relays führen keine Protokolle (Logs).'
						],
						'Rechtsgrundlage: Art. 6 Abs. 1 lit. b DSGVO (Bereitstellung des Dienstes) und lit. f (sicherer Betrieb).',
						...(i.relayStart
							? [
									`Ein eigenes Relay aus der App starten: Unter Einstellungen → Netzwerk kannst du mit „Relay starten“ ein eigenes Relay bei Aleph Cloud anlegen. Es wird aus deinem eigenen Konto bei Aleph bezahlt, und du bist sein Betreiber, nicht der Anbieter von ${N}. Dabei geschieht Folgendes:`,
									[
										'Öffnest du den Dialog, liest die App bei Aleph (unter anderem api.aleph.im), was ein Knoten kostet und welche Fassung des Relays die neueste ist. Um die Kosten auch in Euro zu zeigen, liest sie den Referenzkurs der Europäischen Zentralbank beim Dienst Frankfurter (api.frankfurter.dev). Beide sehen dabei deine IP-Adresse; Inhalte werden nicht übertragen.',
										'Verbindest du dein Konto über MetaMask, erfährt die App die Adresse dieses Kontos und fragt Aleph nach seinem Guthaben. Aleph sieht dabei diese Adresse zusammen mit deiner IP-Adresse. MetaMask ist ein Programm eines anderen Anbieters in deinem Browser; für das, was es verarbeitet, ist dieser verantwortlich.',
										'Startest du das Relay, bestätigst du in MetaMask einen Auftrag, den die App an das Aleph-Netz sendet. Der Auftrag ist dort öffentlich und dauerhaft lesbar: Er nennt die Adresse deines Kontos und die gemietete virtuelle Maschine. Die App wendet sich dazu an Alephs Vermittlung (scheduler.api.aleph.cloud), an die Liste der Rechenknoten (crns-list.aleph.sh) und an den Rechenknoten, auf dem die Maschine läuft. Dessen Betreiber, einer von vielen im Aleph-Netz, sieht deine IP-Adresse.',
										'Das neue Relay meldet seine Adressen öffentlich bei Aleph an, damit Apps es finden. Die App trägt es als dein eigenes Relay ein: Seine Adresse steht dann auf deiner Visitenkarte und in deinen Codes, wie oben bei eingetragenen Relays beschrieben.',
										'Auf diesem Gerät merkt sich die App, welches Relay du gestartet hast und mit welchem Konto. Damit zeigt sie unter Einstellungen → Netzwerk, wie lange das Guthaben reicht; dazu fragt sie Aleph (api.aleph.im) nach Guthaben und Preis.'
									],
									'Rechtsgrundlage dafür: Art. 6 Abs. 1 lit. b DSGVO (Bereitstellung der von dir gewünschten Funktion).'
								]
							: [])
					]
				},
				{
					heading: '5. Hosting der App',
					body: [
						i.hosting === 'aleph'
							? `Die App wird über Aleph Cloud ausgeliefert: Ihre Dateien liegen im IPFS-Netz, und ${host} zeigt auf ein Gateway von Aleph (ipfs.public.aleph.sh), betrieben in einem dezentralen Rechennetz mit Servern verschiedener Betreiber. Beim Laden verarbeitet das Gateway deine IP-Adresse und technische Angaben des Browsers. Die DNS-Einträge der Adresse verwaltet Cloudflare; die Verbindung zur App läuft nicht über Cloudflare. Rechtsgrundlage: Art. 6 Abs. 1 lit. f DSGVO (Auslieferung der App).`
							: 'Die App wird über GitHub Pages ausgeliefert (GitHub Inc., USA). Beim Laden verarbeitet GitHub deine IP-Adresse und technische Angaben des Browsers in Server-Protokollen. GitHub ist nach dem EU-US Data Privacy Framework zertifiziert. Rechtsgrundlage: Art. 6 Abs. 1 lit. f DSGVO (Auslieferung der App).',
						...(sharedPasskeys(i)
							? [
									`Passkeys dieser App gehören zu ${i.passkeyDomain}, damit derselbe Passkey auch in anderen Apps dieser Art dein Adressbuch öffnet. Wenn du einen Passkey anlegst oder dich damit anmeldest, ruft dein Browser dazu die Liste der zugelassenen Adressen von ${i.passkeyDomain} ab (${passkeyHost(i, 'de')}). Dabei werden deine IP-Adresse und technische Angaben des Browsers verarbeitet. Rechtsgrundlage: Art. 6 Abs. 1 lit. f DSGVO (Anmeldung mit Passkey).`
								]
							: []),
						...formerElsewhere(i).map(
							(domain) =>
								`Passkeys dieser App gehörten früher zu ${domain}. Wenn du dich mit einem solchen Passkey anmeldest, ruft dein Browser die Liste der zugelassenen Adressen von ${domain} ab (${passkeyHost(i, 'de', domain)}). Dabei werden deine IP-Adresse und technische Angaben des Browsers verarbeitet. Die App bietet dir danach einen Passkey für ${i.passkeyDomain} an, der dein Adressbuch von da an öffnet. Rechtsgrundlage: Art. 6 Abs. 1 lit. f DSGVO (Anmeldung mit Passkey).`
						)
					]
				},
				{
					heading: '6. Suche nach Relays',
					body: [
						'Beim Start fragt die App die öffentliche Schnittstelle von Aleph (api.aleph.im, ersatzweise api2.aleph.im und api3.aleph.im) nach den Adressen der Relays, bei einem Fehlschlag auch später noch einmal. Dabei sieht Aleph deine IP-Adresse; Inhalte werden nicht übertragen.'
					]
				},
				{
					heading: '7. Direkte Verbindungen (WebRTC)',
					body: [
						'Damit zwei Geräte sich direkt verbinden können, fragt die App STUN-Server von Google (stun.l.google.com) und Twilio (global.stun.twilio.com) nach der öffentlichen Adresse deines Geräts. Diese Dienste sehen deine IP-Adresse, keine Inhalte. Unter Einstellungen → Netzwerk → WebRTC kannst du direkte Verbindungen abschalten; dann laufen alle Verbindungen über die Relays.'
					]
				},
				{
					heading: '8. Passkeys und Kamera',
					body: [
						`Passkeys verwaltet dein Betriebssystem oder Passwort-Manager (z. B. Apple, Google, Microsoft). ${N} erhält nur den öffentlichen Schlüssel und einen Wert, mit dem es deinen Tresor öffnet; beides bleibt auf deinem Gerät.`,
						'Die Kamera wird nur zum Lesen von QR-Codes verwendet; die Bilder verlassen dein Gerät nicht.'
					]
				},
				{
					heading: '9. Deine Rechte',
					body: [
						'Du hast das Recht auf Auskunft, Berichtigung, Löschung, Einschränkung der Verarbeitung, Datenübertragbarkeit und Widerspruch (Art. 15–21 DSGVO). Die meisten Daten liegen nur auf deinem Gerät und bei deinen Kontakten; die Kopien auf den Relays sind verschlüsselt. Einen Kontakt entfernst du in der App, „Nicht mehr teilen“ nimmt deine Karte aus seinem Adressbuch. Für alles Weitere schreib an die oben genannte Adresse.',
						'Du kannst dich bei einer Aufsichtsbehörde beschweren, zum Beispiel beim Bayerischen Landesamt für Datenschutzaufsicht (BayLDA), Promenade 18, 91522 Ansbach.'
					]
				},
				{
					heading: '10. Änderungen',
					body: ['Ändert sich diese Erklärung, steht das neue Datum oben.']
				}
			]
		},
		imprint: {
			title: 'Impressum',
			updated: TERMS_VERSION,
			sections: [
				{
					heading: 'Angaben gemäß § 5 DDG',
					body: [
						...address(i.operator, 'de'),
						...companyLines(i.operator, 'de'),
						email(i.operator, 'de')
					].filter(Boolean)
				},
				{
					heading: 'Verantwortlich für den Inhalt nach § 18 Abs. 2 MStV',
					body: [responsible(i.operator, 'de')]
				},
				{
					heading: 'Hinweis',
					body: [
						N === SOFTWARE && i.operator.kind === 'person'
							? `${N} ist ein privates, unentgeltliches Open-Source-Projekt (MIT-Lizenz). Quellcode: ${source}.`
							: `${N} ist ein ${i.operator.kind === 'company' ? `unentgeltliches Angebot der ${i.operator.name}` : 'privates, unentgeltliches Angebot'}, gebaut aus der Open-Source-Software ${SOFTWARE} (MIT-Lizenz). Quellcode: ${source}.`
					]
				}
			]
		}
	};
};

const en = (i) => {
	const N = i.name;
	const host = hostOf(i);
	const source = hostOf({ url: i.source });
	return {
		terms: {
			title: 'Terms of use',
			updated: TERMS_VERSION,
			sections: [
				{
					heading: `1. Who offers ${N}`,
					body: [
						`${N} is offered ${i.operator.kind === 'company' ? '' : 'privately and '}free of charge by: ${contact(i.operator, 'en')}.`,
						`These terms apply to the web app at ${host} and the installed app (PWA). To connect devices, ${N} uses relays of Le Space UG (haftungsbeschränkt), which can be used for it free of charge; anybody can run relays of their own too. The German version is binding; this is a translation.`
					]
				},
				{
					heading: `2. What ${N} is`,
					body: [
						`${N} is an address book that runs in your browser. You exchange business cards by QR code; your contacts get the changes of your card by themselves. There is no account and no server that manages your data: your address book is on your device, and cards travel end-to-end encrypted between devices.`,
						`${N === SOFTWARE ? `${N} is` : `${N} is built on ${SOFTWARE},`} experimental open-source software (MIT licence) in development. Features may change, go away or have bugs.`
					]
				},
				{
					heading: '3. No promise of availability',
					body: [
						'The app is provided free of charge on a best-effort basis, and so are the relays. There is no claim that they are reachable at all times, that cards arrive at a certain time, or that the service is offered for good.'
					]
				},
				{
					heading: '4. Your access is in your hands',
					body: [
						'A passkey on your device or in your password manager opens your address book. The provider has no access to it and cannot restore it. If you lose every passkey and your recovery words, the address book is lost.',
						'So add a second passkey, link another device, or keep your recovery words or the vault file safe.'
					]
				},
				{
					heading: '5. Your content',
					body: [
						'You decide what is on your business card and with whom you share it, and you are responsible for being allowed to share it.',
						'Contacts you add by hand and notes on contacts stay with you. Add details of other people only where you are entitled to.',
						'Upload designs and fonts of your own only where their licence allows it.'
					]
				},
				{
					heading: '6. What is not allowed',
					body: [
						[
							'mass or unwanted contact requests (spam)',
							'pretending to be somebody else',
							'spreading unlawful content',
							`overloading or attacking the relays, or using them for anything but ${N}`
						],
						'On a violation, devices or address books may be excluded from the relays.'
					]
				},
				{
					heading: '7. Liability',
					body: [
						`As ${N} is provided free of charge, the provider is liable only for intent and gross negligence. Liability for injury to life, body or health and under the Product Liability Act follows the statutory rules. Otherwise liability is excluded as far as the law allows.`,
						'For loss of data the provider is liable only to the extent that it would not have occurred with the safeguards of section 4.',
						'For defects of the app the provider is liable only if they were fraudulently concealed (sections 524 and 600 of the German Civil Code).'
					]
				},
				{
					heading: '8. Source code',
					body: [
						`The source code of ${SOFTWARE} is under the MIT licence (${source}), under which the software is provided as is, without warranty of any kind. These terms govern the use of the app the provider offers; whoever runs the code or a relay themselves does so under the MIT licence and on their own responsibility.`
					]
				},
				{
					heading: '9. Changes',
					body: [
						`When these terms change, ${N} asks you again the next time you open it. The date at the top names the version in force.`
					]
				},
				{
					heading: '10. Law',
					body: [
						'German law applies. If you are a consumer, the mandatory protections of the country you live in remain yours.',
						'The provider is neither willing nor obliged to take part in dispute resolution before a consumer arbitration board.'
					]
				}
			]
		},
		privacy: {
			title: 'Privacy policy',
			updated: PRIVACY_VERSION,
			sections: [
				{
					heading: 'In short',
					body: [
						[
							'No account, no cookies, no tracking, no advertising.',
							'Your address book is on your device. Business cards are end-to-end encrypted: only you and the contacts you give them to can read them. The provider cannot read them.',
							'Relays connect devices and keep encrypted copies for when you are offline. That involves technical connection data (IP address, device ID).'
						]
					]
				},
				{
					heading: '1. Controller',
					body: [
						[contact(i.operator, 'en'), ...companyLines(i.operator, 'en').slice(0, 1)].join(' · '),
						`Contact for data protection: ${privacyContact(i.operator)}, address as above.`
					]
				},
				{
					heading: '2. What stays on your device',
					body: [
						"Your browser's storage (IndexedDB, localStorage) holds your address book, your vault (encrypted with your passkey), your settings and your acceptance of these terms. The provider receives none of it.",
						`You delete them by clearing ${N}'s site data in your browser, or by removing the installed app.`
					]
				},
				{
					heading: '3. What travels in an exchange',
					body: [
						"When you exchange cards with somebody, your card (as much as your circle for them shows) is written encrypted into their address book, theirs into yours. Requests go straight from device to device. Your contact learns your device's ID on the network (libp2p peer ID) and, on a direct connection, your IP address.",
						'Legal basis: providing the function you asked for (Art. 6(1)(b) GDPR).'
					]
				},
				{
					heading: '4. Relays',
					body: [
						`Relays are servers that connect devices and keep copies of address books, so that changes arrive after a device was offline. ${N} uses relays of Le Space UG (haftungsbeschränkt), run on Aleph Cloud (a decentralised compute network with servers of various operators). These relays do not serve ${N} alone; they can be used free of charge. You can also run relays of your own, on Aleph or at a host of your choice.`,
						[
							'Stored: encrypted entries of the address books and of the vault records (readable only with the keys of those involved), and the addresses of these databases. At present without a fixed period; the plan is to delete them after about a week.',
							'When you show a code with "Share right away", the business card for that code lies encrypted on the relay, so that it arrives while your device is offline too. Whoever has the code or link can read it; the app accepts it for 24 hours. A link "For a post" works for a week or a month, until you withdraw it. Answers to it lie there encrypted as well, readable only by you.',
							"Other people's relays: when a contact has entered a relay of their own, their business card and their invitation codes name it. Your app then connects to that relay too, to reach them; with an invitation link, as soon as you open it. Its operator processes your IP address and your device's peer ID and receives an encrypted copy of your address book, which they cannot read. That relay is its operator's responsibility, not this app's provider's. If you enter a relay yourself, its address is on your business card and in your codes.",
							'When you share business card designs by a link ("Share designs"), those designs lie encrypted on the relay, signed with your identifier (DID). Whoever has the link can read them. Nothing of your business card goes along.',
							"Processed on connection: IP address, your device's peer ID, time of the connection, only while the connection lasts. The relays keep no logs."
						],
						'Legal basis: Art. 6(1)(b) GDPR (providing the service) and (f) (secure operation).',
						...(i.relayStart
							? [
									`Starting a relay of your own from the app: under Settings → Network, “Start a relay” creates a relay of your own on Aleph Cloud. It is paid from your own account with Aleph, and you are its operator, not the provider of ${N}. This is what happens:`,
									[
										'When you open the dialog, the app reads from Aleph (api.aleph.im among others) what a node costs and which version of the relay is the newest. To show the costs in euros as well, it reads the reference rate of the European Central Bank from the service Frankfurter (api.frankfurter.dev). Both see your IP address; no content is sent.',
										'When you connect your account through MetaMask, the app learns the address of that account and asks Aleph for its credits. Aleph sees that address together with your IP address. MetaMask is a program of another provider in your browser; that provider is responsible for what it processes.',
										'When you start the relay, you confirm an order in MetaMask, which the app sends to the Aleph network. The order is public there and stays readable: it names the address of your account and the virtual machine you rent. For this the app turns to Aleph’s scheduler (scheduler.api.aleph.cloud), to the list of compute nodes (crns-list.aleph.sh) and to the compute node the machine runs on. Its operator, one of many in the Aleph network, sees your IP address.',
										'The new relay registers its addresses publicly with Aleph, so that apps find it. The app enters it as your own relay: its address is then on your business card and in your codes, as described above for relays you enter.',
										'On this device the app remembers which relay you started and with which account. With that it shows under Settings → Network how long the credits last; for this it asks Aleph (api.aleph.im) for the credits and the price.'
									],
									'Legal basis for this: Art. 6(1)(b) GDPR (providing the function you asked for).'
								]
							: [])
					]
				},
				{
					heading: '5. Hosting of the app',
					body: [
						i.hosting === 'aleph'
							? `The app is delivered through Aleph Cloud: its files are on the IPFS network, and ${host} points to a gateway of Aleph (ipfs.public.aleph.sh), run in a decentralised compute network with servers of various operators. When it loads, the gateway processes your IP address and technical details of your browser. Cloudflare manages the address's DNS records; the connection to the app does not go through Cloudflare. Legal basis: Art. 6(1)(f) GDPR (delivering the app).`
							: 'The app is delivered through GitHub Pages (GitHub Inc., USA). When it loads, GitHub processes your IP address and technical details of your browser in server logs. GitHub is certified under the EU-US Data Privacy Framework. Legal basis: Art. 6(1)(f) GDPR (delivering the app).',
						...(sharedPasskeys(i)
							? [
									`Passkeys of this app belong to ${i.passkeyDomain}, so that the same passkey opens your address book in other apps of this kind too. When you make a passkey or sign in with one, your browser fetches the list of the addresses allowed to use it from ${i.passkeyDomain} (${passkeyHost(i, 'en')}). Your IP address and technical details of your browser are processed. Legal basis: Art. 6(1)(f) GDPR (signing in with a passkey).`
								]
							: []),
						...formerElsewhere(i).map(
							(domain) =>
								`Passkeys of this app belonged to ${domain} before. When you sign in with such a passkey, your browser fetches the list of the addresses allowed to use it from ${domain} (${passkeyHost(i, 'en', domain)}). Your IP address and technical details of your browser are processed. The app then offers you a passkey for ${i.passkeyDomain}, which opens your address book from then on. Legal basis: Art. 6(1)(f) GDPR (signing in with a passkey).`
						)
					]
				},
				{
					heading: '6. Finding the relays',
					body: [
						"At start the app asks Aleph's public interface (api.aleph.im, or api2.aleph.im and api3.aleph.im in its place) for the relays' addresses, and again later when that fails. Aleph sees your IP address; no content is sent."
					]
				},
				{
					heading: '7. Direct connections (WebRTC)',
					body: [
						"For two devices to connect directly, the app asks STUN servers of Google (stun.l.google.com) and Twilio (global.stun.twilio.com) for your device's public address. They see your IP address, no content. Under Settings → Network → WebRTC you can switch direct connections off; then every connection goes through the relays."
					]
				},
				{
					heading: '8. Passkeys and the camera',
					body: [
						`Your operating system or password manager (e.g. Apple, Google, Microsoft) manages passkeys. ${N} receives only the public key and a value with which it opens your vault; both stay on your device.`,
						'The camera is used only to read QR codes; the pictures do not leave your device.'
					]
				},
				{
					heading: '9. Your rights',
					body: [
						'You have the right of access, rectification, erasure, restriction of processing, data portability and objection (Art. 15–21 GDPR). Most data is only on your device and with your contacts; the copies on the relays are encrypted. You remove a contact in the app, and "Stop sharing" takes your card out of their address book. For anything else, write to the address above.',
						'You may complain to a supervisory authority, for example the Bavarian State Office for Data Protection Supervision (BayLDA), Promenade 18, 91522 Ansbach, Germany.'
					]
				},
				{
					heading: '10. Changes',
					body: ['When this policy changes, the new date is at the top.']
				}
			]
		},
		imprint: {
			title: 'Imprint',
			updated: TERMS_VERSION,
			sections: [
				{
					heading: 'Information under § 5 DDG (German Digital Services Act)',
					body: [
						...address(i.operator, 'en'),
						...companyLines(i.operator, 'en'),
						email(i.operator, 'en')
					].filter(Boolean)
				},
				{
					heading: 'Responsible for the content under § 18(2) MStV',
					body: [responsible(i.operator, 'en')]
				},
				{
					heading: 'Note',
					body: [
						N === SOFTWARE && i.operator.kind === 'person'
							? `${N} is a private, free open-source project (MIT licence). Source code: ${source}.`
							: `${N} is ${i.operator.kind === 'company' ? `a free service of ${i.operator.name}` : 'a private, free service'}, built from the open-source software ${SOFTWARE} (MIT licence). Source code: ${source}.`
					]
				}
			]
		}
	};
};

/**
 * A document in a language: German for 'de', English for every other one.
 *
 * @param {'terms' | 'privacy' | 'imprint'} id
 * @param {string} language
 * @param {import('../instance-config.js').Instance} [instance] the instance whose texts these are
 */
export function documentText(id, language, instance = INSTANCE) {
	return (language === 'de' ? de : en)(instance)[id];
}
