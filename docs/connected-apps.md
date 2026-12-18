# Connected apps

Another app on your computer or phone, such as an invoicing app, can look up addresses in your address book: you type a few letters of a name in that app, pick the contact, and the address is filled in. deContact answers it over libp2p, peer to peer, with the [UCEP](https://github.com/Le-Space/ucep-spec) extension [`contacts` 0.1.0](https://github.com/Le-Space/ucep-spec/blob/main/extensions/contacts.md). No server is in between, and no app gets anything before you connected it.

## Connecting an app

In **Settings → Connected apps**, choose one of two ways.

- **Connect with a link.** deContact shows a link and its QR code, valid once for ten minutes. Open the link in the app, or scan the code with it.
- **Connect with a code.** For two minutes, an app may ask without a link. In the app, add this address book by the address deContact shows (it names the device, no secret), and connect.

Either way, a dialog then opens in deContact, on whatever screen is open. It names the app, the person who uses it, the device, and what the app asks for. The app shows six digits; type them in deContact and choose **Connect**. A wrong code connects nothing, and **Decline** refuses the app.

An identity that is not secured with a passkey yet connects no app: it lives in the tab only.

## What a connected app may do

| Scope                       | What the app may do                                                                                                                               |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `contacts:card:search`      | search all your contacts by the beginning of a name, organization or city, ten at a time                                                          |
| `contacts:card:read`        | read the card of a contact it found: name, organization, title, addresses (the country as its ISO code), emails, phones, extra fields from a form |
| `contacts:form-link:create` | make [form links](form-links.md) from templates you added, through which somebody without deContact adds their card to your address book          |

It sees all your contacts, family and friends as well as business contacts, never your own card. It reaches them only while deContact is open on this device, at most 600 searches and 100 cards an hour.

**Form links** come only from templates you added. An app that asks for a link from a template you have not added gets none: deContact fetches the template, checks it, and asks you in a dialog, with the app's name, the template's name, every field it asks for, where its footer link leads, and the form. **Add template** puts it under **Settings → Form links**, and the app's next request gets a link; **Decline** (or closing the dialog) declines it for this app, which is not asked about it again. Meanwhile the app hears `template-pending` and asks again. An app has at most 50 open links at a time; the same request again within a day gets the same link. **Settings → Connected apps** lists every app with the person who uses it, when it was connected and last used, and **Disconnect**: from then on the app gets nothing.

## The rules behind it

- **A person behind every app.** An app must prove whose it is: a DID of its user, signed for this pairing ([ucep-auth §9](https://github.com/Le-Space/ucep-spec/blob/main/ucep-auth.md)). One that names none is refused before you are asked (`DID_REQUIRED`). The dialog shows the DID as "you" if it is yours, by name if it is a contact's, shortened otherwise.
- **The code is typed, not clicked.** Typing the six digits the app shows proves that the app you are looking at is the one asking. A link is confirmed this way too, so a link that leaked connects nothing by itself.
- **One grant per app, device and address book.** A grant is bound to the app's peer id and kept on this device under your identity: another identity in the same browser sees none of them, and another device of yours connects its own.
- **A card's `ref` names no one.** A card is named to the app by a stable `ref`, an HMAC of the card's id under a key only your identity can derive: the app learns neither the contact's DID nor the card's id, and a removed card's `ref` is never used again.
- **Cards as the spec has them.** Text is cut at the spec's limits (by characters, never in the middle of one) and the card says when it was; control characters are taken out. Empty entries are left out.

## For developers

The provider is `src/lib/apps/`:

| File                    | What it does                                                                                                        |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `contacts-cards.js`     | the cards as `contacts` 0.1.0 has them, the arguments, the search and the `ref`s; no network                        |
| `contacts-provider.js`  | the commands `help`, `search`, `get` and `form-link`, the limits per grant, and `@le-space/ucep`'s `createProvider` |
| `form-link-requests.js` | `form-link`: a link from a template the person added, the question about one they have not, the 50 open links       |
| `app-storage.js`        | where grants and invitations are kept: one JSON object per identity in the device's storage                         |
| `apps.js`               | starts and stops the provider with the address book; what Settings and the dialog show                              |

The UI is `ConnectedAppsSettings.svelte`, `PairingRequest.svelte` and `TemplateQuestion.svelte`. `tests/ConnectedApps.spec.js` pairs an app in Node.js through the suite's relay ([`tests/helpers/ucep-app.js`](../tests/helpers/ucep-app.js)), both ways, and checks the search, a card, a wrong code, a declined request, an app without a user, a disconnected one, and form links from a template added and from one the person adds when the app asks.
