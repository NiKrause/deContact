// Before anything is published: may the deploy key link the instance's domain on Aleph?
// Aleph's gateway serves a custom domain only for the account its `_control.<domain>` TXT
// record names. A link posted by another account is stored all the same, under that account,
// and the gateway answers with its default certificate and a 404: the deploy runs to its end
// and only the last check fails, without saying why.
//
//   ALEPH_PRIVATE_KEY=0x… node scripts/check-aleph-control.mjs kontakt.nicokrause.com
//
// Prints the deploy key's address, never the key.
import { secp256k1 } from '@noble/curves/secp256k1.js';

// the real node:module and node:dns, also where vitest polyfills them away
const { createRequire } = globalThis.process.getBuiltinModule('node:module');
const { resolveTxt } = globalThis.process.getBuiltinModule('node:dns').promises;

// @noble/hashes comes with @noble/curves, not as a dependency of its own
const fromCurves = createRequire(createRequire(import.meta.url).resolve('@noble/curves/secp256k1.js'));
const { keccak_256 } = await import(fromCurves.resolve('@noble/hashes/sha3.js'));

/** the Ethereum address of a private key in hex (0x optional), lower case */
export function addressOf(privateKey) {
	const hex = String(privateKey).trim().replace(/^0x/i, '');
	if (!/^[0-9a-fA-F]{64}$/.test(hex)) throw new Error('ALEPH_PRIVATE_KEY is no 32-byte hex key');
	const key = Uint8Array.from(hex.match(/../g), (byte) => parseInt(byte, 16));
	const publicKey = secp256k1.getPublicKey(key, false).slice(1);
	const hash = keccak_256(publicKey).slice(-20);
	return `0x${Array.from(hash, (byte) => byte.toString(16).padStart(2, '0')).join('')}`;
}

/** what keeps `address` from linking `domain`, given the TXT records of _control.<domain>, or null */
export function problemWithControl(domain, address, records) {
	const named = records.map((parts) => parts.join('').trim().replace(/^"|"$/g, ''));
	if (!named.length) return `_control.${domain} has no TXT record: set it to ${address}`;
	if (named.some((value) => value.toLowerCase() === address.toLowerCase())) return null;
	return (
		`_control.${domain} names ${named.join(', ')}, but ALEPH_PRIVATE_KEY is the key of ${address}. ` +
		`Aleph would store the link under ${address} and not serve the domain: set the TXT record to ${address}, ` +
		`or ALEPH_PRIVATE_KEY to the key of ${named[0]}.`
	);
}

if (process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href) {
	const domain = process.argv[2];
	if (!domain) {
		console.error('usage: node scripts/check-aleph-control.mjs <domain>');
		process.exit(2);
	}
	const address = addressOf(process.env.ALEPH_PRIVATE_KEY ?? '');
	let records = [];
	try {
		records = await resolveTxt(`_control.${domain}`);
	} catch (error) {
		if (!['ENOTFOUND', 'ENODATA'].includes(error.code)) throw error;
	}
	const problem = problemWithControl(domain, address, records);
	if (problem) {
		console.error(`::error::${problem}`);
		process.exit(1);
	}
	console.log(`_control.${domain} names the deploy key's account ${address}.`);
}
