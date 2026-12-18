# Run deContact under a name of your own

deContact can be served under another name, at an address of your own, by you as its
operator: for example as "P2P-Kontakt" at `kontakt.nicokrause.com`. Such an instance is the
same software. It changes what people see and read, and nothing that two apps need to
understand each other, so people on different instances exchange business cards with each
other as if they used the same app.

## What an instance changes

- the app's name: in the header, the page titles, link previews, the install dialog, the
  name under the icon on the Home Screen, the passkey's name and every text of the app that
  says "deContact"
- its address, and the base path below it (`/` at the root of a domain of its own)
- the colours of the installed app's title bar and splash screen
- the operator: the imprint, the privacy policy and the terms of use name them, as a private
  person or as a company with its representative, register and VAT id
- where it is served from: GitHub Pages or Aleph, which the privacy policy names
- whether people start a relay of their own from the app (`relayStart`, below); the privacy policy then
  says what starting one does and whom the app asks

## What stays the same in every instance

The protocol names, the database names, the access controller, the relays the app finds on
Aleph and what it keeps on the device. That is why the instances understand each other: a
card sent from one arrives in the other, and a relay of one keeps the address books of the
other.

The address book on a device belongs to the address it was opened at: whoever uses two
instances on one phone has their address book in each of them, as on two devices, with a
passkey for each, see below.

## Whose passkeys

A passkey belongs to one domain for good. Each instance makes its passkeys for its own
address: P2P-Kontakt for `kontakt.nicokrause.com`, Le Space Kontakte for
`kontakte.le-space.de`, deContact on GitHub Pages for `nikrause.github.io`. One operator, one
passkey domain. Whoever uses two instances has the same address book in both with the
recovery words, the vault file or a device link, and adds a passkey in each.

**Sharing one is possible.** Instances may share a passkey domain, `passkeyDomain` in their
file. The instance served at that domain names the others in `relatedOrigins`, and its build
writes them to `/.well-known/webauthn` (`vite.config.js`):

```json
{ "origins": ["https://kontakte.example.org"] }
```

An instance whose passkey domain, or a former one, is served by someone else names them in
`passkeyDomainOperator`, as its privacy policy says who sees the browser's request for that
list (GitHub Pages excepted, which the policy names by itself).

Browsers that know these *Related Origin Requests* (Chrome from 128, Safari from 18) then let
every listed instance make and ask for passkeys of that domain, and the same passkey opens
the same address book at every one of them. The file must be served as `application/json`,
without a redirect. Aleph's IPFS gateway gives a file without an extension its type by its
content, so an instance on Aleph serves it right (as Belege does for the invoicing app);
GitHub Pages serves it as `application/octet-stream`, which browsers refuse, so a shared
passkey domain cannot be on GitHub Pages. Check it once it is served:
`curl -sI https://kontakt.example.org/.well-known/webauthn` names `content-type:
application/json`. A browser that does not know them (Firefox, at the end of 2026) makes
passkeys for the instance's own address instead, and the start screen offers "Use a passkey
of …" for those (`src/lib/identity/passkey-domains.js`).

**What sharing means.** Every address in that list may ask a passkey of the domain for the
key that opens its person's vault, and so may every page served there: an address is the
whole host, so `https://<account>.github.io` is every project page of that account, not one
project's alone. The instances that share a passkey domain therefore stand and fall
together. A fault in one of them, or in whoever serves it, reaches the people of all of
them, and all of them depend on the passkey domain being served. Share a passkey domain
only among instances of one operator, or of operators who trust each other that far.

**The three shared one before.** For a short time in December 2026 all three made their
passkeys for `kontakt.nicokrause.com`. P2P-Kontakt lists neither of the other two any more,
so a passkey of `kontakt.nicokrause.com` opens an address book at P2P-Kontakt alone. At Le
Space Kontakte and at deContact on GitHub Pages the recovery words or the vault file open
it, and a new passkey is added from there. Passkeys made for `nikrause.github.io` before the
three shared one work again.

Away from the instance's own address (the development server, a preview) passkeys are always
the page's own.

## Moving to another passkey domain

Should the passkey domain go away, its passkeys stop working. The address book does not go
with them: a passkey is one key to the vault the address book is opened with, beside the
other passkeys, the recovery words and the vault file. To move:

1. Serve the `.well-known/webauthn` file at the new domain, listing every instance.
2. In every instance's file, set the new domain as `passkeyDomain` and add the old one to
   `formerPasskeyDomains`, then build and serve the instances.
3. New passkeys belong to the new domain. The start screen offers "Use a passkey of
   <old domain>"; whoever signs in with one is offered a passkey of the new domain
   (two prompts), which gets a slot in the same vault and opens it from then on. The DID,
   the address book and the contacts stay as they are.
4. Keep the old domain and its file until most have moved. Whoever has not moved by then
   opens the address book with the recovery words or the vault file and adds a passkey.

## An invitation opened in another instance

A phone's camera opens an invitation in the instance of whoever invited. Whoever uses
another instance has no passkey there. The form offers "Open in …" for each other instance
this one knows: the same invitation, at that instance's address, where their passkey and
their address book are. Between instances that share a passkey domain (above), they can also
sign in right there with their passkey ("Already have a … passkey? Sign in").

The instances an app knows are in `instances/known.json`, plus `knownInstances` in the
instance's own file. Only instances that are served belong there: an instance knows the ones
it was built with.

## Set one up

1. Write a file in `instances/`, like `instances/p2p-kontakt.json`:

   ```json
   {
     "name": "P2P-Kontakt",
     "shortName": "P2P-Kontakt",
     "url": "https://kontakt.example.org/",
     "hosting": "aleph",
     "colors": { "theme": "#262626", "background": "#262626" },
     "operator": {
       "kind": "person",
       "name": "Erika Example",
       "street": "Example Street 1",
       "place": "12345 Example Town",
       "country": { "de": "Deutschland", "en": "Germany" },
       "email": "kontakt@example.org"
     }
   }
   ```

   `passkeyDomain` is the domain its passkeys belong to (see above); left out, its own
   address. A company is `"kind": "company"` and adds `representative`, `register`, `registerCourt`
   and, where it has one, `vatId`. `hosting` is `github-pages` or `aleph`. `shortName` and
   `colors` may be left out. A missing or wrong setting stops the build with a list of all
   of them (`src/lib/instance-config.js`).

   `relayStart` lets people start a relay of their own from the app, on Aleph, paid from their
   own Aleph account through MetaMask (`src/lib/network/relay-start.js`, with relay-button's
   `@le-space/ui`):

   ```json
   "relayStart": { "deployer": "0x2bd014B41FEa490320187b5FAdf413dab88f7628", "vmName": "orbitdb-relay" }
   ```

   `deployer` is the address whose record of successful deployments on Aleph says which relay
   image is the newest (relay-button's `latestDeploymentFrom`); `vmName` is the VM's name in that
   record, `orbitdb-relay` unless told. Without `relayStart`, the app shows how to enter the
   address of a relay one runs, and the guide to running one, as before. An instance that starts
   relays lets the page connect to any host over TLS (`connect-src https:`, `src/lib/csp.js`):
   starting one talks to Aleph's API hosts and the compute node it chose. Le Space Kontakte
   starts relays; deContact and P2P-Kontakt do not.

   **The costs in money.** Aleph prices in credits. The dialog shows each figure in credits and
   beside it in US dollars and euros, for a day, for 30 days and for the credits one has, and a
   line that links to where the figures are from (`moneyOf`, `src/lib/network/relay-start.js`;
   the figures are relay-button's, `pricingSummary.money` in `@le-space/ui` from 0.13.2):

   - the price of a compute unit per hour, from Aleph's pricing settings on `api.aleph.im`;
   - 1,000,000 credits are one US dollar: Aleph's API has no field for the ratio, so it is a
     constant in relay-button, with a link to the line of Aleph's command-line tool that states it;
   - euros at the ECB's reference rate of the day, read from `api.frankfurter.dev` when the
     dialog opens. That service sees the IP address, nothing else. Without an answer the dialog
     shows dollars only and says so; nothing is guessed.

   Always with "≈": Aleph bills by the hour, and a rate moves.

2. Build it:

   ```sh
   pnpm install --frozen-lockfile
   INSTANCE=p2p-kontakt pnpm run build
   ```

   `INSTANCE` names a file in `instances/`, or the path of a JSON file elsewhere. The build
   takes its address (`VITE_SITE_URL`) and base path (`BASE_PATH`) from the file, unless
   they are set.

3. Serve `build/` at the address in the file. On Aleph, the domain needs three DNS records: a
   CNAME of the name to `ipfs.public.aleph.sh`, a CNAME of `_dnslink.<name>` to
   `_dnslink.<name>.static.public.aleph.sh`, and a TXT record `_control.<name>` with the Aleph
   account that publishes it.

   From a repository, `.github/workflows/aleph.yml` does it after the tests of every push to
   main: `instances/deploy.json` names the instances each repository serves (deContact
   P2P-Kontakt, its fork `Le-Space/kontakte` Le Space Kontakte), and the repository needs the
   secret `ALEPH_PRIVATE_KEY` of that Aleph account. Before it publishes, the workflow checks
   that the key's address is the one `_control.<name>` names (`scripts/check-aleph-control.mjs`):
   a link by another account is stored all the same, but Aleph does not serve the domain (its
   default certificate and a 404). The workflow builds each with `INSTANCE`, publishes it, links its domain, and checks that `/.well-known/webauthn` is served as
   `application/json` with exactly its related origins (`scripts/check-related-origins.mjs`).
   GitHub Pages, the daily check of the site and the README screens run in deContact's own
   repository only, so a fork runs as it is.

   A fork that serves an instance has no commits of its own: its instance file lives here, in
   `instances/`, and development happens here only (`AGENTS.md`). `.github/workflows/sync-fork.yml`
   brings the fork's main up to deContact's every hour; it needs the fork's secret
   `SYNC_TOKEN`, a fine-grained personal access token with *Contents: write* and *Workflows:
   write* on the fork. Should the fork have commits of its own after all, *Sync fork → Discard
   commits* on GitHub makes it deContact's main again.

4. Add the instance to `instances/known.json` once it is served, so that the others offer it.

The legal texts are written for an operator in Germany. Read them as your instance shows
them (Settings → Imprint, Privacy policy, Terms of use) before you serve it: you are the one
they name.

## Not yet

- The icons are deContact's (`static/icons/`, `static/favicon.svg`); replace them in your
  build for icons of your own.
- An instance whose apps should use relays of their own enters them in the app (Settings →
  Relays), as anybody can; they are not yet part of the instance's file.
