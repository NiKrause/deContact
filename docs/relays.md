# Relays

[README](../README.md) · [How it works](how-it-works.md) · **Relays** · [Configuration](configuration.md) · [Development](development.md)

Relays let browsers find each other, carry a connection when WebRTC can't, and keep a replica of the address books for people who are offline. They can't change what's in a book: every entry is checked with the [access controller](how-it-works.md#who-may-write-into-an-address-book). Nor can they read it: every card is sealed to the book's owner, and a relay keeps only ciphertext ([Encryption](how-it-works.md#encryption-sealed-to-the-reader)).

- **Le Space's relays on Aleph.** The app dials the `orbitdb-relay` instances registered on [Aleph](https://aleph.cloud) under `relay:orbitdb-relay:orbitdb-relay`, over their secure WebSocket addresses. Browsers find each other on the relays' discovery topic, `todo._peer-discovery._p2p._pubsub`. See [Finding the relays](#finding-the-relays).
- **Your own relay.** `src/relay.js` is [orbitdb-relay](https://github.com/NiKrause/orbitdb-relay) with deContact's access controller. Run it yourself and enter its address in the app, under **Settings → Network** ([A relay of your own in the app](#a-relay-of-your-own-in-the-app)), or build it into your own copy of the app with `VITE_SEED_NODES`.
- **When the relay keeps replicas.** It replicates address books only if it knows the access controller: deContact's own relay always does, and Le Space's relays from orbitdb-relay 0.11.0 on (via `RELAY_ACCESS_CONTROLLERS`). Without that, contact data arrives only over a direct WebRTC connection between the browsers.
- **The vault records.** Relays also keep the public vault record that lets a new device open the vault with a second passkey or the recovery words ([#60](how-it-works.md#a-device-that-has-nothing-yet)). It lives in an OrbitDB event log with OrbitDB's own `ipfs` access controller, which every orbitdb-relay knows.
- **Identities.** Every entry, in an address book or a vault log, is written by the vault's Ed25519 identity, an OrbitDB identity of type `webauthn`. A relay verifies it with `@le-space/orbitdb-identity-provider-webauthn-did`, which orbitdb-relay registers. deContact's relay runs the orbitdb-relay that `package.json` pins, 0.12.3 ([how it is built](#how-the-relay-is-built)), with the provider's security release 0.14.0, the version the app uses; the one of Le Space's relays that answered on 2026-12-16 ran 0.12.1. The access controller takes entries of this identity type only (`WRITER_IDENTITY_TYPE`), whatever other identity providers the node that runs it has registered; [`src/relay.js`](../src/relay.js) also replaces the `did` provider orbitdb-relay registers with one that vouches for nobody, since nothing in deContact writes with it.

## Finding the relays

The app finds Le Space's relays with the libp2p discovery service of [`@le-space/aleph-bootstrap`](https://www.npmjs.com/package/@le-space/aleph-bootstrap):

- **First start.** The app asks Aleph (`api.aleph.im`) and dials the relays it lists. The app does not wait for the answer: it starts at once, and the relays connect when Aleph has answered.
- **Every later start.** The app dials the relays it found last time at once. It asks Aleph again only when that list is older than six hours, or when none of those relays answers within 10 s. New relays are dialled as soon as Aleph names them.
- **When Aleph does not answer.** The app asks `api2.aleph.im`, then `api3.aleph.im`. If none answers, it asks again after 2 s, 5 s, 15 s, 30 s, 60 s and then every 5 minutes, and at once when the device comes online or the app is shown again. The connected peers in the header and **Settings → Network** name each host that did not answer, and why.
- **When the app is back.** A device that slept, a phone that had the app in the background, a network that was gone: the app notices (`online`, the page showing again, a jump of the clock, a change from Wi-Fi to mobile data) and dials the relays it knows at once instead of waiting out the earlier failures. *Reconnect* in the connected peers does the same by hand ([how it works](how-it-works.md#the-network-in-the-header)).
- **Every address of a relay.** libp2p tries a relay's addresses one after the other. A dial to a relay gets 7 s for each of them, at least 10 s, so that addresses that hang do not keep the others from being tried.
- **What is kept.** The browser keeps the relays' signed registrations in `localStorage`, under a key starting with `le-space:aleph-bootstrap:relays:v1:`. Each one is verified again when it is loaded. A registration older than 24 h is not dialled, and neither is a relay that failed three dials in a row.
- **Redeployed relays.** A deployed relay registers as `relay:orbitdb-relay:orbitdb-relay:<instance hash>`. The app matches the name, so it still finds the relay after a redeploy brings a new instance. Smoke-test and E2E relays in the same channel have other names and are left out.

## Run your own relay

On a rented virtual machine, your own hardware or a Raspberry Pi, step by step, with a certificate the relay gets by itself: [Run a relay of your own](run-a-relay.md). In short, on your own computer:

```bash
pnpm relay                                   # in a second terminal:
curl -s http://127.0.0.1:9090/multiaddrs     # copy the /ws address
```
Enter that address in the app ([A relay of your own in the app](#a-relay-of-your-own-in-the-app)), or put it into `VITE_SEED_NODES` (or `VITE_SEED_NODES_DEV` for `pnpm dev`) to build it into the app; see [Configuration](configuration.md).

### With Docker
```bash
docker build -t decontact-relay .
# RELAY_PRIV_KEY is optional: without it the relay generates a key and keeps it in the volume
docker run -p 12345:12345 -e RELAY_PRIV_KEY=<hex protobuf private key> -v relay-data:/data decontact-relay
```
[`relay/docker-compose.yml`](../relay/docker-compose.yml) is the same with what a node needs: the public address the relay announces, its ports, whom it keeps address books for, and its page with the addresses. That page (`/multiaddrs`, port `9090`) listens inside the container only, unless `METRICS_HOST=0.0.0.0` is set and the port is published. The steps are in [Run a relay of your own](run-a-relay.md).

### How the relay is built

deContact's relay is no fork of orbitdb-relay. It is orbitdb-relay as a dependency, with one file in front of it.

- **The start file.** [`src/relay.js`](../src/relay.js) does a few things. It registers deContact's access controller with OrbitDB (`useAccessController`), wrapped in the circle when `RELAY_OWNER_DIDS` is set ([`relay-circle.js`](../src/relay-circle.js), [below](#who-a-relay-keeps-address-books-for)). It switches off orbitdb-relay's attest bridge, which deContact has no use for. It calls orbitdb-relay's `startRelay()`, and afterwards takes the `did` identity provider out of use (*Identities* above). A promise nobody caught does not end the relay either: orbitdb-relay (from 0.11.6) logs it and counts it on `/metrics` (`relay_unhandled_rejections_total`) instead, so that a peer's bad entry does not stop the relay for everybody; `RELAY_UNHANDLED_REJECTIONS=exit` keeps Node's default. Everything else is orbitdb-relay's, set through its environment ([Configuration](configuration.md)): the connections, the circuit relay, the certificate, the ports, the HTTP page, storing and replicating.
- **Why registering is enough.** The lock file holds one `@orbitdb/core`, the patched 4.0.4, for the app and for orbitdb-relay alike. So the access controller that `relay.js` registers there is the one orbitdb-relay's OrbitDB finds when it opens an address book. Should an update of orbitdb-relay bring a second `@orbitdb/core` (a version range the app's pin does not meet), the relay would start and relay connections, but keep no address book; the app then says that the relay does not keep the person's book. From 0.11.6 on, orbitdb-relay also reads the heads exchange one head at a time in its own code ([orbitdb#1261](https://github.com/orbitdb/orbitdb/issues/1261)), so it hands the patched OrbitDB exactly one head per chunk; the two do not get in each other's way.
- **The image.** The [`Dockerfile`](../Dockerfile) at the top of the repository starts from `node:22` and copies `package.json`, the lock file, [`packages/`](../packages) (the access controller, a workspace package) and [`patches/`](../patches). `pnpm install --prod --frozen-lockfile` installs exactly what the lock file names, orbitdb-relay among it, with the patches applied; the relay runs four of them: OrbitDB's sync, the delegated routing client, bitswap and orbitdb-relay's own queue. Then `src/` is copied, and the command is `node src/relay.js`. Nothing is built for the relay alone: the image holds the whole of `src/` and every dependency of `package.json` that is not a development one, though the relay runs two files of `src/`.
- **The Compose file.** [`relay/docker-compose.yml`](../relay/docker-compose.yml) builds that image from the repository it lies in and sets what a node needs (above).
- **Which version runs.** The one of the commit the node has checked out: `git pull` and `docker compose up -d --build` build the image again from that commit's lock file. No image is published, and no workflow builds one: the tests start `src/relay.js` directly, as `pnpm relay` does.
- **Without building: orbitdb-relay as it ships.** From 0.11.0 on, orbitdb-relay loads deContact's access controller by itself when `RELAY_ACCESS_CONTROLLERS` names its package, `@le-space/orbitdb-access-controller-decontact`; Le Space's relays run that way. Such a relay keeps every address book: the circle is in deContact's start file, and comes only with deContact's own relay.

## A relay of your own in the app

**Settings → Network → Your own relay** takes the address of a relay you run, or somebody you trust ([#228](https://github.com/NiKrause/deContact/issues/228), steps 1 and 2 of 5; for whom a relay keeps books is [below](#who-a-relay-keeps-address-books-for)). The section links to [Run a relay of your own](run-a-relay.md) (step 4), and *Copy my DID* there copies what that guide's first step asks for: the DID the relay is run for.

- **What to paste.** Whatever the relay prints: one address, several lines, or the JSON of its `/multiaddrs` page. The app takes the addresses a browser can dial, which are the WebSocket ones that end in `/p2p/<peer id>`, and leaves out TCP and QUIC. From the published app (an https page) only an encrypted address counts, with `/tls/ws` or `/wss` in it: the relay needs a certificate, which orbitdb-relay's AutoTLS gets by itself on a node with a public address.
- **What the app asks before it saves.** The relay has to answer at the address, offer the circuit relay's hop protocol, and hold your address book after the app sent it the book's heads. Only a relay that knows deContact's access controller does the last: `src/relay.js`, or orbitdb-relay 0.11 and later started with `RELAY_ACCESS_CONTROLLERS=@le-space/orbitdb-access-controller-decontact`. The check takes up to half a minute and says what failed.
- **What is kept.** The relay's peer id and up to four addresses, in this device's `localStorage` under `decontact.relays`, and on your business card ([below](#the-relay-on-your-business-card)); up to three relays.
- **What it changes.** The relay is dialled at every start, a second before the built-in ones, and the app keeps a reservation on it beside the two it keeps on the others. A relay that is lost is dialled again whatever the others give. Your address book goes to it like to any relay you are connected to.
- **What it is told.** The DIDs of your contacts, signed by you, so that a relay that keeps a circle knows whose books to keep for you ([below](#who-a-relay-keeps-address-books-for)). Only a relay you entered here is told, and only if it asks for it: one that keeps every book is told nothing.
- **Removing it.** *Remove* takes it off the device and off your business card, tells it that it keeps nobody's book for you any more, and closes the connection; what the relay holds of your book stays there. Before the connection goes, the app waits until the relay has the card that no longer names it, 16 seconds at most and usually well under one: a contact whose app reaches no other relay learns it there. Afterwards the relay is left alone, also when it announces itself, until you enter it again or a contact's card names it.

### The relay on your business card

Your own card carries the relays you entered, as `relays: [{ id, addresses }]`. The card goes to every contact, whatever the circle, and to your other devices, so nobody has to be told the address.

- **Your other devices.** A device that reads the card keeps the relays as its own: it dials them at every start and holds a reservation on them. The card decides. A relay removed on one device leaves the card, and the other devices give it up when the card reaches them. A device that has relays while the card names none yet (entered before this step) writes them onto the card.
- **Your contacts.** A contact's app dials the relays your card names and stays connected to them. It hands them what it writes for you, fetches your changes from them, and reaches your devices through them, also when the two of you share no other relay. Nothing is kept in its settings: the relays are read from the cards at every start. The app does not ask them for a reservation of its own; when one of its two general places is free, libp2p may take it on such a relay, as on any relay it is connected to.
- **How many.** A card names up to three relays. An app follows up to eight relays of its contacts, the ones most of them name first. A relay that is already one of the built-in ones, or the person's own, is not counted.
- **What it does not change.** The relays are not part of what the card says about you: naming or removing one moves neither "last changed" nor "arrived here" at your contacts.
- **What a card can make an app do.** A contact's card makes your app open a WebSocket connection to a host that contact chose. The host learns your IP address and your peer id, as any relay does. It cannot read or change an address book: books are encrypted and signed. Only the cards in your address book are read, those of people you exchanged cards with, and only WebSocket addresses with a peer id count, encrypted ones from the published app.
- **Before the first exchange.** Nobody has your card yet when they scan your code, so the code names your relay as well: your invitation link and your contact address end in `&relay=<address>`, the first of your relays ([How it works](how-it-works.md#the-relay-in-the-code), [#234](https://github.com/NiKrause/deContact/issues/234)). The other person's app goes there for you; the two apps need no relay in common.

## Who a relay keeps address books for

A deContact relay (`src/relay.js`) keeps every address book a browser brings, unless you tell it whom it is run for. With `RELAY_OWNER_DIDS` it keeps the books of the people named there, of their contacts and of their contacts' contacts, and no others ([#228](https://github.com/NiKrause/deContact/issues/228), step 3).

```bash
# your DID: in the app, Settings → Network → Your own relay → "Copy my DID"
docker run -p 12345:12345 -e RELAY_OWNER_DIDS=did:key:z6Mk… -v relay-data:/data decontact-relay
```

- **The owners.** One DID or several, separated by commas: a family, a club, a company. *Copy my DID* under **Settings → Network → Your own relay** copies it. The text of one's own code names the DID too, and the relay takes it out of either form: the contact address (`did:key:…?peer=…`) and the invitation link (`https://…#/onboarding/did:key:…?onBoardingToken=…`), which is what a tap on the code copies by default; an invitation link carries a one-time token, so the DID alone is the better thing to keep on a node. What is no DID stops the relay at the start, so that a typing mistake does not leave it open.
- **How far.** `RELAY_CIRCLE_DEPTH` says how many steps from an owner a book may be: `0` the owners alone, `1` their contacts too, `2` their contacts' contacts too (the default), `3` at most. Each step multiplies the people.
- **How the relay knows.** The people tell it ([#273](https://github.com/NiKrause/deContact/issues/273)). The app of somebody who entered the relay as their own sends it the DIDs of their contacts: everybody who has a card in their book, or the place they made for one. The list is signed with the key of the person's DID, names the relay it is for and the time it was made, and goes over a stream to the relay alone (`/decontact/circle/1.0.0`, [`circle-list.js`](../src/lib/network/circle-list.js)); the latest one counts. The relay takes a list from its owners and from whoever is nearer to them than the circle goes, and from nobody else. An address book says it no longer: a contact's card lies under a DID they have [in that book alone](how-it-works.md#a-did-for-one-book-alone).
- **So a contact's contacts are in once that contact uses the relay too.** At the default depth the owners' contacts are in as soon as an owner's app said so. Their contacts follow when they entered the relay as their own, because only then their app tells it whom they know. Nobody's contacts are told to a relay they did not choose.
- **Apps from before #273.** They send no list. For their people the relay goes by what every holder of a book can read without a key, as before: a contact's card lay under `contact:<their DID>`, and whoever has a card or a place for one in a book is a contact of its owner, unless the owner revoked their invitation under `revoked:<their DID>`. Once a person's app sent a list, the list alone counts for them.
- **A relay from before #273.** It knows no lists, and reads contacts out of the keys of a book. The apps of now write those keys with DIDs that belong to nobody else, so such a relay takes its owners' new contacts for people it cannot place and does not keep their books. Update a relay with a circle together with the apps: `git pull`, install, start it again. A relay without a circle keeps what it is handed, whatever its version.
- **What happens to a book from outside.** The relay does not open it: it fetches nothing of it, stores nothing and answers no question about it. The app that brought it carries on with its other relays. Somebody who enters such a relay as their own is told that it does not keep their address book.
- **When the circle changes.** Your app tells the relay as soon as your contacts change, and again whenever it reaches the relay. A new contact's book is taken the next time their app, or a contact's, hands it over; that can take a minute. A contact who was removed drops out with everybody who was in through them only: their books take nothing new, and are not opened again after the next start. What the relay stored of them stays on its disk.
- **What it keeps for this.** `decontact-circle.json` in `DATASTORE_PATH`: per person the list they sent last (`lists`), and per book the keys above with the place of their latest entry in the log (`books`). It is what the relay goes by after a restart. The lists name who is whose contact, which the books beside it no longer do: treat the file like the data it stands beside. A list of somebody who is no longer near enough to an owner is dropped; an app whose relay lost the file tells it again.
- **Turning it on for a relay that holds books already.** The apps tell it whom their people know as soon as they reach it. What it cannot do is read the contacts of people with an app from before #273 out of what it stored before, and it says so at the start. Delete the `orbitdb` folder in `DATASTORE_PATH` once (not the blocks beside it) and start it again: the apps hand their books over again and the relay checks every entry anew.
- **What it does not limit.** Connections: the relay still relays for whoever dials it. And the small records that carry no owner: the vault records a new device opens the vault with, and the mailboxes of invitation links. Only address books are told apart.
- **Somebody you invite.** They are outside the circle until your address book has a place for their card, which your app makes when it answers them, and tells the relay. Until then the relay keeps nothing of their book, and your two apps exchange the cards through the relay's circuit, as long as both are open. The link's mailbox is kept for anybody, so your card also reaches them while your phone is off.

## How deContact grows with its relays

deContact has no server that holds everybody's data, so there is nothing central that has to grow with the number of people. What there is, are relays, and since [#228](https://github.com/NiKrause/deContact/issues/228) nobody depends on the same few: a person, a family, a club or a company runs one ([Run a relay of your own](run-a-relay.md)), their cards name it, and it keeps the address books of their circle only.

| | grows with | does not grow with |
| --- | --- | --- |
| **A phone** | its own contacts: it holds its own address book and a copy of each contact's | how many people use deContact |
| **A relay with owners** (`RELAY_OWNER_DIDS`) | the circle of its owners: them, their contacts, their contacts' contacts | how many people use deContact |
| **A relay without owners**, as the built-in ones | everybody whose app reaches it: it keeps every address book it is brought | |
| **The relays an app stays connected to** | the built-in ones, up to three of its own, up to eight that its contacts' cards name | the number of its contacts |

- **The built-in relays still carry everybody.** An app hands its address book to every relay it is connected to. Somebody with a relay of their own still reaches the built-in ones, so their book lies on both. The built-in relays carry less only where relays with owners stand in their place: in a copy of the app built with other relays (`VITE_SEED_NODES`). An app that keeps its book off the built-in relays once it has a relay of its own is not built.
- **Reaching a contact needs no relay in common.** Your app reads your contact's relay from their card and goes there for them ([above](#the-relay-on-your-business-card)). The end-to-end tests run this with two separate relays: Bob reaches the one relay Alice's card names and no other, and changed cards still arrive in both directions (`tests/OwnRelay.spec.js`). A third relay, run for Alice, takes her contacts and theirs and refuses everybody else (`tests/RelayCircle.spec.js`).
- **The first exchange needs no relay in common either**, when the person who shows the code has a relay of their own: the code names it, and the other app reaches their device, and the link's mailbox, through it (`tests/InvitationRelay.spec.js`, also with a relay that keeps its owner's circle only). Two people without a relay of their own still meet on the built-in ones.
- **Finding the built-in relays** goes through Aleph's list ([above](#finding-the-relays)). An app with a relay of its own does not wait for it: that relay is dialled first, from the device's own settings.
- **What every relay keeps for anybody.** Vault records and the mailboxes of invitation links carry no owner, so a relay with owners keeps them for whoever brings them, and it relays connections for whoever asks, within orbitdb-relay's limits.
- **Two steps can be many people.** Each step of `RELAY_CIRCLE_DEPTH` multiplies the circle: a hundred contacts with a hundred contacts each are ten thousand address books. `1` keeps a relay to its owners' contacts.
- **Eight relays of contacts.** An app follows the relays of at most eight contacts' cards, the ones most contacts name first. The books of the other contacts reach it over the relays the two have in common.
- **Measured on one machine, not yet on a small node.** How many address books one relay keeps is [below](#what-one-relay-carries). How many apps it serves at once is known only up to about 25. From orbitdb-relay 0.12.0 on, a relay connects to the relays it sees on its discovery topic (`RELAY_PEER_DISCOVERY`, [Configuration](configuration.md)), but does not copy their address books for that ([peer relays](https://github.com/NiKrause/orbitdb-relay/blob/main/docs/docusaurus/docs/concepts/peer-relays.md)). How many people that serves is not measured; [below](#when-two-relays-are-peers) is what it does for two.

### When two relays are peers

Two people whose apps share no relay, and no other way to each other, still keep each other's card current when their relays are peers: `tests/PeerRelays.spec.js` runs it with Alice's network reaching only relay A, Bob's only relay B, B connected to A (`RELAY_PEERS`), and WebRTC off ([#309](https://github.com/NiKrause/deContact/issues/309)).

- **A relay passes a change on by itself.** Alice changes her city while Bob's app is closed. Her app writes her card into Bob's book (her card for him lives there, sealed to him) and publishes the entry on the book's topic; relay A takes it. Relay B, which holds Bob's book because his app brought it once, hears the same topic and has the entry from A before Bob's app is open again.
- **A relay fetches what it is asked for.** Relay B started anew holds no book open. Alice changes her city again, only relay A takes it, and Alice's app closes. When Bob's app opens his book on relay B, B opens it too, meets A on the book's topic, and the two exchange their newest entries: Bob reads the new city, through B alone.
- **What it takes.** Both relays keep the book (each keeps every book an app brings, or one of its owners' circle), and the two are connected. A relay dials the relays it sees on the discovery topic only at public and AutoTLS addresses; the test's relays, on one machine, have none, so B is told A's address. Whether two of Le Space's relays on Aleph find each other by themselves is not tested.
- **Without the connection** (relay B started with `RELAY_PEER_DISCOVERY=off` and no `RELAY_PEERS`) the same test fails where B should have Alice's entry: it does not get it.

## What one relay carries

A load test ([`scripts/relay-load.mjs`](../scripts/relay-load.mjs), [#234](https://github.com/NiKrause/deContact/issues/234) step 2) starts `src/relay.js` and scripted people who do what the app does. Each has an address book, writes their own card and a placeholder for each contact, and writes their card, sealed and with the owner's invitation, into each contact's book. They reach the relay over WebSockets, one after the other, and only the relay connects them. Then one card changes while its contact's device is off, the device comes back, and the same again after the relay restarts.

Measured on 2026-12-05 in a container with 4 cores (Xeon, 2.3 GHz) and 16 GB, Node 22, orbitdb-relay 0.11.2, the relay with nobody as its owner. Each person has 20 contacts, so each book holds 41 entries. The cards have no photo unless the row says so.

| People (books) | Memory of the relay | Disk | Open files | Every card exchanged |
| --- | --- | --- | --- | --- |
| none | 185 MB | 0 | | |
| 100 | 503 MB | 14 MB | 844 | 2,000 cards in 2 min, none lost |
| 100, each card with a photo | 633 MB | 95 MB | 842 | 2,000 cards in 3 min, none lost |
| 300 | 681 MB | 37 MB | | 6,000 cards in 5 min, none lost |
| 1,000 | 1,165 MB | 124 MB | 8,058 | 20,000 cards in 25 min; 640 not by themselves, 51 of them not within a minute: a limit of the app, lifted since (see below) |

- **Memory.** About 200 MB for the relay itself and about 1 MB for each address book it holds. The relay keeps every book open from the first time it is brought until it stops. After a restart it holds none: it opens each book again when an app asks for it. Restarted on the 1,000 books, it used 201 MB, and 276 MB once the test had asked it for about twenty of them.
- **Disk.** About 125 KB a book without photos. A photo goes into the book of each contact, sealed (below 60 KB), and again with every change of the card: about 950 KB a book where every card has one. Nothing is deleted.
- **Open files.** Eight for each book the relay holds (two LevelDB stores of four files each). A relay that may open no more takes no new book, and says nothing about it; it goes on answering for the books it holds. Node raises its own limit to the system's hard limit, so this happens only where that limit is low. The Compose file of the guide sets 65,536, room for about 8,000 books. The test can run the relay with a limit (`--relay-open-files 1024`): with 1,024 it took 120 books and no more.
- **Books an app hears of.** A relay is subscribed to the pubsub topic of every book it keeps, and names them all to a device that connects. The device publishes a new entry of a book to the peers it knows to be subscribed to the book's topic. gossipsub bounds what it keeps of one peer's subscriptions, and drops what is over without a word. With gossipsub's own bounds an app kept the first 968 books a relay named (1 MiB, each subscription charged the length of its topic and 1,024 bytes), and none of a relay with 5,000 books or more (a list of more than 5,000 subscriptions is not read at all). The app sets both for a relay with 8,192 books ([`pubsub-limits.js`](../src/lib/network/pubsub-limits.js)), about where the guide's open files end. A relay hears of an app's books with gossipsub's own bounds: they hold while an app keeps fewer than 968 books open at once.
- **Processor.** Taking in 1,000 books, ten at a time, kept the relay at about half a core. Writing 20,000 cards, ten people at a time, kept it busy for about three quarters of a core; the scripted people used the rest of the machine.
- **A changed card.** On the relay 0.1 s after it was written, and on the contact's device 0.1 s after the device came back, with 100, 300 and 1,000 books, before and after the relay restarted. That is on one machine: over the internet add the way there and back.
- **When something did not arrive.** Until the app's bounds were raised ([above](#what-one-relay-carries), *Books an app hears of*), 640 of 20,000 cards did not reach the relay by themselves with 1,000 books, in two runs on two machines; with 100 and 300 books there were none. They were the 20 cards of each of the 32 books the relay had taken last: the books past the 968 an app heard of. A card for one of them was published to nobody. It reached the relay only when its writer sent its heads, as the app does when it hands a book to a relay ([`relay-heads.js`](../src/lib/network/relay-heads.js)): 589 of them in the first run and 499 in the second; the other 51 and 141 were not on the relay a minute later either, and the test gave up on them. The writers of such a book did not hear of each other's cards, so the book had several newest entries at once, and OrbitDB's head exchange does not read several heads that arrive in one piece ([orbitdb#1261](https://github.com/orbitdb/orbitdb/issues/1261)): the 807 errors in the relay's log of the second run (`CBOR decode error: too many terminals, data makes no sense`, in `receiveHeads`) were in 32 books. That fault was still there for a book two people write into before they hear of each other, until deContact's patch of OrbitDB took its fix ([How it works](how-it-works.md#orbitdb-sync-patch)): a device that opens such a book then held none of its entries, and holds all of them now. The same run after the change (2026-12-12, the same machine, the heap held to 512 MB): all 20,000 cards on the relay by themselves, half of them within 0.6 s and 95 % within 2 s, none late, none lost, and no such error in the relay's log. The test now lists the cards that came late, by the book they went into and by who wrote them (`results.json`, `steps.exchange.late`).
- **A book the relay first sees empty.** A relay opens a book when the app subscribes to it, and keeps it only if it found entries within a few seconds. An app that subscribes and writes later is not looked at again by the relay: the book reaches it only when the app sends its heads, which the app does when it shows a code or opens a link. The test's people bring their books with their first entries in them.

### How large a node

From the table, with room for the system and for apps that are open at once:

| Books the relay keeps | Memory of the node | |
| --- | --- | --- |
| up to 300 | 1 GB | measured: 681 MB |
| up to 1,000 | 2 GB | measured: 1,165 MB |
| up to about 3,000 | 4 GB | not measured: 200 MB and 1 MB a book, as far as 1,000 books went |

Open apps come on top: 25 of them at once took about 500 MB more ([below](#what-is-not-measured)).

The table's numbers are what the relay used with 16 GB to spare. Node takes less when it is given less, so the relay was run again with its heap held down (`--relay-memory`, Node's `--max-old-space-size`), on 2026-12-12 on a Mac with orbitdb-relay 0.11.2, where its memory is what it says of itself on `/metrics`:

| Books | Heap held to | Memory of the relay at rest | |
| --- | --- | --- | --- |
| 300 | 256 MB | 425 MB | every book and all 6,000 cards taken, none lost |
| 1,000 | 512 MB | 772 MB | every book and all 20,000 cards taken, none lost and none late (the run after the app's bounds were raised, see above; the run before it: 721 MB, and the 640 cards) |

The relay did not stop in either run. That is not yet a relay in a container or on a node with 1 GB or 2 GB in all: [on a node](#on-a-node) says how to measure that.

A relay with owners keeps the books of their circle only ([above](#who-a-relay-keeps-address-books-for)), and only the books that are brought to it. At depth 1 that is the owners and their contacts: a family of four with 200 contacts each is at most about 800 books, a small node's worth. At depth 2, the default, their contacts' contacts may come too. Disk is no concern below a few GB unless many cards carry photos and change often.

### What is not measured

- **Many apps open at once.** An app that stays open dials every other deContact app it hears of on the discovery topic, which without WebRTC means through the relay. With 100 books and 25 such apps the relay used 1,009 MB instead of 503 MB and 60 % of a core, with 50 apps 1,284 MB. The machine running the scripted apps was then the limit, not the relay (they lagged by up to 3.6 s), so the times a change took to reach an open app in this step are not reported. Measuring more needs the scripted apps spread over several machines.
- **Many apps reached through one relay share one IP address for gossipsub.** gossipsub scores down the peers behind one IP address once there are more than ten. An app reached through a relay counts at the relay's address, and so does the relay itself. With 20 open apps on one relay, a writing app had nobody left in its gossipsub mesh for the contact's book: a card it wrote reached neither the relay nor the open app of the contact, until the writer sent its heads. Without that score (`--one-address-ok`) it arrived within 7 s, and the measurements with 25 and 50 open apps above ran without it. The test's apps all ran on one machine, so their direct connections shared an address as well, and the apps had WebRTC off; whether real phones, which mostly reach each other over WebRTC, run into this has not been tried.
- **A real node, the internet, real phones.** Everything above ran on one machine, the relay in a container with 16 GB. That 1 GB is enough for 300 books is what the relay used there, not a relay that was held to 1 GB. The test can measure a relay on a node now ([below](#on-a-node)); no such run is reported here yet.

To run it:

```bash
pnpm relay:load --people 300 --contacts 20       # the relay's numbers for 300 books
pnpm relay:load --people 100 --photos 1          # every card with a photo
pnpm relay:load --people 100 --online 10,25      # and then 10, then 25 apps open at once
```

It prints each step and writes `results.json` into `--out` (by default a folder in the system's temporary directory), the relay's log beside it. On Linux the relay's numbers are what the system says of its process; elsewhere (a Mac) what the relay says of itself on its `/metrics` page, where its open files are not counted.

### On a node

With `--relay` the test starts no relay: it measures one that runs elsewhere, as its operator started it, with the scripted people on another machine and the internet between them.

On the node, the relay of [the guide](run-a-relay.md) with a second Compose file for the test ([`relay/docker-compose.load-test.yml`](../relay/docker-compose.load-test.yml)):

```bash
cd deContact/relay    # with .env as in the guide
RELAY_MEMORY=1g docker compose -f docker-compose.yml -f docker-compose.load-test.yml up -d --build
```

That file makes three changes, none of them for a relay people use. The relay keeps every address book, since the scripted people are nobody's contacts. It has no limits per address, since they all come from one machine. And the container may use `RELAY_MEMORY` and no swap, so that a larger node stands in for a smaller one: Node.js sizes its heap by the container's limit as it would by the memory of a small node.

On the machine that runs the test, the relay's HTTP page through an SSH tunnel (the relay shows it to its own node only), then the test:

```bash
ssh -N -L 9090:127.0.0.1:9090 user@node &
pnpm relay:load --people 300 --contacts 20 --relay http://127.0.0.1:9090 \
  --relay-disk-command "ssh user@node 'docker exec relay-relay-1 du -sb /data | cut -f1'" \
  --relay-restart-command "ssh user@node 'cd deContact/relay && docker compose restart relay'"
```

- **What it reads.** The relay's memory, processor time and open files from `/metrics` on that page; the books it holds from `/pinning/stats`. The scripted people dial the WebSocket address the page names first (`--relay-address` names another).
- **What needs a command.** The size of the relay's data and a restart: only the node can say or do that. Without `--relay-disk-command` the disk is not measured, without `--relay-restart-command` step 5 is left out.
- **Start on empty data** for numbers that compare: what the relay held before counts into its memory. The test says so when the relay holds books already. `docker compose down -v` empties it.
- **Afterwards** start the relay again without the second file, or remove it: as the test needs it, it keeps every address book anybody brings.

Tried on one machine only so far: against a relay started by hand, with 30 scripted people, every step ran, the restart by its command included.
