# Run a relay of your own

[README](../README.md) · [How it works](how-it-works.md) · [Relays](relays.md) · [Configuration](configuration.md) · [Development](development.md)

A relay is a node of the network: a small program that runs on a virtual machine, your own hardware or a Raspberry Pi. It connects your devices with your contacts' devices, and it keeps your address book while your devices are off, so that a changed business card arrives anyway. deContact works without one of your own: it uses the built-in relays. With your own, your address book and those of your contacts lie on a node you chose.

This page takes you from a rented virtual machine to a relay node your app uses. You need no domain and you buy no certificate.

## What you need

- **A node with a public IPv4 address.** A small virtual machine from any hoster, your own hardware or a Raspberry Pi, running Linux. A computer at home behind a router does not work without port forwarding. 1 GB of memory is enough for about 300 address books, 2 GB for about 1,000 ([measured](relays.md#how-large-a-node)); your relay keeps the books of you, your contacts and their contacts that reach it.
- **Docker** on it, with Docker Compose. Most hosters offer an image with Docker installed; otherwise see [Docker's instructions](https://docs.docker.com/engine/install/).
- **Two ports open to the internet**: `9091` and `12345`, both TCP. If your hoster has a firewall in front of the node, open them there too.
- **deContact on your phone or computer**, with your address book.

## 1. Copy your DID

Your DID is the name your address book goes by. It is yours, not the relay's: the relay has an address of its own (step 3). The relay is given your DID to know whom it is run for. With it, it keeps your address book, those of your contacts and those of their contacts, and nobody else's. Without it, it would keep the address book of anybody who finds it, on your node.

In the app, open **Settings → Network → Your own relay** and press **Copy my DID**. What you copied looks like this:

```
did:key:z6MkvKud344bLaZNDnDNKa3SjKLwJRpM7GKqjssagUPot7Nv
```

Send it to yourself, so that you have it on the computer you set the node up from.

## 2. Start the relay

Log in to the node and run:

```bash
git clone https://github.com/NiKrause/deContact.git
cd deContact/relay
cp .env.example .env
nano .env
```

In `.env`, set two lines:

```
PUBLIC_IP=203.0.113.50
RELAY_OWNER_DIDS=did:key:z6MkvKud344bLaZNDnDNKa3SjKLwJRpM7GKqjssagUPot7Nv
```

`PUBLIC_IP` is the node's public address, as your hoster shows it. `RELAY_OWNER_DIDS` is what you copied in step 1. Then:

```bash
docker compose up -d --build
```

The first start builds the relay and takes a few minutes. After that the relay runs in the background and starts again by itself when the node restarts.

## 3. Read the relay's address

The relay needs a certificate before a browser may talk to it. It gets one by itself, from [Let's Encrypt](https://letsencrypt.org) through libp2p's AutoTLS service, for a name under `libp2p.direct` that belongs to this relay alone. That takes a minute or two after the first start.

On the node, ask the relay for its addresses:

```bash
curl -s http://127.0.0.1:9090/multiaddrs
```

Wait until the answer has an address with `/tls/` in it, like this one:

```
/ip4/203.0.113.50/tcp/12345/tls/sni/203-0-113-50.k51qzi5u….libp2p.direct/ws/p2p/12D3KooW…
```

Copy the whole answer. You do not have to pick the right address out of it.

## 4. Enter it in the app

In the app, open **Settings → Network → Your own relay**, paste what you copied, and press **Check and save**.

The app dials the relay and asks it to keep your address book. That takes up to half a minute. When it says *Saved*:

- the app dials your relay first at every start, beside the built-in ones;
- your business card names the relay, so your other devices use it too, and your contacts' apps go there for you without anybody entering anything.

## Who your relay keeps address books for

Your own, those of your contacts, and those of your contacts' contacts. Nobody else's: the relay does not open a stranger's address book.

- **Your app tells it who your contacts are**, once you entered the relay as your own (step 3), and again whenever they change. Their contacts come in when they entered your relay as their own too: nobody's contacts are told to a relay they did not choose ([Relays](relays.md#who-a-relay-keeps-address-books-for)).
- **Somebody from your family, club or company** can enter the relay's address in their app as their own, once you have exchanged cards with them. Give them what you copied in step 3.
- **Run it for several people** by putting all their DIDs in `RELAY_OWNER_DIDS`, separated by commas.
- **Narrower or wider**: `RELAY_CIRCLE_DEPTH=1` in `.env` keeps it to you and your contacts, `0` to you alone.

After a change in `.env`, run `docker compose up -d` again. More in [Relays](relays.md#who-a-relay-keeps-address-books-for).

## What you can see as the operator, and what not

You are trusted with what any relay learns:

- **You can see** the IP addresses of the devices that dial the relay, and who is whose contact: an address book says whom it belongs to and whose cards lie in it.
- **You cannot see** what is on a card. Every card is sealed to the owner of the book it lies in; the relay keeps ciphertext. You cannot change a book either: every entry is signed.

If others use your relay, tell them so.

## Keeping it running

| | |
| --- | --- |
| See what it does | `docker compose logs -f relay` |
| Update | `git pull`, then `docker compose up -d --build` |
| Stop | `docker compose down` (the data stays) |
| Its data | the Docker volume `relay_relay-data`: the relay's key, its certificate and the address books |

The relay's address depends on its key. If the volume is lost, the relay comes back under a new address, and everybody has to enter it again. `docker compose down -v` deletes the volume.

## When something does not work

| What you see | What to check |
| --- | --- |
| `docker compose up` says a variable is missing | `.env` is not in the `relay` folder, or one of the two lines is empty |
| The relay keeps starting again, and `docker compose logs relay` says `RELAY_OWNER_DIDS: … is not a deContact DID` | The DID was not copied whole. It starts with `did:key:z6Mk`. The text of your own code does too: the relay takes the DID out of it |
| No address with `/tls/` after several minutes | Ports `9091` and `12345` are not open from the internet (the node's firewall, the hoster's firewall), or `PUBLIC_IP` is not the node's public address. The node also has to reach the internet over HTTPS |
| The app says the relay did not answer | The same two causes; or you pasted the address before it had `/tls/` in it |
| The app says *A browser cannot dial this address* | The answer you pasted has no address with `/tls/` yet: wait and ask the relay again |
| The app says the relay does not keep your address book | Your DID is not in `RELAY_OWNER_DIDS`, and you are not a contact of somebody who is |
| A phone reaches the relay at home, but not on some other network | That network lets only the usual ports through. If port `443` is free on your node, set `RELAY_WS_PORT=443` in `.env`, open that port, start again, and enter the new address |

## What this page leaves out

- Running the relay without Docker: `node src/relay.js`, see [Relays](relays.md#run-your-own-relay).
- What the image is made of, and how it differs from an orbitdb-relay as it ships: [How the relay is built](relays.md#how-the-relay-is-built).
- Every setting of the relay: [Configuration](configuration.md) and [orbitdb-relay](https://github.com/NiKrause/orbitdb-relay), which deContact's relay is built on.
