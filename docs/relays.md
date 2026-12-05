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

## A relay of your own in the app

**Settings → Network → Your own relay** takes the address of a relay you run, or somebody you trust ([#228](https://github.com/NiKrause/deContact/issues/228), step 1 of 5).

- **What to paste.** Whatever the relay prints: one address, several lines, or the JSON of its `/multiaddrs` page. The app takes the addresses a browser can dial, which are the WebSocket ones that end in `/p2p/<peer id>`, and leaves out TCP and QUIC. From the published app (an https page) only an encrypted address counts, with `/tls/ws` or `/wss` in it: the relay needs a certificate, which orbitdb-relay's AutoTLS gets by itself on a server with a public address.
- **What the app asks before it saves.** The relay has to answer at the address, offer the circuit relay's hop protocol, and hold your address book after the app sent it the book's heads. Only a relay that knows deContact's access controller does the last: `src/relay.js`, or orbitdb-relay 0.11 and later started with `RELAY_ACCESS_CONTROLLERS=@le-space/orbitdb-access-controller-decontact`. The check takes up to half a minute and says what failed.
- **What is kept.** The relay's peer id and up to four addresses, in this device's `localStorage` under `decontact.relays`; up to three relays. Nothing is written into the address book, so each device is told by itself until the relay is named on the business card (step 2).
- **What it changes.** The relay is dialled at every start, a second before the built-in ones, and the app keeps a reservation on it beside the two it keeps on the others. A relay that is lost is dialled again whatever the others give. Your address book goes to it like to any relay you are connected to.
- **Removing it.** *Remove* takes it off the device and closes the connection; what the relay holds of your book stays there.

A contact's app does not dial your relay yet: it reaches you through a relay both of you are connected to, as before. That is step 2.
