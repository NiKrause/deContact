/**
 * The keys a release of deContact may be signed with (release.js, docs/sign-a-release.md).
 * Only the public halves: the private ones stay on their holders' computers.
 *
 * `pnpm release:key` makes a key pair and prints its entry for this list. Keep a second key
 * on paper or offline: a release signed with the first can add or remove keys, and without
 * any of them no release can be signed again.
 *
 * @type {{ id: string, publicKey: string, name: string, since: string }[]}
 *   id: the first 16 hex digits of the SHA-256 of the key (release.js `keyIdOf`);
 *   publicKey: the 32 bytes of the Ed25519 key, base64url; name: whose it is; since: the date
 *   it was added
 */
export const RELEASE_KEYS = [];
