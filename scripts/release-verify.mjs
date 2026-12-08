/**
 * Check that a site serves a signed release (docs/verify-a-build.md).
 *
 *   pnpm release:verify [<url>]
 *
 * Fetches the site's build manifest, the release's signature from its tag on GitHub, checks
 * the signature against the keys in src/lib/release/keys.js of this checkout, and every file
 * the site serves against the signed manifest. Exits with 1 unless all of it holds.
 */
import { parseArgs } from 'node:util';
import { RELEASE_KEYS } from '../src/lib/release/keys.js';
import { fingerprintOf } from '../src/lib/release/release.js';
import { MANIFEST, compare } from './build-manifest.mjs';
import { DEFAULT_SITE, signatureOf } from './release-common.mjs';

const { positionals } = parseArgs({ allowPositionals: true });
const site = (positionals[0] ?? DEFAULT_SITE).replace(/\/?$/, '/');
const fail = (message) => {
	console.log(`NOT VERIFIED: ${message}`);
	process.exit(1);
};

const manifest = await fetch(new URL(MANIFEST, site), { cache: 'no-store' })
	.then((response) => (response.ok ? response.json() : undefined))
	.catch(() => undefined);
if (!manifest?.files) fail(`${site} serves no ${MANIFEST}`);
console.log(`${site} serves ${manifest.version} (${manifest.commit})`);
if ((await fingerprintOf(manifest.files)) !== manifest.fingerprint)
	fail(`the fingerprint in ${MANIFEST} is not the one of its files`);

const signature = await signatureOf(manifest, RELEASE_KEYS);
if (signature.state !== 'signed') fail(`not signed: ${signature.reason}`);
const { key } = signature;
console.log(`signed by ${key.name} (key ${key.id}): fingerprint ${manifest.fingerprint}`);

const { differing, missing } = await compare(manifest, site);
for (const file of differing) console.log(`differs: ${file}`);
for (const file of missing) console.log(`not served: ${file}`);
if (differing.length || missing.length)
	fail(`${differing.length} files differ from the signed ones, ${missing.length} are not served`);
console.log(
	`VERIFIED: every one of the ${manifest.files.length} files ${site} serves is the one ${key.name} signed`
);
