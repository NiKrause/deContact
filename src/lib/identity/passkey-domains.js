/**
 * Which domain a passkey is made for, and which domain a known one belongs to.
 *
 * A passkey belongs to one domain, its relying party, for good. Instances of deContact may share
 * one (instance-config.js `passkeyDomain`, docs/run-your-own-instance.md): the passkey domain
 * lists them in its `/.well-known/webauthn` (WebAuthn Related Origin Requests), and the same
 * passkey opens the same address book at every one of them. The PRF input is computed from the
 * domain too (`prfInputForRelyingParty`), so the same passkey answers alike everywhere.
 *
 * When the passkey domain changes, the former ones stay in `formerPasskeyDomains` until
 * their passkeys have moved: a passkey of a former domain still opens the vault, and the app
 * offers to give the vault a passkey of the current one (session.js `movePasskey`).
 *
 * A browser without Related Origin Requests (Firefox, at the end of 2026) makes and asks for
 * passkeys of the page's own address instead; those count as passkeys of a former domain.
 */

/** where this device notes the domain of each passkey it made or was answered by */
export const PASSKEY_DOMAINS_KEY = 'decontact.passkeyDomains.v1'

/** whether `domain` is `host` or a domain above it: a passkey of it needs no list of related origins */
export const coversHost = (domain, host) => host === domain || host.endsWith(`.${domain}`)

/**
 * The passkey domains of an instance at the page's address.
 *
 * @param {{ passkeyDomain?: string, formerPasskeyDomains?: string[] }} instance
 * @param {string} host the page's hostname
 * @returns {{ current: string, former: string[] }} current: where new passkeys are made;
 *   former: where older ones may belong, the page's own address last
 */
export function passkeyDomainsOf(instance, host) {
    const current = instance?.passkeyDomain || host
    const former = [...(instance?.formerPasskeyDomains ?? []), host].filter((domain, i, all) => domain !== current && all.indexOf(domain) === i)
    return { current, former }
}

/**
 * Whether the browser turned down a passkey domain that is not the page's own: it does not
 * know related origins, or the domain's `/.well-known/webauthn` does not list this address.
 */
export function refusedDomain(error) {
    return error?.name === 'SecurityError' || error?.cause?.name === 'SecurityError'
}

/**
 * The domains of the passkeys this device knows, by credential id. A passkey it never noted
 * was made before passkeys had a domain of their own: for the page's own address.
 *
 * @param {Pick<Storage, 'getItem' | 'setItem'> | undefined} storage
 * @param {string} host the page's hostname
 */
export function createDomainMemory(storage, host) {
    const read = () => {
        try {
            const value = JSON.parse(storage?.getItem(PASSKEY_DOMAINS_KEY) ?? '{}')
            return value && typeof value === 'object' && !Array.isArray(value) ? value : {}
        } catch {
            return {}
        }
    }
    const keyOf = (rawCredentialId) => toBase64url(rawCredentialId)
    return {
        /** @param {Uint8Array} rawCredentialId */
        of: (rawCredentialId) => {
            const domain = read()[keyOf(rawCredentialId)]
            return typeof domain === 'string' && domain ? domain : host
        },
        /** @param {Uint8Array} rawCredentialId @param {string} domain */
        remember: (rawCredentialId, domain) => {
            const all = read()
            if (all[keyOf(rawCredentialId)] === domain) return
            all[keyOf(rawCredentialId)] = domain
            try {
                storage?.setItem(PASSKEY_DOMAINS_KEY, JSON.stringify(all))
            } catch {
                // a full or blocked storage: the passkey is asked with the page's own address next time
            }
        }
    }
}

function toBase64url(bytes) {
    let text = ''
    for (const byte of bytes) text += String.fromCharCode(byte)
    return btoa(text).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')
}
