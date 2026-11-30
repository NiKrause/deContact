/**
 * Who has our card without being in our contacts (recipients.spec.js).
 *
 * Our card goes into somebody's book, and a hidden record of that book stays in ours
 * (`{ sharedAddress, owner, subscriber: true }`, p2p-operations.js rememberTheirBook), so
 * that later changes of our card reach them. They are in our list only if we have their
 * card, or a placeholder waiting for it. Without either they got our card and we see
 * nothing of them: somebody we answered with "Only share mine", somebody who opened our
 * link and saved their card only, a contact we removed while leaving them our card. My
 * business card lists them, so that sharing with them can be stopped.
 */
import { isAbout } from './about.js'

/**
 * @param {Array<Record<string, any>>} documents the documents of our book that count
 * @param {string | undefined} me our DID
 * @returns {{ did: string, name: string }[]} by name, the nameless last
 */
export function recipientsNotListed(documents, me) {
    const listed = new Set()
    const hidden = new Map()
    for (const document of documents ?? []) {
        const owner = document?.owner
        if (typeof owner !== 'string' || owner === '' || owner === me || isAbout(document)) continue
        if (document.subscriber === true) {
            const name = typeof document.name === 'string' ? document.name.trim() : ''
            if (!hidden.has(owner) || name) hidden.set(owner, name || hidden.get(owner) || '')
        } else if (!document.own) {
            listed.add(owner)
        }
    }
    return [...hidden]
        .filter(([did]) => !listed.has(did))
        .map(([did, name]) => ({ did, name }))
        .sort((a, b) => (a.name === '') - (b.name === '') || a.name.localeCompare(b.name) || a.did.localeCompare(b.did))
}
