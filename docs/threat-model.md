# What deContact protects against, and what not

[README](../README.md) · [How it works](how-it-works.md) · [Relays](relays.md) · **Threat model**

deContact keeps an address book in the browser. Each card is sealed to the one person meant to read it, under keys a passkey opens, and relays keep copies so that a card still arrives while a phone is off. This page says in one place which risks that answers and which it cannot, so that you can decide whom to exchange cards with and where to run it. The details are in the pages it links to; nothing here is new.

deContact is a prototype. Weaknesses in deContact itself are reported privately to the maintainer, not in a public issue: the address is in the app's imprint.

## What is at stake

- **What a card says**: names, numbers, addresses, the photo, your notes about a contact.
- **Who knows whom**: that two people exchanged cards, and when.
- **Your identity**: the key that signs as you and opens what is sealed to you.
- **The address book itself**: that it is still there after a lost phone.

## Who is involved

| Who                                         | What they hold or see                                                                                                  |
| ------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| A contact                                   | your card as their circle shows it, and every later version of it                                                      |
| A relay (Le Space's on Aleph, or anybody's) | sealed copies of books, vault records, link mailboxes and the mailboxes of connected apps; your IP address and peer id |
| A relay you entered as your own             | the same, and the DIDs of your contacts, signed by you                                                                 |
| A relay a contact's card or code names      | your IP address and peer id, because your app dials it                                                                 |
| Whoever serves the app (GitHub Pages today) | that you loaded it; the code your browser runs                                                                         |
| Aleph (`api.aleph.im`, `api2`, `api3`)      | that your app asked for the relays                                                                                     |
| STUN servers (Google, Twilio)               | your IP address, when WebRTC is on                                                                                     |
| Somebody who saw your code or link          | your DID, your device's peer id, and for a link its token and mailbox key                                              |
| An app you connected                        | every contact's card in your book, while deContact is open; it never sees your own                                     |
| Your device, browser and its extensions     | everything the page holds while the book is open                                                                       |

### Not stored with Google, Apple, Microsoft or Meta

The start screen says that your contact details are not stored with Google, Apple, Microsoft or Meta. It names the four because their address books are the ones people know. The sentence is about the contact details: no account and no service of theirs is given them, and what a relay keeps is sealed. It does not say that the four have no part:

- **Google** runs one of the STUN servers; it sees your IP address while WebRTC is on (the table above).
- **Microsoft** owns GitHub, which serves the app today: it sees that you loaded it, and it hands out the code your browser runs ([Check a build](verify-a-build.md)).
- **Your passkeys** are kept by the passkey manager of your device or browser: iCloud Keychain, Google Password Manager, Windows Hello, or one you chose. A passkey opens the vault, so it is as safe as that manager keeps it.
- **The phone's own address book.** _Save to my contacts_ and _Export as vCard_ make a copy of a card for it, yours on a contact's phone or theirs on yours. From there the copy goes wherever that address book syncs.
- **A link sent through a messenger or put into a post.** Whoever has a link can read the card it gives while it holds (below). A messenger that does not encrypt the chat end to end has it, and so has everybody who sees a post.

## What deContact protects against

- **Relays and anybody else who stores a book reading it.** Every document is sealed to the book's owner; a relay keeps ciphertext ([Encryption](how-it-works.md#encryption-sealed-to-the-reader)).
- **Somebody writing into your book who was not invited.** Only you write anything; an invited contact writes their own card and nothing else. The app and the relays check with the same access controller, and `tests/WriteAccess.spec.js` proves it through both ([Who may write](how-it-works.md#who-may-write-into-an-address-book)).
- **A forged or replayed request.** A request is signed by its sender's DID and sealed to you. One that is unsigned, for somebody else, older than ten minutes, seen before, or about a book that is not its sender's is dropped without a dialog. A request alone opens and syncs nothing.
- **A copy of your book telling who your contacts are.** A contact writes into your book under a DID they have there alone; it appears in no other book. A revocation's name can be worked out only by you and that contact ([A DID for one book alone](how-it-works.md#a-did-for-one-book-alone)).
- **A copy of the browser profile.** Nothing secret is stored in the clear: the vault record is sealed, OrbitDB's keystore lives in memory. The end-to-end tests search `localStorage`, `sessionStorage` and IndexedDB for the keys.
- **A link read on the way.** An invitation link carries its token and mailbox key in the URL fragment, which no server is sent. A token is signed, holds for 24 hours, and its first taker is told apart from everybody after. A link for a post holds for a week or a month instead, and has no first taker: every answer waits in a list until its owner decides, at most 64 at a time, and whoever has it can read the card it gives until it expires or is withdrawn.
- **Text and files that try to become code.** Every page carries a Content-Security-Policy with Trusted Types; the app has no `{@html}`. A card comes from any app, so it is checked as read: only strings, lengths, a photo only as a small WebP or JPEG data URL, a link only where the app built it ([Content-Security-Policy](how-it-works.md#content-security-policy)).
- **A changed build, if you check.** The build is reproducible and releases are signed; a served build can be compared with a commit ([Check a build](verify-a-build.md)).

## What deContact cannot protect against

These risks are of three kinds. Some are the price of something deContact does on purpose. Some no web app can prevent. The rest are not solved yet, and each of those names its issue or what would solve it.

### By design: the price of a feature

- **One key for everything.** Signing and decrypting depend on one secret, which each of your passkeys and the recovery words open.
- **The root stays for good.** The identity is derived from one root, and a new root would be a new identity, with a new DID and every book sealed anew ([#83](https://github.com/NiKrause/deContact/issues/83)). So recovery words you replaced still open older copies of the vault record, which relays may hold.
- **Sound, film and design collections.** They travel by public CID beside the seal, not inside it, so any peer that holds a file can serve it. Anybody who has the CID fetches the file, and peers that serve it see who asks.
- **A host a code or a card names.** Opening a link, scanning a code or reading a contact's card can make your app open a connection to a relay somebody else chose, before or after an exchange. That is how you reach a contact without a relay in common ([Relays](relays.md)). That host learns your IP address and peer id. It reads nothing.
- **A connected app reads every contact.** An app you connected may search all your contacts and read their cards, family and friends included, until you disconnect it. It gets nothing before you typed the code it shows, nothing without a DID of its user, and only while deContact is open ([Connected apps](connected-apps.md)). An app that may add contacts can also leave them in its mailbox on a relay while deContact is closed; the relay cannot read them, but whoever steals the app's mailbox key can add contacts in its name until you disconnect it.
- **An app you show can be watched.** An app on your business card is shown with where it is reached. Whoever sees it, and anybody they pass the link to, can find out whether that app is open at the moment. You choose for each app which circles see it, and nobody sees one before that. An app you connected with the right to see them learns which apps your contacts show you ([Apps on your business card](connected-apps.md#apps-on-your-business-card)).
- **Your own relay knowing your circle.** A relay you entered as your own is told who your contacts are, so that it keeps their books. Its file with those lists is as sensitive as an address book without the details.
- **An identity that was never secured.** One that began from an invitation link without a passkey lives in the tab only, so that an exchange at a stand takes seconds and the passkey comes after it ([Starting without a passkey](how-it-works.md#starting-without-a-passkey)). Closing the tab loses it; the app warns first.
- **Losing every passkey and the words.** No server holds your key, so nobody can restore the book. With the first passkey alone the identity comes back; the book then comes from a relay or a contact who carries it.

### Beyond what any web app can prevent

- **A contact keeping what they got.** Removing them, or moving them to a narrower circle, stops the updates. What they received stays with them, and the log of their book keeps the older versions.
- **The key in the page's memory.** While the app is open, the secret is in the page's memory; a script running in the page, a browser extension allowed on the site, or malware can use it.
- **A tampered build, if nobody checks.** The browser runs what the host serves ([Check a build](verify-a-build.md)).
- **A relay that stops, withholds or keeps.** A relay can refuse you, hand out an older state, and keep what it was given after you removed it. It cannot change a book or read one ([what a relay can and cannot do](https://github.com/NiKrause/orbitdb-relay/blob/main/docs/docusaurus/docs/concepts/threat-model.md)).
- **WebRTC.** Connections between browsers and the STUN servers they ask are outside the Content-Security-Policy. The other device learns your IP address.

### Not solved yet

- **Deleting for good.** A book is a log that is only appended to. A removed or replaced card stays in the log, on your devices and on every relay that had it. Real deletion is open ([#177](https://github.com/NiKrause/deContact/issues/177)).
- **Metadata.** Whoever holds a copy of your book sees how many cards it has, when each was written and how big it is, and that a card was removed. A relay sees which devices fetch and bring which book. A book's address follows from its owner's DID: whoever knows your DID finds your book. Entries from before the per-book DIDs still name their writers. Hiding more of it is open ([#85](https://github.com/NiKrause/deContact/issues/85)).
- **A removed passkey.** Removing a passkey revokes nothing it already opened, as the root stays (above). The vault key stays the same too, so it could still open what is added to the vault later. Renewing the vault key is open ([#83](https://github.com/NiKrause/deContact/issues/83)).
- **Being framed, and the service worker.** GitHub Pages lets a site send no headers, so the policy is a `<meta>` tag: it cannot forbid another site to frame the app, and the service worker has no policy of its own. An origin of our own that sends headers would ([Content-Security-Policy](how-it-works.md#content-security-policy)).

## What you can do

- **Add a second passkey or write down the recovery words**, and destroy words you replaced.
- **Use a browser profile without extensions** for deContact, or the installed app on a phone.
- **Choose the circle before you show a code.** In doubt the narrower one: what went out does not come back.
- **Show "Let them ask first"** where strangers can photograph your screen.
- **Switch WebRTC off** in Settings → Network if the people you exchange with should not learn your IP address; everything then goes through a relay's circuit.
- **Run a relay of your own** for your circle if you would rather not rely on Le Space's ([Run a relay](run-a-relay.md)), and treat its disk like the address book.
- **Put no sound or film on a card** that you would not publish.
- **Check the build** before you trust it with a real address book.
