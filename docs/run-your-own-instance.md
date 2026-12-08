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

Two things belong to one address: a passkey works only at the address it was made at, and
the address book on a device belongs to the address it was opened at. Whoever uses two
instances has two address books, each with its own passkey.

## An invitation opened in another instance

A phone's camera opens an invitation in the instance of whoever invited. Whoever uses
another instance sees, below the form, "Already using another app of this kind?" with a
button for each instance this one knows: it opens the same invitation there. "Copy the link"
is for an app installed on the Home Screen, which a link does not open: its *Exchange → Scan a
code → Paste a copied code instead* takes the link.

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

   A company is `"kind": "company"` and adds `representative`, `register`, `registerCourt`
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

4. Add the instance to `instances/known.json` once it is served, so that the others offer it.

The legal texts are written for an operator in Germany. Read them as your instance shows
them (Settings → Imprint, Privacy policy, Terms of use) before you serve it: you are the one
they name.

## Not yet

- The icons are deContact's (`static/icons/`, `static/favicon.svg`); replace them in your
  build for icons of your own.
- An instance whose apps should use relays of their own enters them in the app (Settings →
  Relays), as anybody can; they are not yet part of the instance's file.
