/**
 * What a browser build gets for Node's `net` (vite.config.js, nodePolyfills overrides): the
 * three address checks and nothing else. @le-space/ui 0.13.0 is bundled for Node, and its copy of
 * @chainsafe/is-ip imports them from `net` (lib/network/relay-start.js loads it to start a
 * relay); the polyfill's empty module has none, which fails the build. relay-button's bundle
 * should take is-ip's browser build instead; until it does, this stands in. Checked by net.spec.js.
 */

const OCTET = '(25[0-5]|2[0-4]\\d|1\\d\\d|[1-9]?\\d)'
const IPV4 = new RegExp(`^${OCTET}(\\.${OCTET}){3}$`)

/** @param {unknown} input */
export function isIPv4(input) {
    return typeof input === 'string' && IPV4.test(input)
}

/** @param {unknown} input */
export function isIPv6(input) {
    if (typeof input !== 'string' || !input.includes(':') || /[[\]/\s]/.test(input)) return false
    try {
        // the URL parser knows IPv6, zone ids aside
        return new URL(`http://[${input.split('%')[0]}]/`).hostname.startsWith('[')
    } catch {
        return false
    }
}

/** @param {unknown} input @returns {0 | 4 | 6} */
export function isIP(input) {
    return isIPv4(input) ? 4 : isIPv6(input) ? 6 : 0
}

export default { isIP, isIPv4, isIPv6 }
