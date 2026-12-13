import { describe, expect, it } from 'vitest'
import { multiaddr } from '@multiformats/multiaddr'
import { PAIRWISE_PART, contactAddress, parseContactAddress, relayForCode, relayOfCode, relayPart, scanTarget } from './contact-address.js'
import { circuitAddresses, isPeerId } from './contact-protocol.js'

// made-up, in the formats of a did:key and a libp2p peer id
const did = 'did:key:z6MkhaXgBZDvotDkL5257faiztiGiC2QtKLGpbnnEGta2doK'
const peer = '12D3KooWKnDdG3iXw9eTFijk3EWSunZcFi54Zka4wmtqtt6rPxc8'
const relay = '12D3KooWGrGmLRaKeqeMRzN9J2MPBas1CKcQiQPutXBTmoBHnVgS'
const token = ['1', 'nonce-of_alice', '1767225600000', '1', 'signature-of_alice'].join('.')

describe('what a QR code holds and the Scan field takes (contact-address.js)', () => {
    it('a contact address names the DID and the device', () => {
        expect(contactAddress(did, peer)).toBe(`${did}?peer=${peer}&v=2`)
        expect(parseContactAddress(contactAddress(did, peer))).toEqual({ did, peer, pairwise: true })
        expect(parseContactAddress(`  ${did}?peer=${peer}\n`)).toEqual({ did, peer })
    })

    it('an invitation link names the token too', () => {
        const link = `https://example.com/deContact/#/onboarding/${did}?onBoardingToken=${token}&peer=${peer}`
        expect(parseContactAddress(link)).toEqual({ did, peer, onBoardingToken: token })
    })

    describe('a relay in the code (#234)', () => {
        const secure = `/dns4/relay.example.org/tcp/443/tls/ws/p2p/${relay}`
        const certified = `/ip4/203.0.113.50/tcp/12345/tls/sni/203-0-113-50.k51qzi5uqu5dh5lkbjeyns4wgmrtf495z131oudamo1z1vkiuej2kid2ncgoph.libp2p.direct/ws/p2p/${relay}`
        const plain = `/ip4/192.0.2.7/tcp/9092/ws/p2p/${relay}`

        it('a contact address names the relay their device is reached through', () => {
            expect(contactAddress(did, peer, secure)).toBe(`${did}?peer=${peer}&relay=${secure}&v=2`)
            expect(parseContactAddress(contactAddress(did, peer, secure), 'https:')).toEqual({ did, peer, relay: { id: relay, addresses: [secure] }, pairwise: true })
            expect(parseContactAddress(contactAddress(did, peer, certified), 'https:').relay).toEqual({ id: relay, addresses: [certified] })
            // without a relay of their own, the address is what it was
            expect(contactAddress(did, peer, undefined)).toBe(`${did}?peer=${peer}&v=2`)
            expect(relayPart(undefined)).toBe('')
        })

        it('an invitation link names it after the token, the device and the key', () => {
            const link = `https://example.com/deContact/#/onboarding/${did}?onBoardingToken=${token}&peer=${peer}&k=abc${relayPart(secure)}`
            expect(parseContactAddress(link, 'https:')).toEqual({ did, peer, onBoardingToken: token, relay: { id: relay, addresses: [secure] } })
            // scanned, the link opens whole
            expect(scanTarget(link)).toEqual({ kind: 'link', hash: link.slice(link.indexOf('#/onboarding/')) })
        })

        it('what a browser may not dial is not taken from a code', () => {
            // from the published app (an https page), an address without TLS
            expect(parseContactAddress(contactAddress(did, peer, plain), 'https:')).toEqual({ did, peer, pairwise: true })
            expect(parseContactAddress(contactAddress(did, peer, plain), 'http:').relay).toEqual({ id: relay, addresses: [plain] })
            // no WebSocket address, no peer id, a circuit, no address at all
            for (const text of [`/ip4/192.0.2.7/tcp/9091/p2p/${relay}`, '/dns4/relay.example.org/tcp/443/tls/ws', `${secure}/p2p-circuit/p2p/${peer}`, 'wss://relay.example.org', '']) {
                expect(parseContactAddress(`${did}?peer=${peer}&relay=${text}`, 'https:')).toEqual({ did, peer })
                expect(relayOfCode(text, 'https:')).toBeUndefined()
            }
            expect(relayOfCode(undefined, 'https:')).toBeUndefined()
        })

        it('a code names one address: the first of our first relay', () => {
            expect(relayForCode([{ id: relay, addresses: [secure, plain] }, { id: peer, addresses: [certified] }])).toBe(secure)
            expect(relayForCode([{ id: relay, addresses: [] }, { id: peer, addresses: [certified] }])).toBe(certified)
            expect(relayForCode([])).toBeUndefined()
            expect(relayForCode(undefined)).toBeUndefined()
        })
    })

    it('says whether the app that made it uses a DID per relationship (#273)', () => {
        const link = `https://example.com/deContact/#/onboarding/${did}?onBoardingToken=${token}&peer=${peer}`
        expect(parseContactAddress(`${link}${PAIRWISE_PART}`)).toEqual({ did, peer, onBoardingToken: token, pairwise: true })
        // a later version does too; an earlier one, and a code that does not say, do not
        expect(parseContactAddress(`${did}?peer=${peer}&v=3`).pairwise).toBe(true)
        for (const version of ['', '&v=1', '&v=', '&v=two', '&v=-2', '&v=2.5', '&v=2000']) {
            expect(parseContactAddress(`${did}?peer=${peer}${version}`)).toEqual({ did, peer })
        }
    })

    it('a DID alone names no device', () => {
        expect(parseContactAddress(did)).toEqual({ did })
        expect(parseContactAddress(`${did}?peer=not-a-peer`)).toEqual({ did })
    })

    it('anything else is no contact address', () => {
        expect(parseContactAddress('')).toBeNull()
        expect(parseContactAddress('https://example.com/')).toBeNull()
        expect(parseContactAddress(undefined)).toBeNull()
    })
})

describe('what a scanned code asks for (contact-address.js scanTarget)', () => {
    it('an invitation link opens in this app, whatever address it was made for', () => {
        const link = `https://example.com/deContact/de/#/onboarding/${did}?onBoardingToken=${token}&peer=${peer}`
        expect(scanTarget(link)).toEqual({ kind: 'link', hash: `#/onboarding/${did}?onBoardingToken=${token}&peer=${peer}` })
    })

    it('a contact address or a DID becomes a request', () => {
        expect(scanTarget(contactAddress(did, peer))).toEqual({ kind: 'contact', did, peer, pairwise: true })
        expect(scanTarget(did)).toEqual({ kind: 'contact', did })
    })

    it('anything else is not for deContact', () => {
        expect(scanTarget('https://example.com/menu')).toBeNull()
        expect(scanTarget('WIFI:S:example;T:WPA;P:secret;;')).toBeNull()
        expect(scanTarget(undefined)).toBeNull()
    })
})

describe('reaching a peer (contact-protocol.js)', () => {
    it('knows a peer id from anything else', () => {
        expect(isPeerId(peer)).toBe(true)
        for (const text of ['', 'peer', did, undefined, 'x'.repeat(200)]) expect(isPeerId(text)).toBe(false)
    })

    it('dials a peer through the circuit of each relay we are connected to, once per relay', () => {
        const connection = (address, remote) => ({ remoteAddr: multiaddr(address), remotePeer: { toString: () => remote } })
        const connections = [
            connection(`/dns4/relay.example.com/tcp/443/tls/ws/p2p/${relay}`, relay),
            connection('/ip4/127.0.0.1/tcp/29302/ws', relay),
            connection(`/ip4/192.0.2.7/udp/9/webrtc/p2p/${peer}`, peer)
        ]
        const addresses = circuitAddresses(connections, new Set([relay]), peer).map(String)
        expect(addresses).toEqual([`/dns4/relay.example.com/tcp/443/tls/ws/p2p/${relay}/p2p-circuit/p2p/${peer}`])
        // a relay connection whose address names no peer gets the relay's
        const bare = circuitAddresses([connections[1]], new Set([relay]), peer).map(String)
        expect(bare).toEqual([`/ip4/127.0.0.1/tcp/29302/ws/p2p/${relay}/p2p-circuit/p2p/${peer}`])
        expect(circuitAddresses(connections, new Set(), peer)).toEqual([])
    })
})
