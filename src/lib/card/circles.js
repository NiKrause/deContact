/**
 * Circles (#100): a few groups of contacts, each seeing chosen fields of our card. Family
 * sees everything; a business contact the name, a work email and a few profiles.
 *
 * We already write our card separately into each contact's book, sealed to them (cardFor in
 * p2p-operations.js). A circle only decides which fields that copy holds: no group keys, no
 * extra books, no change to the access controller or the relays.
 *
 * - The circles are the document `settings:circles` of our own book, sealed to us like every
 *   document there, so all our devices share them: `{ circles: [{ id, name?, fields }],
 *   defaultCircle }`. A circle without a `name` shows its default name in the language on
 *   screen.
 * - The fields are the rows of #109's entries: kind and label (`phones.work`), each social
 *   network on its own (`social.github`), and the photo and the organisation. The name is
 *   always there, so that the card can be recognised.
 * - A contact's circle is in our document about them (about.js), never in their card.
 *   Without one they see the whole card, as before circles.
 * - A circle may name one of our other business cards (business-cards.js, `businessCard`): its
 *   members get that one, unless one was chosen for them (businessCardOfContact).
 * - The document also keeps the apps we show on our card (#341, card-apps.js): `apps: [{ link,
 *   label, to }]`, where `to` names the circles that see an app. They are here and not on our
 *   card, because an older version of the app passes on what it does not know of our card to
 *   every contact; this document it never sends.
 */
import { cut } from './text.js'
import { ownAppsOf } from './card-apps.js'
import { ADDRESS_LABELS, EMAIL_LABELS, NETWORKS, PHONE_LABELS, entriesOf, withEntries } from './entries.js'

export const CIRCLES_KEY = 'settings:circles'
export const MIN_CIRCLES = 3
export const MAX_CIRCLES = 6
export const MAX_CIRCLE_NAME = 40

/** every field a circle may show, in the order of the card */
export const CIRCLE_FIELDS = Object.freeze([
    'photo',
    'organization',
    ...PHONE_LABELS.map((label) => `phones.${label}`),
    ...EMAIL_LABELS.map((label) => `emails.${label}`),
    ...ADDRESS_LABELS.map((label) => `addresses.${label}`),
    ...NETWORKS.map((network) => `social.${network}`)
])

/** fields in the order of CIRCLE_FIELDS: a saved circle has them so (circlesOf) */
const inOrder = (fields) => CIRCLE_FIELDS.filter((field) => fields.includes(field))
const PROFESSIONAL = ['social.linkedin', 'social.github', 'social.mastodon', 'social.bluesky', 'social.website']
const ALL_SOCIAL = NETWORKS.map((network) => `social.${network}`)

/** an object and everything in it, frozen: the defaults are read, never changed */
const frozen = (value) => {
    if (value && typeof value === 'object') for (const inner of Object.values(value)) frozen(inner)
    return Object.freeze(value)
}

/**
 * The circles of a new address book. A new code gives the whole card (`defaultCircle` ''):
 * circles are chosen, per code in the QR dialog or as the default in Settings (decided with
 * Nico, 2026-11-28; #100 had proposed Business).
 */
export const DEFAULT_CIRCLES = frozen({
    circles: [
        { id: 'family', fields: [...CIRCLE_FIELDS] },
        {
            id: 'friends',
            fields: inOrder(['photo', 'organization', 'phones.mobile', 'phones.home', 'phones.other', 'emails.private', 'emails.other', 'addresses.home', 'addresses.other', ...ALL_SOCIAL])
        },
        { id: 'acquaintances', fields: inOrder(['photo', 'phones.mobile', 'emails.private', 'emails.work', 'emails.other', ...ALL_SOCIAL]) },
        {
            id: 'business',
            fields: inOrder(['photo', 'organization', 'phones.mobile', 'phones.work', 'emails.work', 'emails.other', 'addresses.work', ...PROFESSIONAL])
        }
    ],
    defaultCircle: ''
})

const isRecord = (value) => value !== null && typeof value === 'object' && !Array.isArray(value)
const ID = /^[a-z0-9-]{1,40}$/

/**
 * The circles as our book holds them, checked: 3 to 6, each with an id, an optional name and
 * known fields; the default for a new code one of them, or '' for the whole card. Without a document, or with one that does not
 * check out, the defaults.
 *
 * @param {any} doc the document `settings:circles`
 * @returns {{ circles: { id: string, name?: string, fields: string[] }[], defaultCircle: string, apps?: { link: string, label: string, to: string[] }[] }}
 *   apps: the apps we show on our card, only when there are any
 */
export function circlesOf(doc) {
    const circles = []
    for (const circle of Array.isArray(doc?.circles) ? doc.circles : []) {
        if (!isRecord(circle) || !ID.test(circle.id) || circles.some((it) => it.id === circle.id)) continue
        const fields = CIRCLE_FIELDS.filter((field) => Array.isArray(circle.fields) && circle.fields.includes(field))
        const name = cut(circle.name, MAX_CIRCLE_NAME)
        const businessCard = typeof circle.businessCard === 'string' && ID.test(circle.businessCard) ? circle.businessCard : undefined
        circles.push({ id: circle.id, ...(name ? { name } : {}), fields, ...(businessCard ? { businessCard } : {}) })
    }
    if (circles.length < MIN_CIRCLES || circles.length > MAX_CIRCLES) return structuredClone(DEFAULT_CIRCLES)
    // '' is the whole card; so is a default that is gone (Settings moves the default along with the members)
    const defaultCircle = circles.some((it) => it.id === doc.defaultCircle) ? doc.defaultCircle : ''
    // the apps we show (card-apps.js), each for circles we still have
    const apps = ownAppsOf(doc.apps, circles.map((it) => it.id))
    return { circles, defaultCircle, ...(apps.length > 0 ? { apps } : {}) }
}

/** what a contact in a circle we do not have gets: the name, nothing else */
export const NAME_ONLY = Object.freeze([])

/** whether `circleId` is one of these circles */
export function hasCircle(circles, circleId) {
    return Boolean(circleId) && (circles?.circles ?? []).some((circle) => circle.id === circleId)
}

/**
 * The fields a contact in `circleId` sees; undefined: no circle, the whole card. A circle
 * that is not among ours (removed on another device, or our circles could not be read and
 * the defaults stand in) shows the name only: in doubt, less, until the contact is given a
 * circle again. Settings asks where the members of a circle go before it is removed.
 */
export function fieldsOf(circles, circleId) {
    if (circleId === undefined || circleId === '') return undefined
    return (circles?.circles ?? []).find((circle) => circle.id === circleId)?.fields ?? NAME_ONLY
}

/**
 * The business card a contact gets (business-cards.js): the one chosen for them ('' our main
 * business card), else the one of their circle, else the main one. An id we no longer have
 * makes the main card (cardForContact).
 *
 * @param {{ circle?: string, businessCard?: string } | undefined} about our document about them (about.js)
 * @param {{ circles: { id: string, businessCard?: string }[] } | undefined} circles
 * @returns {string} an id, or '' for the main business card
 */
export function businessCardOfContact(about, circles) {
    if (typeof about?.businessCard === 'string') return about.businessCard
    if (!about?.circle) return ''
    return (circles?.circles ?? []).find((circle) => circle.id === about.circle)?.businessCard ?? ''
}

/** how many of our contacts are in `circleId` (about.js aboutContacts) */
export function membersOf(abouts, circleId) {
    return [...(abouts?.values() ?? [])].filter((about) => about.circle === circleId).length
}

/**
 * Where the members of removed circles go: `moves` maps a removed circle to the one its
 * members join ('' for no circle, the whole card). A circle removed after its members were
 * moved into it passes them on.
 *
 * @param {Map<string, { circle?: string }>} abouts from about.js aboutContacts
 * @param {Record<string, string>} moves
 * @returns {{ did: string, about: object, circle: string | undefined }[]}
 */
export function movedMembers(abouts, moves) {
    const destination = (circle) => {
        const seen = new Set()
        while (Object.hasOwn(moves, circle) && !seen.has(circle)) {
            seen.add(circle)
            circle = moves[circle]
        }
        return circle || undefined
    }
    return [...(abouts?.entries() ?? [])]
        .filter(([, about]) => typeof about.circle === 'string' && Object.hasOwn(moves, about.circle))
        .map(([did, about]) => ({ did, about, circle: destination(about.circle) }))
}

/**
 * What of our card a circle leaves out: the fields the card has and `fields` does not show,
 * in the order of the card. Nothing for the whole card (`fields` undefined).
 *
 * @param {object} card our card, as saved
 * @param {string[] | undefined} fields the circle's
 * @returns {string[]} of CIRCLE_FIELDS
 */
export function hiddenFieldsOf(card, fields) {
    if (!fields) return []
    const { organization, title, phones, emails, addresses, social } = entriesOf(card)
    const has = new Set([
        ...(card?.photo ? ['photo'] : []),
        ...(organization || title ? ['organization'] : []),
        ...phones.map((it) => `phones.${it.label}`),
        ...emails.map((it) => `emails.${it.label}`),
        ...addresses.map((it) => `addresses.${it.label}`),
        ...social.map((it) => `social.${it.network}`)
    ])
    return CIRCLE_FIELDS.filter((field) => has.has(field) && !fields.includes(field))
}

/**
 * Our card as a contact in a circle gets it: the name always, the photo, the organisation
 * (and with it the title, in every language) and each entry only if the circle shows it,
 * and the first email and address again for older app versions (entries.js withEntries)
 * from what is left. Whatever else the card carries (our devices, the address of our book)
 * stays: the app needs it to work.
 *
 * @param {object} card our card, as saved
 * @param {string[] | undefined} fields the circle's; undefined: the whole card
 */
export function cardForCircle(card, fields) {
    if (!fields) return card
    const shows = (field) => fields.includes(field)
    // a card saved before #109 has its email and address only in the flat fields
    const { phones, emails, addresses, social } = entriesOf(card)
    const next = withEntries({
        ...card,
        phones: phones.filter((it) => shows(`phones.${it.label}`)),
        emails: emails.filter((it) => shows(`emails.${it.label}`)),
        addresses: addresses.filter((it) => shows(`addresses.${it.label}`)),
        social: social.filter((it) => shows(`social.${it.network}`))
    })
    if (!shows('photo')) delete next.photo
    if (!shows('organization')) {
        // the title goes with the organisation, in every language
        next.organization = ''
        next.title = ''
        if (next.alt) {
            const alt = {}
            for (const [language, values] of Object.entries(next.alt)) {
                // eslint-disable-next-line no-unused-vars
                const { organization, title, ...name } = values
                if (Object.keys(name).length > 0) alt[language] = name
            }
            if (Object.keys(alt).length > 0) next.alt = alt
            else delete next.alt
        }
    }
    return next
}

/**
 * Whether moving a contact from one circle to another shows them less: then the app says
 * that what they already received stays with them (#100).
 */
export function showsLess(from, to) {
    if (!to) return false
    if (!from) return to.length < CIRCLE_FIELDS.length
    return from.some((field) => !to.includes(field))
}

const DEFAULT_IDS = ['family', 'friends', 'acquaintances', 'business']
/** the kind of an entry in words: `card.kinds.*` */
const KIND_OF = { phones: 'phone', emails: 'email', addresses: 'address', social: 'social' }

/** a circle's name: the one given to it, else its default name in the language on screen */
export function circleName(tr, circle) {
    if (circle?.name) return circle.name
    return DEFAULT_IDS.includes(circle?.id) ? tr(`circles.defaults.${circle.id}`) : String(circle?.id ?? '')
}

/** a field of CIRCLE_FIELDS in words: "Photo", "Phone · Work", "GitHub", "Profile · Other" */
export function fieldName(tr, field) {
    if (field === 'photo' || field === 'organization') return tr(`circles.${field}`)
    const [kind, label] = field.split('.')
    if (kind === 'social' && label !== 'other') return tr(`card.networks.${label}`)
    const labelText = kind === 'social' ? tr('card.labels.other') : tr(`card.labels.${label}`)
    return tr('card.entryLabel', { kind: tr(`card.kinds.${KIND_OF[kind]}`), label: labelText })
}

/**
 * A new circle after `circles`, with a name given in the language on screen and only the
 * photo shown: what else it shows is chosen in the matrix.
 *
 * @param {{ id: string }[]} circles
 * @param {string} name
 */
export function newCircle(circles, name) {
    let n = circles.length + 1
    while (circles.some((circle) => circle.id === `circle-${n}`)) n++
    return { id: `circle-${n}`, name, fields: ['photo'] }
}

/**
 * How many changes `draft` makes to `saved`, as Settings counts them while they are not saved
 * yet ("2 changes, not saved yet"): each circle added or removed, each name changed, each field
 * a circle shows or stops showing, and the circle a new code is for. Both as circlesOf gives them.
 *
 * @param {ReturnType<typeof circlesOf>} saved
 * @param {ReturnType<typeof circlesOf>} draft
 */
export function changesOf(saved, draft) {
    const before = new Map(saved.circles.map((circle) => [circle.id, circle]))
    const after = new Map(draft.circles.map((circle) => [circle.id, circle]))
    let count = [...before.keys()].filter((id) => !after.has(id)).length
    for (const [id, circle] of after) {
        const old = before.get(id)
        if (!old) {
            count++
            continue
        }
        if ((old.name ?? '') !== (circle.name ?? '')) count++
        if ((old.businessCard ?? '') !== (circle.businessCard ?? '')) count++
        count += circle.fields.filter((field) => !old.fields.includes(field)).length
        count += old.fields.filter((field) => !circle.fields.includes(field)).length
    }
    if (saved.defaultCircle !== draft.defaultCircle) count++
    return count
}
