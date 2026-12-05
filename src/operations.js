import {notify, sha256} from "./utils/utils.js";
import { ensureOwnDevice, removeContact, writeMyCardIntoFollowedBooks } from "./lib/network/p2p-operations.js";
import { t } from "#lib/i18n/index.js";
import { entriesOf } from "#lib/card/entries.js";
import { cardToStore, editableCard, problemsOfCard } from "#lib/card/business-cards.js";
import { FontTooLarge, cardWithFonts } from "#lib/fonts/embed.js";
import { ownCardOf } from "#lib/card/own.js";
import { stamped } from '#lib/card/updated.js'
import {
    myAddressBook,
    selectedAddr,
    addingContact,
    editingCard,
    formStartTab,
    selectedRowIds,
    blankCard,
    qrCodeData,
    qrCodeOpen,
    orbitdb,
    myDal,
    dbMyAddressBook,
    formBaseline,
    unsavedCard
} from "./stores.js";
import { get } from "svelte/store";
import { draftKey, formIdOf, isChanged } from "#lib/card/draft.js";

/**
 * Loading a contact from memory into the contactForm
 * @param id
 * @returns {Promise<void>}
 */
export async function loadContact(id) {
    if (!myAddressBook || !_myAddressBook) return;
    const address = _myAddressBook.find(obj => obj.id === id)
    if(!address) return //do not set undefined here
    // a copy: the form never edits the card the book holds
    selectedAddr.set(editableCard(address))
}

/**
 * My card (#110): our own card, or before its first
 * save the empty form for it. A card the form already holds stays: our own with changes not
 * saved yet, the first one being typed, or a contact being added by hand.
 *
 * @param {string} [deleted] the `_id` of a card just deleted: the book still holds it until
 *   the deletion reaches it, and My card is the empty form for a new card, not the deleted one
 */
export function showMyCard(deleted) {
    const cards = deleted ? _myAddressBook?.filter((card) => card._id !== deleted) : _myAddressBook
    const mine = ownCardOf(cards, _orbitdb?.identity?.id)
    const shown = _selectedAddr ?? {}
    if (mine && shown._id === mine._id) return
    if (!shown._id && (shown.own ? !mine : shown.own === false && typedIn(shown))) return
    selectedAddr.set(mine ? editableCard(mine) : blankCard(true))
}

/** Edit on My card: the form, with our card as saved (#110) */
export function editMyCard() {
    waiting = undefined
    selectedAddr.set({})
    showMyCard()
    formBaseline.set({ id: formIdOf(_selectedAddr), key: draftKey(_selectedAddr) })
    editingCard.set(true)
}

/**
 * From anywhere to the design of our own card (ShareDesigns.svelte, where there is no design
 * of our own to send yet): My business card, its form open on Design. Changes of our card
 * that wait come back with the form (backToMyCard); else the form opens on the card as saved.
 */
export function editMyDesign() {
    formStartTab.set('design')
    // asked before the place changes: coming back to My business card takes what waited
    const fresh = !waiting
    const open = () => {
        if (fresh) editMyCard()
    }
    if (location.hash === '#/card') return open()
    // once My business card is the place: the form of a contact's page is not the one meant
    window.addEventListener('hashchange', open, { once: true })
    location.hash = '#/card'
}

/**
 * Our own card's changes that wait while another place is on screen: the form's card, and
 * the card it started from (stores.js formBaseline). In memory only.
 * @type {{ card: any, baseline: { id: string, key: string } } | undefined}
 */
let waiting

/**
 * Another place than My card comes on screen: the form closes. Changes of our own card not
 * saved yet are kept for when My card comes back, and a notice says so: nothing typed is
 * lost by a tap on the navigation, and nothing is saved that was not meant to be.
 */
export function leaveMyCard() {
    if (get(editingCard)) {
        const baseline = get(formBaseline)
        if (_selectedAddr?.own && baseline?.id === formIdOf(_selectedAddr) && isChanged(_selectedAddr, baseline.key)) {
            waiting = { card: _selectedAddr, baseline }
            notify(t('notify.cardChangesWait'), 'warning', 6000)
        }
    }
    unsavedCard.set(Boolean(waiting))
    editingCard.set(false)
}

/** My card comes on screen: the form with the changes that waited, or our card (showMyCard) */
export function backToMyCard() {
    if (!waiting) return showMyCard()
    const { card, baseline } = waiting
    waiting = undefined
    // the card may have been deleted or replaced meanwhile: then its changes have nothing to go to
    if (!_myAddressBook?.some((it) => it._id === card._id)) return showMyCard()
    formBaseline.set(baseline)
    selectedAddr.set(card)
    editingCard.set(true)
}

/**
 * The photo on My card, tapped: our card with this photo, or with none, saved at once as
 * *Update* saves it (updateContact), without the form.
 *
 * @param {string | undefined} photo a data URL from photo.js, or undefined to remove it
 */
export async function saveMyPhoto(photo) {
    const mine = ownCardOf(_myAddressBook, _orbitdb?.identity?.id)
    if (!mine) return
    const card = editableCard(mine)
    if (photo) card.photo = photo
    else delete card.photo
    selectedAddr.set(card)
    await updateContact()
}

/** Cancel while editing our card: back to it as saved, the changes dropped */
export function cancelCardEdit() {
    nothingWaits()
    editingCard.set(false)
    selectedAddr.set({})
    showMyCard()
}

/** "Add contact" on Contacts: the form empty, for a contact added by hand */
export function newContact() {
    selectedAddr.set(blankCard(false))
    addingContact.set(true)
}

/**
 * "All contacts", and Contacts in the navigation: back from a contact's form to the list.
 * From My card with its form open, the changes of our own card wait first (leaveMyCard): the
 * form closing here would drop them.
 */
export function closeContact() {
    if (get(editingCard)) leaveMyCard()
    closeForm()
}

/** our own card is saved, deleted or left as it was: no changes of it wait any more */
function nothingWaits() {
    waiting = undefined
    unsavedCard.set(false)
}

/** whether somebody typed something into this card: a name, an organisation or an entry (#109) */
function typedIn(card) {
    const { firstName, lastName, organization, phones, emails, addresses, social } = entriesOf(card)
    return Boolean(firstName || lastName || organization) || [phones, emails, addresses, social].some((entries) => entries.length > 0)
}

/**
 * The form's card as it is saved (business-cards.js cardToStore: entries.js withEntries and the
 * business cards), its fonts cut for it (fonts/embed.js), or undefined: a field is too long, a
 * kind has too many entries, or a font is too large even cut. The form marks the field; a
 * notice says why (#109).
 */
async function cardToSave() {
    let withFonts
    try {
        withFonts = await cardWithFonts(_selectedAddr)
    } catch (error) {
        console.log('not saved, a font:', error?.message)
        notify(error instanceof FontTooLarge ? t('notify.fontTooLarge', { name: error.family }) : t('notify.fontProblem'), 'error')
        return undefined
    }
    const card = cardToStore(withFonts)
    const problems = problemsOfCard(card)
    if (problems.length === 0) return card
    console.log('not saved, over the limits:', problems.join(', '))
    notify(t('notify.cardTooLong'), 'error')
    return undefined
}

/**
 * Adds a new contact to the orbitdb dbMyAddressBook.
 * The result is a hash
 * At the end we switch back to ContactList Tab
 * @returns {Promise<void>}
 */
export async function addContact() {
    const card = await cardToSave()
    if (!card) return
    card.owner = _orbitdb?.identity?.id
    card.sharedAddress = _dbMyAddressBook?.address
    card._id = await sha256(JSON.stringify(card))
    const hash = await _dbMyAddressBook.put(card)
    console.log('saved a card:', hash)
    notify(t('notify.contactAdded'));
    if (card.own) nothingWaits()
    // our first card stays on My card, saved; a contact added by hand goes into the list
    if (card.own) selectedAddr.set(editableCard(card))
    else closeForm()
    // our first card: it names this device, so that contacts reach it (devices.js)
    await ensureOwnDevice()
}

/**
 * 1. Save the current edited address into the Svelte storage (local only)
 * 2. Inform the subscribers about the address update
 * @returns {Promise<void>}
 */
export async function updateContact() {
    const typed = await cardToSave()
    if (!typed) return
    typed.owner = _orbitdb?.identity?.id
    // our own card says when it was last changed (card/updated.js); one we keep by hand does not
    const card = typed.own ? stamped(typed, _myAddressBook.find((el) => el._id === typed._id)) : typed
    const newAddrBook = _myAddressBook.filter( el => el._id !== card._id )
    await _dbMyAddressBook.put(card)
    newAddrBook.push(card)
    myAddressBook.set(newAddrBook)
    // saved: the form says so at once, also while the card is still on its way to the contacts
    if (card.own) nothingWaits()
    formBaseline.set({ id: formIdOf(_selectedAddr), key: draftKey(_selectedAddr) })
    // our own card goes to everybody who has it; one we keep by hand stays here
    notify(t(card.own ? 'notify.cardUpdated' : 'notify.contactUpdated'))
    // only our own card goes out. A contact added by hand has our DID as its owner too: it
    // once went out as our card, into every book we write into
    if (card.own && card.owner === _orbitdb?.identity?.id) {
        await writeMyCardIntoFollowedBooks(card)
    }
    closeForm()
}

/**
 * Deletes the selected contact. A card somebody else keeps up to date (or the placeholder
 * of a request to them) means removing that person (removeContact). Two wishes, one each:
 * they go from our list, and, unless `withdrawCard` is false, our card leaves their book
 * too, so that they get no more updates from us.
 *
 * @param {{ withdrawCard?: boolean }} [options]
 */
export async function deleteContact(options) {
    const withdrawCard = options?.withdrawCard !== false
    const owner = _selectedAddr.owner
    const ours = Boolean(_selectedAddr.own)
    // a placeholder has their DID as its last name: no name for a notice
    const name = _selectedAddr.lastName === owner ? '' : [_selectedAddr.firstName, _selectedAddr.lastName].filter(Boolean).join(' ')
    let deleted
    if (owner && owner !== _orbitdb?.identity?.id) {
        await removeContact(owner, { withdrawCard })
        console.log(`removed ${owner}`)
        if (withdrawCard) notify(name ? t('notify.contactRemoved', { name }) : t('notify.contactRemovedNameless'))
        else notify(name ? t('notify.contactRemovedKept', { name }) : t('notify.contactRemovedKeptNameless'))
    } else {
        deleted = _selectedAddr._id
        const hash = await _dbMyAddressBook.del(deleted)
        console.log('deleted a card:', hash)
        notify(name ? t('notify.contactDeleted', { name }) : t('notify.contactDeletedNameless'))
    }
    if (ours) nothingWaits()
    closeForm(deleted)
}

/**
 * Back to the list with an empty form. The row leaves the selection too: selecting the same
 * contact again (e.g. our own card, to change its photo) loads it into the form again.
 *
 * @param {string} [deleted] the `_id` of the card just deleted (showMyCard)
 */
function closeForm(deleted) {
    formBaseline.set(undefined)
    selectedAddr.set({})
    selectedRowIds.set([])
    addingContact.set(false)
    editingCard.set(false)
    // My card shows our card again; the form of a contact goes back to the list
    if (location.hash.startsWith('#/card')) showMyCard(deleted)
}

export async function generateQRForAddress(contact) {
    qrCodeData.set(contact)
    qrCodeOpen.set(true)
}
let _orbitdb
orbitdb.subscribe((value) => {
    _orbitdb = value
})

let _selectedAddr;
selectedAddr.subscribe((value) => {
    _selectedAddr = value
})

let _myAddressBook;
myAddressBook.subscribe((value) => {
    _myAddressBook = value
})


let _myDal;
myDal.subscribe((value) => {
    _myDal = value
})

let _dbMyAddressBook;
dbMyAddressBook.subscribe((value) => {
    _dbMyAddressBook = value
})

let _qrCodeData;
qrCodeData.subscribe((value) => {
    _qrCodeData = value
})

let _qrCodeOpen;
qrCodeOpen.subscribe((value) => {
    _qrCodeOpen = value
})