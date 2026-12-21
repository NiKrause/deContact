# Self-updating business cards: plan for 0.6

[README](../README.md) · [How it works](how-it-works.md) · **Business card templates (plan)**

Status: plan, decided with Nico on 2026-11-30. Nothing here is built yet. Open questions are marked **Open**.

- [Goal](#goal)
- [Decisions](#decisions)
- [Data model](#data-model)
- [Template format](#template-format)
- [Rendering](#rendering)
- [Fonts](#fonts)
- [Transport](#transport)
- [Screens](#screens)
- [Two sides and a melody](#two-sides-and-a-melody)
- [Designs for somebody else](#designs-for-somebody-else)
- [Collections on IPFS](#collections-on-ipfs)
- [Making a template](#making-a-template)
- [Every script of the world](#every-script-of-the-world)
- [Security and the Content-Security-Policy](#security-and-the-content-security-policy)
- [The new domain](#the-new-domain)
- [Phases and the 0.6 release](#phases-and-the-06-release)
- [Tests](#tests)
- [Coordination with #183 and #184](#coordination-with-183-and-184)
- [Open questions](#open-questions)

## Goal

Everybody keeps a business card design in the app: a template whose placeholders are filled
with the fields of their deContact card. Whoever scans the code gets the data _and_ the
design, and sees the card at once, full screen. Because the design and the data stay apart,
the card a contact holds redraws itself whenever its owner changes an address, a title or a
phone number: a self-updating business card.

1. Alice shows her code: her rendered card fills the screen behind the QR code.
2. Bob scans it: Alice's card arrives with its template, and he sees it full screen.
3. The view is for looking at the card and showing it. Saving it as a vCard and sharing it
   are on the contact's details.
4. Alice works for several companies and projects: each is a business card with its own card,
   template, title, addresses and photo; she chooses which one a code gives.

## Decisions

| #   | Decision                                                                                                                                                                         |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | A tap on the QR code still copies it, as today.                                                                                                                                  |
| 2   | The card gets a **title** (job title), per business card; vCard `TITLE`.                                                                                                         |
| 3   | A business card may have **its own photo** (e.g. a company portrait); without one it shows the person's photo.                                                                   |
| 4   | **Bilingual cards**: name, title, organisation and addresses may be kept in more languages, optionally; there is always a default.                                               |
| 5   | Le Space's relays **pin the font catalogue** and keep users' **sealed own fonts**, with a quota per DID.                                                                         |
| 6   | Fonts come from the relays over bitswap, and over the relays' HTTP `/ipfs/` endpoint when bitswap does not deliver; always checked against the CID.                              |
| 7   | `'wasm-unsafe-eval'` may enter the policy, for HarfBuzz's subsetter, and only together with it.                                                                                  |
| 8   | Orientation: a card is shown in its template's format (wider than high: landscape; higher than wide: portrait). Only a template with two variants follows the device.            |
| 9   | Template format: SVG, fields bound by element id (`dc-…`), placeholder names after vCard.                                                                                        |
| 10  | The template travels inside the sealed card; no new document, no change to the access controller.                                                                                |
| 11  | Fonts are subset by the sender to exactly the characters the card shows.                                                                                                         |
| 12  | Brand packs (#152) are parked: the cleaner and the font licence check are built so they can reuse them; whether builds under another name are still needed is decided after 0.6. |

## Data model

Built in phase 1 (`card/entries.js`, `card/languages.js`, `card/business-cards.js`).

The card stays one document per contact (the access controller lets a contact write only
`contactKey(their DID)`, `packages/orbitdb-access-controller-decontact/index.js`). The card
as the owner saves it is her **default business card**, as before, with a title and other
languages added; `businessCards` holds her **other business cards**:

```js
card = {
	firstName,
	lastName,
	photo, // the person
	organization,
	title, // title is new (decision 2)
	phones,
	emails,
	addresses,
	social, // as before (#109); an address may have `alt`
	lang: 'de', // optional: the language of the values above
	alt: { ar: { firstName, lastName, organization, title } }, // optional (decision 4)
	businessCards: [
		{
			// optional: other business cards
			id,
			name: 'Le Space', // the name only the owner sees
			organization,
			title,
			photo, // optional (decision 3); else the person's
			phones,
			emails,
			addresses,
			social, // the work entries of this company
			alt: { ar: { organization, title } }
		}
	]
};
```

- **Languages.** Every field has its default value; `alt.<lang>` holds the same field in
  another language, a field missing there falls back to the default. A placeholder without a
  language takes the default; one with a language (`dc-fn@ar`) takes that language.
- **Which language a contact sees.** Nobody has to switch it on: a contact's page and the
  invitation show the card in the reader's language where the card has it, else in its
  default (`languages.js languageFor`). The reader's languages are walked in their order: a
  language chosen in the app's header, then the browser's (`navigator.languages`), so a
  reader of German and English gets an Arabic and English card in English. `de-AT` reads
  `de`; Chinese is told apart by script or region (`zh-TW` reads `zh-hant`). A card whose
  owner did not say which language the default is in (_Not set_) changes only for the
  reader's first language: any other of theirs may be the default's. The buttons of the
  whole-screen view switch by hand, and the contact's page keeps that choice while it is
  open. One's own card shows in its default; the list of contacts, a contact's details and
  the search use the default too.
- **A contact never sees `businessCards`.** The copy written into their book
  (`business-cards.js cardForContact`) is a plain card: the default card, or the one a business card
  makes of it. A business card replaces the organisation, the title (and their other languages),
  the photo if it has one, and the work entries: the phones, emails and addresses labelled
  _Work_ and the social profiles of the networks it names. The personal entries stay. Then
  the contact's circle applies. So every app version reads the copy as it reads any card,
  and nothing needed migrating: a card without `businessCards` is a default card.
- **Which card a contact gets.** Our document about a contact (`about.js`) holds the
  business card they get (`businessCard: 'le-space'`) next to their circle; without one, the one
  of their circle, else the default card. It is chosen on the contact's page (*Business card
  they get*), and our card goes into their book again at once, as that business card makes it
  (`p2p-operations.js setBusinessCard`). Our card did not change, the one they get did: the
  copy carries the time of the choice as its `updatedAt` (`businessCardAt`), so their page says
  *Changed on* with it.
- **Another business card made the main one** (*Make it the main business card*, My business
  card, `withMainBusinessCard`): who got the main card gets it from now on; the former main
  card stays as another business card. When the new main card brings its own design, the
  former one keeps its own, or the app's default by name, so whoever had it chosen sees what
  they saw before.
- **Circles** keep deciding which entries a contact sees. The title goes with the
  organisation, in every language: a circle that hides the organisation hides the title.
- **vCard.** vCard 3.0 stays (iOS, Android and Outlook read it). It cannot pair a value with
  its translation (vCard 4's `ALTID`), so a bilingual card gives one vCard per language
  (`vcard.js`, option `language`), with `TITLE`.
- **In the app** the other business cards are called _Other business cards_ (_Weitere
  Visitenkarten_): _profile_ already names a social media profile there.
- **Limits.** The existing ones (`MAX_LENGTH`, `MAX_ENTRIES`), plus: at most 5 other business
  cards, at most 3 languages besides the default, `title` at most 100 characters, a business
  card's name at most 40. Text is counted in characters as a reader sees them (phase 0).

## Template format

A template is SVG, the format every design tool exports (Figma, Framer, Inkscape,
Illustrator, Affinity, Canva). A field is bound by an element's id, which design tools take
from the layer's name: a designer names a layer `dc-fn` and exports. The file stays a
normal, viewable design with sample text in it.

```xml
<text id="dc-fn">Max Mustermann</text>
<text id="dc-title">Managing director</text>
<text id="dc-tel-work">+49 30 123456</text>
<text id="dc-adr-work">Musterstr. 1, 10115 Berlin</text>
<text id="dc-fn@ar">ماكس موسترمان</text>
<image id="dc-photo" …/>
<g id="dc-if-org">…</g>      <!-- shown only when the card has an organisation -->
```

| Id                                        | Field                                                                                                                      |
| ----------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `dc-fn`, `dc-n-given`, `dc-n-family`      | the name, whole (in the order of its language) or in parts                                                                 |
| `dc-org`, `dc-title`                      | organisation, title                                                                                                        |
| `dc-tel-<label>`, `dc-email-<label>`      | the first phone or email with that label (`work`, `mobile`, …); without a label the first one                              |
| `dc-adr-<label>`, `dc-adr-<label>-<part>` | an address, formatted after its country, or one part (`street`, `postalCode`, `city`, `countryRegion`: the country's name) |
| `dc-social-<network>`                     | a profile (`linkedin`, `github`, `website`, …)                                                                             |
| `dc-photo`                                | the business card's or the person's photo                                                                                  |
| `dc-if-<field>`                           | a group shown only when the field has a value                                                                              |
| `…@<lang>`                                | the same, in that language                                                                                                 |

The template as stored:

```js
template = {
	v: 1,
	variants: ['<svg …>', '<svg …>'], // one or two; with two, one landscape and one portrait
	fonts: [{ family, cid, subset }], // see Fonts
	size: { w: 85, h: 55, unit: 'mm' } // optional, for print
};
```

The orientation of a variant is that of its `viewBox`. A square variant fits either way.

## Rendering

Templates are rendered on the reader's device, from the card as the reader's book holds it:
Bob renders Alice's card from the copy she wrote for him, already filtered by his circle. A
placeholder for a field his copy does not have stays empty: a template cannot show more
than the circle allows.

1. **Parse and clean.** A pure-JS XML parser (no `DOMParser`: it is a Trusted Types sink)
   reads the SVG; an allowlist keeps shapes, text, gradients, clip paths, `image` with a
   WebP, PNG or JPEG `data:` URL, and `style` with `@font-face` from `data:` only. Out go
   `script`, `foreignObject`, `on*` attributes, every external URL, `use` pointing outside
   the file, animation elements (`animate`, `set`). CSS animation in the template's `style`
   stays: see [Two sides and a melody](#two-sides-and-a-melody). A template that is too large
   or too deep is refused.
2. **Fill.** Each `dc-` element gets its value; an element without a value is removed, a
   `dc-if-` group without its field too.
3. **Fit.** The text is measured (`FontFace` from the subset bytes, `OffscreenCanvas`
   `measureText`) and its font size reduced until it fits the box the template gave it.
4. **Show.** The result is a `data:image/svg+xml` URL in an `<img>`: the policy allows
   `img-src data:` already, and an SVG shown as an image runs no script and loads nothing.
   _Share_ draws it on a canvas and exports a PNG.

The renderer is one module, `src/lib/card-template/`, with no Svelte in it. Built in phase
2: `xml.js` (parser and serializer), `clean.js` (the allowlist), `fields.js` (what a
placeholder shows), `fill.js`, `render.js`, `builtins.js` and `builtin/*.svg`.

- **Boxes.** A text fits into `data-dc-width`, else into what lies between its anchor and
  the template's edges; it gets smaller down to half its size, then is cut with "…".
- **No gaps.** In a group `data-dc-stack`, the texts that are left take the group's lines in
  their order: a card without a phone has no gap where the phone would be.
- **Right to left.** A value in Arabic, Hebrew and the like is set with `direction="rtl"` at
  the right edge of its box; a centred text stays centred.
- **Name order.** `dc-fn` puts the family name first in Chinese, Japanese, Korean,
  Hungarian and Vietnamese, without a space in CJK script.
- **The design goes to every contact**, whatever their circle: a template holds no personal
  data and is filled only with what the circle shows. A business card without a design of
  its own uses the default card's.
- **The app's own templates:** _Classic_ (landscape), _Bold_ (landscape and portrait: turns
  with the phone) and _Minimal_ (portrait), in the system's fonts until phase 5; and seven for
  Christmas, one for a region each (portrait, see
  [Two sides and a melody](#two-sides-and-a-melody)). A card names
  one by its id (`{ v: 1, builtin: 'bold' }`); an app that does not know the id shows
  _Classic_.

## Fonts

**Subset by the sender.** Only the owner's own values are ever filled into her template,
so her app subsets each font to exactly the characters her card shows (all business cards and
languages a contact gets, and the fixed text of the template). The subset travels in the
card; the reader never needs anything else.

Measured in Chromium (2026-11-30), one line of name, street and city per script, subset to
its characters, as WOFF2:

| Script             | Characters | Subset                       |
| ------------------ | ---------- | ---------------------------- |
| Devanagari (Hindi) | 19         | 15 KB                        |
| Arabic             | 16         | 10 KB                        |
| Hebrew             | 17         | 4.7 KB                       |
| Thai               | 23         | 5.7 KB                       |
| Georgian           | 19         | 5.2 KB                       |
| Armenian           | 15         | 4.6 KB                       |
| Cyrillic           | 21         | 5.2 KB                       |
| Greek              | 20         | 5.4 KB                       |
| Chinese            | 18         | 3.3 KB (from a 16.8 MB font) |

Rendered as an `<img>` under the app's policy, every subset drew pixel for pixel what the
full font drew: conjuncts (क्ष, श्री), Arabic joining, Thai stacked marks and right-to-left
text survive. Safari and Firefox are still to be checked.

**Built in phase 5** (`src/lib/fonts/`):

- **Subsetter.** HarfBuzz's `hb-subset` (harfbuzzjs 1.6.4, WebAssembly), because it keeps the
  OpenType layout tables (GSUB, GPOS) complex scripts need; pure-JS subsetters drop them. It
  runs in a Web Worker (`subset.worker.js`), started with the first font, from the app's own
  host; the service worker leaves its 0.7 MB out of the precache. The page allows
  `'wasm-unsafe-eval'` for it, and the worker's address goes through a Trusted Types policy
  of its own, `decontact-font-worker`, which lets that one file through (`src/lib/csp.js`).
  Cut again with HarfBuzz in Chromium, the same lines as above drew pixel for pixel what the
  full font drew; its output is TTF or OTF, about twice the WOFF2 sizes above (Devanagari
  31 KB, Arabic 19 KB, the others 7–9 KB, a Latin card line in Inter 14 KB).
- **Own fonts.** A TTF or OTF file is added in the form's design (`DesignPicker.svelte`) once
  its owner says that its licence allows embedding it; WOFF and WOFF2 are compressed, which
  HarfBuzz does not undo, so the form asks for the TTF or OTF file. The whole font stays on
  the device that added it (`store.js`, IndexedDB, under the SHA-256 of its bytes).
- **The cut.** Chosen, a font is cut at once to the characters the card shows, so that the
  previews show it; saved, it is cut again for the whole card, all its business cards and
  languages included (`characters.js`, `embed.js`), and embedded as `data:font/otf` or
  `data:font/ttf` in the template (`card/template.js` `fonts`). On another device of the
  owner the last cut stays until the font is added there too. A contact gets the cut, never
  where the whole font lies (`source`).
- **Showing it.** The renderer writes an `@font-face` for each font from checked values only
  (a family of letters, digits, spaces and dashes; an embedded TTF or OTF) and, on the app's
  own templates, puts the font first. The same bytes go into the page as a `FontFace`, so that
  fitting measures with the font the card shows (`document-fonts.js`). In the page the font
  has a name of its own (`deContact card font: <family>`), which only the measuring asks
  for: a card's font never stands in for a font of the app or of the system.
- **Limits.** At most two fonts per template, their cuts at most 96 KB together.
- **Characters a font lacks** show in the reader's system font, as any SVG text does: a
  phone draws Arabic, Devanagari, Thai or Chinese with its own fonts.

**Later, with the relays:**

- **The catalogue.** The free Noto family (OFL) covers practically every script. The app
  would carry only a list _script → family → CID_ (a few KB). A full font is fetched only by
  someone who composes a card in that script: from the local blockstore, then over bitswap
  from the relays, which pin the catalogue, then over a relay's `/ipfs/<cid>` HTTP endpoint;
  always checked against the CID. Fonts are UnixFS files in blocks of 256 KiB (bitswap
  refuses messages above 4 MiB); Helia gets the `raw` and `dag-pb` codecs for them. Needs the
  relays (orbitdb-relay) to pin it.
- **Fallback per script.** A template designed with a Latin font gets, for a field in
  another script, the cut of the matching Noto font after its own, for a look of one piece.
- **Own fonts on every device.** The whole font sealed to its owner (`encryption/sealing.js`)
  and stored as blocks, its CID and key in her own book, so her other devices fetch it over
  bitswap; the relays keep those blocks within a quota per DID. A font is never put into the
  blockstore unsealed: bitswap gives a block to anyone who asks for its CID, which would hand
  out a licensed font.

## Transport

The template is a field of the card, inside its sealed part. Nothing new is in the clear,
the access controller and the relays stay as they are, the card reaches a contact who is
offline through the relay, and whoever opens an invitation link gets the template with the
card. A card with a photo, a business card photo and a template stays below about 200 KB sealed,
far from the 4 MiB libp2p accepts. Each change of the card writes the template again into
every book it goes to, like the photo today; the limits keep that small.

## Screens

**Alice: Show my code** (built in phase 4, `QRCodeModal.svelte`). Her business card fills
the stage behind the code, as whoever scans it will see it: with the business card and the
circle chosen for the code. The code stays on its white tile in front, at the size it had, so
that it scans as well as before. A tap on the code copies it, as today (decision 1). With
other business cards, the one whoever opens it gets was chosen in the dialog (_Business card
for this code_; since then on the start screen, with the circle, see
[how it works](how-it-works.md#what-a-card-holds));
like the circle, the choice stays on this device, with the token, not in the link
(`contact-messages.js`), and is kept for them when they open it
(`p2p-operations.js businessCardForNewContact`). On a phone the dialog fills the screen already;
the options stay below the code.

**Bob: the card, full screen** (`CardViewer.svelte`, built in phase 3), right after the
invitation and from a contact's page.

- **By itself after the invitation**: Alice's card opens on the whole screen as it arrives,
  unless Bob has typed into his form already (a focus alone does not count: on a phone
  without deContact the inviter is asked only once the form has the focus, #97). Closed, it
  stays on the form as a picture, a tap away. On a contact's page the card is a tap away.
- **Orientation** (decision 8, `builtins.js viewOf`): one variant is shown in its own format,
  whatever way the phone is held. Where the browser can (Android, Chrome in full screen),
  `screen.orientation.lock()` holds it; elsewhere (iPhone) the whole view, its buttons
  included, is turned 90° in CSS, so the card fills the screen and Bob turns his phone. With
  two variants the view follows the device.
- **Nothing but the card.** The view has the card, a close button (Escape closes too) and
  what the card itself brings: a button for each of its languages, by its code (_DE_, _EN_;
  a contact's card starts in the reader's, see _Which language a contact sees_),
  and for a design with two sides and a melody the buttons to turn it over and to play it.
  On the invitation, who sent the card and the ways on come in under it (_Send my contact
  details back_, _Save to my contacts_, _What is this?_); the card keeps the room above them. A
  sheet that a tap brought up from below, with _Share_ and the vCard, was there at first:
  whoever looks at a card, or turns it over, wants neither, and it came up in the way.
- **Sharing and the vCard are on the details** (`VCardButton.svelte`), of a contact and of
  one's own card: _Export as vCard_, and _Share as picture and vCard_ (Web Share with a PNG
  of the card and the vCard; where a browser cannot share files, the picture is
  downloaded).
- **Which business card a contact gets** is chosen on their page (`ContactBusinessCard.svelte`),
  next to their circle; the card is written into their book again at once. A contact removed
  who keeps our card keeps it too (`about.js circleOnly`).

**Alice: My card → Design.** Per business card: a template from the app's own (three to five), an
imported SVG, or one made from a photo (later, see below). A live preview with her own
data in both orientations and every language warns when a text does not fit.

The tab is short (#324 step 3, `DesignPicker.svelte`):

- **Tiles.** The app's designs of all year first (Classic, Bold, Minimal), then "My designs"
  (#321). The Christmas designs are tiles in their season only, from the 1st to the 26th of
  December every year (`card-template/seasons.js`). Out of it they are in the app's Christmas
  collection, which *More designs* opens, right under the tiles. A card whose design is one of
  them keeps its tile; so does the one the card had when the form opened, so that a tile does
  not go away under the finger.
- **Import in sight.** *Import your own designs (SVG)* and the links to designs and the guide
  stand under the tiles, not folded.
- **What each text shows** is open when a text of the design shows nothing of the card, so
  that it can be given a field; when every text was recognised it is folded.
- **Font, sound and film** are folded until the card has one of them.

A build for the end-to-end tests can be given another day (`decontact.e2e.today` in
localStorage), so that the Christmas tests run all year; a production build has no such key
(`scripts/test-hooks.js`).

## Two sides and a melody

A sample, built in December 2026: the design **Christmas pyramid**
(`builtin/christmas-pyramid.svg`, `christmas-pyramid-cover.svg`), a Weihnachtspyramide from
the Erzgebirge. Its wheel, its plates with their figures and its candles move, the card has
a cover with a greeting, and a music box plays "O du fröhliche".

The designs built this way, each a card, a cover and a melody, portrait:

| Design (`builtin/…`)                               | The picture                                                                                                                                                                  | What moves                                                                                                | The cover says                                    | The melody                                                             |
| -------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- | ------------------------------------------------- | ---------------------------------------------------------------------- |
| **Christmas pyramid** (`christmas-pyramid`)        | a Weihnachtspyramide from the Erzgebirge                                                                                                                                     | the wheel, the plates with their figures, the candles, stars, snow                                        | "Frohe Weihnachten und Glück auf im neuen Jahr!"  | "O du fröhliche" (the hymn "O sanctissima", in print since 1792)       |
| **Christmas nativity scene** (`christmas-nativity`) | a carved crib from Bavaria: the stable under snow with Mary, Joseph and the child, ox and donkey, a shepherd in his hat with his sheep, a village church with an onion dome, the Alps | the star of Bethlehem and its light, the lantern, the angel over the roof, the donkey's ears, the sheep grazing, stars, snow | "Gesegnete Weihnachten und a guads neis Jahr!"    | "Ihr Kinderlein, kommet" (J. A. P. Schulz, 1794; he died in 1800)      |
| **Christmas robin** (`christmas-robin`) | England: a robin on a branch of holly under the moon, a village with its spire under snow | the robin's head, eye and tail, its hop, the branch, the windows, stars, snow | "Merry Christmas and a Happy New Year!" | "The First Nowell" (traditional, in print since 1823) |
| **Christmas pipers** (`christmas-pipers`) | Italy: two zampognari, the shepherds who come down from the mountains to play, before a town on its hill | the pipers, the bag of the zampogna, the notes they play, the star, the windows, stars, snow | "Buon Natale e felice anno nuovo!" | "Tu scendi dalle stelle" (Alfonso Maria de' Liguori, 1754; he died in 1787) |
| **Christmas santons** (`christmas-santons`) | France: santons, the painted clay figures of a crib in Provence (the ravi, a woman of Arles, the tambourinaire, a shepherd), a windmill, a farmhouse | the sails of the mill, the ravi's arms, the drummer's hand, the sheep, the star, the windows, stars, a little snow | "Joyeux Noël et bonne année !" | "Les anges dans nos campagnes" (traditional, in print since 1842) |
| **Three Kings** (`christmas-kings`) | Spain, where the kings bring the presents on 6 January: three kings on camels over the dunes, the star over a town, palms | the camels' steps, the star and its light, the palms, the windows, stars; no snow | "¡Feliz Navidad y felices Reyes!" | "El cant dels ocells" (traditional, Catalonia; older than 1705) |
| **Koliada** (`christmas-koliada`) | the Russian Orthodox Christmas: a wooden church with golden domes and the cross of three bars, birches, singers in sheepskin with a star on a pole | the star turning on its pole, the singers, their notes, the windows, stars, snow | "С Рождеством Христовым! и с Новым годом!" (Russian) | the "Dance of the Sugar Plum Fairy" from "The Nutcracker" (Tchaikovsky, 1892; he died in 1893) |

A design for a region is made of what the region puts up at Christmas, greets in its own
words on the cover, and plays a carol from there whose tune is free.

**A template that moves.** By CSS alone: `@keyframes` in the template's `style`, which the
cleaner has always let through, and which a browser runs in an SVG shown as an image. No
script, no SMIL (`animate` goes), nothing loaded.

- Every moving part stands where its attributes put it: an animation only overrides them
  (`transform`, `opacity`). So the template is a whole picture without motion too.
- **Still** (`render.js withoutMotion`, the option `still`): the app adds
  `*{animation:none!important}` to the picture. For the small pictures (lists, the design
  picker), for the PNG that _Share_ exports, and where the system asks for less motion:
  `prefers-reduced-motion` does not reach an SVG shown as an image (tried in Chromium), so
  the app reads it (`render.js lessMotion`) and says it to the picture.
- Checked in Chromium only so far. **Open**: Safari and Firefox on real phones; how much
  battery a card that moves all the time takes on the start screen.
- A template of the owner's own may move the same way. Nothing can flash at a reader who
  asked for less motion; whether a reader should be able to switch motion off for one
  contact is **open**.

**A cover** (`builtins.js EXTRAS`, `coverOf`, `renderCover`): the other side of the card, an
SVG in the same format, filled with the same card (the sample: the greeting, the name and
the organisation of who sends it). On the whole screen (`CardViewer.svelte`) the cover is
up first. A tap turns the card over (800 ms around its upright axis; with _reduce motion_
one side fades into the other), and a tap turns it back, as often as one likes. A round
button does the same: it is the control for a keyboard and a screen reader, the tap its
shortcut for a finger. In an invitation the line under the card says
_Tap the card to turn it over_. Everywhere else (My card, a contact's page, lists) the side
with the card shows; a tap on one's own card on My card now opens the whole screen too, so
that one sees one's cover without a second phone.

**A melody** (`music-box.js`): a list of notes, `{ v: 1, bpm, notes: 'G4:2 A4:2 …', transpose }`,
which the app plays with Web Audio as a music box would: a sine for each note with a short
high ring, falling silent by itself. No sound file: nothing to decode, no `media-src` in the
policy, no recording whose rights would have to be cleared, a few hundred bytes. The tune
itself must be free (`builtin/melodies.js` says why each is). A round button with a note
plays it once and stops it; it never starts by itself, which no browser would allow and
nobody in a meeting would want. Sound and video inside the SVG are not possible: an SVG
shown as an image plays neither, and `foreignObject` goes.

**Only the app's own templates** have a cover or a melody: a card names its template by id
(`{ v: 1, builtin: 'christmas-pyramid' }`), so nothing new travels, and an app that does
not know the id shows its default, without either. **Open**: a cover and a melody for a
design of one's own (two more fields of `template`, the cover cleaned like a variant, the
melody read by `scheduleOf` and nothing else), the greeting as a text of the owner's, and
more designs: other regions were sketched with Nico on 2026-12-03 (Bavaria, Spain, France,
Italy, England, the Orthodox Christmas). All six are built (the table above). Neither the
cover nor the greeting follows the language of the app or the card yet: each design greets
in the language of its region, and the Orthodox one in Russian (decided with Nico on
2026-12-05; other languages, Ukrainian, Serbian, Greek, Georgian, are for whoever wants
them). Every melody but the pyramid's was checked against a score: Wikipedia's for the nativity
scene, the pipers, the santons and the Three Kings, a print of 1879 for the robin, and a
piano arrangement in print (not the orchestral score) for the koliada. Every design is in
the app's bundle, about 35 KB of SVG each before compression; loading them only when a card
names one is **open** too.

### Sound, video and links: what a design may bring from outside

Asked by Nico on 2026-12-05. What holds today, and what could be built.

**Today: nothing from outside, and no sound or video file.**

- A design is shown as an image (`<img>` with the SVG as a `data:` URL). A browser loads
  nothing for such an image and plays nothing in it: no `<audio>`, no `<video>`, no
  `foreignObject`, no script. A link in it (`<a href>`) cannot be tapped.
- The cleaner (`clean.js`) takes every reference to outside out on import anyway: an `href`
  stays only to a fragment of the same file (`#logo`) or, on an `image`, to an embedded
  bitmap; `url()` only to a `data:` URL. `https:`, `ipfs:` and everything else go.
- The page's policy (`src/lib/csp.js`) has no `media-src`: the app itself can play no sound
  or video file either, from anywhere. The melody is notes, played with Web Audio.
- So an MP3 or MP4 cannot be part of a design now, neither embedded (a card is small: a
  template at most 128 KB a format) nor linked.

**Built in December 2026 ([#236](https://github.com/NiKrause/deContact/issues/236)): media by
IPFS address only, never by a web address.** `card/media.js`, `network/media-blocks.js`,
`CardViewer.svelte`, the form in `DesignPicker.svelte`; the rules it follows:

- **Named by CID, in the template, beside the SVG**: a field such as
  `template.media: [{ cid, type, size, role }]` (`role`: the sound of the card, a film on its
  other side), never inside the SVG, which stays an image that loads nothing. An `http(s):`
  address is refused: it would tell a server who looks at whose card and when, and what it
  serves could change after the card was given. A CID names the bytes themselves.
- **Fetched by the app's own Helia over bitswap**, from the owner's devices and the relays
  that pin it; **no HTTP gateway**, so no third host learns of it. Every block is checked
  against its CID as it arrives. (Fonts are planned the same way, decisions 5 and 6, with
  the relays' own `/ipfs/` endpoint as a fallback; for media that fallback is left out.)
- **Played by the app, outside the picture**: the bytes become a `blob:` URL for an
  `<audio>` or `<video>` element of the viewer, next to the turn and melody buttons. The
  policy would gain `media-src blob:` and nothing else.
- **Never run, only played.** A sound or a film is no program: an `<audio>` or `<video>`
  element decodes it and runs nothing of it. The danger is another file under the CID, an
  HTML page or an SVG: opened as a page it would run its script as the app and could read
  what the app reads, its keys included. So three rules, each enough by itself:
  1. the bytes are only ever the source of an `<audio>` or `<video>` element, never opened
     in a frame, a new tab, a link or a download the app starts;
  2. the app sets the type of the `blob:`, from its short list, and refuses a file whose
     first bytes are not of that type; neither the card nor the file chooses it;
  3. the policy allows `blob:` for media alone: no script, frame, object or worker from a
     `blob:`, as today.
  What is left is a fault in the browser's own decoder, which every page with a film
  shares, inside the browser's sandbox; the size limit and the tap keep it small.
- **No links to tap** in a design, now or then: a link is how somebody is led to a page that
  only looks like the right one.
- **Only after a tap**, never by itself, like the melody; and only fetched after a tap, so
  that looking at a card costs no data.
- **Limits**: a size the reader is told before the fetch (for example 2 MB of sound, 10 MB
  of film), the types a browser plays (`audio/mpeg`, `audio/ogg`, `audio/mp4`, `video/mp4`,
  `video/webm`), one of each a card.
- **Who keeps it**: the owner's app adds the file to its blockstore, and the relays that keep
  the owner's book pin it (below, *The relays*). Without a relay that has it, the media plays
  only while a device of the owner is online: the card says so instead of waiting.

How it is built:

- **The form** (`DesignPicker.svelte`, folded under *Font, sound and film*): *Add a sound*
  and *Add a film*, for any design, the app's own or one's own. The file is read only up to
  the limit, its type taken from its first bytes (`typeFor`; never from its name or what the
  browser says), and refused when it is no sound or film the app plays. It goes into this
  device's Helia blockstore (`keepMedium`), and onto the template as `{ cid, type, size, role }`.
  A new design chosen keeps the sound and the film, like the font.
- **As IPFS keeps a file** (`mediaBlocks`): raw leaves of 256 KB, under one dag-pb node with
  UnixFS's sizes when there is more than one; CIDv1, SHA-256. The same CID as
  `ipfs add --cid-version=1 --raw-leaves` for a file of this size (checked against
  `ipfs-unixfs-importer`), so a relay or an IPFS node of the owner's can pin the file by it.
- **Checked** (`templateOf` → `mediaOf`): a CIDv1 of raw or dag-pb with SHA-256, a type of the
  role's list, a size within its limit, one sound and one film. A web address, an `ipfs:` or
  gateway URL, a CIDv0, another codec: no medium.
- **The viewer** (`CardViewer.svelte`): a button for each beside the turn and melody buttons,
  with the size in words. A tap fetches the file (`fetchMedium`): every block by its CID, in
  tries of 8 seconds (a peer answers a second want of a block only once the first was given
  up, as `relay-heads.js` explains), never more than the card says (the root's UnixFS size is
  checked before a leaf is asked for), then the first bytes against the card's type. The bytes
  become a `blob:` of that type for an `<audio>`, or for a `<video>` over the card, whose
  controls offer no download, no picture-in-picture and no casting, and which has no context
  menu. Not found, or refused, the viewer says which.
- **A design set** (#215) carries no media: `design-set.js` builds the template afresh, without
  it. Whether it should is open.
- **Fetching without a lookup service**: the app's Helia is built without one (`createHeliaLight`,
  no DHT, no delegated routing, no gateway), so bitswap asks only the peers it is connected
  to: the relays, and the owner's device where the two are connected (a contact's device
  usually is, through a relay or WebRTC). A relay that holds the file serves it; one that does
  not cannot look for it either.
- **The relays** (orbitdb-relay 0.11, not changed; decided with Nico, 2026-12-08): a relay
  already pins the CIDs it finds in the records of the books it keeps, among them a record's
  `mediaIds`, and serves them over bitswap and its own `/ipfs/`. A card is sealed, so the app
  writes the CIDs of its sound and film once more in the clear beside the seal, as `mediaIds`
  (`encryption/cards.js mediaIdsOf`: the card's design and each business card's, each CID
  once, only what `mediaOf` takes). Nothing else of them is in the clear, no type, size or
  design, and the app never reads `mediaIds`: it plays what the sealed template names. What
  this gives away: whoever keeps the book, a relay or a backup, sees which files belong to
  the card and can fetch them; the files are public in effect anyway. `tests/CardMedia.spec.js`
  shows the relay of the suite pinning a film of three blocks whole, and Bob playing it while
  Alice's app is gone.
- **What the relays still lack**: a limit. orbitdb-relay pins whatever a record names, of any
  size; a writer could name a huge file. A relay with `RELAY_OWNER_DIDS` keeps only the books
  of its owners' circle, which bounds who can. A quota per DID and a size limit (for example
  2 MB of sound and 10 MB of film a card) belong in orbitdb-relay.
- **What it gives away**: a public CID is given to anyone who asks for it, so the file is
  public in effect (unlike the card, which is sealed), and peers that serve it see who
  fetches. A file only for one's contacts would have to be sealed like own fonts.
- **Rights and content** are the owner's: the app can check a size and a type, not a
  licence. A design in this repository brings no media.

**Open**: for which release; the quota on the relays (orbitdb-relay); sealed media for
contacts only; whether a design set (below) may carry media.

## Designs for somebody else

Built in December 2026 ([#215](https://github.com/NiKrause/deContact/issues/215),
`card/design-set.js`, `network/link-mail.js`). Somebody makes designs for somebody else: a
friend, a designer for a client. Nobody but the owner writes a card, so the maker cannot put
them there. A **design set** hands them over: one link, each design shown with the
receiver's own card, and a tap to take one.

*The word.* The app calls every bundle of designs a **collection** (*Sammlung*), whether it
goes to one contact, by a link, or to everybody ([#324](https://github.com/NiKrause/deContact/issues/324));
the share dialog's question *For* tells them apart. "Design set" stays the name of the private
kind in the code (`design-set.js`) and in this guide.

- **The maker** has the designs on business cards of his own, each text bound and looked at
  with his own details. *Share designs* on the page *Designs*: which designs go along, a name
  for the collection and for each design, and a link, `<app>#/designs?k=<key>`.
- **The app's own designs, recommended** (built in December 2026): under his own designs the
  dialog lists the app's, the Christmas ones first, none ticked; without a design of his own it says so and opens
  that list. One of them goes by its id alone (`{ v: 1, builtin: 'christmas-robin' }`,
  `design-set.js builtinDesigns`): every app has it, and an app that does not know the id (an
  older one) leaves that design out. Taken, the receiver's card names the app's design, with
  its cover and melody. At most `MAX_SET_DESIGNS` designs, his own and the app's together.
- **What travels** is the template alone (`{ name, template }`), never the maker's card: a
  design carries no personal data. One mail per design goes into the mailbox of the link
  ([how it works](how-it-works.md#while-alices-phone-is-off-the-links-mailbox)), signed by the
  maker and sealed to the link's key, so the relay and anybody without the link read
  nothing. The dialog says once a relay holds them: from then on the link works while the
  maker's device is off.
- **Fonts** (`template.fonts`) are cut for a set to Latin letters with their extensions,
  digits and punctuation instead of the letters of the maker's card (`fonts/embed.js`
  `templateForSet`): the receiver's name is not his. Where that is more than a card may
  carry, to less; then the maker's own cut goes along and the dialog says so. Where the whole
  font lies on his devices (`source`) never goes along. The maker is told that the fonts'
  licence has to allow it.
- **The receiver** opens the link in her app (a new address book: the passkey and her card
  first; My business card then says that designs wait). Each design is shown as her card
  would be with it, and one button: *Use this design* (#324 step 4). Where it goes is asked
  after the tap, in a dialog that shows her card as it would be there. She takes it as **a new
  business card** (first while there is room), its name filled in and hers to change: like her
  main card, in this design (its organisation, title and work entries are copied, as a
  business card replaces those; a business card puts its work entries first). Or she uses it
  **for a business card she has**, the main one included. Or nothing: closing the page takes
  nothing, and looking tells nobody.
- **Asked at once** (`DesignChoices.svelte`). A new business card changes nothing anybody gets,
  and nothing on the screen said so: the app asks right after she takes the design. *Make it
  my main card*: everybody who gets her main card, and has no other chosen for them, gets it.
  *Only for …*, when the maker is a contact of hers: it is chosen for the maker alone, and goes
  into the maker's book at once. *Keep it as another card*: chosen later on a contact's page.
  It is never made the main card without asking, even where the main card has no design of
  its own: that changes what most of her contacts get.
- **Checked as it is read** (`designOf`, `setOf`): a template of the owner's-own form only,
  every variant cleaned again, names cut, at most six designs. The set is of whoever left the
  first design in the mailbox; what anybody else wrote there is no part of it. A contact is
  named as the maker; anybody else is "somebody who has this link".
- **Limits.** A design with its fonts has to fit a mail (400 KB sealed); one that does not is
  refused before anything is written. Nothing is deleted from a relay yet, so the link stays
  good. A design changed later does not reach those who took it. A cover and a melody are the
  app's own templates' only, so a set has neither.

**To a contact, without a link** (`card/design-offer.js`). Where the receiver is a contact,
there is no link to pass on. In the dialog *For* lists the contacts our card goes to, beside
*Anybody with the link*; a contact's page has *Send designs*, with that contact chosen.
Without a design of our own the dialog says what is missing, and *To the design of my card*
opens the form of our card on *Design* (`operations.js editMyDesign`).

- **How it reaches them.** The set goes into the mailbox of a new link, as above. The key of
  that link goes with our card: the copy of our card in their book carries
  `designs: { k, name, count, at }`. Their book is sealed to them, the relays keep it and all
  their devices replicate it, so the offer arrives while either app is closed, on each of
  their devices, and a relay reads neither the offer nor the designs. No new kind of message:
  an app from before this leaves the field alone and shows nothing.
- **What we offered whom** is in our document about them (`about.js withOffer`), so every
  later write of our card into their book carries it again, from any of our devices. Their
  page says *You made business card designs for this contact*, with *Take them back*: our card
  there says nothing of them any more. What they took before stays theirs.
- **The receiver** is told once, when the offer arrives while the app is open. *My business
  card* has a line, *… made business card designs for you*, that leads to them, until they
  were looked at; which set was looked at is in her document about the maker
  (`withOfferSeen`), so the line goes on all her devices. The maker's page keeps its line,
  with the name of the set. The designs open like a link's: with her own card, to take or
  not. The maker is not told whether she looked or took one.
- **Checked as it is read** (`offerOf`): the key of a link's form, the name cut, the rest put
  right. One offer per contact: a new one replaces the one before.

## Collections on IPFS

Built in December 2026, steps 1 and 2 of
[#240](https://github.com/NiKrause/deContact/issues/240) (`card/design-collection.js`,
`network/design-blocks.js`, `card-template/collections.js`, `DesignCollection.svelte`).
Business card designs as a **collection on IPFS**: a collection has a name, a description
and a CID; it names designs, each with its own CID. Whoever has the CID sees each design
filled with their own card and takes one. Unlike a design set (above) a collection is
public in effect and needs no relay mailbox: anybody who has the CID can fetch it.

**The format.** One block per file: UTF-8 JSON, a CIDv1 with the `json` codec and SHA-256.
A file added as a single raw block (`raw` codec) is read the same way; a UnixFS file of
several blocks, another codec or another hash is refused, so each file is checked against
its CID as a whole.

```js
// a design
{ v: 1, kind: 'design', name, description,
  variants: ['<svg …>'],            // one or two formats, as a template of one's own
  cover?: ['<svg …>'],              // the other side, as many formats as the card
  melody?: { v: 1, bpm, notes, transpose },   // read by music-box.js scheduleOf, nothing else
  fonts?: [{ family, data }] }      // as a template's (card/template.js fontsOf)

// a collection
{ v: 1, kind: 'collection', name, description,
  designs: [{ cid, name, description, size }] }   // size: the design file's bytes
```

- **Limits**: a design file at most 1 MiB, each SVG at most 128 KB as an import; a
  collection file at most 64 KB and 50 designs; a name as a business card's, a collection's
  as a set's, a description 280 characters. A design whose `size` says more than 1 MiB is not
  fetched at all; one larger when it arrives is refused.
- **Checked as it is read** (`collectionDesignOf`, `collectionOf`): every SVG cleaned as an
  import is (`clean.js`, `import.js`), the melody through `scheduleOf`, names and
  descriptions cut and shown as text only. A design the cleaner changes is shown as cleaned;
  one too large or one that is no design is refused, and the page says which and why. Each
  design's CID once; nothing unknown is kept. Nothing of a collection is ever run.
- **A revised collection is a new one**: a CID never changes.

**Where the blocks come from.** The app's Helia (`p2p-operations.js startNetwork`) has no
DHT, no delegated routing and no HTTP gateway: it is built with `createHeliaLight`,
`withLibp2pLight` and bitswap alone. So there is **no lookup**: bitswap sends a want to every
peer the app is connected to, the relays and the browsers it found through pubsub peer
discovery on them (and dialled, `peer-connectivity.js`), and takes the block from whoever
has it. Helia checks each block against its CID, and `readBlock` again. A block that does
not come is asked for again in tries of 8 s, each given up so that the next is a new want
(a peer does not answer a second want of a block it sent once, `relay-heads.js`).

- **The maker's devices** hand out a collection while they are online: publishing puts its
  files into the blockstore, and bitswap serves them.
- **Everybody who looked at it** holds the blocks too (Helia keeps what it fetched) and hands
  them out while online.
- **The relays** keep the collections their maker's card names (below, *Pinning on the
  relays*), and answer bitswap for them from their own blockstore.
- **The app's own collection**: `card-template/collections.js` makes the Christmas
  collection from the seven Christmas designs in the bundle, with their covers and melodies.
  Every app makes the same bytes, puts them into its blockstore at start and so serves them;
  `CHRISTMAS_COLLECTION` is its CID, and a unit test says that the bundle still makes it. A
  changed design changes the CID, and the constant with it.

**In the app.** The page *Designs* (`#/collection`, [#324](https://github.com/NiKrause/deContact/issues/324)) is the last entry of the form's *Design* tab, *All designs: discover, share your own*; My business card offers *Edit* alone. The page has no navigation of its own: *Back to my business card* leads to the form again, with what it held. It has three parts: *Discover* (the app's own collections, those opened lately, and a collection opened by its link), *Your designs* (the collections one published, and *Import a design*), and *Share and publish*. *Discover* says that a link to a collection opens when it is pasted anywhere on the page but into a field, and folds under *Details* a field for a CID
or a link (`<app>#/collection?cid=<cid>`; an `ipfs://` address or a path with `/ipfs/<cid>`
works too, only the CID is taken from it, nothing is fetched from a host it names), with the
note that no web server is asked. A link opens the collection directly. On a collection's
page the link to pass it on is shown, and its CID is folded under *Details*. The view is the one of
a design set (`DesignChoices.svelte`, shared): each design with one's own card, taken as a
new business card or for one one has. Taken, a design is **a design of one's own, inside the
card**, as an imported one: its card's variants and fonts, **without cover and melody** for
now. It goes into *My designs* too (below), and the card names its entry. Below the designs the link and the CID, to pass on.
Under *Share and publish* the page says how a collection of one's own comes about, in three steps
(*Import your own designs* in the form's *Design* tab, several at once, into *My designs* and none of them on a business card; then *Share designs*;
*Everybody: a public collection*; the link to pass on by messenger or email), that a
published one cannot be
taken back or changed, and offers *Share designs*, which asks for whom (one person, anybody with the link, or everybody); *Import a design* (the form of one's card on *Design*) is under *Your designs*.

**Two lists, so that no CID has to be kept elsewhere.** Without a CID the page lists, above
the app's own collections:

- **Your published collections**: the ones our card names (`card/published-collections.js`,
  below), by the name they were published with (none for one published before the name was
  kept: then a short CID), and the day.
- **Opened lately** (`card/opened-collections.js`): a collection found is kept on our own card
  as `openedCollections: [{ cid, name, at }]`, sealed like the rest of it, the latest first,
  each once, at most 10; the same collection opened again within an hour is not written again.
  Not the app's own collections (listed anyway), not one of our published ones. Each entry can
  be taken off the list. On our card, so it shows on each of our devices, as the card syncs.
  **For us alone**: `cardForContact` leaves it out of the card every contact gets (their book,
  a QR code, a sent card), saving it writes our own book only (`rememberOpenedCollection`,
  not `saveOwnCard`, so nothing goes into our contacts' books), it does not change the card's
  `updatedAt` (`updated.js`), and the relays pin nothing for it.

**Publishing.** *Share designs* has a third choice under *For*: *Everybody: a public
collection*. The chosen designs (one's own, their fonts cut as for a set, and the app's own
with their cover and melody) become a collection in one's blockstore; the dialog gives the
link and the CID, and says that one's devices hand it out while they are online, and that
the relays keep it too. A collection cannot be taken back.

**My designs** ([#321](https://github.com/NiKrause/deContact/issues/321), `card/my-designs.js`). Every design of one's own is kept in the address book, apart from the business cards that use it. Before, a card had room for one design of its own: a second import replaced the first, and choosing one of the app's designs and saving lost it for good.

- **Where**: each design is a document of its own in one's own book, `{ _id: 'design:<16 random bytes>', name, template, addedAt, changedAt? }`, sealed to its owner like every document there (`encryption/cards.js`). One's other devices replicate the book, so a design imported on one reaches the others. The key says nothing of the design; whoever keeps the book (a relay, a contact's backup) sees that such documents exist and how big they are. The relays pin a design's sound and film, as they do a card's (`mediaIdsOf` reads `template`).
- **In the form**: each entry is a tile after the app's designs, named after its file. *Import your own designs (SVG)* takes several files at once and **does not change the card's design**; a note says how many came in, how many were there already, which file was no design, and to tap one to use it. Choosing a tile puts the design on the card; the card's font, sound and film stay unless the design brings its own.
- **A card uses a design by carrying a copy** (a contact gets the copy), with `template.design` naming the entry it came from (`template.js`). A change made on the card in the form (a text given a field, the other format, a font) reaches that entry when the form saves the card, from what that save changed only, so two business cards that use one design differently do not hand it back and forth (`designChangedOn`, `myDesignsAfterSave`). `cardForContact` leaves `design` out, and so does a set or a collection.
- **Removing** (*Remove from “My designs”*) asks first: the design goes from every device, and a business card that uses it keeps its copy until another design is chosen.
- **Every way ends here**: an import in the form, a design taken from a set or a collection (`takeDesign`), and, once per device and identity, the designs of one's own a card had from before (`takeOverOf`, `settleMyDesigns` in `p2p-operations.js`). The same drawing twice is one entry: two devices that took the same card's design over before they synced each made one; the earlier stays, the later goes, and the card names the earlier.
- **How many**: at most 50 (`MAX_MY_DESIGNS`), as many as a public collection. Each design keeps its own limits (two formats of at most 128 KB each, fonts up to 96 KB, sound and film as blocks of their own); a file beyond 50 is named as finding no room.
- **Share designs** offers the designs of *My designs*, then any design a business card still has after it left them; the button for files that was there before is gone.

**Designs from files** (`card/design-files.js`, `designsFromFiles`), the way the import takes several files:

- **Name**: from the file, `golden-strings.svg` → *Golden Strings*; it can be changed in
  *Share designs* as any design's.
- **Two formats of one design**: two files that differ only in the format at the end of the
  name (`-portrait` / `-landscape`, `-hoch` / `-quer`, `-hochformat` / `-querformat`) and
  really are one portrait and one landscape become one design with two variants.
- **Left out and named**: a file that is not a business card design. The same drawing twice
  is taken once.
- **How many go along**: a public collection takes 50 designs (`MAX_COLLECTION_DESIGNS`), a set for
  one person stays at six (`MAX_SET_DESIGNS`); the dialog says which limit is passed.
- **Shared neutral**, as every design of one's own: `withoutValues` takes one's own values
  out before anything leaves the device.

**Pinning on the relays** (orbitdb-relay 0.11, not changed; decided with Nico, 2026-12-08).
The way of a card's sound and film (above, *The relays*): a relay pins the CIDs it finds in
the `mediaIds` of the records of the books it keeps, and serves them over bitswap.

- **Our card names what we published** (`card/published-collections.js`): publishing adds
  `collections: [{ cid, designs: [cid…], at, name }]` to our card, sealed like the rest of it, the
  latest first, each collection once, at most 10. `mediaIdsOf` (`encryption/cards.js`) puts
  each collection's CID and each of its designs' into the clear `mediaIds` beside the seal.
- **The designs one by one**: a relay pins recursively (Helia `pins.add`), but a collection
  is a `json` block, and in `json` a design's CID is text, not a link: pinning the collection
  keeps that block alone. So `mediaIds` names every design too, at most 50 a collection.
- **Which relays**: those that keep our book (with `RELAY_OWNER_DIDS`, the relays of our
  owners' circle, #228), and, as our card goes into our contacts' books too, theirs. Pinned
  once a device of ours was connected to the relay when it synced, so that it could fetch
  the blocks; after that the collection is there while none of our devices is online.
- **What it gives away**: whoever keeps one of these books sees which collections and designs
  belong to the card. They are public anyway. Their names and the card stay sealed.
- **Not counted as a change of the card** (`card/updated.js`): publishing does not make a
  contact's page say the card was changed.
- **Nothing is taken back**: orbitdb-relay 0.11 never unpins. A collection that falls off the
  list of 10 stays pinned where it was. A quota, and release of a pin, are planned in
  orbitdb-relay (`docs/internal/implementation-plan-storage-inventory-and-retention.md`: S5
  quotas, S6 a pin asked for explicitly, with an owner and a lease, S7 unpin). Once S6 is
  there the app asks for the pin instead of naming the CIDs in `mediaIds`.
- `tests/DesignCollection.spec.js` shows the relay of the suite pinning a collection and its
  design, and Dave, who never met Alice, opening it while her app is gone.

**Step 3, not built**: a card names only the design's CID, the contact's app fetches it
(showing the default design until it is there), cover and melody travel with any design,
and the Christmas designs leave the bundle. That needs the pinning above first.

## Making a template

1. **The app's own templates**: three to five, landscape and portrait.
2. **SVG import** (built in phase 6, `card-template/import.js`, `DesignPicker.svelte`). Under
   the import button the form says where designs are and how one is built: two links to this
   repository on GitHub, [`docs/templates`](templates/README.md) and
   [its guide](templates/CONTRIBUTING.md). The
   file is cleaned and kept as it renders. Its texts are bound three ways: by id (layers
   named `dc-…`); by value, a text that says what the owner's card says (her name, also as
   "Krause, Nico", a phone number written with spaces or brackets, an email in capitals, a
   website with `www.`) becomes that field's placeholder; by choice, the form lists every
   text with the field it shows or _Fixed text_. A second file of the other format makes the
   design turn with the phone. The first design made so is Le-Space's
   (`docs/templates/le-space-business-card.svg`, see `docs/templates/README.md`).
   The file keeps the texts it was drawn with. Before a design leaves its owner's devices
   (with a card into a contact's book, in a set, in a collection), every placeholder says
   its field's name instead (`fn`, `tel-mobile`) and a photo placeholder shows one clear
   pixel (`card-template/neutral.js`): a contact gets the fields their circle shows, never
   what the maker's own card said. Fixed text stays.
3. **From a photo or PDF, with AI (after 0.6).** A vision model (e.g. Claude) gets the image
   and the owner's fields and returns the text boxes and their fields; the app keeps the
   original as the background, covers the boxes with their background colour and sets live
   text on them. Opt-in only, the image goes nowhere else, and the API key must not ship in
   the app (the owner's own key, or a small optional service).

## Every script of the world

- **Right to left** (Arabic, Hebrew, Urdu, Persian): the direction of a field follows its
  first strong character; templates align by `start` and `end`; a mirrored variant for
  right-to-left is optional.
- **Line breaks**: Thai, Lao, Khmer and Myanmar have no spaces; words come from
  `Intl.Segmenter`. Chinese and Japanese may break between any two characters.
- **Tall scripts** (Thai, Devanagari, Arabic): line height and fitting follow the font's
  metrics, so nothing is clipped.
- **Name order**: family name first, without a space, in Chinese, Japanese, Korean and
  Hungarian; `dc-fn` follows the language of the value. Today the name is put together as
  first name, space, last name (`components/MyCard.svelte`).
- **Address formats** after the country (Google's libaddressinput data): where the postal
  code goes, and Japan's order from large to small.
- **Cutting to length**: `text()` in `card/entries.js` cuts with `slice()`, in UTF-16
  units; that can split a surrogate pair (rare CJK characters, emoji) or a Devanagari
  cluster. Values are normalised to NFC and cut at grapheme boundaries
  (`Intl.Segmenter`). This affects every card today and is fixed first.
- **Vertical text** (Japanese meishi): later, with `writing-mode`, once Safari is checked.

## Security and the Content-Security-Policy

- `script-src` gets `'wasm-unsafe-eval'` in the same change that brings HarfBuzz (decision 7):
  `csp.js`, the test in `csp.spec.js` that forbids it today, a check in `tests/Csp.spec.js`
  that WebAssembly compiles while `eval` and `new Function` are still refused, and the
  section in `how-it-works.md`.
- `connect-src` gets `https:` for the relays' `/ipfs/` endpoint (their hosts are found at
  run time, as with `wss:`).
- `media-src blob:` (#236), and `blob:` nowhere else: a card's sound and film, fetched by
  CID and played from a `blob:` of the type the app chose. `scripts/csp-check.js` refuses
  `blob:` in `default-src`, `script-src`, `worker-src`, `frame-src`, `child-src` and
  `object-src`, and more than `blob:` in `media-src`.
- Templates are untrusted input from any app: the allowlist above, size and depth limits,
  and a test suite of hostile SVGs (scripts, external references, entity expansion, huge
  paths, fonts that are not fonts).

## The new domain

0.6 comes out under a new domain. An origin owns more than its name:

- **Passkeys.** The relying party is `location.hostname` (`identity/passkeys.js`), today
  `nikrause.github.io`. A passkey made there does not answer on the new domain, and the
  vault is opened by its PRF output.
- **Local data.** IndexedDB (OrbitDB, Helia's blockstore), `localStorage`, the service
  worker and the installed PWA belong to the old origin; the new one starts empty.
- **Links.** Invitation links, codes already shown and link previews name the old address.

Two ways to carry users over (**Open**: which one):

1. **Keep the relying party.** The relying party becomes a setting, stays
   `nikrause.github.io`, and that site serves `/.well-known/webauthn` naming the new origin
   (WebAuthn _related origin requests_: Chrome and Edge 128+, Safari 18+, not Firefox as far
   as known). Existing passkeys open the vault on the new domain; the book comes back from
   the relays. Needs the `nikrause.github.io` user site.
2. **New relying party, device link.** The new domain is its own relying party; the old app
   offers _Move to the new address_, which links the new origin as another device (the
   existing device link) or takes the recovery words. Each user adds a passkey there once.

What #181 and #184 built for an app that starts empty applies here, since a new origin is
the same case (notes from the work on #184, 2026-11-30):

- **Send nobody before a relay holds the book.** `checkOnRelay()` in `p2p-operations.js`
  and the store `onRelay` say whether a relay holds our address book and vault record; the
  move waits for it, as `installOffer` in `pwa/install.js` does with `'wait'`.
- **Secure first.** A temporary identity lives in one browser's memory and cannot move; the
  move asks for a passkey first, as installing on an iPhone does (`'secure-first'`). An
  identity secured after an invitation exists elsewhere only as its vault record on a relay.
- **On the new origin**, `PasskeyGate.svelte` already has the hint for an app that starts
  empty, _Look again_ (`lookAgainForPasskey` in `session.js`) for a vault record that has not
  arrived, and the text for a passkey that finds no address book.
- **Option 1** needs `/.well-known/webauthn` at the root of `nikrause.github.io`, the user
  site's repository, not deContact's Pages path: to be checked before choosing it.
- **Option 2**: a passkey added on the new domain is named with `passkeyLabel`
  (`identity/passkey-label.js`), so the phone tells the two apart.
- **An installed app stays on the old origin**: it is installed again from the new one, in
  the order of `SecureOffer.svelte` and `InstallApp.svelte` (secure, a relay holds it,
  install). Changes to those two, `session.js` or `PasskeyGate.svelte` are agreed with the
  work on #184 first.

Either way the old address stays up with a notice and keeps answering its invitation
links; `VITE_SITE_URL` makes new links and previews name the new domain. DNS and the Pages
setting for the domain are set by Nico.

## A preview on Aleph

Before a pull request reaches main, a build of this branch can be tried on a phone:
`.github/workflows/aleph-preview.yml` publishes it to Aleph IPFS on every push, with the
tooling of Le-Space/simple-todo and Le-Space/belege (`@le-space/node`, `site-publish`), and
links no domain. The run's summary names the preview on subdomain gateways
(`https://<cid>.ipfs.dweb.link/`, `https://<cid>.ipfs.inbrowser.link/`). A subdomain gateway
gives each CID an origin of its own: the preview shares nothing with the app on GitHub Pages,
neither its passkeys nor its address books, so nothing of the preview can reach the books
of real contacts through the app there. Each new build is a new origin: a new passkey and an
empty address book. The newest three previews stay on Aleph. It needs the repository secret
`ALEPH_PRIVATE_KEY`.

## Phases and the 0.6 release

| Phase | Content                                                                                                                              | In 0.6       |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------ | ------------ |
| 0     | ✅ Unicode: NFC and cutting at grapheme boundaries in `entries.js`                                                                   | yes          |
| 1     | ✅ Data model and form: `title`, other business cards with their own photo, languages; vCard                                         | yes          |
| 2     | ✅ Renderer (`card-template/`), the app's own templates, the card on My card, the design in the form                                 | yes          |
| 3     | ✅ Transport in the card, circles and business cards per contact, Bob's full-screen view and sheet, the card on a contact's page     | yes          |
| 4     | ✅ Show my code with the card behind it, business card choice                                                                        | yes          |
| 5     | ✅ Fonts: HarfBuzz and the policy change, own fonts cut and embedded; later: the Noto catalogue over IPFS, own fonts on every device | yes          |
| 6     | ✅ SVG import with binding by id, by value and by choice; the Le-Space design                                                        | yes          |
| 7     | The new domain and the move of users                                                                                                 | yes          |
| 8     | Relays: pin the catalogue, keep sealed fonts with a quota (orbitdb-relay, not this repository)                                       | needed for 5 |
| 9     | Template from a photo with AI; vertical text; Apple and Google Wallet passes                                                         | after 0.6    |

## Tests

- Unit (Vitest): the cleaner against hostile SVGs, filling, empty fields, languages and
  their default, name order, address formats, cutting at graphemes, business card and circle
  filtering, migration of a card without business cards, the subset's characters.
- Browser (Playwright, as `tests/`): Alice shares a code from a business card, Bob sees the card
  full screen in both phone orientations, the sheet, an update of Alice's address redrawn
  on Bob's side; a matrix of samples in every script compared as pictures; the screen tour
  gets the new screens.
- Safari (iPhone) and Firefox on real devices before the release: orientation, full screen,
  fonts inside SVG images.

## Coordination with #183 and #184

Agreed with the work on the invitation form (#183) and on installing on an iPhone (#184),
2026-11-30:

1. **Handle hints.** #183 exports `handleHintKey(network)` from `entries.js` and adds
   Telegram, WhatsApp and Signal to `NETWORKS`. Whoever merges `main` second keeps
   `ContactForm.svelte` as this branch has it and lets `EntriesEditor.svelte` use
   `handleHintKey` instead of its own list.
2. **Typed is typed.** Adding a profile row on the invitation form counts as typing
   (`touched = true` in `addProfile`): the inviter's card does not open over it. Whoever
   merges second adds it.
3. **No install in the card viewer.** Installing is the last step of the offer to secure
   the address book (#184); the viewer has the card, its languages, on an invitation
   who sent it with the ways on, and closing, nothing else.
4. Templates read `NETWORKS`: `dc-social-telegram`, `-whatsapp` and `-signal` work once
   #183 is in.
5. `data-testid="inviter-card"` stays; `tests/helpers/policy.js` closes the card viewer for
   every spec that does not keep it open.
6. In the code, the other business cards were called `profiles`, while in `entries.js` a
   profile is a social profile. Renamed with Nico's word (2026-11-30): `business-cards.js`,
   `card.businessCards`, `about.businessCard`, `setBusinessCard`,
   `ContactBusinessCard.svelte`, the token's `businessCard`.

This branch touches next: `csp.js`, `csp.spec.js`, `tests/Csp.spec.js`, the CSP section of
`how-it-works.md`, `package.json` and the lockfile (HarfBuzz), `src/lib/card-template/`, a new
`src/lib/fonts/`, `p2p-operations.js` (Helia codecs, fetching fonts), `DesignPicker.svelte`
and `ContactForm.svelte` (phases 5 and 6); `passkeys.js`, `vite.config.js` and `app-url.js`
for the new domain (phase 7) only after a word with #184. It stays out of
`SecureOffer.svelte`, `InstallApp.svelte`, `PasskeyGate.svelte`, `session.js` and the
invitation form's fields, and merges `main` again before its pull request.

## Open questions

- **Open**: how users move to the new domain (above), and which domain.
- **Open**: does orbitdb-relay serve `/ipfs/<cid>` over HTTPS for blocks it holds, and how
  large may the quota per DID be?
- **Open**: may a contact get several business cards at once, or one at a time?
