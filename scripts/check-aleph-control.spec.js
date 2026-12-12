import { describe, expect, it } from 'vitest'
import { addressOf, problemWithControl } from './check-aleph-control.mjs'

// the key and address of the web3.js documentation's example account
const key = '0x4c0883a69102937d6231471b5dbb6204fe5129617082792ae468d01a3f362318'
const address = '0x2c7536e3605d9c16a7a3d7b1898e529396a65c23'

describe('the account that links a domain on Aleph', () => {
    it('is the address of the deploy key, with or without 0x', () => {
        expect(addressOf(key)).toBe(address)
        expect(addressOf(key.slice(2))).toBe(address)
        expect(() => addressOf('')).toThrow(/no 32-byte hex key/)
    })

    it('must be the one _control names, in any letter case', () => {
        expect(problemWithControl('kontakt.example.org', address, [['0x2C7536E3605D9C16a7a3D7b1898e529396a65c23']])).toBeNull()
        expect(problemWithControl('kontakt.example.org', address, [['"0x2c7536e3605d9c16a7a3d7b1898e529396a65c23"']])).toBeNull()
        expect(problemWithControl('kontakt.example.org', address, [['0xD139E44669fD96C714F888B6b04Fe5D02D02B4fD']])).toMatch(/names 0xD139.*key of 0x2c75/)
        expect(problemWithControl('kontakt.example.org', address, [])).toMatch(/no TXT record/)
    })
})
