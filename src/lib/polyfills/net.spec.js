import { describe, expect, it } from 'vitest'
import { isIP, isIPv4, isIPv6 } from './net.js'

describe("the browser's stand-in for Node's net", () => {
    it('tells IPv4 addresses', () => {
        for (const address of ['127.0.0.1', '45.11.229.162', '0.0.0.0', '255.255.255.255']) expect(isIPv4(address), address).toBe(true)
        for (const address of ['256.1.1.1', '1.2.3', '01.2.3.4', 'a.b.c.d', '', '1.2.3.4 ', '::1']) expect(isIPv4(address), address).toBe(false)
    })
    it('tells IPv6 addresses', () => {
        for (const address of ['::1', '2001:db8::1', 'fe80::1%eth0', '::ffff:1.2.3.4', '2a01:4f8:c0c:1234::1']) expect(isIPv6(address), address).toBe(true)
        for (const address of ['1.2.3.4', 'example.org', '[::1]', ':', '2001:db8::g', '', 'chapter-attack-hero-rice.2n6.me']) expect(isIPv6(address), address).toBe(false)
    })
    it('says which, or 0', () => {
        expect(isIP('10.0.0.1')).toBe(4)
        expect(isIP('::1')).toBe(6)
        expect(isIP('localhost')).toBe(0)
        expect(isIP(undefined)).toBe(0)
    })
})
