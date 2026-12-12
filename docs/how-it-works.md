# How deContact works

[README](../README.md) · **How it works** · [Relays](relays.md) · [Configuration](configuration.md) · [Development](development.md)

- [Architecture](#architecture)
- [Content-Security-Policy](#content-security-policy)
- [Data model](#data-model)
- [Identity: passkeys and the vault](#identity-passkeys-and-the-vault)
- [Encryption: sealed to the reader](#encryption-sealed-to-the-reader)
- [Exchanging contact data](#exchanging-contact-data)
- [Who may write into an address book](#who-may-write-into-an-address-book)

## Architecture

```mermaid
flowchart LR
    subgraph Browser["Browser (SvelteKit PWA)"]
        UI["UI<br/>contacts, QR, settings"]
        ODB["OrbitDB 4<br/>documents DB per address book"]
        H["Helia 7<br/>bitswap + LevelDB blockstore"]
        L["libp2p 3<br/>WebSockets · WebRTC · circuit relay<br/>gossipsub · pubsub peer discovery<br/>/decontact/request/1.0.0"]
        UI --> ODB --> H --> L
    end

    subgraph Relay["orbitdb-relay"]
        CR["circuit relay v2"]
        REP["replicas of the address books<br/>(sealed; checked with the same access controller)"]
    end

    ALEPH[("Aleph network<br/>relay registrations")]

    L -- "wss / relayed circuit" --> CR
    L -. "WebRTC (direct)" .-> L2["another browser"]
    L -- "find relays<br/>@le-space/aleph-bootstrap" --> ALEPH
    ODB -- "heads + blocks" --> REP
```

| Layer | Used for |
|---|---|
| **libp2p** | Connections between browsers and relays: WebSockets to the relay, WebRTC between browsers, circuit relay as fallback, gossipsub for OrbitDB and peer discovery, and deContact's own protocol for [contact requests](#requests), peer to peer |
| **Helia** | Content-addressed blocks (OrbitDB entries, manifests) over bitswap, stored in IndexedDB (LevelDB) |
| **OrbitDB** | One `documents` database per address book, a CRDT log that merges concurrent writes. 4.0.2 with a [sync patch](#orbitdb-sync-patch) |
| **Passkey vault** | One root secret, opened by any of your passkeys or your recovery words ([below](#identity-passkeys-and-the-vault)) |
| **did:key** | Ed25519 identity derived from the vault's root. It signs OrbitDB entries, requests and invitations; its X25519 counterpart is the key cards and requests are sealed to |
| **orbitdb-relay** | Circuit relay, discovery hub and an always-on replica of the address books |

### OrbitDB sync patch

Until [orbitdb/orbitdb#1260](https://github.com/orbitdb/orbitdb/pull/1260) is released, deContact applies it to `@orbitdb/core` 4.0.2 as a pnpm patch ([`patches/@orbitdb__core@4.0.2.patch`](../patches/@orbitdb__core@4.0.2.patch), `pnpm.patchedDependencies`). It changes only `src/sync.js`, for a reader that reaches a writer only through a third peer such as a relay ([orbitdb#1255](https://github.com/orbitdb/orbitdb/issues/1255)), which is the usual case at a conference, with a phone on mobile data:

- heads learnt through the heads exchange are announced on the topic once, so a peer in the middle passes them on;
- on opening a database, the heads are exchanged with peers that were already subscribed, the relay included;
- the heads handler is registered before subscribing, so an early dial finds it;
- `join` is emitted once per peer;
- heads dials run outside the database's queue: a dial that hangs on a peer reachable only through a relay circuit no longer holds up the exchange with the relay.

One change in the patch is deContact's own and not part of that pull request: the heads exchange also runs over a limited connection, the circuit a relay carries between two browsers (`runOnLimitedConnection`). OrbitDB leaves it off because the entries the heads point to follow by bitswap, which refuses such a connection by default. deContact's bitswap and gossipsub run there already ([`p2p-operations.js`](../src/lib/network/p2p-operations.js)), so only the heads were missing. Without them, two browsers that reach each other through a relay only learnt each other's address book from a relay that keeps it. A relay run for a circle keeps no book of a stranger ([Relays](relays.md#who-a-relay-keeps-address-books-for)): Alice then wrote her card into Carol's book without knowing what was in it, her entry sorted before Carol's placeholder for her, and Carol never saw the card ([#234](https://github.com/NiKrause/deContact/issues/234), `tests/InvitationRelay.spec.js`).

The patch applies to every OrbitDB in this repository, the E2E tests' local relay included. Le Space's relays on Aleph run orbitdb-relay with its own OrbitDB, which republishes the heads it syncs by itself.

### Bitswap: a block that came too early

`@helia/bitswap` 4.0.20 adds a wanted block to its list, sends the list, and only then starts to listen for the block. Sending waits for the sends already under way. A peer that connects in that moment is given the whole list at once, and its answer came before anybody listened: the block was dropped, the want was marked as answered and sent to nobody else, and whoever asked waited until their timeout. In deContact that was the check of whose address book a request names ([`book-owner.js`](../src/lib/network/book-owner.js)): the requester's app had just connected, so its request and its block arrived together, and the request went unanswered after 30 seconds with *Failed to load block*. A pnpm patch ([`patches/@helia__bitswap@4.0.20.patch`](../patches/@helia__bitswap@4.0.20.patch)) listens before it sends. It applies to every Helia in this repository, the relay included.

### Relay: an aborted routing request

orbitdb-relay's Helia asks a delegated routing endpoint over HTTP who has a block it lacks (`withHTTP`, `https://delegated-ipfs.dev`; orbitdb-relay 0.11 has no setting for it, so the E2E tests' relays ask it too). `@helia/delegated-routing-v1-http-api-client` 9.0.2 cancels the body of such an answer when the request is aborted, by its timeout, its caller or a stopping node. While the answer is still being read, the body is locked and `cancel()` rejects; nobody handled that rejection, and Node.js ended the relay with *Invalid state: ReadableStream is locked*. It needs an answer that is under way at that moment, so it is rare: it ended the relay in the middle of one E2E run. A pnpm patch handles the rejection in `getProviders`, `getPeers` and `getClosestPeers` ([`patches/@helia__delegated-routing-v1-http-api-client@9.0.2.patch`](../patches/@helia__delegated-routing-v1-http-api-client@9.0.2.patch)); the read ends by the request's own signal, as before. [`src/relay.spec.js`](../src/relay.spec.js) aborts all three while a local endpoint's answer arrives, with the copy of the client the relay runs. The patch acts on a relay installed from this repository (`pnpm relay`, the Docker image), not on Le Space's relays on Aleph, which install orbitdb-relay themselves.

### The network in the header

The antenna in the header is red without a peer, yellow with one (usually the relay) and green with more, with their number next to it, at every width. A click, a tap, Enter or Space opens a toggletip (a mouse resting on it opens it too; Escape, a click elsewhere or Tab out of it close it) that names each connected peer: whether it is a **relay** (a configured one or one found on Aleph, `RELAY_TAGS`, or any peer that offers the circuit relay's hop protocol) or **another browser**, its peer id shortened (`12D3Koo…AbCd`, with a button that copies the whole one), and how it is connected: the transport (WebRTC, WebSocket Secure, WebSocket, WebTransport, WebRTC Direct, QUIC, TCP) and whether it is **direct** or **relayed** (a `/p2p-circuit` address, or a connection libp2p marks as limited). WebRTC between two browsers is signalled through a relay, but its data goes directly, so a browser first reached through the relay and then upgraded shows as direct WebRTC, with the relayed circuit that may still be open in a second line. A sum line comes first: *2 peers: 1 relay, 1 browser (direct, WebRTC)*. Another browser's address never shows, since it may hold its IP; a relay's DNS name may, on a line of its own, its long labels shortened in the middle like a peer id (`203-0-113-7.k51qzi5…0a9t.libp2p.direct`, the whole name in its title; `shortHost`). Settings → Network shows the same list. The rule is a pure module, [`peer-list.js`](../src/lib/network/peer-list.js); [`peer-watch.js`](../src/lib/network/peer-watch.js) rebuilds the list on libp2p's `connection:open`, `connection:close` and `peer:identify`, without polling, and the [*Getting ready*](#invitation-links) checklist of *Show my code* counts its relays.

**Where the search for relays stopped.** Below the peers, the toggletip and Settings → Network say what the search for relays did, so that a phone that finds no relay shows why ([`relay-search.js`](../src/lib/network/relay-search.js), [`RelaySearch.svelte`](../src/lib/components/RelaySearch.svelte)):

- **Remembered relays.** How many relays were remembered from an earlier start (`@le-space/aleph-bootstrap` keeps their signed registrations in localStorage).
- **Aleph.** Whether Aleph was asked, since when, and whether it was reached, answered with an error (its status) or answered. An answer is sorted out step by step, as the package does it: its registrations, the current ones (at most a day old by this device's clock), deContact's own (profile and registration), and the ones that pass the package's check. Then comes how many relays were taken. When a registration's signatures do not hold, the reason shows. When no registration is current and the newest is older than a day, the app asks whether the device's clock is right.
- **Each relay.** What became of it last, with the time: not reachable, connected, a slot reserved, the reservation refused, connected but without the relay service, disconnected. When a dial or a reservation failed, the reason shows as the browser or libp2p gave it.

The package reports none of this itself. deContact hands it a `fetch` and a `cache` that tell: the package's own cache, under the key it would use, so the relays remembered before stay. The answer is read a second time from a copy, with the package's exported functions, and the package's own way through it is unchanged. Dial and reservation failures come from [`peer-connectivity.js`](../src/lib/network/peer-connectivity.js) (`onRelay`). Reservations are taken from our own `/p2p-circuit` addresses, and connections from libp2p's events. It is kept in memory only and never stored.

**A relay of one's own.** The toggletip's last line says how to add one: *Add your own relay* leads to Settings → Network, where its address is entered ([Relays](relays.md#a-relay-of-your-own-in-the-app)); it shows once there is an address book, since Settings open with one. *How to run a relay of your own* opens the [guide](run-a-relay.md) in a new tab, for everybody.

**A relay an hour later.** libp2p keeps its peer store in IndexedDB, across starts. An address in it counts for an hour after it was first seen (`@libp2p/peer-store`'s `MAX_ADDRESS_AGE`), and entering the same address again keeps that first time. A record goes only after six hours without a change, and every start changes it. So on a phone that opened deContact again and again, a relay seen more than an hour before had no address left: every dial by its peer id failed with *NoValidAddressesError*, although Aleph named it at every start. In an app that stays open, the same happens an hour after a relay was first seen, once it has to be dialled again. [`relay-book.js`](../src/lib/network/relay-book.js) keeps relays reachable:

- Before libp2p starts, the peer records of earlier starts are deleted (`/peers/…` in the datastore, nothing else). Relays come again from Aleph, the package's list in localStorage and the configured ones; other browsers from pubsub discovery and the cards' devices.
- The relays' addresses are kept in memory: from the package's records as it loads or saves them, as it announces them, and from the configured list.
- Before a relay is dialled again ([`peer-connectivity.js`](../src/lib/network/peer-connectivity.js)), and as soon as Aleph announces it, its record is made new when the peer store does not give all of those addresses: deleted and entered again, with its tags. Then the dial by peer id, ours and libp2p's own, finds them. It stays a dial by peer id, as bootstrap and Aleph discovery dial: with a dial by address beside theirs, the relay did not take a new address book (`tests/Passkeys.spec.js` failed every time; why was not found out).

## PWA and link previews

- **Installable, in each language.** Each language's page links a manifest of its own, written at build time from the catalogues ([`web-manifest.js`](../src/lib/web-manifest.js)): `manifest.json` for English, `de/manifest.json` for German, with the description and labels in that language. Both name the same app: the same `id` (the app's own address, `/deContact/` on GitHub Pages) and scope; only the page an installed app opens differs. Icons of 192 and 512 pixels, one of them maskable. The E2E test asks Chrome whether it can install the app, and that both pages give the same app id.
- **Shortcuts.** A long press on the installed app's icon offers *Show my code* and *Scan a code*. They open Exchange at `#/?open=code` or `#/?open=scan`; once the address book is open, Exchange opens the code or the camera and drops the request from the address, so a reload does not open it again. Any other value is ignored.
- **Installing it.** Chrome, Edge and Samsung Internet fire `beforeinstallprompt` when the app can be installed; the layout keeps the event ([`install.js`](../src/lib/pwa/install.js)) instead of the browser's own banner, and *Install deContact* in Settings opens the browser's install dialog with it, once. On an iPhone or iPad, where Safari has no such event, the button shows how to install: Share, then *Add to Home Screen*. Once the app runs installed (`display-mode: standalone`), or was installed from this page (the dialog accepted, or `appinstalled`: the browser's tab stays a tab), the button is gone ([#146](https://github.com/NiKrause/deContact/issues/146)).
- **Installing on Android without the dialog.** A browser there may not offer its dialog (yet), or the person dismissed it: then the button says where its menu installs, for the browser the user agent names (`androidBrowser`): Samsung Internet (the install icon in the address bar, else ≡ → *Add page to* → *Home screen*), Chrome (⋮ → *Install app* or *Add to Home screen*; *Open app* there means it is installed already), Firefox, or any other. The phone's model is not to be told (Chrome's user agent says `Android 10; K`), and not needed: the browser is what installs. No relay is waited for: the installed app shares the browser's storage.
- **An app's own browser installs nothing** (Telegram's, Instagram's: [in-app-browser.js](../src/lib/pwa/in-app-browser.js)). There the button gives way to a line: the phone's browser installs, where the person opens deContact and signs in with their passkey; until a passkey keeps the address book, it says to secure first, and then offers *Open in the browser* (*Open in Safari* on an iPhone), at the app's start. The invitation's hint in such a browser says so too, before anything of the link is used.
- **Installing on an iPhone** ([#181](https://github.com/NiKrause/deContact/issues/181)). There the app on the Home Screen has a storage of its own: it shares the passkeys with Safari, but neither the vault nor the address book, and starts empty. It opens with a passkey and gets the address book from a relay. So `installOffer` offers the guide there only once both hold:
  - the identity is secured with a passkey; before that, Settings says *Secure your address book with a passkey first*;
  - a relay holds the address book and the vault record, asked with the head exchange of [`relay-heads.js`](../src/lib/network/relay-heads.js) every ten seconds; until then it says that the address book is on its way.

  The guide names the passkey to open the installed app with. That app, at its first start, says that it starts empty and which passkey to use, and offers *Sign in with an existing passkey* before *Create a new address book*. For somebody who installed through Safari's own menu before securing, it says to go back to Safari and secure the address book there: a new address book in the installed app would be a second identity.
- **Securing comes before installing, everywhere.** A temporary identity lives in its tab. The installed app is a new start: on an iPhone with a storage of its own, on Android with Chrome's storage but in a window of its own, where the tab's memory is not. So while the identity is temporary, `installOffer` offers no installing in Chrome either; Settings says *Secure your address book with a passkey first*. Once it is secured, Chrome's dialog comes without waiting for a relay: the installed app shares Chrome's storage.
- **After an invitation**: first the passkey, then the app. Once a temporary identity is secured and the other ways back in are done with, the banner's last step is *One more step: install deContact*. The invitation form itself offers no installing any more: whoever installed from there on an iPhone, before securing, started the installed app with nothing.
- **A card as a vCard.** On every contact's details, and on one's own (not on the card shown on the whole screen: there the person came to look at it, and buttons to save and share it only got in the way), a button saves the card as a vCard 3.0 file for the phone's own address book ([`vcard.js`](../src/lib/card/vcard.js), [#146](https://github.com/NiKrause/deContact/issues/146)): name, organisation, phones, emails and addresses with their labels, the profiles the app links, and the photo as JPEG. Nothing else of the card goes in: no DID, no book address, never our notes about the contact. iOS Safari opens *Add Contact* on the file, Android imports it from the downloads, desktops into their address book. The copy does not update itself, and its note says so: it carries the way back, the app's address with the person's contact address (`#/?ask=<DID>?peer=<peer id>`), which Exchange puts into its paste field once the address book is open; nothing is sent until the person chooses *Ask*. Every value comes from another person: text is escaped as RFC 2426 asks, labels map to fixed types, and links are the app's own, so a field cannot add a property of its own.
- **Screenshots in the install dialog.** Chrome shows a larger install dialog with screenshots: narrow ones (412 × 915, a phone) and wide ones (1280 × 800, a desktop) of Exchange, the code, Contacts and My card, with made-up people. The screen tour takes them (`tests/Screens.spec.js`), `node scripts/readme-screens.mjs` copies them into `static/screenshots/`, as it does the README's pictures; after a change of the screens, run both again. The service worker does not keep them.
- **Starts without a network.** The service worker keeps the app's files and its page; offline, a reload starts the app from them. Requests to relays and other origins go past it.
- **A newer version reaches a running app** ([#121](https://github.com/NiKrause/deContact/issues/121)). An installed app or a tab left open keeps running the code it started with, on Android for days. The build names itself after its version and commit (`kit.version` in `vite.config.js`), and SvelteKit compares `_app/version.json` with the running build every five minutes, and whenever the page comes back to the foreground or gets the focus (`updated` from `$app/state`). Once a newer build is out, a banner at the bottom says "A new version of deContact is ready. Reload", and the version line in Settings says old → new ([`UpdateBanner.svelte`](../src/lib/components/UpdateBanner.svelte), [`update.js`](../src/lib/pwa/update.js)). The app never reloads on its own. While an exchange is under way (the invitee's form, a request dialog, *Show my code*, "Waiting for …") the banner waits until it is over; while the address book lives in this tab only ([#97](https://github.com/NiKrause/deContact/issues/97)) it asks to secure it with a passkey first, and offers Reload only after that. *Not now* puts it away for an hour, or until the next start. *Reload* keeps the address, so the person stays where they were; the new service worker has taken over by then (`skipWaiting`, `clients.claim`), and the page comes from the network first.
- **Link previews and search results.** The app renders in the browser, and crawlers and link previews do not run it. So each language has a page of its own, written at build time with its title, description, Open Graph and Twitter tags, `hreflang` alternates and structured data ([`seo.js`](../src/lib/seo.js), [`hooks.server.js`](../src/hooks.server.js)): English at the app's address, German below `de/`, each with its own picture (`og-image.png`, `og-image-de.png`). The texts come from the language catalogues (`meta.*`). `VITE_SITE_URL` names the public address the tags point to; it defaults to GitHub Pages.
- **An invitation link in the inviter's language.** The QR code's link points to the page of the language on screen, so a messenger shows its preview in that language. The app itself still opens in the language its reader chose before, or their browser's.
- **Which build runs.** Settings end with a line that names the version, when it was built (for GitHub Pages: published), its commit with a link to it, and the source on GitHub, and below it the links to the terms of use, the privacy policy and the imprint ([`AppInfo.svelte`](../src/lib/components/AppInfo.svelte)). The other places (Exchange, Contacts, My card) leave it out; from each of them the imprint is two taps away, Settings and then *Imprint*. The screens that come before an address book (the start screen, an invitation's form, a design shared by link, a legal text) have no Settings to reach it from, so the line stands under them. The build takes them from `package.json` and git, `GITHUB_SHA` or `git rev-parse HEAD`, and its own clock (`vite.config.js`).
- **One version more with every deploy.** Major and minor come from `package.json`. The patch counts the commits on `main` since the tag of that version (`v0.5.0`): every pull request is merged as one commit, and every push to `main` is deployed, so 0.5.24 is followed by 0.5.25 ([`scripts/app-version.js`](../scripts/app-version.js)). The Pages build checks out the history for it (`fetch-depth: 0`); a checkout without history or tag shows `package.json`'s version as it is. A new minor version starts the count again once its commit is tagged (`v0.6.0`).
- **The pictures.** `scripts/brand/icon.svg` is the source of every icon and the favicon, `scripts/brand/og-image.html` of the previews; `pnpm run brand` renders them into `static/`. They are provisional.

## Accessibility

- **Checked on every screen.** `tests/Accessibility.spec.js` runs axe-core with the rules of WCAG 2.1 A and AA on each screen:
  - the passkey screen: a first start, a kept vault to unlock, and a passkey that opens nothing;
  - the four places, and each section of Settings, with what shows there only after a step: the name of a new passkey, circles not saved yet, WebRTC switched;
  - the QR code;
  - the invitation form.

  It runs them in English and German, at the width of each device of #110 (344, 412, 884 and 1280 px, `tests/helpers/devices.js`), light and dark (`tests/helpers/axe.js`), and one finding fails it. `tests/Theme.spec.js` runs the same check on Settings and Exchange in each accent colour. Not covered: the camera (`<qr-scanner>`), which needs a camera, and the passkey step dialog (`<passkey-step-dialog>`), which shows only during a passkey prompt.
- **Names a screen reader says.**
  - Every field has a label. Where it is hidden, a screen reader still reads it.
  - The theme switch in Settings is a group of three buttons named in the language on screen; the one chosen is pressed (`aria-pressed`).
  - The peer icon's colour and number are a button whose hidden text says both. It is not a live region, because the number changes too often to read it out each time. The button opens the [network toggletip](#the-network-in-the-header) (`aria-expanded`, `aria-controls`).
  - A row of the contact list is chosen with a radio button named "Open this contact". The table's other hidden texts (expand a row, the search field) are in the language on screen too (Carbon's `translateWithId`).
- **Carbon 0.114, unpatched.** Until [#110](https://github.com/NiKrause/deContact/issues/110), deContact patched a few accessibility errors of carbon-components-svelte 0.82. Carbon 0.114 fixes them itself: a tab's list item is "presentation" again, a row's radio button has a name, an expand cell points at a header that exists, and on a phone the tabs stay tabs (a row that scrolls sideways) instead of a menu whose trigger was a "listbox" without options.

## Content-Security-Policy

Every page the build writes carries a Content-Security-Policy that also requires Trusted Types ([`csp.js`](../src/lib/csp.js)). GitHub Pages sends no headers of ours, so the policy is a `<meta http-equiv>` tag: SvelteKit writes it into `index.html`, `de/index.html` and the fallback `404.html` (`kit.csp` in `vite.config.js`), with the hash of its own start script, as the first tag in `<head>` after the character set and the viewport. A meta tag holds only what comes after it, so nothing loads or runs before it.

What it does:

- **Scripts.** Only the app's own files run, and SvelteKit's start script, by its hash. No other inline script, no event handler in the markup, no `eval` or `new Function`, nothing from another host. `'wasm-unsafe-eval'` lets the page compile WebAssembly and nothing else: HarfBuzz's subsetter, from the app's own files, which cuts the font of a business card to the letters it shows ([`src/lib/fonts`](../src/lib/fonts), [Business card templates](business-card-templates.md#fonts)); it runs in a Web Worker, and the service worker leaves its 0.7 MB out of what it keeps for offline use. The script that sets light or dark before the first paint is a file of its own, [`static/theme.js`](../static/theme.js).
- **Trusted Types.** `require-trusted-types-for 'script'`: the DOM takes markup (`innerHTML` and the like) and script addresses only as values from the three policies the policy names, `svelte-trusted-html` (Svelte, for its compiled templates), `sveltekit-trusted-url` (SvelteKit, for the service worker's address) and `decontact-font-worker` (ours, for the address of the Web Worker that cuts the font of a business card, [`src/lib/fonts/subset.js`](../src/lib/fonts/subset.js); it lets that one file of the app's own origin through, nothing else). There is no `default` policy, and no other one can be created, nor Svelte's a second time. The app has no `{@html}`. `<passkey-step-dialog>` of `@le-space/orbitdb-identity-provider-webauthn-did` 0.14.0 set its markup as a string, which Trusted Types refuse; a pnpm patch builds it with DOM calls and a constructed style sheet ([`patches/@le-space__orbitdb-identity-provider-webauthn-did@0.14.0.patch`](../patches/@le-space__orbitdb-identity-provider-webauthn-did@0.14.0.patch)), until the package does so itself.
- **Styles.** The app's own stylesheets, and two inline styles by the hash of their exact text: the `<style>` that `<qr-scanner>` (`@le-space/libp2p-webrtc-qr`) puts into its shadow root, and the style attribute of SvelteKit's announcer of the page title (`'unsafe-hashes'`, which lets a hash name an attribute, in `style-src-attr` only). [`csp.spec.js`](../src/lib/csp.spec.js) checks both hashes against the packages' code, so an update that changes one fails there. No `'unsafe-inline'`: an injected `<style>` or style attribute does not apply. Svelte sets dynamic styles through the CSSOM, which no policy governs.
- **Connections.** The app's own origin, Aleph's API (`https://api.aleph.im`) for the relays' registrations, and `wss:` to any host. The relays' addresses are signed registrations found on Aleph at run time (`*.2n6.me` and `*.libp2p.direct` today), so the policy cannot name them; it only refuses WebSockets in the clear. A relay with a `/dnsaddr/` address would need DNS over HTTPS, which the policy does not allow; the relays registered today have none. The end-to-end tests' build and `pnpm dev` add `ws://127.0.0.1:*` and `ws://localhost:*` for a relay on the same machine; `scripts/check-production-build.mjs` fails a production build that has them.
- **Sound and film.** `media-src blob:` and nothing else: the sound or the film of a business card ([#236](https://github.com/NiKrause/deContact/issues/236), [Business card templates](business-card-templates.md#sound-video-and-links-what-a-design-may-bring-from-outside)) plays from a `blob:` URL the app made of the bytes it fetched by CID with its own Helia, of a type it chose from its own list. No sound or film from a host, not even the app's own, and no `data:`. `blob:` stands in no other directive: no script, frame, object or worker from a `blob:`, and the page cannot even `fetch()` one (`connect-src`).
- **Everything else.** Images from the app and as `data:` URLs (QR codes, photos); the vCard and vault files are saved through `blob:` URLs, which are downloads, not images. Fonts from the app only; the service worker and the manifests from the app; no `<object>`, no frames, no `<base>` pointing elsewhere, no form sent anywhere (`form-action 'none'`: every form is handled in the page).
- **IBM Plex from the app.** Carbon's stylesheet declares IBM Plex on IBM's CDN (`1.www.s81c.com`), so every visit asked IBM for the fonts. The build takes those `@font-face` rules out ([`carbon-fonts.js`](../scripts/carbon-fonts.js)), and the app serves the weights it shows itself ([`fonts.css`](../src/lib/fonts.css), `static/fonts`): IBM Plex Sans Light, Regular and SemiBold and IBM Plex Mono Regular, version 1.1.0, under the SIL Open Font License ([`static/fonts/LICENSE.txt`](../static/fonts/LICENSE.txt)). A copy installed on the device comes first, as in Carbon's rules. The service worker keeps them with the app's other files.

What it cannot do:

- **Being framed.** A policy in a meta tag cannot set `frame-ancestors`, so another site may show the app in a frame (clickjacking), and it cannot set `report-uri` or `report-to`, so what it refuses in someone's browser is reported nowhere. Both need HTTP headers, which GitHub Pages does not let a site set; an origin of our own, behind a server or CDN that sends them, would.
- **Code that already runs.** The policy keeps code from getting into the page. Code that does run there anyway (a compromised dependency, for one) can still open a WebSocket to any host over TLS and use the keys the page holds in memory (see [Security notes](../README.md#known-limitations)).
- **WebRTC.** Connections between browsers, and the STUN servers they ask, are outside any Content-Security-Policy.
- **The service worker.** A worker takes its policy from the headers of its own response, not from the page's meta tag; it has none.
- **Older browsers.** A browser without Trusted Types ignores those two directives and still applies the rest.

How it is tested: every end-to-end spec fails on anything the policy or Trusted Types refuse, in every browser context it opens ([`tests/helpers/policy.js`](../tests/helpers/policy.js)): a `securitypolicyviolation` event, or an error in the console or the page that names them. [`tests/Csp.spec.js`](../tests/Csp.spec.js) reads the built pages and checks the policy with [`csp-check.js`](../scripts/csp-check.js) (first in `<head>`, as `csp.js` writes it, no `'unsafe-eval'`, every inline script by its hash, no host but the allowed ones, `blob:` in `media-src` alone, Trusted Types required), shows that the browser refuses an injected script, `eval`, `new Function`, markup as a string, a policy of its own, an event handler, an injected style, and an image or a request to another host, that an `<audio>` plays from a `blob:` URL but not from another host, the app's own origin or a `data:` URL, and that a frame from a `blob:` is refused, and that IBM Plex comes from the app while no request goes to `s81c.com`. CI runs the same check on the production build and on the directory GitHub Pages publishes (`scripts/check-production-build.mjs`), without the local relay, and fails if any file names `s81c.com`.

## Data model

Where each piece of data lives, for one person, Alice, and one of her contacts, Bob. There is no server of deContact's: what is not in Alice's browser is in an OrbitDB database that the relays replicate as ciphertext. Her browser keeps its records on this device only. Every document of an address book is sealed to its owner; a link's mailbox may be written by anybody with the link, and each mail is signed and sealed.

```mermaid
flowchart TB
    subgraph BR["Alice's browser"]
        direction LR
        V["vault<br/>decontact.vaults.v1: the root, sealed;<br/>a slot for each passkey and for the words"]
        I["identity, in memory only<br/>did:key (Ed25519) and its X25519 key"]
        D["this device's records<br/>the links she opened, the codes she issued,<br/>her settings"]
        V -- "a passkey opens it" --> I
    end
    subgraph AB["Alice's address book"]
        OWN["her card<br/>own: true"]
        CC["her contacts' cards<br/>contact:#lt;DID#gt;, each written by that contact"]
        AT["what she keeps about a contact<br/>about:#lt;random#gt;: note, circle, business card"]
        SB["the books of her contacts she follows<br/>subscriber: true"]
        CI["her circles<br/>settings:circles"]
        RV["invitations she revoked<br/>revoked:#lt;DID#gt;"]
        OWN ~~~ AT ~~~ CI
        CC ~~~ SB ~~~ RV
    end
    subgraph BB["Bob's address book"]
        AC["Alice's card for Bob<br/>contact:#lt;Alice's DID#gt;, with Bob's invitation"]
    end
    subgraph MB["a link's mailbox"]
        M["offer · answer · reply · taken · design"]
    end
    REL[("relays<br/>replicas of books and mailboxes,<br/>the vault record: ciphertext")]
    I -- "owns it, writes every document" --> AB
    I -- "writes her card as his circle shows it" --> AC
    I -- "her links" --> MB
    AB -.-> REL
    BB -.-> REL
    MB -.-> REL
```

| Where | What | Who writes it | Details |
|---|---|---|---|
| browser, `localStorage` | the vault record: the root sealed under a vault key, one slot per passkey and one for the recovery words | Alice's app | [Identity](#identity-passkeys-and-the-vault) |
| browser, memory | the root, the `did:key` and its X25519 key, while the page is open | Alice's app | [Identity](#identity-passkeys-and-the-vault) |
| browser, `localStorage` | the links she opened with her choice (`decontact.exchanges.v1`), the codes she issued with their mailbox keys (`onboardingTokens`), a change still owed to a book (`decontact.card-owed.v1`), theme, accent, language and her own relays. Held in memory while the identity is temporary | Alice's app | [Starting without a passkey](#starting-without-a-passkey) |
| her book | her card: names, organisation, title, photo, entries with labels, other languages, other business cards, her devices | Alice | [What a card holds](#what-a-card-holds) |
| her book | `contact:<DID>`: a contact's card as their circle shows it; `invited` until it arrives, `snapshot` while it is the copy from a link's mailbox | that contact, with her invitation | [Encryption](#encryption-sealed-to-the-reader) |
| her book | `about:<random>`: her note on a contact, their circle, the business card they get, designs offered | Alice | [Encryption](#encryption-sealed-to-the-reader) (*My notes*, *Circles*) |
| her book | `subscriber: true`: a contact's book she follows and keeps as a backup, with its owner | Alice | [What removing a contact leaves](#what-removing-a-contact-leaves-in-the-browser) |
| her book | `settings:circles`: which fields each circle sees, and the circle for a new code | Alice | [Encryption](#encryption-sealed-to-the-reader) (*Circles*) |
| her book | `revoked:<DID>`: an invitation she took back | Alice | [Removing a contact](#removing-a-contact-revokes-their-invitation) |
| Bob's book | `contact:<Alice's DID>`: her card as Bob's circle shows it | Alice, with Bob's invitation | [Who may write](#who-may-write-into-an-address-book) |
| a link's mailbox | `offer` her card for the link, `answer` the invitee's request, `reply` her invitation back, `taken` the note that the link was used, `design` a design of a set | whoever has the link; each mail signed | [The link's mailbox](#while-alices-phone-is-off-the-links-mailbox) |

In the clear in a book are only what the access controller checks: each document's `_id`, and on a contact's card `owner` and `invitation`. Nothing is sealed to two readers: Alice's card exists once for each contact, in that contact's book.

## Identity: passkeys and the vault

deContact has no seed phrase any more ([#60](https://github.com/NiKrause/deContact/issues/60)). A passkey opens a **vault** that holds one 32-byte root, and the identity is derived from that root. The vault, the keeper and the signer come from [`@le-space/orbitdb-identity-provider-webauthn-did`](https://github.com/Le-Space/orbitdb-identity-provider-webauthn-did) (0.14.0); Le-Space/belege keeps its books in the same vault. The glue is in [`src/lib/identity`](../src/lib/identity).

```mermaid
flowchart LR
    PK1["passkey 1<br/>(the first)"] -- "PRF output" --> S1["slot 1"]
    PK2["passkey 2<br/>(security key, other device)"] -- "PRF output" --> S2["slot 2"]
    W["24 recovery words<br/>(BIP39, on paper)"] -- "BIP39 seed" --> S3["words slot"]
    S1 & S2 & S3 --> VK["vault key"] --> ROOT["root<br/>= passkey 1's PRF output,<br/>or a temporary identity's"]
    ROOT -- "HKDF 'decontact/identity/v1'" --> DID["Ed25519 did:key<br/>OrbitDB identity, signs requests and invitations"]
    DID -- "its X25519 counterpart" --> X["X25519 key<br/>opens what is sealed to the DID"]
```

- **One prompt per session.** Unlocking reads the passkey's PRF output once (`readPrfOutput`). The same output opens the vault slot, and the identity comes from the root inside; nothing asks the passkey again. Creating an address book takes two prompts (register, read the PRF output); the second is announced by `<passkey-step-dialog>`.
- **The root.** A new vault takes the first passkey's PRF output as its root, as Belege does. That passkey alone brings the identity back on an empty device, without the vault record, whether it is synced (iCloud, Google, a password manager) or a security key; the address book then comes from the network, from a relay or from a contact who keeps a backup of it. An identity that began without a passkey after an invitation link has a random root instead ([below](#starting-without-a-passkey)).
- **One identity for every passkey.** `createSecretSigner(root, { info: 'decontact/identity/v1' })` gives an Ed25519 `did:key` that belongs to no single passkey. Every slot opens the same root, so every passkey writes as the same DID: the DID that owns the address book in the access controller and under which contacts keep the card (`contact:<DID>`). OrbitDB gets it through `OrbitDBWebAuthnIdentityProviderFunction({ signer })`; peers and relays verify it as the provider's `webauthn` identity type.
- **Memory only.** OrbitDB's keystore is `createSessionKeystore({ signer })`: no key lands in IndexedDB. The vault key, the root, the identity's key and its X25519 key ([below](#encryption-sealed-to-the-reader)) live in the page's memory until it closes.
- **What the browser keeps.** The vault record in `localStorage` (`decontact.vaults.v1`): public JSON with the root sealed under a random vault key and one slot per passkey (the vault key sealed under a key derived from that passkey's PRF output). It names each slot's credential id and label, nothing secret. The E2E tests scan `localStorage`, `sessionStorage` and IndexedDB for the root, the identity's key, its X25519 key and the vault key.
- **More passkeys.** Under **Settings → Passkeys and recovery** a passkey can be added (two prompts) and removed. Its name is asked once *Add a passkey* is chosen (*Continue* starts the prompts, *Cancel* or Escape puts the field away). A removed passkey is refused on this device, but it has seen the root: removing revokes nothing it already opened.
- **Recovery words.** Under **Settings → Passkeys and recovery**, 24 BIP39 words become one more slot (filed under a fixed id, so one set per vault). They are shown once and never stored. Replacing them takes the old words' slot out of the vault, so they no longer open it where the newer record is kept. Like a removed passkey, though, they revoke nothing: the vault key and the root stay, and an older copy of the record, which relays and other devices may keep, still opens with the old words. So the old words are to be destroyed, and Settings says so when it shows the new ones.

Step by step, for an address book made on the start screen. The German text of this section and the next is [Schlüssel, Tresor und Verschlüsselung](schluessel-und-verschluesselung.md).

```mermaid
sequenceDiagram
    actor P as Person
    participant A as deContact in the browser
    participant K as Passkey
    participant S as localStorage
    participant R as Relay

    Note over P,R: A new address book
    P->>A: Create a new address book
    A->>K: register a passkey (prompt 1)
    K-->>A: credential id
    A->>K: read the PRF output (prompt 2)
    K-->>A: PRF output
    Note over A: root = the PRF output<br/>vault key = random<br/>root sealed under the vault key<br/>vault key sealed under the slot key,<br/>HKDF of the PRF output, 'decontact/vault-slot/v1'
    A->>S: vault record, nothing secret in the clear
    Note over A: HKDF of the root, 'decontact/identity/v1'<br/>gives the Ed25519 did:key and its X25519 key,<br/>in memory only
    A->>R: vault record, in a log named after the slot's lookup id

    Note over P,R: Opening it again
    P->>A: Unlock with passkey
    A->>K: read the PRF output (one prompt)
    K-->>A: PRF output
    A->>S: the vault record
    S-->>A: record (an empty device finds it on the relay)
    Note over A: slot key, then vault key, then root, then the identity

    Note over P,R: Recovery words, under Settings
    A-->>P: 24 BIP39 words, shown once, never stored
    Note over A: BIP39 seed of the words, HKDF 'decontact/vault-slot/words/v1',<br/>then a slot key as for a passkey:<br/>one more slot around the same vault key
    A->>S: vault record with the words' slot
    A->>R: the record, also under the words' lookup id
```

### Starting without a passkey

At a conference stand the exchange should take seconds, and creating a passkey on a new phone does not ([#97](https://github.com/NiKrause/deContact/issues/97)). So a browser that keeps no vault and opens an [invitation link](#invitation-links) shows the form at once, and the passkey comes after the exchange.

```mermaid
sequenceDiagram
    autonumber
    actor Bob
    participant BB as Bob's browser
    participant AB as Alice's browser

    Bob->>BB: opens Alice's link: her card on its way, no passkey prompt, no form
    BB->>BB: random root in memory → did:key, X25519 key
    BB->>AB: the exchange as always, under that DID
    AB->>BB: Alice's card
    BB->>Bob: "Keep this contact? Secure it with a passkey."
    Bob->>BB: Secure with a passkey (two prompts)
    BB->>BB: the root sealed into a new vault, its record published:<br/>same DID, same books, nothing migrated
```

- **A temporary identity.** As the link opens (once the page is seen: a page loaded in the background, or for a preview of the link, waits), the app takes a random 32-byte root, in the page's memory only, and derives the Ed25519 `did:key` and its X25519 key from it as from a vault's root (`createSecretSigner(root, { info: 'decontact/identity/v1' })`). OrbitDB runs with `createSessionKeystore`, as for a vault identity. Alice is asked at once: what the person came for is her card. **Already have a deContact passkey? Sign in** opens the link again with the passkey screen first; by then the temporary identity has usually used the link's one-time token, so Alice is asked once in the request dialog and offered to [merge](#invitation-links) the two.
- **One per browser, not per tab.** Opening the link a second time, in another tab of the same browser, made a second root: a second DID, the same person twice at the inviter's. Now a tab that is about to make a temporary identity asks the other tabs of this origin first, over a `BroadcastChannel`, and takes over the identity of one that has it: its root and what it holds instead of `localStorage` ([`tab-handover.js`](../src/lib/identity/tab-handover.js)). The root goes from one tab's memory into the other's; nothing is written. The question and a new root are made under a Web Lock, so that two tabs starting at once do not both make one. The tab that gave it away says "The invitation goes on in another tab", stops its network and warns no more before closing. A tab whose identity a passkey secured hands nothing over: the vault is kept, and another tab unlocks it. Another browser, or a phone's in-app browser and its own, share no tab: there a second DID still comes, and the inviter's dialog offers to [merge](#invitation-links).
- **The exchange as always**, under that DID: Alice invites it, Bob's card goes to `contact:<DID>` in her book, and his book is the book of that DID.
- **The passkey afterwards.** Once a contact's card has arrived, the app offers: "Keep this contact? Secure it with a passkey." Above it the banner shows the way the invitation began: *Card saved*, *Secure with a passkey*, and *Install the app* where this browser can install, with the step the person is at marked, so each offer reads as the next step. *Not now* puts the offer away until another contact arrives or three minutes pass; **Settings** offers it all the time. A passkey made without a typed name is called after the card and the time, *deContact · Bob Stromwerk · 30 Nov, 14:05* ([`passkey-label.js`](../src/lib/identity/passkey-label.js)): a phone that holds two deContact passkeys shows which is which. Creating the passkey (two prompts) seals the temporary root into a new vault (`rootPayload(root)` in that passkey's slot), publishes the vault record as after every change, and turns the session into a vault session without opening anything again. The DID stays, so Alice's invitation, Bob's book and his card in hers stay valid.
- **Installing comes next, the other ways back in later.** Right after the passkey the banner goes on to *Install the app*, and says why: installed, the contacts stay on this phone and their new details arrive by themselves, without a server. Recovery words and a second passkey are not asked on the way in: in a field test they stopped a new user who was about to finish. From the second contact on, a banner offers them ("2 contacts: keep them safe"); *Later* puts it away until the next contact, three times at most, and it does not come once the words or a second passkey are there ([`safeguards.js`](../src/lib/identity/safeguards.js), [`SafeguardsOffer.svelte`](../src/lib/components/SafeguardsOffer.svelte)). **Settings → Passkeys and recovery** has both, and the vault file, should the network not have the record. The passkey's PRF output is not this vault's root, so restoring it on an empty device needs the record ([below](#a-device-that-has-nothing-yet)).
- **Nothing kept while temporary.** No vault is written, and what the app otherwise keeps in `localStorage` (the links opened, `decontact.exchanges.v1`, the links issued, and the books still owed a change of our card, `decontact.card-owed.v1`) is held in memory too ([`held-storage.js`](../src/lib/identity/held-storage.js)), and written once the identity is secured. IndexedDB holds what OrbitDB and Helia write for any identity: the public identity document and the book's entries, whose cards are sealed. The E2E test scans `localStorage`, `sessionStorage` and IndexedDB during the temporary phase, and checks that scan against the root once the passkey has sealed it.
- **Closing the tab** before the passkey loses Bob's side of the exchange; Alice keeps his card. Once his book holds something, the app warns before the tab closes (`beforeunload`), until the identity is secured.
- **A browser that keeps a vault** opens an invitation link with the passkey screen, as before.
- **An iPhone that has deContact already.** The camera opens a link in Safari, never in the app on the Home Screen, and the two keep their address books apart ([installing on an iPhone](#pwa-and-link-previews)). A Safari that keeps no vault would start a temporary identity, a second DID for the same person. So on an iPhone or iPad the way in with the passkey comes first, in a line of its own above the card on its way: "Using deContact on this device already? Sign in, and this business card goes into your address book." The passkey finds the vault record on a relay ([below](#a-device-that-has-nothing-yet)), and the address book after it. Elsewhere the offer stays under the form.
- **An app's own browser** ([`in-app-browser.js`](../src/lib/pwa/in-app-browser.js)). A link tapped in Instagram, Telegram or a QR scanner often opens in that app's built-in browser: a storage of its own, where passkeys usually do not work, so an address book that starts there cannot be secured. The app knows it by the names such browsers give themselves in the user agent, by what Telegram puts into the page, and otherwise by the marks of a web view (Android: `; wv)`; iPhone: no `Safari/`, which the installed app lacks too and is told apart by `navigator.standalone`). A browser that keeps no vault then shows, before anything else, where the person is and the ways out: *Open in Safari* (`x-safari-https:`, from iOS 17) or *Open in the browser* (an Android `intent:` link, with the invitation in front of it), *Copy the link*, and the app's own menu. Nothing of the link is used meanwhile: whoever opens it in the browser comes to the inviter once, not twice. *Continue here* goes on with a temporary identity, as before. Neither link is certain to work in every app, which is why the copied link and the menu stand beside it.

### A device that has nothing yet

A new device finds the vault record in one of three places, and the keeper's `find` asks all of them on every unlock:

| Where | How it gets there |
|---|---|
| **OrbitDB, through the relay** | After every unlock and every change the record is published in an OrbitDB event log per slot, named after the slot's lookup id (derived from the slot's secret, so only its holder can name it). The relay replicates it like an address book. Anybody may append, but only a record that opens with the slot's key is taken. |
| **Device link** | **Settings → Passkeys and recovery → Link another device**: a link (and QR code) with the record in the URL fragment, which never reaches a server. |
| **Vault file** | **Settings → Passkeys and recovery → Download vault file**, imported on the new device's first screen. |

- With the **first passkey**: its PRF output is the root, so the identity comes back even if no record is found - except for an identity that [began without a passkey](#starting-without-a-passkey), whose record must be found as for any other slot.
- With a **second passkey** or the **recovery words**: the record must be found, then it opens. A device whose passkey does not sync opens it with the words and adds its own passkey under **Settings**.
- **A change of the own card from such a device.** Its copies of the contacts' books are new and empty at first. Our card in a contact's book carries the invitation that lets us write there; a copy that does not hold it yet looked like a book we were never invited into, and the change went nowhere. So before a change is written, a copy without our card takes what a relay holds of that book, once ([`relay-heads.js`](../src/lib/network/relay-heads.js) `catchUp`, in `writeMyCardIntoFollowedBooks`). If no relay answers, the change is not lost: the book stays owed it, and gets it once the copy holds our card or at the next start ([a change that cannot be written yet](#a-change-that-cannot-be-written-yet)).
- A passkey that opens nothing gets no new address book without the person saying so.

### Moving from the seed phrase

A browser that still has a seed phrase loses it on the first start: `seedPhrase`, `seed` and the old OrbitDB keystore (`./orbitdb/identities`) are deleted, and the first screen says so. The seed's DID is not the vault's, so the old identity and its address book are not carried over (deContact is a prototype).

## Encryption: sealed to the reader

Only the owner of an address book reads it ([#59](https://github.com/NiKrause/deContact/issues/59)). Bob writes his card into Alice's book, but he reads Alice's card in **his own** book, where she wrote it. Followers and relays replicate a book to keep it available, never to read it. So every document is sealed to the owner of the book it sits in, whoever writes it, and every request to its recipient. The code is in [`src/lib/encryption`](../src/lib/encryption).

| In Alice's book | Written by | Sealed to | Read by |
|---|---|---|---|
| her own card, placeholders, the books she was invited into | Alice | Alice | Alice's devices |
| Bob's card (`contact:<Bob's DID>`, with Alice's invitation) | Bob | Alice | Alice's devices |
| the whole log | | | replicated by the relay and by followers as a backup: ciphertext |

Each of the two has a copy of the other's card in their own book, sealed to themselves. Nothing is sealed to two readers: Alice's card for Bob is a document of its own in Bob's book, with what Bob's circle shows.

```mermaid
flowchart LR
    AK["X25519 key of Alice's DID"]
    BK["X25519 key of Bob's DID"]
    subgraph AB["Alice's address book"]
        A1["Alice's card<br/>written by Alice"]
        A2["Bob's card<br/>written by Bob"]
    end
    subgraph BB["Bob's address book"]
        B1["Alice's card<br/>written by Alice"]
        B2["Bob's card<br/>written by Bob"]
    end
    AK -. "sealed to" .-> A1
    AK -. "sealed to" .-> A2
    BK -. "sealed to" .-> B1
    BK -. "sealed to" .-> B2
    A1 -- "Alice writes her card for Bob" --> B1
    B2 -- "Bob writes his card for Alice" --> A2
```

One seal, as `seal` in [`sealing.js`](../src/lib/encryption/sealing.js) makes it:

```mermaid
flowchart TD
    DID["the reader's did:key<br/>an Ed25519 public key"] -- "its X25519 counterpart" --> RPK["the reader's<br/>X25519 public key"]
    EPH["a fresh X25519 key pair<br/>for this seal only"] --> DH["shared secret"]
    RPK --> DH
    DH -- "HKDF-SHA256<br/>salt: both public keys<br/>info: decontact/seal/v1" --> KEY["AES-GCM-256 key"]
    CTX["the context, as additional data:<br/>the book's owner and the document's _id,<br/>or the request's recipient"] --> SEAL
    KEY -- "a fresh nonce" --> SEAL["the seal: v, epk, ct<br/>epk: the fresh public key<br/>ct: nonce and ciphertext"]
```


- **The key is the DID.** The X25519 counterpart of an Ed25519 `did:key` is its key-agreement key (the did:key method defines it, libsodium calls it `crypto_sign_ed25519_pk_to_curve25519`). Anybody works it out from the DID alone. So there is no key directory, nothing to look up before the first request, and no key anybody could register under somebody else's DID. The private half comes from the same seed as the identity's Ed25519 key (`deriveSubkey(root, 'decontact/identity/v1')`), so every passkey and every device has it. It is imported into WebCrypto as a key that cannot be extracted.
- **A seal.** A fresh ephemeral X25519 key pair; HKDF-SHA256 over the shared secret, with both public keys as salt and `decontact/seal/v1` as info; AES-GCM-256 with a fresh nonce. The additional data names what was sealed and where it belongs (the book's owner and the document's `_id`, or the request's recipient): a seal moved elsewhere does not open there. Ported from simple-todo `privacy01` (`key-wrapping.js`, `db-encryption.js`).
- **Cards.** A document keeps in the clear what the [access controller](#who-may-write-into-an-address-book) checks: its `_id`, and on a contact's card also `owner` and `invitation`. Everything else (names, address, email, [photo](#what-a-card-holds), the address of the writer's own book) goes into `sealed`. The controller and its rules did not change, so relays still check every entry without a key. A relay therefore sees which DIDs have a card in a book (`contact:<DID>`) and whose invitation its owner revoked (`revoked:<DID>`), and, as with every OrbitDB entry, who wrote and signed it and in which order; not what a card says. OrbitDB's own `encryption.data` is not used: it seals the whole payload, and a relay without the key would see no key, owner or invitation and would refuse every contact's card.
- **Requests.** The signed request is sealed to the recipient and [delivered to their device](#requests) as `{ v: 3, sealed }`. Inside are the signed request and the sender's name (first name, last name, city), because the recipient can no longer read the sender's book to see who asks.
- **Removing a contact, and no longer sharing with one.** Two wishes, a button each on a contact's page. *Remove contact* asks first ("Remove Bob Stromwerk?", [#110](https://github.com/NiKrause/deContact/issues/110)), then removes their card, placeholder and our note from our book and [revokes their invitation](#removing-a-contact-revokes-their-invitation). Its checkbox *Also remove my business card from Bob Stromwerk*, checked, takes our card out of their book too, so no later change of ours reaches them, and [deletes our copy of their book](#what-removing-a-contact-leaves-in-the-browser) once a relay holds our deletion. Unchecked, they keep our card and its changes: the record of their book stays in ours, with their name and their circle. *Stop sharing* is the other wish alone: our card leaves their book, they stay our contact, their changes still reach us, and their page says that they do not get our card until we share again by answering a request of theirs. What they already received stays with them in every case.
- **Who has our card.** Somebody may have our card without being in our contacts: answered with *Only share mine*, a link they took while saving their own card only, or removed with the checkbox off. **My business card** lists them under *Also have your business card* ([`recipients.js`](../src/lib/card/recipients.js)), each with *Stop sharing*.
- **Entries from before.** Documents of the own book that were written in the clear before this change are sealed again when the app starts. The log keeps the old plaintext entries.

### What a card holds

| Field | | In the clear? |
|---|---|---|
| `_id` | `contact:<DID>` on a contact's card | yes |
| `owner`, `invitation` | the writer's DID and the owner's signed invitation, on a contact's card | yes |
| `firstName`, `lastName`, `organization` | the name, and an optional organisation | no, sealed |
| `phones`, `emails`, `addresses`, `social` | entries with a label, see below | no, sealed |
| `email`, `street`, `postalCode`, `city`, `countryRegion` | the first email and the first address again, for older app versions; `category` on a card from before #109 | no, sealed |
| `photo` | a small photo, see below | no, sealed |
| `sharedAddress` | the address of the writer's own book | no, sealed |
| `own` | marks the owner's own card, only in the owner's book | no, sealed |

**When a card changed.** Our own card carries `updatedAt`, the time it was last saved with something changed ([`updated.js`](../src/lib/card/updated.js)); saved as it was, or with only the list of our devices changed, it keeps its time. It travels with the card, so a contact's page says *Changed on …*: the owner's clock, believed only in a plausible range. Choosing another business card for one contact changes the card that contact gets, not ours: the copy in their book then carries the time of that choice (`businessCardAt` in our document about them, [`business-cards.js cardForContact`](../src/lib/card/business-cards.js)), where it is later. Next to it, *Arrived here on …* is this device's own note of when the card arrived or last changed here ([`card-times.js`](../src/lib/contacts/card-times.js)), kept beside the vault: OrbitDB orders entries, it does not date them. The first look on a device only learns the cards that are there, so a card that was there before has no arrival time until it changes.

**Entries** ([#109](https://github.com/NiKrause/deContact/issues/109)). Besides the name, a card holds repeatable entries with a label, as a phone's own address book and vCard do: `phones: [{ label, value }]` (Mobile, Home, Work, Other), `emails: [{ label, value }]` (Private, Work, Other), `addresses: [{ label, street, postalCode, city, countryRegion }]` (Home, Work, Other) and `social: [{ network, handle }]` (Mastodon, Bluesky, LinkedIn, GitHub, Instagram, X, the messengers Telegram, WhatsApp and Signal, Website, Other). A messenger is reached by its own name there or by a phone number written with its country (`+49 …`); the app builds `t.me`, `wa.me` and `signal.me` links from those forms only ([#183](https://github.com/NiKrause/deContact/issues/183)). An app from before reads a network it does not know as *Other*, and shows the name as text. The order is the person's: the first of each kind is the primary one, and its city is the line under the name in the contact list, after an organisation if there is one ([`entries.js`](../src/lib/card/entries.js)).

- **Older cards.** A card from before #109 has one email and one address in flat fields and a `category` (private / business / other). It reads as the first email and the first address, labelled after the category: private → Private / Home, business → Work, other → Other.
- **The form** shows what is filled in, plus a button to add more: the name, *Organization (optional)*, then each kind that has entries, each entry with its label in a small select in front of the field and a remove button ("Remove phone 2"), and *Add phone*, *Add email*, *Add address* or *Add profile* under it; a kind without entries is only its button. One's own card has a phone and an email field from the start, empty: they are what a business card is asked for first, and an entry left empty is not saved. A new entry gets a label: the first phone Mobile, a second Work, the first address Home, the first email Work. One column on a phone, two for the name from about 600 px on; the postal code is beside its city at every width. With another language, an address has its fields in that language folded below it (*Address in Arabic*), open where they hold something. Every field has its `type`, `inputmode` and, on one's own card, `autocomplete` (`tel`, `email`, `street-address`, `postal-code`, `address-level2`, `country-name`), so a phone shows the right keyboard and can fill in its owner's data; on a contact added by hand the browser offers nothing. A profile that is not of its network's form says under the field that it shows as text. Nothing is deleted before saving; saving trims every field and leaves out the empty entries ([`ContactForm.svelte`](../src/lib/components/ContactForm.svelte)).
- **The form of one's own card** has four parts, each behind a tab that stays below the header: *Details* (photo, name, organisation, the entries), *Design* (the templates as tiles of one size; a design and a font of one's own folded below them), *Languages* and *Other cards*, the last two with how many there are. Every part stays in the page, so what was typed in one is there after a look at another. The other business cards are a list, each a row with its card small, its name and its organisation; a row opens that card alone, *Add business card* a new one, and *All other business cards* goes back. A bar stays at the lower edge of the screen, above the navigation where that is at the bottom: *Save* or *Update*, *Preview* (the card on the whole screen as a contact will see it, the open one of the other cards where one is open) and *Cancel*. While something differs from the saved card the bar says *Not saved yet*, and *Cancel* then asks before it drops the changes. What counts as a change is what saving would write ([`draft.js`](../src/lib/card/draft.js)): an empty row or a trailing space is none. From 80rem on the card shows beside the form while it is typed. *Delete* is at the end of the details, under a line, away from *Update*, and asks first.
- **Changes that wait.** A tap on the navigation while one's own card has changes does not save them and does not lose them: the form closes, a notice says that they wait under *My business card*, and that place has a dot in the navigation until it is opened again, with the form as it was left. They are kept in memory only; closing the tab while they wait asks first, as it does with a temporary identity ([`operations.js`](../src/operations.js) `leaveMyCard`, `backToMyCard`).
- **Limits.** At most 5 entries of each kind, and a length per field (100 characters for a name or an organisation, 40 for a phone number, 254 for an email address, 200 for a street or a profile, 20 for a postal code, 100 for a city or a country). A field over its length is marked as one types; a card over the limits is not saved, and a notice says so.
- **Older app versions** (a cached PWA on another phone) read and write only the flat fields, so the first email and address are written there too, with every save. Where the flat fields differ from the first entry, an older version changed them, and they win: the first entry takes their value, or goes if they are empty.
- **Checked as read.** A card comes from its owner's app, which may be any app. Only strings count, an unknown label or network reads as Other, each kind has at most 5 entries, and each field a length (for example 40 characters for a phone number, 254 for an email address).
- **Links.** On a contact's page a phone number is a `tel:` link and an email a `mailto:` link, each only when it has the form of one (digits and the usual separators; one `@`, nothing that adds a recipient or a header), and an address can be copied. A social profile is a link only for a known network, built by the app from a handle of that network's form (`@name@server` for Mastodon, a domain for Bluesky, the user name for the others; a web address for a website, without a user name or password in it). Anything else shows as text, never as a link.

**My notes** ([#109](https://github.com/NiKrause/deContact/issues/109)). A contact's page has *My notes*: where we met, what we talked about. They are one's own, never shared. A contact's card is written by the contact, so a note cannot live in it: their next update would overwrite it, and it would travel back to them. A note is a document of its own in one's own book, `{ _id, about, note, changedAt }` with `about` the contact's DID, sealed to the book's owner like every document there; one's other devices replicate the book, so it reaches them, and a contact cannot write it (the access controller lets them write only `contact:<their DID>`). Its key is random, `about:<16 random bytes>`, not `note:<their DID>`: every contact keeps a copy of one's book, and the keys are in the clear there, so a key that named them would show a contact that one keeps a note on them. *Save note* saves it; an empty note takes the document away, and so does removing the contact ([`about.js`](../src/lib/card/about.js)). Two devices that each wrote one about the same contact before they synced: the later counts.

**Circles** ([#100](https://github.com/NiKrause/deContact/issues/100)). A contact can be in a circle, and gets only the fields of one's card that the circle shows; the name always, so that the card can be recognised. One's card is already written separately into each contact's book, sealed to them ([`cardFor`](../src/lib/network/p2p-operations.js)): a circle only decides which fields that copy holds. No group keys, no extra books, no change to the access controller or the relays.

- **The circles** are Family, Friends, Acquaintances and Business, and what each shows is a list of fields: the photo, the organisation, each kind of entry with each label (`phones.work`, `addresses.home`) and each social network on its own (`social.github`). Family shows everything; Friends everything but what is labelled Work; Acquaintances the photo, the mobile phone, the emails and the profiles; Business the photo, the organisation, the mobile and work phones, the work and other emails, the work address and LinkedIn, GitHub, Mastodon, Bluesky and a website ([`circles.js`](../src/lib/card/circles.js)). They are the document `settings:circles` of one's own book, sealed, so all one's devices share them; until there is one, the app uses these.
- **Settings → Circles** shows them as a matrix from the open Fold on (52.5rem), the fields as rows and the circles as columns, with a checkbox each, and the names two by two above it; the matrix scrolls inside its box should six circles not fit. On a phone it shows one circle at a time: the circles as a row of buttons to choose from, then what the one chosen sees as a list of checkboxes, with *Rename*, *Remove* and *Add circle* below it ([#110](https://github.com/NiKrause/deContact/issues/110)). The name's row says *always* instead of offering a checkbox: it is always on the card. The circles can be renamed (a default circle without a name of its own shows its name in the language on screen), added and removed, from 3 to 6, and *A new code is for* chooses the default for a new code: *No circle: your whole card* in a new address book (decided with Nico; #100 had proposed Business), or a circle. *Save circles* saves the document and writes one's card into every contact's book again, with what their circle shows now. While something is not saved, it waits in a bar that stays in view, above the navigation at the bottom on a phone and the open Fold, and says how many changes it would save (*2 changes, not saved yet*: each circle added or removed, each name, each field shown or no longer shown, and the circle for a new code; `changesOf`). Removing a circle that has members, or that new codes are for, first asks where they go (*Move to*: another circle, offered first the one that shows the fewest fields, or no circle); they move before the circle goes.
- **A contact's circle** is chosen on their page (*Circle*), and kept in one's own document about them (see *My notes*), never in their card: they do not see which circle they are in, only which fields arrive. A contact without a circle, which every contact from before is, gets the whole card, as before. A contact in a circle one no longer has (removed on another device, or circles that cannot be read, where the defaults stand in) gets the name only, and their page says so, until they are given a circle again: in doubt, less.
- **A new contact's circle.** *Show my code* has *This code is for*: the default for a new code from Settings, another circle, or *No circle: your whole card*. The choice stays on the device that issued the code, with its one-time token, not in the link ([`contact-messages.js`](../src/lib/network/contact-messages.js)): whoever opens the link joins that circle before one's card goes to them. The request dialog has *Circle* too: for somebody who came with one of one's links, the circle of that link; for a contact one has, theirs; else the default for a new code. Before, a request accepted in the dialog gave the whole card whatever the link's circle was. One's card going back to the person whose link one opened (*Save and share*) carries no circle: it is what one typed for them. A contact who already has a circle keeps it.
- **Writing.** Every time one's card goes into a contact's book, after an update, after their request, or when their circle changes, it holds what their circle shows. So does a request to them: its name, city and photo are what their circle shows of the card: the entries filtered, the first email and address for older app versions taken from what is left, the photo and the organisation only where shown. What the app needs to work (the book's address, one's devices, the invitation) stays.
- **Moving someone to a narrower circle takes nothing back.** What they received stays with them, and the log of their book keeps the older versions of the card, as with removing a contact. The page says so when the new circle shows less.

**Light and dark** ([#110](https://github.com/NiKrause/deContact/issues/110), Phase 4). The app follows the system's setting (`prefers-color-scheme`), and changes with it while it is open (a phone turning dark at night). **Settings → Appearance → Theme** chooses *System* (the default), *Light* or *Dark*; the choice is kept in this browser (`decontact.theme` in `localStorage`, nothing secret) and wins over the system's. The colours are Carbon's themes, set as `<html theme>`: *White* for light, *Gray 90* for dark, the header included; the browser's own controls follow (`color-scheme`), and so does its bar: `src/app.html` has a `theme-color` for each system setting (`#ffffff` light, `#262626` dark, the header's colour), and a choice in Settings gives both the chosen look's colour. A short script, [`static/theme.js`](../static/theme.js), which `src/app.html` loads in `<head>`, sets the theme before the first paint, so a dark device does not flash white while the app loads; [`theme.js`](../src/lib/theme.js) keeps it current after that. The header has no theme switch any more.

**The accent colour** ([#110](https://github.com/NiKrause/deContact/issues/110), Phase 4, from the provisional pictures of [#103](https://github.com/NiKrause/deContact/pull/103)). **Settings → Appearance → Accent color** chooses *Blue* (Carbon's own, the default), *Teal* or *Purple*, kept in this browser (`decontact.accent`) and set as `<html data-accent>` before the first paint, like the theme. [`accent.css`](../src/lib/accent.css) gives teal and purple Carbon's shades step for step where Carbon uses its blue, in both themes: the primary and tertiary buttons, links, the focus ring, the marks of the place and the contact open (`--cds-interactive`, `--cds-button-primary`, `--cds-link-primary`, `--cds-focus`, `--cds-border-interactive`, …). White on a button stays at about 5:1 and links at 4.5:1 or more, as with Carbon's blue; information (notices, tags) stays blue. The installed app's icon and its manifest keep the default: they cannot follow a choice made in one browser. Colours in the components are Carbon 11's tokens (`--cds-background`, `--cds-layer-01`, `--cds-text-secondary`, `--cds-border-subtle-01`, …), so they follow the theme; Carbon 0.114 no longer defines the names of Carbon 10 (`--cds-ui-01`, `--cds-support-02`, …) that some still used, which fell back to fixed dark values.

**The start screen** ([#110](https://github.com/NiKrause/deContact/issues/110), Phase 4). While the vault is shut, the app shows one column: on a wide screen a tile in the middle, with room below the header; on a phone the screen's width, 16 px in from its edges. It starts with the name, the icon and the line *self-updating · local · peer-to-peer* (in German *Selbstaktualisierend · Lokal · Peer-to-Peer*, each word with a capital; a narrow screen breaks it at a dot, never inside a word), then a few sentences on what deContact is, what it is good for (whoever has your business card still reaches you after you move or change jobs), that no cloud and no server can read or grab the contact details (they are end-to-end encrypted and travel peer to peer; relays only connect phones and keep encrypted copies that only their owner and their contacts open), and why it asks for a passkey (no account, no password). Below them *Why is this useful?* unfolds the examples: people met at a conference, in training, at university or at work lose touch when one moves, changes jobs, phone numbers or email addresses, or leaves a social network; with deContact they get the new details by themselves. Folded, it keeps the screen short for a hurried first start. Then one primary button across the column: *Unlock with passkey* where the browser keeps a vault, else the passkey's name and *Create a new address book*. Below it, quieter and starting where the text starts, the other ways: another passkey (or *Sign in with an existing passkey*), the recovery words, a vault file from another device. The language switch and the version line are flush with the column. The header names the app only; the line on what it is moved here ([`PasskeyGate.svelte`](../src/lib/components/PasskeyGate.svelte)).

**The app's places** ([#110](https://github.com/NiKrause/deContact/issues/110)). Four, each at its own address, in a navigation at the bottom of the screen on a phone and the open Fold and in a rail on the left on a desktop (from 66rem; the open Fold held sideways is one): **Exchange** (`#/`, the start screen: a status line, the exchanges still waiting, and two big buttons under the thumb, *Show my code* and *Scan a code*; *Paste a contact address instead* below them), **Contacts** (`#/contacts`), **My business card** (`#/card`) and **Settings** (`#/settings`). The browser's back button and a reload keep the place. On a desktop each place is a column of 40rem in the middle of the room beside the rail, at least 3rem from it and from the screen's edge (Contacts and Settings: their two panes, up to 62rem), and Exchange's block sits in the middle of the screen's height instead of at its top; the version line is part of the column, flush with it at every width, as on the start screen.

**The open Fold** ([#110](https://github.com/NiKrause/deContact/issues/110), Phase 4). The inner screen of a Galaxy Z Fold 2 is 884 px wide, almost square: wide like a tablet, held like a phone. From 52.5rem (840 px, where Material's "expanded" width starts) to the desktop's 66rem, the navigation stays at the bottom, under the thumbs, and *Show my code* and *Scan a code* stay at the bottom of Exchange. Exchange, My business card and Settings are a column of 40rem in the middle instead of running across the screen; Contacts shows the list and a contact's page side by side. The version line is part of the column, as everywhere. `tests/Layout.spec.js` checks where the navigation, the column and the panes are at each device width.

**The language** is chosen in the header, on every screen, the first one and an invitation included ([`HeaderLanguage.svelte`](../src/lib/components/HeaderLanguage.svelte)): a globe, the code of the language on screen (*EN*, *DE*) and, on a tap, the system's own list with the languages by their names (a native select laid over it, named *Language*). The choice is kept in this browser (`decontact.locale`) and wins over the browser's language. It is the only place: the first screen and the invitation's form had two buttons of their own (*English*, *Deutsch*), which said the same a second time. The list's last entry, *Your language is missing?*, is not a language: it opens a dialog ([`LanguageMissing.svelte`](../src/lib/components/LanguageMissing.svelte)) that says one more language is one file of texts, with a link to [Add a language](add-a-language.md) and one that starts an email to the address of the imprint. A dialog, because a native list holds no link.

**Settings** ([#110](https://github.com/NiKrause/deContact/issues/110)). A list of five sections, each at an address of its own, as a phone's settings are: **Appearance** (`#/settings/appearance`: light or dark, the accent colour; the language is in the header), **Passkeys and recovery** (`#/settings/security`: the passkeys, the recovery words, another device and the vault file; for a temporary identity the offer to secure it), **Circles** (`#/settings/circles`), **Network** (`#/settings/network`: the peers and WebRTC; the network reads WebRTC only when it starts, so once the switch says otherwise *Reload now* applies it, and while the address book lives in this tab only, securing it comes first) and **Developer** (`#/settings/developer`: the DID, the peer id and the two drop actions). Each row of the list says where its section stands (*Dark · Teal*, *2 passkeys · no recovery words*, *4 circles · new codes: your whole card*, *1 peer: 1 relay · WebRTC on*; [`settings-sections.js`](../src/lib/settings-sections.js)), so the list tells it before a section is opened. On a phone the list is the page, and a row opens its section instead of it, with *All settings* to go back; from the open Fold on (52.5rem, as Contacts) the list stays on the left and the section shows beside it, *Appearance* until another is chosen, the row of the section shown marked (`aria-current`). The browser's back button goes back to the list, and a link may name a section; an unknown one shows the list. The router keeps the place Settings for each of them and gives the rest of the address as `subpage` ([`router.js`](../src/routes/router.js)). A chosen section's heading takes the focus, and going back gives it to the row left, so a screen reader says where it is; opening Settings at an address moves no focus. Every section stays in the page while Settings is open, hidden unless shown: circles not saved yet and recovery words on screen are still there after a look at another section. The actions of a group stand one under the other and are one width, the whole width up to 20rem; a ghost button among them (*Download vault file*, *Add circle*) is flush with the text above it. *Install deContact* is below the list until the app runs installed.

**Where a card shows** ([#110](https://github.com/NiKrause/deContact/issues/110)). The own card (`own`) is under **My business card**, shown as others see it (photo or initials, name, and every entry with its label), with *Edit*, which opens the form under the heading *Edit business card*; *Cancel* drops the changes, *Update* saves them and shows the card again. Before its first save, that place is the empty form for it, under three lines on why: what the card is, that only the people one exchanges with can read it, and that they get every change by themselves. A new address book opens there on the first start; *Later* goes to Exchange, which then says to fill the card in. Somebody who came through an [invitation link](#invitation-links) fills in the onboarding form instead. **Contacts** shows everybody else, one row per person: their photo or initials, the name, and their organisation or the city of their first address. Above the list, the heading and *Add contact* on one line: where the list's pane is narrower than 28rem (a phone, the list beside a contact's page), the button is its icon alone once there is a first contact; below them a search from ten contacts on, then the circles' chips, right above what they filter; both stay in view while the list scrolls, and a search that finds nobody says so. A row opens the contact's page: on a phone instead of the list, on the open Fold and a desktop beside it (the list on the left, 18rem wide on the Fold and 20rem on a desktop, kept in view while the page scrolls, the contact open marked in it; before one is chosen, the pane says to choose one). The page is their card as they share it, read-only, in words (each entry with its label: a phone number calls, an email writes, an address reads in lines and can be copied), with the DID and the book address under a collapsed *Technical details*, and *Remove contact*, which asks first. The page reads the book, so a change of theirs shows while it is open. *All contacts* goes back where the list is not beside the page. *Add contact* opens the form, empty, for a contact added by hand, in the same place as a contact's page; such a contact is ours and opens in the form again, to edit or delete.

**Which card is one's own** ([`own.js`](../src/lib/card/own.js)). Only the card marked `own` goes out: into the contacts' books, with a request, and naming this device. A contact added by hand has one's DID as its owner too, as it is one's to change, but it never goes out. Without a card marked as one's own (before the first save, or after deleting it) no card goes out at all, until one is saved again. Before [#123](https://github.com/NiKrause/deContact/pull/123) the form marked every card typed into it as one's own unless its box was unticked, so a book from then may hold several: the one naming one's devices counts, else the first by its key, the same on every device and after every save. The others show under **Contacts** as contacts added by hand.

**The photo** ([#87](https://github.com/NiKrause/deContact/issues/87)). Under **My business card**, the photo, or the initials, is a button with a camera on it. A tap takes a picture from the phone's camera or gallery, or a file; with a photo it opens a menu first: *Change photo*, *Remove photo*. Under *Edit*, *Choose photo* does the same. The picture opens in a dialog under a round section ([`PhotoCrop.svelte`](../src/lib/components/PhotoCrop.svelte)): a drag moves it, two fingers, the mouse wheel or the slider zoom it up to three times, and with the keyboard the arrow keys move it and + and − zoom. Dragging, pinching and the wheel are [svelte-easy-crop](https://github.com/ValentinH/svelte-easy-crop)'s; the slider, the keys and the square in pixels are the app's, from the same numbers ([`photo.js`](../src/lib/photo/photo.js) `sectionOf`). The dialog shows the picture upright, at most 1600 pixels long, as a `data:` URL: the policy shows images from nowhere else, and it stays in memory. *Use photo* under My business card saves the card at once, without the form; under *Edit* it goes into the form, and *Update* saves it. The app cuts the square the section shows, scales it to 256 × 256 pixels on a canvas and encodes it as WebP, or as JPEG where the browser does not encode WebP (Safari). It lowers the quality until the image fits into 30 KB. Encoding a canvas writes the pixels and nothing else, so the EXIF block of the original, with any location, does not survive. The card carries the photo as a data URL (`data:image/webp;base64,…`) under `photo`, sealed with the name and the address: it travels through the relays like the rest of the card, arrives while its owner is offline, and only the card's reader opens it. *Remove photo* and *Update* take it off the card in every book. The photo shows in the contact list, in a contact's details and on the [onboarding](#invitation-links) screen once the inviter's card has arrived ([`photo.js`](../src/lib/photo/photo.js)).

- **Size.** A card with a photo of 30 KB is below 60 KB sealed (base64 twice: the data URL, then the seal). libp2p streams, gossipsub and bitswap accept 4 MiB for one message, and orbitdb-relay sets no limit of its own on entries. Every update of a card writes the photo into the log again; the cap keeps that small.
- **Only a photo is shown.** A card comes from its owner's app, which may be any app. A `photo` is shown only if it is a WebP or JPEG data URL of at most 64 KB; a link (which would load something from elsewhere when shown), an SVG or anything bigger is not.
- **Later.** A separate block over IPFS/Bitswap, encrypted with its own key that goes into the sealed card, would allow bigger images and avoid rewriting the photo on every update. A relay would need to keep such blocks, which it cannot see inside a sealed card.

What stays visible:

- **Who writes into whose book, and when.** An address book's address follows from its owner's DID. Whoever opens it sees which identities wrote entries, the `_id`s (a contact's card is `contact:<their DID>`), the invitations and the entry sizes. A request shows its recipient (the topic), its time and the sender's libp2p peer id.
- **What a contact received stays theirs.** Removing them stops the updates; it cannot take back what they saw.
- **That we keep notes.** Whoever replicates our book sees how many `about:` documents it holds and how big they are, not whom they are about or what they say.
- **Whom we removed.** A [revocation](#removing-a-contact-revokes-their-invitation) is the document `revoked:<their DID>`: whoever opens our book sees that we removed that DID, and when the entry was written ([#85](https://github.com/NiKrause/deContact/issues/85)).
- **One secret for signing and decrypting.** The identity's Ed25519 key and its X25519 key are one secret. If it leaks, both leak. Reusing it this way is established practice (did:key, libsodium, age), and both would come from the same root anyway.

## Exchanging contact data

Bob scans Alice's DID. Each then writes their own card into the other's address book. (Opening Alice's [invitation link](#invitation-links) instead goes without a dialog.)

```mermaid
sequenceDiagram
    autonumber
    actor Alice
    participant AB as Alice's browser
    participant R as orbitdb-relay
    participant BB as Bob's browser
    actor Bob

    Note over AB,BB: On start: passkey → vault → root → did:key → OrbitDB identity + own address book
    AB->>R: connect (wss), reserve a circuit slot
    BB->>R: connect (wss), reserve a circuit slot
    AB-->>BB: find each other via pubsub peer discovery,<br/>connect over WebRTC (or the relayed circuit)

    Bob->>BB: scan Alice's QR code: her DID and her device (peer id)
    BB->>BB: write placeholder contact:did(Alice) into Bob's book
    BB->>AB: stream /decontact/request/1.0.0 to Alice's peer (WebRTC or the relayed circuit):<br/>REQUEST_ADDRESS {Bob's book address, invitation for Alice, Bob's name},<br/>signed with Bob's did:key, sealed to Alice
    AB-->>BB: receipt: received

    AB->>R: whose is Bob's book? its manifest and controller (two small blocks)
    AB->>Alice: "Bob Stromwerk wants your contact details."
    Alice->>AB: Share and ask for theirs
    AB->>R: open Bob's book by its address
    R-->>AB: entries (from the relay's replica or from Bob)
    AB->>AB: wait until the placeholder has synced
    AB->>BB: write card contact:did(Alice) + invitation into Bob's book,<br/>sealed to Bob (OrbitDB sync: directly or through the relay)
    Note over R: the relay checks the entry with the same<br/>access controller and keeps its replica (ciphertext)

    AB->>BB: REQUEST_ADDRESS {Alice's book address, invitation for Bob, Alice's name}, sealed to Bob,<br/>to the peer Bob's request came from
    BB->>Bob: "Alice shared their card with you and asks for yours."
    Bob->>BB: Share mine
    BB->>AB: write card contact:did(Bob) + invitation into Alice's book, sealed to Alice

    Note over AB,BB: Later: Bob changes his address → BB rewrites contact:did(Bob)<br/>in every book he was invited into, using the stored invitation
```

### A change that cannot be written yet

When Bob changes his card, his app writes it once into the book of every contact. The write goes into his copy of the book; from there it reaches the owner as every entry does, directly or through a relay, now or when somebody is reachable again. So a change made without a connection needs nothing more, as long as his copy holds his card.

It cannot always be written at that moment:

- his copy of the book does not hold his card yet, with the invitation that lets him write there, and no relay answers ([a device that has nothing yet](#a-device-that-has-nothing-yet));
- the book cannot be opened: it was never opened in this browser, and nobody who holds it is reachable;
- the write fails, or the app is closed before it comes to that book.

Nothing used to remember that, and the contact kept the old card until Bob changed his again. So his app notes every book the change is to go into before it opens any of them, and takes a book off the list once his card is in his copy of it ([`card-owed.js`](../src/lib/network/card-owed.js)). A book that is still owed the change gets it

- when its copy has news, OrbitDB's `update` (entries the copy did not hold) and `join` (a peer that holds the book): the copy may hold his invitation now;
- at the next start of the app, once the books are followed.

One try per event, with his card as it is at that moment, and only for a book on the list: his own write is news too, and starts nothing. Each change has a number, and a try settles only the change it saw, so a card written while he changed it again leaves the book owed.

- **Why a list.** Whether a book holds his card as it is now cannot be read from the book. His card there is [sealed to the book's owner](#encryption-sealed-to-the-reader), with a fresh key each time: his app can neither open it nor compare it with what it would write.
- **What is kept.** `decontact.card-owed.v1` in `localStorage` (in memory while the identity is [temporary](#starting-without-a-passkey)): the addresses of the contacts' books and the number of the change, nothing of the card. The names of the browser's IndexedDB databases say the same addresses.
- **Who is owed nothing.** Somebody who [removed him](#removing-a-contact-revokes-their-invitation), somebody he no longer shares with, and a book a relay holds without his card, into which he was never invited. A book he follows no more leaves the list at the next start.
- **What it does not do.** The list is the memory of the device that made the change: another device of his does not know what this one owes, and a browser that forgets everything forgets the list. A book that could not be opened gets no try until it opens, and the app opens the books again at its next start and when the card changes again, not in between. A relay that answers for a book before it holds his card makes the app take the book for one he was never invited into, as before.

### Requests

Every request is signed with the sender's `did:key`, the identity of their vault, then sealed to the recipient ([above](#encryption-sealed-to-the-reader)). The signature covers the sender, the recipient, the time, a random nonce, the sender's book address, the invitation, the sender's name, a small copy of their photo and, for an [invitation link](#invitation-links), its token and whether the sender asks for an invitation (`twoWay`) ([`contact-messages.js`](../src/lib/network/contact-messages.js)). The recipient drops, without a dialog:

- anything that is not sealed to them, or does not have the shape of a request (`twoWay` without a token, for example);
- a request whose signature does not belong to the DID it names as sender;
- a request for somebody else, older or newer than 10 minutes, or seen before;
- a request whose book is not the sender's own (the owner in the book's manifest) or whose invitation is not the sender's.

Whose the book is, the app reads from two small blocks, the book's manifest and its controller's, without opening the book ([`book-owner.js`](../src/lib/network/book-owner.js)). It opens the sender's book only to write into it: once the person decided in the dialog (sharing, or declining, which marks their placeholder), or for a valid invitation link of its own. A request alone, from anybody who saw a QR code, opens and syncs nothing.

From each sender only the newest request waits for an answer. At most 64 senders' requests wait, at most 3 from one device, and 3 are answered at once, each with at most one dialog: a request that does not fit gets no receipt, so the sender's app sends it again later.

**The asker's photo** ([#110](https://github.com/NiKrause/deContact/issues/110)). When the sender's card has a [photo](#what-a-card-holds), the request carries a small copy of it, 64 × 64 pixels, WebP (JPEG where the browser makes no WebP), at most 6 KB ([`photo.js`](../src/lib/photo/photo.js) `thumbnailOf`). It is a field of its own at the top level of the signed request, `photo`, not part of the name (`from`): an app from before checks the name field by field and would drop the whole request for an unknown one, while it ignores an unknown top-level field. The request stays far below the 16 KB a signed request may have, so older apps still take it. The recipient shows the photo next to the name in the request dialog only when it is a WebP or JPEG data URL within the limit (`isThumbnail`), as an `<img>` like a card's photo; anything else is dropped, and the request still counts. Like the name, the photo is what the sender put on their own card: it says who they claim to be, not who they are.

**Peer to peer.** A request goes to the recipient's device on deContact's own libp2p protocol, `/decontact/request/1.0.0` ([`contact-protocol.js`](../src/lib/network/contact-protocol.js)): one stream, over WebRTC or a relay's circuit, carrying the sealed request and, back, a receipt that it arrived and opened. There is no topic per DID any more, so no relay subscribes to anything for it and no third peer sees a request go by. A relay that carries the circuit sees that two peers talk, when and how much; the request itself is sealed end to end.

- **Whom to dial.** A DID does not say where its owner's app runs. The QR code names the device: the invitation link carries `&peer=<peer id>`, and the contact address for the Scan field is `<DID>?peer=<peer id>` ([`contact-address.js`](../src/lib/network/contact-address.js)). Both may name a relay too, `&relay=<its address>` ([The relay in the code](#the-relay-in-the-code)). The recipient answers to the peer the request came from.
- **Scanning.** *Scan a code* on **Exchange**, the start screen ([#110](https://github.com/NiKrause/deContact/issues/110)), opens the camera, one tap from opening the app: the `<qr-scanner>` element of [`@le-space/libp2p-webrtc-qr`](https://www.npmjs.com/package/@le-space/libp2p-webrtc-qr), as its demo uses it, loaded on the first scan ([`QrScanner.svelte`](../src/lib/components/QrScanner.svelte)). It reads with the browser's `BarcodeDetector` or jsQR, releases the camera on every way out, and says in its own dialog why it cannot (no https, refused, no camera). An invitation link it reads opens in this app; a contact address becomes a request. A code that is neither keeps the camera running and says so. Without a camera, the text of a code does the same: a tap on one's own code copies it (*Tap the code to copy it as text*), and the other person pastes it under *Paste a copied code instead*, where *Ask* sends it.
- **The devices in the card.** Each device adds its peer, with when it was seen, to its owner's own card (`devices`, [`devices.js`](../src/lib/network/devices.js)). The card goes into every contact's book, sealed to that book's owner, so only contacts learn the devices; neither a relay nor a stranger does. The card changes only for a new device or one not seen for 7 days, so the books' logs grow little, and a device not seen for 60 days drops out with the next change. So a contact's DID alone reaches them: the app asks the device named first, then the one their last request came from, then the devices of their card, most recently seen first. A stranger's DID alone reaches nobody, and the app says so: for them there is the QR code. Where libp2p knows no address of that peer yet (pubsub peer discovery announces browsers every few seconds), it is dialled through each relay we are connected to: `<relay>/p2p-circuit/p2p/<peer>`, where browsers hold their reservations.
- **Resends.** An app in the background does not answer the protocol, so the sender's app tries again, with growing pauses, until a receipt comes back; after that, the card comes by OrbitDB. A resend names the request it repeats (`resentOf`, that request's timestamp by the sender's clock, signed with the rest; the placeholder keeps it across a reload). The recipient remembers the timestamp of the last request of that sender it answered in the dialog: a resend of that request or an earlier one asks nobody again, while a request made anew (scanning again, asking back) always asks ([`answered.js`](../src/lib/network/answered.js)).

### Invitation links

The onboarding at a conference ([#86](https://github.com/NiKrause/deContact/issues/86)): Alice shows a QR code, Bob opens the link, gets Alice's card at once, quickly types his own and decides whether Alice gets it too.

The QR dialog (*Share your contact*) offers two choices, and one sentence under the code says what happens when somebody scans it:

- **Share right away** (the default): the code is a link, `#/onboarding/<Alice's DID>?onBoardingToken=…&peer=…&k=…`, with `&relay=…` at its end when Alice entered a relay of her own. Whoever opens it gets Alice's card, from her phone or, while that is off, from [the link's mailbox](#while-alices-phone-is-off-the-links-mailbox); the first person's card she gets without being asked. Its token is signed by Alice and holds a random nonce, an expiry (24 hours) and whether a **two-way exchange** is allowed: the option *Also ask for their contact details*, on by default ("They decide whether to send theirs."). The device that created the link remembers it. Alice's card is not in the QR code: anybody who photographs the code would have it.
- **Let them ask first**: the code is Alice's contact address, `<Alice's DID>?peer=<her device>`, without a token, and with `&relay=…` as the link. Only deContact's own Scan reads it; whoever scans it sends Alice a request, and she decides in the request dialog ([Requests](#requests)).

#### The relay in the code

Somebody who entered a relay of their own (Settings → Network, [Relays](relays.md#a-relay-of-your-own-in-the-app)) shows codes that name it: the first of their relays, with its first address, as `&relay=<address>` ([#234](https://github.com/NiKrause/deContact/issues/234), step 1). The link behind a vCard's QR code names it too. Without a relay of one's own, a code is as before.

- **What the reader's app does with it.** It dials Alice's device through that relay, `<relay>/p2p-circuit/p2p/<her device>`, after the ways it has already (an open connection, the addresses libp2p knows, its own relays). The placeholder it writes for Alice keeps the relay, so the app stays connected to it as to a relay a contact's card names ([Relays](relays.md#the-relay-on-your-business-card)), reads the link's mailbox from it, and hands it its own address book. While it waits for Alice's card it also asks that relay for a reservation, so that Alice's answer reaches it through the one relay she uses. Once her card is there, the card says which relays count. Nothing goes into the reader's settings.
- **No relay in common is needed.** Bob's app knows the built-in relays, Alice's only her own: the first exchange gets through all the same, by link, by *Let them ask first*, and from the link's mailbox while Alice's phone is off.
- **A relay run for a circle.** Alice's relay may keep the address books of her circle only. Bob is outside it until her book has a place for his card, and the relay refuses his book before. The two apps then exchange what they need through the relay's circuit ([OrbitDB sync patch](#orbitdb-sync-patch)); the relay takes Bob's book once Alice's book names him. `tests/InvitationRelay.spec.js` runs both kinds of relay.
- **What a code can make an app do.** Opening a link or scanning a code makes the app open a WebSocket connection to the host the code names, before anything was exchanged. The address is not signed. That host learns the reader's IP address and peer id, as any relay does, and as the web server behind any link does. It cannot read a card or a request: both are sealed to their recipient. The same limits hold as for a card's relays: only a WebSocket address with a peer id counts, an encrypted one from the published app.
- **The code gets larger.** A relay's address has 100 to 200 characters. The link's QR code grows from 69 × 69 modules to 81 × 81 with an address like `/dns4/relay.example.org/tcp/443/wss/p2p/…`, and to 89 × 89 with the long name libp2p's AutoTLS gives a relay ([Run a relay](run-a-relay.md)); the contact address grows from 45 × 45 to 57 × 57 or 69 × 69. So a code names one relay, not all three a card may carry. Not tried yet: how well a phone's camera reads the largest of them from another phone's screen.

**Getting ready** ([#110](https://github.com/NiKrause/deContact/issues/110)). Above the code, the dialog first shows what the app and the network do, each step *done*, *in progress* or *needs attention*: the address book is open; the network has started (this device's peer goes into the code); a relay is connected; the relay holds a reservation for this device, a `/p2p-circuit` address through which the other phone reaches it even where WebRTC is blocked; the invitation link is signed (a contact address needs none); and the card has a name, or at least an email (else *Fill in my card*, which goes to My card). The code shows once the book, the network, the link and the card are there. Relay and reservation may come later: the other phone resends its request until it is answered, so holding the code back on bad Wi-Fi would stop the exchange entirely. After 10 seconds without them, the dialog says that they can scan now and the exchange completes once both are online. With every step done, the list folds into one line, *Ready · reachable through the relay*. Exchange's status line says the same in a few words ([`readiness.js`](../src/lib/network/readiness.js)).

```mermaid
sequenceDiagram
    autonumber
    actor Alice
    participant AB as Alice's browser
    participant BB as Bob's browser
    actor Bob

    Alice->>AB: QR code, "Share right away" and "Also ask for their contact details" on
    AB->>AB: sign a token {nonce, expiry, two-way}, remember it
    Bob->>BB: scan, open #/onboarding/did(Alice)?onBoardingToken=…
    BB->>BB: identity (a temporary one on a new device, #97), check the token against did(Alice),<br/>placeholder contact:did(Alice) into Bob's book
    loop every 15 s until Bob's app has what it needs, at most until the token expires
        BB->>AB: REQUEST_ADDRESS {Bob's book, invitation for Alice, token, twoWay},<br/>signed by Bob, sealed to Alice
    end
    Note over AB: Alice's own token, valid, two-way, Bob is its first invitee: no dialog
    AB->>BB: REQUEST_ADDRESS {Alice's book, invitation for Bob, token, nopingpong}, sealed to Bob
    AB->>BB: card contact:did(Alice) + invitation into Bob's book, sealed to Bob
    BB->>Bob: "Alice … was added to your address book", her invitation waits
    Bob->>BB: email, first and last name → "Save and share with Alice"
    BB->>AB: card contact:did(Bob) + invitation into Alice's book, sealed to Alice
    Note over BB: "Save only": the invitation is dropped,<br/>nothing of Bob's goes into Alice's book
```

- **The first person** who sends a request with the token gets Alice's card without a dialog. Anybody else, anybody after 24 hours, and a link created on another of Alice's devices make her app ask, as for any other request; the resends of a request she answered in the dialog ask her no second time. A link may be used by several people ([#163](https://github.com/NiKrause/deContact/issues/163)): nobody's request is dropped, and each one after the first is hers to decide.
- **The same link from a second DID.** A temporary identity lives in its browser's tabs ([one per browser](#starting-without-a-passkey)): Bob who opens the link a second time in another browser, before a passkey secured the first identity, gets a second DID. Alice's dialog then says that her link was used already, by the name on the first DID's card (or the one its request carried), likely the same person, and offers *Merge with Bob Stromwerk*, checked ([`duplicates.js`](../src/lib/card/duplicates.js)). A request under another name is somebody else with the link: the dialog says so, and merging is offered unticked. Merging moves her note and circle to the new DID and removes the first one as any contact is; *Share* sends the invitation a link gives (no placeholder of hers, no resends: his app resends until it has what it needs), and each resend of his request gets it again without a second dialog, as a link's does. Before, *Share and ask for theirs* wrote a placeholder that waited for good when that DID was lost again.
- **Here twice.** A contact's page says when another contact has an email in common or the same full name, and *Merge …* chooses which stays: the one seen last on one of its devices, first. What only the other card says (a phone, an address, an email) is listed and goes into the note: the cards themselves are written by their DIDs, and the next update of either would undo a merged card.
- **Her card first.** Bob came for Alice's card, so that is what his app shows, and no form. While it is on its way: the shape of a business card, still empty, "The business card of the person who invited you is on its way…" (her name is not known yet, and her DID is no name, [#110](https://github.com/NiKrause/deContact/issues/110)), and the steps it takes, ticked off as they are done: the address book on this phone, joining the network, a relay, the other phone getting the request, the card arriving ([`onboarding-steps.js`](../src/lib/network/onboarding-steps.js), `CardArriving.svelte`). A step that has not moved on for 20 seconds gets a hint, and from the relay on the relay search. Once the card is there it opens on the whole screen, and a moment later **Your card for Alice** comes in under it by itself: somebody here for the first time sees a way on. The view has nothing but her card: its vCard, and sharing it, come later, on her details.
- **Then his own, in steps.** His card is asked for, not put before him: **Your card for Alice** opens it (*Fill in my card* while hers is still on its way). Four steps of at most four fields: email, first and last name; a phone and, behind *Add profile*, a messenger or a network (Telegram, WhatsApp and Signal first, up to five); an address; then what Alice will get, as a business card, with the terms of use and the choice ([#109](https://github.com/NiKrause/deContact/issues/109), [#183](https://github.com/NiKrause/deContact/issues/183)). Every step can be left empty, *That's enough: save* goes straight to the last one, and the numbers at the top lead to any step: the exchange at a stand does not get slower. Any one thing is enough: an email, a name, a phone number or a profile, as many would rather give a messenger than an email. They become the first entry of each kind on Bob's card; whatever else his card holds, he fills in later under *My card*. Somebody who already has a card sees the last step at once, with their card to check. Bob chooses **Save and share with Alice** (*Save and share* until her name is known) or **Save only**, and a spinner says what his app does ("Saving your card and sending it…") until his card is in his own book. Then his address book opens: sending the card to Alice, and asking her phone again, go on in the background, so the form never waits for the other phone; a link without a two-way exchange, or one whose token does not check out against the DID in it, offers only **Save**. No request dialog appears during the onboarding: a request of Alice's that arrives before Bob saves waits for his choice, and *Save only* declines it, as *Decline* does in the dialog. Bob's app writes no placeholder card of his own (his DID as the last name) anywhere.
- **The link opened again.** A link in a messenger is easily tapped twice. Where Bob chose already (his choice is kept with the exchange until the token expires: a browser with his vault, or a second tab that took over his temporary identity), the page does not ask for his card again, and Alice's card does not open on the whole screen by itself: it says *You accepted this invitation already*, and what was done (*Alice has your business card*, or that it goes to her once her phone answers, or that he saved it without sharing), with **To my contacts** and, for a two-way link, **Change what Alice gets**, which opens the form at its last step with his card. The choice is read once his identity is there, since a tab that takes over another's gets the exchanges with it ([`OnBoarding.svelte`](../src/lib/components/OnBoarding.svelte), `earlierChoice` in [`p2p-operations.js`](../src/lib/network/p2p-operations.js)). Another browser, or a phone's in-app browser, does not know his choice: there the link starts a second identity, which reads in the link's mailbox that the link was [taken already](#while-alices-phone-is-off-the-links-mailbox) and says so, while Alice's app holds its request.
- **Sharing back without being asked.** Bob may write into Alice's book only with an invitation she signed for his DID, and she cannot sign one before she knows it. So, when the token allows a two-way exchange, Bob's request carries `twoWay: true`: "send me an invitation, in case I share". For her own valid token and its first invitee, Alice's device answers without asking: a request with her invitation, `nopingpong` and the same token, which tells Bob's app what it answers. It writes no placeholder for Bob into her book and does not resend. Bob's app asks for the invitation together with the card, so that it is there while Alice still holds her phone, and uses it only if he shares. After *Save and share* it asks until the invitation has arrived.
- **Waiting for Alice's phone.** A PWA in the background does not answer the protocol. Bob's app resends the request with the same token every 15 seconds until Alice's card (and, after *Save and share*, her invitation) has arrived, until the token expires, and says "Waiting for Alice's phone…" ("Waiting for the phone of the person who invited you…" until her card is there; never her DID). His choice is kept in `localStorage` (`decontact.exchanges.v1`; in memory until a [temporary identity](#starting-without-a-passkey) is secured) until the token expires: an invitation that comes after a reload is used, or declined, without asking him again ([`exchanges.js`](../src/lib/network/exchanges.js)).
- **The link with a picture** ([#213](https://github.com/NiKrause/deContact/issues/213)). A messenger's preview of an invitation link is the app's general picture: everything of the link is behind the `#`, which no server gets. Where the phone's share sheet takes a picture (Web Share with files), the QR dialog has *Share link and card picture*: the link as the text, and the card as the code gives it (its circle, its business card) as a PNG, or its cover where the design has one, standing still. Nothing is published for it. The link is copied too, for an app that takes the picture and drops the text.
- **What Alice sees.** Once her app has taken the token, from a request of Bob's phone or from his answer in [the link's mailbox](#while-alices-phone-is-off-the-links-mailbox), the QR dialog closes by itself and the focus goes back to *Show my code*: the code did its job, and anybody else who opened it now would be asked for. It does not wait for what follows, which can take a minute on a slow network: her invitation going to Bob's phone, and her card being written into his book (his card can be in hers before that). Once her card is in his book, a phone vibrates briefly, and a notice says "Bob Stromwerk has your business card" (with the name from his signed request; "Your business card was received" while his app asked before he typed it). With a two-way exchange, Exchange keeps a line, "Bob Stromwerk has your business card and can send you theirs.", until his card arrives in her book; then a second notice, "Bob Stromwerk's business card is in your contacts", links to it and stays until it is closed. Only the dialog that still shows that very token closes: one whose code was issued again (another option chosen) stays open, and a link somebody else used already goes to the request dialog without closing it. With *Let them ask first*, the request dialog takes over from the code ([`link-outcomes.js`](../src/lib/network/link-outcomes.js)).
- **Any other card that arrives.** Whatever brings a contact's card into our book (their answer to our request, their card from a relay's replica, an exchange on another device of ours), the same notice says so at once, "Bob Stromwerk's business card is in your contacts", with the link to it, and the list under Contacts shows them without a reload ([#99](https://github.com/NiKrause/deContact/issues/99), [`arrivals.js`](../src/lib/network/arrivals.js)). Opening the book tells nobody anything; a changed card is no arrival; a card a code of ours waits for gets only that code's notice. The list is read again on every `update` and `join` of our book, one read at a time: a read asked for while one runs makes that one read once more, so an older read can no longer finish last and show the list without the card that just came.
- **Both ways stay current.** Alice remembers Bob's book (a hidden record in hers), so a later change of her card reaches him even when he saved only. After *Save and share* his changes reach her the same way.
- **Apps from before #86.** The token's format did not change; its last field was "request address from peer". An older app that opens a new link gets Alice's card only. A request from an older app of Alice's, which asked Bob back on its own, waits for his choice like any request of hers.
- **Links from before #163** carry no `k`. They work as before: nothing of Alice's waits on the relay, and her phone has to answer.

### While Alice's phone is off: the link's mailbox

A PWA in the background answers nothing, and at a stand Alice's phone is in her pocket again a moment after she showed the code. So what the two phones would say to each other also waits on the relay, in a mailbox that belongs to the link ([#163](https://github.com/NiKrause/deContact/issues/163), [`link-mail.js`](../src/lib/network/link-mail.js), [`link-mailbox.js`](../src/lib/network/link-mailbox.js)).

- **The key.** A link carries `&k=<key>`, 128 random bits, in the fragment like the rest of it: no server sees it. From the key both sides work out the mailbox (its name is a hash of the key) and an X25519 key pair to seal to. Alice's card is still not in the QR code itself.
- **The mailbox** is an OrbitDB log with that name which anybody may write to, so it has the same address for everybody who has the key, and the relays keep it as they keep any database a browser opens. Whatever goes into it is signed by its sender's `did:key` and sealed ([above](#encryption-sealed-to-the-reader)), with the kind of mail and its recipient as the seal's context: a mail moved elsewhere, or read as another kind, does not open. A relay sees sealed entries and who wrote them, nothing else.
- **Four kinds of mail.**
  - *Her card* (`offer`), sealed to the link's key: the card as the code's circle and business card make it, with the link's token. Written a second after the code is on screen (every choice in the dialog makes a new link; only the one that stays gets a mailbox), and Alice's app hands her own book to the relay with it.
  - *His answer* (`answer`), sealed to Alice: the request his app keeps sending her phone, and, with *Save and share*, his card. Once per choice.
  - *Her invitation* (`reply`), sealed to Bob: her request back with the invitation into her book, when her app could not reach his phone with it.
  - *Taken* (`taken`), sealed to the link's key: Alice's note that the link's token was taken, the moment her app takes it, once per link (also for a link that was on screen for a moment only: her app keeps every link's key). It names who took it by a mark made from the key and their DID (`takenMark`), which tells Bob's DID that it was itself and tells nobody else whose DID it was. Whoever has the link learns that it was used, and when.
- **Her phone first.** Bob's app asks Alice's phone as before, and only when that request could not be delivered does it look into the mailbox. Her card from there goes into his book marked as a copy (`snapshot`); the card she writes into his book herself replaces it, and that one updates itself. With only the copy, his app goes on asking her phone every 15 seconds, as if no card had come (the person waits for nothing: "Waiting for …" does not show): her phone has not heard of him, and her code is still on her screen. Once it answers, her code closes and her own card replaces the copy, also when he never saves a card of his.
- **Back online.** Alice's app reads the mailboxes of the links it showed last (twelve at most, each for the token's 24 hours) at its start and whenever something arrives in one. An answer is a request like one from his phone, except that it may be up to 24 hours old instead of 10 minutes, and each is taken once, also across reloads. Her app writes her card into his book, from the relay's copy if his phone is off, and takes his card from the answer if he shared it.
- **A link taken already.** A link opened under an identity that did not take it (Bob again, in another browser or in an app's own browser, or after a tab closed before a passkey kept his first identity; or somebody the link was passed on to) reads the link's mailbox as it opens. Its request goes out at once, as always, but until the person chose it carries `quietIfTaken`: "if somebody else took this link, ask nobody; my app says so". Alice's app then holds it, without a dialog, provided its note is in the mailbox (it leaves the note then if it had not); an older app of hers ignores the flag and asks, as before. Once Bob's app finds the note naming somebody else, her card comes from the mailbox and the page says *This invitation was accepted already*: if it was him, his address book is where he accepted it (in an app's own browser, *Open in the browser* opens the link there), or he signs in with his passkey; if it is not there any more, or it was somebody else, **Continue here** sends the request without the flag, and Alice's dialog names who came first and offers to merge. Somebody who starts typing into the form before the note arrives is not stopped: once they chose, their request asks Alice as before.
- **Several people, one link.** The answers are taken in the order they were left: the first one's sender owns the link and is added without a dialog, as the first request from a phone is. For everybody after that the request dialog asks, names who came first, and takes their card from the mailbox once Alice shares.

```mermaid
sequenceDiagram
    autonumber
    participant AB as Alice's browser
    participant R as Relay
    participant BB as Bob's browser

    AB->>R: mailbox(k): her card, signed, sealed to k; her own book
    Note over AB: Alice's app is gone
    BB--xAB: REQUEST_ADDRESS {token, …}: not delivered
    R->>BB: mailbox(k): her card → Bob's book, marked as a copy
    BB->>R: mailbox(k): his answer {request, his card}, sealed to Alice; his own book
    Note over BB: Bob's app is gone
    Note over AB: Alice's app is back
    R->>AB: mailbox(k): his answer → the token is his, no dialog, his card into her book
    AB->>R: her card + invitation into Bob's book (the relay's copy)
    AB->>R: mailbox(k): her invitation for Bob, sealed to Bob
    Note over BB: Bob's app is back
    R->>BB: her card replaces the copy; her invitation from the mailbox
    BB->>R: his card + invitation into Alice's book: from now on it updates itself
```

What this costs, and what it does not do yet:

- **Whoever has the link can read that card** while the app accepts the token, 24 hours: the sentence under the code says so. Before, only the first person got it without Alice being asked. The card is the one chosen for the code, so a code for a circle gives that circle's fields.
- **The copy in the mailbox does not update.** A change of Alice's card after she showed the code reaches Bob once her app has written her card into his book, not before.
- **Nothing is deleted from a relay yet**, a mailbox no more than a book ([privacy policy](../src/lib/legal/texts.js), 4.). Its entries stay sealed; after 24 hours the apps no longer read them.
- **Anybody with the key can write** into a mailbox: mail that is not signed by its sender, not sealed to its reader or too large (400 KB, a card with its photo) is skipped, and a device remembers the last 50 mails it took from one link.
- **A mailbox without an invitation: designs for somebody else** ([#215](https://github.com/NiKrause/deContact/issues/215)). A link of another form, `#/designs?k=<key>`, carries nothing but a key. Its mailbox holds business card designs somebody made for whoever gets the link (`design` mail, one per design, signed by the maker and sealed to the key): the templates alone, nothing of the maker's card. Opening it shows each design with the reader's own card and lets her take one as a business card; it shares nothing, asks nobody's phone and makes nobody a contact ([business card templates](business-card-templates.md#designs-for-somebody-else)). For a contact there is no link to pass on: the key goes with our card into their book, as a field of the card (`designs`), and their app shows that designs wait, also when it was closed while they were sent (`card/design-offer.js`).

## Who may write into an address book

Every address book uses the OrbitDB access controller `decontact-address-book`, published as [`@le-space/orbitdb-access-controller-decontact`](../packages/orbitdb-access-controller-decontact). The app and the relays register the same controller, so all of them accept the same entries:

| Writer | May write |
|---|---|
| The owner, on any device with the owner's DID | anything |
| An invited contact | only their own card: key `contact:<their DID>`, `owner` set to their DID, carrying an **invitation the owner signed** with the Ed25519 key of their `did:key`. These fields stay in the clear; the rest of the card is sealed to the owner |
| Anybody else | nothing |

A request for contact data carries the invitation for the recipient. The owner's DID is stored in the database manifest, so a relay can check entries without asking anybody.

The end-to-end test [`WriteAccess.spec.js`](../tests/WriteAccess.spec.js) proves these rules through the app and the relay ([#81](https://github.com/NiKrause/deContact/issues/81)): somebody who was not invited cannot write their own card, the owner's card or any other document, nor delete one; an invited contact cannot overwrite the owner's card or write a card under another DID. Each write is refused in the writer's browser, and a fresh browser that opens the book through the relay alone finds none of them. It writes through `window.__decontactE2E`, a hook only the build for the tests has ([`e2e-hook.js`](../src/lib/network/e2e-hook.js)); CI checks that the production build, and the one GitHub Pages publishes, contains none ([`check-production-build.mjs`](../scripts/check-production-build.mjs)).

### Removing a contact revokes their invitation

An invitation never expires: the access controller checks only that the owner signed it. So removing Bob ([#82](https://github.com/NiKrause/deContact/issues/82)) also revokes the invitation Alice once gave him, in the app and without changing the controller, the invitation format or the relays ([`revocations.js`](../src/lib/network/revocations.js)):

- **The revocation.** Alice's app writes `revoked:<Bob's DID>` into her own book: `_id`, her DID as `owner`, the time. It is sealed to her like every document, so only the `_id` stays in the clear. Only the owner may write a key other than `contact:<own DID>`, so Bob can neither write nor delete it.
- **Alice's app ignores Bob's card.** While the revocation is there, her address list and her backups leave out `contact:<Bob's DID>`, whenever and however often he writes it. That is sound because only Bob, or Alice herself, may write under that key.
- **Bob's app stops writing.** It sees `revoked:<Bob's DID>` in its copy of Alice's book, writes no update of his card there any more and shows no message. Alice's card, if he still has it, stays in his book. A link of Bob's that Alice opened is no longer resent to him: every resend would invite him again.
- **Inviting again.** Every request that carries an invitation for Bob (Alice scans him, answers his request and asks him back, or sends him an invitation for a two-way exchange) deletes the revocation first. His card counts again, the one he wrote in the meantime too, until his app replaces it.
- **What the relays do.** They check entries with the same controller and still accept a card under a revoked invitation; they store it, and Alice's app ignores it. Refusing it there needs the controller to see the book's state, a release of the package and of orbitdb-relay, and a redeploy ([#93](https://github.com/NiKrause/deContact/issues/93)). It would save storage only: an invited contact can write their card as often as they like anyway.

Where those replicas live, and when a relay keeps one: [Relays](relays.md).

### What removing a contact leaves in the browser

Alice's browser keeps a copy of every contact's book: she writes her card into it and keeps it as a backup. Removing Bob deletes her card from it and stops following it. The copy itself, OrbitDB's heads and index in IndexedDB and its entries as pinned blocks in Helia's blockstore, then goes too, but only once a relay holds all of it ([`removed-books.js`](../src/lib/network/removed-books.js)). Until then it is where the deletion of her card waits to reach Bob.

- **Asking the relay.** Alice's app asks each relay it is connected to with OrbitDB's own head exchange (`/orbitdb/heads/<address>`, [`relay-heads.js`](../src/lib/network/relay-heads.js)): it sends its heads, so that the relay fetches what it lacks, and reads the relay's. A relay whose heads include all of hers holds every entry of her copy, since an OrbitDB log takes a head only with its history. It asks six times, five seconds apart. No new protocol and no new host: the relay answers as any peer of the book does.
- **Deleting the copy.** Then the entries' blocks are unpinned and deleted, the database is dropped and closed, and its IndexedDB databases are deleted. The book's manifest and access controller stay, two small blocks that name Bob's DID, which the revocation names anyway: a new request of Bob's is checked by them, and without them the check waited on the network.
- **No relay in time.** The copy stays, closed. At every start, Alice's app looks for copies of books whose owner she removed (a revocation in her book) and deletes them the same way, once a relay is connected. That also clears the copies earlier versions left behind.
- **Inviting Bob again.** Her app opens his book anew, with nothing in it. Before it writes her card there, it takes the relay's heads of the book, with their history (`catchUp`). OrbitDB gives a new entry the clock of the copy's heads plus one: written into the empty copy, her card had clock 1, and her own earlier deletion of it, with a later clock, kept it out of Bob's book. Any card written into another book after a request goes this way, so a device that never held the book is covered too. The history of those heads is fetched first, in tries of three seconds, up to five for a block (`fetchHistory`): a peer's bitswap remembers the blocks it sent and does not answer a second want for one of them, so a block that was deleted here and is wanted again came only once the first want was given up, after OrbitDB's 30 seconds. A try given up cancels the want, and the next one is answered.
- **What stays.** Her own book keeps its history: OrbitDB only appends, so Bob's card from before, sealed to Alice, stays in its log, on her devices and on the relays, beside the revocation. Bob's DID is in the clear there as the key of both. Inviting Bob again follows his book anew.
