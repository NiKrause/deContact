# Relays

[README](../README.md) · [How it works](how-it-works.md) · **Relays** · [Configuration](configuration.md) · [Development](development.md)

Relays let browsers find each other, carry a connection when WebRTC can't, and keep a replica of the address books for people who are offline. They can't change what's in a book: every entry is checked with the [access controller](how-it-works.md#who-may-write-into-an-address-book). Nor can they read it: every card is sealed to the book's owner, and a relay keeps only ciphertext ([Encryption](how-it-works.md#encryption-sealed-to-the-reader)).

- **Le Space's relays on Aleph.** The app dials the `orbitdb-relay` instances registered on [Aleph](https://aleph.cloud) under `relay:orbitdb-relay:orbitdb-relay`, over their secure WebSocket addresses. Browsers find each other on the relays' discovery topic, `todo._peer-discovery._p2p._pubsub`. See [Finding the relays](#finding-the-relays).
- **Your own relay.** `src/relay.js` is [orbitdb-relay](https://github.com/NiKrause/orbitdb-relay) with deContact's access controller. Run it yourself and enter its address in the app, under **Settings → Network** ([A relay of your own in the app](#a-relay-of-your-own-in-the-app)), or build it into your own copy of the app with `VITE_SEED_NODES`.
- **When the relay keeps replicas.** It replicates address books only if it knows the access controller: deContact's own relay always does, and Le Space's relays from orbitdb-relay 0.11.0 on (via `RELAY_ACCESS_CONTROLLERS`). Without that, contact data arrives only over a direct WebRTC connection between the browsers.
- **The vault records.** Relays also keep the public vault record that lets a new device open the vault with a second passkey or the recovery words ([#60](how-it-works.md#a-device-that-has-nothing-yet)). It lives in an OrbitDB event log with OrbitDB's own `ipfs` access controller, which every orbitdb-relay knows.
- **Identities.** Every entry, in an address book or a vault log, is written by the vault's Ed25519 identity, an OrbitDB identity of type `webauthn`. A relay verifies it with `@le-space/orbitdb-identity-provider-webauthn-did`, which orbitdb-relay registers. deContact's relay and Le Space's relays run orbitdb-relay 0.11.1, with the provider's security release 0.14.0, the version the app uses.

## Finding the relays

The app finds Le Space's relays with the libp2p discovery service of [`@le-space/aleph-bootstrap`](https://www.npmjs.com/package/@le-space/aleph-bootstrap):

- **First start.** The app asks Aleph (`api.aleph.im`) and dials the relays it lists. The app does not wait for the answer: it starts at once, and the relays connect when Aleph has answered.
- **Every later start.** The app dials the relays it found last time at once. It asks Aleph again only when that list is older than six hours, or when none of those relays answers within 10 s. New relays are dialled as soon as Aleph names them.
- **What is kept.** The browser keeps the relays' signed registrations in `localStorage`, under a key starting with `le-space:aleph-bootstrap:relays:v1:`. Each one is verified again when it is loaded. A registration older than 24 h is not dialled, and neither is a relay that failed three dials in a row.
- **Redeployed relays.** A deployed relay registers as `relay:orbitdb-relay:orbitdb-relay:<instance hash>`. The app matches the name, so it still finds the relay after a redeploy brings a new instance. Smoke-test and E2E relays in the same channel have other names and are left out.

## Run your own relay

On a rented server, step by step, with a certificate the relay gets by itself: [Run a relay of your own](run-a-relay.md). In short, on your own computer:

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
[`relay/docker-compose.yml`](../relay/docker-compose.yml) is the same with what a server needs: the public address the relay announces, its ports, whom it keeps address books for, and its page with the addresses. That page (`/multiaddrs`, port `9090`) listens inside the container only, unless `METRICS_HOST=0.0.0.0` is set and the port is published. The steps are in [Run a relay of your own](run-a-relay.md).

## A relay of your own in the app

**Settings → Network → Your own relay** takes the address of a relay you run, or somebody you trust ([#228](https://github.com/NiKrause/deContact/issues/228), steps 1 and 2 of 5; for whom a relay keeps books is [below](#who-a-relay-keeps-address-books-for)). The section links to [Run a relay of your own](run-a-relay.md) (step 4).

- **What to paste.** Whatever the relay prints: one address, several lines, or the JSON of its `/multiaddrs` page. The app takes the addresses a browser can dial, which are the WebSocket ones that end in `/p2p/<peer id>`, and leaves out TCP and QUIC. From the published app (an https page) only an encrypted address counts, with `/tls/ws` or `/wss` in it: the relay needs a certificate, which orbitdb-relay's AutoTLS gets by itself on a server with a public address.
- **What the app asks before it saves.** The relay has to answer at the address, offer the circuit relay's hop protocol, and hold your address book after the app sent it the book's heads. Only a relay that knows deContact's access controller does the last: `src/relay.js`, or orbitdb-relay 0.11 and later started with `RELAY_ACCESS_CONTROLLERS=@le-space/orbitdb-access-controller-decontact`. The check takes up to half a minute and says what failed.
- **What is kept.** The relay's peer id and up to four addresses, in this device's `localStorage` under `decontact.relays`, and on your business card ([below](#the-relay-on-your-business-card)); up to three relays.
- **What it changes.** The relay is dialled at every start, a second before the built-in ones, and the app keeps a reservation on it beside the two it keeps on the others. A relay that is lost is dialled again whatever the others give. Your address book goes to it like to any relay you are connected to.
- **Removing it.** *Remove* takes it off the device and off your business card, and closes the connection; what the relay holds of your book stays there.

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
# your DID: tap your own code in the app to copy its text; the DID is the part before "?peer="
docker run -p 12345:12345 -e RELAY_OWNER_DIDS=did:key:z6Mk… -v relay-data:/data decontact-relay
```

- **The owners.** One DID or several, separated by commas: a family, a club, a company. The text of a code as the app copies it (`did:key:…?peer=…`) is taken too. What is no DID stops the relay at the start, so that a typing mistake does not leave it open.
- **How far.** `RELAY_CIRCLE_DEPTH` says how many steps from an owner a book may be: `0` the owners alone, `1` their contacts too, `2` their contacts' contacts too (the default), `3` at most. Each step multiplies the people.
- **How the relay knows.** From what every holder of an address book can read without a key: whom the book belongs to, and the keys of its documents. A contact's card lies under `contact:<their DID>`; a revoked invitation under `revoked:<their DID>`. Whoever has a card in a book, or the place its owner made for one, and is not revoked there, is a contact of that owner. The cards stay sealed.
- **What happens to a book from outside.** The relay does not open it: it fetches nothing of it, stores nothing and answers no question about it. The app that brought it carries on with its other relays. Somebody who enters such a relay as their own is told that it does not keep their address book.
- **When the circle changes.** A new contact's book is taken the next time their app, or a contact's, hands it over; that can take a minute. A contact who was removed, or whose invitation was revoked, drops out with everybody who was in through them only: their books take nothing new, and are not opened again after the next start. What the relay stored of them stays on its disk.
- **What it keeps for this.** `decontact-circle.json` in `DATASTORE_PATH`: per book, the keys above with the place of their latest entry in the log. OrbitDB shows the relay each entry once, so this file is what the relay goes by after a restart. It names who is whose contact, as the books beside it do.
- **Turning it on for a relay that holds books already.** The relay cannot read the contacts out of what it stored before, and says so at the start. Delete the `orbitdb` folder in `DATASTORE_PATH` once (not the blocks beside it) and start it again: the apps hand their books over again and the relay checks every entry anew.
- **What it does not limit.** Connections: the relay still relays for whoever dials it. And the small records that carry no owner: the vault records a new device opens the vault with, and the mailboxes of invitation links. Only address books are told apart.
- **Somebody you invite.** They are outside the circle until your address book has a place for their card, which your app makes when it answers them. Until then the relay keeps nothing of their book, and your two apps exchange the cards through the relay's circuit, as long as both are open. The link's mailbox is kept for anybody, so your card also reaches them while your phone is off.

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
- **Not measured.** No load test has been run: how many address books a relay of a given size keeps, and how many apps it serves at once, is not known. Relays do not know each other and pass nothing on between them.
