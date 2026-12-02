import { describe, expect, it } from 'vitest'
import { passkeyProblem } from './passkeys.js'

describe('what a failed passkey prompt says', () => {
    it("says the browser's refusal in the language on screen, also when a library wrapped it", () => {
        const refused = Object.assign(new Error('The operation either timed out or was not allowed.'), { name: 'NotAllowedError' })
        const wrapped = Object.assign(new Error('Biometric authentication was cancelled or failed'), { name: 'WebAuthnAuthenticationError', cause: refused })
        for (const error of [refused, wrapped]) {
            const said = passkeyProblem(error)
            expect(said).toMatch(/^The passkey prompt was cancelled or timed out\./)
            expect(said).not.toContain('Biometric')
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
