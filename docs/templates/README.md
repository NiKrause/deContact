# Business card templates

Designs to import into deContact (_My card → Edit → Design → Import your own design (SVG)_),
as described in [Business card templates](../business-card-templates.md).

**Made a design?** Add it here by pull request: [Contributing a business card design](CONTRIBUTING.md)
says how, for people and for AI agents, with the do's and don'ts, and
`node scripts/check-template.mjs <file>` checks it.

| File                                                       | Design                                                                                                                                                                                                              |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`le-space-business-card.svg`](le-space-business-card.svg) | The front of the Le-Space business cards: Deep Space with stars, mark and wordmark (as paths), the name in Starlight, the title in Signal Coral, the contacts in mono with Sync Cyan labels. 85 × 55 mm, landscape. |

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
| `dc-adr-country`    | the country of the first address                   | Germany                                                                           |

Each contact line sits in a group `dc-if-…`: a card without a website shows no `web` line.
English and German come from the card, not from the design: the card's job title in German,
and in English under _Your card in other languages_; a reader switches between them on the
whole screen.

Fonts: Inter for the name and title, JetBrains Mono for the contacts, where the reader's
device has them, else its own sans-serif and monospace. To show Inter everywhere, add
Inter's TTF under _Font_ in the same form; deContact cuts it to the letters of the card.

Not in the design: the back of the printed cards (the stacked logo and the tagline, "Daten
und Software, die dir gehören." / "Software you can keep."). deContact shows one side.
