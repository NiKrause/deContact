import { writable } from 'svelte/store'
import { circlesOf } from '#lib/card/circles.js'
import { ownRelays } from '#lib/network/own-relays.js'

/**
 * The libp2p node instance
 * @type {Writable<import('libp2p').Libp2p>}
 */
export const libp2p = writable()

/**
 * The OrbitDB instance
 * @type {Writable<import('@orbitdb/core').OrbitDB>}
 */
export const orbitdb = writable()

/**
 * The Helia instance
 * @type {Writable<import('helia').Helia>}
 */
export const helia = writable()


export const dbMessages = writable()
export const subscription = writable()
export const connectedPeers = writable(0)
/** whether the browser says it has a network (lib/network/wake.js): what the peer list says when it has none */
export const browserOnline = writable(true)
/** what the readiness of "Show my code" reads (#110, readiness.js): libp2p runs, relays, a reservation */
export const networkState = writable({ started: false, relays: 0, reachable: false })
/**
 * The connected peers and how each is reached (lib/network/peer-list.js): the header's
 * toggletip and Settings → Network; its relays are what networkState counts
 */
export const peerList = writable([])


/** this is the orbitdb which holds the contact data */
export const myAddressBook = writable()
/** what we keep about our contacts for ourselves (#109, lib/card/about.js): their DID → our document */
export const aboutContact = writable(new Map())
/** when each contact's card arrived on this device, or last changed here: DID → milliseconds (contacts/card-times.js) */
export const cardArrivedAt = writable(new Map())
/** whether a relay holds our address book and vault record: what an app installed on an iPhone starts from (#181) */
export const onRelay = writable(false)
/** who has our card without being in our contacts (lib/card/recipients.js): `{ did, name }` each */
export const cardRecipients = writable([])
/** "Meine Designs" (#321, lib/card/my-designs.js): the designs of our own, as our book keeps them */
export const myDesigns = writable([])
/** our circles (#100, lib/card/circles.js): the defaults until our book has its own */
export const circles = writable(circlesOf(undefined))
/** an orbitdb which will replace the myAddressBook store based on localstorage //TODO */
export const dbMyAddressBook = writable([])

export const myDal = writable()

/** storage protocol in synced with another device TODO count the sync events instead of showing just true/false) */
export const synced = writable(false)

/**
 * if contacts of the devices got synced with another devices
 * @type {Writable<boolean>}
 */
export const syncedDevices = writable(false)

/**
 * how many records (messages) got syned via the storage protocol.
 * @type {Writable<number>}
 */
export const recordsSynced = writable(0)

/**
 * Holds the amount of address records, synced from another of my devices (devices with the same identity)
 * @type {Writable<number>}
 */
// export const addressRecordsSynced = writable(0)

export const showNotification =  writable()
export const notificationMessage = writable()
/** @type {Writable<'success' | 'warning' | 'error'>} */
export const notificationKind = writable('success')

export const useWebRTC = writable(window.localStorage.getItem('useWebRTC') !== null ? window.localStorage.getItem('useWebRTC') === 'true' : true);
/**
 * Whether the running network was started with WebRTC (p2p-operations.js), which it reads only
 * when it starts: Settings → Network offers a reload while useWebRTC says otherwise.
 * Undefined until the network starts.
 * @type {Writable<boolean | undefined>}
 */
export const webRTCRunning = writable(undefined);
/**
 * The relays the person entered in Settings → Network (#228, lib/network/own-relays.js), kept
 * on this device: dialled at every start, and changed by p2p-operations.js addOwnRelay and
 * removeOwnRelay.
 * @type {Writable<import('./lib/network/own-relays.js').OwnRelay[]>}
 */
export const myRelays = writable(ownRelays());

export const followList = writable([] )
/**
 * The inviters whose phone we wait for, after we opened their invitation link (#86):
 * `{ inviter: DID, name?: their first name, once their card arrived }`
 * @type {Writable<Array<{ inviter: string, name?: string }>>}
 */
export const exchangesWaiting = writable([])
/**
 * How the request of each invitation link we opened went (#86), for the line under "on its
 * way" in the onboarding view: `{ tries, delivered }` by inviter DID. delivered: the last try
 * reached their app (a receipt came); tries: how many rounds tried so far.
 * @type {Writable<Record<string, { tries: number, delivered: boolean }>>}
 */
export const invitationDelivery = writable({})
/**
 * The invitation links we opened that somebody took before us, as their link's mailbox says
 * (link-mail.js `taken`): the onboarding view says so, and the inviter's app holds our request
 * until the person goes on here (p2p-operations.js continueTakenLink). By inviter DID.
 * @type {import('svelte/store').Writable<Record<string, true>>}
 */
export const invitationTaken = writable({})
/**
 * The invitation links we opened that their inviter withdrew, as their link's mailbox says
 * (link-mail.js `withdrawn`, #298): the link's page says so. By inviter DID.
 * @type {import('svelte/store').Writable<Record<string, true>>}
 */
export const invitationWithdrawn = writable({})
/**
 * Our links for a post that still work (#298, contact-messages.js posts()): the start screen
 * lists them, with the day each runs out, how many got our card through it, and Withdraw.
 * `[{ nonce, expiresAt, shared }]`
 * @type {import('svelte/store').Writable<{ nonce: string, expiresAt: number, shared: number }[]>}
 */
export const postLinks = writable([])
/**
 * The answers to our links for a post that wait for our choice (#298, p2p-operations.js
 * answerToPost), the oldest first: the start screen lists them under their link, with Share and
 * Decline. name and city as their request carries them; twoWay: they send their card back if
 * we share; deciding: the choice is being carried out.
 * @type {import('svelte/store').Writable<{ did: string, nonce: string, name?: string, city?: string, photo?: string, twoWay: boolean, deciding: boolean }[]>}
 */
export const postAnswers = writable([])
/**
 * The invitation links we opened of somebody whose card we had already (#263,
 * p2p-operations.js lookForInviters): the link's page says so instead of "was added".
 * By inviter DID; shared: our card is with them, or we stopped sharing; without it, not known.
 * @type {import('svelte/store').Writable<Record<string, { shared?: boolean }>>}
 */
export const invitersKnown = writable({})
/**
 * The other side (link-outcomes.js): whoever opened a code of ours with a two-way exchange
 * has our card, and theirs may still come: `{ token, did, name?: from their request }`,
 * newest first
 * @type {Writable<Array<{ token: string, did: string, name?: string }>>}
 */
export const exchangesGiven = writable([])
export const qrCodeOpen = writable(false)
export const qrCodeData = writable()

export const selectedRowIds = writable([])
/** the contacts' ids in the order the list shows them, its search included: what a swipe on a contact leafs through (lib/contacts/browse.js) */
export const contactOrder = writable([])
/** the tab a contact's page shows, 'card' or 'details': kept while leafing through the contacts (ContactPage.svelte) */
export const contactTab = writable('card')
/** Contacts shows the form for a contact being added by hand (#110) */
export const addingContact = writable(false)
/** My card: the form open on our own card, after Edit (#110) */
export const editingCard = writable(false)
/** the part of our own card's form that shows as it opens next on My business card (MyCard.svelte): 'details' unless something leads to another (operations.js editMyDesign) */
export const formStartTab = writable('details')
/**
 * The card a form started from (card/draft.js): `{ id, key }`, `id` the card's `_id` or what
 * stands for a new one, `key` its draftKey. The form says with it whether there is something
 * to save; it outlives the form while our own card's changes wait (operations.js leaveMyCard).
 */
export const formBaseline = writable(undefined)
/** our own card has changes not saved yet: in the form on screen, or waiting for My card to come back */
export const unsavedCard = writable(false)
/** the empty card every form starts from; frozen: the form edits a copy, never this */
const contact = Object.freeze({
    _id:"",
    firstName: "",
    lastName: "",
    organization: "",
    street: "",
    postalCode: "",
    city: "",
    stateProvince: "",
    countryRegion:"",
    email:"",
    ipns: "",
    owner:"",
    own:true,
    sharedAddress:""
})

/**
 * An empty card for the form: our own before its first save (own), or a contact added by
 * hand. Its entries (#109) are new arrays each time: the template's would be shared.
 */
export const blankCard = (own) => ({ ...contact, phones: [], emails: [], addresses: [], social: [], own })
// a copy: the first card typed into the form once went into the template itself, so every
// later "Add contact" started with our own name and its _id, and offered Update and Delete
export const selectedAddr = writable(blankCard(true))
// export const selectedAddress = writable( )