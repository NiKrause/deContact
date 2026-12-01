#!/usr/bin/env node
// Whether IPFS gateways serve a preview completely (.github/workflows/aleph-preview.yml):
// every file of the build, fetched from each gateway under the preview's CID and compared
// byte for byte (SHA-256) with the file the build made. Writes a table to the run's summary.
//
// A gateway may need a while to find new content on the network: each gateway is asked again
// until it serves everything or the time is up.
//
//   node scripts/check-preview.mjs <cid v1> <build directory>
//
// Public gateways answer requests from GitHub's runners with HTTP 429 (too many requests),
// from the first one on: such a gateway is reported as rate limited, which says nothing about
// the preview. Exits with 1 when a gateway serves a file that differs or is not there (404),
// or when no gateway serves the whole build.
import { createHash } from 'node:crypto';
import { appendFileSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const [cid, directory] = process.argv.slice(2);
if (!cid || !directory) {
	console.error('usage: check-preview.mjs <cid v1> <build directory>');
	process.exit(2);
}

/** the gateways asked: a subdomain gateway gives the CID an origin of its own, a path gateway does not */
const GATEWAYS = [
	{ name: 'dweb.link', kind: 'subdomain', url: (path) => `https://${cid}.ipfs.dweb.link/${path}` },
	{ name: 'w3s.link', kind: 'subdomain', url: (path) => `https://${cid}.ipfs.w3s.link/${path}` },
	{ name: 'ipfs.io', kind: 'path', url: (path) => `https://ipfs.io/ipfs/${cid}/${path}` },
	{
		name: 'ipfs-2.aleph.im',
		kind: 'path',
		url: (path) => `https://ipfs-2.aleph.im/ipfs/${cid}/${path}`
	},
	{
		name: 'ipfs.aleph.cloud',
		kind: 'path',
		url: (path) => `https://ipfs.aleph.cloud/ipfs/${cid}/${path}`
	}
];
/** how long a gateway may take to serve everything, and how long one file */
const WITHIN_MS = 6 * 60 * 1000;
const FILE_TIMEOUT_MS = 60 * 1000;
const PARALLEL = 4;

/** every file of the build, by its path below the directory */
function filesIn(dir) {
	const out = [];
	for (const name of readdirSync(dir)) {
		const path = join(dir, name);
		if (statSync(path).isDirectory()) out.push(...filesIn(path));
		else out.push(path);
	}
	return out;
}
const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');
const files = filesIn(directory).map((path) => ({
	path: relative(directory, path).split('\\').join('/'),
	hash: sha256(readFileSync(path))
}));
const encode = (path) => path.split('/').map(encodeURIComponent).join('/');

/** one file from one gateway: 'ok', or what went wrong */
async function check(gateway, file) {
	try {
		const response = await fetch(gateway.url(encode(file.path)), {
			signal: AbortSignal.timeout(FILE_TIMEOUT_MS),
			redirect: 'follow'
		});
		if (!response.ok) return `HTTP ${response.status}`;
		const bytes = new Uint8Array(await response.arrayBuffer());
		return sha256(bytes) === file.hash ? 'ok' : `other bytes (${bytes.length} B)`;
	} catch (error) {
		return error?.name === 'TimeoutError'
			? 'timeout'
			: String(error?.cause?.code ?? error?.message ?? error);
	}
}

/** the files a gateway does not serve yet, asked again until none is left or the time is up */
async function checkGateway(gateway) {
	const started = Date.now();
	let missing = files;
	let problems = new Map();
	for (let round = 1; missing.length > 0 && Date.now() - started < WITHIN_MS; round++) {
		problems = new Map();
		const queue = [...missing];
		await Promise.all(
			Array.from({ length: PARALLEL }, async () => {
				for (let file = queue.shift(); file; file = queue.shift()) {
					const result = await check(gateway, file);
					if (result !== 'ok') problems.set(file.path, result);
				}
			})
		);
		missing = missing.filter((file) => problems.has(file.path));
		console.log(
			`${gateway.name}, round ${round}: ${files.length - missing.length} of ${files.length} files`
		);
		if (missing.length > 0) await new Promise((resolve) => setTimeout(resolve, 30_000));
	}
	return {
		...gateway,
		served: files.length - missing.length,
		problems,
		seconds: Math.round((Date.now() - started) / 1000)
	};
}

const results = await Promise.all(GATEWAYS.map(checkGateway));
const lines = [
	`### Does a gateway serve the whole preview?`,
	'',
	`${files.length} files in the build, each compared byte for byte.`,
	'',
	'| Gateway | Kind | Files served | Took | First missing |',
	'|---|---|---|---|---|'
];
/** a gateway that only answered with HTTP 429: it said nothing about the preview */
const rateLimited = (result) =>
	result.served < files.length &&
	[...result.problems.values()].every((problem) => problem === 'HTTP 429');
/** a file a gateway served with other bytes, or said is not there */
const wrong = (problem) => problem === 'HTTP 404' || problem.startsWith('other bytes');
for (const result of results) {
	const [first] = result.problems.entries();
	const state =
		result.served === files.length
			? `**all ${files.length}**`
			: rateLimited(result)
				? 'rate limited (HTTP 429): says nothing'
				: `${result.served} of ${files.length}`;
	lines.push(
		`| ${result.name} | ${result.kind} | ${state} | ${result.seconds} s | ${first ? `\`${first[0]}\`: ${first[1]}` : ''} |`
	);
}
lines.push(
	'',
	'Only a subdomain gateway gives the preview an origin of its own: on a path gateway every CID shares one origin, with its passkeys and storage.'
);
const summary = lines.join('\n');
console.log(summary);
if (process.env.GITHUB_STEP_SUMMARY)
	appendFileSync(process.env.GITHUB_STEP_SUMMARY, `\n${summary}\n`);
const failed =
	results.some((result) => [...result.problems.values()].some(wrong)) ||
	!results.some((result) => result.served === files.length);
process.exit(failed ? 1 : 0);
