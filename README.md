<div align="center">

# deContact

**Self-updating · local · peer-to-peer. An address book whose contacts keep themselves up to date — without a server that owns them.**

[![Tests](https://github.com/NiKrause/deContact/actions/workflows/main.yml/badge.svg?branch=main)](https://github.com/NiKrause/deContact/actions/workflows/main.yml)
[![Release](https://img.shields.io/github/v/tag/NiKrause/deContact?sort=semver&label=release)](https://github.com/NiKrause/deContact/tags)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Node](https://img.shields.io/badge/node-%3E%3D22-339933?logo=node.js&logoColor=white)](https://nodejs.org)
[![npm: access controller](https://img.shields.io/npm/v/@le-space/orbitdb-access-controller-decontact?label=%40le-space%2Forbitdb-access-controller-decontact)](https://www.npmjs.com/package/@le-space/orbitdb-access-controller-decontact)

[![libp2p](https://img.shields.io/badge/libp2p-3.5-blueviolet)](https://libp2p.io)
[![Helia](https://img.shields.io/badge/Helia-7.1-65c2cb)](https://helia.io)
[![OrbitDB](https://img.shields.io/badge/OrbitDB-4.0-orange)](https://orbitdb.org)
[![DID](https://img.shields.io/badge/identity-did%3Akey-informational)](https://w3c-ccg.github.io/did-method-key/)
[![Passkeys](https://img.shields.io/badge/login-passkeys%20(PRF)-informational)](https://w3c.github.io/webauthn/#prf-extension)
[![SvelteKit](https://img.shields.io/badge/SvelteKit-2-FF3E00?logo=svelte&logoColor=white)](https://kit.svelte.dev)

</div>

---

> **Your business card that keeps itself up to date.** You hand it over once, by QR code. When
> your number, your job or your address changes, it changes on the phones of everybody who
> has it, by itself.
>
> **Peer to peer, with nobody in between.** No company runs deContact, and there is no account
> and no cloud that holds or sells your contacts: the phones talk to each other directly, and
> what they send is sealed so that only the two of you can read it.
>
> <sub>**For the technically minded:** every person keeps an [OrbitDB](https://orbitdb.org) address book in their own
> browser; your card is written into the book of each person you exchanged with, over
> [libp2p](https://libp2p.io) (WebRTC, or a circuit relay), sealed to that person. Your identity is a `did:key`
> opened with a passkey. Relays only connect phones and keep encrypted copies for when you are
> offline; anybody can run one. No backend, no operator, MIT-licensed
> ([how it works](docs/how-it-works.md)).</sub>

## Why deContact
- **Address books go stale.** People move, change their phone number or their email. Whoever has your card keeps the old one until you tell everybody, one by one.
- **Contacts don't belong in someone else's cloud.** They shouldn't live on a platform's servers, tied to its account.

deContact gives every person a self-owned address book. It lives in the browser and syncs peer-to-peer with the people they exchanged cards with. When you change your address, you rewrite your card in every address book you were invited into. Relays only help peers find each other and keep a replica for when you are offline; they can neither read nor change what's in your book.

## Features
- 🔑 **Self-sovereign identity, opened with a passkey.** A passkey opens a vault that holds one root; your `did:key` (Ed25519) and OrbitDB identity are derived from it. No account, no server-side login, no seed phrase required ([how](docs/how-it-works.md#identity-passkeys-and-the-vault)).
- 📇 **Your own address book.** An OrbitDB documents database for your card and the cards others write into it. A card holds several phones, emails, addresses and social profiles, each with a label (Mobile, Home, Work …), and a contact's page has notes that only you see ([how](docs/how-it-works.md#what-a-card-holds)).
- ⭕ **Circles.** Put contacts into circles (Family, Friends, Acquaintances, Business, or your own) and choose in **Settings** which fields of your card each circle sees: your card is written separately into each contact's book, so a business contact gets only your work email and profiles, your family everything. A new code gives your whole card unless you choose a circle for it, or one as the default. Moving someone to a smaller circle takes nothing back: what they already received stays with them ([how](docs/how-it-works.md#what-a-card-holds)).
- 🤝 **Exchange cards, peer to peer.** Scan a QR code with the camera, or paste its text: a tap on your own code copies it, to send by messenger. The request goes straight to the other person's device over libp2p, with no topic a relay or a third peer could listen on ([how](docs/how-it-works.md#requests)). The other person confirms, and each side writes their card into the other's book. Whoever opens an invitation link from a QR code first gets the card without a confirmation and decides whether to share theirs; the code then closes by itself and says who has the card, and who sent theirs back ([how](docs/how-it-works.md#invitation-links)). On a phone without deContact the form shows at once; the passkey comes after the exchange ([how](docs/how-it-works.md#starting-without-a-passkey)).
- 📝 **Form links.** Ask somebody who does not use deContact for their contact details: they fill in a form behind a one-time link, with no app and no passkey, and your app makes their card in your address book. **Settings → Form links** keeps the templates (deContact's own, or any by its CID) and the open links ([how](docs/form-links.md)).
- 📲 **An app to install, with link previews.** deContact installs as a PWA and starts without a network; a long press on its icon offers *Show my code* and *Scan a code*. Right after an invitation, the inviter's card can be saved as a vCard for the phone's own address book, with a link back into deContact, and Chrome's install dialog is one button away ([how](docs/how-it-works.md#pwa-and-link-previews)). Its link previews and search results are in English at the app's address and in German below `de/`; an invitation link points to the page of the inviter's language ([how](docs/how-it-works.md#pwa-and-link-previews)).
- 🪪 **Business card designs.** Your card is shown as a business card, in a design of your choice: one of the app's own (Classic, Bold, Minimal, and seven for Christmas that move, one for a region each, with a greeting on their other side and a music box), or your own SVG from any design tool, filled with your data on the reader's phone. Several business cards for your projects and companies, each with its own organisation, job title, photo and design; you choose which one a contact gets. Optional second languages, your own fonts (cut to the card's letters), and the card on the whole screen, turning with the phone, to share as an image or save as a vCard ([how](docs/business-card-templates.md)). [Make a design](docs/templates/CONTRIBUTING.md) and share it with everyone.
- 🖼️ **A photo on your business card.** Tap the photo or your initials under **My business card**, take or pick one, then move and zoom it under a round section: it is cut to that square, scaled to 256 × 256 and stored as a small WebP (at most 30 KB) inside the sealed card, without the original's EXIF data or location. Your contacts see it in their list and right after scanning your code ([how](docs/how-it-works.md#what-a-card-holds)).
- 🔄 **Updates follow you.** A changed card is rewritten in every book you were invited into.
- 🛡️ **Signed invitations.** Only invited contacts may write, and only their own card (see [who may write](docs/how-it-works.md#who-may-write-into-an-address-book)).
- 🔒 **End-to-end encrypted.** Every card is sealed to the owner of the book it sits in, every request to its recipient. Relays and the followers who keep a backup hold ciphertext only ([how](docs/how-it-works.md#encryption-sealed-to-the-reader)).
- 🌐 **Direct and relayed.** WebRTC between browsers when possible, a circuit relay otherwise. Relays found through Aleph, or your own ([run one](docs/run-a-relay.md)): enter it once in Settings, your business card names it, and your other devices and your contacts' apps use it too ([how](docs/relays.md#the-relay-on-your-business-card)).
- 💾 **Offline-friendly.** The relay keeps a replica, so updates reach you after you've been offline.
- 📱 **Multiple devices.** Every passkey you add opens the same vault and writes as the same DID. A synced passkey restores everything on a new device; one that does not sync joins with a device link or your recovery words.
- 🧾 **Recovery words.** Optionally 24 words on paper open the vault when no passkey is at hand.
- 🔍 **Contact list with search.** A Progressive Web App built with SvelteKit and Carbon.
- 🔌 **Connected apps.** Another app, such as an invoicing app, can look up your contacts' addresses, peer to peer. It connects only once you typed the six digits it shows, must name the person who uses it, and reaches your book only while deContact is open; **Settings → Connected apps** disconnects it ([how](docs/connected-apps.md)). You can also show your contacts which apps you use, circle by circle, so that their apps can offer to work with yours ([how](docs/connected-apps.md#apps-on-your-business-card)).
- 🗣️ **English, German, Spanish, French, Hindi, Italian, Russian and Chinese.** The app follows your browser's language and can be switched in the header, on every screen; each works offline. A business card in more than one language reaches a contact in theirs.
- 🌗 **Light and dark, and your colour.** The app follows your system's setting; **Settings → Appearance** picks *Light* or *Dark* instead, and an accent colour: *Blue*, *Teal* or *Purple*.
- 🏷️ **Under a name of your own.** Serve the app as your own, at your own address, with your name, colours and imprint: one JSON file and `INSTANCE=<name> pnpm run build`. Instances understand each other, so people exchange cards across them, and an invitation opened in the wrong one offers to open it in their own ([how](docs/run-your-own-instance.md)).

## Screens
<table>
<tr><td align="center" valign="top"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/screens/start-dark.png"><img src="docs/screens/start.png" width="200" alt="The start screen: Alice's business card large in the middle, the navigation below"></picture><br><sub><b>The start screen</b><br>your business card, large; a tap brings the buttons</sub></td><td align="center" valign="top"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/screens/show-my-code-dark.png"><img src="docs/screens/show-my-code.png" width="200" alt="Show my code: the QR code of an invitation link, under the line Ready, reachable through the relay"></picture><br><sub><b>Show my code</b><br>ready and reachable: the first person to scan gets the card</sub></td><td align="center" valign="top"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/screens/invitation-arriving-dark.png"><img src="docs/screens/invitation-arriving.png" width="200" alt="The invitation as it opens: the shape of a business card, and the steps it takes ticked off one by one"></picture><br><sub><b>The invitation</b><br>the card on its way, step by step; no form</sub></td></tr>
<tr><td align="center" valign="top"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/screens/invitation-dark.png"><img src="docs/screens/invitation.png" width="200" alt="The invitation: Alice's business card has arrived; under it, Your card for Alice"></picture><br><sub><b>The card is here</b><br>then, gently: would you like to give yours?</sub></td><td align="center" valign="top"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/screens/invitation-step-dark.png"><img src="docs/screens/invitation-step.png" width="200" alt="Bob's own card in steps: email and name, with Next and That's enough: save; Alice's card small beside it"></picture><br><sub><b>Your own, in steps</b><br>at most four fields at a time; stop whenever you like</sub></td><td align="center" valign="top"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/screens/request-dark.png"><img src="docs/screens/request.png" width="200" alt="A request: Carol's photo and name, with Share and ask for theirs, Only share mine and Decline"></picture><br><sub><b>A request</b><br>with the asker's photo; the choice is yours</sub></td></tr>
<tr><td align="center" valign="top"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/screens/contacts-dark.png"><img src="docs/screens/contacts.png" width="200" alt="Contacts: Bob with his initials, Carol with her photo and city"></picture><br><sub><b>Contacts</b><br>photo or initials, name, city</sub></td><td align="center" valign="top"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/screens/contact-card-dark.png"><img src="docs/screens/contact-card.png" width="200" alt="A contact's page: Bob's business card under the tabs Card and Details"></picture><br><sub><b>A contact</b><br>their business card; the details in the second tab</sub></td><td align="center" valign="top"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/screens/my-card-dark.png"><img src="docs/screens/my-card.png" width="200" alt="My business card: Alice's business card as her contacts see it, a switch beside it shows her photo and details instead, with Edit"></picture><br><sub><b>My card</b><br>as your contacts see it; a switch shows photo and details</sub></td></tr>
</table>

<sub>On a phone 412 px wide, light or dark as your system is set, from the screen tour (`tests/Screens.spec.js`); the people and their portraits are made up. They are taken again for every release (`.github/workflows/readme-screens.yml`); `node scripts/readme-screens.mjs` copies them after a tour of your own.</sub>

> 🎨 **Design a business card for everyone.** deContact comes with a few designs, and one of a
> company ([Le-Space](docs/templates/le-space-business-card.svg)). More are welcome, by pull
> request: one SVG file with its contact fields named `dc-fn`, `dc-title`, `dc-email` …, made in
> any design tool or with an AI agent. [Contributing a business card design](docs/templates/CONTRIBUTING.md)
> explains it, with the do's and don'ts, and `node scripts/check-template.mjs` checks a design
> before you send it. The designs so far: [docs/templates](docs/templates/README.md).

## How it works
1. Bob scans Alice's QR code (her DID and her device) and sends her a request over libp2p, peer to peer. The request carries the address of his book and a signed invitation.
2. Alice confirms and writes her card into Bob's book. Bob does the same in hers.
3. When either of them changes their card, it is rewritten in every book they were invited into.
4. An [orbitdb-relay](docs/relays.md) connects the browsers when WebRTC can't and keeps a replica for when someone is offline. It checks every entry with the same access controller as the browsers.

→ Step by step, with a sequence diagram and the architecture: [How it works](docs/how-it-works.md)

## How deContact grows
There is no central server to outgrow, and deContact does not need one relay that carries everybody. A relay does two things for a person: it connects their devices with their contacts' devices, and it keeps their address book while their devices are off. Anybody can run one, for themselves, a family, a club or a company ([guide](docs/run-a-relay.md)). Such a relay keeps the address books of its owners, of their contacts and of their contacts' contacts, and nobody else's. Its owner enters it once in the app; their business card then names it, and their contacts' apps go there by themselves. Their invitation codes name it too, so somebody they meet for the first time needs no relay in common with them.

So what such a relay carries follows from the circle of the people who run it, not from how many people use deContact. What a phone carries follows from its own contacts: its own address book and a copy of each of theirs. More people can mean more relays instead of bigger ones.

Not everything is spread out yet. The relays built into the app keep the address book of everybody who reaches them, also of people with a relay of their own. Two people who have no relay of their own meet there. One relay keeps about a thousand address books in 2 GB of memory, measured on one machine and not yet on a small node, and how many apps it serves at once is known only up to about 25 ([measured](docs/relays.md#what-one-relay-carries)). → [What grows with what, and what is still shared](docs/relays.md#how-decontact-grows-with-its-relays)

## Quick start
```bash
git clone https://github.com/NiKrause/deContact.git
cd deContact
pnpm install        # Node.js 22+, pnpm 10 (corepack enable)
pnpm dev
```
The app finds Le Space's relays on Aleph by itself. To try it with two people:
1. Open the app in two separate browsers or browser profiles.
2. In each, choose **Create a new address book** (your browser asks for a passkey twice), then enter your business card under **My business card**.
3. In browser A, open **Exchange → Show my code**, switch to *Let them ask first* and click the code to copy it. In browser B, choose **Exchange → Paste a copied code instead**, paste it and press **Ask**.
4. Choose **Share and ask for theirs** in the browser that is asked, then **Share mine** in the other.
5. Each contact list now shows the other person's business card; your own is under **My business card**.

## Is this really the published app?
You need not believe us. GitHub writes down the fingerprint (CID) of every version it publishes to [kontakt.nicokrause.com](https://github.com/NiKrause/deContact/tree/published) and [kontakte.le-space.de](https://github.com/Le-Space/kontakte/tree/published), and the domain says which one it serves; [nikrause.github.io/deContact](https://nikrause.github.io/deContact/) is [compared with a fresh build every day](https://github.com/NiKrause/deContact/actions/workflows/check-site.yml). **[How to check it yourself, and what it shows](docs/verify.md)** ([Deutsch](docs/verify.de.md)).

## Documentation
| Page | Contents |
|---|---|
| [How it works](docs/how-it-works.md) | architecture, the exchange of contact data step by step, who may write into an address book |
| [Connected apps](docs/connected-apps.md) | other apps looking up addresses in your address book: connecting one, what it may do, the rules behind it; the apps you show on your business card |
| [Is this the published app?](docs/verify.md) ([Deutsch](docs/verify.de.md)) | how anybody checks that the address they opened serves the app GitHub built from this code, in one minute or in depth, and what that does not show |
| [Threat model](docs/threat-model.md) | what deContact protects against, what it cannot, who is involved and what each of them sees, and what you can do |
| [Relays](docs/relays.md) | Le Space's relays on Aleph, when a relay keeps replicas, a relay of your own in the app and on your card, whom a relay keeps address books for |
| [Run a relay of your own](docs/run-a-relay.md) | from a rented virtual machine, your own hardware or a Raspberry Pi, with Docker, to a relay node your app uses, step by step |
| [Run deContact under a name of your own](docs/run-your-own-instance.md) | an instance with its own name, address, colours and operator, and how instances exchange cards |
| [Add a language](docs/add-a-language.md) | translating the app's texts without programming, sending them, and wiring a language into the app |
| [Configuration](docs/configuration.md) | environment variables of the app and the relay, the WebRTC switch |
| [Development](docs/development.md) | local setup with your own relay, build, tests, project structure |
| [Access controller package](packages/orbitdb-access-controller-decontact) | `@le-space/orbitdb-access-controller-decontact` on npm |

## Known limitations
- **Metadata is visible.** Cards and requests are encrypted, but who exchanged cards with whom, and when, is not: a book's address follows from its owner's DID, and whoever opens it sees which DIDs wrote into it. A request travels peer to peer: a relay carrying the circuit sees which two peers talk, and when.
- **A device to ask.** Requests go to a device: the one in the QR code, or for a contact the devices their card names. A stranger's DID alone reaches nobody.
- **Passkeys with PRF.** The browser and the passkey must support the WebAuthn PRF extension (recent Chrome, Safari, Edge; iCloud Keychain, Google Password Manager, 1Password, YubiKey 5). Without it the vault does not open.
- **Security notes.**
  - Every page carries a Content-Security-Policy that also requires Trusted Types: only the app's own scripts run (no `eval`, no inline script but SvelteKit's start script, by its hash), markup reaches the DOM only through Svelte's own policy, and the page connects only to itself, to Aleph and to relays over TLS. Since GitHub Pages sends no headers of ours, it is a `<meta>` tag, which cannot forbid other sites to show the app in a frame (`frame-ancestors`) or report what it refuses; that needs a host that sends headers ([what it does and does not](docs/how-it-works.md#content-security-policy)). The fonts are the app's own: no visit asks IBM's CDN for IBM Plex.
  - Nothing secret is stored in the clear: the browser keeps only the sealed vault record, and OrbitDB's keystore lives in memory. While the app is open, the root, the identity's key and its X25519 key are in the page's memory, so a script running in the page could use them.
  - Cards and requests are sealed to the X25519 counterpart of the reader's `did:key`. Signing and decrypting depend on one secret: if the identity's key leaks, both do.
  - Removing a contact removes your card from their book, stops your updates and revokes their invitation into your book: a card they write back with it no longer shows in your list, and their app stops updating it, until you exchange cards again. What they already received stays with them.
  - A revocation is visible in the clear: whoever opens your book sees the document `revoked:<DID>` and so knows that you removed that DID ([#85](https://github.com/NiKrause/deContact/issues/85)). Relays still store a card written under a revoked invitation; your app ignores it ([#93](https://github.com/NiKrause/deContact/issues/93)).
  - Documents written in the clear before the encryption are sealed again on the first start, but the log keeps the old plaintext entries.
  - The first passkey's PRF output is the vault's root, so that passkey alone restores the identity. Removing a passkey revokes nothing it already opened.
  - Replacing the recovery words revokes nothing either: an older copy of the vault record still opens with the old words. Destroy them.
  - An identity that began without a passkey after an invitation link has a random root, which the first passkey seals into the vault: restoring it needs the vault record, from OrbitDB and the relays or from the vault file. Until it is secured, it lives in the tab only: closing the tab loses that side of the exchange, and the app warns before it closes.
  - The vault record is public. It is published over OrbitDB (and the relays) under a name only a slot's holder can work out; it names each passkey's credential id and label.
  - Browsers that used the seed phrase lose it on the first start; their old DID and address book are not carried over.
- **Patched OrbitDB.** deContact applies [orbitdb/orbitdb#1260](https://github.com/orbitdb/orbitdb/pull/1260), not yet released, to `@orbitdb/core` 4.0.4, so that entries reach a browser connected only through a relay ([how](docs/how-it-works.md#orbitdb-sync-patch)).
- **WebRTC.** In automated headless tests, browsers only reach each other through the relay. Direct WebRTC between real browsers still needs confirming.

## Contributing
Issues and pull requests are welcome: a language, a business card design, a relay, or code. [Contributing](CONTRIBUTING.md) says how.
- **Your language is missing?** Translate one file of texts and send it as a pull request or by email: [Add a language](docs/add-a-language.md).
- Please run `pnpm test` before opening a PR, and use made-up names and addresses in tests and examples.
- If you find a security issue, please report it privately to the maintainer instead of opening a public issue.

## License
[MIT](LICENSE) © Nico Krause

Built on [libp2p](https://libp2p.io), [Helia](https://helia.io), [OrbitDB](https://orbitdb.org), [SvelteKit](https://kit.svelte.dev) and [Carbon](https://carbon-components-svelte.onrender.com), with relays by [Le Space](https://le-space.de) on [Aleph](https://aleph.cloud).
