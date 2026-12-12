/**
 * Whether this browser offers WebRTC at all. Firefox with `media.peerconnection.enabled`
 * switched off (privacy guides and some add-ons do that), and browsers hardened the same
 * way, have no `RTCPeerConnection`. libp2p's WebRTC transport would then be asked to dial
 * and fail on every try, which held an invitation up for half a minute. So the network
 * starts as with WebRTC switched off in Settings (p2p-operations.js startNetwork): other
 * browsers are reached through the relay.
 *
 * @param {{ RTCPeerConnection?: unknown }} [scope] the page's globals
 */
export const browserHasWebRTC = (scope = globalThis) => typeof scope.RTCPeerConnection === 'function'
