/**
 * Sign a release on your own computer (docs/sign-a-release.md).
 *
 *   pnpm release:sign [<commit>] [--key <file>] [--site <url>] [--anyway]
 *
 * Builds the commit (main as GitHub has it, unless another is named) in a checkout of its own,
 * as GitHub Actions builds it, and compares the build with what the site serves when it
 * serves that commit: it signs only a build that is byte for byte the published one (or, with
 * --anyway, one the site does not serve yet). The signature goes into the annotated tag
 * `release/<version>` on the commit; push it with `git push origin release/<version>`.
 */
import { execFileSync } from 'node:child_process';
import { createPrivateKey, createPublicKey, sign } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { keyIdOf, releaseMessage, signedBy, toBase64Url } from '../src/lib/release/release.js';
import { MANIFEST, compare, manifestOf, stampOf } from './build-manifest.mjs';
import { DEFAULT_KEY_FILE, DEFAULT_SITE, askPassphrase, git, tagOf } from './release-common.mjs';

const { values, positionals } = parseArgs({
	allowPositionals: true,
	options: {
		key: { type: 'string' },
		site: { type: 'string' },
		anyway: { type: 'boolean' }
	}
});
const site = (values.site ?? DEFAULT_SITE).replace(/\/?$/, '/');
const fail = (message) => {
	console.error(message);
	process.exit(1);
};

// the key first, so that a wrong passphrase shows before the build
const keyFile = path.resolve(values.key ?? DEFAULT_KEY_FILE);
let privateKey;
try {
	privateKey = createPrivateKey({
		key: readFileSync(keyFile),
		passphrase: await askPassphrase(`Passphrase of ${keyFile}: `)
	});
} catch (error) {
	fail(`cannot open the key in ${keyFile}: ${error.message}`);
}
const spki = createPublicKey(privateKey).export({ type: 'spki', format: 'der' });
const publicKey = toBase64Url(spki.subarray(spki.length - 32));
const keyId = await keyIdOf(publicKey);

// the commit, as GitHub has it
try {
	git('fetch', '--quiet', '--tags', 'origin', 'main');
} catch (error) {
	console.warn(`could not fetch from origin (${error.message.split('\n')[0]}): using what is here`);
}
const commit = git('rev-parse', `${positionals[0] ?? 'origin/main'}^{commit}`);

const checkout = mkdtempSync(path.join(tmpdir(), `decontact-release-${commit.slice(0, 12)}-`));
/** stops signing: the checkout is removed all the same */
const refuse = (message) => {
	throw new Error(message);
};
const run = (command, args, env = process.env) =>
	execFileSync(command, args, { cwd: checkout, stdio: 'inherit', env });
try {
	git('worktree', 'add', '--detach', checkout, commit);

	// the keys this commit trusts: the key must be one of them, or nobody can check the release
	const { RELEASE_KEYS } = await import(
		pathToFileURL(path.join(checkout, 'src', 'lib', 'release', 'keys.js')).href
	);
	const key = RELEASE_KEYS.find(({ id }) => id === keyId);
	if (!key)
		refuse(
			`the key ${keyId} is not in src/lib/release/keys.js of ${commit.slice(0, 12)}: add it (pnpm release:key prints the entry) and sign a commit that has it`
		);

	// built as GitHub Actions builds it (.github/workflows/main.yml, build-pages): nothing of
	// this shell's settings that the build reads
	const env = Object.fromEntries(
		Object.entries(process.env).filter(
			([name]) => !name.startsWith('VITE_') && name !== 'GITHUB_SHA' && name !== 'BASE_PATH'
		)
	);
	run('pnpm', ['install', '--frozen-lockfile'], env);
	run('pnpm', ['run', 'build'], { ...env, BASE_PATH: '/deContact' });

	const build = path.join(checkout, 'build');
	const { version, commit: stamped } = stampOf(build);
	if (!version || !commit.startsWith(stamped ?? '-'))
		refuse(`the build names ${version}+${stamped}, not the commit ${commit}`);
	const manifest = manifestOf(build, { version, commit });
	console.log(
		`\nbuilt ${version} (${commit.slice(0, 12)}): ${manifest.files.length} files, fingerprint ${manifest.fingerprint}`
	);

	// what the site serves, if it is this commit
	const published = await fetch(new URL(MANIFEST, site))
		.then((response) => (response.ok ? response.json() : undefined))
		.catch(() => undefined);
	if (published && commit.startsWith(published.commit ?? '-')) {
		if (published.fingerprint === manifest.fingerprint) {
			const { differing, missing } = await compare(manifest, site);
			if (differing.length || missing.length)
				refuse(
					`${site} says it serves this build, but ${[...differing, ...missing].join(', ')} differ: not signed`
				);
			console.log(`${site} serves this very build, byte for byte`);
		} else {
			const { differing, missing } = await compare(manifest, site);
			for (const file of differing) console.log(`differs: ${file}`);
			for (const file of missing) console.log(`not served: ${file}`);
			refuse(
				`${site} serves ${published.version} of this commit with the fingerprint ${published.fingerprint}, not ${manifest.fingerprint}: not signed. See docs/sign-a-release.md, "When the builds differ"`
			);
		}
	} else if (!values.anyway) {
		refuse(
			`${site} serves ${published ? `${published.version} (${published.commit})` : 'no build manifest'}, not this commit: nothing to compare with. --anyway signs it all the same`
		);
	} else {
		console.log(`${site} does not serve this commit: signed without comparing (--anyway)`);
	}

	const signature = {
		version,
		commit,
		fingerprint: manifest.fingerprint,
		key: keyId,
		signature: toBase64Url(sign(null, Buffer.from(releaseMessage(manifest)), privateKey))
	};
	if (!(await signedBy(signature, RELEASE_KEYS))) refuse('the signature does not check out');

	const tag = tagOf(version);
	const message = path.join(checkout, '..', `${path.basename(checkout)}.tag`);
	writeFileSync(
		message,
		`deContact ${version}, signed by ${key.name}\n\n${JSON.stringify(signature, null, '\t')}\n`
	);
	try {
		git('tag', '--annotate', '--file', message, tag, commit);
	} catch (error) {
		refuse(`could not make the tag ${tag}: ${error.stderr?.toString().trim() || error.message}`);
	} finally {
		rmSync(message, { force: true });
	}
	console.log(`\nsigned: ${version} (${commit.slice(0, 12)}) with ${key.name}'s key ${keyId}, in the tag ${tag}.
Publish it with:

	git push origin ${tag}
`);
} catch (error) {
	console.error(error.message);
	process.exitCode = 1;
} finally {
	try {
		git('worktree', 'remove', '--force', checkout);
	} catch {
		rmSync(checkout, { recursive: true, force: true });
	}
}
