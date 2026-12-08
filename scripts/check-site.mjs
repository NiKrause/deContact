/**
 * Does the site serve exactly what the repository builds? (.github/workflows/check-site.yml,
 * docs/verify-a-build.md)
 *
 *   node scripts/check-site.mjs [<url>] [--wait <minutes>]
 *
 * 1. the site's build manifest, and its fingerprint computed again from its files;
 * 2. the commit it names is one of main's;
 * 3. that commit, built afresh as GitHub Actions builds it, gives the same fingerprint;
 * 4. every file the site serves is the one of that build;
 * 5. the release's signature (src/lib/release/keys.js of this checkout), if it is signed.
 *
 * A deploy under way, or a CDN that still serves a page of the last one, can make files
 * differ for some minutes: --wait checks once more after that many minutes (a new build
 * manifest by then: all of it again). Exits with 1 when anything does not hold, but a release
 * that is not signed: that is said, not failed. Writes what it found to the job's summary on
 * GitHub Actions.
 */
import { appendFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { RELEASE_KEYS } from '../src/lib/release/keys.js';
import { fingerprintOf } from '../src/lib/release/release.js';
import { MANIFEST, compare, manifestOf, stampOf } from './build-manifest.mjs';
import { DEFAULT_SITE, buildCommit, git, signatureOf } from './release-common.mjs';

const { values, positionals } = parseArgs({
	allowPositionals: true,
	options: { wait: { type: 'string', default: '0' } }
});
const site = (positionals[0] ?? DEFAULT_SITE).replace(/\/?$/, '/');
const waitMinutes = Number(values.wait) || 0;

const report = [];
const say = (line) => {
	console.log(line);
	report.push(line);
};
function finish(ok) {
	say(ok ? `**The site serves what the repository builds.**` : `**NOT THE SAME.**`);
	if (process.env.GITHUB_STEP_SUMMARY)
		appendFileSync(
			process.env.GITHUB_STEP_SUMMARY,
			`## ${site}\n\n${report.map((line) => `- ${line}`).join('\n')}\n`
		);
	process.exit(ok ? 0 : 1);
}

const publishedManifest = () =>
	fetch(new URL(`${MANIFEST}?fresh=${Date.now()}`, site), { cache: 'no-store' })
		.then((response) => (response.ok ? response.json() : undefined))
		.catch(() => undefined);

try {
	git('fetch', '--quiet', 'origin', 'main');
} catch (error) {
	say(`could not fetch main: ${error.message.split('\n')[0]}`);
	finish(false);
}

let built;
let ok = false;
try {
	for (let attempt = 1; attempt <= (waitMinutes > 0 ? 2 : 1) && !ok; attempt++) {
		if (attempt > 1) {
			say(`checking once more in ${waitMinutes} minutes`);
			await new Promise((resolve) => setTimeout(resolve, waitMinutes * 60_000));
		}

		// 1. what the site says it serves
		const manifest = await publishedManifest();
		if (!manifest?.files) {
			say(`${site} serves no ${MANIFEST}`);
			continue;
		}
		say(
			`serves ${manifest.version}, commit \`${manifest.commit}\`, fingerprint \`${manifest.fingerprint}\``
		);
		if ((await fingerprintOf(manifest.files)) !== manifest.fingerprint) {
			say(`the fingerprint in ${MANIFEST} is not the one of its files`);
			continue;
		}

		// 2. a commit of main
		if (!/^[0-9a-f]{40}$/.test(manifest.commit ?? '')) {
			say(`${MANIFEST} names no whole commit id`);
			continue;
		}
		try {
			git('merge-base', '--is-ancestor', manifest.commit, 'origin/main');
		} catch {
			say(`\`${manifest.commit}\` is not a commit of main`);
			continue;
		}

		// 3. built afresh here
		if (built?.commit !== manifest.commit) {
			built?.remove();
			built = {
				commit: manifest.commit,
				...(await buildCommit(manifest.commit, {
					basePath: new URL(site).pathname.replace(/\/$/, '')
				}))
			};
			built.manifest = manifestOf(built.build, stampOf(built.build));
		}
		const ours = built.manifest;
		if (ours.fingerprint !== manifest.fingerprint) {
			say(
				`built here: ${ours.version}, fingerprint \`${ours.fingerprint}\`: not the one the site names`
			);
			continue;
		}
		say(`built here from that commit: the same fingerprint`);

		// 4. every file as it is served
		const { differing, missing } = await compare(ours, site, { fresh: true });
		for (const file of differing) say(`differs: \`${file}\``);
		for (const file of missing) say(`not served: \`${file}\``);
		if (differing.length || missing.length) continue;
		say(`every one of the ${ours.files.length} files served is the one built here`);

		// 5. the signature, where there is one
		const signature = await signatureOf(manifest, RELEASE_KEYS);
		if (signature.state === 'signed')
			say(`signed by ${signature.key.name} (key \`${signature.key.id}\`)`);
		else if (signature.state === 'unsigned') say(`not signed (${signature.reason})`);
		else {
			say(`the signature does not hold: ${signature.reason}`);
			continue;
		}
		ok = true;
	}
} catch (error) {
	say(`the check broke off: ${error.message}`);
} finally {
	built?.remove();
}
finish(ok);
