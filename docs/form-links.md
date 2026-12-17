# Form links

A form link asks somebody who does not use deContact for their contact details. They open
the link, see your business card and a form, fill it in and send it. What they entered
becomes a contact in your address book. They need no app, no account and no passkey.

deContact implements the `form-link` part of the UCEP extension `contacts`
([Le-Space/ucep-spec, `extensions/contacts.md`](https://github.com/Le-Space/ucep-spec/blob/main/extensions/contacts.md)):
the templates, the link, the page and the checks follow it. Code: [`src/lib/forms/`](../src/lib/forms/).

## Templates

A template says which fields the form asks for, in which languages, and how it looks. It is
a small public JSON file of at most 32 KiB, named by its CID (CIDv1, sha2-256), so a link
always shows the very template that was chosen. Its format and every rule a template must
meet are in the spec; [`form-template.js`](../src/lib/forms/form-template.js) checks them,
and its unit test runs the spec's test vectors (`form-templates-v1.json`).

- **Fields.** Name (asked as given and family name), organization, job title, street,
  postal code, city, state or region, country (from the list, kept as its ISO code), email
  and phone, each required or not. Up to ten extra fields with a key, a label, an optional
  hint and an optional pattern.
- **Texts.** A title, an intro (where `{inviter}` stands for the name on your card) and the
  button, each in one or more languages. The form shows the first language of the reader
  that the template has, else the template's own.
- **Look.** Colours (text and accent must keep a contrast of at least 4.5 to the
  background), one of four type faces, and a footer with a text and an `https` link.
- **Patterns** of extra fields are matched in a Web Worker that is stopped after 100 ms
  ([`pattern-match.js`](../src/lib/forms/pattern-match.js)): a pattern that runs away does
  not block the page, and its value counts as not matching. The worker's address goes
  through a Trusted Types policy of its own, `decontact-pattern-worker`
  ([`src/lib/csp.js`](../src/lib/csp.js)).

**Settings → Form links** lists the templates of your address book on this device, each
with its fields and **Show the form**. deContact's own, _Address_, is there from the start.
Add another by its CID (fetched from peers over bitswap) or from a file; a template that
breaks a rule is refused, with the rule. Removing a template leaves the links made from it
working.

## The link

**Make a link** gives a link for one person:

```
https://<the app>/#/form/<your DID>?k=<the link's key>
```

Everything after `#` stays in the browser; no web server sees it. The key (16 random bytes)
names the link's mailbox on the relays and seals what goes through it, as an invitation
link's key does ([`link-mail.js`](../src/lib/network/link-mail.js), "mailboxes"). A link
works once, for 14 days. Settings lists the open links and the ones used lately; an open one
can be copied again or cancelled.

## What goes through the mailbox

1. **The offer.** Your app leaves in the link's mailbox your card as a new contact gets it
   (the circle for new codes), the template's file and when the link expires, signed by you
   and sealed to the link (`form`). The form page accepts only an offer signed by the DID in
   the link: somebody else who has the link cannot put another form in its place.
2. **The values.** The page leaves what was entered, sealed to you and bound to this link
   (`form-values`), signed by a key made for this one form.
3. **The card.** Your app reads the values, checks them again against the template (a page
   could have been changed), and makes the card itself: the name, the organization, one
   address, email and phone labelled _work_, and the extra fields with their labels. It is
   kept in your book as a copy of a card, which says on the contact's page that it was
   entered in the form and through which link. The first values that check out use up the
   link; later ones make nothing.
4. **Closed.** Your app leaves a note that the link was used, or cancelled (`form-closed`):
   whoever opens it then reads so, and sees no form.

Nobody but you writes into your address book: the card is made by your app, from values.

## The page

The form page runs without an address book and without a passkey. Its network keeps its
blocks and peer records in memory, and so does the link's mailbox; the key that signs the
values exists only while the page is open. Once a relay holds the values, the page lets go
of the form. Nothing of it is written to the browser's storage.

Under the form the app says in its own words that the details are kept in your address
book. The form's own texts come from the template; the field names and these lines are the
app's, in the form's language where the app has it.

## Links an app asks for

A [connected app](connected-apps.md) with the scope `contacts:form-link:create` asks for a
link with the `form-link` command, naming a template by its CID and a label of its own. A
template you added gives a link at once; one you have not added is fetched, checked and
shown to you in a dialog (**Add template** or **Decline**), and the app asks again
meanwhile. Only you add a template. The link is listed under **Settings → Form links** with
the label and the app's name; the card it makes says the label too
([`form-link-requests.js`](../src/lib/apps/form-link-requests.js)).

## Not yet

- A form link is not offered as a QR code yet; copy it and send it.
