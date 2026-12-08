/**
 * A signed release (docs/verify-a-build.md): a build of one commit, described by its manifest
 * (scripts/build-manifest.mjs), and a signature over its version, its commit and its
 * fingerprint, made with a key of RELEASE_KEYS (keys.js) on the signer's own computer
 * (scripts/release-sign.mjs). Only WebCrypto, so that a browser and Node check it alike.
 *
 * The fingerprint is the SHA-256 of what `sha256sum` prints for the build's files in byte
 * order: the signature covers every file of the build.
 */

/** the text that is signed: nothing in it but what the signature vouches for */
export function releaseMessage({ version, commit, fingerprint }) {
	if (!version || !/^[0-9a-f]{40}$/.test(commit ?? '') || !/^[0-9a-f]{64}$/.test(fingerprint ?? ''))
		throw new Error('a release needs a version, a full commit id and a fingerprint');
	return `deContact release\nversion ${version}\ncommit ${commit}\nfingerprint ${fingerprint}\n`;
}

/** `sha256sum`'s lines for the build's files: `<sha256>  ./<path>` each */
export function sha256sumLines(files) {
	return files.map(({ file, sha256 }) => `${sha256}  ${file}\n`).join('');
}

const hex = (bytes) =>
	Array.from(new Uint8Array(bytes), (byte) => byte.toString(16).padStart(2, '0')).join('');

/** the fingerprint of a manifest's files, computed again from their hashes */
export async function fingerprintOf(files, subtle = globalThis.crypto.subtle) {
	return hex(await subtle.digest('SHA-256', new TextEncoder().encode(sha256sumLines(files))));
}

export const toBase64Url = (bytes) =>
	btoa(String.fromCharCode(...new Uint8Array(bytes)))
		.replaceAll('+', '-')
		.replaceAll('/', '_')
		.replace(/=+$/, '');

export const fromBase64Url = (text) =>
	Uint8Array.from(atob(text.replaceAll('-', '+').replaceAll('_', '/')), (char) =>
		char.charCodeAt(0)
	);

/** a key's id: the first 16 hex digits of the SHA-256 of its 32 bytes */
export async function keyIdOf(publicKey, subtle = globalThis.crypto.subtle) {
	return hex(await subtle.digest('SHA-256', fromBase64Url(publicKey))).slice(0, 16);
}

/**
 * Whether `signature` is a release's signature by one of `keys`.
 *
 * @param {{ version: string, commit: string, fingerprint: string, key: string, signature: string }} signature
 *   key: the id of the key that signed; signature: Ed25519, base64url
 * @param {{ id: string, publicKey: string }[]} keys the keys a release may be signed with
 * @returns {Promise<{ id: string, publicKey: string, name?: string } | undefined>} the key that signed it
 */
export async function signedBy(signature, keys, subtle = globalThis.crypto.subtle) {
	const key = keys.find(({ id }) => id === signature?.key);
	if (!key || (await keyIdOf(key.publicKey, subtle)) !== key.id) return undefined;
	let message;
	try {
		message = new TextEncoder().encode(releaseMessage(signature));
	} catch {
		return undefined;
	}
	try {
		const publicKey = await subtle.importKey(
			'raw',
			fromBase64Url(key.publicKey),
			{ name: 'Ed25519' },
			false,
			['verify']
		);
		const valid = await subtle.verify(
			{ name: 'Ed25519' },
			publicKey,
			fromBase64Url(signature.signature),
			message
		);
		return valid ? key : undefined;
	} catch {
		return undefined;
	}
}
