# @le-space/orbitdb-access-controller-decontact

OrbitDB access controller `decontact-address-book`, used by [deContact](https://github.com/NiKrause/deContact) address books.

- The owner may write anything. That is every device whose OrbitDB identity carries the owner's DID.
- Anybody else may write only their own contact card:
  - the key is `contact:<their DID>`;
  - `owner` is set to their DID;
  - the card carries an invitation that the owner signed with the key of their `did:key`.
- A contact may also delete their own card. A book may ask that such a delete carries the invitation too, see below.
- A writer's identity is of the type deContact's apps use: `webauthn`, from `@le-space/orbitdb-identity-provider-webauthn-did`. Its proof binds the DID to the key that signs the entries. A writer of another type is refused, also on a node that has a provider registered for it.

The owner's DID is kept in the controller's manifest. Every peer that registers this controller therefore checks entries the same way, including a relay that replicates the books. It runs in the browser and in Node.

```js
import { useAccessController } from '@orbitdb/core'
import AddressBookAccessController, { contactKey, createInvitation } from '@le-space/orbitdb-access-controller-decontact'

useAccessController(AddressBookAccessController)
const book = await orbitdb.open('/myAddressBook/…', { type: 'documents', AccessController: AddressBookAccessController() })

// invite Bob: he may then put { _id: contactKey(bob), owner: bob, invitation, … } into the book
const invitation = await createInvitation(ownerSigner, ownerDid, bobDid)
```

`createInvitation` takes the owner's key as a signer, `{ did, sign(bytes) }` (deContact passes the
Ed25519 identity of its passkey vault, `createSecretSigner` of
`@le-space/orbitdb-identity-provider-webauthn-did`), or as the 32-byte seed of the `did:key`. Either
way the signer's DID must be the owner's. `verifyInvitation` only reads the key out of the owner's
`did:key`, so it does not care which of the two made the invitation.

## Deletes that carry the invitation

A book without further rule takes a delete of `contact:<the writer's DID>` from that writer, invited or not. A book made with `deletes: 'invited'` takes it only with the owner's invitation for the writer, so nobody without an invitation appends an entry:

```js
import AddressBookAccessController, { DELETES_INVITED, deleteOperation } from '@le-space/orbitdb-access-controller-decontact'

// a new book that asks for it: the rule is kept in the controller's manifest
const book = await orbitdb.open('myAddressBook', { type: 'documents', AccessController: AddressBookAccessController({ deletes: DELETES_INVITED }) })

// Bob takes his card out, in any book: OrbitDB's own del(key) carries no invitation
await bobsCopy.addOperation(deleteOperation(bobDid, invitation))
```

- The rule is part of the book's address. A book opened by its address goes by its manifest, whatever the peer that opens it passes.
- A book cannot take the rule on later: every entry of a log is checked by it, and a delete written without an invitation before would be refused, with all that was written after it.
- A version of this package from before the rule takes a book that asks for it as one that does not.

## On an orbitdb-relay

```bash
RELAY_ACCESS_CONTROLLERS=@le-space/orbitdb-access-controller-decontact orbitdb-relay
```

Install the package next to orbitdb-relay, so the package name resolves from there.
