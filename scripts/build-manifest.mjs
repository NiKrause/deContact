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
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';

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

/** `sha256sum`'s lines for the files, and the SHA-256 of all of them: the fingerprint */
export function fingerprintOf(entries) {
	const lines = entries.map(({ file, sha256: hash }) => `${hash}  ${file}\n`).join('');
	return sha256(lines);
}

/** the manifest of the build in `directory` */
export function manifestOf(directory, { version, commit } = {}) {
	const files = filesOf(directory).map((file) => {
		const bytes = readFileSync(path.join(directory, file));
		return { file, sha256: sha256(bytes), size: bytes.length };
	});
	return { version, commit, fingerprint: fingerprintOf(files), files };
}

/** what the build says about itself: SvelteKit's version file holds `<version>+<commit>` */
function stampOf(directory) {
	let name = '';
	try {
		name =
			JSON.parse(readFileSync(path.join(directory, '_app', 'version.json'), 'utf8')).version ?? '';
	} catch {
		// a build without SvelteKit's version file
	}
	const [version, commit] = name.split('+');
	return { version, commit: commit ?? process.env.VITE_COMMIT };
}

/** every file of `manifest` fetched below `base`, and compared */
export async function compare(manifest, base, { fetch: get = fetch } = {}) {
	const differing = [];
	const missing = [];
	for (const { file, sha256: hash } of manifest.files) {
		const response = await get(new URL(file.slice(2), base));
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
