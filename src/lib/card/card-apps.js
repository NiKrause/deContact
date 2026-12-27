/**
 * Apps on a card (#341; the extension `contacts` 0.4.0, "Apps on a card"): a card may say
 * which apps its owner uses, so that the apps of whoever holds the card can offer to work
 * with them. An entry is a provider link and a label: `{ link, label }`, at most 8.
 *
 * - A link says where an app is and what it offers, no more: a provider link carries no
 *   secret. An invitation to pair (`web+ucep:pair?…`) does, and is refused here.
 * - A card comes from any app, so its entries are checked as read (appsOf): one that breaks
 *   a rule is left out, without an error, as the spec has it. The strings are shown as text.
 * - Our own apps are not a field of our card. They lie with the circles (circles.js), each
 *   with whom it is shown to, and reach a contact's copy of our card only where we write it
 *   (cardFor in p2p-operations.js, appsFor here). An older version of the app passes on every
 *   field of our card it does not know, whatever the contact's circle: on our card, the
 *   list would go to everybody from a device that was not updated yet.
 * - Nothing is shown that was not chosen: an app goes to the circles ticked for it, and to
 *   contacts without a circle only when that was ticked as well (NO_CIRCLE).
 */
import { encodeProviderLink, parseProviderInput } from '@le-space/ucep'

export const MAX_APPS = 8
export const MAX_APP_LINK = 1000
export const MAX_APP_LABEL = 60

/** in an app's `to`: contacts who are in no circle */
export const NO_CIRCLE = ''

const LINK_START = 'web+ucep:peer?'
/** printable ASCII without the space: a link is percent-encoded */
const PRINTABLE = /^[\x21-\x7e]+$/
const EXTENSION_ID = /^[a-z0-9-]{1,64}$/
const CONTROL = /[\p{Cc}\u2028\u2029]/u
const isRecord = (value) => value !== null && typeof value === 'object' && !Array.isArray(value)
const codePoints = (value) => [...value].length

/**
 * What a provider link on a card says, or undefined when it is not one: the `web+ucep:peer?…`
 * form itself (not wrapped in an https link), printable ASCII, at most 1000 characters, a
 * valid PeerId, and at least one extension, each an extension id.
 *
 * @param {unknown} link
 * @returns {{ peerId: string, addrs: string[], extensionIds: string[] } | undefined}
 */
export function appLinkOf(link) {
    if (typeof link !== 'string' || link.length > MAX_APP_LINK || !PRINTABLE.test(link) || !link.startsWith(LINK_START)) return undefined
    try {
        const { peerId, addrs, extensionIds } = parseProviderInput(link)
        if (extensionIds.length === 0 || !extensionIds.every((id) => EXTENSION_ID.test(id))) return undefined
        return { peerId, addrs, extensionIds: [...new Set(extensionIds)] }
    } catch {
        return undefined
    }
}

/**
 * An app's name as a card may carry it, or '' when it breaks the rule: 1 to 60 characters,
 * no control characters.
 *
 * @param {unknown} label
 */
export function appLabelOf(label) {
    if (typeof label !== 'string') return ''
    const text = label.normalize('NFC').trim()
    return text && !CONTROL.test(text) && codePoints(text) <= MAX_APP_LABEL ? text : ''
}

/**
 * The apps a card shows, checked as read: of the first eight entries those that keep to
 * the rules, each link once. Anything else is left out.
 *
 * @param {unknown} apps a card's `apps`
 * @returns {{ link: string, label: string, peerId: string, extensionIds: string[] }[]}
 */
export function appsOf(apps) {
    if (!Array.isArray(apps)) return []
    const out = []
    for (const entry of apps.slice(0, MAX_APPS)) {
        if (!isRecord(entry)) continue
        const said = appLinkOf(entry.link)
        const label = appLabelOf(entry.label)
        if (!said || !label || out.some((it) => it.link === entry.link)) continue
        out.push({ link: entry.link, label, peerId: said.peerId, extensionIds: said.extensionIds })
    }
    return out
}

/**
 * Our own apps, as the circles' document keeps them: `{ link, label, to }`, where `to`
 * names the circles that see the app, and NO_CIRCLE for contacts in none. A circle we no
 * longer have is dropped from `to`.
 *
 * @param {unknown} apps the document's `apps`
 * @param {string[]} circleIds our circles
 * @returns {{ link: string, label: string, to: string[] }[]}
 */
export function ownAppsOf(apps, circleIds) {
    if (!Array.isArray(apps)) return []
    const known = [NO_CIRCLE, ...circleIds]
    const out = []
    for (const entry of apps.slice(0, MAX_APPS)) {
        if (!isRecord(entry)) continue
        const label = appLabelOf(entry.label)
        if (!appLinkOf(entry.link) || !label || out.some((it) => it.link === entry.link)) continue
        const to = Array.isArray(entry.to) ? known.filter((id) => entry.to.includes(id)) : []
        out.push({ link: entry.link, label, to })
    }
    return out
}

/**
 * The apps a contact gets with our card: those shown to their circle; for a contact in no
 * circle those shown to NO_CIRCLE. A circle that is not among ours gets none, as it gets
 * the name only (circles.js fieldsOf).
 *
 * @param {{ circles?: { id: string }[], apps?: { link: string, label: string, to: string[] }[] } | undefined} circles our circles' document
 * @param {string | undefined} circleId the contact's
 * @returns {{ link: string, label: string }[]}
 */
export function appsFor(circles, circleId) {
    const audience = circleId === undefined || circleId === '' ? NO_CIRCLE : circleId
    if (audience !== NO_CIRCLE && !(circles?.circles ?? []).some((circle) => circle.id === audience)) return []
    return (circles?.apps ?? []).filter((app) => app.to.includes(audience)).map(({ link, label }) => ({ link, label }))
}

/**
 * An app as its owner adds it: the link the app shows to be shared, pasted in, and a name.
 * The link may come wrapped in an https link; it is kept in its own form. Why it cannot be
 * added otherwise: `invitation` (it grants pairing and must not go onto a card), `link` (not
 * a provider link), `extension` (it does not say what the app offers), `label`.
 *
 * @param {unknown} input what was pasted
 * @param {unknown} label the name typed
 * @returns {{ ok: true, app: { link: string, label: string } } | { ok: false, problem: 'invitation' | 'link' | 'extension' | 'label' }}
 */
export function appFromInput(input, label) {
    const text = typeof input === 'string' ? input.trim() : ''
    if (/web\+ucep:pair\?|web%2Bucep%3Apair/i.test(text)) return { ok: false, problem: 'invitation' }
    let said
    try {
        said = text ? parseProviderInput(text) : undefined
    } catch {
        said = undefined
    }
    if (!said) return { ok: false, problem: 'link' }
    if (said.extensionIds.length === 0) return { ok: false, problem: 'extension' }
    const link = encodeProviderLink(said)
    if (!appLinkOf(link)) return { ok: false, problem: 'link' }
    const name = appLabelOf(label)
    if (!name) return { ok: false, problem: 'label' }
    return { ok: true, app: { link, label: name } }
}

/**
 * Our apps with one more, or why not: `known` (the link is on the list already), `full`.
 *
 * @param {{ link: string, label: string, to: string[] }[]} apps
 * @param {{ link: string, label: string }} app from appFromInput
 * @returns {{ ok: true, apps: { link: string, label: string, to: string[] }[] } | { ok: false, problem: 'known' | 'full' }}
 */
export function withApp(apps, app) {
    if (apps.some((it) => it.link === app.link)) return { ok: false, problem: 'known' }
    if (apps.length >= MAX_APPS) return { ok: false, problem: 'full' }
    return { ok: true, apps: [...apps, { link: app.link, label: app.label, to: [] }] }
}

/** our apps without the one at `link` */
export const withoutApp = (apps, link) => apps.filter((it) => it.link !== link)

/**
 * Our apps with the app at `link` shown to `audience` (a circle's id, or NO_CIRCLE), or no longer.
 *
 * @param {{ link: string, label: string, to: string[] }[]} apps
 * @param {string} link
 * @param {string} audience
 * @param {boolean} shown
 */
export function withAudience(apps, link, audience, shown) {
    return apps.map((it) => (it.link !== link ? it : { ...it, to: shown ? [...new Set([...it.to, audience])] : it.to.filter((id) => id !== audience) }))
}
