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
import { fingerprintOf, signedBy } from '../src/lib/release/release.js';
import { MANIFEST, compare } from './build-manifest.mjs';
import { DEFAULT_SITE, git, signatureInTag, tagOf } from './release-common.mjs';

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

const tag = tagOf(manifest.version);
try {
	git('fetch', '--quiet', '--no-tags', 'origin', 'tag', tag);
} catch {
	// no such tag on GitHub, or no network: what is here decides
}
const kept = signatureInTag(tag);
if (!kept) fail(`no signature: there is no tag ${tag}`);
const { signature, target } = kept;
const key = await signedBy(signature, RELEASE_KEYS);
if (!key) fail(`the signature in ${tag} is not one by a key of src/lib/release/keys.js`);
if (signature.commit !== target)
	fail(`${tag} points to ${target}, the signature names ${signature.commit}`);
if (signature.version !== manifest.version || !signature.commit.startsWith(manifest.commit ?? '-'))
	fail(
		`${tag} signs ${signature.version} (${signature.commit}), the site serves ${manifest.version} (${manifest.commit})`
	);
if (signature.fingerprint !== manifest.fingerprint)
	fail(
		`the site's fingerprint ${manifest.fingerprint} is not the signed one, ${signature.fingerprint}`
	);
console.log(`signed by ${key.name} (key ${key.id}): fingerprint ${signature.fingerprint}`);

const { differing, missing } = await compare(manifest, site);
for (const file of differing) console.log(`differs: ${file}`);
for (const file of missing) console.log(`not served: ${file}`);
if (differing.length || missing.length)
	fail(`${differing.length} files differ from the signed ones, ${missing.length} are not served`);
console.log(
	`VERIFIED: every one of the ${manifest.files.length} files ${site} serves is the one ${key.name} signed`
);
