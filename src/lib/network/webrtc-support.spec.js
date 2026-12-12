import { describe, expect, it } from 'vitest'
import { browserHasWebRTC } from './webrtc-support.js'

describe('whether the browser offers WebRTC', () => {
    it('with RTCPeerConnection: yes', () => {
        expect(browserHasWebRTC({ RTCPeerConnection: function () {} })).toBe(true)
    })

    it('without it, as Firefox with media.peerconnection.enabled off: no', () => {
        expect(browserHasWebRTC({})).toBe(false)
        expect(browserHasWebRTC({ RTCPeerConnection: undefined })).toBe(false)
    })
})
