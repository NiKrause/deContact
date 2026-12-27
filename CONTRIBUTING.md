# Contributing to deContact

Issues and pull requests are welcome. There are four ways to take part, and only the last one needs programming.

| What | How |
|---|---|
| **A language** | The app speaks English, German, Spanish, French, Hindi, Italian, Russian and Chinese. One more language is one file of texts to translate; send it as a pull request or by email. [Add a language](docs/add-a-language.md) |
| **A business card design** | An SVG from any design tool, filled with the owner's data. [Contributing a business card design](docs/templates/CONTRIBUTING.md) |
| **A relay** | deContact has no central server; relays connect devices and keep address books while devices are off. Run one for yourself, your family or your company, and the people on it no longer depend on anybody else's. [Run a relay of your own](docs/run-a-relay.md), [How deContact grows with its relays](docs/relays.md#how-decontact-grows-with-its-relays) |
| **Code** | Fixes and features, see below. For anything larger than a fix, open an issue first, so that nobody builds what does not fit. |

## Code

Setup, build, tests and the project's structure are in [Development](docs/development.md). What a pull request should keep to:

- **Tests.** `pnpm test` runs everything; `pnpm run test:changed` runs the unit tests and the end-to-end specs of the areas your change touches ([Tests by area](docs/development.md#tests-by-area)), as CI does. A new spec in `tests/` needs a line in `tests/areas.js`.
- **Texts.** Every text a person reads comes from the catalogues in `src/lib/i18n` (`en.js` and `de.js`, with the same keys); a lint rule fails on German anywhere else in `src/`. If you do not write German, put the English text into `de.js` as well and say so in the pull request.
- **Made-up data.** The repository is public. Tests, examples, issues and screenshots use made-up people and addresses (Alice, Bob, `example.com`), never real names, email addresses, phone numbers or cards.
- **One topic per pull request**, against `main`, in English, saying what changed and how it was tested.
- **Docs with the code.** What `README.md` and `docs/` say about the app is true in the code: change the text in the same pull request as the behaviour.

## Security

If you find a security issue, report it privately to the maintainer instead of opening a public issue: the address is in the app's imprint (*Imprint* at the bottom of Settings, and under the start screen).

## Licence

deContact is under the [MIT licence](LICENSE), and a contribution is published under it too. A business card design may name a licence of its own ([Contributing a business card design](docs/templates/CONTRIBUTING.md)).
