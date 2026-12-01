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
// Exits with 1 when no subdomain gateway (an origin of its own, where the app runs) serves
// the whole build.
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
const WITHIN_MS = 12 * 60 * 1000;
const FILE_TIMEOUT_MS = 60 * 1000;
const PARALLEL = 8;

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
for (const result of results) {
	const [first] = result.problems.entries();
	const state =
		result.served === files.length
			? `**all ${files.length}**`
			: `${result.served} of ${files.length}`;
	lines.push(
		`| ${result.name} | ${result.kind} | ${state} | ${result.seconds} s | ${first ? `\`${first[0]}\`: ${first[1]}` : ''} |`
	);
}
lines.push(
	'',
	'The app runs on a subdomain gateway only: a path gateway shares one origin among every CID on it.'
);
const summary = lines.join('\n');
console.log(summary);
if (process.env.GITHUB_STEP_SUMMARY)
	appendFileSync(process.env.GITHUB_STEP_SUMMARY, `\n${summary}\n`);
process.exit(
	results.some((result) => result.kind === 'subdomain' && result.served === files.length) ? 0 : 1
);
