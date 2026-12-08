/**
 * What a build of the app is, byte for byte (docs/verify-a-build.md).
 *
 *   node scripts/build-manifest.mjs build
 *     writes build/build-manifest.json: the version, the commit, and every file with its
 *     SHA-256; prints the build's fingerprint
 *
 *   node scripts/build-manifest.mjs build --compare https://nikrause.github.io/deContact/
 *     fetches every file of the local build from that address and says which differ
 *
 * The fingerprint is the SHA-256 of what `sha256sum` prints for the build's files in byte
 * order, so it can be checked without this script:
 *
 *   cd build && LC_ALL=C find . -type f ! -name build-manifest.json -print0 | sort -z | xargs -0 sha256sum | sha256sum
 */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { sha256sumLines } from '../src/lib/release/release.js';

export const MANIFEST = 'build-manifest.json';

const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');

/** the build's files, as `./path` in byte order, without the manifest */
export function filesOf(directory) {
	const found = [];
	const walk = (relative) => {
		for (const entry of readdirSync(path.join(directory, relative), { withFileTypes: true })) {
			const file = relative ? `${relative}/${entry.name}` : entry.name;
			if (entry.isDirectory()) walk(file);
			else if (file !== MANIFEST) found.push(`./${file}`);
		}
	};
	walk('');
	return found.sort((a, b) => Buffer.compare(Buffer.from(a), Buffer.from(b)));
}

/** the SHA-256 of `sha256sum`'s lines for the files: the fingerprint */
export function fingerprintOf(entries) {
	return sha256(sha256sumLines(entries));
}

/** the manifest of the build in `directory` */
export function manifestOf(directory, { version, commit } = {}) {
	const files = filesOf(directory).map((file) => {
		const bytes = readFileSync(path.join(directory, file));
		return { file, sha256: sha256(bytes), size: bytes.length };
	});
	return { version, commit, fingerprint: fingerprintOf(files), files };
}

/**
 * What the build says about itself: SvelteKit's version file holds `<version>+<commit>`, the
 * commit's first 12 digits. The whole commit id where it is at hand: the commit GitHub
 * Actions builds, or the commit checked out where the build was made.
 */
export function stampOf(directory) {
	let name = '';
	try {
		name =
			JSON.parse(readFileSync(path.join(directory, '_app', 'version.json'), 'utf8')).version ?? '';
	} catch {
		// a build without SvelteKit's version file
	}
	const [version, short = process.env.VITE_COMMIT] = name.split('+');
	const head = () => {
		try {
			return execFileSync('git', ['rev-parse', 'HEAD'], {
				cwd: directory,
				encoding: 'utf8',
				stdio: ['ignore', 'pipe', 'ignore']
			}).trim();
		} catch {
			return undefined;
		}
	};
	const full =
		short && [process.env.GITHUB_SHA, head()].find((commit) => commit?.startsWith(short));
	return { version, commit: full || short };
}

/**
 * Every file of `manifest` fetched below `base`, and compared.
 * @param {{ fetch?: typeof fetch, fresh?: boolean }} [options] fresh: past a CDN's cache, with a
 *   query of its own on every address
 */
export async function compare(manifest, base, { fetch: get = fetch, fresh = false } = {}) {
	const differing = [];
	const missing = [];
	const query = fresh ? `?fresh=${Date.now()}` : '';
	for (const { file, sha256: hash } of manifest.files) {
		const response = await get(new URL(`${file.slice(2)}${query}`, base), { cache: 'no-store' });
		if (!response.ok) {
			missing.push(`${file} (${response.status})`);
			continue;
		}
		const served = sha256(Buffer.from(await response.arrayBuffer()));
		if (served !== hash) differing.push(file);
	}
	return { differing, missing };
}

async function main() {
	const { values, positionals } = parseArgs({
		allowPositionals: true,
		options: { compare: { type: 'string' } }
	});
	const directory = path.resolve(positionals[0] ?? 'build');
	const manifest = manifestOf(directory, stampOf(directory));
	if (values.compare) {
		const base = values.compare.endsWith('/') ? values.compare : `${values.compare}/`;
		console.log(`built here: ${manifest.files.length} files, fingerprint ${manifest.fingerprint}`);
		const published = await fetch(new URL(MANIFEST, base))
			.then((response) => (response.ok ? response.json() : undefined))
			.catch(() => undefined);
		if (published)
			console.log(
				`${base} says of itself: ${published.version} (${published.commit}), fingerprint ${published.fingerprint}`
			);
		const { differing, missing } = await compare(manifest, base);
		for (const file of differing) console.log(`differs: ${file}`);
		for (const file of missing) console.log(`not served: ${file}`);
		const same = differing.length === 0 && missing.length === 0;
		console.log(
			same
				? `the same: every file ${base} serves is the one built here`
				: `not the same: ${differing.length} differ, ${missing.length} not served`
		);
		process.exit(same ? 0 : 1);
	}
	writeFileSync(path.join(directory, MANIFEST), `${JSON.stringify(manifest, null, '\t')}\n`);
	console.log(
		`${manifest.version ?? 'a build'} (${manifest.commit ?? 'no commit'}): ${manifest.files.length} files, fingerprint ${manifest.fingerprint}`
	);
}

if (import.meta.url === `file://${process.argv[1]}`) await main();
