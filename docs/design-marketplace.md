# Business card designs from designers: free catalogues, commissions, escrow and reputation

A concept, not built yet. It continues [Business card templates](business-card-templates.md)
(0.6: designs, SVG import, own fonts) and [Contributing a business card design](templates/CONTRIBUTING.md)
(designs by pull request). Here a designer offers designs **from their own deContact**, free or
to order, and gets paid on delivery through an escrow contract, with a reputation of 1–10 that
stays on chain. The escrow of `Le-Space/simple-todo` `apps/escrow01` (escrow01.le-space.de) is
the reference; what of it is reused and what changes is in [escrow01: reuse](#escrow01-what-is-reused-and-what-changes).

## Goal

- **A designer offers designs without a shop or a server.** Their deContact keeps a catalogue;
  their browser and the relays serve it, peer to peer. Free designs come with their licence and
  their fonts; a person takes one into their own card in two taps.
- **A person can order a design** from a designer, with what they want (format, colours, their
  logo, languages), and pays **when it is delivered**: the money waits in an escrow contract
  until then.
- **The designer earns a reputation** of 1–10 from the people who paid them: kept on chain,
  readable by anybody, given only by the buyer of a completed order.
- **Nothing leaves the principles of deContact**: no operator, no account, end-to-end sealed
  where it is private, content-addressed where it is public.

## Roles

| Role         | Who                        | What they have                                               |
| ------------ | -------------------------- | ------------------------------------------------------------ |
| **Designer** | anybody with deContact     | a public catalogue of designs; an on-chain account (passkey) |
| **Buyer**    | anybody with deContact     | their own card; an on-chain account for paid orders          |
| **Reader**   | the buyer's contacts       | the card as today; nothing new                               |
| **Relays**   | Le Space's and anybody's   | carry and pin the catalogues; read nothing private           |
| **Arbiter**  | optional, chosen per order | decides a dispute (phase C)                                  |

## Phase A: a designer's catalogue, free designs

### What a design is: a package with a CID

A design is published as one **package**, addressed by its CID (dag-cbor, the codec deContact's
Helia already has; raw blocks for the files):

```js
package = {
	v: 1,
	name: 'Nocturne',
	category: 'music', // business, music, craft, …: what the catalogue groups by
	variants: [{ orientation: 'landscape', svg: CID }], // one or two, as a card's template
	fonts: [{ family: 'Cormorant Garamond', file: CID, licence: 'OFL-1.1', text: CID }],
	preview: CID, // a PNG of it filled with sample data
	licence: { id: 'CC-BY-4.0', text: CID, attribution: 'Design: …' },
	designer: 'did:key:z6Mk…', // who made it, and who signs the catalogue entry
	createdAt: '2026-12-01'
};
```

The CID makes a package what it says: whoever gets it can check every byte against it, and a
design never changes under the same CID. A new version is a new package.

### Where it lives: a catalogue in OrbitDB, served by Helia

- **The catalogue is a public OrbitDB documents database** of the designer:
  `/decontact-designs/<hash of their DID>`, writable by their DID only (the access controller of
  the address book, without the contacts). Unlike an address book it is **not sealed**: it is
  meant to be read by anybody. An entry is `{ _id, package: CID, name, category, formats,
preview: CID, licence, price? }`.
- **The designer's browser serves the blocks** with the Helia node every deContact already runs:
  bitswap answers whoever asks, over the relays' circuits or WebRTC, while the app is open.
- **The relays keep it available when the browser is closed.** orbitdb-relay already pins what a
  record names in `cid`, `contentCid`, `mediaCid` and the like (its media extraction, seen in the
  e2e relay's log). A catalogue entry names its package that way, so the relays replicate the
  catalogue and pin the packages. The designer "lets the browser run" for the first copy; after
  that the relays hold it.
- **Helia needs one addition:** the `raw` codec beside dag-cbor, for the SVG, font and PNG files
  (`p2p-operations.js` `createHeliaLight({ codecs })`). Blocks still come only from peers via
  bitswap, never from HTTP gateways.

### How a person finds and takes a design

1. **Finding:** the designer's QR code or link (`#/designs/<catalogue address>`), as a contact
   address is shared today; the designer's business card can carry it (`dc-social-website` today,
   a `designs` field later). A public index of catalogues comes later (phase D).
2. **Looking:** deContact opens the catalogue read-only, shows the previews by category, and
   renders a design **with the person's own card** before they take it, on their device.
3. **Taking:** the package is fetched by its CID (relays first, then the designer), checked
   against the CID, cleaned and checked as every import is (`card-template/import.js`,
   `scripts/check-template.mjs`), its licence shown in words, and taken on a tap that accepts it.
   It goes into the person's card as a template does today, with its source:
   `template = { v: 1, variants, fonts, source: { package: CID, catalogue, licence } }`.
   Readers need nothing new: the card carries its design as it does now.

### Licences

- **The licence travels with the package** (`licence.id` from SPDX where there is one, its text as
  a CID): CC0, CC-BY-4.0 (attribution shown on the card's sheet, not on the card), or "free for
  personal business cards, not for resale". A design without a licence is not offered.
- **Fonts keep their own licence.** Only fonts whose licence allows embedding and redistribution
  (SIL OFL, Apache 2.0) go into a package, cut to the design's sample letters at most for the
  preview; the person's own text is cut on their device, as deContact does with its own fonts.
  A commercial font is never in a package: the design names it, and the person adds it if they
  have a licence.
- **What deContact checks:** that a licence is there and readable, that fonts carry an allowed
  licence id. It cannot check that the designer had the right to publish; the catalogue says
  who published it, and a report path (phase D) handles abuse.

### Privacy and safety

- A catalogue is public on purpose; nothing of the designer's address book is in it.
- Fetching a package tells the designer's peer (or the relay) which peer asked for which CID.
  No HTTP gateway, no tracker; the same exposure as receiving a card today.
- A package is data: SVG cleaned to the allowlist, no scripts, size limits as for an import
  (128 KB a variant, 96 KB of fonts in the card).

## Phase B: ordering a design, paid on delivery

### The order, step by step

1. **Request.** In the designer's catalogue, _Order a design_: the buyer writes what they want
   (text, a sketch or their logo as an image, formats, languages, deadline). It goes to the
   designer **sealed**, peer to peer, as a contact request does today (`contact-protocol.js`), or
   as a task in a sealed list (escrow01's task keys: one order, one key).
2. **Quote.** The designer answers with a price, a delivery date and the licence of the result
   (usually: exclusive to the buyer). The terms are one document; its hash is the order's
   `termsHash`.
3. **Lock.** The buyer accepts: deContact locks the price in the escrow contract under
   `orderRef = sha256(order id, salt)` with the designer's account as beneficiary and the
   `termsHash`. One passkey prompt; no ETH needed (sponsored, as in escrow01).
4. **Deliver.** The designer publishes the package (sealed to the buyer until paid, or public if
   the licence says so) and calls `deliver(orderRef, packageCidHash)`.
5. **Accept or object.** The buyer sees the design filled with their own card. _Accept_ releases
   the money; _Object_ opens a dispute (phase C). Doing nothing for the review window (e.g.
   7 days) lets the designer **claim** the money: the designer is protected from a buyer who
   simply waits.
6. **Rate.** After release, the buyer may rate the designer once, 1–10, on chain.

### The contract: escrow01's, with an order's states

| escrow01 today (`ConfidentialTodoEscrow.sol`)                     | The order escrow                                                                                            |
| ----------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `lock(todoRef, beneficiary, encAmount, proof, deadline)`          | `lock(orderRef, designer, encAmount, proof, deliverBy, termsHash)`                                          |
| states `Locked → Released \| Refunded`                            | `Locked → Delivered → Released`; `Locked → Refunded` (not delivered by `deliverBy`); `Delivered → Disputed` |
| `release` by the creator, any time                                | `accept` by the buyer once delivered; `claim` by the designer after the review window                       |
| `refund` by the creator after the deadline, even if work was done | `refund` by the buyer only while not delivered after `deliverBy`                                            |
| no delivery                                                       | `deliver(orderRef, deliveryHash)` by the designer: what was delivered, by its CID's hash                    |
| no dispute                                                        | `dispute` by the buyer within the review window; `resolve(split)` by the order's arbiter (phase C)          |
| an immutable auditor who can decrypt every amount                 | no global auditor; an arbiter only for the orders that name one                                             |
| no ratings                                                        | `rate(orderRef, score)`: see below                                                                          |

**Reputation, on chain.** In the escrow or beside it, reading its state:

```solidity
// once per order, by its buyer, only after it was released (accepted or claimed)
function rate(bytes32 orderRef, uint8 score) external; // 1..10
mapping(address designer => Reputation) public reputationOf; // { uint64 count; uint64 sum; }
event Rated(address indexed designer, address indexed buyer, bytes32 orderRef, uint8 score);
```

The average is `sum / count`, shown with the count ("8.7 from 23 orders"). A rating can only
come from a paid, completed order, so it cannot be given without paying.

### Money, and what stays private

- **Currency.** escrow01 uses Zama's confidential `cUSDT` test token on Sepolia (ERC-7984,
  amounts encrypted with FHE). For real orders: a stablecoin on a network the buyers have
  (mainnet USDC on an L2, or Zama's confidential token once on mainnet).
- **Amounts private, reputation public.** With FHE the price stays between buyer and designer;
  the reputation counts orders, not money. That is the point of tension: a reputation weighted
  by price would need the price public. Proposal: unweighted, with a public **minimum order
  value** checked under FHE (an encrypted `ge`, only the yes/no made public) so that a rating
  costs at least that much.
- **What is public anyway:** the buyer's and the designer's accounts, the time of each step, the
  `orderRef`. Good for a reputation, a trace of who ordered from whom; a buyer may use an account
  for orders only.

### Identity: the DID and the account

- deContact's identity is an **Ed25519 `did:key` from the vault's root**; escrow01's is the
  passkey's own **P-256 `did:key`**, whose key is the admin of a Calibur (EIP-7702) account.
  The passkey that opens deContact's vault is a P-256 credential too, so it can be the admin of an
  account the same way; the link to the Ed25519 DID is made by a signature.
- **Account directory** (escrow01's `account-directory.js`): each DID publishes
  `{ address, chainId }` in an OrbitDB store only it can write; before paying, the buyer checks
  on chain that the address is a Calibur account whose admin is the designer's passkey key, and
  that the Ed25519 DID signed the link. Either check alone could be faked.
- **One passkey prompt** per lock, accept, claim or rating; gas is sponsored (escrow01: Openfort
  paymaster with a sponsoring policy).

## Phase C: disputes

- An order may name an **arbiter** (a DID with an account) the designer and buyer both accept,
  e.g. a designers' guild, or Le Space for a start. The arbiter sees the terms and the delivery
  (sealed to them when the order names them) and splits the amount (`resolve(orderRef, toDesigner)`).
- Without an arbiter: a dispute ends in a refund to the buyer if the designer does not answer,
  else after a second, longer window in a 50 : 50 split. Simple rules beat no rules.
- A disputed order can be rated only after it is resolved.

## Phase D: an index, and abuse

- A public **index of catalogues** (an OrbitDB store anybody may append to, entries signed by the
  catalogue's DID), with categories and the on-chain reputation beside each designer.
- **Reports:** a design that copies a brand or another designer is reported with a reason; the
  index hides it after enough reports from distinct accounts with completed orders. The
  catalogue itself stays the designer's: deContact cannot take it down, only stop listing it.

## escrow01: what is reused and what changes

From the analysis of `Le-Space/simple-todo` `apps/escrow01` (code as of `6a012fa`).

| Part                                                                                               | Use                                                                                                                     |
| -------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Passkey → Calibur v1.0.0 (EIP-7702) account, `@le-space/passkey-wallet`, ERC-4337 user ops         | **as is**: one prompt per step, no ETH                                                                                  |
| Openfort bundler and paymaster (`chain/clients.js`), publishable key only                          | **as is** for a test network; a sponsoring policy limited to the marketplace's contracts for real use                   |
| Account directory with the on-chain admin check (`chain/account-directory.js`, `isPasskeyAccount`) | **reuse**, renamed (`decontact-account-v1`), plus the Ed25519 DID's signature of the link                               |
| `BudgetService` interface with `fake` and `zama` services (`budget-service.js`)                    | **pattern** for an `OrderService`: the fake one for the e2e tests, as escrow01 does                                     |
| `budget.js` state machine (`canReleaseBudget` …)                                                   | **pattern**, with the order's states                                                                                    |
| Zama client and the 24 h read key sealed with the PRF (`zama-client.js`, `read-key-seal.js`)       | **reuse** if amounts stay confidential                                                                                  |
| Sealed lists with task keys (`sealed/`)                                                            | **reuse** for the order's private conversation and the sealed delivery; deContact's own sealing (lib/encryption) may do |
| `ConfidentialTodoEscrow.sol`                                                                       | **extend**: order states, `deliver`, `accept`, `claim`, `dispute`, `termsHash`, no global auditor, `rate`               |
| Refund in the UI                                                                                   | **missing** in escrow01 (its security notes, open issue 4); needed here                                                 |
| Ratings, reputation, licences, catalogues                                                          | **new**: nothing of it in escrow01                                                                                      |

**Where escrow01 is weak for this, and the change:**

- The beneficiary has no claim: a creator can wait for the deadline and refund after the work
  was done. → `deliver` plus a review window and `claim`.
- A lock from too small a balance locks an encrypted 0 without failing; escrow01 reads the amount
  back after two blocks. → keep that read-back, and refuse to mark an order "paid" before it.
- The auditor is one hard-coded development key that can decrypt every amount. → none, or an
  arbiter per order.
- Testnet only: mock token with a public mint, no audit of the escrow, FHE library older than the
  network's, and a paymaster policy that sponsors anything. → an audit and a real token before any
  money that is not test money.
- Costs and time measured on Sepolia: an account about 800k gas and 18 s, a first lock 1.16M gas
  and 54 s, a release 550k gas and 24 s. Fine for orders, slow for anything frequent.
- Central services it leans on: Openfort, Zama's relayer and KMS (outages seen), public RPCs.
  None holds data, each can stop a step.

## Phases

| Phase | What                                                                                            | Needs                                             |
| ----- | ----------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| A1    | Designs in the app's own library, with their CIDs (the built-in ones, Le-Space, the musicians') | nothing new                                       |
| A2    | A designer's catalogue: publish, open by link, take a free design with its licence              | `raw` codec in Helia; catalogue store; relays pin |
| B     | Orders paid on delivery, on a test network, with the fake service in the e2e tests              | order escrow contract; escrow01's wallet stack    |
| B2    | Reputation on chain, shown in the catalogue                                                     | `rate`; reading it in the app                     |
| C     | Disputes with an arbiter                                                                        | `dispute`, `resolve`                              |
| D     | An index of catalogues; reports                                                                 | index store; rules                                |
| Real  | A real token, an audit, a limited paymaster policy                                              | money, time, an auditor                           |

## Open questions

- **Network and token** for real orders, and who pays the gas once it is not test money.
- **Confidential amounts (FHE) or public prices?** Public prices are simpler and make a
  value-weighted reputation possible; FHE keeps prices private and costs time and gas.
- **Fees:** none, or a small one to the arbiter pool.
- **Sybil resistance of ratings:** a minimum order value, distinct buyers only, or the age of the
  buyer's account.
- **Who may be an arbiter**, and whether Le Space wants to be the first one.
- **The designer's and the buyer's privacy on chain:** separate accounts for orders?
