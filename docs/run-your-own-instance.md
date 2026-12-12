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

## What stays the same in every instance

The protocol names, the database names, the access controller, the relays the app finds on
Aleph and what it keeps on the device. That is why the instances understand each other: a
card sent from one arrives in the other, and a relay of one keeps the address books of the
other.

The address book on a device belongs to the address it was opened at: whoever uses two
instances on one phone has their address book in each of them, as on two devices. The
passkey can be the same, see below.

## One passkey for every instance

A passkey belongs to one domain for good. Instances share one, `passkeyDomain` in their file:
`kontakt.nicokrause.com`, P2P-Kontakt's own address, for P2P-Kontakt, Le Space Kontakte and
deContact on GitHub Pages.
The instance served at the passkey domain names the others in `relatedOrigins`, and its build
writes them to `/.well-known/webauthn` (`vite.config.js`):

```json
{ "origins": ["https://nikrause.github.io", "https://kontakte.le-space.de"] }
```

An instance whose passkey domain is served by someone else names them in
`passkeyDomainOperator`, as its privacy policy says who sees the browser's request for that
list (GitHub Pages excepted, which the policy names by itself).

Browsers that know these *Related Origin Requests* (Chrome from 128, Safari from 18) then let
every listed instance make and ask for passkeys of that domain, and the same passkey opens
the same address book at every one of them: whoever opens an invitation in another instance
than their own signs in with the passkey they have. The file must be served as
`application/json`, without a redirect. Aleph's IPFS gateway gives a file without an
extension its type by its content, so a P2P-Kontakt on Aleph serves it right (as Belege does
for the invoicing app); GitHub Pages serves it as `application/octet-stream`, which browsers
refuse, so a passkey domain cannot be on GitHub Pages. Check it once it is served:
`curl -sI https://kontakt.nicokrause.com/.well-known/webauthn` names `content-type:
application/json`. A browser that does not know them (Firefox, at the
end of 2026) makes passkeys for the instance's own address instead, and the start screen
offers "Use a passkey of …" for those (`src/lib/identity/passkey-domains.js`).

**What sharing means.** Every address in that list may ask a passkey of the domain for the
key that opens its person's vault, and so may every page served there: an address is the
whole host, so `https://nikrause.github.io` is every project page of that account, not
deContact's alone. The instances that share a passkey domain therefore stand and fall
together. A fault in one of them, or in whoever serves it, reaches the people of all of
them, and all of them depend on the passkey domain being served. Share a passkey domain
only among instances of one operator, or of operators who trust each other that far.

deContact made passkeys for `nikrause.github.io` before. Those keep working: the page's own
address always counts as a former passkey domain, and the app offers to move them to
`kontakt.nicokrause.com`.

An instance without `passkeyDomain` makes passkeys for its own address. Away from the
instance's own address (the development server, a preview) passkeys are always the page's own.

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

A phone's camera opens an invitation in the instance of whoever invited. With one passkey
for every instance (above), whoever uses another instance signs in right there with their
passkey ("Already have a … passkey? Sign in"), and gets their own address book. For a browser
that cannot use the shared passkey, the form also offers "Open in …" for each other instance
this one knows: the same invitation, at that instance's address.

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
