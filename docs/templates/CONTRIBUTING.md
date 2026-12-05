# Contributing a business card design

deContact fills a business card design with the contact data of whoever uses it, on the
phone of whoever looks at it. A design is one SVG file. Anybody can make one: in Figma,
Inkscape, Illustrator, Affinity or Canva, by hand, or with an AI agent. Good designs go into
[`docs/templates/`](.) by pull request, and the best may become one of the app's own designs.

This page is for people and for AI agents alike: everything a design must do is here, with
the reasons. The plan behind it is [Business card templates](../business-card-templates.md).

## In short

1. Draw the card: 85 × 55 mm is `viewBox="0 0 850 550"` (landscape) or `0 0 550 850`
   (portrait).
2. Name the layers that hold contact data `dc-…` (the table below): `dc-fn` for the name,
   `dc-title`, `dc-org`, `dc-tel`, `dc-email`, `dc-social-website` …
3. Export as SVG and check it: `node scripts/check-template.mjs docs/templates/your-design.svg`.
4. Try it in the app: _My business card → Edit → Design → Import your own design (SVG)_.
5. Open a pull request with the file, a line in [`README.md`](README.md) and the checklist
   below.

## The file

- **SVG 1.1 or 2**, one `<svg>` with a `viewBox`. The `viewBox` decides the format: wider
  than tall is landscape, taller than wide portrait, square fits either way.
- **One file per format.** A design that should turn with the phone has two files, one
  landscape and one portrait, named `<name>-landscape.svg` and `<name>-portrait.svg`.
- **Small.** At most 128 KB (the app refuses more), under 64 KB is kind: the design travels to
  every contact. At most 4000 elements, nested at most 48 deep.
- **Sample text in it.** The file stays a normal, viewable design: `dc-fn` says
  "Max Mustermann" until the app replaces it. Use made-up people only.

## Placeholders

A placeholder is an element whose `id` names a field. Design tools take the id from the
layer's name: name the layer `dc-fn`, and the exported `<text>` has `id="dc-fn"`.

| Id                                             | Shows                                                                                                                                                     |
| ---------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `dc-fn`                                        | the full name, in the order of its language (family name first in Chinese, Japanese, Korean, Hungarian, Vietnamese)                                       |
| `dc-n-given`, `dc-n-family`                    | first name, last name, each on its own                                                                                                                    |
| `dc-org`, `dc-title`                           | organisation, job title                                                                                                                                   |
| `dc-tel`, `dc-tel-<label>`, `dc-tel-<n>`       | the first phone; the first with that label (`mobile`, `home`, `work`, `other`); the nth (`dc-tel-2`)                                                      |
| `dc-email`, `dc-email-<label>`, `dc-email-<n>` | the same for emails (labels `private`, `work`, `other`)                                                                                                   |
| `dc-adr`, `dc-adr-<label>`, `dc-adr-<n>`       | an address in one line (labels `home`, `work`, `other`)                                                                                                   |
| `dc-adr-<part>`, `dc-adr-<label>-<part>`       | one part of it: `street`, `postalcode` (or `zip`), `city`, `country`                                                                                      |
| `dc-social-<network>`                          | a profile: `website` (shown without `https://`), `linkedin`, `github`, `mastodon`, `bluesky`, `instagram`, `x`, `telegram`, `whatsapp`, `signal`, `other` |
| `dc-photo`                                     | the photo: an `<image>`, filled with the person's photo                                                                                                   |
| `dc-if-<field>`                                | a group (`<g>`) shown only when that field has a value: `dc-if-tel`, `dc-if-photo`, `dc-if-social-website` …                                              |
| `…@<lang>` or `…_<lang>`                       | the field in that language of the card, e.g. `dc-title@de`, `dc-fn_ar` (`_`, as design tools write a layer name)                                          |

A text placeholder must be a `<text>` or `<tspan>`; `dc-photo` an `<image>`. A field the card
does not have is taken out, with its element; put a label or an icon that belongs to it into
the same `dc-if-…` group, so that it goes too.

### Fitting and lines

- **A text fits its box.** The box is `data-dc-width="…"` on the text (in `viewBox` units),
  else the room from the text's anchor to the card's edge. A longer value gets smaller, down
  to half its size, then is cut with "…". Give every text a `data-dc-width`, and test with a
  long name (the check script does).
- **No gaps.** In a group with `data-dc-stack`, the texts that are left take the group's lines
  in their order: a card without a phone has no empty line where the phone would be.
- **Right to left.** Arabic, Hebrew and the like are set right to left at the right edge of
  their box; a centred text stays centred. `text-anchor` may be `start`, `middle` or `end`:
  the box follows it.

## Do

- **Name every field by its layer** (`dc-…`). An import can also bind texts by their value
  (a text that says what the owner's card says) or by choice in the form, but a template in
  this repository is bound by ids.
- **End every `font-family` with a generic family**: `font-family="Inter, Helvetica, Arial,
sans-serif"`. The reader's device may not have your font.
- **Turn logos and wordmarks into paths.** A logo in a font changes with the font.
- **Keep colours of enough contrast** (WCAG AA, 4.5 : 1 for small text) on the card's own
  background. The card is shown on light and dark screens alike: give it a background of its
  own (a `<rect>` the size of the `viewBox`).
- **Leave room**: names, titles and organisations are longer in German and in other
  languages than in your sample; Thai, Devanagari and Arabic need more height.
- **Embed bitmaps as data URLs** (`data:image/png|jpeg|webp|gif;base64,…`), small.
- **Say where it comes from**: who made it, its licence (the repository's MIT unless you say
  otherwise), and the licence of any font or image in it.

## Don't

- **No scripts, no links, nothing from outside.** `<script>`, `<foreignObject>`, `on…`
  attributes, animation elements (`<animate>`, `<set>`), `href` to another file or a web
  address, `@import` and `url()` to anything but a data URL: the app takes them all out on
  import, and the design looks different from what you drew. The check script lists what was
  taken out.
- **No sound, no video.** An SVG shown as an image plays neither, and an MP3 or MP4 cannot
  be linked: a web address is taken out like every other. Media by IPFS address, fetched over
  the IPFS network and played by the app, is a plan, not built:
  [what a design may bring from outside](../business-card-templates.md#sound-video-and-links-what-a-design-may-bring-from-outside).
- **Motion only by CSS, and only as an extra.** `@keyframes` in a `<style>` stay and run.
  Draw every part where it belongs without motion (the animation overrides `transform` and
  `opacity`): small pictures, the shared PNG and readers who asked for less motion get the
  design standing still. Nothing may flash.
- **No `<!DOCTYPE>`** and no entities: the file is refused.
- **No personal data.** No real names, numbers, addresses or faces as sample text or photo,
  and nothing personal in metadata, comments or layer names. A design goes to every contact
  of everyone who uses it.
- **No fonts you may not share.** Embed a font (`@font-face` with a data URL) only under a
  licence that allows it (SIL OFL, Apache 2.0), and only the letters you need; better, leave
  fonts out: the owner adds their own font in the app, which cuts it to the card's letters.
- **No trademarks of others** without their permission. A brand's design is for that brand.
- **No text as outlines** for contact data: a converted `dc-fn` is a path and shows no name.
- **No `textLength`** on contact data: it stretches a short value to the sample's width.

## Check it

```sh
pnpm install
node scripts/check-template.mjs docs/templates/your-design.svg
```

The script runs the code the app runs (`src/lib/card-template/`). It says whether the app can
import the design, which placeholders it found, what the cleaner took out, and renders the
design for a full card, a card with a name only, very long values, Arabic and Japanese. It
exits with 1 on a problem; warnings are worth a look. The unit tests run it on every file in
`docs/templates/` (`scripts/check-template.spec.js`), so a pull request is checked again.

Then look at it in the app: `pnpm dev`, _My business card → Edit → Design → Import your own
design (SVG)_, save, and open the card on the whole screen (_Exchange_, or a contact's
_Card_ tab). Try a long name and a second language.

## The pull request

- `docs/templates/<name>.svg` (or `<name>-landscape.svg` and `<name>-portrait.svg`), and a
  line for it in the table of [`README.md`](README.md): the file, what the design is, its
  format.
- A screenshot of it filled in, in the pull request.
- The checklist:
  - [ ] `node scripts/check-template.mjs` passes, warnings looked at
  - [ ] `dc-fn` (or `dc-n-given` and `dc-n-family`) and every contact field by id
  - [ ] every text has a `data-dc-width`; a long name and an Arabic name look right
  - [ ] fonts end with a generic family; embedded fonts are OFL or Apache, cut to what is needed
  - [ ] no personal data, no trademark of others, no outside links
  - [ ] who made it, and its licence

## For AI agents

Making a design with an AI agent works well when the agent gets this page and a picture of
what the card should look like. A prompt to start from:

> Make a business card design for deContact as one SVG file, following
> `docs/templates/CONTRIBUTING.md` of the repository NiKrause/deContact. Landscape,
> `viewBox="0 0 850 550"`. The look: _(describe it, or attach a picture)_. Use the
> placeholders `dc-fn`, `dc-title`, `dc-org`, `dc-tel`, `dc-email`, `dc-social-website` and
> `dc-adr-city`, each a `<text>` with a `data-dc-width`, the contact lines each in a
> `dc-if-…` group inside a `data-dc-stack` group. Sample text of a made-up person. Fonts with
> a generic family at the end, no embedded fonts, no scripts, no external references, the
> logo as paths. Then run `node scripts/check-template.mjs` on it, fix every problem, and
> say which warnings remain and why.

What an agent gets wrong most often, and the check script catches: a placeholder that is a
`<g>` or a `<rect>` instead of a `<text>`; a label or network deContact does not have
(`dc-tel-fax`, `dc-social-twitter`: it is `x`); a font without a generic family; the name
converted to a path, so that no `dc-fn` is left.
