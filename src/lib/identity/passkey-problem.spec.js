import { describe, expect, it } from 'vitest'
import { PrfUnavailableError } from '@le-space/orbitdb-identity-provider-webauthn-did'
import { passkeyProblem, platformNow } from './passkeys.js'
import { RecoveryWordsError, readWords } from './recovery-words.js'

const refused = Object.assign(new Error('The operation either timed out or was not allowed.'), { name: 'NotAllowedError' })
const wrapped = Object.assign(new Error('Biometric authentication was cancelled or failed'), { name: 'WebAuthnAuthenticationError', cause: refused })
const noPrf = Object.assign(new Error('no prf'), { code: 'PRF_UNAVAILABLE' })

describe('what a failed passkey prompt says', () => {
    it("says the browser's refusal in the language on screen, also when a library wrapped it", () => {
        for (const error of [refused, wrapped]) {
            const said = passkeyProblem(error, { platform: 'other' })
            expect(said).toBe('The passkey prompt was cancelled or timed out.')
            expect(said).not.toContain('Biometric')
        }
    })

    it('points an iPhone or iPad to iCloud Keychain and Safari, and nothing of Android', () => {
        const said = passkeyProblem(wrapped, { platform: 'ios' })
        expect(said).toMatch(/^The passkey prompt was cancelled or timed out\. /)
        expect(said).toContain('iCloud Keychain')
        expect(said).toContain('Safari')
        expect(said).not.toMatch(/Google|Chrome|Android/)
    })

    it('points Android to the screen lock, Google Password Manager and Chrome, and nothing of iOS', () => {
        const said = passkeyProblem(wrapped, { platform: 'android' })
        expect(said).toMatch(/^The passkey prompt was cancelled or timed out\. /)
        expect(said).toContain('screen lock')
        expect(said).toContain('Google Password Manager')
        expect(said).toContain('Chrome')
        expect(said).not.toMatch(/iCloud|Safari|iPhone/)
    })

    it('says on an iPhone or iPad that a YubiKey cannot open the vault there, and not elsewhere', () => {
        for (const error of [noPrf, new PrfUnavailableError('no prf')]) {
            expect(passkeyProblem(error, { platform: 'ios' })).toMatch(/iCloud Keychain.*YubiKey/)
            for (const platform of ['android', 'other']) {
                const said = passkeyProblem(error, { platform })
                expect(said).toMatch(/security key with PRF/)
                expect(said).not.toMatch(/iCloud|iPhone/)
            }
        }
    })

    it('says that a passkey is there already', () => {
        const there = Object.assign(new Error('exists'), { name: 'InvalidStateError' })
        expect(passkeyProblem(new Error('A credential with this ID already exists', { cause: there }))).toMatch(/already has a passkey/)
    })

    it("passes on anything else as the library's own message", () => {
        expect(passkeyProblem(new Error('something else'))).toBe('something else')
    })
})

describe('where the passkey prompt runs', () => {
    it('knows an iPhone, an iPad (also one that says it is a Mac), Android and the rest', () => {
        const iPhone = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1'
        const mac = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Safari/605.1.15'
        const android = 'Mozilla/5.0 (Linux; Android 15; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36'
        const windows = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36'
        expect(platformNow({ userAgent: iPhone })).toBe('ios')
        expect(platformNow({ userAgent: mac, platform: 'MacIntel', maxTouchPoints: 5 })).toBe('ios')
        expect(platformNow({ userAgent: mac, platform: 'MacIntel', maxTouchPoints: 0 })).toBe('other')
        expect(platformNow({ userAgent: android })).toBe('android')
        expect(platformNow({ userAgent: windows })).toBe('other')
        expect(platformNow({})).toBe('other')
    })
})

describe('what wrong recovery words say', () => {
    const vector = [...Array(23).fill('abandon'), 'art']
    const said = (words) => passkeyProblem(new RecoveryWordsError(readWords(words.join('\n'))), { platform: 'other' })

    it('names how many words there are', () => {
        expect(said(vector.slice(0, 23))).toBe('These are 23 words; it takes exactly 24.')
        expect(said(['abandon'])).toBe('That is 1 word; it takes exactly 24.')
    })

    it('names each word that is not a recovery word by its place, and what it was probably meant to be', () => {
        const typed = [...vector]
        typed[6] = 'abadnon'
        typed[9] = 'qqqqq'
        expect(said(typed)).toBe('Word 7 (“abadnon”) is not a recovery word. Did you mean “abandon”? Word 10 (“qqqqq”) is not a recovery word.')
    })

    it('names three at most, and how many more there are', () => {
        const typed = vector.map((word, i) => (i < 5 ? `qqq${'q'.repeat(i)}` : word))
        expect(said(typed)).toMatch(/Word 3 .* 2 more words are not recovery words\.$/)
    })

    it('says that 24 recovery words do not fit together', () => {
        const swapped = [...vector]
        swapped[3] = 'ability'
        expect(said(swapped)).toMatch(/^All 24 are recovery words, but they do not fit together/)
    })

    it('words that are right but find no vault say so, and name the vault file and the device link', () => {
        const said = passkeyProblem(Object.assign(new Error('Nothing these recovery words open was found'), { code: 'WORDS_NO_VAULT' }))
        expect(said).toMatch(/^No address book was found for these recovery words/)
        expect(said).toContain('vault file')
        expect(said).toContain('device link')
        expect(said).not.toContain('passkey')
    })
})
