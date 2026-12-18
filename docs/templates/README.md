# Business card templates

Designs to import into deContact (_My card → Edit → Design → Import your own design (SVG)_),
as described in [Business card templates](../business-card-templates.md).

**Made a design?** Add it here by pull request: [Contributing a business card design](CONTRIBUTING.md)
says how, for people and for AI agents, with the do's and don'ts, and
`node scripts/check-template.mjs <file>` checks it.

| File                                                       | Design                                                                                                                                                                                                              |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`le-space-business-card.svg`](le-space-business-card.svg) | The front of the Le-Space business cards: Deep Space with stars, mark and wordmark (as paths), the name in Starlight, the title in Signal Coral, the contacts in mono with Sync Cyan labels. Inter and JetBrains Mono inside (SIL Open Font License, Latin letters). 85 × 55 mm, landscape. |

## For musicians

Three designs for a pianist and three for a concert harpist, each with its fonts inside:
[Cormorant Garamond](https://fonts.google.com/specimen/Cormorant+Garamond) and
[Montserrat](https://fonts.google.com/specimen/Montserrat), cut to Latin letters (Latin-1 and
Latin Extended-A, so German, French, Polish or Czech names show in them). Both are under the
SIL Open Font License 1.1, which allows embedding them; the copyright lines are in each file.
Nobody needs to add a font: the design brings it, and it goes to every contact with the card.
That makes the files 75 to 105 KB, under deContact's 128 KB a format. Names and numbers in
the pictures are made up.

| Preview                                                                                                                              | File                                           | Design                                                                                                                                                        |
| ------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| <img src="previews/piano-nocturne.jpg" width="240" alt="Nocturne: black lacquer, ivory name, a keyboard along the bottom">           | [`piano-nocturne.svg`](piano-nocturne.svg)     | **Nocturne**: black lacquer and ivory, a keyboard with a gold edge along the bottom, the photo in a gold ring. Landscape.                                     |
| <img src="previews/piano-partitur.jpg" width="240" alt="Partitur: ivory paper, the name in italics, a staff with a phrase of notes"> | [`piano-partitur.svg`](piano-partitur.svg)     | **Partitur**: ivory paper in a double frame, the name in italics like a dedication, a phrase on a staff. No photo. Landscape.                                 |
| <img src="previews/piano-fluegel.jpg" width="150" alt="Flügel: night blue, a grand piano from above in gold, the photo below">       | [`piano-fluegel.svg`](piano-fluegel.svg)       | **Flügel**: night blue, a grand piano from above in gold lines, the photo, name, contacts and city. Portrait.                                                 |
| <img src="previews/harp-saiten.jpg" width="150" alt="Saiten: burgundy, a golden concert harp above the name">                        | [`harp-saiten.svg`](harp-saiten.svg)           | **Saiten**: burgundy and gold, a concert harp above the name, its C strings red; contacts and city. Portrait: the second format for either harp design below. |
| <img src="previews/harp-bogen.jpg" width="240" alt="Bogen: ivory, a harp in fine gold lines on the right">                           | [`harp-bogen.svg`](harp-bogen.svg)             | **Bogen**: ivory, a harp in fine gold lines; name, title, the organisation in italics, contacts. Landscape.                                                   |
| <img src="previews/harp-konzertsaal.jpg" width="240" alt="Konzertsaal: velvet green, the photo in a gold ring, a pale harp behind">  | [`harp-konzertsaal.svg`](harp-konzertsaal.svg) | **Konzertsaal**: velvet green with stage light, the photo in a gold ring, a large pale harp behind. Landscape.                                                |

What each shows: the name (`dc-fn`), the title (`dc-title`), the first phone, email and website;
_Bogen_ and _Nocturne_ the organisation (`dc-org`), _Saiten_ and _Flügel_ the city of the first
address (`dc-adr-city`), _Nocturne_, _Flügel_ and _Konzertsaal_ the photo (`dc-photo`). A field
the card does not have leaves its line out.

## Le-Space

Taken from the Le-Space brand package (repository `Le-Space/landing`,
`docs/le-space-brand`): the measures of `build/build_stationery.py`, the colours and fonts of
the style guide, the mark and the wordmark of `logo/svg`. Its texts are bound by their ids:

| Id                  | Shows                                              | On the printed cards                                                              |
| ------------------- | -------------------------------------------------- | --------------------------------------------------------------------------------- |
| `dc-fn`             | the name                                           | Nico Krause                                                                       |
| `dc-title`          | the job title, in the language the card is read in | Geschäftsführer / CEO, Research- & Incubation-Engineer, AI Walking & Coding Guide |
| `dc-tel`            | the first phone                                    | +49 174 9 89 19 49                                                                |
| `dc-email`          | the first email                                    | nico.krause@le-space.de                                                           |
| `dc-social-website` | the website, without `https://`                    | le-space.de                                                                       |
| `dc-adr-country`    | the country of the first address, by its name      | Germany                                                                           |

Each contact line sits in a group `dc-if-…`: a card without a website shows no `web` line.
English and German come from the card, not from the design: the card's job title in German,
and in English under _Name and job title in another language or script too?_ in the
details; a reader switches between them on the
whole screen.

Fonts: Inter for the name and title, JetBrains Mono for the contacts, where the reader's
device has them, else its own sans-serif and monospace. To show Inter everywhere, add
Inter's TTF under _Font_ in the same form; deContact cuts it to the letters of the card.

Not in the design: the back of the printed cards (the stacked logo and the tagline, "Daten
und Software, die dir gehören." / "Software you can keep."). deContact shows one side.
