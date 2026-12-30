import { createHeliaLight } from "helia";
import { withLibp2pLight } from "@helia/libp2p";
import { withBitswap } from "@helia/bitswap";
import * as dagCbor from "@ipld/dag-cbor";
import { IPFSBlockStorage, useAccessController } from '@orbitdb/core';
import { LevelBlockstore } from "blockstore-level"
import { LevelDatastore } from "datastore-level";
import { MemoryBlockstore } from "blockstore-core/memory";
import { MemoryDatastore } from "datastore-core/memory";
import { get } from 'svelte/store';
import { createLibp2pConfig, PUBLIC_RELAY_TAGS, RELAY_TAGS, seedNodes } from "../../config.js";
import { createRelayBook, forgetPeersOfEarlierStarts, relaysOf, tellRelay } from "./relay-book.js";
import { browserHasWebRTC } from "./webrtc-support.js";
import { startPeerConnectivity } from "./peer-connectivity.js";
import { noteRelaySearch, watchRelaySearch } from "./relay-search.js";
import { watchWake } from "./wake.js";
import { watchPeers, CIRCUIT_RELAY_HOP_PROTOCOL } from "./peer-watch.js";
import { OWN_RELAY_TAG, addressesOf, hasRoomFor, relayIn, saveOwnRelays, withRelay, withoutOwn, withoutRelay } from "./own-relays.js";
import { CONTACT_RELAY_TAG, contactRelays, relaysOfCard, relaysToAdopt, withRelays } from "./card-relays.js";
import { relayOfCode } from "./contact-address.js";
import { multiaddr } from "@multiformats/multiaddr";
import { peerIdFromString } from "@libp2p/peer-id";

import {
    libp2p,
    helia,
    orbitdb,
    myAddressBook,
    aboutContact,
    cardArrivedAt,
    cardRecipients,
    circles,
    myDesigns,
    dbMyAddressBook,
    subscription,
    connectedPeers,
    browserOnline,
    networkState,
    onRelay,
    peerList,
    followList, dbMessages, syncedDevices,
    useWebRTC,
    webRTCRunning,
    myRelays,
    exchangesWaiting,
    invitationDelivery,
    invitationTaken,
    invitationWithdrawn,
    invitersKnown,
    exchangesGiven,
    postAnswers,
    postLinks
} from "../../stores.js";

import { confirm } from "../components/addressModal.js"
import { notify, sha256 } from "../../utils/utils.js";
import { t } from "#lib/i18n/index.js";
import { getIdentityAndCreateOrbitDB } from "#lib/network/getIdendityAndCreateOrbitDB.js";
import AddressBookAccessController, { contactKey, createInvitation, deleteOperation, publicKeyFromDid } from '@le-space/orbitdb-access-controller-decontact';
import { contactsFor, signList, tellList } from './circle-list.js';
import { sealedBook } from "../encryption/sealed-book.js";
import { createPairwise } from "../identity/pairwise.js";
import { createOrbitDBFor, identityFor } from "../identity/vault-directory.js";
import { DocumentsWithWriter, writeAs } from "./book-writer.js";
import { contactsBefore, createMovesOffered, moveStep, offersIn, withoutMoved } from "./moves.js";
import { designChangedOn, designsToAdd, isMyDesign, myDesignsOf, placesUsing, sameDrawing, takeOverOf, withDesignEntries } from "#lib/card/my-designs.js";
import { aboutContacts, circleOnly, isAbout, isWithheld, withCircle, withNote, withBusinessCard, withOffer, withOfferSeen, withWithheld } from "#lib/card/about.js";
import { newOffer, offerOf, offersFor } from "#lib/card/design-offer.js";
import { recipientsNotListed } from "#lib/card/recipients.js";
import { mergedAbout } from "#lib/card/duplicates.js";
import { CIRCLES_KEY, businessCardOfContact, circlesOf, fieldsOf, movedMembers } from "#lib/card/circles.js";
import { appsFor } from "#lib/card/card-apps.js";
import { cardForContact, withMainBusinessCard } from "#lib/card/business-cards.js";
import { MAX_SET_DESIGNS, designOf, setOf, setPart, withDesignAsBusinessCard, withDesignFor } from "#lib/card/design-set.js";
import { ownCardOf, withOneOwnCard } from "#lib/card/own.js";
import { earlierBusinessCards } from "#lib/card/earlier-business-cards.js";
import {
    ONBOARDING_TOKEN_TTL_MS,
    POST_LINK_DAYS,
    answerAgeOf,
    replyAgeOf,
    REQUEST_ADDRESS,
    codeChoiceOf,
    createOnboardingToken,
    createOnboardingTokenStore,
    createReplayGuard,
    openMessage,
    redeemOnboardingToken,
    sealMessage,
    verifyOnboardingToken
} from "./contact-messages.js";
import { EXCHANGE_RETRY_MS, createExchangeStore, exchangeNeeds } from "./exchanges.js";
import { isLinkKey, mailboxIdOf, newLinkKey, openAnswer, openDesign, openFormClosed, openFormOffer, openFormValues, openOffer, openReply, openTaken, openWithdrawn, sealAnswer, sealDesign, sealFormClosed, sealFormOffer, sealFormValues, sealOffer, sealReply, sealTaken, sealWithdrawn, takenMark } from "./link-mail.js";
import { mailOf, openMailbox, openNamedMailbox } from "./link-mailbox.js";
import { createLinkOutcomes, isCardOf, nameOf } from "./link-outcomes.js";
import { createArrivals } from "./arrivals.js";
import { createCardTimes } from "#lib/contacts/card-times.js";
import { stamped } from "#lib/card/updated.js";
import { liftRevocation, removedUs, revoke, revokedDids, withoutRevoked } from "./revocations.js";
import { copiesToForget, deleteCopy, localBooks } from "./removed-books.js";
import { LEAVE_WITHIN_MS, catchUp, leaveWith, relayHolding } from "./relay-heads.js";
import { createOwedCards, owedStep } from "./card-owed.js";
import { vaultLogs } from "#lib/identity/session.js";
import { answeredBefore } from "./answered.js";
import { answerContactRequests, deliverContactRequest } from "./contact-protocol.js";
import { devicesOf, withDevice } from "./devices.js";
import { addressBookOwner } from "./book-owner.js";
// localStorage, held in memory while the identity is temporary (#97)
import { deviceStorage } from "#lib/identity/held-storage.js";
import { base64url } from "multiformats/bases/base64";
import { MemoryStorage } from "@orbitdb/core";
import { appUrl } from "#lib/app-url.js";
import { newRoot, signerOfRoot } from "#lib/identity/vault.js";
import { TemplateRefused, checkFormValues, parseTemplateCid, readTemplate, templateCidOf } from "#lib/forms/form-template.js";
import { patternAnswers } from "#lib/forms/pattern-match.js";
import { cardOfForm } from "#lib/forms/form-card.js";
import { FORM_LINK_DAYS, formLinkOf } from "#lib/forms/form-link.js";
import { formLinksOf, templatesOf } from "#lib/forms/form-store.js";
import { neutralTemplateCid, neutralTemplateFile } from "#lib/forms/neutral-template.js";
import { formLinks as formLinkList, formTemplates as formTemplateList } from "#lib/forms/forms-state.js";
import { activeBusinessCardOf, keepActiveBusinessCard } from "#lib/card/active-business-card.js";
import { adoptActiveCircle, cardBecameMain, followCard } from "#lib/card/active-circle.js";
import { createPendingMerges } from "./pending-merges.js";
import { thumbnailOf } from "#lib/photo/photo.js";
import { collectionBlocks } from "#lib/card/design-collection.js";
import { withoutValues } from "#lib/card-template/neutral.js";
import { withPublished } from "#lib/card/published-collections.js";
import { withOpened, withoutOpened } from "#lib/card/opened-collections.js";
import { OWN_COLLECTIONS } from "#lib/card-template/collections.js";
import { coverOf, melodyOf, variantsOf } from "#lib/card-template/builtins.js";
import { fetchBlock, putBlocks, readCollection } from "./design-blocks.js";
import { startConnectedApps, stopConnectedApps } from "#lib/apps/apps.js";
import { APP_NAME } from "#lib/instance.js";

// made as the network starts: a Level store opens its IndexedDB as soon as it is made, and the
// form page (lib/forms) keeps nothing in the browser
let blockstore
let datastore

/** the newest verified request of each sender that we have not answered yet: sender -> { request, receivedAt } */
const pendingRequests = new Map();
/**
 * At most this many senders' requests wait, and at most this many from one peer: anybody
 * who knows our DID and device can send requests, each under a DID of their own making.
 * A sender's app resends until it is answered, so one that does not fit comes again.
 */
const MAX_PENDING = 64;
const MAX_PENDING_PER_PEER = 3;
/** requests answered at once, each with at most one dialog */
const MAX_ANSWERING = 3;
/**
 * The answers to our links for a post (#298) that wait for the person's choice in one list on
 * Exchange, instead of a dialog each: sender -> { request, nonce, circle, businessCard,
 * askedBack, receivedAt }. In memory only: their apps resend until answered, and an answer
 * left in a link's mailbox stays there, untaken, until it is decided on (readMailNow), so the
 * list is whole again after a reload.
 */
const postAnswersWaiting = new Map();
/** at most this many wait: anybody with the link can answer, under DIDs of their own making */
const MAX_POST_ANSWERS = 64;
/** the answers in the mailboxes of our links for a post read on this page, by the hash of their entry */
const postMailRead = new Set();
/** the mail of each sender in those mailboxes, taken once their answer is decided on: sender -> [{ nonce, hash }] */
const postMailOf = new Map();
/** the senders whose answer to a link for a post is being carried out */
const decidingPost = new Set();
/** "answers wait on Exchange" is said at most once in this long */
const POST_ANSWERS_NOTICE_MS = 30_000;
let postAnswersToldAt = 0;
/** how long the two blocks that say whose a book is may take to arrive */
const BOOK_CHECK_TIMEOUT_MS = 30_000;
/** senders whose request we are answering (at most one dialog per sender) */
const answering = new Set();
/** when we last answered each sender */
const answeredAt = new Map();
/** "sender token" of invitation link requests we answered in the dialog: their resends ask nobody again */
const answeredLinks = new Set();
/** the timestamp of each sender's request we answered in the dialog, by their clock: its resends ask nobody again (answered.js) */
const answeredRequests = new Map();
/** the timestamp of our own latest request to each recipient: what our resends name (answered.js) */
const requestedAt = new Map();
const replayGuard = createReplayGuard();
/** what became of the codes we showed, as the inviter (link-outcomes.js) */
const linkOutcomes = createLinkOutcomes();

/**
 * What became of the codes we showed (link-outcomes.js): we took the code of whoever scanned
 * one ('taken'), they have our card ('given'), their card arrived back ('complete'), or a
 * request went into the request dialog ('asked'). The QR dialog and the notices listen.
 *
 * @param {(event: import('./link-outcomes.js').LinkEvent) => void} listener
 * @returns {() => void} stops listening
 */
export const onLinkOutcome = (listener) => linkOutcomes.subscribe(listener);

/** the contacts whose card arrived in our book since we last looked (arrivals.js, #99) */
const arrivals = createArrivals();

/**
 * A contact's card arrived in our book, whatever brought it: their answer to our request,
 * their card from a relay, an exchange of another device of ours. Not for the card a code we
 * showed waits for: onLinkOutcome's 'complete' says that. The notices listen.
 *
 * @param {(event: import('./arrivals.js').ArrivalEvent) => void} listener
 * @returns {() => void} stops listening
 */
export const onContactArrived = (listener) => arrivals.subscribe(listener);

/**
 * The inviter whose link is open in the onboarding view (#86): their requests wait for our
 * choice (heldInvitations), and no request dialog appears until the view is left.
 */
let onboardingWith
/** the newest request of an inviter that waits for our choice: inviter -> request */
const heldInvitations = new Map();
let releaseDialogs
/** resolves once request dialogs may appear */
let dialogsAllowed = Promise.resolve()

let _libp2p; /** @type {import('libp2p').Libp2p} Value of to the libp2p store variable containing the libp2p instance*/
/** the loop that keeps the relays and the other browsers connected (peer-connectivity.js) @type {((() => void) & { reconnect: () => Promise<void> }) | undefined} */
let _connectivity
/** stops watching for the app being back (wake.js) @type {(() => void) | undefined} */
let _stopWake
libp2p.subscribe((val) => {
    _libp2p = val
});

/**
 * The device of each DID we heard from: the peer their request came from
 * (contact-protocol.js). Our answers and our own requests go there.
 */
const peerOf = new Map();

/**
 * The relay a code named for a DID (#234, contact-address.js): an invitation link we opened,
 * a contact address we scanned. Their device is asked through it, and the placeholder for
 * their card names it, so that this device stays connected to it like to a relay a contact's
 * card names (card-relays.js), until their card says where they are.
 *
 * @type {Map<string, import('./own-relays.js').OwnRelay>}
 */
const relayOf = new Map();

/** notes the relay a code named for `did`; what is no relay address a browser may dial is left out */
function noteRelayOf(did, relay) {
    const named = typeof relay === 'string' ? relayOfCode(relay) : relay
    if (named?.id && Array.isArray(named.addresses) && named.addresses.length > 0) relayOf.set(did, { id: named.id, addresses: named.addresses })
    return relayOf.get(did)
}

/** the addresses of the relays `did` named: in a code, on their card, on our placeholder for it */
function namedRelaysOf(did) {
    const card = _myAddressBook?.find((it) => it.owner === did)
    const relays = [relayOf.get(did), ...relaysOfCard(card)].filter(Boolean)
    return [...new Set(relays.flatMap((relay) => relay.addresses))]
}
/** the recipients our request reached: the app resends no more (startInvitationCheckWorker) */
const delivered = new Set();
/** whether requests are answered (the end-to-end tests turn it off: an app in the background) */
let answeringRequests = true;

/**
 * Starting libp2p and Helia. The address book starts once the vault is open and the
 * identity known (startAddressBook).
 * @returns {Promise<void>}
 */
/**
 * @param {{ memory?: boolean }} [options] memory: blocks and peer records in memory only, for
 *   the form page (lib/forms), which keeps nothing in the browser of whoever fills it in
 */
export async function startNetwork({ memory = false } = {}) {
    blockstore = memory ? new MemoryBlockstore() : new LevelBlockstore("./helia-blocks")
    datastore = memory ? new MemoryDatastore() : new LevelDatastore("./helia-data")

    // Helia 7 is composed: blocks come only from peers via bitswap, never from
    // public HTTP gateways (createHelia's default would ask them for every CID).
    // OrbitDB stores entries, heads and manifests as dag-cbor.
    // withLibp2pLight creates libp2p from our config on start, without the
    // defaults withLibp2p would add (public bootstrap nodes, DHT, delegated routing).
    // Two browsers often reach each other only through the relay (WebRTC may fail behind NAT),
    // so bitswap, like gossipsub, also runs on the limited relayed connection.
    // Relays: the ones the person entered (Settings → Network, own-relays.js), the configured
    // ones (VITE_SEED_NODES) and Le Space's on Aleph, which libp2p dials by itself once
    // started, the person's own first; the app does not wait for Aleph to answer.
    // a browser without WebRTC (webrtc-support.js) starts as with the switch off
    const webRTCEnabled = get(useWebRTC) && browserHasWebRTC()
    const relaySettings = testRelays()
    const own = get(myRelays)
    // a relay entered as the person's own is dialled once, as theirs
    const configured = withoutOwn(relaySettings.relays ?? seedNodes, own)
    // libp2p's peer records of earlier starts only hid the relays' addresses after an hour
    // (relay-book.js); the relays come again from Aleph and the two lists
    await forgetPeersOfEarlierStarts(datastore).catch((e) => console.log('could not forget the peers of earlier starts:', e?.message))
    for (const { id, addresses } of own) tellRelay(id, addresses)
    for (const [id, addresses] of relaysOf(configured)) tellRelay(id, addresses)
    _helia = await withBitswap(
        withLibp2pLight(
            createHeliaLight({ blockstore, datastore, codecs: [dagCbor] }),
            createLibp2pConfig({ webRTC: webRTCEnabled, ...relaySettings, relays: configured, ownRelays: addressesOf(own) })
        ),
        { runOnLimitedConnections: true }
    ).start();
    _libp2p = _helia.libp2p
    // the app's own design collections (#240), made from its bundle: bitswap serves them to whoever asks
    void holdOwnCollections().catch((error) => console.log('could not hold the app\'s design collections:', error?.message))
    webRTCRunning.set(webRTCEnabled)
    libp2p.set(_libp2p)
    helia.set(_helia)
    window.helia = _helia
    networkUp(_helia)

    // the header shows peers, not connections: "Swarm connected" means a peer besides the relay
    const countPeers = () => connectedPeers.set(_libp2p.getPeers().length)
    countPeers() // libp2p already dialled the seed nodes while Helia started
    _libp2p.addEventListener('peer:disconnect', countPeers);
    _libp2p.addEventListener('connection:open',  async (c) => {
        console.log("connection:open",c.detail.remoteAddr.toString())
        countPeers()
        // only once our book is open: before, the store holds its first value, an empty list
        if(_connectedPeers>1 && typeof _dbMyAddressBook?.all === 'function')
            await getAddressRecords();
    });
    _libp2p.addEventListener('connection:close', (c) => {
        console.log("connection:close",c.detail.remoteAddr.toString());
        countPeers()
        // a relay of our own that went is told whose books to keep again when it is back (#273)
        const peer = c.detail.remotePeer
        if (_libp2p.getConnections(peer).length === 0) _toldRelays.delete(peer.toString())
    });

    // what "Show my code" and Exchange's status line read (#110): the relays of the peer list the
    // header shows (peer-list.js), and whether one holds a reservation for us, a /p2p-circuit
    // address through which the other phone reaches this one
    let relays = 0
    const updateNetworkState = () => {
        const reachable = _libp2p.getMultiaddrs().some((ma) => ma.toString().includes('/p2p-circuit'))
        networkState.set({ started: true, relays, reachable })
    }
    updateNetworkState()
    _libp2p.addEventListener('self:peer:update', updateNetworkState)
    watchPeers(_libp2p, {
        relayTags: RELAY_TAGS,
        onChange: (peers) => {
            peerList.set(peers)
            relays = peers.filter((peer) => peer.kind === 'relay').length
            updateNetworkState()
        }
    })

    // what the search for relays did, for the header's toggletip (relay-search.js)
    watchRelaySearch(_libp2p, { relayTags: RELAY_TAGS })
    // a relay we lost is dialled by the addresses we were told, and its record kept dialable
    const relayBook = createRelayBook(_libp2p)
    _connectivity?.()
    _connectivity = startPeerConnectivity(_libp2p, {
        webRTC: webRTCEnabled,
        relayTags: RELAY_TAGS,
        onRelay: noteRelaySearch,
        relayBook,
        // as the list is now: a relay entered a moment ago gets its reservation without a reload
        // and the relay of a code we read, while we wait for that person's card (#234): their
        // answer comes through their own relay, so this device takes a place there
        ownRelays: () => new Set([...get(myRelays).map((relay) => relay.id), ..._awaitedRelays]),
        // the relays our contacts' cards name: kept connected, no reservation (card-relays.js)
        contactRelays: () => new Set([..._contactRelays.keys()].filter((id) => !_awaitedRelays.has(id))),
        letGo: () => _letGo
    })
    _libp2p.services.alephRelays?.addEventListener('peer', (event) => {
        const id = event.detail.id.toString()
        console.log(`relay from Aleph: ${id} (${event.detail.multiaddrs.length} addresses)`)
        tellRelay(id, event.detail.multiaddrs)
        relayBook.keepDialable(id).catch((e) => console.log(`could not renew relay ${id}:`, e?.message))
        // a relay every app knows is no contact's alone: it may hold our reservation
        if (_contactRelays.has(id)) void followRelaysOfCards()
    })
    // the network, the page or the device is back: connected again at once (wake.js)
    _stopWake?.()
    _stopWake = watchWake({
        onWake: (reason) => void reconnectNetwork(reason),
        onOnline: (online) => browserOnline.set(online)
    })
}

/**
 * Connects again now: the app is back (wake.js says why), or the person chose Reconnect in the
 * header's toggletip or in Settings → Network ('asked'). Nothing waits out an earlier failure,
 * a connection that no longer answers is ended, and the relays are dialled (peer-connectivity.js).
 * The relays are the ones this start knows: Aleph is not asked again here.
 *
 * @param {string} [reason]
 * @returns {Promise<void>} once the open connections were looked at and the dials have begun
 */
export async function reconnectNetwork(reason = 'asked') {
    const connectivity = _connectivity
    if (!connectivity) return
    console.log(`connecting again: ${reason}`)
    await connectivity.reconnect().catch((e) => console.log('could not connect again:', e?.message))
}

/**
 * Starting OrbitDB with the identity of the passkey vault, replication of my address book
 * with my other devices and the contact requests of others.
 *
 * Every document in an address book is sealed to the book's owner, and every request to
 * its recipient (#59, lib/encryption): `keys` opens what was sealed to us.
 *
 * @param signer the identity: `{ did, sign }` of the vault's root (lib/identity/vault.js)
 * @param keys the identity's X25519 pair (vault.js `encryptionKeysOf`)
 * @returns {Promise<void>}
 */
export async function startAddressBook(signer, keys) {
    _signer = signer
    _keys = keys
    _pairwise = createPairwise({ me: signer.did, keys })
    _writers.clear()
    _capable.clear()
    _toldRelays.clear()
    _ourContacts = []
    _before = new Set()
    _theirOffers = new Map()
    _ourOffers.clear()
    _movedOurs.clear()
    _orbitdb = await getIdentityAndCreateOrbitDB(signer, _helia)
    orbitdb.set(_orbitdb)
    window.orbitdb = _orbitdb

    // contact requests come peer to peer, on deContact's own protocol: no topic, nothing
    // for a relay or a third peer to subscribe to (contact-protocol.js)
    await answerContactRequests(_libp2p, (text, from) => {
        // an app in the background answers nothing: no receipt (the end-to-end tests' pause)
        if (!answeringRequests) throw new Error('not answering requests')
        return handleMessage(text, from).catch((error) => {
            if (error?.name === 'NoRoom') throw error
            console.log("could not handle a contact message:", error?.message)
            return false
        })
    })

    /**
     * My Address Book (with own contact data and contact data of others
     */
    useAccessController(AddressBookAccessController)
    const myIdentityHash = await sha256(_orbitdb.identity.id)
    let myDBName = "/myAddressBook/"+myIdentityHash

    _dbMyAddressBook = bookOf(await _orbitdb.open(myDBName, {
        type: 'documents',
        sync: true,
        AccessController: AddressBookAccessController()
    }))

    logSyncErrors(_dbMyAddressBook)
    // another book (another identity): its first look tells nobody anything (arrivals.js)
    arrivals.forget()
    mailboxes.clear()
    designMailboxes.clear()
    mailedCards.clear()
    leftReplies.clear()
    postAnswersWaiting.clear()
    postMailRead.clear()
    postMailOf.clear()
    decidingPost.clear()
    showPostAnswers()
    await sealWhatWasPlain(_dbMyAddressBook)
    // the links opened before the book was: what their inviters' apps can do (#273). Before anybody
    // hears that the book is open: the link's page then writes the place for the inviter's card
    // (writePlaceholder), which has to lie where the invitation we send says it does
    for (const exchange of exchanges().all()) if (exchange.pairwise === true) noteCapable(exchange.inviter)
    dbMyAddressBook.set(_dbMyAddressBook)
    window.mydb = _dbMyAddressBook
    // the end-to-end tests' hook (#81): only in a build for them, never in production
    if (import.meta.env.VITE_E2E === 'true') {
        (await import('./e2e-hook.js')).installE2EHook(_orbitdb, {
            // an app in the background: its peer does not answer the protocol
            pauseRequests: () => (answeringRequests = false),
            resumeRequests: () => (answeringRequests = true),
            // a message of the test's own making, delivered as the app delivers requests
            deliver: async (peer, text) => deliverContactRequest(_libp2p, peer, text, { relayPeers: await relayPeerIds() }),
            // a book as the app opens it, and a write as the page's own DID or the one it has in that book (#273)
            open: (address) => (address === _dbMyAddressBook.address ? _dbMyAddressBook.raw : openBook(address)),
            ourDidIn,
            didInOurBook: (contact) => _pairwise.didInOurBook(contact),
            // this page as an app from before #273, until told otherwise (tests/ContactsMove.spec.js)
            older: async (on) => {
                _older = on === true
                if (_older) _capable.clear()
                await getAddressRecords()
            },
            as: async (db, did, write) => {
                if (db === _dbMyAddressBook.raw) return write()
                return writeAs(db, await writerOf({ bookOwner: db.access?.owner, address: db.address }, did), write)
            }
        })
    }
    // the links opened before the book was: whether we had their inviters already (#263), before
    // anything of theirs is asked for or read from a mailbox
    await lookForInviters()
    await getAddressRecords()
    // what waits for us in the mailboxes of our links, and of the links we opened (#163)
    void readLinkMail()
    // our links for a post that still work, for the start screen (#298)
    showPostLinks()
    // the apps paired with this address book reach its cards while it is open (lib/apps)
    startConnectedApps({ libp2p: _libp2p, name: APP_NAME, signer, cards: () => _myAddressBook ?? [], storage: deviceStorage, forms: formsForApps(_orbitdb.identity.id), addCard: addCardFromApp, mailboxes: mailboxesForApps() })
        .catch((error) => console.log('connected apps did not start:', error?.message))
    // the form templates of this identity, deContact's own among them, and its form links (lib/forms)
    addOwnTemplate(_orbitdb.identity.id)
        .then(showForms)
        .catch((error) => console.log('could not read the form templates:', error?.message))

    // this device in our own card, once the books we keep our card in are open (devices.js)
    initReplicationBackup(_orbitdb.identity.id).then(() => ensureOwnDevice())
        // a change of our card that an earlier start could not write into a book (card-owed.js);
        // naming this device just tried every book
        .then((named) => named || writeOwedCards())
        // the copies of books whose owner we removed, left by an earlier start (removed-books.js)
        .then(() => forgetCopiesOfRemoved())
        .catch((error) => console.log('could not look for copies of removed contacts\' books:', error?.message))

    void retryExchanges() // the links we opened before a reload
    startInvitationCheckWorker()
    _dbMyAddressBook.events.on('join', async (peerId, heads) => {
        console.log(`db replicated (join event received) peerId: ${peerId}`,heads)
        syncedDevices.set(true)
        getAddressRecords()
    })

    _dbMyAddressBook.events.on('update', async () => {
        getAddressRecords()
    })
}

/**
 * OrbitDB reports sync errors (e.g. a peer we reach only through the relay, where the
 * head exchange can't open a stream) as 'error' events; an EventEmitter throws an
 * 'error' nobody listens to.
 */
function logSyncErrors(db) {
    if (db.events.listenerCount('error') === 0) {
        db.events.on('error', (e) => console.log(`sync error on ${db.address}:`, e?.message))
    }
}

export async function close() {
    clearTimeout(_tellAgain)
    _stopWake?.()
    _stopWake = undefined
    _connectivity?.()
    _connectivity = undefined
    await stopConnectedApps().catch(() => {})
    await forgetForm()
    await _orbitdb?.stop()
    await _helia?.stop();
}

/**
 * A request arrived from the peer `from`. Anything that is not a request signed by its
 * sender, for us, recent and not seen before is dropped (contact-messages.js).
 *
 * @param {{ maxAgeMs?: number, claim?: string }} options for a request that waited in a link's
 *   mailbox: how old it may be, and the link's token it takes at once
 * @returns {Promise<boolean>} whether it was a request for us: the receipt says so
 */
async function handleMessage(text, from, { maxAgeMs, claim } = {}) {
    const opened = await openMessage(text, { me: _orbitdb?.identity?.id, keys: _keys, ...(_older ? {} : { ourDidIn: (owner) => _pairwise.ourDidIn(owner) }), ...(maxAgeMs ? { maxAgeMs } : {}) })
    if (!opened.ok) {
        console.log(`dropped contact message${opened.sender ? ` from ${opened.sender}` : ''}: ${opened.reason}`)
        return false
    }
    const request = opened.message
    // their app invites and writes under a DID per relationship (#273): so do we, for them
    if (request.pairwise === true) noteCapable(request.sender)
    // the device of the sender: where our answer goes (none for a request that waited in a mailbox)
    if (from) peerOf.set(request.sender, from)
    if (!replayGuard.firstTime(request)) {
        console.log(`dropped contact message from ${request.sender}: seen before`)
        return true
    }
    // the answers in a link's mailbox, in the order they were left: the first owns the link,
    // whichever is answered first (each sender's is answered on its own, #163)
    if (claim !== undefined && request.onBoardingToken === claim) {
        const claimed = await redeemOnboardingToken(claim, { inviter: _orbitdb?.identity?.id, invitee: request.sender, store: onboardingTokens() })
        if (claimed.ok) {
            noteLinkUser(request)
            // the link is theirs from here on: the dialog that still shows its code closes
            tookLink(request, claimed)
        }
    }
    // keep only the newest request of each sender
    const queued = pendingRequests.get(request.sender)
    if (queued && queued.request.timestamp > request.timestamp) return
    if (!queued && !roomFor(from)) {
        console.log(`dropped contact message from ${request.sender}: too many requests waiting`)
        // no receipt: their app sends it again later
        throw Object.assign(new Error('too many requests waiting'), { name: 'NoRoom' })
    }
    pendingRequests.set(request.sender, { request, from, receivedAt: Date.now() })
    processMessageQueue()
    return true
}

/**
 * The end-to-end tests choose the relays of each browser (tests/TwoRelays.spec.js): in
 * localStorage `decontact.e2e.relays`, `{ use: [<relay multiaddr>], deny: [<relay peer id>], aleph: true }`,
 * the relays to dial, the ones its network cannot reach, and whether to look on Aleph too (the
 * test answers in Aleph's place). Only in a build for the tests: a
 * production build has neither the branch nor the key (scripts/test-hooks.js).
 */
function testRelays() {
    if (import.meta.env.VITE_E2E !== 'true') return {}
    try {
        const { use, deny, aleph } = JSON.parse(localStorage.getItem('decontact.e2e.relays') ?? '{}')
        return {
            ...(Array.isArray(use) ? { relays: use } : {}),
            ...(Array.isArray(deny) ? { denyPeers: deny } : {}),
            // Aleph's relays, whose answer the test gives (tests/RelaySearch.spec.js)
            ...(aleph === true ? { alephRelays: true } : {})
        }
    } catch {
        return {}
    }
}

/** how long a relay somebody enters may take to answer, and to say what it offers */
const OWN_RELAY_DIAL_MS = 15_000
const OWN_RELAY_HOP_WAIT_MS = 10_000
/** how often it is asked for our address book, 5 s apart: it fetches the book when first asked */
const OWN_RELAY_BOOK_TRIES = 6

/**
 * Enters a relay of the person's own (#228, Settings → Network): read from what they pasted
 * (own-relays.js relayIn), then asked itself before anything is kept. It has to answer at one
 * of its addresses, offer the circuit relay's hop protocol, and hold our address book after we
 * sent it our heads (relay-heads.js relayHolding), which only a relay with deContact's access
 * controller does. Then our card names it (card-relays.js), it is kept on this device, tagged
 * as a relay, and peer-connectivity.js takes a reservation on it; from the next start on it
 * is dialled first.
 *
 * @param {string} text what the person pasted
 * @param {{ onStep?: (step: 'dialling' | 'asking') => void }} [options]
 * @returns {Promise<{ relay: import('./own-relays.js').OwnRelay } | { error: import('./own-relays.js').AddressError | 'full' | 'notStarted' | 'unreachable' | 'notRelay' | 'noBooks' }>}
 */
export async function addOwnRelay(text, { onStep = () => {} } = {}) {
    const read = relayIn(text)
    if ('error' in read) return read
    const { relay } = read
    if (!hasRoomFor(get(myRelays), relay.id)) return { error: 'full' }
    if (!_libp2p || !_dbMyAddressBook) return { error: 'notStarted' }

    const peerId = peerIdFromString(relay.id)
    const known = _libp2p.getConnections(peerId).length > 0
    /** a peer we dialled only to ask it is let go again */
    const refuse = async (error) => {
        if (!known) await letGoOf(peerId)
        console.log(`relay ${relay.id} was not entered: ${error}`)
        return { error }
    }

    onStep('dialling')
    let connected = known
    for (const address of known ? [] : relay.addresses) {
        try {
            await _libp2p.dial(multiaddr(address), { signal: AbortSignal.timeout(OWN_RELAY_DIAL_MS) })
            connected = true
            break
        } catch (error) {
            console.log(`relay ${relay.id} did not answer at ${address}:`, error?.message)
        }
    }
    if (!connected) return refuse('unreachable')

    const deadline = Date.now() + OWN_RELAY_HOP_WAIT_MS
    let hop = false
    while (!hop && Date.now() < deadline) {
        const peer = await _libp2p.peerStore.get(peerId).catch(() => null)
        hop = peer?.protocols?.includes(CIRCUIT_RELAY_HOP_PROTOCOL) ?? false
        if (!hop) await new Promise((resolve) => setTimeout(resolve, 250))
    }
    if (!hop) return refuse('notRelay')

    onStep('asking')
    const holds = await relayHolding(_dbMyAddressBook, { libp2p: _libp2p, relays: async () => new Set([relay.id]), tries: OWN_RELAY_BOOK_TRIES })
        .catch(() => undefined)
    if (!holds) return refuse('noBooks')

    await keepOwnRelays(withRelay(get(myRelays), relay))
    console.log(`relay ${relay.id} entered as our own`)
    return { relay }
}

/**
 * The relays of our own, as they are from now on: on our card first, so that our other
 * devices and our contacts learn them (card-relays.js), then on this device, tagged and told
 * to the relay book. The card first: wherever the card and the device differ, the card counts
 * as the newer (followRelaysOfCards), and a look in between must not undo the change. A relay
 * no longer among them is let go unless it is also a relay every app knows, or a contact's,
 * once it has our card that no longer names it (lastWordsTo).
 *
 * @param {import('./own-relays.js').OwnRelay[]} relays
 * @param {{ card?: boolean }} [options] card false: the card says so already (it told us)
 */
async function keepOwnRelays(relays, { card = true } = {}) {
    let named
    let before
    if (card) changingRelays++
    try {
        if (card) named = await nameRelaysOnCard(relays)
        before = get(myRelays)
        saveOwnRelays(relays)
        myRelays.set(relays)
    } finally {
        if (card) changingRelays--
    }
    // what a look at the cards would have done meanwhile
    if (card) void followRelaysOfCards()
    if (!_libp2p) return
    for (const relay of relays) {
        tellRelay(relay.id, relay.addresses)
        await _libp2p.peerStore
            .merge(peerIdFromString(relay.id), { multiaddrs: relay.addresses.map((address) => multiaddr(address)), tags: { [OWN_RELAY_TAG]: { value: 50 }, [CONTACT_RELAY_TAG]: undefined } })
            .catch((error) => console.log(`could not note relay ${relay.id}:`, error?.message))
        _contactRelays.delete(relay.id)
    }
    for (const { id } of before) {
        if (relays.some((relay) => relay.id === id)) continue
        if (named) await lastWordsTo(id, named.passedOn)
        // entered again meanwhile
        if (get(myRelays).some((relay) => relay.id === id)) continue
        // it keeps nobody's book for us any more (#273): said before its connection may go
        await tellRelayOfContacts(id, []).catch(() => {})
        _toldRelays.delete(id)
        await untagRelay(id, OWN_RELAY_TAG)
    }
    void tellOwnRelays()
}

/**
 * A relay of our own that we give up takes our card that no longer names it, in our book and
 * in those we keep it in (relay-heads.js leaveWith), before its connection goes. A contact's
 * app that reaches no other relay learns it there or not at all, and would hold on to the
 * relay for good.
 *
 * @param {string} id the relay's peer id
 * @param {Promise<void>} passedOn our card on its way into the books of others (nameRelaysOnCard)
 */
async function lastWordsTo(id, passedOn) {
    if (_libp2p.getConnections(peerIdFromString(id)).length === 0) return
    const started = Date.now()
    // a book that takes long to open keeps us from leaving no longer than the relay may
    await Promise.race([passedOn, new Promise((resolve) => setTimeout(resolve, LEAVE_WITHIN_MS))])
    const books = [_dbMyAddressBook, ...(_followList ?? []).map((followed) => followed.db)].filter(Boolean)
    const held = await leaveWith(books, { libp2p: _libp2p, relay: id })
    console.log(`relay ${id} ${held ? 'has' : 'may not have'} our card without it: leaving it after ${Date.now() - started} ms`)
}

/** our contacts' DIDs as our book has them, each once and in one order (circle-list.js contactsFor) */
let _ourContacts = []
/**
 * What each relay of our own was told last (#273), by its peer id: the contacts it was
 * told, or how often it did not take them and when to ask again.
 *
 * @type {Map<string, { text?: string, tries: number, next: number }>}
 */
const _toldRelays = new Map()
/** how long to wait before a relay is asked again: one that starts takes a moment, one that does not speak the protocol is asked rarely */
const TELL_AGAIN_MS = [2_000, 5_000, 10_000, 20_000, 40_000, 80_000, 160_000, 600_000]
let _tellAgain
let _telling = Promise.resolve()

/** our contacts, signed for one relay and sent to it (circle-list.js) */
async function tellRelayOfContacts(id, contacts) {
    const peer = peerIdFromString(id)
    if (!_libp2p || _libp2p.getConnections(peer).length === 0) return { told: false, error: 'not connected' }
    return tellList(_libp2p, peer, await signList(await signer(), { relay: id, contacts }))
}

/**
 * Tells the relays the person entered as their own whose address books to keep for them
 * (#273): the DIDs of our contacts, signed (circle-list.js). A contact's card lies under a
 * DID they have in our book alone, so a relay that keeps a circle (src/relay-circle.js)
 * reads from our book no longer who they are.
 *
 * - Only the person's own relays are told, never a built-in one or a contact's: whom we
 *   know is said to nobody we did not choose for it.
 * - A relay is told again when our contacts changed, and when it comes back. One that does
 *   not speak the protocol (a relay that keeps every book), or does not know us yet, is asked
 *   again later, at growing intervals.
 */
function tellOwnRelays() {
    _telling = _telling.then(tellOwnRelaysNow).catch((error) => console.log('could not tell our relays of our contacts:', error?.message))
    return _telling
}

async function tellOwnRelaysNow() {
    clearTimeout(_tellAgain)
    if (!_libp2p || !_orbitdb || _signer?.did !== _orbitdb.identity.id) return
    const text = _ourContacts.join('\n')
    let next = Infinity
    for (const { id } of get(myRelays)) {
        if (_libp2p.getConnections(peerIdFromString(id)).length === 0) {
            _toldRelays.delete(id)
            continue
        }
        const before = _toldRelays.get(id) ?? { tries: 0, next: 0 }
        if (before.text === text) continue
        if (Date.now() >= before.next) {
            const answer = await tellRelayOfContacts(id, _ourContacts)
            // kept, or of no use to it where we stand in its circle; what it could not read is not sent again as it is
            if (answer.list === 'kept' || answer.list === 'far' || (answer.told && answer.error)) {
                if (answer.error) console.log(`relay ${id} did not take the list of our contacts: ${answer.error}`)
                _toldRelays.set(id, { text, tries: 0, next: 0 })
                continue
            }
            const wait = TELL_AGAIN_MS[Math.min(before.tries, TELL_AGAIN_MS.length - 1)]
            _toldRelays.set(id, { tries: before.tries + 1, next: Date.now() + wait })
        }
        next = Math.min(next, _toldRelays.get(id).next)
    }
    if (next !== Infinity) _tellAgain = setTimeout(() => void tellOwnRelays(), Math.max(0, next - Date.now()) + 50)
}

/**
 * Our relays on our own card (card-relays.js withRelays): written into our book, and passed on
 * to every book we keep our card in, when the card does not say so already. Without a card of
 * our own nothing is written; the first one takes them along (saveOwnCard, followRelaysOfCards).
 *
 * @param {import('./own-relays.js').OwnRelay[]} relays
 * @returns {Promise<{ passedOn: Promise<void> } | undefined>} nothing when the card was not
 *   written; passedOn settles, and never rejects, once it is in the books of others
 */
async function nameRelaysOnCard(relays) {
    const me = _orbitdb?.identity?.id
    if (!me || typeof _dbMyAddressBook?.put !== 'function') return
    // the card as our book holds it (ensureOwnDevice)
    const own = ownCardOf((await countingRecords()).map((record) => record.value), me)
    const next = own && withRelays(own, relays)
    if (!next) return
    await _dbMyAddressBook.put(next)
    await getAddressRecords()
    const passedOn = writeMyCardIntoFollowedBooks(next).catch((error) => console.log('could not write our card into the books we follow:', error?.message))
    console.log(`our card names our relays now: ${relays.map((relay) => relay.id).join(', ') || 'none'}`)
    return { passedOn }
}

/** a relay loses `tag`; with none of the relays' tags left it is let go */
async function untagRelay(id, tag) {
    try {
        const peerId = peerIdFromString(id)
        await _libp2p.peerStore.merge(peerId, { tags: { [tag]: undefined } })
        const peer = await _libp2p.peerStore.get(peerId)
        if (!RELAY_TAGS.some((kept) => peer.tags.has(kept))) await letGoOf(peerId)
    } catch (error) {
        console.log(`could not let go of relay ${id}:`, error?.message)
    }
}

/** the relays our contacts' cards name that this device dials: peer id → addresses (card-relays.js) */
const _contactRelays = new Map()
/** those of them named by the placeholder of a card we still wait for: this device takes a place there */
const _awaitedRelays = new Set()
let followingRelays = false
let followRelaysAgain = false
/** changes of our own relays under way (keepOwnRelays): on our card already, not yet on this device */
let changingRelays = 0

/**
 * What the cards of our book say about relays (card-relays.js), each time the book was read:
 *
 * - Our own card. It names other relays than this device keeps: another device of ours entered
 *   or removed one, and this one takes the card's list. It says nothing about relays while
 *   this device has some (entered before cards named them, or before we had a card): the card
 *   is written.
 * - Our contacts' cards. The relays they name are tagged and kept connected
 *   (peer-connectivity.js dials them, and again when lost), so that their book is exchanged
 *   with the relay that keeps it, and their device is reached through the relay it holds a
 *   reservation on: relayPeerIds() counts them. A relay every app knows anyway, and one of
 *   our own, is left as it is; one no card names any more is let go.
 * - Our placeholders for cards we wait for. One names the relay of the code we read (#234):
 *   it is followed like a contact's, and this device takes a place on it besides
 *   (startPeerConnectivity, ownRelays), so that the answer of whoever showed the code reaches
 *   us through their own relay, the one relay we know they use. Once their card is here, the
 *   relay is one a contact's card names, or none.
 */
async function followRelaysOfCards() {
    if (!_libp2p || !_orbitdb?.identity?.id) return
    if (followingRelays) {
        followRelaysAgain = true
        return
    }
    followingRelays = true
    try {
        do {
            followRelaysAgain = false
            // our own change would pass for one of another device: keepOwnRelays looks again once it is done
            if (changingRelays > 0) break
            const own = ownCard()
            const named = relaysToAdopt(own, get(myRelays))
            if (named) {
                console.log(`our card names other relays than this device: taking ${named.map((relay) => relay.id).join(', ') || 'none'}`)
                await keepOwnRelays(named, { card: false })
            } else if (own && withRelays(own, get(myRelays))) {
                await nameRelaysOnCard(get(myRelays))
            }
            await followContactRelays()
        } while (followRelaysAgain)
    } catch (error) {
        console.log('could not follow the relays the cards name:', error?.message)
    } finally {
        followingRelays = false
    }
}

async function followContactRelays() {
    const ours = get(myRelays).map((relay) => relay.id)
    const wanted = new Map()
    const awaited = new Set()
    for (const relay of contactRelays(_myAddressBook ?? [], { me: _orbitdb.identity.id, known: ours, waiting: (card) => isPlaceholder(card, card.owner) })) {
        const peerId = peerIdFromString(relay.id)
        const peer = await _libp2p.peerStore.get(peerId).catch(() => null)
        if (PUBLIC_RELAY_TAGS.some((tag) => peer?.tags?.has(tag))) continue
        wanted.set(relay.id, relay.addresses)
        if (relay.awaited) awaited.add(relay.id)
        if (JSON.stringify(_contactRelays.get(relay.id)) === JSON.stringify(relay.addresses)) continue
        tellRelay(relay.id, relay.addresses)
        await _libp2p.peerStore.merge(peerId, { multiaddrs: relay.addresses.map((address) => multiaddr(address)), tags: { [CONTACT_RELAY_TAG]: { value: 50 } } })
        _contactRelays.set(relay.id, relay.addresses)
        console.log(`relay ${relay.id} is named by ${relay.contacts.length} of our contacts${relay.awaited ? ', one of them by the code we read' : ''}: dialling it`)
    }
    _awaitedRelays.clear()
    for (const id of awaited) _awaitedRelays.add(id)
    for (const id of [..._contactRelays.keys()]) {
        if (wanted.has(id)) continue
        _contactRelays.delete(id)
        await untagRelay(id, CONTACT_RELAY_TAG)
        console.log(`relay ${id} is named by none of our contacts any more`)
    }
}

/**
 * Gives up a relay of the person's own: off our card and this device's list and no longer
 * tagged, so nothing is sent through it or asked of it. Its connection goes unless it is also
 * one of the configured relays, Le Space's or a contact's.
 *
 * @param {string} id the relay's peer id
 */
export async function removeOwnRelay(id) {
    await keepOwnRelays(withoutRelay(get(myRelays), id))
}

/** the relays let go of since this page opened: what they still announce is not dialled (peer-connectivity.js) @type {Set<string>} */
const _letGo = new Set()

/**
 * Closes our connections to a relay and forgets it. Its record has to go too: libp2p looks in
 * the peer store for peers that offer the hop protocol while it wants more relays
 * (@libp2p/circuit-relay-v2 discovery), dials them and takes a reservation by itself. And what
 * it announced while we were connected is left alone from now on: it would be dialled as a
 * browser is. A relay entered or named again is tagged, and dialled as the relays are.
 */
async function letGoOf(peerId) {
    _letGo.add(peerId.toString())
    await _libp2p.hangUp(peerId).catch(() => {})
    await _libp2p.peerStore.delete(peerId).catch(() => {})
}

/** whether another sender's request may wait, from the peer `from` */
function roomFor(from) {
    if (pendingRequests.size >= MAX_PENDING) return false
    let fromPeer = 0
    for (const pending of pendingRequests.values()) if (pending.from === from) fromPeer++
    return fromPeer < MAX_PENDING_PER_PEER
}

/** the relays we hold a connection to: a peer is dialled through them (contact-protocol.js) */
async function relayPeerIds() {
    const ids = new Set()
    for (const connection of _libp2p.getConnections()) {
        try {
            const peer = await _libp2p.peerStore.get(connection.remotePeer)
            if (RELAY_TAGS.some((tag) => peer.tags.has(tag))) ids.add(connection.remotePeer.toString())
        } catch {
            // not in the peer store: not one of our relays
        }
    }
    return ids
}

/**
 * A request for `did`, to their device: `peer`, or the one their own request came from.
 *
 * @returns {Promise<{ delivered: boolean, received?: boolean, error?: string }>}
 */
async function deliver(did, peer, msg) {
    const targets = devicesFor(did, peer)
    if (targets.length === 0) return { delivered: false, error: 'we know no device of theirs' }
    const relayPeers = await relayPeerIds()
    const namedRelays = namedRelaysOf(did)
    let result
    for (const target of targets) {
        result = await deliverContactRequest(_libp2p, target, msg, { relayPeers, namedRelays })
        if (result.delivered) {
            console.log(`reached the device of ${did} by ${result.via}`)
            peerOf.set(did, target)
            return result
        }
    }
    return result
}

/**
 * Where to ask `did`, in order: the device named (a QR code, a placeholder), the one their
 * own request came from, then the devices their card names, most recently seen first
 * (devices.js).
 */
function devicesFor(did, peer) {
    const card = _myAddressBook?.find((it) => it.owner === did && !isPlaceholder(it, did))
    const named = [peer, peerOf.get(did), ...devicesOf(card).map((device) => device.peer)]
    return [...new Set(named.filter((it) => typeof it === 'string' && it))]
}

/**
 * This device in our own card (devices.js): written, and passed on to every book we keep
 * our card in, only when the card does not name it recently enough. Contacts then reach
 * this device with their requests.
 *
 * @returns {Promise<true | undefined>} true: the card was written, into our book and the others
 */
export async function ensureOwnDevice() {
    const me = _orbitdb?.identity?.id
    const peer = _libp2p?.peerId?.toString()
    if (!me || !peer || !_dbMyAddressBook) return
    // the card ownCard() writes into other books (own.js): a contact added by hand has our
    // DID too, and never goes out in its place
    const own = ownCardOf((await countingRecords()).map((record) => record.value), me)
    if (!own) {
        console.log('no card of our own yet: no device to name in it')
        return
    }
    const next = withDevice(own, peer)
    if (!next) return
    await _dbMyAddressBook.put(next)
    await getAddressRecords()
    await writeMyCardIntoFollowedBooks(next)
    console.log(`our card names this device now: ${peer}`)
    return true
}

/**
 * Answers the queued requests, each sender's in parallel (one confirmation dialog per sender).
 * The sender's app resends until it is answered: a resend that came while we answered is
 * answered with it; one that came while we failed (e.g. their book could not be loaded yet)
 * is the next try.
 */
function processMessageQueue() {
    for (const [sender, { request, receivedAt }] of pendingRequests) {
        if (answering.size >= MAX_ANSWERING) break
        if (answering.has(sender)) continue
        pendingRequests.delete(sender)
        if (receivedAt <= (answeredAt.get(sender) ?? 0)) continue
        answering.add(sender)
        answerRequest(request)
            .then(() => answeredAt.set(sender, Date.now()))
            .catch((error) => console.error(`could not answer the request of ${sender}:`, error))
            .finally(() => {
                answering.delete(sender)
                processMessageQueue()
                // answers left in a link's mailbox for want of room are read now (readMailNow)
                if (mailLeft) {
                    mailLeft = false
                    void readLinkMail()
                }
            })
    }
}

/**
 * The words the person reads (#89) for why an invitation link of a request was not good:
 * the reasons of redeemOnboardingToken (contact-messages.js), which the log keeps as they are.
 */
const LINK_PROBLEMS = {
    'is malformed': 'malformed',
    'is not signed by us': 'notOurs',
    'has expired': 'expired',
    'was not issued on this device': 'notIssuedHere',
    'was already used': 'alreadyUsed'
}

/**
 * A verified request: write our card into the sender's address book - right away for a
 * valid invitation link of ours, otherwise after the user confirmed. A request of an
 * inviter whose link we opened is answered by our choice instead (#86).
 */
async function answerRequest(request) {
    const me = _orbitdb.identity.id
    const { sender, data } = request

    // our card goes only into the sender's own address book: whose it is, its manifest and
    // its controller say, two small blocks, before anything is opened or synced
    if ((await addressBookOwner(requestBlocks(), data.sharedAddress)) !== sender) {
        console.log(`dropped contact message from ${sender}: ${data.sharedAddress} is not their address book`)
        return
    }
    // their book is opened only to write into it: once we decided, or for our own valid
    // invitation link. A request alone, from anybody, opens nothing
    const requesterBook = once(() => openRequesterBook(data.sharedAddress, sender))

    // the inviter of a link we opened: we chose, or are about to, whether they get our card;
    // a token other than that link's can only be one of ours
    const exchange = exchanges().get(sender)
    const toOurLink = request.onBoardingToken !== undefined && request.onBoardingToken !== exchange?.token
    if (!toOurLink && (exchange || onboardingWith === sender)) {
        if (await answerInviter(request, requesterBook, exchange)) return
        if (await answerKnown(request, requesterBook)) return
        return askToConfirm(request, requesterBook)
    }

    if (request.onBoardingToken !== undefined) {
        const redeemed = await redeemOnboardingToken(request.onBoardingToken, { inviter: me, invitee: sender, store: onboardingTokens() })
        if (redeemed.ok) {
            console.log(`accepted the invitation link of ${sender}`)
            // whoever opens the link after them, under another identity, reads that it was taken
            void leaveTaken(request.onBoardingToken, sender).catch((error) => console.log('could not note in the link\'s mailbox that it was taken:', error?.message))
            noteLinkUser(request)
            // before the invitation goes out: their card may come back before ours is written
            const twoWay = tookLink(request, redeemed)
            // the circle chosen for the code (#100) and the business card, before our card goes to them
            await circleForNewContact(sender, redeemed.circle)
            await businessCardForNewContact(sender, redeemed.businessCard, redeemed.circle)
            // two-way exchange (#86): the invitation they asked for, in case they share their card
            if (twoWay) await sendInvitation(sender, request.onBoardingToken)
            // the notice is "<name> has your business card" (ExchangeNotices.svelte), once per link
            if (await writeMyAddressIntoRequesterDB(await requesterBook(), data.invitation, { to: request.from, notice: false })) {
                if (linkOutcomes.given(request.onBoardingToken)) console.log(`${sender} has our card: the code did its job`)
                showGiven()
            }
            // their book, so that later changes of our card reach it
            await rememberTheirBook(sender, data.sharedAddress)
            // their card, if it came with their answer in the link's mailbox (#163)
            await keepMailedCard(sender, twoWay)
            initReplicationBackup(me) //init replication of all subscriber ids
            return
        }
        // a link of ours they used before we removed them or stopped sharing with them: their
        // app sends it again until it has our card, and it gets them nothing any more
        if (redeemed.reason === 'was withdrawn') {
            console.log(`dropped contact message from ${sender}: the invitation link they used was withdrawn`)
            return
        }
        // our link, answered in the dialog: a resend is answered as a link's is, without asking again
        const answered = linkAnswers.get(`${sender} ${request.onBoardingToken}`)
        if (answered) {
            if (answered === 'share' && request.twoWay === true) await sendInvitation(sender, request.onBoardingToken)
            await writeMyAddressIntoRequesterDB(await requesterBook(), data.invitation, { to: request.from, notice: false })
            return
        }
        if (answeredLinks.has(`${sender} ${request.onBoardingToken}`)) {
            console.log(`dropped contact message from ${sender}: we answered this invitation link already`)
            return
        }
        // somebody else took it, and the sender's app reads that in the link's mailbox and says
        // so first (link-mail.js `taken`): nobody here is asked until the person goes on there
        if (redeemed.usedBy !== undefined && request.quietIfTaken === true) {
            const noted = await leaveTaken(request.onBoardingToken, redeemed.usedBy).catch((error) => {
                console.log('could not note in the link\'s mailbox that it was taken:', error?.message)
                return false
            })
            if (noted) {
                console.log(`held the request of ${sender}: our invitation link was taken by ${redeemed.usedBy}, and their app says so first`)
                return
            }
        }
        // a link for a post (#298): nothing is wrong with it, and every answer waits in one list
        if (redeemed.reason === 'is for a post') return answerToPost(request, redeemed, requesterBook)
        console.log(`rejected the invitation link of ${sender}: it ${redeemed.reason}`)
        // our link again, from another DID: the dialog says who came first and offers to merge (duplicates.js)
        if (redeemed.usedBy === undefined) notify(t(`notify.invitationLink.${LINK_PROBLEMS[redeemed.reason] ?? 'other'}`), 'warning');
        await askToConfirm(request, requesterBook, {
            ourLink: OUR_LINK.has(redeemed.reason),
            ...(redeemed.usedBy !== undefined ? { earlier: earlierOf(redeemed.usedBy), circle: redeemed.circle } : {})
        })
        answeredLinks.add(`${sender} ${request.onBoardingToken}`)
        return
    }

    if (await answerKnown(request, requesterBook)) return
    await askToConfirm(request, requesterBook)
}

/**
 * A request, without a link's token, of a contact we have who has our card (#263): they
 * scanned or pasted our code again. Nothing is new to decide: we shared with this very book
 * before (a record of ours names it, rememberTheirBook) and did not stop (about.js). Our card
 * is written again as it is now, without a dialog and without asking for theirs. Anybody
 * else, and anything else, is asked for as before.
 *
 * @returns {Promise<boolean>} whether the request is answered
 */
async function answerKnown(request, requesterBook) {
    const { sender, data } = request
    if (request.onBoardingToken !== undefined) return false
    const card = cardOf(sender)
    if (!card || !isCardOf(card, sender) || card.snapshot === true) return false
    if (isWithheld(_aboutContact?.get(sender))) return false
    if (!_theyHaveOurCard.get(sender)?.has(data.sharedAddress)) return false
    console.log(`the request of ${sender}: they have our card and we have theirs, nothing to ask`)
    await writeMyAddressIntoRequesterDB(await requesterBook(), data.invitation, { to: request.from, notice: false })
    return true
}

/**
 * We took the token of a link of ours for the sender of `request`: nobody else gets our card
 * with it without being asked. Told to link-outcomes.js, whose 'taken' closes the dialog that
 * still shows this code (QRCodeModal.svelte): the first time for a token, before our card is
 * written into their book, which can take a minute; again for each resend, for the name or
 * the two-way exchange it brings.
 *
 * @param {{ sender: string, onBoardingToken: string, twoWay?: boolean, from?: object }} request
 * @param {{ twoWay: boolean, expiresAt: number }} redeemed what redeemOnboardingToken gave
 * @returns {boolean} whether they asked for an invitation the token allows (#86)
 */
function tookLink(request, redeemed) {
    const twoWay = Boolean(request.twoWay && redeemed.twoWay)
    linkOutcomes.accepted(request.onBoardingToken, request.sender, {
        name: nameOf(request.from),
        twoWay,
        card: cardOf(request.sender),
        expiresAt: redeemed.expiresAt
    })
    return twoWay
}

/**
 * Why a link we are asked with did not do, when it was ours all the same: its sender opened
 * a link of ours, so the app answers them as a link does (#86), without a placeholder.
 */
const OUR_LINK = new Set(['was already used', 'was not issued on this device', 'has expired'])

/**
 * Our links answered in the dialog, by "<sender> <token>": 'share' or 'only'. Their app
 * resends its request until it has what it needs; each resend gets the invitation again, as
 * a link we take does, in case one did not arrive. For this page's life: after a reload a
 * resend asks again.
 */
const linkAnswers = new Map()

/**
 * The names of those who took a link of ours, as their requests carried them: by DID. The
 * dialog names whoever came first before their card is here, or when none comes.
 */
const linkUserNames = new Map()
function noteLinkUser(request) {
    const name = nameOf(request.from)
    if (name) linkUserNames.set(request.sender, name)
}

/**
 * The DID that used one of our links first, as the dialog names it: by the name on their
 * card, if one came, else by the one their request carried.
 */
function earlierOf(did) {
    const card = cardOf(did) ?? mailedCards.get(did)
    const name = [card?.firstName, card?.lastName].map((part) => (typeof part === 'string' ? part.trim() : '')).filter(Boolean).join(' ')
        || linkUserNames.get(did)
    return { did, ...(name ? { name } : {}) }
}

/**
 * The circle the dialog offers for `did`: the one they are in, if we know them; else our
 * link's they came with, else the default for a new code. '' is the whole card.
 */
function circleToOffer(did, linkCircle) {
    const about = _aboutContact?.get(did)
    if (about !== undefined && cardOf(did)) return about.circle ?? ''
    if (typeof linkCircle === 'string') return linkCircle
    return _circles?.defaultCircle ?? ''
}

/** `did` joins `circle` ('' the whole card), as chosen in the request dialog */
async function chooseCircle(did, circle) {
    const about = _aboutContact?.get(did)
    const next = circle || undefined
    if (about?.circle === next) return
    await _dbMyAddressBook.put(withCircle(about, did, next))
    await getAddressRecords()
    console.log(next ? `${did} joins the circle ${next}` : `${did} gets the whole card`)
}

/**
 * One person under two DIDs (duplicates.js): what is ours about `drop` goes to `keep`, their
 * circle if `keep` has none and both notes, and `carried`, what only their card said, into
 * the note; then `drop` is removed as any contact is (removeContact). Their cards stay their
 * own: we cannot merge them.
 *
 * @param {string} keep the DID that stays
 * @param {string} drop the DID that goes
 * @param {{ carried?: string }} options
 */
export async function mergeContacts(keep, drop, { carried = '' } = {}) {
    const me = _orbitdb?.identity?.id
    if (!keep || !drop || keep === drop || keep === me || drop === me) return
    const circleBefore = _aboutContact?.get(keep)?.circle
    const next = mergedAbout(_aboutContact?.get(keep), _aboutContact?.get(drop), keep, { carried })
    if (next) {
        await _dbMyAddressBook.put(next)
        await getAddressRecords()
    }
    await removeContact(drop)
    console.log(`merged ${drop} into ${keep}`)
    // a circle taken over: our card in their book shows what it shows now
    const card = ownCard()
    if (card && next?.circle !== circleBefore) await writeMyCardIntoFollowedBooks(card, { only: keep })
}

let _pendingMerges
/** the merges that wait for a card (pending-merges.js) */
function pendingMerges() {
    _pendingMerges ??= createPendingMerges(deviceStorage)
    return _pendingMerges
}
let settlingMerges = false
/** each merge whose card arrived: the earlier DID goes into the new one now */
async function settlePendingMerges() {
    if (settlingMerges || !_dbMyAddressBook) return
    settlingMerges = true
    try {
        for (const { keep, drop } of pendingMerges().due((did) => Boolean(cardOf(did)))) {
            await mergeContacts(keep, drop).catch((error) => console.log(`could not merge ${drop} into ${keep}:`, error?.message))
        }
    } finally {
        settlingMerges = false
    }
}

/** the first call runs `fn`; every call gets its promise */
const once = (fn) => {
    let promise
    return () => (promise ??= fn())
}

/** the opens under way, by address */
const opening = new Map()

/**
 * Somebody's book, open: one instance per address. OrbitDB's open returns a book that is
 * open, but two opens at once each make an instance of their own, whose syncs and heads
 * then work against each other: what one wrote, the other's heads left out. That happened
 * once our copy of a removed contact's book was deleted (removed-books.js) and they were
 * invited again: answering the request and following their book opened it at once.
 */
function openBook(address) {
    const pending = opening.get(address)
    if (pending) return pending
    // the writer of each write is chosen (book-writer.js): ourselves, or our DID for that book (#273)
    const promise = _orbitdb.open(address, { type: 'documents', sync: true, Database: DocumentsWithWriter }).finally(() => opening.delete(address))
    opening.set(address, promise)
    return promise
}

/** the blocks a request's book is checked by (book-owner.js), from peers or the relay */
let _requestBlocks
function requestBlocks() {
    _requestBlocks ??= IPFSBlockStorage({ ipfs: _helia, pin: false, timeout: BOOK_CHECK_TIMEOUT_MS })
    return { get: async (hash) => (await _requestBlocks).get(hash) }
}

/**
 * The sender's book, opened to write into it, sealed to them. It was checked before
 * (book-owner.js); its controller says the same, or it is closed again.
 */
async function openRequesterBook(address, sender) {
    const opened = await openBook(address)
    logSyncErrors(opened)
    if (opened.access?.type !== AddressBookAccessController.type || opened.access?.owner !== sender) {
        await opened.close().catch(() => {})
        throw new Error(`${address} is not the address book of ${sender}`)
    }
    return bookOf(opened)
}

/**
 * The request dialog: send our card (and ask back), send it only, or cancel. Their book
 * is opened once the person decided.
 *
 * @param requesterBook resolves with the sender's book, opened on the first call
 */
async function askToConfirm(request, requesterBook, { ourLink = false, earlier, circle: linkCircle } = {}) {
    const me = _orbitdb.identity.id
    const { sender } = request
    // their app resends until our card has arrived in their book: a resend of a request we answered asks nobody (answered.js)
    if (answeredBefore({ resentOf: request.resentOf, answered: answeredRequests.get(sender) })) {
        console.log(`dropped contact message from ${sender}: we answered their request already`)
        return
    }
    // no dialog while the onboarding view is open (#86)
    await dialogsAllowed
    console.log(`asking to confirm the request of ${sender}`)
    // with "Let them ask first", the request dialog takes over from the code (QRCodeModal.svelte)
    linkOutcomes.asked(sender, request.onBoardingToken)
    // our own code, which a device could not take: what we chose when we showed it, whether
    // they may share theirs back, is not asked again (codeChoiceOf); only whether to share
    const askedBack = ourLink ? await codeChoiceOf(request.onBoardingToken, { inviter: me }) : undefined
    const { choice, circle, merge } = await confirm({
        data: request,
        circle: circleToOffer(sender, linkCircle),
        ...(typeof askedBack === 'boolean' ? { askedBack } : {}),
        ...(earlier && earlier.did !== sender ? { earlier } : {})
    });
    await carryOutChoice(request, requesterBook, { choice, circle, merge, earlier, ourLink })
}

/**
 * What was chosen for a request, in the dialog (askToConfirm) or in the list of the answers to
 * a link for a post (answerPostAnswer): our card, and theirs asked for or not, or "no".
 *
 * @param {{ choice: boolean | 'ONLY_HANDOUT', circle?: string, merge?: boolean, earlier?: { did: string }, ourLink?: boolean, businessCard?: string, linkCircle?: string }} chosen
 *   businessCard and linkCircle: those chosen for our link for a post (#298)
 */
async function carryOutChoice(request, requesterBook, { choice, circle, merge, earlier, ourLink = false, businessCard: linkBusinessCard, linkCircle }) {
    const me = _orbitdb.identity.id
    const { sender, data } = request
    answeredRequests.set(sender, Math.max(request.timestamp, answeredRequests.get(sender) ?? 0))
    const requesterDB = await requesterBook()

    if (!choice) {
        mailedCards.delete(sender)
        await decline(requesterDB, data.invitation)
        return
    }
    // the same person under the DID that came first: ours about them moves here, and that DID
    // goes once the card of this one is in our book; until then the earlier card stays, as it is
    // all we have of them (pending-merges.js)
    if (merge && earlier && earlier.did !== sender) {
        pendingMerges().note(sender, earlier.did)
        console.log(`merging ${earlier.did} into ${sender} once their card is here`)
        void settlePendingMerges()
    }
    // the circle chosen in the dialog, before our card goes to them (#100)
    if (typeof circle === 'string') await chooseCircle(sender, circle)
    // the business card chosen for our link for a post (#298)
    if (typeof linkBusinessCard === 'string') await businessCardForNewContact(sender, linkBusinessCard, typeof circle === 'string' ? circle : linkCircle)
    if (choice === 'ONLY_HANDOUT') {
        // their card that came with their answer in a link's mailbox (#163) is not kept
        mailedCards.delete(sender)
        if (ourLink) linkAnswers.set(`${sender} ${request.onBoardingToken}`, 'only')
        //As Bob updates his contact data (without requesting contact data of Alice), Bob needs to remember Alice db address so he can
        //1) update his contact data in her address book
        //2) keep a backup of her data
        await rememberTheirBook(sender, data.sharedAddress)
        await writeMyAddressIntoRequesterDB(requesterDB, data.invitation, { to: request.from }); //Bob writes his address into Alice address book
    } else if (ourLink && request.twoWay === true) {
        linkAnswers.set(`${sender} ${request.onBoardingToken}`, 'share')
        // they opened our link and want to share theirs (#86): the invitation they asked for,
        // as a link we take gives it, with no placeholder of ours and no resends: their app
        // resends until it has what it needs. A placeholder here waited for good when that
        // DID was gone again (a link opened twice, duplicates.js)
        await sendInvitation(sender, request.onBoardingToken)
        await writeMyAddressIntoRequesterDB(requesterDB, data.invitation, { to: request.from })
        await rememberTheirBook(sender, data.sharedAddress)
        await keepMailedCard(sender, true)
    } else {
        await writeMyAddressIntoRequesterDB(requesterDB, data.invitation, { to: request.from });
        await requestAddress(sender, true)
    }
    initReplicationBackup(me) //init replication of all subscriber ids
}

/**
 * An answer to our link for a post (#298): it waits in Exchange's list for the person's choice
 * (answerPostAnswer), the newest request of each sender. Decided on before, on this page or an
 * earlier one: a resend of their app, answered as decided, without asking again.
 */
async function answerToPost(request, redeemed, requesterBook) {
    const { sender, data } = request
    const link = onboardingTokens().linkOf(request.onBoardingToken)
    if (!link) {
        console.log(`dropped contact message from ${sender}: our link for a post is not on this device any more`)
        return
    }
    const decided = onboardingTokens().answerOf(link.nonce, sender)
    if (decided === 'decline') {
        console.log(`dropped contact message from ${sender}: we declined their answer to our link for a post`)
        return
    }
    if (decided) {
        console.log(`the answer of ${sender} to our link for a post: decided already`)
        if (decided === 'share' && request.twoWay === true) await sendInvitation(sender, request.onBoardingToken)
        await writeMyAddressIntoRequesterDB(await requesterBook(), data.invitation, { to: request.from, notice: false })
        return
    }
    const waiting = postAnswersWaiting.get(sender)
    if (waiting && waiting.request.timestamp >= request.timestamp) return
    if (!waiting && postAnswersWaiting.size >= MAX_POST_ANSWERS) {
        console.log(`dropped contact message from ${sender}: too many answers to our links for a post waiting`)
        return
    }
    const askedBack = await codeChoiceOf(request.onBoardingToken, { inviter: _orbitdb.identity.id })
    postAnswersWaiting.set(sender, {
        request,
        nonce: link.nonce,
        circle: redeemed.circle,
        businessCard: redeemed.businessCard,
        askedBack: askedBack === true,
        receivedAt: waiting?.receivedAt ?? Date.now()
    })
    console.log(`the answer of ${sender} to our link for a post waits for our choice`)
    showPostAnswers()
    if (!waiting) tellPostAnswers()
}

/** "answers wait on Exchange": at most once in POST_ANSWERS_NOTICE_MS, however many come */
function tellPostAnswers() {
    if (Date.now() - postAnswersToldAt < POST_ANSWERS_NOTICE_MS) return
    postAnswersToldAt = Date.now()
    notify(t('notify.postAnswers'), 'warning', 6000)
}

/** Exchange's list of the answers to our links for a post (#298), the oldest first */
function showPostAnswers() {
    postAnswers.set([...postAnswersWaiting]
        .sort(([, a], [, b]) => a.receivedAt - b.receivedAt)
        .map(([did, { request, nonce, askedBack }]) => {
            const from = request.from ?? {}
            const name = [from.firstName, from.lastName].filter((part) => typeof part === 'string' && part.trim()).join(' ')
            return {
                did,
                nonce,
                ...(name ? { name } : {}),
                ...(typeof from.city === 'string' && from.city ? { city: from.city } : {}),
                ...(request.photo ? { photo: request.photo } : {}),
                // they send theirs back, if we share: the code asked for it, and they chose so
                twoWay: askedBack && request.twoWay === true,
                deciding: decidingPost.has(did)
            }
        }))
}

/**
 * The person's choice on an answer to our link for a post (#298), from Exchange's list: 'share'
 * gives our card with the circle and the business card chosen for the link, and takes theirs if
 * the link asked for it and they sent it; 'decline' says no, as the dialog's Decline does. Noted
 * for the link (contact-messages.js answered), and their mail in its mailbox is taken.
 *
 * @param {string} did the sender, as postAnswers lists them
 * @param {'share' | 'decline'} decision
 * @returns {Promise<boolean>} whether it was carried out; false: it stays in the list
 */
export async function answerPostAnswer(did, decision) {
    const waiting = postAnswersWaiting.get(did)
    if (!waiting || decidingPost.has(did)) return false
    decidingPost.add(did)
    showPostAnswers()
    try {
        const { request, nonce, circle: linkCircle, businessCard, askedBack } = waiting
        const choice = decision === 'decline' ? false : askedBack && request.twoWay === true ? true : 'ONLY_HANDOUT'
        const requesterBook = once(() => openRequesterBook(request.data.sharedAddress, did))
        await carryOutChoice(request, requesterBook, { choice, circle: circleToOffer(did, linkCircle), ourLink: true, businessCard, linkCircle })
        answeredLinks.add(`${did} ${request.onBoardingToken}`)
        onboardingTokens().answered(nonce, did, choice === false ? 'decline' : choice === true ? 'share' : 'only')
        for (const mail of postMailOf.get(did) ?? []) onboardingTokens().takeMail(mail.nonce, mail.hash)
        postMailOf.delete(did)
        postAnswersWaiting.delete(did)
        console.log(`answered ${did} from the list of our link for a post: ${choice === false ? 'declined' : 'shared'}`)
        return true
    } catch (error) {
        console.log(`could not answer ${did} from the list of our link for a post:`, error?.message)
        notify(t('home.postAnswerFailed'), 'warning')
        return false
    } finally {
        decidingPost.delete(did)
        showPostAnswers()
        showPostLinks()
        // answers left in a link's mailbox for want of room are read now (readMailNow)
        if (mailLeft) {
            mailLeft = false
            void readLinkMail()
        }
    }
}

/**
 * The same choice for every answer to our link for a post that waits (#298), one after the
 * other: "Share with all".
 *
 * @param {string} nonce the link's, as postLinks lists it
 */
export async function answerPostAnswers(nonce, decision = 'share') {
    const theirs = [...postAnswersWaiting].filter(([, waiting]) => waiting.nonce === nonce).map(([did]) => did)
    for (const did of theirs) await answerPostAnswer(did, decision)
}

/**
 * Cancel: the placeholder the requester wrote for us, the only document of theirs we may
 * change, says so. It is sealed to the requester, so we replace it without reading it. We
 * know it from our own documents, which carry their invitation in the clear: a card we
 * gave them, or an earlier "request canceled", stays as it is.
 */
async function decline(requesterDB, invitation) {
    const me = _orbitdb.identity.id
    try {
        // their book may have been opened just now: their placeholder may still be on its way
        const as = invitation?.invitee ?? me
        const [placeholder] = await waitForOurEntries(requesterDB, as)
        if (placeholder && placeholder.value?.invitation === undefined) {
            const canceled = { _id: contactKey(as), owner: as, ...(as !== me ? { person: me } : {}), firstName: "request canceled", lastName: me, invitation }
            const hash = await putInto(requesterDB, canceled)
            console.log(`declined the request in ${requesterDB.address}:`, hash)
            // Somebody whose card we have: we follow their book, and what we wrote there now
            // carries their invitation as a card of ours would, sealed to them, so we cannot
            // tell the two apart later. Without a note of our own, the next change of our card
            // would be written into their book (writeMyCardInto), to whom we just said no.
            // The note is the one of "no longer sharing" (about.js): their page says they do
            // not get our card, and sharing with them takes it off again.
            const owner = requesterDB.bookOwner
            const about = _aboutContact?.get(owner)
            if (cardOf(owner) && !isWithheld(about)) {
                await _dbMyAddressBook.put(withWithheld(about, owner, true))
                console.log(`${owner} does not get our card: noted for the changes to come`)
            }
            notify(t('notify.requestDeclined'));
        }
    } catch (error) {
        console.error('could not decline the request:', error);
    }
}

/**
 * A request of the inviter whose link we opened (#86, exchanges.js): it waits while the
 * onboarding view is open; then our choice answers it. False: ask in the dialog after all
 * (no choice was offered, or the view was left before choosing).
 */
async function answerInviter(request, requesterBook, exchange) {
    const me = _orbitdb.identity.id
    const { sender, data } = request
    if (onboardingWith === sender) {
        heldInvitations.set(sender, request)
        console.log(`holding the request of ${sender} until we chose`)
        showWaiting()
        return true
    }
    switch (exchange?.choice) {
        case 'only':
            console.log(`declined the request of ${sender}: we saved our card only`)
            await decline(await requesterBook(), data.invitation)
            return true
        case 'share': {
            // we chose to share when we opened their link, and stopped since (stopSharing): the
            // choice of then answers nothing any more, they are asked for in the dialog
            if (isWithheld(_aboutContact?.get(sender))) return false
            // their answer to our link comes without a placeholder for us in their book
            const answersOurLink = request.onBoardingToken === exchange.token
            if (await writeMyAddressIntoRequesterDB(await requesterBook(), data.invitation, { waitForPlaceholder: !answersOurLink, to: request.from })) {
                exchanges().shared(sender)
                console.log(`shared our card with ${sender}`)
                initReplicationBackup(me)
                void retryExchanges()
            }
            return true
        }
        default:
            return false
    }
}

/**
 * The answer to the two-way exchange of our invitation link (#86): our book and an
 * invitation for `invitee`, with nopingpong and the link's token. No placeholder in our
 * book and no resend: the invitee resends until it has what it needs.
 */
async function sendInvitation(invitee, onBoardingToken) {
    const msg = await addressRequest(invitee, { onBoardingToken, nopingpong: true })
    const result = await deliver(invitee, undefined, msg)
    if (result.delivered) console.log(`sent an invitation to ${invitee} for the two-way exchange`)
    else {
        console.log(`could not send an invitation to ${invitee}: ${result.error}`)
        // their phone is not there: it waits in the link's mailbox, for when their app is next open (#163)
        await leaveReply(invitee, onBoardingToken, msg).catch((error) => console.log(`could not leave an invitation for ${invitee}:`, error?.message))
    }
}

/** a hidden record of somebody's book, so that we keep our card in it up to date and keep a backup */
async function rememberTheirBook(owner, sharedAddress, { name } = {}) {
    const subscriber = { sharedAddress, owner, subscriber: true }
    subscriber._id = await sha256(JSON.stringify(subscriber));
    // their app resends its request: one record is enough
    const known = await _dbMyAddressBook.get(subscriber._id)
    // their name, for somebody our list no longer shows (recipients.js); the key stays as it was
    if (name) subscriber.name = name
    // their app uses a DID per relationship (#273): known again after a reload
    const pairwise = _capable.has(owner) || known?.value?.pairwise === true
    if (pairwise) subscriber.pairwise = true
    if (known && (!name || known.value?.name === name) && (!pairwise || known.value?.pairwise === true)) return
    await _dbMyAddressBook.put(subscriber)
}

/** the reload of the list under way, if one is, and whether a newer one asked meanwhile */
let reloading = null
let reloadAgain = false

/**
 * Our book, read again into the list and what follows from it (#99). One reload at a time:
 * every 'update' and 'join' asks for one, and several at once used to run side by side, so
 * a read that began before a card arrived could finish after one that has it and show the
 * list without it. A reload asked for while one runs makes that one read the book once more
 * when it is done, and resolves with that read: what was in the book when it was asked for
 * is in the list by then.
 *
 * @returns {Promise<Array<any>>} the documents of our book that count
 */
function getAddressRecords() {
    if (reloading) {
        reloadAgain = true
        return reloading
    }
    reloading = (async () => {
        let records
        do {
            reloadAgain = false
            records = await readAddressRecords()
        } while (reloadAgain)
        return records
    })().finally(() => {
        reloading = null
    })
    return reloading
}

/**
 * Transforms entries in the dbMyAddressBook orbitdb into an arraylist consumable e.g. by a datatable component
 * @returns {Promise<Array<any>>}
 */
async function readAddressRecords() {
    try {
        const addressRecords = (await countingRecords()).filter((record) => {
            if (!record.value?.unreadable) return true
            console.log(`could not open ${record.key} in our address book: not sealed to us`)
            return false
        });
        let transformedRecords = addressRecords.map(record => ({
            ...record.value,
            id: record.value._id
        }));
        // what we keep about a contact for ourselves (#109), and our circles (#100), are no contacts
        aboutContact.set(aboutContacts(addressRecords))
        cardRecipients.set(recipientsNotListed(addressRecords.map((record) => record.value), _orbitdb?.identity?.id))
        circles.set(circlesOf(addressRecords.find((record) => record.key === CIRCLES_KEY)?.value))
        myDesigns.set(myDesignsOf(addressRecords))
        _theyHaveOurCard = new Map()
        for (const { value } of addressRecords) {
            // a card under their DID for our book, or what we noted with their book (#273)
            if (typeof value?.owner === 'string' && (typeof value.as === 'string' || (value.subscriber === true && value.pairwise === true))) noteCapable(value.owner)
            if (value?.subscriber !== true || typeof value.owner !== 'string') continue
            if (!_theyHaveOurCard.has(value.owner)) _theyHaveOurCard.set(value.owner, new Set())
            _theyHaveOurCard.get(value.owner).add(value.sharedAddress)
        }
        showInvitersKnown()
        transformedRecords = transformedRecords.filter((addr)=> {
            return addr.id !==undefined && addr.subscriber===undefined && !isAbout(addr) && !isMyDesign(addr) && addr.id !== CIRCLES_KEY
        })
        // one card is our own (own.js): another marked so before #123 is a contact added by hand
        myAddressBook.set(withOneOwnCard(transformedRecords, _orbitdb?.identity?.id));
        showWaiting()
        showGiven()
        tellOfOffers()
        // the relays our own card and our contacts' cards name (card-relays.js)
        void followRelaysOfCards()
        // whose books a relay of our own keeps for us (#273, circle-list.js)
        _ourContacts = contactsFor(_orbitdb?.identity?.id, addressRecords
            .filter(({ key, value }) => typeof key === 'string' && key.startsWith(contactKey('')) && publicKeyFromDid(value?.owner))
            .map(({ value }) => value.owner))
        void tellOwnRelays()
        // contacts from before #273: we offer them the move, and take the offers of theirs (moves.js)
        await readMoves(addressRecords)
        // a merge chosen in the request dialog whose card arrived now
        void settlePendingMerges()
        // "Meine Designs": what our card changed, what it had from before (#321)
        void settleMyDesigns(addressRecords)
        // how many, never what: the console is no place for the address book in clear
        console.log(`read ${addressRecords.length} record(s) of our address book`)
        return addressRecords
    } catch (e) {
        console.log("exception while opening (reading) dbMyAddressBook",e)
        //await close()
    }
    return []
}

/**
 * The documents of our address book that count: a revocation and the card of a contact we
 * removed do not (#82, revocations.js), whenever they write it.
 */
async function countingRecords() {
    // our book is not open yet: nothing to count
    if (typeof _dbMyAddressBook?.all !== 'function') return []
    const records = await _dbMyAddressBook.all()
    // the DID each removed contact has in our book alone (#273): what they write under it is theirs
    const didOf = new Map()
    for (const did of revokedDids(records)) {
        const there = await _pairwise.didInOurBook(did).catch(() => undefined)
        if (there) didOf.set(did, there)
    }
    const { visible, ignored, ignoredKeys } = withoutRevoked(records, { didOf })
    for (const [at, did] of ignored.entries()) {
        console.log(`ignored the card of ${did}: we removed them`)
        await deleteCardWrittenBack(did, ignoredKeys[at])
    }
    // a card that moved under the DID its writer has in our book (#273, moves.js) counts once
    return withoutMoved(visible).visible
}

/** the contacts whose removal is under way: removeContact deletes their documents itself */
const _removing = new Set()
/** the removed contacts whose card, written back, we deleted on this page: once each */
const _deletedAgain = new Set()

/**
 * A contact we removed wrote their card back with their old invitation: it goes again.
 * Our list ignores it anyway (countingRecords). But the revocation's key says no more whom
 * it means (#273), so whoever goes by the keys of our book alone, a relay that keeps the
 * books of a circle (relay-circle.js), takes a card that is there for a contact. Once per
 * contact and page: somebody who keeps writing does not make us write as often.
 */
async function deleteCardWrittenBack(did, key) {
    if (_removing.has(did) || _deletedAgain.has(did)) return
    _deletedAgain.add(did)
    try {
        await _dbMyAddressBook.del(key)
        console.log(`deleted the card ${did} wrote back: we removed them`)
    } catch (error) {
        console.warn(`could not delete the card ${did} wrote back`, error)
    }
}

/**
 * Loop through our address book and open all other address books of the people we follow (and replicate them in order to keep a backup)
 * We back up the dbs of the people (the addresses) we follow.
 *
 * In case Bob doesn't follow Alice he keeps an invisible dummy in his address book (which he can decide if he wants to back it up or not)
 *
 * TODO: If a contact db gets too large we still need a solution for that! e.g. all other follower (like us) could agree on only backing up
 * a certain part of the data. E.g. Bob has 100 MB data, Alice wants to backup only 10MB, she could create her own version of Bobs data w ith only slice of his data.
 * Alice could let others know about her slice, so those who want to backup Bobs data can take the next slice.
 * If Bob looses his data, he could open his db address with a slice index as an extension e.g. /orbitdb/address/01 /orbitdb/address/02 etc
 * He could do so right in the moment when his data gets over 10MB and create a new db for new contacts. The new contacts would then automatically backup the correct slice
 * (something like that)
 *
 * @param ourDID our DID
 * @returns {Promise<void>}
 */
async function initReplicationBackup(ourDID) {

    _followList = await booksToFollow(ourDID)

    followList.set(_followList)
    for (const s in _followList) {
        const dbAddress = _followList[s].value.sharedAddress
        try {
            // we keep a backup of their book and write our card into it: sealed to its owner
            const followed = bookOf(await openBook(dbAddress))
            if (followed.bookOwner !== _followList[s].value.owner) {
                console.log(`not following ${dbAddress}: it is not the address book of ${_followList[s].value.owner}`)
                continue
            }
            _followList[s].db = followed
            logSyncErrors(_followList[s].db)
            retryOnNews(followed)
            _followList[s].db.all().then((records)=> { //replicate the addresses of Bob, Peter etc.
                console.log(`we follow and backup dbAddress: ${dbAddress} records`,records)
            })
        } catch(e){
            // one book we cannot open (a contact may name any address) must not stop the others
            console.log(`error while loading ${dbAddress}:`, e?.message)}
    }
}

/**
 * The records of our address book that name somebody else's book, one per book: the books
 * to follow, before any of them is opened (initReplicationBackup).
 */
async function booksToFollow(ourDID) {
    const addresses = new Set()
    return (await countingRecords()).filter((addr)=> {
        //sharedAddress undefined for all not decentralized addresses
        if (addr.value.owner === ourDID || addr.value.sharedAddress === undefined) return false
        // a card and the record of the same book (rememberTheirBook): one is enough
        if (addresses.has(addr.value.sharedAddress)) return false
        addresses.add(addr.value.sharedAddress)
        return true
    })
}

/** the vault's identity: the key of our did:key, the DID of our OrbitDB identity */
let _signer
/** its X25519 pair: opens what was sealed to us (#59) */
let _keys

/** our DID in each contact's book, and theirs in ours (#273, lib/identity/pairwise.js) */
let _pairwise
/** the OrbitDB identities we write with into other people's books, by their DID: `Promise<identity>` */
const _writers = new Map()
/**
 * Who invites and writes under a DID per relationship (#273): their code, a request or a
 * card of theirs said so. Somebody not known to is invited under their own DID, as an
 * earlier app expects.
 */
const _capable = new Set()

/** an address book whose documents are sealed to its owner (lib/encryption/sealed-book.js) */
function bookOf(db) {
    return sealedBook(db, { me: _orbitdb.identity.id, keys: _keys, didOf: (person) => _pairwise.didInOurBook(person) })
}

/** our DID in `owner`'s book alone (#273); undefined for an owner without a key to agree on one */
const ourDidIn = (owner) => _pairwise.ourDidIn(owner).catch(() => undefined)

/**
 * The identity a document of ours under `did` is written with into `book`: ourselves, for
 * a contact from before #273, or the one we have in that book alone.
 */
async function writerOf(book, did) {
    if (did === _orbitdb.identity.id) return _orbitdb.identity
    if (did !== (await ourDidIn(book.bookOwner))) throw new Error(`${did} is no DID of ours in ${book.address}`)
    let identity = _writers.get(did)
    if (!identity) {
        identity = _pairwise.ourSignerIn(book.bookOwner).then((signer) => identityFor(_helia, signer)).then((made) => made.identity)
        _writers.set(did, identity)
        identity.catch(() => _writers.delete(did))
    }
    return identity
}

/** a document of ours into somebody's book, written as the DID it lies under: its `owner` */
async function putInto(book, doc) {
    const identity = await writerOf(book, doc.owner)
    return writeAs(book.raw, identity, () => book.put(doc))
}

/**
 * Our document under `did` out of somebody's book. The delete carries the invitation our card
 * lies there with (the controller's `deleteOperation`): a book may ask for it, so that nobody
 * without one appends anything, and a book that does not ask takes it all the same.
 */
async function delFrom(book, did) {
    const identity = await writerOf(book, did)
    const invitation = (await book.get(contactKey(did)))?.value?.invitation
    return writeAs(book.raw, identity, () => (invitation ? book.raw.addOperation(deleteOperation(did, invitation)) : book.del(contactKey(did))))
}

/**
 * Our card in somebody's book: under the DID we have there alone (#273), or under our own
 * from before.
 *
 * @returns {Promise<{ did: string, record: any } | undefined>}
 */
async function oursIn(book) {
    for (const did of [await ourDidIn(book.bookOwner), _orbitdb.identity.id]) {
        if (!did) continue
        const record = await book.get(contactKey(did))
        if (record) return { did, record }
    }
    return undefined
}

/**
 * Whether `did` has, or gets, a DID of their own in our book (#273): their app can, and no
 * card of theirs lies under their own DID from before. That one stays where it is.
 */
async function invitedPairwise(did) {
    if (!_capable.has(did)) return false
    const before = await _dbMyAddressBook.get(contactKey(did))
    if (!before || isOurPlaceFor(before.value, did)) return true
    // their card from before is on its way out: the one they moved is here (moves.js)
    return Boolean(await _dbMyAddressBook.get(contactKey(await _pairwise.didInOurBook(did))))
}

/** this page behaves as an app from before #273: only the end-to-end tests' hook says so */
let _older = false
/** their app invites and writes under a DID per relationship: so do we, for them */
function noteCapable(did) {
    if (!_older) _capable.add(did)
}

/** the contacts whose card lies in our book under their own DID, from before #273 (moves.js) */
let _before = new Set()
/** our invitation for the DID each of them has in our book alone: what our card in their book offers */
const _ourOffers = new Map()
/** the offers our contacts' cards carry: their invitation for the DID we have in their book */
let _theirOffers = new Map()
/** which of those invitations were checked, and how they held */
const _offersChecked = new Map()
/** the contacts in whose book our card moved, or needed no move, on this page */
const _movedOurs = new Set()
let _movesOffered
/** the contacts this device offered the move (moves.js) */
function movesOffered() {
    _movesOffered ??= createMovesOffered(deviceStorage)
    return _movesOffered
}
let _moving = Promise.resolve()

/**
 * Contacts from before #273 move under a DID for one book alone (moves.js): what our book
 * says about it, read with every look into it.
 *
 * @param {{ key: string, value: any }[]} records our book as it counts
 */
async function readMoves(records) {
    const me = _orbitdb?.identity?.id
    if (!me || _older) {
        _before = new Set()
        _theirOffers = new Map()
        return
    }
    _before = contactsBefore(records, me)
    for (const did of _before) {
        if (!_ourOffers.has(did)) _ourOffers.set(did, await createInvitation(await signer(), me, await _pairwise.didInOurBook(did)))
    }
    _theirOffers = await offersIn(records, { me, ourDidIn, checked: _offersChecked })
    // whoever offers it can do it
    for (const did of _theirOffers.keys()) noteCapable(did)
    _moving = _moving.then(offerMoves).then(takeOffers).catch((error) => console.log('could not move a card under its new DID:', error?.message))
}

/**
 * Our card goes once more into the book of each contact from before, with the offer in it
 * (cardFor): once per contact and device, since an app that does not know the offer leaves
 * it alone, and we cannot read our card there to see whether it carries it.
 */
async function offerMoves() {
    const own = ownCard()
    if (!own || !_followList) return
    const offering = new Set()
    for (const did of _before) {
        // without a book of theirs we follow, we have no card there that could carry it
        if (movesOffered().has(did) || !_followList.some((followed) => followed.value?.owner === did)) continue
        movesOffered().add(did)
        offering.add(did)
    }
    if (offering.size === 0) return
    console.log(`offering ${offering.size} contact(s) from before to move under a DID for our book alone`)
    await writeMyCardIntoFollowedBooks(own, { only: offering })
}

/**
 * Our card in the book of each contact who offered: written as the DID we have there alone,
 * with their invitation for it, and the one under our own DID taken out (moveStep).
 */
async function takeOffers() {
    const me = _orbitdb?.identity?.id
    const own = ownCard()
    if (!me || !own) return
    for (const [owner, invitation] of _theirOffers) {
        if (_movedOurs.has(owner)) continue
        const book = _followList?.find((followed) => followed.value?.owner === owner && followed.db)?.db
        // their book is not open yet: at the next look into ours
        if (!book) continue
        await afterCardWrites(book.address, async () => {
            const step = moveStep({
                before: Boolean(await book.get(contactKey(me))),
                moved: Boolean(await book.get(contactKey(invitation.invitee))),
                removed: await removedUs(book, me, { owner, keys: _keys }),
                withheld: isWithheld(_aboutContact?.get(owner))
            })
            if (step === 'move') await putInto(book, cardFor(own, invitation, owner))
            if (step === 'move' || step === 'clear') await delFrom(book, me)
            if (step !== 'leave') _movedOurs.add(owner)
            if (step === 'move') console.log(`moved our card in ${book.address} under the DID we have there alone`)
        }).catch((error) => console.log(`could not move our card in ${book.address}:`, error?.message))
    }
}

/** what we wrote ourselves under a contact's key: the place for their card, or a copy from a link's mailbox */
const isOurPlaceFor = (value, did) => isPlaceholder(value, did) || value?.snapshot === true

/** where the card of `did`, or the place we make for it, lies in our book */
async function keyInOurBook(did) {
    return contactKey((await invitedPairwise(did)) ? await _pairwise.didInOurBook(did) : did)
}

/**
 * Documents our book still holds in the clear, from before #59: sealed again. The book's
 * owner may write any document. The log keeps the plaintext entries it had.
 */
async function sealWhatWasPlain(book) {
    try {
        const plain = await book.unsealed()
        for (const { value } of plain) await book.put(value)
        if (plain.length > 0) console.log(`sealed ${plain.length} documents of our address book that were in the clear`)
    } catch (error) {
        console.log('could not seal the documents that were in the clear:', error?.message)
    }
}
async function signer() {
    if (_signer?.did !== _orbitdb.identity.id) throw new Error(`the identity ${_orbitdb.identity.id} has no signer here`)
    return _signer
}

/**
 * A signed address request for `recipient`, sealed to them, carrying our address book, an
 * invitation to write into it and our name (they cannot read our book to see who asks).
 * The name, the city and the photo it carries are what their circle shows of our card
 * (#100), as our card in their book is.
 */
async function addressRequest(recipient, { onBoardingToken, nopingpong, twoWay, quietIfTaken, resentOf, now = Date.now() } = {}) {
    const data = { sharedAddress: _dbMyAddressBook.address, invitation: await invite(recipient) }
    const card = ownCard()
    const about = _aboutContact?.get(recipient)
    const from = card && cardForContact(card, { fields: fieldsOf(_circles, about?.circle), businessCard: businessCardOfContact(about, _circles) })
    const photo = await requestPhotoOf(from)
    return sealMessage(await signer(), { command: REQUEST_ADDRESS, recipient, data, from, photo, onBoardingToken, nopingpong, twoWay, quietIfTaken, resentOf, pairwise: !_older }, { now })
}

/** the last thumbnail made for a request, and the card photo it was made from */
let requestPhoto = { of: undefined, thumbnail: undefined }
/** a small copy of our card's photo for the request dialog (#110); made once per photo */
async function requestPhotoOf(card) {
    const photo = card?.photo
    if (!photo) return undefined
    if (requestPhoto.of !== photo) {
        const thumbnail = await thumbnailOf(photo).catch((error) => {
            console.log('no photo for the request:', error?.message)
            return undefined
        })
        requestPhoto = { of: photo, thumbnail }
    }
    return requestPhoto.thumbnail
}

/** the most entries of our book's log read for earlier versions of our card */
const HISTORY_ENTRIES = 2000

/**
 * Business cards an earlier version of our card had and `current` has not (card/earlier-business-cards.js):
 * from the versions of our card our book's log keeps.
 *
 * @param {Record<string, any>} [current] the card to compare with: the form's copy, else our card as saved
 */
export async function earlierOwnBusinessCards(current) {
    const me = _orbitdb?.identity?.id
    if (!me || typeof _dbMyAddressBook?.history !== 'function') return []
    const versions = []
    for await (const record of _dbMyAddressBook.history({ amount: HISTORY_ENTRIES })) {
        if (record.value?.owner === me && record.value.own === true) versions.push(record.value)
    }
    return earlierBusinessCards(versions, current ?? ownCard())
}

/** our own card as our address book shows it (own.js); none before we save one */
function ownCard() {
    return ownCardOf(_myAddressBook, _orbitdb?.identity?.id)
}

let _onboardingTokens
/** the invitation link tokens issued on this device */
function onboardingTokens() {
    _onboardingTokens ??= createOnboardingTokenStore(deviceStorage)
    return _onboardingTokens
}

/**
 * A token for our invitation link (QR code): the first person who answers the link is
 * taken without us confirming; for anybody after them, or after 24 hours, we are asked. A
 * link for a post (#298) works for `days` instead, has no first person, and everybody who
 * answers it is asked for.
 *
 * @param {{ twoWay?: boolean, circle?: string, businessCard?: string, days?: number }} options twoWay: whether they may share
 *   their contact data with us in return (#86): then we send them an invitation without
 *   asking, when they ask for one; circle: the one whoever opens it joins (#100), '' for the
 *   whole card; businessCard: the business card they get (business-cards.js), '' the default one; both
 *   kept on this device, not in the link; days: a link for a post, one of POST_LINK_DAYS
 * @returns {Promise<{ token: string, key: string, expiresAt: number }>} the token, the key of the link's
 *   mailbox (#163) and when it expires
 */
export async function issueOnboardingToken({ twoWay = true, circle, businessCard, days } = {}) {
    const post = POST_LINK_DAYS.includes(days)
    // one link for one post: the one with these choices that still works is shown again
    const earlier = post ? onboardingTokens().postLink({ twoWay, circle, businessCard, days }) : undefined
    if (earlier) return { token: earlier.text, key: earlier.key, expiresAt: earlier.expiresAt }
    const token = await createOnboardingToken(await signer(), { twoWay, ...(post ? { ttlMs: days * ONBOARDING_TOKEN_TTL_MS } : {}) })
    // the link's key: with it our card waits on the relay for whoever opens the link while
    // this phone is offline, and their answer waits there for us (#163, link-mail.js)
    const key = newLinkKey()
    onboardingTokens().issued({ ...token, circle, businessCard, key, ...(post ? { post: true, days } : {}) })
    scheduleOffer({ token: token.text, nonce: token.nonce, key, circle, businessCard, post })
    return { token: token.text, key, expiresAt: token.expiresAt }
}

/**
 * The start screen's list of our links for a post (#298), with how many got our card through
 * each. The answers to a link that is not listed any more (withdrawn, run out) wait no more.
 */
function showPostLinks() {
    const links = onboardingTokens().posts()
    postLinks.set(links.map(({ nonce, expiresAt, shared }) => ({ nonce, expiresAt, shared })))
    const listed = new Set(links.map((link) => link.nonce))
    let dropped = false
    for (const [did, waiting] of postAnswersWaiting) {
        if (listed.has(waiting.nonce)) continue
        postAnswersWaiting.delete(did)
        postMailOf.delete(did)
        dropped = true
    }
    if (dropped) showPostAnswers()
}

/**
 * Withdraws a link for a post of ours (#298): nobody's answer to it is taken from here on, also
 * none that waits in the list, and a note in its mailbox asks the apps that open it not to show
 * our card (link-mail.js `withdrawn`). What somebody took from it before stays with them.
 *
 * @param {string} nonce the link's, as postLinks lists it
 */
export async function withdrawPostLink(nonce) {
    const link = onboardingTokens().withdraw(nonce)
    showPostLinks()
    if (!link) return
    console.log('withdrew a link for a post')
    const mailbox = await mailboxOf(link.key)
    await leaveMail(mailbox, await sealWithdrawn(await signer(), link.key, { token: link.text }), 'the note that the link for a post is withdrawn')
}

/** how long a link is on screen before our card is left for it: the dialog's choices make a new link each */
const OFFER_AFTER_MS = 1000
let offerTimer
function scheduleOffer(link) {
    clearTimeout(offerTimer)
    offerTimer = setTimeout(() => void leaveOffer(link).catch((error) => console.log('could not leave our card for the invitation link:', error?.message)), OFFER_AFTER_MS)
}

/** the open mailboxes of links, by their id: `Promise<mailbox>` */
const mailboxes = new Map()
/** the cards that came with answers in a mailbox, until their request is answered: sender -> card */
const mailedCards = new Map()

/** the mailbox of a link, opened once and read again whenever something arrives in it */
async function mailboxOf(key) {
    const id = await mailboxIdOf(key)
    let opening = mailboxes.get(id)
    if (!opening) {
        opening = openMailbox(_orbitdb, id)
        mailboxes.set(id, opening)
        opening.then(
            (mailbox) => mailbox.events.on('update', () => void readLinkMail()),
            () => mailboxes.delete(id)
        )
    }
    return opening
}

/**
 * How often a database is handed to the relays again when none took all of it
 * (relay-heads.js relayHolding asks for half a minute each time): what waits for somebody
 * is of use only on a relay, and an app that has just started may not have one yet.
 */
const RELAY_ROUNDS = 4
/** what is being handed to the relays now, by database and name: each round sends the heads of then */
const handingOver = new Map()

/**
 * Hands `db` to the relays we are connected to, and says in the log once one holds all of it.
 *
 * @returns {Promise<boolean>} whether a relay holds all of it now; never rejects
 */
function handToRelays(db, what) {
    if (!db?.address) return Promise.resolve(false)
    const address = `${db.address} ${what}`
    const running = handingOver.get(address)
    if (running) return running
    const rounds = async () => {
        for (let round = 1; round <= RELAY_ROUNDS; round++) {
            if (await relayHolding(db, { libp2p: _libp2p, relays: relayPeerIds })) {
                console.log(`a relay holds ${what}`)
                return true
            }
            console.log(`no relay holds all of ${what} yet${round < RELAY_ROUNDS ? ': asking again' : ''}`)
        }
        return false
    }
    const handing = rounds()
        .catch((error) => {
            console.log(`could not ask a relay for ${what}:`, error?.message)
            return false
        })
        .finally(() => handingOver.delete(address))
    handingOver.set(address, handing)
    return handing
}

/** adds a mail to a mailbox, and says in the log once a relay holds it */
async function leaveMail(mailbox, mail, what) {
    const hash = await mailbox.add(mail)
    handToRelays(mailbox, what)
    return hash
}

/**
 * Our own book, handed to a relay now: what waits in a mailbox leads to it (the other side
 * writes their card into it while we are offline), and a book reaches a relay only in part
 * while its owner is alone with it (relay-heads.js relayHolding sends our heads).
 */
function handBookToRelay() {
    handToRelays(_dbMyAddressBook, 'our address book')
}

/** a card from a mailbox as our book keeps it: theirs, under their key (keyInOurBook), without what only an own card has */
function cardFromMail(card, did, key) {
    // eslint-disable-next-line no-unused-vars
    const { own, subscriber, about, businessCards, invitation, onBoardingToken, id, person, as, invites, ...rest } = card
    return { ...rest, _id: key, owner: did }
}

/**
 * Our card for a link, left in its mailbox (#163): as the code's circle and business card
 * make it, signed by us and sealed to the link. Whoever opens the link while this phone is
 * offline reads it there.
 */
async function leaveOffer({ token, nonce, key, circle, businessCard, post = false }) {
    const me = _orbitdb?.identity?.id
    const own = ownCard()
    if (!me || !own) return
    // eslint-disable-next-line no-unused-vars
    const { own: _own, id, ...card } = cardForContact(own, { fields: fieldsOf(_circles, circle || undefined), businessCard: businessCard ?? '' })
    const mailbox = await mailboxOf(key)
    await leaveMail(mailbox, await sealOffer(await signer(), key, { token, card: { ...card, _id: contactKey(me), owner: me }, post }), 'our card for the invitation link')
    // from now on its mailbox is read for answers
    onboardingTokens().offered(nonce)
    if (post) showPostLinks()
    console.log(`left our card for the invitation link in its mailbox ${mailbox.address}`)
    handBookToRelay()
}

/* ---------------------------------------------------------------------------------------
 * "Meine Designs" (#321, lib/card/my-designs.js): the designs of our own, each a document of
 * our book, apart from the business cards that use them. Import adds, a design taken from a
 * set or a collection adds, and the designs our card had from before are taken over once.
 * ------------------------------------------------------------------------------------- */

/** the device's note that the designs of our card were taken over, per identity */
const takenOverKey = (me) => `decontact.my-designs.taken.${me}`
let _settlingDesigns = false

/**
 * Adds designs to "Meine Designs": each drawing once, as long as there is room.
 *
 * @param {{ name?: string, template: object }[]} designs
 * @returns {Promise<{ entries: string[], added: number, full: number }>} entries: the key of
 *   each design's entry ('' where there was no room)
 */
export async function addMyDesigns(designs) {
    if (typeof _dbMyAddressBook?.put !== 'function') throw new Error('no address book is open')
    const { added, entries, full } = designsToAdd(myDesignsOf(await countingRecords()), designs)
    for (const document of added) await _dbMyAddressBook.put(document)
    if (added.length > 0) await getAddressRecords()
    return { entries, added: added.length, full }
}

/**
 * Removes a design from "Meine Designs". A business card that uses it keeps its copy until
 * another design is chosen for it.
 *
 * @param {string} key
 */
export async function removeMyDesign(key) {
    if (typeof key !== 'string' || !isMyDesign({ _id: key }) || typeof _dbMyAddressBook?.del !== 'function') return
    await _dbMyAddressBook.del(key)
    await getAddressRecords()
}

/**
 * After our card was saved from the form: a design it changed (a text given a field, the
 * other format, a font) reaches the entry it names. Only what this save changed.
 *
 * @param {any} card our card, as saved now
 * @param {any} previous as it was before
 */
export async function myDesignsAfterSave(card, previous) {
    if (typeof _dbMyAddressBook?.put !== 'function') return
    try {
        const changed = designChangedOn(card, previous, myDesignsOf(await countingRecords()))
        for (const entry of changed) await _dbMyAddressBook.put(entry)
        if (changed.length > 0) await getAddressRecords()
    } catch (error) {
        console.log('could not keep the changed design in "Meine Designs":', error?.message)
    }
}

/** the places of our saved card that use an entry ('' the main card, else a business card's id) */
export const placesUsingMyDesign = (key) => placesUsing(ownCard(), key)

/**
 * What our book holds settled with our card, after every read of it:
 * 1. once per device and identity, the designs of our own the card had from before become
 *    entries, and the card names them;
 * 2. the same drawing kept twice (two devices took it over before they synced) is one entry:
 *    the later goes, and the card names the earlier.
 * A change made on the card reaches its entry when the form saves it (myDesignsAfterSave).
 *
 * @param {Array<{ key: string, value: any }>} records our book's
 */
async function settleMyDesigns(records) {
    const me = _orbitdb?.identity?.id
    if (_settlingDesigns || !me || typeof _dbMyAddressBook?.put !== 'function') return
    const card = ownCardOf(records.map((record) => record.value), me)
    if (!card) return
    _settlingDesigns = true
    try {
        let designs = myDesignsOf(records)
        let wrote = false
        // a drawing kept twice: the later entry goes
        const kept = new Set(designs.map((it) => it._id))
        for (const { value } of records) {
            if (!isMyDesign(value) || kept.has(value._id)) continue
            if (!designs.some((it) => sameDrawing(it.template, value.template))) continue
            await _dbMyAddressBook.del(value._id)
            wrote = true
        }
        const taken = deviceStorage.getItem(takenOverKey(me)) === '1'
        const named = new Map()
        // a card naming an entry that went as a double: it names the one kept
        for (const place of takeOverOf(card, designs)) {
            const twin = designs.find((it) => sameDrawing(it.template, place.template))
            if (twin) named.set(place.of, twin._id)
        }
        if (!taken) {
            const left = takeOverOf(card, designs).filter((place) => !named.has(place.of))
            const { added, entries } = designsToAdd(designs, left)
            for (const document of added) await _dbMyAddressBook.put(document)
            left.forEach((place, i) => entries[i] && named.set(place.of, entries[i]))
            designs = [...designs, ...added]
            wrote ||= added.length > 0
            deviceStorage.setItem(takenOverKey(me), '1')
        }
        if (named.size > 0) {
            // into our own book alone: what a contact gets does not change (template.js)
            await _dbMyAddressBook.put(withDesignEntries(card, named))
            wrote = true
        }
        if (wrote) await getAddressRecords()
    } catch (error) {
        console.log('could not settle "Meine Designs":', error?.message)
    } finally {
        _settlingDesigns = false
    }
}

/* ---------------------------------------------------------------------------------------
 * Form links (lib/forms; extensions/contacts.md of UCEP, `form-link`): a one-time link to a
 * form, made from a template the person added, through which somebody without an app adds
 * their card to our book. The link's mailbox carries it all (link-mail.js): our offer, their
 * values, our note that the link closed. Nothing from outside writes into our book: our app
 * checks the values against the template and makes the card itself.
 * ------------------------------------------------------------------------------------- */

const DAY_MS = 24 * 60 * 60 * 1000

/** the templates and links of the identity that is open @param {string} [me] */
const formTemplatesOf = (me = _orbitdb?.identity?.id) => templatesOf(deviceStorage, me)
const formLinksOfMe = (me = _orbitdb?.identity?.id) => formLinksOf(deviceStorage, me)

/** what Settings shows: the templates added, deContact's own first, and the links */
async function showForms() {
    const me = _orbitdb?.identity?.id
    if (!me) {
        formTemplateList.set([])
        formLinkList.set([])
        return
    }
    const shown = []
    for (const kept of formTemplatesOf(me).all()) {
        if (kept.removed) continue
        try {
            const { template, font } = await readTemplate(kept.cid, base64url.baseDecode(kept.file))
            shown.push({ cid: kept.cid, template, font: font ?? 'sans-serif', builtin: kept.builtin === true, addedAt: kept.addedAt })
        } catch (error) {
            console.log(`a template kept here no longer reads: ${kept.cid}`, error?.message)
        }
    }
    formTemplateList.set(shown)
    formLinkList.set(formLinksOfMe(me).all())
}

/**
 * deContact's own template, added once for each identity (extensions/contacts.md: a provider
 * SHOULD ship a neutral one). The person can remove it as any other; it is not added again.
 */
async function addOwnTemplate(me) {
    const templates = formTemplatesOf(me)
    const cid = await neutralTemplateCid()
    if (deviceStorage.getItem(`decontact.forms.builtin.${me}`) || templates.get(cid)) return
    templates.add({ cid, file: base64url.baseEncode(neutralTemplateFile()), addedAt: Date.now(), builtin: true })
    deviceStorage.setItem(`decontact.forms.builtin.${me}`, '1')
}

/**
 * Adds a template the person chose, by its CID and file, once both check out.
 *
 * @param {string} cid
 * @param {Uint8Array} file
 */
export async function addFormTemplate(cid, file) {
    const me = _orbitdb?.identity?.id
    if (!me) throw new Error('no address book is open')
    await readTemplate(cid, file)
    formTemplatesOf(me).add({ cid, file: base64url.baseEncode(file), addedAt: Date.now() })
    await showForms()
}

/**
 * Adds a template by its CID: from this device's blocks, else from peers over bitswap.
 *
 * @param {string} text the CID as the person entered it
 * @returns {Promise<string>} the CID, base32
 */
export async function addFormTemplateByCid(text) {
    const cid = parseTemplateCid(text.trim())
    const bytes = await fetchBlock(_helia, cid, { tries: 3 }).catch(() => {
        throw new TemplateRefused('template-unreachable', '')
    })
    await addFormTemplate(cid.toString(), bytes)
    return cid.toString()
}

/**
 * Adds a template from a file: its CID is made here, and its block kept where bitswap serves
 * it to whoever asks.
 *
 * @param {Uint8Array} bytes
 * @returns {Promise<string>} the CID
 */
export async function addFormTemplateFile(bytes) {
    const cid = await templateCidOf(bytes)
    await addFormTemplate(cid, bytes)
    await _helia?.blockstore.put(parseTemplateCid(cid), bytes)
    return cid
}

/**
 * Removes a template. A link made from it keeps it: the template stays here, hidden, until
 * no open link needs it.
 *
 * @param {string} cid
 */
export async function removeFormTemplate(cid) {
    const me = _orbitdb?.identity?.id
    if (!me) return
    const templates = formTemplatesOf(me)
    const kept = templates.get(cid)
    if (!kept) return
    if (formLinksOfMe(me).open().some((link) => link.cid === cid)) templates.add({ ...kept, removed: true })
    else templates.remove(cid)
    await showForms()
}

/** templates removed while a link needed them, once no open link does */
function forgetUnusedTemplates(me) {
    const templates = formTemplatesOf(me)
    const used = new Set(formLinksOfMe(me).open().map((link) => link.cid))
    for (const kept of templates.all()) if (kept.removed && !used.has(kept.cid)) templates.remove(kept.cid)
}

/**
 * A form link from a template we added (extensions/contacts.md `form-link`): our offer in its
 * mailbox, the link in our list. The same request of an app within a day is the same link.
 *
 * @param {{ cid: string, label?: string, app?: string, grantId?: string, requestId?: string }} request
 * @returns {Promise<{ link: string, expiresAt: number }>} expiresAt: ms since 1970
 */
export async function makeFormLink({ cid, label = '', app = '', grantId = '', requestId }) {
    const me = _orbitdb?.identity?.id
    const own = ownCard()
    if (!me || !own) throw new Error('no address book is open')
    const links = formLinksOfMe(me)
    const earlier = requestId ? links.byRequest(grantId, requestId) : undefined
    if (earlier) return { link: formLinkOf(appUrl(), me, earlier.key), expiresAt: earlier.expiresAt }
    const kept = formTemplatesOf(me).get(cid)
    if (!kept || kept.removed) throw new Error(`the template ${cid} was not added`)
    const file = base64url.baseDecode(kept.file)
    const { template } = await readTemplate(cid, file)
    const key = newLinkKey()
    const id = await mailboxIdOf(key)
    const createdAt = Date.now()
    const expiresAt = createdAt + FORM_LINK_DAYS * DAY_MS
    // our card as a new contact gets it: the circle of new codes, the main business card
    // eslint-disable-next-line no-unused-vars
    const { own: _own, id: _id, ...card } = cardForContact(own, { fields: fieldsOf(_circles, _circles?.defaultCircle || undefined), businessCard: '' })
    const mailbox = await mailboxOf(key)
    await leaveMail(mailbox, await sealFormOffer(await signer(), key, { template: cid, file, card: { ...card, owner: me }, expiresAt }), 'a form link')
    links.add({ id, key, cid, name: template.name, label, app, grantId, ...(requestId ? { requestId } : {}), createdAt, expiresAt, state: 'open' })
    console.log(`made a form link from the template ${cid}, its mailbox ${mailbox.address}`)
    await showForms()
    return { link: formLinkOf(appUrl(), me, key), expiresAt }
}

/**
 * A card a connected app added (`add`, lib/apps): checked there, kept here as a copy that no
 * one updates, under an owner made for it alone, as a card from a form is; marked with the app
 * and when. It never replaces a card: every card an app adds is a new one.
 *
 * @param {Record<string, any>} entries lib/apps/contacts-cards.js entriesOfAdded
 * @param {{ label: string, at: number }} app
 * @returns {Promise<string>} the card's id
 */
async function addCardFromApp(entries, app) {
    const owner = (await signerOfRoot(newRoot())).did
    const key = contactKey(owner)
    await _dbMyAddressBook.put({ ...entries, _id: key, owner, snapshot: true, app })
    console.log(`a connected app added the card ${key}`)
    await getAddressRecords()
    return key
}

/**
 * What the mailboxes of the paired apps need (lib/apps/contacts-mailbox.js, #317): a mailbox
 * opened by its name, as the app opens it, and what a relay holds of it taken before it is read.
 */
function mailboxesForApps() {
    const orbitdb = _orbitdb
    return {
        open: (name) => openNamedMailbox(orbitdb, name),
        fresh: (db) => catchUp(db, { libp2p: _libp2p, helia: _helia, relays: relayPeerIds })
    }
}

/**
 * What `form-link` needs (lib/apps/form-link-requests.js): the templates and links of the
 * identity `me`, a template fetched by its CID, a template the person added, a link made.
 */
function formsForApps(me) {
    return {
        templates: () => formTemplatesOf(me),
        links: () => formLinksOfMe(me),
        fetchTemplate: async (cid) => {
            const kept = formTemplatesOf(me).get(cid)
            if (kept) return base64url.baseDecode(kept.file)
            return fetchBlock(_helia, parseTemplateCid(cid), { tries: 3 })
        },
        addTemplate: (cid, file) => addFormTemplate(cid, file),
        makeLink: (request) => makeFormLink(request)
    }
}

/** the address of one of our form links, to copy again @param {{ key: string }} link */
export const addressOfFormLink = (link) => formLinkOf(appUrl(), _orbitdb?.identity?.id ?? '', link.key)

/**
 * Cancels an open form link: values that come later make no card, and the form says the
 * link was cancelled.
 *
 * @param {string} id the link's id
 */
export async function cancelFormLink(id) {
    const me = _orbitdb?.identity?.id
    const link = me ? formLinksOfMe(me).get(id) : undefined
    if (!link || link.state !== 'open') return
    formLinksOfMe(me).close(id, 'cancelled')
    forgetUnusedTemplates(me)
    await showForms()
    const mailbox = await mailboxOf(link.key)
    await leaveMail(mailbox, await sealFormClosed(await signer(), link.key, { reason: 'cancelled' }), 'the note that a form link was cancelled')
}

/**
 * The values somebody entered in the form of a link of ours: checked against the link's
 * template (the patterns in a worker, pattern-match.js), then a card made of them in our
 * book, which says it came from this link. Values that do not check out make nothing.
 *
 * @param {import('#lib/forms/form-store.js').FormLink} link
 * @param {{ sender: string, values: any, lang: string, parts?: any, at: number }} filled
 * @returns {Promise<boolean>} whether they made a card
 */
async function takeFormValues(link, filled) {
    const me = _orbitdb.identity.id
    const kept = formTemplatesOf(me).get(link.cid)
    if (!kept) {
        console.log(`the template of a form link is gone: ${link.cid}`)
        return false
    }
    const { template } = await readTemplate(link.cid, base64url.baseDecode(kept.file))
    try {
        checkFormValues(template, filled.values, { matches: await patternAnswers(template, filled.values) })
    } catch (error) {
        console.log(`values in the mailbox of a form link do not fit its template: ${error?.message}`)
        return false
    }
    const key = contactKey(filled.sender)
    if (await _dbMyAddressBook.get(key)) return false
    const card = cardOfForm(template, filled.values, { lang: filled.lang, parts: filled.parts })
    await _dbMyAddressBook.put({
        ...card,
        _id: key,
        owner: filled.sender,
        snapshot: true,
        // where it came from: the link's label and the template's name (extensions/contacts.md)
        form: { label: link.label, app: link.app, template: link.name, cid: link.cid, at: filled.at }
    })
    formLinksOfMe(me).close(link.id, 'used', { contact: key })
    forgetUnusedTemplates(me)
    console.log(`a form link made the card ${key}`)
    await getAddressRecords()
    await showForms()
    const mailbox = await mailboxOf(link.key)
    await leaveMail(mailbox, await sealFormClosed(await signer(), link.key, { reason: 'used' }), 'the note that a form link was used')
    return true
}

/** the mailboxes of our open form links: the first values that check out make the card */
async function readFormMail(me) {
    for (const link of formLinksOfMe(me).open()) {
        const mailbox = await mailboxOf(link.key)
        for (const { value } of await mailOf(mailbox)) {
            if (value?.kind !== 'form-values') continue
            const filled = await openFormValues(value, { me, keys: _keys, linkKey: link.key })
            if (!filled.ok) continue
            if (await takeFormValues(link, filled)) break
        }
    }
}

/* ---------------------------------------------------------------------------------------
 * The form page (lib/forms): whoever opens a form link, with no address book here. The
 * network runs on blocks in memory (startNetwork memory), and so does the link's mailbox:
 * once the values are with a relay, nothing of the form stays in this browser.
 * ------------------------------------------------------------------------------------- */

/** Helia, once startNetwork started it: the form page opens its mailbox as soon as it can */
let networkUp
const networkStarted = new Promise((resolve) => (networkUp = resolve))

/** @type {Promise<{ orbitdb: any, signer: any }> | undefined} the form page's OrbitDB, under a key made for this one form */
let _formOrbitdb
/** @type {Map<string, Promise<any>>} the mailbox of each form link opened here, by its id */
const formMailboxes = new Map()

function formOrbitdb() {
    _formOrbitdb ??= (async () => {
        await networkStarted
        // a key for this one form, in memory only: it signs the values, and nothing else
        const signer = await signerOfRoot(newRoot())
        return { orbitdb: await createOrbitDBFor(_helia, signer, './decontact-form'), signer }
    })()
    _formOrbitdb.catch(() => (_formOrbitdb = undefined))
    return _formOrbitdb
}

/** the mailbox of a form link, its heads and index in memory */
async function formMailboxOf(key) {
    const id = await mailboxIdOf(key)
    let opening = formMailboxes.get(id)
    if (!opening) {
        opening = formOrbitdb().then(async ({ orbitdb }) =>
            openMailbox(orbitdb, id, { headsStorage: await MemoryStorage(), indexStorage: await MemoryStorage() })
        )
        formMailboxes.set(id, opening)
        opening.catch(() => formMailboxes.delete(id))
    }
    return opening
}

/**
 * What the mailbox of a form link says: the inviter's offer (her card, the template, when the
 * link expires), and whether she closed the link.
 *
 * @param {string} inviter the DID the link names
 * @param {string} key the link's key
 * @returns {Promise<{ offer?: { template: string, file: Uint8Array, card: object, expiresAt: number }, closed?: 'used' | 'cancelled' }>}
 */
async function readFormLink(inviter, key) {
    const mailbox = await formMailboxOf(key)
    const state = /** @type {any} */ ({})
    for (const { value } of await mailOf(mailbox)) {
        if (value?.kind === 'form' && !state.offer) {
            const offer = await openFormOffer(value, key, { inviter })
            if (offer.ok) state.offer = { template: offer.template, file: offer.file, card: offer.card, expiresAt: offer.expiresAt }
        }
        if (value?.kind === 'form-closed' && !state.closed) {
            const closed = await openFormClosed(value, key, { inviter })
            if (closed.ok) state.closed = closed.reason
        }
    }
    return state
}

/**
 * Follows the mailbox of a form link: `onState` hears what it says now, and again whenever
 * something arrives (the offer comes with the relay a moment after the page opened).
 *
 * @param {string} inviter
 * @param {string} key
 * @param {(state: Awaited<ReturnType<typeof readFormLink>>) => void} onState
 * @returns {() => void} stops following
 */
export function watchFormLink(inviter, key, onState) {
    let stopped = false
    let reading = Promise.resolve()
    const read = () => {
        reading = reading
            .then(() => (stopped ? undefined : readFormLink(inviter, key)))
            .then((state) => state && !stopped && onState(state))
            .catch((error) => console.log('could not read the form link:', error?.message))
    }
    /** @type {any} */
    let mailbox
    formMailboxOf(key).then((opened) => {
        if (stopped) return
        mailbox = opened
        mailbox.events.on('update', read)
        read()
    }, (error) => console.log('could not open the form link:', error?.message))
    return () => {
        stopped = true
        mailbox?.events.off('update', read)
    }
}

/**
 * The values of a form, sealed to the inviter, into the link's mailbox, handed to a relay.
 *
 * @param {string} inviter
 * @param {string} key
 * @param {{ values: object, lang: string, parts?: { given: string, family: string } }} filled
 * @returns {Promise<boolean>} whether a relay holds them
 */
export async function sendFormValues(inviter, key, filled) {
    const mailbox = await formMailboxOf(key)
    const { signer } = await formOrbitdb()
    await mailbox.add(await sealFormValues(signer, inviter, key, filled))
    return handToRelays(mailbox, 'the values of a form')
}

/** the form is sent: what this page held of it goes (its OrbitDB and its key) */
export async function forgetForm() {
    const opened = _formOrbitdb
    _formOrbitdb = undefined
    formMailboxes.clear()
    await opened
        ?.then(({ orbitdb }) => orbitdb.stop())
        .catch((error) => console.log('could not stop the form\'s OrbitDB:', error?.message))
}

/** the open mailboxes of design sets (#215), by their id: `Promise<mailbox>` */
const designMailboxes = new Map()

/** the mailbox of a design set's link, opened once */
async function designMailboxOf(key) {
    const id = await mailboxIdOf(key)
    let opening = designMailboxes.get(id)
    if (!opening) {
        opening = openMailbox(_orbitdb, id)
        designMailboxes.set(id, opening)
        opening.catch(() => designMailboxes.delete(id))
    }
    return opening
}

/**
 * Designs of ours, handed to somebody by a link (#215, card/design-set.js): each design a
 * mail in the mailbox of a new link, signed by us and sealed to the link. Whoever has the
 * link reads them, also while this device is offline, once a relay holds them. Nothing of
 * our card goes along.
 *
 * Every design is sealed before the first is written: one too large for a mail
 * (link-mail.js MailTooLarge) leaves no half set.
 *
 * @param {{ name: string, designs: { name: string, template: object }[] }} set
 * @returns {Promise<{ key: string, held: Promise<boolean> }>} key: the link's; held: whether a
 *   relay holds the set, once that is known
 */
export async function shareDesignSet({ name, designs }) {
    if (!_orbitdb?.identity?.id) throw new Error('no address book is open')
    if (!Array.isArray(designs) || designs.length === 0 || designs.length > MAX_SET_DESIGNS || !designs.every((design) => designOf(design))) {
        throw new TypeError('Not a set of designs')
    }
    const key = newLinkKey()
    const who = await signer()
    const mails = []
    for (const [n, design] of designs.entries()) mails.push(await sealDesign(who, key, setPart({ set: name, of: designs.length, n, design })))
    const mailbox = await designMailboxOf(key)
    for (const mail of mails) await mailbox.add(mail)
    console.log(`left ${mails.length} designs in the mailbox of their link ${mailbox.address}`)
    return { key, held: handToRelays(mailbox, 'our designs for the link') }
}

/** how often, and how long apart, a set's mailbox is asked of the relays while designs are missing */
const SET_TRIES = 30
const SET_TRY_EVERY_MS = 4000

/**
 * The design set of a link (#215), read from its mailbox: now, whenever something arrives in
 * it, and, while designs are missing, from what a relay holds of it.
 *
 * @param {string} key the link's key
 * @param {(set: ReturnType<typeof setOf>, state: { looking: boolean }) => void} onSet the set
 *   as far as it is here (undefined: nothing yet); looking: whether the relays are still asked
 * @returns {() => void} stops reading
 */
export function watchDesignSet(key, onSet) {
    if (!isLinkKey(key)) throw new TypeError('Not the key of a link')
    let stopped = false
    let mailbox
    let set
    let looking = true
    const complete = () => Boolean(set) && set.designs.length === set.of
    let reading = Promise.resolve()
    const read = () => {
        reading = reading
            .then(async () => {
                const opened = []
                for (const { value } of await mailOf(mailbox)) {
                    if (value?.kind !== 'design') continue
                    const mail = await openDesign(value, key)
                    if (mail.ok) opened.push(mail)
                }
                set = setOf(opened)
                if (!stopped) onSet(set, { looking: looking && !complete() })
            })
            .catch((error) => console.log('could not read the designs of the link:', error?.message))
        return reading
    }
    const look = async () => {
        mailbox = await designMailboxOf(key)
        mailbox.events.on('update', read)
        await read()
        for (let attempt = 1; attempt <= SET_TRIES && !stopped && !complete(); attempt++) {
            await catchUp(mailbox, { libp2p: _libp2p, helia: _helia, relays: relayPeerIds }).catch((error) => console.log('could not ask a relay for the designs of the link:', error?.message))
            await read()
            if (!complete()) await new Promise((resolve) => setTimeout(resolve, SET_TRY_EVERY_MS))
        }
        looking = false
        if (!stopped) onSet(set, { looking })
        if (complete()) console.log(`read the ${set.of} designs of the link from its mailbox`)
    }
    void look().catch((error) => {
        console.log('could not open the mailbox of the designs:', error?.message)
        looking = false
        if (!stopped) onSet(set, { looking })
    })
    return () => {
        stopped = true
        mailbox?.events.off('update', read)
    }
}

/**
 * The app's own design collections (#240, card-template/collections.js), made from the designs
 * in its bundle and put into our blockstore: every app holds them, and serves them over bitswap
 * to whoever asks for their CIDs.
 */
async function holdOwnCollections() {
    for (const make of Object.values(OWN_COLLECTIONS)) {
        const { collection, designs } = await make()
        await putBlocks(_helia, [...designs, collection])
    }
}

/**
 * A collection of designs on IPFS (#240, card/design-collection.js), read by its CID with our
 * own Helia: from our blockstore, else over bitswap from the relays and devices we are
 * connected to. No HTTP gateway, no lookup service; every block checked against its CID.
 *
 * @param {string} cid the collection's
 * @param {Parameters<typeof readCollection>[2]} onUpdate the collection as far as it is here
 * @returns {() => void} stops reading
 */
export function watchDesignCollection(cid, onUpdate) {
    const stop = new AbortController()
    void readCollection(_helia, cid, onUpdate, { signal: stop.signal }).catch((error) => {
        if (!stop.signal.aborted) console.log('could not read the design collection:', error?.message)
    })
    return () => stop.abort()
}

/**
 * A collection we opened, on our own card (card/opened-collections.js), so that it is listed
 * again on each of our devices. Into our own book only: no contact gets it (cardForContact),
 * and opening a collection writes nothing into their books. Without a card of ours, or for one
 * of the app's own collections, nothing is kept.
 *
 * @param {{ cid: string, name?: string }} collection
 * @returns {Promise<boolean>} whether the card was written
 */
export async function rememberOpenedCollection({ cid, name }) {
    if (OWN_COLLECTIONS[cid]) return false
    return writeOwnCardOnly((card) => withOpened(card, { cid, name }))
}

/**
 * A collection we opened, off the list on our own card again (rememberOpenedCollection).
 *
 * @param {string} cid
 * @returns {Promise<boolean>} whether the card was written
 */
export function forgetOpenedCollection(cid) {
    return writeOwnCardOnly((card) => withoutOpened(card, cid))
}

/** our card as `change` makes it, into our own book alone; nothing when it gives undefined */
async function writeOwnCardOnly(change) {
    const me = _orbitdb?.identity?.id
    if (!me || typeof _dbMyAddressBook?.put !== 'function') return false
    // the card as our book holds it (nameRelaysOnCard)
    const own = ownCardOf((await countingRecords()).map((record) => record.value), me)
    const next = own && change(own)
    if (!next) return false
    await _dbMyAddressBook.put(next)
    await getAddressRecords()
    return true
}

/**
 * Designs of ours as a public collection on IPFS (#240): a file for each design and one for
 * the collection, put into our blockstore, from where bitswap serves them to whoever has the
 * CID. Nothing is sealed: a collection is public in effect, and it cannot be taken back.
 * Only the designs go along, nothing of our card.
 *
 * Our card then names the collection and its designs (card/published-collections.js), so that
 * the relays that keep our book pin them (encryption/cards.js mediaIds) and hand them out
 * while none of our devices is online, and our book is handed to the relays at once. Without a
 * card of ours there is nothing to name it in.
 *
 * @param {{ name?: string, description?: string, designs: { name?: string, template: object }[] }} set
 * @returns {Promise<string>} the collection's CID
 */
export async function publishDesignCollection({ name, description, designs }) {
    if (!_helia) throw new Error('the network is not started')
    const files = []
    for (const design of Array.isArray(designs) ? designs : []) {
        const checked = designOf(design)
        if (!checked) throw new TypeError('Not a design')
        // one of the app's own goes with its variants, its cover and its melody; one of ours
        // without the values it was drawn with: a collection is public (card-template/neutral.js)
        const { builtin } = /** @type {any} */ (checked.template)
        files.push(builtin ? { name: checked.name, variants: variantsOf(checked.template), cover: coverOf(checked.template), melody: melodyOf(checked.template) } : { name: checked.name, variants: checked.template.variants.map(withoutValues), fonts: checked.template.fonts })
    }
    const blocks = await collectionBlocks({ name, description, designs: files })
    await putBlocks(_helia, [...blocks.designs, blocks.collection])
    const cid = blocks.collection.cid.toString()
    console.log(`put the design collection ${cid} with ${files.length} designs into our blockstore`)
    const card = ownCard()
    if (card) {
        // in the background: the link is there once our blockstore has the collection. Then our
        // book to the relays, which saving our card alone does not do (handBookToRelay)
        void saveOwnCard(withPublished(card, { cid, name, designs: blocks.designs.map((block) => block.cid.toString()) }))
            .then(handBookToRelay)
            .catch((error) => console.log('could not name the design collection on our card:', error?.message))
    }
    return cid
}

/**
 * A design taken (#215): as a new business card of ours, or as the design of one we have.
 *
 * @param {{ name?: string, template: object }} design
 * @param {{ into?: string }} [options] into: the business card that gets the design, '' for the
 *   main one; without it a new business card is made
 * @returns {Promise<string | undefined>} the business card's id ('' for the main one); undefined
 *   when it could not be done: no card of ours yet, no room, no such business card
 */
export async function takeDesign(design, { into } = {}) {
    const card = ownCard()
    const checked = designOf(design)
    if (!card || !checked) return undefined
    // one of our own goes into "Meine Designs" too (#321), and the card names its entry
    let entry = ''
    if ('variants' in checked.template) entry = (await addMyDesigns([checked]).catch(() => ({ entries: [''] }))).entries[0]
    const named = (next, place) => (entry ? withDesignEntries(next, new Map([[place, entry]])) : next)
    if (into === undefined) {
        const added = withDesignAsBusinessCard(card, checked)
        if (!added) return undefined
        await saveOwnCard(named(added.card, added.id))
        return added.id
    }
    const changed = withDesignFor(card, into, checked)
    if (!changed) return undefined
    await saveOwnCard(named(changed, into))
    return into
}

/**
 * Designs of ours, offered to a contact without a link passed on by hand (#215,
 * card/design-offer.js): the set goes into the mailbox of a new link as for anybody
 * (shareDesignSet), and the key of that link into our document about them, from where our
 * card carries it into their book, now and at every later write. Their book is sealed to
 * them and kept by the relays, so the offer reaches every device of theirs, also while
 * either of us is offline. A book that cannot be written now stays owed (writeOwedCards).
 *
 * @param {string} did the contact
 * @param {{ name: string, designs: { name: string, template: object }[] }} set
 * @returns {Promise<{ key: string, held: Promise<boolean> }>} as shareDesignSet
 */
export async function offerDesignsTo(did, set) {
    if (typeof did !== 'string' || did === '' || did === _orbitdb?.identity?.id) throw new TypeError('Designs are offered to a contact')
    const shared = await shareDesignSet(set)
    await _dbMyAddressBook.put(withOffer(_aboutContact?.get(did), did, newOffer({ key: shared.key, name: set.name, count: set.designs.length })))
    await getAddressRecords()
    const card = ownCard()
    if (card) await writeMyCardIntoFollowedBooks(card, { only: did })
    console.log(`offered ${set.designs.length} designs to ${did}`)
    return shared
}

/**
 * Takes back what we offered a contact (offerDesignsTo): our card in their book says nothing
 * of designs any more. Whoever opened the set before keeps what they took, and its link.
 *
 * @param {string} did the contact
 */
export async function withdrawDesigns(did) {
    const about = _aboutContact?.get(did)
    if (!offerOf(about?.designs)) return
    await _dbMyAddressBook.put(withOffer(about, did, undefined))
    await getAddressRecords()
    const card = ownCard()
    if (card) await writeMyCardIntoFollowedBooks(card, { only: did })
}

/**
 * We looked at the designs of a link: where a contact offered them to us (design-offer.js),
 * our document about that contact says so, for all our devices. A set opened by a link
 * nobody offered leaves nothing.
 *
 * @param {string} key the link's key
 */
export async function designsSeen(key) {
    const offered = offersFor(_myAddressBook ?? [], _aboutContact, _orbitdb?.identity?.id).find(({ offer }) => offer.k === key)
    if (!offered || offered.seen || !_dbMyAddressBook) return
    toldOffers.add(key)
    await _dbMyAddressBook.put(withOfferSeen(_aboutContact?.get(offered.did), offered.did, key))
    await getAddressRecords()
}

/** the offers of designs this app saw since it started, by the key of their link */
const toldOffers = new Set()
/** whether our book was read with something in it: what it held then is not news */
let offersPrimed = false

/**
 * Says that a contact offers us designs (design-offer.js), once, when the offer arrives while
 * the app is open: also the one that waited on a relay while the app was closed, since the
 * book is read from this device first. An offer the book held as the app started is not said
 * again; the line on My business card stays until the designs were looked at.
 */
function tellOfOffers() {
    const quiet = !offersPrimed
    if ((_myAddressBook?.length ?? 0) > 0) offersPrimed = true
    for (const { name, offer, seen } of offersFor(_myAddressBook ?? [], _aboutContact, _orbitdb?.identity?.id)) {
        if (seen || toldOffers.has(offer.k)) continue
        toldOffers.add(offer.k)
        if (quiet) continue
        notify(name ? t('notify.designsOffered', { name }) : t('notify.designsOfferedNameless'), 'success', 6000)
    }
}

/** the invitations left in mailboxes since the app started, by "<invitee> <token>": one for each is enough */
const leftReplies = new Set()

/** our invitation for `invitee`, left in the mailbox of the link they came with: once, however often their app asks */
async function leaveReply(invitee, token, request) {
    const link = onboardingTokens().mailboxes().find((it) => it.text === token)
    const left = `${invitee} ${token}`
    if (!link || leftReplies.has(left)) return
    leftReplies.add(left)
    try {
        const mailbox = await mailboxOf(link.key)
        await leaveMail(mailbox, await sealReply(await signer(), invitee, { token, request }), `our invitation for ${invitee}`)
        console.log(`left an invitation for ${invitee} in the mailbox of the link`)
    } catch (error) {
        leftReplies.delete(left)
        throw error
    }
}

/** the notes that links of ours were taken, left or found by this page, or on their way: by token */
const takenNoted = new Map()

/**
 * The note in the mailbox of a link of ours that `invitee` took it (link-mail.js `taken`):
 * once per link, also across reloads (a note of ours already there is enough).
 *
 * @param {string} token
 * @param {string} invitee
 * @returns {Promise<boolean>} whether the note is in the mailbox: none for a link without one
 */
async function leaveTaken(token, invitee) {
    const link = onboardingTokens().linkOf(token)
    if (!link) return false
    let noting = takenNoted.get(token)
    if (!noting) {
        noting = (async () => {
            const mailbox = await mailboxOf(link.key)
            const me = _orbitdb.identity.id
            for (const { value } of await mailOf(mailbox)) {
                if (value?.kind === 'taken' && (await openTaken(value, link.key, { inviter: me, token })).ok) return true
            }
            await leaveMail(mailbox, await sealTaken(await signer(), link.key, { token, by: await takenMark(link.key, invitee) }), 'the note that the invitation link is taken')
            console.log('left the note that the invitation link is taken in its mailbox')
            return true
        })()
        takenNoted.set(token, noting)
        // a note that could not be left is tried again next time
        noting.catch(() => takenNoted.delete(token))
    }
    return noting
}

/**
 * Whether somebody other than us took a link we opened, as its mailbox says: another
 * identity of the same person, as a rule (another browser, or a tab closed before a passkey
 * kept it), or somebody the link was passed on to.
 *
 * @param {{ inviter: string, token: string, key?: string }} exchange
 */
async function takenByOther(exchange) {
    const me = _orbitdb?.identity?.id
    if (!me || !exchange.key) return false
    const mailbox = await mailboxOf(exchange.key)
    const mine = await takenMark(exchange.key, me)
    for (const { value } of await mailOf(mailbox)) {
        if (value?.kind !== 'taken') continue
        const taken = await openTaken(value, exchange.key, { inviter: exchange.inviter, token: exchange.token })
        if (taken.ok && taken.by !== mine) return true
    }
    return false
}

/** the links somebody took before us where the person went on all the same (continueTakenLink) */
const goneOnAnyway = new Set()

/** @param {string} inviter */
/** whether the inviter withdrew this link for a post (#298): their note in its mailbox says so */
async function withdrawnLink(exchange, mail) {
    for (const { value } of mail) {
        if (value?.kind !== 'withdrawn') continue
        if ((await openWithdrawn(value, exchange.key, { inviter: exchange.inviter, token: exchange.token })).ok) return true
    }
    return false
}

/** the link of `inviter` we opened was withdrawn (#298): the onboarding view says so */
function markWithdrawn(inviter) {
    if (get(invitationWithdrawn)[inviter]) return
    console.log(`the link for a post of ${inviter} was withdrawn`)
    invitationWithdrawn.update((all) => ({ ...all, [inviter]: true }))
}

function markTaken(inviter) {
    if (get(invitationTaken)[inviter]) return
    console.log(`the invitation link of ${inviter} was taken already: their app holds our request until the person goes on`)
    invitationTaken.update((all) => ({ ...all, [inviter]: true }))
}

/**
 * The person signed in from this link's page ("Already have a deContact passkey?",
 * OnBoarding.svelte): their temporary identity may have taken the link a moment before. So
 * their request asks the inviter as before, who is offered to merge the two, and nothing says
 * that the invitation was accepted already.
 *
 * @param {string} inviter
 */
export function askEvenIfTaken(inviter) {
    goneOnAnyway.add(inviter)
}

/**
 * The person goes on with a link somebody took before them (OnBoarding.svelte): the inviter
 * is asked, and their dialog says who took it first and offers to merge (duplicates.js).
 *
 * @param {string} inviter
 */
export async function continueTakenLink(inviter) {
    goneOnAnyway.add(inviter)
    invitationTaken.update((all) => {
        const { [inviter]: _, ...rest } = all
        return rest
    })
    await retryExchanges()
}

/** their card from their answer, into our book: only where the link allows a two-way exchange, and none is there yet */
async function keepMailedCard(sender, twoWay) {
    const card = mailedCards.get(sender)
    mailedCards.delete(sender)
    if (!card || !twoWay || cardOf(sender)) return
    await _dbMyAddressBook.put(cardFromMail(card, sender, await keyInOurBook(sender)))
    await getAddressRecords()
    console.log(`took the card of ${sender} from the mailbox of the link`)
}

let readingMail = Promise.resolve()
/**
 * Reads the mailboxes (#163), one read at a time: the answers to the links of this device,
 * and, for the links we opened, the inviter's card and their invitation for us.
 */
function readLinkMail() {
    readingMail = readingMail.then(readMailNow).catch((error) => console.log('could not read the mailboxes of the links:', error?.message))
    return readingMail
}

/**
 * Answers in our links' mailboxes that waited while as many requests as can wait were waiting
 * (roomFor): they stay in the mailbox, untaken, and are read once a request is answered. A link
 * for a post (#298) can have many.
 */
let mailLeft = false

async function readMailNow() {
    const me = _orbitdb?.identity?.id
    if (!me || !_keys || !_dbMyAddressBook?.address) return
    // the form links of this identity (lib/forms): values that check out make a card
    await readFormMail(me).catch((error) => console.log('could not read the mailboxes of the form links:', error?.message))
    // the links of this device: an answer is a request, taken as one that arrives from their phone
    links: for (const link of onboardingTokens().mailboxes()) {
        const mailbox = await mailboxOf(link.key)
        for (const { hash, value } of await mailOf(mailbox)) {
            if (value?.kind !== 'answer' || onboardingTokens().tookMail(link.nonce, hash) || postMailRead.has(hash)) continue
            const answer = await openAnswer(value, { me, keys: _keys, token: link.text })
            if (!answer.ok) continue
            if (link.post) {
                // a link for a post (#298): an answer decided on, here or before a reload, is done with
                if (onboardingTokens().answerOf(link.nonce, answer.sender)) {
                    onboardingTokens().takeMail(link.nonce, hash)
                    continue
                }
                // as many answers wait in the list as may: it stays in the mailbox for the next read
                if (!postAnswersWaiting.has(answer.sender) && postAnswersWaiting.size >= MAX_POST_ANSWERS) {
                    mailLeft = true
                    break links
                }
            }
            // no room for another sender's request: it stays in the mailbox for the next read
            if (!pendingRequests.has(answer.sender) && !roomFor(undefined)) {
                mailLeft = true
                break links
            }
            if (link.post) {
                // it stays in the mailbox, untaken, until the person decided on it (answerPostAnswer):
                // after a reload it is read again, and waits in the list again
                postMailRead.add(hash)
                postMailOf.set(answer.sender, [...(postMailOf.get(answer.sender) ?? []), { nonce: link.nonce, hash }])
            } else if (!onboardingTokens().takeMail(link.nonce, hash)) continue
            console.log(`an answer of ${answer.sender} waited in the mailbox of our link`)
            if (answer.card) mailedCards.set(answer.sender, answer.card)
            // a link for a post (#298) has no first person, and its answers may be as old as it is
            await handleMessage(answer.request, undefined, { maxAgeMs: answerAgeOf(link), ...(link.post ? {} : { claim: link.text }) })
                .catch((error) => console.log(`could not take the answer of ${answer.sender}:`, error?.message))
        }
    }
    // the links we opened
    for (const exchange of exchanges().all()) {
        if (!exchange.key) continue
        const mailbox = await mailboxOf(exchange.key)
        const mail = await mailOf(mailbox)
        // somebody took the link before us: said, and their app holds our request (quietIfTaken)
        const taken = !exchange.choice && !goneOnAnyway.has(exchange.inviter) && (await takenByOther(exchange))
        if (taken) markTaken(exchange.inviter)
        // a link for a post they withdrew (#298): their card is not taken from it, and the page says so
        const withdrawn = await withdrawnLink(exchange, mail)
        if (withdrawn) markWithdrawn(exchange.inviter)
        // their card: once their phone did not answer, or the link was taken, or at once for a
        // link for a post (#298), and as long as our book has none of theirs
        const notAnswering = get(invitationDelivery)[exchange.inviter]?.delivered === false
        // whether it is one is read once (exchanges.js forPost), also when their card is here already
        const takeCard = !withdrawn && !cardOf(exchange.inviter)
        if (takeCard || exchange.post !== true) {
            for (const { value } of mail) {
                if (value?.kind !== 'offer') continue
                const offer = await openOffer(value, exchange.key, { inviter: exchange.inviter, token: exchange.token })
                if (!offer.ok) continue
                if (offer.post) exchanges().forPost(exchange.inviter)
                if (!takeCard || !(notAnswering || taken || offer.post)) break
                await _dbMyAddressBook.put({ ...cardFromMail(offer.card, exchange.inviter, await keyInOurBook(exchange.inviter)), snapshot: true })
                await getAddressRecords()
                console.log(`took the card of ${exchange.inviter} from the mailbox of the link: ${offer.post ? 'a link for a post' : taken ? 'the link was taken' : 'their phone is not answering'}`)
                break
            }
        }
        // their invitation for us, once we chose to share
        for (const { hash, value } of mail) {
            if (value?.kind !== 'reply') continue
            const reply = await openReply(value, { me, keys: _keys, inviter: exchange.inviter, token: exchange.token })
            if (!reply.ok || !exchanges().takeMail(exchange.inviter, hash)) continue
            console.log(`an invitation of ${exchange.inviter} waited in the mailbox of the link`)
            await handleMessage(reply.request, undefined, { maxAgeMs: replyAgeOf(exchanges().get(exchange.inviter) ?? exchange) })
                .catch((error) => console.log(`could not take the invitation of ${exchange.inviter}:`, error?.message))
        }
    }
}

/**
 * Our answer to a link whose inviter's phone is not answering, left in its mailbox (#163):
 * the request we keep sending their device, and, with "Save and share", our card for them.
 * Once per choice.
 */
async function leaveAnswer(exchange) {
    if (!exchange.key || !exchange.choice || exchange.mailed === exchange.choice) return
    // one at a time for each inviter: the choice and the next round of asking both come here
    const leaving = `${exchange.inviter} ${exchange.choice}`
    if (leavingAnswers.has(leaving)) return
    leavingAnswers.add(leaving)
    try {
        await leaveAnswerNow(exchange)
    } finally {
        leavingAnswers.delete(leaving)
    }
}
const leavingAnswers = new Set()

async function leaveAnswerNow(exchange) {
    // left meanwhile, by the round before
    if (exchanges().get(exchange.inviter)?.mailed === exchange.choice) return
    const own = ownCard()
    if (!own) return
    const sharing = exchange.choice === 'share' && exchange.twoWay
    const request = await addressRequest(exchange.inviter, { onBoardingToken: exchange.token, twoWay: sharing })
    // eslint-disable-next-line no-unused-vars
    const { invitation, ...card } = cardFor(own, undefined, exchange.inviter)
    const mailbox = await mailboxOf(exchange.key)
    await leaveMail(mailbox, await sealAnswer(await signer(), exchange.inviter, { token: exchange.token, request, ...(sharing ? { card } : {}) }), `our answer for ${exchange.inviter}`)
    exchanges().mailed(exchange.inviter, exchange.choice)
    console.log(`left our answer for ${exchange.inviter} in the mailbox of the link${sharing ? ', with our card' : ''}`)
    handBookToRelay()
}

let _exchanges
/** the invitation links we opened, as the invitee (exchanges.js) */
function exchanges() {
    _exchanges ??= createExchangeStore(deviceStorage)
    return _exchanges
}

/** a request dialog would interrupt the onboarding: they wait (#86) */
function holdDialogs() {
    if (releaseDialogs) return
    dialogsAllowed = new Promise((resolve) => (releaseDialogs = resolve))
}

function allowDialogs() {
    releaseDialogs?.()
    releaseDialogs = undefined
    dialogsAllowed = Promise.resolve()
}

/**
 * We opened an invitation link (#86). Nothing is sent yet (sendInvitationLinkRequest),
 * so the person can save and choose before the network is up.
 *
 * @param inviter the DID in the link
 * @param onBoardingToken the token in the link
 * @param peer the inviter's device in the link: where requests go (contact-protocol.js)
 * @param key the link's key: its mailbox holds their card while their phone is offline (#163)
 * @param relay the address of the inviter's relay in the link (#234): their device and the
 *   link's mailbox are reached through it, also when we use no relay of theirs
 * @returns {Promise<{ twoWay: boolean, problem?: 'expired' | 'invalid' }>} twoWay: whether we
 *   may share our card back: the token is the inviter's, valid, and allows it. problem: the
 *   link expired, or its token is missing or not the inviter's (a link that lost a part on
 *   its way); the page says so (OnBoarding.svelte), as the inviter is then asked
 */
export async function openInvitationLink(inviter, onBoardingToken, peer, key, relay, { pairwise } = {}) {
    onboardingWith = inviter
    holdDialogs()
    // the link says their app uses a DID per relationship (#273): kept with the exchange, for after a reload
    if (pairwise === true) noteCapable(inviter)
    if (peer) peerOf.set(inviter, peer)
    const named = noteRelayOf(inviter, relay)
    const verified = onBoardingToken === undefined
        ? { ok: false, reason: 'has no token' }
        : await verifyOnboardingToken(onBoardingToken, { inviter })
    if (!verified.ok) {
        // their device asks them; a request they send back is asked for in our dialog
        console.log(`the invitation link of ${inviter} ${verified.reason}: they will be asked`)
        return { twoWay: false, problem: verified.reason === 'has expired' ? 'expired' : 'invalid' }
    }
    const exchange = exchanges().opened({ inviter, token: onBoardingToken, expiresAt: verified.token.expiresAt, twoWay: verified.token.twoWay, peer, ...(isLinkKey(key) ? { key } : {}), ...(named ? { relay: named.addresses[0] } : {}), ...(pairwise === true ? { pairwise: true } : {}) })
    // said again: an address book that opened while the token was checked forgot it (startAddressBook)
    if (exchange.pairwise === true) noteCapable(inviter)
    // a link opened in the running app: whether we have them is known at once (#263)
    await lookForInviters()
    return { twoWay: exchange.twoWay }
}

/**
 * Whether we had the inviter of each link we opened when it was opened (#263): looked up in
 * our book once, before the link brings anything, and kept with the exchange (exchanges.js
 * `knew`). Somebody we have is told so on the link's page instead of "was added", and their
 * phone hears once that the link was opened (exchangeNeeds). A copy from a link's mailbox, a
 * placeholder and an answer of "request canceled" are no card we had.
 */
async function lookForInviters() {
    const me = _orbitdb?.identity?.id
    if (!me || typeof _dbMyAddressBook?.all !== 'function') return
    const open = exchanges().all().filter((exchange) => typeof exchange.known !== 'boolean' || exchange.knownBy !== me)
    if (open.length === 0) return
    try {
        const cards = (await countingRecords()).map((record) => record.value)
        for (const { inviter } of open) {
            const known = cards.some((card) => isCardOf(card, inviter) && card.subscriber !== true && !isAbout(card) && card.snapshot !== true)
            exchanges().knew(inviter, known, me)
            if (known) console.log(`the invitation link of ${inviter}: we have their card already`)
        }
    } catch (error) {
        console.log('could not look whether we have the inviters of our links:', error?.message)
    }
    showInvitersKnown()
}

/**
 * Whose link we opened although we had them, for the link's page (OnBoarding.svelte), and
 * whether our card is with them: true where a record of ours names their book
 * (rememberTheirBook, written with our card), false where we stopped sharing (about.js),
 * else not known: a card written before #263 left no record, and their book is sealed to them.
 */
function showInvitersKnown() {
    const known = {}
    for (const exchange of exchanges().all()) {
        if (exchange.known !== true || exchange.knownBy !== _orbitdb?.identity?.id) continue
        const withheld = isWithheld(_aboutContact?.get(exchange.inviter))
        known[exchange.inviter] = withheld ? { shared: false } : _theyHaveOurCard.has(exchange.inviter) ? { shared: true } : {}
    }
    invitersKnown.set(known)
}

/** the books a hidden record of ours names (rememberTheirBook), by their owner's DID: our card is in them */
let _theyHaveOurCard = new Map()

/**
 * What the person chose when they opened this link here before (exchanges.js), and whether
 * our card went into the inviter's book; undefined if they did not choose. To be asked once
 * the identity is there: a tab that takes over another's temporary identity gets its
 * exchanges with it (tab-handover.js), after the link was opened.
 *
 * @param {string} inviter
 * @param {string | undefined} onBoardingToken
 * @returns {{ choice: string, shared: boolean } | undefined}
 */
export function earlierChoice(inviter, onBoardingToken) {
    const exchange = exchanges().get(inviter)
    if (!exchange?.choice || exchange.token !== onBoardingToken) return undefined
    return { choice: exchange.choice, shared: Boolean(exchange.shared) }
}

/**
 * Once the network is up: ask the inviter for their card, and, when the token allows a
 * two-way exchange, for an invitation in case we share ours. Resent until we have what we
 * need (retryExchanges).
 */
export async function sendInvitationLinkRequest(inviter, onBoardingToken) {
    if (!exchanges().get(inviter)) return requestAddress(inviter, false, onBoardingToken, peerOf.get(inviter)) // asked for, as any request
    await lookForInviters()
    await writePlaceholder(inviter, onBoardingToken, peerOf.get(inviter))
    await retryExchanges()
    // the link's mailbox: whether somebody took the link before us (readMailNow), and her card while her phone is off
    void readLinkMail()
}

/**
 * We saved our card in the onboarding view and chose (#86, exchanges.js CHOICES). A
 * request of the inviter that waited is answered by the choice, and dialogs may appear
 * again.
 */
export async function chooseExchange(inviter, choice) {
    const exchange = exchanges().chose(inviter, choice)
    if (!exchange) console.log(`no valid invitation link of ${inviter}: nothing chosen`)
    // saved before the network was up: the placeholder their card is to replace
    else {
        // after a reload the link's relay is known from the exchange alone
        if (exchange.relay && !relayOf.has(inviter)) noteRelayOf(inviter, exchange.relay)
        await writePlaceholder(inviter, exchange.token, exchange.peer)
    }
    // their phone has not taken our request: the choice waits for them in the link's mailbox (#163)
    if (exchange?.key && get(invitationDelivery)[inviter]?.delivered !== true) {
        void leaveAnswer(exchange).catch((error) => console.log(`could not leave our answer for ${inviter}:`, error?.message))
    }
    leaveInvitationLink(inviter)
    // with 'share' and no invitation at hand: ask for one now, in the background, as every
    // later try is; the form need not wait for the other phone (#110)
    void retryExchanges().catch((error) => console.log('could not ask the inviter again:', error?.message))
}

/** the onboarding view is gone: a request that waited is answered, or asked for in the dialog */
export function leaveInvitationLink(inviter) {
    if (onboardingWith !== inviter) return
    onboardingWith = undefined
    allowDialogs()
    const held = heldInvitations.get(inviter)
    heldInvitations.delete(inviter)
    // through the queue, so that one request of theirs is answered at a time
    if (held && !(pendingRequests.get(inviter)?.request.timestamp > held.timestamp)) {
        pendingRequests.set(inviter, { request: held, receivedAt: Date.now() })
        processMessageQueue()
    }
    showWaiting()
}

/** a placeholder card is ours, under the key the contact's card will have */
const isPlaceholder = (card, did) => card?.firstName === 'invited' && card?.lastName === did

/** the card of `did` our book shows, not our placeholder for it */
const cardOf = (did) => _myAddressBook?.find((it) => it.owner === did && !isPlaceholder(it, did))

/**
 * The codes we showed (link-outcomes.js): a two-way exchange whose card arrived is complete,
 * and Exchange lists those whose card may still come.
 */
function showGiven() {
    const completed = linkOutcomes.bookChanged(_myAddressBook ?? [])
    for (const { did } of completed) console.log(`the card of ${did} arrived: the exchange is complete`)
    exchangesGiven.set(linkOutcomes.waiting())
    // any other contact whose card is new in our book (#99); a code we showed says its own
    const told = new Set(completed.map(({ did }) => did))
    const arrived = arrivals.look(_myAddressBook ?? [], {
        me: _orbitdb?.identity?.id,
        toldElsewhere: (did) => told.has(did) || linkOutcomes.expects(did)
    })
    for (const { did } of arrived) console.log(`the card of ${did} arrived in our book`)
    // when each contact's card arrived here, or last changed here, for their page (card-times.js)
    cardArrivedAt.set(cardTimes().look(_myAddressBook ?? [], { me: _orbitdb?.identity?.id }))
}

let _cardTimes
function cardTimes() {
    _cardTimes ??= createCardTimes(deviceStorage)
    return _cardTimes
}

/** what we have of each link we opened, and what we still need (exchanges.js) */
function exchangeStates() {
    return exchanges().all().map((exchange) => {
        const card = _myAddressBook?.find((it) => it.owner === exchange.inviter && !isPlaceholder(it, exchange.inviter))
        const needs = exchangeNeeds(exchange, {
            cardArrived: Boolean(card),
            // the copy from the link's mailbox (readMailNow): their phone is asked on
            cardIsCopy: card?.snapshot === true,
            invitationHeld: heldInvitations.has(exchange.inviter),
            declinedByInviter: card?.firstName === 'request canceled'
        })
        return { exchange, card, needs }
    })
}

/** whose phone we wait for: shown as "Waiting for <name>'s phone…" */
function showWaiting() {
    const taken = get(invitationTaken)
    exchangesWaiting.set(exchangeStates().filter(({ exchange, needs }) => needs.waiting && !taken[exchange.inviter])
        .map(({ exchange, card }) => ({ inviter: exchange.inviter, name: card?.firstName || card?.lastName || undefined })))
}

/** how far the request of a link got, for its page (OnBoarding.svelte): how often we asked, and whether their device took it */
function noteDelivery(inviter, delivered) {
    invitationDelivery.update((all) => ({
        ...all,
        [inviter]: { tries: (all[inviter]?.tries ?? 0) + 1, delivered: Boolean(delivered) }
    }))
}

let exchangeTimer
/**
 * Resends the request of every link we opened until we have what we need, every
 * EXCHANGE_RETRY_MS until its token expires (#86): the inviter's phone may not answer
 * while their app is in the background.
 */
async function retryExchanges() {
    clearTimeout(exchangeTimer)
    if (!_dbMyAddressBook?.address || !_libp2p) return
    let again = false
    for (const { exchange, needs } of exchangeStates()) {
        if (!needs.send) continue
        again = true
        try {
            // a new message each time: the recipient drops one it has seen before. Made once their
            // device is reached, which can take seconds: it then carries the name of a card saved
            // meanwhile, and their notice names us (ExchangeNotices.svelte)
            // until the person chose or went on past "accepted already": if somebody else took the link, their app holds it
            const quietIfTaken = !exchange.choice && !goneOnAnyway.has(exchange.inviter)
            const msg = () => addressRequest(exchange.inviter, { onBoardingToken: exchange.token, twoWay: needs.twoWay, quietIfTaken })
            // after a reload the link's relay is known from the exchange alone
            if (exchange.relay && !relayOf.has(exchange.inviter)) noteRelayOf(exchange.inviter, exchange.relay)
            const result = await deliver(exchange.inviter, exchange.peer, msg)
            noteDelivery(exchange.inviter, result.delivered)
            if (result.delivered) {
                console.log(`sent the request of the invitation link to ${exchange.inviter}${needs.twoWay ? ', asking for an invitation' : ''}`)
                // somebody we had already: their phone knows now that we opened the link (#263)
                if (exchange.known === true) exchanges().heard(exchange.inviter)
            } else {
                // their app is in the background, or not reachable yet: the next round tries again
                console.log(`could not deliver the request of the invitation link to ${exchange.inviter}: ${result.error}`)
                // meanwhile the link's mailbox: their card may wait there, and our answer waits there for them (#163)
                if (exchange.key) {
                    await leaveAnswer(exchange).catch((error) => console.log(`could not leave our answer for ${exchange.inviter}:`, error?.message))
                    void readLinkMail()
                }
            }
        } catch (error) {
            console.log(`could not send the request of the invitation link to ${exchange.inviter}:`, error?.message)
        }
    }
    showWaiting()
    clearTimeout(exchangeTimer)
    if (again) exchangeTimer = setTimeout(() => void retryExchanges(), EXCHANGE_RETRY_MS)
}

/**
 * We ask somebody for their card: our request, with our book and an invitation into it,
 * goes peer to peer to their device (contact-protocol.js). A placeholder under the key of
 * their card waits in our book until the card arrives, and names the device and the time
 * of the request, so that a resend after a reload still names it (answered.js).
 *
 * @param _scannedAddress their DID
 * @param nopingpong set to true if Bob should not ask again to exchange the contacts if just happened (prevent the ping pong)
 * @param onBoardingToken if set we send an onBoardingToken back to Alice so she doesn't need a confirmation
 * @param peer their device (contact-address.js); else the one their own request came from
 * @param relay the relay their code named (contact-address.js, #234): `{ id, addresses }` or its address
 * @param {{ pairwise?: boolean }} [can] pairwise: their code says their app uses a DID per relationship (#273)
 * @returns {Promise<void>}
 */
export const requestAddress = async (_scannedAddress, nopingpong, onBoardingToken, peer, relay, { pairwise } = {}) => {
    const scannedAddress = _scannedAddress.trim()
    if (relay) noteRelayOf(scannedAddress, relay)
    if (pairwise === true) noteCapable(scannedAddress)

    try {
        console.log("request requestAddress from", scannedAddress);
        const device = devicesFor(scannedAddress, peer)[0]
        if (!device) {
            console.log(`could not ask ${scannedAddress}: we know no device of theirs`)
            notify(t('notify.noDevice'), 'warning')
            return
        }
        // somebody we have, asked by the person (their code scanned or pasted again, #263): said
        // so, instead of a request whose answer would never show
        const have = nopingpong ? undefined : cardOf(scannedAddress)
        const known = have && isCardOf(have, scannedAddress) && have.snapshot !== true ? have : undefined
        // the invitation lets the recipient write their card into our address book
        const now = Date.now()
        const msg = await addressRequest(scannedAddress, { onBoardingToken, nopingpong, now })
        requestedAt.set(scannedAddress, now)
        delivered.delete(scannedAddress)

        await writePlaceholder(scannedAddress, onBoardingToken, device, now)

        const result = await deliver(scannedAddress, device, msg)
        // a link that expired asks as any request: its page shows how far that got
        if (onboardingWith === scannedAddress) noteDelivery(scannedAddress, result.delivered)
        if (result.delivered) {
            delivered.add(scannedAddress)
            console.log(`sent a request to ${scannedAddress}`)
        } else {
            // their app is in the background, or not reachable yet: the worker tries again
            console.log(`could not deliver the request to ${scannedAddress}: ${result.error}`)
        }
        if (known) {
            // their app answers as before, and their card stays as it is: nothing to wait for
            const name = nameOf(known)
            notify(name ? t('notify.requestKnown', { name }) : t('notify.requestKnownNameless'))
        } else if (result.delivered) notify(t('notify.requestSent'));
        else notify(t('notify.requestNotDelivered'), 'warning');
        startInvitationCheckWorker()
    } catch (error) {
        console.error('Error in requestAddress:', error);
    }
}

/**
 * A placeholder under the key their card will have, naming their device and when we
 * asked; a card we already have stays. A placeholder of an earlier request is renewed.
 * It names the relay their code named too, as their card will name their relays: this
 * device then stays connected to it (followContactRelays), also after a reload.
 */
async function writePlaceholder(did, onBoardingToken, peer, askedAt) {
    // under the DID they have in our book alone, if their app can (#273): where their card comes
    const key = await keyInOurBook(did)
    const existing = await _dbMyAddressBook.get(key)
    if (existing && !isPlaceholder(existing.value, did)) return
    const dummyContact = { _id: key, owner: did, firstName: 'invited', lastName: did }
    if (onBoardingToken !== undefined) dummyContact.onBoardingToken = onBoardingToken
    if (peer !== undefined) dummyContact.peer = peer
    if (askedAt !== undefined) dummyContact.requestedAt = askedAt
    const relay = relayOf.get(did)
    if (relay) dummyContact.relays = [{ id: relay.id, addresses: relay.addresses }]
    if (existing && JSON.stringify({ ...existing.value, ...dummyContact }) === JSON.stringify(existing.value)) return
    await _dbMyAddressBook.put({ ...(existing?.value ?? {}), ...dummyContact })
    await getAddressRecords()
}

/**
 * Resends our requests that did not reach their recipient: their app was in the
 * background, or not reachable yet. One that arrived (a receipt came back) is not resent;
 * the card comes by OrbitDB. The interval grows: 10 seconds, then 20, 30 and so on.
 */
function startInvitationCheckWorker() {

    let iteration = 0; // Track the current iteration
    const executeWorker = async () => {
        console.log("Checking for 'invited' contacts to resend requests...");

        // a card of somebody we removed is no placeholder, whatever it says: a resend would invite them again (#82)
        const allContacts = await countingRecords();
        // the links we opened resend by themselves (retryExchanges)
        const invitedContacts = allContacts.filter((contact) =>
            contact.value.firstName === 'invited' &&
            !exchanges().get(contact.value.owner) &&
            !delivered.has(contact.value.owner) &&
            devicesFor(contact.value.owner, contact.value.peer).length > 0)

        if (invitedContacts.length === 0) {
            console.log("No 'invited' contacts found. Worker will not schedule further checks.");
            return; // Stop scheduling further executions
        }

        for (const contact of invitedContacts) {
            const owner = contact.value.owner
            // a new message each time: the recipient drops one it has seen before; it names the
            // request it repeats, so a recipient who answered that one is not asked again
            const msg = await addressRequest(owner, {
                onBoardingToken: contact.value.onBoardingToken || undefined,
                resentOf: contact.value.requestedAt ?? requestedAt.get(owner)
            })
            const result = await deliver(owner, contact.value.peer, msg)
            if (onboardingWith === owner) noteDelivery(owner, result.delivered)
            if (result.delivered) {
                delivered.add(owner)
                console.log(`Resent address request to ${owner}`);
            } else {
                console.log(`could not resend the request to ${owner}: ${result.error}`);
            }
        }

        // Schedule the next execution
        iteration++;
        const nextInterval = 10 * iteration * 1000; // Calculate the next interval
        console.log(`Scheduling next check in ${nextInterval / 1000} seconds.`);
        setTimeout(executeWorker, nextInterval);
    }

    // Start the first execution
    executeWorker();
}

/**
 * Now we are writing our address directly into Alice address book (we got write permission)
 *
 * @param recipient
 * @param data
 * @returns {Promise<void>}
 */
const SYNC_WAIT_MS = 30_000

/**
 * The requester wrote a placeholder for us into her address book just before she asked
 * us; our copy of her book (just opened) usually hasn't received it yet. Wait until it
 * has - from her directly or from the relay's replica - or give up after SYNC_WAIT_MS.
 */
async function waitForOurEntries(requesterDB, as = _orbitdb?.identity?.id, timeoutMs = SYNC_WAIT_MS) {
    const ours = async () => {
        const entry = await requesterDB.get(contactKey(as))
        return entry ? [entry] : []
    }
    let found = await ours()
    if (found.length > 0) return found
    await new Promise((resolve) => {
        const check = async () => {
            if ((await ours()).length > 0) finish()
        }
        const finish = () => {
            clearTimeout(timer)
            requesterDB.events.off('update', check)
            requesterDB.events.off('join', check)
            resolve()
        }
        const timer = setTimeout(finish, timeoutMs)
        requesterDB.events.on('update', check)
        requesterDB.events.on('join', check)
        void check() // it may have arrived between the first look and subscribing
    })
    return ours()
}

/**
 * @param {{ waitForPlaceholder?: boolean, to?: { firstName?: string, lastName?: string }, notice?: boolean }} options
 *   waitForPlaceholder false: the requester wrote no placeholder for us (the answer to our
 *   invitation link, #86); to: the name their request carries, for the notice
 *   ("Your business card is on its way to Carol."); notice false: none, the caller tells
 * @returns {Promise<string | undefined>} the entry's hash, if we wrote one
 */
export async function writeMyAddressIntoRequesterDB(requesterDB, invitation, { waitForPlaceholder = true, to, notice = true } = {}) {
    try {
        const card = ownCard()
        if (!card) {
            console.log("no contact card of our own yet - nothing written")
            return
        }
        if (!invitation) {
            console.log(`no invitation into ${requesterDB.address} - nothing written`)
            return
        }
        // what a relay holds of their book first: our card is to be newer than all of it
        // (relay-heads.js catchUp); a copy opened anew holds nothing yet
        await catchUp(requesterDB, { libp2p: _libp2p, helia: _helia, relays: relayPeerIds }).catch((error) => console.log(`could not catch up with ${requesterDB.address}:`, error?.message))
        // write after the requester's placeholder, so our card replaces it
        if (waitForPlaceholder) {
            const placeholder = await waitForOurEntries(requesterDB, invitation.invitee)
            if (placeholder.length === 0) console.log(`no placeholder for us in ${requesterDB.address} yet - writing our card anyway`)
        }
        const hash = await putInto(requesterDB, cardFor(card, invitation, requesterDB.bookOwner))
        console.log(`wrote our card into ${requesterDB.address}:`, hash)
        // that our card is with them is known from here on, also once the exchange that brought
        // it is forgotten (#263)
        await rememberTheirBook(requesterDB.bookOwner, requesterDB.address)
        // shared again with somebody we had stopped sharing with
        const about = _aboutContact?.get(requesterDB.bookOwner)
        if (isWithheld(about)) await _dbMyAddressBook.put(withWithheld(about, requesterDB.bookOwner, false))
        // the name their signed request carries
        const name = to?.firstName || to?.lastName
        if (notice) notify(name ? t('notify.cardWritten', { name }) : t('notify.cardWrittenNameless'));
        return hash
    } catch (error) {
        console.error('Error in writeMyAddressIntoRequesterDB:', error);
    }
}

/**
 * Our own card, saved in the onboarding view (#86): into our book, and into every book we
 * already keep our card in.
 */
export async function saveOwnCard(card) {
    // with the time of this change (card/updated.js), and with this device in it, so that
    // contacts reach it (devices.js)
    const changed = stamped(card, ownCard())
    const withDeviceNamed = withDevice(changed, _libp2p?.peerId?.toString()) ?? changed
    // and with our relays as this device has them (card-relays.js): the form's copy of the
    // card may be older than the list
    const withThisDevice = withRelays(withDeviceNamed, get(myRelays)) ?? withDeviceNamed
    await _dbMyAddressBook.put(withThisDevice)
    await getAddressRecords()
    // over the network, in the background: the card is saved once our own book has it, and
    // the form need not wait for the books of others (#110)
    void writeMyCardIntoFollowedBooks(withThisDevice).catch((error) =>
        console.log('could not write our card into the books we follow:', error?.message))
}

/** the followed books whose copy took a relay's state before a change of our card, by address (writeMyCardIntoFollowedBooks) */
const _caughtUp = new Set()

let _owedCards
/** the books this device still owes a change of our card (card-owed.js) */
function owedCards() {
    _owedCards ??= createOwedCards(deviceStorage)
    return _owedCards
}

/**
 * Our contact data changed: replace our card in every address book we were invited into.
 *
 * The books are looked up again first. The list was made when we last answered or opened
 * a request; a contact's card that arrived since (with the address of their book) was not
 * in it, so a change of ours did not reach them until the app was opened again.
 *
 * Our card in a book carries the invitation into it. A copy that does not hold our card yet
 * (opened where nothing was kept: an installed app on an iPhone, a restored browser, a
 * second device) takes what a relay holds first, once per book (relay-heads.js catchUp).
 *
 * Every book is noted as owed the change before any of them is opened (card-owed.js): one
 * that was never opened here takes its time where no relay answers, and the app may be
 * closed by then. A book that cannot be written now - no relay answered, it could not be
 * opened, the write failed - is written when it has news (retryOnNews) or at the next start
 * (writeOwedCards).
 *
 * @param ownCard our card as shown in our own address book
 * @param {{ only?: string | Set<string> }} options only: the DID of the one contact whose book
 *   is written (their circle changed, #100), or of several (moves.js)
 */
export async function writeMyCardIntoFollowedBooks(ownCard, { only } = {}) {
    const me = _orbitdb?.identity?.id
    if (!me) return
    const meant = (followed) => only === undefined || (only instanceof Set ? only.has(followed.value?.owner) : followed.value?.owner === only)
    const change = owedCards().owe((await booksToFollow(me)).filter(meant).map((followed) => followed.value.sharedAddress))
    await initReplicationBackup(me)
    for (const followed of (_followList ?? []).filter(meant)) {
        // not open: it stays owed
        if (!followed.db) continue
        await afterCardWrites(followed.db.address, () => writeMyCardInto(followed.db, ownCard, change))
    }
}

/**
 * Our card into one followed book: written, left alone, or still owed (card-owed.js
 * owedStep). Never throws.
 *
 * @param {any} book a followed book (bookOf)
 * @param ownCard our card as shown in our own address book
 * @param {number} change what the book was owed before the card was read: all this try settles
 */
async function writeMyCardInto(book, ownCard, change) {
    const me = _orbitdb?.identity?.id
    const address = book.address
    try {
        // its owner removed us (#82): our card stays out, the one we have of theirs stays here
        const removed = await removedUs(book, me, { owner: book.bookOwner, keys: _keys })
        // we stopped sharing with them (stopSharing): their book is followed for their card only
        const withheld = isWithheld(_aboutContact?.get(book.bookOwner))
        let ours
        if (!removed && !withheld) {
            ours = (await oursIn(book))?.record
            if (!ours && !_caughtUp.has(address)) {
                // A copy opened where nothing was kept (the app on an iPhone's Home Screen, a browser
                // restored with the passkey, a second device) may not hold our card yet. Without it
                // we would take ourselves for never invited, and the change would go nowhere, for good.
                console.log(`our card is not in our copy of ${address} yet: taking what a relay holds`)
                const relay = await catchUp(book, { libp2p: _libp2p, helia: _helia, relays: relayPeerIds }).catch((error) => console.log(`could not catch up with ${address}:`, error?.message))
                // once is enough: a book we were never invited into is not asked for at every change
                if (relay) _caughtUp.add(address)
                ours = (await oursIn(book))?.record
            }
        }
        const invitation = ours?.value?.invitation
        const step = owedStep({ removed, withheld, invitation, relayAnswered: _caughtUp.has(address) })
        if (step === 'write') {
            await putInto(book, cardFor(ownCard, invitation, book.bookOwner))
            console.log("updated our card in", address)
        } else if (removed) {
            console.log(`not updating our card in ${address}: its owner removed us`)
        } else if (!withheld) {
            console.log(`not updating our card in ${address}: we have no invitation into it${step === 'wait' ? ' yet' : ''}`)
        }
        // written, or not to go there: nothing is owed of this change. Else the book stays owed
        if (step !== 'wait') owedCards().settle(address, change)
    } catch (error) {
        console.log(`could not update our card in ${address}:`, error?.message)
    }
}

/** the write of our card under way in each book, by address: one at a time */
const _cardWrites = new Map()

/** runs `write` once the write of our card under way in the book at `address` is done */
function afterCardWrites(address, write) {
    const turn = (_cardWrites.get(address) ?? Promise.resolve()).then(write)
    const done = turn.catch(() => {})
    _cardWrites.set(address, done)
    void done.then(() => {
        if (_cardWrites.get(address) === done) _cardWrites.delete(address)
    })
    return turn
}

/** the books whose retry waits for its turn, by address: one is enough */
const _retryWaiting = new Set()

/**
 * A followed book that this device still owes a change of our card gets it now, if it can be
 * written now (writeMyCardInto): our card as it is at that moment, once.
 */
function retryOwedCard(book) {
    const address = book.address
    if (owedCards().of(address) === undefined || _retryWaiting.has(address)) return
    _retryWaiting.add(address)
    void afterCardWrites(address, async () => {
        _retryWaiting.delete(address)
        // the change first, the card after it: a later change is not settled with an earlier card
        const change = owedCards().of(address)
        const card = ownCard()
        if (change === undefined || !card) return
        console.log(`our card in ${address} is owed a change: trying again`)
        await writeMyCardInto(book, card, change)
    })
}

/** the followed books that tell us of their news, each once */
const _newsWatched = new WeakSet()

/**
 * News in a followed book - entries its copy did not have ('update'), a peer that holds it
 * ('join') - is when a change of our card that could not be written may go in: the copy may
 * hold our invitation now. One try per event, and none unless the book is owed a change, so
 * our own write, which is news too, starts nothing.
 */
function retryOnNews(book) {
    if (_newsWatched.has(book)) return
    _newsWatched.add(book)
    const news = () => retryOwedCard(book)
    book.events.on('update', news)
    book.events.on('join', news)
}

/**
 * The start of the app, once the books are followed: what an earlier start owes them
 * (card-owed.js). A book we follow no more is owed nothing.
 */
async function writeOwedCards() {
    const me = _orbitdb?.identity?.id
    if (!me) return
    owedCards().keep((await booksToFollow(me)).map((followed) => followed.value.sharedAddress))
    for (const followed of _followList ?? []) {
        if (followed.db) retryOwedCard(followed.db)
    }
}

/**
 * We remove a contact (#59): our card leaves their address book, so no later change of
 * ours reaches them, and their card, placeholder and the record of their book leave ours.
 * What they already received stays with them.
 *
 * Their invitation into our book is revoked first (#82, revocations.js): a card they write
 * back with it does not count, until we invite them again.
 *
 * @param did the contact's DID
 */
export async function removeContact(did, { withdrawCard = true } = {}) {
    const me = _orbitdb?.identity?.id
    if (!did || did === me) return
    // removed: a merge into them is off; one out of them as well
    pendingMerges().forget(did)
    _removing.add(did)
    try {
        await removeRevoked(did, me, { withdrawCard })
    } finally {
        _removing.delete(did)
    }
}

/** removeContact, while the list leaves the documents of `did` to it (deleteCardWrittenBack) */
async function removeRevoked(did, me, { withdrawCard }) {
    await revoke(_dbMyAddressBook, did, { owner: me, keys: _keys })
    console.log(`revoked the invitation of ${did}`)
    // a link of theirs we opened is resent no more: each resend would invite them again
    exchanges().forget(did)
    // and a link of ours they used gets them our card no more
    withdrawLinksOf(did)
    // their card, our placeholder, the record of their book, and our notes about them (#109)
    const records = (await _dbMyAddressBook.all()).filter((record) => record.value?.owner === did || (isAbout(record.value) && record.value.about === did))
    const addresses = new Set(records.map((record) => record.value.sharedAddress).filter((address) => typeof address === 'string'))
    if (!withdrawCard) {
        await keepSharingWith(did, records, addresses)
        console.log(`removed ${did} from our address book: they keep our card`)
        await initReplicationBackup(me)
        await getAddressRecords()
        return
    }
    const theirBooks = await withdrawOurCard(did, addresses)
    for (const record of records) await _dbMyAddressBook.del(record.key)
    console.log(`removed ${did} from our address book`)
    await initReplicationBackup(me)
    await getAddressRecords()
    forgetCopies(theirBooks, did)
}

/**
 * Our card leaves the books of `did` among `addresses`: no later change of ours reaches them.
 *
 * @returns {Promise<string[]>} their books, whose copy goes once a relay holds our deletion (removed-books.js)
 */
async function withdrawOurCard(did, addresses) {
    const me = _orbitdb?.identity?.id
    const theirBooks = []
    for (const address of addresses) {
        try {
            const followed = _followList?.find((it) => it.value?.sharedAddress === address)?.db
                ?? bookOf(await openBook(address))
            if (followed.bookOwner !== did) continue // not their book: nothing of ours to take back
            theirBooks.push(address)
            // under the DID we have there alone (#273), and under our own from before
            let removed = false
            for (const as of [await ourDidIn(did), me]) {
                if (!as || !(await followed.get(contactKey(as)))) continue
                await delFrom(followed, as)
                removed = true
            }
            if (removed) console.log(`removed our card from the address book of ${did}`)
        } catch (error) {
            console.log(`could not remove our card from ${address}:`, error?.message)
        }
    }
    return theirBooks
}

/** in the background: a relay may take a while to hold our deletion */
function forgetCopies(books, owner) {
    void (async () => {
        for (const address of books) await forgetCopy(address, owner)
    })()
}

/**
 * A contact goes from our list and keeps our card: their card, our placeholder and our note
 * go; the record of their book stays, with their name, and so does their circle, so that
 * our card still reaches them with what the circle shows. My business card lists them from
 * now on (recipients.js), where sharing with them can be stopped.
 */
async function keepSharingWith(did, records, addresses) {
    // from the book itself: our list shows their card no more once their invitation is revoked
    const card = records.map((record) => record.value).find((value) => value?.owner === did && value.subscriber !== true && !isPlaceholder(value, did))
    const name = nameOf(card)
    for (const address of addresses) await rememberTheirBook(did, address, { name })
    const about = _aboutContact?.get(did)
    const kept = circleOnly(about)
    for (const record of records) {
        if (record.value?.subscriber === true) continue
        if (kept && record.key === kept._id) continue
        await _dbMyAddressBook.del(record.key)
    }
    if (kept) await _dbMyAddressBook.put(kept)
}

/**
 * `did` gets our card no more, by our own choice (removeContact, stopSharing): what would
 * give it to them again without asking is taken back. The links of ours they used
 * (contact-messages.js withdrawFrom), and our answers in the dialog to a link of ours,
 * which a resend is answered with for this page's life (linkAnswers).
 */
function withdrawLinksOf(did) {
    const withdrawn = onboardingTokens().withdrawFrom(did)
    for (const key of [...linkAnswers.keys()]) {
        if (key.startsWith(`${did} `)) linkAnswers.delete(key)
    }
    if (withdrawn > 0) console.log(`withdrew ${withdrawn} invitation link(s) ${did} used`)
}

/**
 * Our card is no longer shared with `did`: it leaves their book, and they get no more
 * changes of ours. A contact we have stays in our list, marked (about.js withWithheld), and
 * their changes still reach us; somebody our list does not show (recipients.js) is forgotten.
 * What they already received stays with them.
 */
export async function stopSharing(did) {
    const me = _orbitdb?.identity?.id
    if (!did || did === me) return
    // a link of ours they used: their app's next resend would be answered with our card again
    withdrawLinksOf(did)
    const records = (await _dbMyAddressBook.all()).filter((record) => record.value?.owner === did)
    const addresses = new Set(records.map((record) => record.value.sharedAddress).filter((address) => typeof address === 'string'))
    const theirBooks = await withdrawOurCard(did, addresses)
    // the hidden record of their book: nothing of ours is kept there any more
    for (const record of records) {
        if (record.value?.subscriber === true) await _dbMyAddressBook.del(record.key)
    }
    const about = _aboutContact?.get(did)
    const listed = Boolean(cardOf(did))
    if (listed) {
        await _dbMyAddressBook.put(withWithheld(about, did, true))
    } else if (about) {
        await _dbMyAddressBook.del(about._id)
    }
    console.log(`stopped sharing our card with ${did}`)
    await initReplicationBackup(me)
    await getAddressRecords()
    // a contact's book is still followed, for their card; nobody's is kept for nothing
    if (!listed) forgetCopies(theirBooks, did)
}

/**
 * Whether a relay holds our address book and our vault record, asked of the relays we are
 * connected to (relay-heads.js relayHolding). An app installed on an iPhone has a storage of
 * its own and starts empty: it opens with the passkey and gets both from a relay (#181,
 * pwa/install.js installOffer). The answer goes into the store `onRelay`.
 */
export async function checkOnRelay() {
    const logs = vaultLogs()
    let held = Boolean(_dbMyAddressBook && _libp2p) && logs.length > 0
    for (const db of held ? [_dbMyAddressBook, ...logs] : []) {
        held = Boolean(await relayHolding(db, { libp2p: _libp2p, relays: relayPeerIds, tries: 1 }))
        if (!held) break
    }
    onRelay.set(held)
    return held
}

/** the books whose copy is being forgotten: one try at a time each */
const forgetting = new Set()

/** the books we keep a copy of: our own, and every one a record of ours names */
async function keptBooks() {
    const kept = new Set([_dbMyAddressBook?.address])
    for (const record of await countingRecords()) {
        if (typeof record.value?.sharedAddress === 'string') kept.add(record.value.sharedAddress)
    }
    return kept
}

/**
 * Our copy of the book of `owner`, a contact we removed: deleted once a relay holds all of
 * it, our deletion of our card among it (removed-books.js). Otherwise it stays, closed, and
 * the next start tries again.
 */
async function forgetCopy(address, owner) {
    if (forgetting.has(address)) return
    forgetting.add(address)
    try {
        const db = await openBook(address)
        logSyncErrors(db)
        const relay = await relayHolding(db, { libp2p: _libp2p, relays: relayPeerIds })
        // invited again meanwhile: their book is followed again, and stays
        if ((await keptBooks()).has(address)) {
            console.log(`kept our copy of the address book of ${owner}: we follow it again`)
            return
        }
        if (!relay) {
            console.log(`kept our copy of the address book of ${owner} for now: no relay holds all of it yet`)
            await db.close()
            return
        }
        const blocks = await deleteCopy(db, { helia: _helia, store: blockstore })
        console.log(`forgot our copy of the address book of ${owner}: relay ${relay} holds it; ${blocks} blocks deleted`)
    } catch (error) {
        console.log(`could not forget our copy of ${address}:`, error?.message)
    } finally {
        forgetting.delete(address)
    }
}

/** how long the start waits for a relay before it looks for copies to forget */
const RELAY_WAIT_MS = 120_000

/**
 * The copies this browser still holds of books whose owner we removed (a revocation in our
 * book): the ones an earlier version left, and the ones no relay held in time. Each goes
 * as a removal's does, once a relay holds all of it.
 */
async function forgetCopiesOfRemoved() {
    if (typeof globalThis.indexedDB?.databases !== 'function') return
    const removed = revokedDids(await _dbMyAddressBook.all())
    if (removed.size === 0) return
    const copies = await copiesToForget(localBooks(await globalThis.indexedDB.databases()), {
        keep: await keptBooks(),
        removed,
        ownerOf: (address) => addressBookOwner(requestBlocks(), address)
    })
    if (copies.length === 0) return
    console.log(`found ${copies.length} copies of books whose owner we removed`)
    for (let waited = 0; (await relayPeerIds()).size === 0 && waited < RELAY_WAIT_MS; waited += 5_000) {
        await new Promise((resolve) => setTimeout(resolve, 5_000))
    }
    for (const { address, owner } of copies) await forgetCopy(address, owner)
}

/**
 * Our note about a contact (#109): into our own book, sealed to us, never into theirs. An
 * empty note takes the document away.
 *
 * @param {string} did the contact
 * @param {string} text
 */
export async function saveNote(did, text) {
    const about = _aboutContact?.get(did)
    const next = withNote(about, did, text)
    // the document holds nothing but the note: without one it goes
    const onlyTheNote = Object.keys(next).every((field) => ['_id', 'about', 'note', 'changedAt'].includes(field))
    if (next.note === '' && onlyTheNote) {
        if (about) await _dbMyAddressBook.del(about._id)
    } else {
        await _dbMyAddressBook.put(next)
    }
    await getAddressRecords()
    notify(t('notify.noteSaved'))
}

/**
 * The circle of somebody who opened our code (#100): the one chosen for it, else the default
 * for a new code from Settings; '' (the default of a new book): no circle, the whole card. A
 * circle they already have stays.
 *
 * @param {string} did
 * @param {string} [circle]
 */
async function circleForNewContact(did, circle) {
    const about = _aboutContact?.get(did)
    if (about?.circle !== undefined || circle === '') return
    const chosen = circle ?? _circles?.defaultCircle
    // no circle: the whole card. A circle chosen for the code that we no longer have: they
    // join it all the same, and get the name only until given another (circles.js fieldsOf)
    if (!chosen) return
    await _dbMyAddressBook.put(withCircle(about, did, chosen))
    await getAddressRecords()
    console.log(`${did} joins the circle ${chosen}`)
}

/**
 * The business card of somebody who opened our code (business-cards.js): the one chosen for it.
 * '' is our main card, kept only where their circle names another; none: their circle's, else
 * the main one (circles.js businessCardOfContact). One they already get stays.
 *
 * @param {string} did
 * @param {string} [businessCard]
 * @param {string} [circle] the circle of the code
 */
async function businessCardForNewContact(did, businessCard, circle) {
    const about = _aboutContact?.get(did)
    if (about?.businessCard !== undefined || typeof businessCard !== 'string') return
    // '' is our main card: kept for them only where their circle would give another (circles.js)
    if (businessCard === '' && !(_circles?.circles ?? []).find((it) => it.id === circle)?.businessCard) return
    await _dbMyAddressBook.put(withBusinessCard(about, did, businessCard))
    await getAddressRecords()
    console.log(`${did} gets our business card ${businessCard}`)
}

/**
 * Our circles (#100), saved in our book, sealed to us, for all our devices: then our card
 * goes into every contact's book again, with what their circle shows now.
 *
 * @param {any} next the circles as Settings edited them
 * @param {{ moves?: Record<string, string> }} options moves: where the members of each
 *   removed circle go ('' for no circle), as the person chose in Settings. They move
 *   before the circle goes, so no card is written for a circle that is gone
 */
export async function saveCircles(next, { moves = {} } = {}) {
    for (const { did, about, circle } of movedMembers(_aboutContact, moves)) {
        await _dbMyAddressBook.put(withCircle(about, did, circle))
    }
    // the apps we show (#341) are saved on their own (saveCardApps): what Settings edited of
    // the circles never replaces them
    await _dbMyAddressBook.put({ _id: CIRCLES_KEY, ...circlesOf({ ...next, apps: _circles?.apps }), changedAt: Date.now() })
    await getAddressRecords()
    notify(t('notify.circlesSaved'))
    const card = ownCard()
    if (card) await writeMyCardIntoFollowedBooks(card)
}

/**
 * The apps we show on our card (#341, card-apps.js), each with the circles that see it: saved
 * with our circles, sealed to us, for all our devices. Then our card goes into every
 * contact's book again, with the apps their circle sees now.
 *
 * @param {{ link: string, label: string, to: string[] }[]} apps
 */
export async function saveCardApps(apps) {
    await _dbMyAddressBook.put({ _id: CIRCLES_KEY, ...circlesOf({ ..._circles, apps }), changedAt: Date.now() })
    await getAddressRecords()
    notify(t('notify.cardAppsSaved'))
    const card = ownCard()
    if (card) await writeMyCardIntoFollowedBooks(card)
}

/**
 * A contact's circle (#100), in our document about them: our card is written into their book
 * again at once, with what the circle shows. Undefined: no circle, the whole card.
 *
 * @param {string} did the contact
 * @param {string | undefined} circle the id of one of our circles
 */
export async function setCircle(did, circle) {
    await _dbMyAddressBook.put(withCircle(_aboutContact?.get(did), did, circle))
    await getAddressRecords()
    const card = ownCard()
    if (card) await writeMyCardIntoFollowedBooks(card, { only: did })
    notify(t('notify.circleChanged'))
}

/**
 * The business card a contact gets (business-cards.js), in our document about them: our card is
 * written into their book again at once, as that business card makes it. Undefined: our
 * default card.
 *
 * @param {string} did the contact
 * @param {string | undefined} business card the id of one of our other business cards
 */
export async function setBusinessCard(did, businessCard) {
    await _dbMyAddressBook.put(withBusinessCard(_aboutContact?.get(did), did, businessCard))
    await getAddressRecords()
    const card = ownCard()
    if (card) await writeMyCardIntoFollowedBooks(card, { only: did })
    notify(t('notify.businessCardChanged'))
}

/**
 * Another business card made our main one (business-cards.js withMainBusinessCard): who got the
 * main card gets it from now on. Who had it chosen keeps it (now as the main card, ''); who had
 * the main card chosen keeps that one (now another business card, under the name given). A
 * circle that named it names none now, and this device shows it. Then our card goes into
 * every book again (saveOwnCard).
 *
 * @param {string} id the business card
 * @param {{ name?: string }} [options] name: what the former main card is called now (for us)
 * @returns {Promise<boolean>} whether it was done
 */
export async function makeMainBusinessCard(id, { name } = {}) {
    const me = _orbitdb?.identity?.id
    const card = ownCard()
    const swapped = card && withMainBusinessCard(card, id, { name })
    if (!swapped) return false
    for (const [did, about] of _aboutContact ?? new Map()) {
        if (about?.businessCard === id) await _dbMyAddressBook.put(withBusinessCard(about, did, ''))
        else if (about?.businessCard === '') await _dbMyAddressBook.put(withBusinessCard(about, did, swapped.previous))
    }
    if ((_circles?.circles ?? []).some((circle) => circle.businessCard === id)) {
        const circles = { ..._circles, circles: _circles.circles.map(({ businessCard, ...circle }) => (businessCard === id ? circle : { ...circle, ...(businessCard ? { businessCard } : {}) })) }
        await _dbMyAddressBook.put({ _id: CIRCLES_KEY, ...circlesOf(circles), changedAt: Date.now() })
    }
    // on this device: each card keeps its circle under its new id (active-circle.js), and
    // where the new main card or the former one was shown, the new one is
    const shown = activeBusinessCardOf(deviceStorage, me)
    adoptActiveCircle(deviceStorage, me, shown)
    cardBecameMain(deviceStorage, me, id, swapped.previous)
    if (shown === id) keepActiveBusinessCard(deviceStorage, me, '')
    if (shown === id || shown === '') followCard(deviceStorage, me, '')
    await saveOwnCard(swapped.card)
    notify(t('notify.mainBusinessCard'))
    return true
}

/**
 * Our card as we write it into the book of `bookOwner`: what their circle shows (#100), the
 * whole card without one, and the apps we show them (#341).
 */
function cardFor(ownCard, invitation, bookOwner) {
    const me = _orbitdb?.identity?.id
    const about = _aboutContact?.get(bookOwner)
    // the business card chosen for them and what their circle shows; never our other business cards
    // eslint-disable-next-line no-unused-vars
    const { own, id, ...card } = cardForContact(ownCard, { fields: fieldsOf(_circles, about?.circle), businessCard: businessCardOfContact(about, _circles), chosenAt: about?.businessCardAt })
    // designs we offer them (design-offer.js): the key of their set's link travels with our card
    const designs = offerOf(about?.designs)
    // under the DID the invitation is for: the one we have in their book alone (#273), where
    // the card says inside whose it is, or our own, for a contact from before
    const as = typeof invitation?.invitee === 'string' ? invitation.invitee : me
    // their card lies in our book under their own DID, from before #273: our invitation for
    // the DID they have in our book alone, for their app to move it (moves.js)
    const invites = _before.has(bookOwner) ? _ourOffers.get(bookOwner) : undefined
    // the apps we chose to show their circle (card-apps.js). They are no field of our own
    // card: one it carried by mistake never goes out
    const shown = { ...card }
    delete shown.apps
    const apps = appsFor(_circles, about?.circle)
    return { ...shown, ...(apps.length > 0 ? { apps } : {}), ...(designs ? { designs } : {}), ...(invites ? { invites } : {}), _id: contactKey(as), owner: as, ...(as !== me ? { person: me } : {}), invitation }
}

/**
 * An invitation for `did` to write their card into our address book. Inviting somebody
 * we removed lifts the revocation (#82): their card counts again.
 */
async function invite(did) {
    // for the DID they have in our book alone, if their app can (#273): nobody else reads from
    // the invitation, the card's key or its entries whose contact this is
    const pairwise = await invitedPairwise(did)
    const invitation = await createInvitation(await signer(), _orbitdb.identity.id, pairwise ? await _pairwise.didInOurBook(did) : did)
    if (pairwise) {
        // the place we made for their card under their own DID, before we knew what their app can
        // or by an earlier version: it goes where their card will. Their app waits for it before
        // it writes (waitForOurEntries), and would wait in vain if it were only taken away
        const before = await _dbMyAddressBook.get(contactKey(did))
        if (before && isOurPlaceFor(before.value, did)) {
            const key = contactKey(invitation.invitee)
            await _dbMyAddressBook.del(before.key)
            if (!(await _dbMyAddressBook.get(key))) await _dbMyAddressBook.put({ ...before.value, _id: key })
        }
    }
    // a card they write from now on is no card written back
    _deletedAgain.delete(did)
    if (await liftRevocation(_dbMyAddressBook, did, { owner: _orbitdb.identity.id, keys: _keys })) {
        console.log(`lifted the revocation of ${did}: we invite them again`)
        await getAddressRecords()
    }
    return invitation
}


/**
 * Subscription to the helia store variable containing the Helia instance
 */
let _helia;
helia.subscribe((val) => {
    _helia = val
});

/**
 * Subscription to the orbitdb store variable containing the OrbitDB instance
 */
let _orbitdb;
orbitdb.subscribe((val) => {
    _orbitdb = val
});

let _dbMessages;
dbMessages.subscribe((val) => {
    _dbMessages = val
});

let _dbMyAddressBook;
dbMyAddressBook.subscribe((val) => {
    _dbMyAddressBook = val
});

let _subscription
subscription.subscribe((val) => {
    _subscription = val
});

let _connectedPeers
connectedPeers.subscribe((val) => {
    _connectedPeers = val
});
let _myAddressBook
myAddressBook.subscribe((val) => {
    _myAddressBook = val
});

let _aboutContact
aboutContact.subscribe((val) => {
    _aboutContact = val
});

let _circles
circles.subscribe((val) => {
    _circles = val
});

let _followList
followList.subscribe((val) => {
    _followList = val
});
