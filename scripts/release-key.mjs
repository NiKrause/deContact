/**
 * A key pair to sign releases with (docs/sign-a-release.md).
 *
 *   pnpm release:key [--out <file>] [--name <whose>]
 *
 * The private key is written encrypted with a passphrase, to ~/.decontact/release-key.pem
 * unless --out names another file, and never into the repository. What is printed is the
 * public key's entry for src/lib/release/keys.js.
 */
import { generateKeyPairSync } from 'node:crypto';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { keyIdOf, toBase64Url } from '../src/lib/release/release.js';
import { DEFAULT_KEY_FILE, askPassphrase } from './release-common.mjs';

const { values } = parseArgs({
	options: { out: { type: 'string' }, name: { type: 'string' } }
});
const file = path.resolve(values.out ?? DEFAULT_KEY_FILE);
if (existsSync(file)) {
	console.error(`${file} exists already: name another file with --out`);
	process.exit(1);
}

const passphrase = await askPassphrase('A passphrase for the new key: ');
if (passphrase.length < 12) {
	console.error('a passphrase of at least 12 characters, please');
	process.exit(1);
}
if ((await askPassphrase('The same once more: ')) !== passphrase) {
	console.error('the two passphrases differ');
	process.exit(1);
}

const { publicKey, privateKey } = generateKeyPairSync('ed25519', {
	publicKeyEncoding: { type: 'spki', format: 'der' },
	privateKeyEncoding: { type: 'pkcs8', format: 'pem', cipher: 'aes-256-cbc', passphrase }
});
// an Ed25519 key in SPKI is 12 bytes of header, then its 32 bytes
const raw = toBase64Url(publicKey.subarray(publicKey.length - 32));
const id = await keyIdOf(raw);

mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 });
writeFileSync(file, privateKey, { mode: 0o600 });

const entry = {
	id,
	publicKey: raw,
	name: values.name ?? 'name whose key this is',
	since: new Date().toISOString().slice(0, 10)
};
console.log(`The private key is in ${file}, encrypted with the passphrase.
Keep a copy of the file and the passphrase where you would find them again: without a key of
src/lib/release/keys.js no release can be signed.

Add this entry to RELEASE_KEYS in src/lib/release/keys.js:

	${JSON.stringify(entry, null, '\t').replaceAll('\n', '\n\t')}
`);
