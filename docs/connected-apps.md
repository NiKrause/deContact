# Connected apps

Another app on your computer or phone, such as an invoicing app, can look up addresses in your address book: you type a few letters of a name in that app, pick the contact, and the address is filled in. A new contact you type into that app can go into your address book too. deContact answers it over libp2p, peer to peer, with the [UCEP](https://github.com/Le-Space/ucep-spec) extension [`contacts` 0.4.0](https://github.com/Le-Space/ucep-spec/blob/main/extensions/contacts.md). No server is in between, and no app gets anything before you connected it.

## Connecting an app

In **Settings → Connected apps**, choose one of two ways.

- **Connect with a link.** deContact shows a link and its QR code, valid once for ten minutes. Open the link in the app, or scan the code with it.
- **Connect with a code.** For two minutes, an app may ask without a link. In the app, add this address book by the address deContact shows (it names the device, no secret), and connect.

Either way, a dialog then opens in deContact, on whatever screen is open. It names the app, the person who uses it, the device, and what the app asks for, each with a box ticked because the app asks for it: untick what the app should not do, for example adding contacts, and it connects without it (at least one stays ticked). The app shows six digits; type them in deContact and choose **Connect**. A wrong code connects nothing, and **Decline** refuses the app.

**Connecting an app again** replaces its grant: Settings lists it once, with what you granted the second time. An app connected before it could add contacts connects again to ask for that, and so does one connected before it could see the apps of your contacts.

An identity that is not secured with a passkey yet connects no app: it lives in the tab only.

## What a connected app may do

| Scope                       | What the app may do                                                                                                                                |
| --------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `contacts:card:search`      | search all your contacts by the beginning of a name, organization or city, ten at a time                                                           |
| `contacts:card:read`        | read the card of a contact it found: name, organization, title, addresses (the country as its ISO code), emails, phones, extra fields from a form  |
| `contacts:card:create`      | add new contacts, marked with the app's name; never change or remove one                                                                           |
| `contacts:form-link:create` | make [form links](form-links.md) from templates you added, through which somebody without deContact adds their card to your address book           |
| `contacts:app:read`         | see which apps your contacts show you, each with the contact's name, so that it can offer to work with them ([below](#apps-on-your-business-card)) |

It sees all your contacts, family and friends as well as business contacts, never your own card. It reaches them only while deContact is open on this device, at most 600 searches, 100 cards and 100 lists of apps an hour.

**Adding a contact.** An app with `contacts:card:create` sends a new card, and deContact adds it at once, without asking you each time. The contact shows "Added by ‹the app›". deContact checks the card as strictly as one from a form and refuses one that breaks a rule; it shortens nothing. It always adds a new card: it never merges it into one you have, and never tells the app that a similar contact exists, so an app that may add but not search learns nothing about your address book. Checking for a contact you already have is the app's part, with its search. Each card carries an id of the app's own: the same id again, after a lost connection for example, answers the card added then and adds nothing. An app adds at most 100 contacts an hour.

**While deContact is closed**, an app with `contacts:card:create` leaves new contacts in a mailbox on a relay, and deContact adds them when you open it, as if the app had sent them then: the same checks, the same ids, the same limit and the same "Added by ‹the app›". The app asks for its mailbox once while deContact is open (the command `mailbox`). Each app gets one of its own, made for its connection, with a key of its own: only that app can leave a contact there that deContact accepts. Each contact is sealed to your address book with X-Wing (HPKE, ML-KEM-768 with X25519), so the relay, which keeps it and deletes nothing, cannot read it, also not with a quantum computer later. Connecting the app again gives it a new mailbox, and the old one is no longer read; neither is the mailbox of an app you disconnected.

**Form links** come only from templates you added. An app that asks for a link from a template you have not added gets none: deContact fetches the template, checks it, and asks you in a dialog, with the app's name, the template's name, every field it asks for, where its footer link leads, and the form. **Add template** puts it under **Settings → Form links**, and the app's next request gets a link; **Decline** (or closing the dialog) declines it for this app, which is not asked about it again. Meanwhile the app hears `template-pending` and asks again. An app has at most 50 open links at a time; the same request again within a day gets the same link. **Settings → Connected apps** lists every app with the person who uses it, when it was connected and last used, and **Disconnect**: from then on the app gets nothing.

## Apps on your business card

You can show your contacts which apps you use, so that their apps can offer to work with yours: an invoicing app of theirs, say, can offer to send an invoice straight to yours. In **Settings → Connected apps → Apps on your business card**, paste the link an app shows for sharing and give it a name. Then tick who sees it: each circle has a box, and so have the contacts in no circle. Nobody sees an app before you ticked a box. Untick a box or remove the app, and your contacts' copies of your card follow.

A contact's page lists the apps that contact shows you, by name and by what each offers, with a button that copies the link. That is all: deContact dials nothing and connects nothing by itself. An app you connected with `contacts:app:read` gets the list with the command `apps`: for each app the contact's name, the link and the app's name, 20 at a time. Connecting to a contact's app takes a pairing, which the person on the other side confirms, as you confirm an app here.

- **The link holds no secret.** It is a provider link (`web+ucep:peer?…`): where the app is and which extensions it offers. An invitation to connect (`web+ucep:pair?…`) is refused, because whoever reads your card could connect with it.
- **Showing an app shows when it is open.** Whoever has the link can find out whether that app is online at the moment. The screen says so where you add an app.
- **What an entry says is what the contact wrote.** deContact checks its form (a provider link that names an extension, a name of 1 to 60 characters, 8 entries at most) and leaves out an entry that breaks it, without an error. The name and what the app offers are shown as text. Whether the app is theirs shows when an app connects to it.
- **Only this scope tells who uses which app.** `search` and `get` return no apps, `add` refuses a card that has them, and a form saves none.
- **Your list is kept with your circles, not on your card**: sealed, for all your devices. An older version of deContact passes on every field of your card that it does not know, whatever the circle, and this way it has nothing to pass on. A contact's copy that a device with an older version writes lacks your apps until an updated device writes it again. Saving the circles on such a device empties the list, and the apps are added again.

## The rules behind it

- **A person behind every app.** An app must prove whose it is: a DID of its user, signed for this pairing ([ucep-auth §9](https://github.com/Le-Space/ucep-spec/blob/main/ucep-auth.md)). One that names none is refused before you are asked (`DID_REQUIRED`). The dialog shows the DID as "you" if it is yours, by name if it is a contact's, shortened otherwise.
- **The code is typed, not clicked.** Typing the six digits the app shows proves that the app you are looking at is the one asking. A link is confirmed this way too, so a link that leaked connects nothing by itself.
- **One grant per app, device and address book.** A grant is bound to the app's peer id and kept on this device under your identity: another identity in the same browser sees none of them, and another device of yours connects its own.
- **A card's `ref` names no one.** A card is named to the app by a stable `ref`, an HMAC of the card's id under a key only your identity can derive: the app learns neither the contact's DID nor the card's id, and a removed card's `ref` is never used again.
- **Cards as the spec has them.** Text is cut at the spec's limits (by characters, never in the middle of one) and the card says when it was; control characters are taken out. Empty entries are left out.
- **A mailbox carries contacts to deContact only.** deContact never writes into it, so an app gets no answer there; once deContact is open, the app sends `add` with the same id and gets the card's `ref`. What does not open with the mailbox's key is skipped, and deContact looks at no more than 500 entries of a mailbox an hour. A relay sees when an app leaves something and how large it is, and the writer's OrbitDB identity, which the app makes for its mailbox alone; the mailbox's name says nothing about you.
- **A card an app adds is a copy no one updates**, kept like a card from a form: under an owner made for it alone, marked with the app's name (as you saw it when connecting it) and when. The ids an app sent are kept on this device for 90 days, per app, not per grant, so connecting it again keeps them.

## For developers

The provider is `src/lib/apps/`:

| File                    | What it does                                                                                                                                  |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `contacts-cards.js`     | the cards as `contacts` 0.4.0 has them, the arguments, the search, the `ref`s, the card an app adds and the answer of `apps`; no network      |
| `contacts-provider.js`  | the commands `help`, `search`, `get`, `add`, `mailbox`, `form-link` and `apps`, the limits per grant, and `@le-space/ucep`'s `createProvider` |
| `contacts-mailbox.js`   | the mailbox of each grant: made at its first `mailbox`, mails sealed and opened with HPKE and X-Wing, read as `add` reads a card              |
| `form-link-requests.js` | `form-link`: a link from a template the person added, the question about one they have not, the 50 open links                                 |
| `app-storage.js`        | where grants, invitations, the ids of added cards and the grants' mailboxes are kept: one JSON object per identity in the device's storage    |
| `apps.js`               | starts and stops the provider with the address book; what Settings and the dialog show                                                        |

The apps on a card are [`src/lib/card/card-apps.js`](../src/lib/card/card-apps.js): the rules of an entry, our own list and who sees which app. `circles.js` keeps the list in the circles' document, and `cardFor` in `p2p-operations.js` writes into a contact's copy of our card the apps their circle sees.

The UI is `ConnectedAppsSettings.svelte`, `CardAppsSettings.svelte`, `ContactApps.svelte`, `PairingRequest.svelte` and `TemplateQuestion.svelte`. `tests/ConnectedApps.spec.js` pairs an app in Node.js through the suite's relay ([`tests/helpers/ucep-app.js`](../tests/helpers/ucep-app.js)), both ways, and checks the search, a card, a wrong code, a declined request, an app without a user, a disconnected one, form links from a template added and from one the person adds when the app asks, an app that adds contacts, one connected without that, and one that connects again, an app that leaves a contact in its mailbox while deContact is closed ([`tests/helpers/ucep-mailbox.js`](../tests/helpers/ucep-mailbox.js)), and the apps on a card: a person shows two apps to different circles, their contact sees the one of their circle, an app the contact connected lists it, and one connected without that right does not. `src/lib/apps/contacts-add-v1.json` is the spec's test vectors for `add`, byte for byte.
