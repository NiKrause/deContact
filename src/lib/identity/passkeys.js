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
import { APP_NAME } from '#lib/instance.js'

const sameBytes = (a, b) => a.length === b.length && a.every((byte, i) => byte === b[i])

/** whether this browser can register passkeys at all */
export function passkeysSupported() {
    return WebAuthnDIDProvider.isSupported()
}

/**
 * A new passkey for deContact (one prompt). Its PRF output is read separately
 * (`readPasskeyPrf`): an authenticator need not answer PRF while registering.
 *
 * @param {{ label?: string }} options label: the name the passkey picker shows
 * @returns {Promise<{ rawCredentialId: Uint8Array, credentialId: string, prfInput?: Uint8Array }>}
 */
export async function createPasskey({ label = passkeyLabel() } = {}) {
    const credential = await WebAuthnDIDProvider.createCredential({
        userId: label,
        displayName: APP_NAME,
        discoverableCredentials: true
    })
    return { rawCredentialId: credential.rawCredentialId, credentialId: credential.credentialId, prfInput: credential.prfInput }
}

/**
 * The PRF output of this one passkey (one prompt, naming it). Another passkey of the
 * site cannot answer in its place.
 */
export async function readPasskeyPrf(credential) {
    return readPrfOutput(credential)
}

/**
 * The PRF output of whichever passkey the person picks (one prompt). `allow` limits the
 * choice to these credentials; empty, every passkey of this site may answer - how an
 * empty device learns which passkey it has.
 *
 * @param {{ allow?: Uint8Array[] }} options
 * @returns {Promise<{ rawCredentialId: Uint8Array, prfOutput: Uint8Array }>}
 * @throws {PrfUnavailableError} when the passkey answers without a PRF output
 */
export async function discoverPasskeyPrf({ allow = [] } = {}) {
    const rpId = globalThis.location.hostname
    const input = await prfInputForRelyingParty(rpId)
    await beforePasskeyCeremony('prf')
    const assertion = await navigator.credentials.get({
        publicKey: {
            challenge: crypto.getRandomValues(new Uint8Array(32)),
            rpId,
            userVerification: 'required',
            ...(allow.length ? { allowCredentials: allow.map((id) => ({ id, type: 'public-key' })) } : {}),
            extensions: { prf: { eval: { first: input } } }
        }
    })
    const rawCredentialId = new Uint8Array(assertion.rawId)
    if (allow.length && !allow.some((id) => sameBytes(id, rawCredentialId))) {
        throw new WebAuthnAuthenticationError('A passkey answered that was not asked')
    }
    const first = assertion.getClientExtensionResults?.()?.prf?.results?.first
    if (!first) throw new PrfUnavailableError('The authenticator answered without a PRF output')
    return { rawCredentialId, prfOutput: new Uint8Array(first) }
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
    }
    // anything else is the browser's or a library's own message
    return error?.message ?? String(error)
}
