/**
 * The passkey prompts: registering a passkey and reading its PRF output. Each prompt is a
 * touch, so a flow asks as few as it can (one to unlock, two to create) and announces
 * every prompt after the first with `withPasskeySteps` (the app shows
 * `<passkey-step-dialog>`).
 *
 * Every read asks the same PRF input, the one the provider computes for this relying
 * party (`prfInputForRelyingParty`): the same passkey then answers with the same output
 * on every device, which is what makes it open the same vault everywhere.
 */
import {
    PrfUnavailableError,
    WebAuthnAuthenticationError,
    WebAuthnDIDProvider,
    beforePasskeyCeremony,
    prfInputForRelyingParty,
    readPrfOutput
} from '@le-space/orbitdb-identity-provider-webauthn-did'
import { t } from '#lib/i18n/index.js'
import { passkeyLabel } from './passkey-label.js'
import { APP_NAME, INSTANCE } from '#lib/instance.js'
import { createDomainMemory, passkeyDomainsOf, refusedDomain } from './passkey-domains.js'

const sameBytes = (a, b) => a.length === b.length && a.every((byte, i) => byte === b[i])

const host = () => globalThis.location.hostname
let memory
const domains = () => (memory ??= createDomainMemory(globalThis.localStorage, host()))
/** passkey domains this browser turned down in this page (passkey-domains.js `refusedDomain`) */
const refused = new Set()

/**
 * The passkey domains of this instance here (passkey-domains.js): `current`, where new
 * passkeys are made, and the `former` ones older passkeys may belong to. Away from the
 * instance's own address (the development server, a preview) passkeys are the page's own.
 */
export function passkeyDomains() {
    const here = host()
    const own = (() => {
        try {
            return new URL(INSTANCE.url).hostname === here
        } catch {
            return false
        }
    })()
    return own ? passkeyDomainsOf(INSTANCE, here) : { current: here, former: [] }
}

/** where a new passkey is made: the current passkey domain, unless this browser turned it down */
export function newPasskeyDomain() {
    const { current } = passkeyDomains()
    return refused.has(current) ? host() : current
}

/** the domain a passkey belongs to, as this device noted it (the page's own address if it never did) */
export const domainOfPasskey = (rawCredentialId) => domains().of(rawCredentialId)

/**
 * A passkey prompt for `domain`, and for the page's own address instead when the browser
 * turns that domain down before any prompt (no related origins, or not listed there).
 */
async function withDomain(domain, ceremony, { strict = false } = {}) {
    try {
        return { domain, answer: await ceremony(domain) }
    } catch (error) {
        if (refusedDomain(error)) refused.add(domain)
        if (strict || domain === host() || !refusedDomain(error)) throw error
        console.log(`passkeys of ${domain} are not available here (${error?.cause?.message ?? error?.message}): ${host()} instead`)
        refused.add(domain)
        return { domain: host(), answer: await ceremony(host()) }
    }
}

/** whether this browser can register passkeys at all */
export function passkeysSupported() {
    return WebAuthnDIDProvider.isSupported()
}

/**
 * A new passkey for deContact (one prompt). Its PRF output is read separately
 * (`readPasskeyPrf`): an authenticator need not answer PRF while registering.
 *
 * Made for the instance's passkey domain (`newPasskeyDomain`), so that it opens the address
 * book at every instance that shares it.
 *
 * @param {{ label?: string, strict?: boolean }} options label: the name the passkey picker
 *   shows; strict: for the current passkey domain or not at all (a move, session.js), never for
 *   the page's own address instead
 * @returns {Promise<{ rawCredentialId: Uint8Array, credentialId: string, prfInput?: Uint8Array, rpId: string }>}
 */
export async function createPasskey({ label = passkeyLabel(), strict = false } = {}) {
    const { domain, answer: credential } = await withDomain(
        strict ? passkeyDomains().current : newPasskeyDomain(),
        (domain) => WebAuthnDIDProvider.createCredential({ userId: label, displayName: APP_NAME, discoverableCredentials: true, domain }),
        { strict }
    )
    domains().remember(credential.rawCredentialId, domain)
    return { rawCredentialId: credential.rawCredentialId, credentialId: credential.credentialId, prfInput: credential.prfInput, rpId: domain }
}

/**
 * The PRF output of this one passkey (one prompt, naming it). Another passkey of the
 * site cannot answer in its place.
 */
export async function readPasskeyPrf(credential) {
    return readPrfOutput(credential, { rpId: credential.rpId ?? domainOfPasskey(credential.rawCredentialId) })
}

/**
 * The PRF output of whichever passkey the person picks (one prompt). `allow` limits the
 * choice to these credentials; empty, every passkey of the domain may answer - how an
 * empty device learns which passkey it has.
 *
 * One prompt asks one domain: `domain`, else the domain of the allowed passkeys (those of the
 * current passkey domain first), else the current passkey domain.
 *
 * @param {{ allow?: Uint8Array[], domain?: string }} options
 * @returns {Promise<{ rawCredentialId: Uint8Array, prfOutput: Uint8Array, rpId: string }>}
 * @throws {PrfUnavailableError} when the passkey answers without a PRF output
 */
export async function discoverPasskeyPrf({ allow = [], domain } = {}) {
    const wanted = newPasskeyDomain()
    const ofAllowed = allow.map(domainOfPasskey)
    const asked = domain ?? (ofAllowed.includes(wanted) ? wanted : (ofAllowed[0] ?? wanted))
    const allowed = allow.filter((id, i) => domain !== undefined || ofAllowed[i] === asked)
    const { domain: rpId, answer: assertion } = await withDomain(asked, async (rpId) => {
        const input = await prfInputForRelyingParty(rpId)
        await beforePasskeyCeremony('prf')
        return navigator.credentials.get({
            publicKey: {
                challenge: crypto.getRandomValues(new Uint8Array(32)),
                rpId,
                userVerification: 'required',
                ...(allowed.length ? { allowCredentials: allowed.map((id) => ({ id, type: 'public-key' })) } : {}),
                extensions: { prf: { eval: { first: input } } }
            }
        })
    })
    const rawCredentialId = new Uint8Array(assertion.rawId)
    if (allowed.length && !allowed.some((id) => sameBytes(id, rawCredentialId))) {
        throw new WebAuthnAuthenticationError('A passkey answered that was not asked')
    }
    const first = assertion.getClientExtensionResults?.()?.prf?.results?.first
    if (!first) throw new PrfUnavailableError('The authenticator answered without a PRF output')
    domains().remember(rawCredentialId, rpId)
    return { rawCredentialId, prfOutput: new Uint8Array(first), rpId }
}

/** an iPhone or iPad (iPadOS says it is a Mac, with a touch screen), Android, or anything else */
export function platformNow(nav = globalThis.navigator) {
    const agent = nav?.userAgent ?? ''
    if (/iPhone|iPad|iPod/.test(agent) || (nav?.platform === 'MacIntel' && nav?.maxTouchPoints > 1)) return 'ios'
    if (/Android/i.test(agent)) return 'android'
    return 'other'
}

/** what to tell the person when a passkey prompt failed, in the language on screen (#89) */
/**
 * @param {any} error
 * @param {{ platform?: 'ios' | 'android' | 'other' }} [options] where the prompt failed; found from the browser
 */
/**
 * What is wrong with recovery words, in the language on screen: how many there are, which
 * are not recovery words (by their place, at most three, with what each was probably meant
 * to be), or that 24 recovery words do not fit together.
 *
 * @param {ReturnType<typeof import('./recovery-words.js').readWords>} report
 */
export function wordsProblem(report) {
    const parts = []
    if (report.count !== 24) parts.push(t('wordsProblem.count', { count: report.count }))
    const shown = report.unknown.slice(0, 3)
    for (const { position, word, suggestions } of shown) {
        const unknown = t('wordsProblem.unknown', { position, word })
        parts.push(suggestions.length > 0 ? `${unknown} ${t('wordsProblem.meant', { words: suggestions.map((suggestion) => t('wordsProblem.quoted', { word: suggestion })).join(t('wordsProblem.or')) })}` : unknown)
    }
    if (report.unknown.length > shown.length) parts.push(t('wordsProblem.more', { count: report.unknown.length - shown.length }))
    if (report.count === 24 && report.unknown.length === 0 && !report.checksum) parts.push(t('wordsProblem.checksum'))
    return parts.join(' ')
}

export function passkeyProblem(error, { platform = platformNow() } = {}) {
    // the browser's refusal, also when the identity provider wrapped it in an error of its own
    // (its English "Biometric authentication was cancelled or failed", its `cause` the browser's)
    const browserError = error?.cause?.name ? error.cause : error
    if (browserError?.name === 'NotAllowedError') {
        // what to check depends on where passkeys are kept: iCloud Keychain on an iPhone or iPad,
        // Google Password Manager on Android; elsewhere the plain sentence
        const hint = { ios: 'passkeyProblem.hintIos', android: 'passkeyProblem.hintAndroid' }[platform]
        return hint ? `${t('passkeyProblem.cancelledOrTimedOut')} ${t(hint)}` : t('passkeyProblem.cancelledOrTimedOut')
    }
    if (browserError?.name === 'InvalidStateError') return t('passkeyProblem.alreadyThere')
    if (error?.name === 'PasskeyStepCancelled') return t('passkeyProblem.cancelled')
    if (error instanceof PrfUnavailableError || error?.code === 'PRF_UNAVAILABLE') {
        // iOS passes no PRF to a security key such as a YubiKey: there only iCloud Keychain does
        return t(platform === 'ios' ? 'passkeyProblem.noPrfIos' : 'passkeyProblem.noPrf')
    }
    if (error?.code === 'RECOVERY_WORDS_INVALID' && error.report) return wordsProblem(error.report)
    switch (error?.code) {
        case 'VAULT_SLOT_REMOVED':
            return t('passkeyProblem.slotRemoved')
        case 'VAULT_LOCKED':
            return t('passkeyProblem.locked')
        case 'VAULT_SLOT_EXISTS':
            return t('passkeyProblem.slotExists')
        case 'VAULT_SLOT_IN_USE':
            // the passkey or the recovery words that opened the vault would go (vault.js, the keeper)
            return t('passkeyProblem.slotInUse')
        case 'VAULT_STORE_UNREADABLE':
            return t('passkeyProblem.storeUnreadable')
        case 'WORDS_NO_VAULT':
            return t('passkeyProblem.wordsNoVault')
    }
    // anything else is the browser's or a library's own message
    return error?.message ?? String(error)
}
