import { describe, expect, it } from 'vitest';
import {
	fingerprintOf,
	fromBase64Url,
	keyIdOf,
	releaseMessage,
	sha256sumLines,
	signedBy,
	toBase64Url
} from './release.js';
import { RELEASE_KEYS } from './keys.js';

// WebCrypto, as the browser has it: the tests run with the browser's stand-ins for node:crypto
const { subtle } = globalThis.crypto;

async function newKey(name = 'a signer') {
	const { publicKey, privateKey } = await subtle.generateKey({ name: 'Ed25519' }, true, [
		'sign',
		'verify'
	]);
	const raw = toBase64Url(await subtle.exportKey('raw', publicKey));
	return { entry: { id: await keyIdOf(raw), publicKey: raw, name }, privateKey };
}

const files = [
	{ file: './index.html', sha256: 'a'.repeat(64) },
	{ file: './_app/version.json', sha256: 'b'.repeat(64) }
];

async function signed(key, release = {}) {
	const fields = {
		version: '0.7.130',
		commit: 'c'.repeat(40),
		fingerprint: await fingerprintOf(files),
		...release
	};
	const signature = await subtle.sign(
		{ name: 'Ed25519' },
		key.privateKey,
		new TextEncoder().encode(releaseMessage(fields))
	);
	return { ...fields, key: key.entry.id, signature: toBase64Url(signature) };
}

describe('a signed release', () => {
	it('is checked against the keys it may be signed with', async () => {
		const key = await newKey();
		expect(await signedBy(await signed(key), [key.entry])).toEqual(key.entry);
	});

	it('names what it vouches for and nothing else', () => {
		expect(
			releaseMessage({ version: '1.2.3', commit: '0'.repeat(40), fingerprint: 'f'.repeat(64) })
		).toBe(
			`deContact release\nversion 1.2.3\ncommit ${'0'.repeat(40)}\nfingerprint ${'f'.repeat(64)}\n`
		);
		expect(() =>
			releaseMessage({ version: '1.2.3', commit: 'abc', fingerprint: 'f'.repeat(64) })
		).toThrow();
	});

	it('does not hold for another build, version or commit', async () => {
		const key = await newKey();
		const release = await signed(key);
		for (const changed of [
			{ fingerprint: '0'.repeat(64) },
			{ version: '0.7.131' },
			{ commit: 'd'.repeat(40) }
		])
			expect(await signedBy({ ...release, ...changed }, [key.entry])).toBeUndefined();
	});

	it('does not hold with a key that is not on the list', async () => {
		const key = await newKey();
		const other = await newKey('somebody else');
		expect(await signedBy(await signed(key), [other.entry])).toBeUndefined();
		// a list entry whose id is not its key's
		expect(
			await signedBy(await signed(key), [{ ...other.entry, id: key.entry.id }])
		).toBeUndefined();
	});

	it('does not hold when the signature is not a signature', async () => {
		const key = await newKey();
		const release = await signed(key);
		for (const signature of ['', 'AAAA', undefined])
			expect(await signedBy({ ...release, signature }, [key.entry])).toBeUndefined();
		expect(await signedBy(undefined, [key.entry])).toBeUndefined();
	});

	it("has the fingerprint `sha256sum` gives for its files' lines", async () => {
		expect(sha256sumLines(files)).toBe(
			`${'a'.repeat(64)}  ./index.html\n${'b'.repeat(64)}  ./_app/version.json\n`
		);
		expect(await fingerprintOf([])).toBe(
			'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'
		);
	});

	it('round-trips base64url', () => {
		const bytes = Uint8Array.from({ length: 33 }, (_, index) => index * 7);
		expect(fromBase64Url(toBase64Url(bytes))).toEqual(bytes);
	});
});

describe('the keys releases may be signed with', () => {
	it('each have the id of their key', async () => {
		for (const key of RELEASE_KEYS) {
			expect(await keyIdOf(key.publicKey)).toBe(key.id);
			expect(fromBase64Url(key.publicKey)).toHaveLength(32);
		}
	});
});
