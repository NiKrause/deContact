# Configuration

[README](../README.md) · [How it works](how-it-works.md) · [Relays](relays.md) · **Configuration** · [Development](development.md)

## App

Set at build time through Vite (see [`.env.example`](../.env.example)):

| Variable | Default | Meaning |
|---|---|---|
| `VITE_SEED_NODES` / `VITE_SEED_NODES_DEV` | *(empty)* | Comma-separated relay multiaddrs dialled first, in production / in `pnpm dev` |
| `VITE_ALEPH_RELAY_DISCOVERY` | `true` | Also dial Le Space's relays on Aleph: the ones from the last start at once, new ones as soon as Aleph names them ([Finding the relays](relays.md#finding-the-relays)) |
| `VITE_P2P_PUPSUB` / `VITE_P2P_PUPSUB_DEV` | `todo._peer-discovery._p2p._pubsub` | Comma-separated pubsub peer-discovery topics |
| `BASE_PATH` | *(empty)* | Base path of the build, e.g. `/deContact` |

## Relay

`src/relay.js` reads the [orbitdb-relay environment](https://github.com/NiKrause/orbitdb-relay), among others:

| Variable | Meaning |
|---|---|
| `RELAY_PRIV_KEY` | Hex protobuf private key for a stable peer id (otherwise one is generated and kept in `DATASTORE_PATH`) |
| `RELAY_WS_PORT` | WebSocket port browsers dial (default `9092`, Docker `12345`) |
| `DATASTORE_PATH` | Where keys, blocks and replicas are stored |
| `RELAY_OWNER_DIDS` | The DIDs of the people the relay is run for, separated by commas. Set, the relay keeps the address books of these people, their contacts and their contacts' contacts only ([Who a relay keeps address books for](relays.md#who-a-relay-keeps-address-books-for)). Not set, it keeps every address book |
| `RELAY_CIRCLE_DEPTH` | How many steps from an owner a book may be: `0` to `3`, default `2` |
| `PUBLIC_IPV4` | The server's public address. Set, the relay's page lists only addresses that can be dialled from the internet |
| `VITE_APPEND_ANNOUNCE` | Addresses the relay announces beside the ones it listens on, separated by commas: on a server, its public address and ports. AutoTLS needs them to get the certificate |
| `METRICS_PORT`, `METRICS_HOST` | Port (default `9090`) and interface (default `127.0.0.1`) of the relay's page with `/multiaddrs` and `/health`. In a container with a published port: `0.0.0.0` |
| `PUBSUB_TOPICS` | Discovery topics to forward (default `todo._peer-discovery._p2p._pubsub`) |
| `RELAY_PEER_DISCOVERY` | Where the relay looks for other relays to connect to: `pubsub` (the default: the relays it sees on its discovery topics), `aleph` (Le Space's list on Aleph), both separated by a comma, or `off` (none). `RELAY_PEERS` names relays to stay connected to |
| `RELAY_UNHANDLED_REJECTIONS` | `exit`: a promise nobody handled ends the relay, as Node does by default. Not set, the relay logs it and counts it on `/metrics` (`relay_unhandled_rejections_total`) and keeps running |

## In the app

In **Settings → Network**, *WebRTC* can be switched off. After a reload, other browsers are then reached only through the relay.

Under *Your own relay* in the same section, the address of a relay you run can be entered. It is kept on the device and dialled at every start, before the built-in relays, and your business card names it, so your other devices and your contacts use it too ([Relays](relays.md#a-relay-of-your-own-in-the-app)).

**Settings → Developer**, the last section, shows the DID, this device's peer id and the number of connected peers, and offers two drop actions, each behind a confirmation: *Drop Followed & Follower DBs* (this device's copies of the contacts' books; the own book stays, also when a contact added by hand names it) and *Drop AddressDB* (this device's copy of the own book).
