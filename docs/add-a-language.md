# Add a language

deContact speaks English, German, Spanish, French, Hindi, Italian, Russian and Chinese. Every text it shows comes from one file per language, so one more language is one more file. This page has two parts: translating that file, which needs no programming, and wiring it into the app.

If you translate and send us the file, we do the wiring.

## Translate

1. **Take the English file**, [`src/lib/i18n/en.js`](../src/lib/i18n/en.js). It holds every text of the app, grouped by where it shows: `nav` for the navigation, `qr` for the dialog with the code, and so on.

2. **Translate what stands between the quotes, to the right of each colon.** Everything else stays as it is:

   ```js
   // the request dialog (AddressModal.svelte): somebody asks for our card
   request: {
       label: 'Contact request',
       wants: '{who} wants your contact details.',
   ```

   becomes, in Spanish:

   ```js
   // the request dialog (AddressModal.svelte): somebody asks for our card
   request: {
       label: 'Solicitud de contacto',
       wants: '{who} quiere tus datos de contacto.',
   ```

   - The names to the left of the colon (`label`, `wants`) are how the app finds a text. Do not translate them.
   - Words in braces (`{who}`, `{name}`, `{count}`) are filled in by the app. Keep them, spelled as they are, and put them where your sentence needs them.
   - Lines that start with `//` are notes for you: they say where a text shows, or what it must make clear. They need no translation.
   - If your text contains an apostrophe, put the text between double quotes: `"l'adresse"`.

3. **A text with a number has two forms**, `one` and `other`:

   ```js
   relays: { one: '{count} relay', other: '{count} relays' },
   ```

   `one` is the singular as your language counts it (the browser knows the rule), `other` is every other number. Where English writes the number out ("One design …"), your form may use `{count}` instead.

   - **A language with more forms** has them beside these two, named as the plural rules name them (`few`, `many`; `zero` and `two` where a language has them). Russian:

     ```js
     relays: { one: '{count} релей', few: '{count} релея', many: '{count} релеев', other: '{count} релеев' },
     ```

     There `one` is 21, 31 and 101 too, so it carries `{count}`; `other` is left for fractions and gets the text of `many`. A form that is missing shows as `other`.
   - **A language with one form** (Chinese) gives `one` the text of `other`.

4. **Keep the voice.** The app speaks to one person, informally and directly (German uses *du*), in short sentences, and says what happens instead of naming technology. Use one word for one thing throughout: decide early what a *business card*, an *address book*, a *relay*, a *passkey*, a *circle* and the *recovery words* are called in your language. *deContact* stays as it is.

5. **A part is welcome too.** A text that is missing shows in English, so a language can start with the screens a new person sees first: `gate`, `onboarding`, `nav`, `exchange`, `qr`, `request`.

What is not translated: the terms of use, the privacy policy and the imprint exist in German and English; in every other language the app shows the English text.

## Send it

Either way is fine:

- **A pull request** that adds your file as `src/lib/i18n/<code>.js`, where `<code>` is the two-letter code of the language (`pt`, `tr`, `pl`). You may stop there, or go on with the next part.
- **An email** with the file attached, to the address in the app's imprint (in the app: the last entry of the language list, *Your language is missing?*, or the link *Imprint* at the bottom of Settings and of the start screen). An [issue](https://github.com/NiKrause/deContact/issues) with the file attached works as well.

Say which language it is and how you would like to be credited, if at all.

## Wire it into the app

For whoever adds the file to the code, with Portuguese (`pt`) as the example. Setup and tests are in [Development](development.md).

1. **The catalogue**: `src/lib/i18n/pt.js`, a default export of the same shape as `en.js`. A text that is not translated yet keeps its English wording in the file: the test below wants every key, and the next translator finds what is left.

2. **The list of languages**: import the catalogue in [`src/lib/i18n/catalogues.js`](../src/lib/i18n/catalogues.js) and add it to `CATALOGUES_BRANDED`; in [`src/lib/i18n/index.js`](../src/lib/i18n/index.js) add the code to `LOCALES` and to `catalogues`. English stays first.

   ```js
   // catalogues.js
   import pt from './pt.js';
   export const CATALOGUES_BRANDED = { en: …, de: …, pt: branded(pt, APP_NAME) };

   // index.js
   export const LOCALES = /** @type {const} */ (['en', 'de', 'es', 'fr', 'hi', 'it', 'pt', 'ru', 'zh']);
   const catalogues = { en: …, de: …, pt: /** @type {Catalogue} */ (CATALOGUES_BRANDED.pt) };
   ```

3. **The type**, in [`src/lib/i18n/locale.svelte.js`](../src/lib/i18n/locale.svelte.js): `@typedef {'en' | 'de' | … | 'pt'} Locale`, the code added.

4. **Its name**, in every catalogue: `language.pt: 'Português'`, the language's own name, the same in each file. The list in the header shows it.

5. **The countries**, in [`src/lib/card/countries.js`](../src/lib/card/countries.js): the code in `NAME_LANGUAGES`, so that a country written by its name in the language is recognised (the names come from the browser). Names people write besides go into `ALIASES`, and a name two countries share into `AMBIGUOUS`.

6. **The tests**: a line for the file in [`tests/areas.js`](../tests/areas.js), as `es.js` has one (without it a change to the file runs every end-to-end test), and the language in the list of `tests/Language.spec.js` that starts the app in each of them. Then `pnpm exec vitest --run src/lib/i18n src/lib/card/countries.spec.js`. *Every language is in the list, has the keys and placeholders of English, and its name in each catalogue* fails until the steps above are done, and names the key that is missing or whose placeholders differ; *every language has each form its plural rules pick for a count* names a form that is missing.

That is all the app needs to speak the language. The list in the header reads `LOCALES`; a browser set to the language starts in it (`initialLocale`); dates, times and the choice of a plural form come from the browser's `Intl`; the passkey step dialog gets the app's wording for its purposes (`passkeyStepStrings`).

Then start the app (`pnpm dev`), choose the language in the header and go through it at a phone's width first: a text that is much longer than the English one may wrap or push a button out of its row. The automated tests read the app in English and German; `tests/Language.spec.js` starts it once in each other language and switches to it.

### What stays English until more is done

- **Link previews, search results and the installed app's name and description.** English and German each have a page of their own, written at build time: the app's address for English, `de/` below it for German ([How it works](how-it-works.md#pwa-and-link-previews)). A language without such a page works: an invitation link from it points to the English page, so its preview in a messenger is English, and the app still opens in the reader's language. A page of its own takes: `LOCALE_PAGES`, `CATALOGUES`, `OG_LOCALES`, `IMAGES` and `localeOfRoute` in [`src/lib/seo.js`](../src/lib/seo.js), where `og:locale:alternate` still assumes two languages; `CATALOGUES`, `MANIFEST_PATHS` and the way up from the manifest in [`src/lib/web-manifest.js`](../src/lib/web-manifest.js); a copy of `src/routes/de/` as `src/routes/pt/`, with the page an invitation leads over below it (`INVITATION_PAGES`, `INVITATION_IMAGES`; without one, a link sent from that language leads over the English `invite/`); and the preview pictures `static/og-image-pt.png` and `static/og-image-invitation-pt.png`, drawn from `scripts/brand/og-image.html` by `pnpm run brand`.
- **The frame of the passkey step dialog** (its buttons and the line that counts the steps) comes from the passkey library, which has English and German built in.
- **The terms, the privacy policy and the imprint** ([`src/lib/legal/texts.js`](../src/lib/legal/texts.js)): German for German, English for everybody else.

### What the app cannot do yet

- **Right to left.** The app is laid out left to right only; a language such as Arabic or Hebrew needs the layout mirrored first. (A business card can carry Arabic or Hebrew beside another language already; that is the card, not the app.)
- **A font of its own for every script.** The app brings IBM Plex Sans, which has Latin, Cyrillic and Greek letters. Hindi and Chinese show in the device's own font for the script, as any text does that Plex has no letters for; the app loads no font from elsewhere.
- **Traditional Chinese.** `zh` is written in simplified characters; a browser set to Chinese in either writing starts in it.
