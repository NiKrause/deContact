#!/usr/bin/env node
/**
 * What each instance's domain serves, and what it was built from, written down where anybody
 * can read it.
 *
 * The CID of a deploy stood in the run's summary only, which GitHub keeps for a while and
 * nobody finds. The branch `published` keeps it: a page to read (README.md) and the same as
 * data (published.json). With it somebody can compare what a domain serves with what GitHub
 * built (docs/verify.md). As Le-Space/simple-todo does for its chapters
 * (.github/published.mjs there).
 *
 *   node scripts/published.mjs record <file>
 *       aleph.yml, per instance: what was just published, from the environment
 *       (APP, DOMAIN, CID, COMMIT, RUN_URL).
 *   node scripts/published.mjs merge <folder of records> <checkout of the branch>
 *       aleph.yml, once per run: the records go into the branch's two files.
 */
// the real node:fs, node:path and node:url, also where vitest polyfills them away
const { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } =
	globalThis.process.getBuiltinModule('node:fs');
const { dirname, join } = globalThis.process.getBuiltinModule('node:path');
const { pathToFileURL } = globalThis.process.getBuiltinModule('node:url');

// a fork writes its own list, for the instance it serves
const REPO = `https://github.com/${process.env.GITHUB_REPOSITORY || 'NiKrause/deContact'}`;

/**
 * @typedef {{ app: string, domain: string, cid: string, commit: string, run: string, at: string }} Published
 */

const SHAPES = {
	app: /^[a-z0-9-]+$/,
	domain: /^[a-z0-9.-]+$/,
	// CIDv1, base32: what the domain's DNSLink names, so the two can be compared by eye.
	cid: /^baf[a-z2-7]{50,}$/,
	commit: /^[0-9a-f]{40}$/,
	run: /^https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/actions\/runs\/\d+$/,
	at: /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/
};

/**
 * One deploy, checked: it ends up in a table people rely on, and in markdown.
 *
 * @param {Record<string, unknown>} entry
 * @returns {Published}
 */
export function checked(entry) {
	for (const [key, shape] of Object.entries(SHAPES)) {
		const value = entry[key];
		if (typeof value !== 'string' || !shape.test(value)) {
			throw new Error(`${key} is not what a deploy says: ${JSON.stringify(value)}`);
		}
	}
	const { app, domain, cid, commit, run, at } = /** @type {Published} */ (entry);
	return { app, domain, cid, commit, run, at };
}

/**
 * The deploys known so far with new ones added, newest first. An
 * instance deployed again with the same files from the same commit is no news.
 *
 * @param {Published[]} known
 * @param {Published[]} added
 */
export function merged(known, added) {
	const all = [...known];
	for (const entry of [...added].sort((a, b) => a.at.localeCompare(b.at))) {
		const last = all.find(({ app }) => app === entry.app);
		if (last && last.cid === entry.cid && last.commit === entry.commit) continue;
		all.unshift(entry);
	}
	return all.sort((a, b) => b.at.localeCompare(a.at));
}

/** @param {Published} entry */
const row = ({ app, domain, cid, commit, run, at }) =>
	`| \`${app}\` | [${domain}](https://${domain}) | \`${cid}\` | [${commit.slice(0, 7)}](${REPO}/commit/${commit}) | [${at.slice(0, 16).replace('T', ' ')}](${run}) | [ask](https://dns.google/query?name=_dnslink.${domain}&type=TXT) |`;

/**
 * The page.
 *
 * @param {Published[]} all newest first
 */
export function page(all) {
	const apps = [...new Set(all.map(({ app }) => app))].sort();
	const now = apps.map((name) => /** @type {Published} */ (all.find(({ app }) => app === name)));
	const before = all.filter((entry) => !now.includes(entry));
	const head = [
		'| Instance | Domain | CID | Built from | Published (UTC) | What the domain points at |',
		'|---|---|---|---|---|---|'
	];
	return [
		'# What the instances’ domains serve',
		'',
		'Written by the deploy itself (`.github/workflows/aleph.yml`) after each instance it publishes. The CID is a fingerprint of all files of the app: the one here and the one its domain points at must be the same.',
		'',
		`How to check it, also without believing the domain: [docs/verify.md](${REPO}/blob/main/docs/verify.md) ([Deutsch](${REPO}/blob/main/docs/verify.de.md)).`,
		'',
		'## Now',
		'',
		...head,
		...now.map(row),
		'',
		...(before.length ? ['## Before', '', ...head, ...before.map(row), ''] : [])
	].join('\n');
}

/** @param {string} file */
function record(file) {
	const { APP, DOMAIN, CID, COMMIT, RUN_URL } = process.env;
	const entry = checked({
		app: APP,
		domain: DOMAIN,
		cid: CID,
		commit: COMMIT,
		run: RUN_URL,
		at: new Date().toISOString().replace(/\.\d+Z$/, 'Z')
	});
	mkdirSync(dirname(file), { recursive: true });
	writeFileSync(file, `${JSON.stringify(entry)}\n`);
	console.log(`${entry.domain} serves ${entry.cid}`);
}

/**
 * @param {string} records
 * @param {string} branch
 */
function merge(records, branch) {
	const added = existsSync(records)
		? readdirSync(records)
				.filter((name) => name.endsWith('.json'))
				.map((name) => checked(JSON.parse(readFileSync(join(records, name), 'utf8'))))
		: [];
	const data = join(branch, 'published.json');
	const known = existsSync(data) ? JSON.parse(readFileSync(data, 'utf8')).map(checked) : [];
	const all = merged(known, added);
	if (all.length === 0) return console.log('Nothing was published.');
	writeFileSync(data, `${JSON.stringify(all, null, '\t')}\n`);
	writeFileSync(join(branch, 'README.md'), page(all));
	console.log(`${added.length} deploy(s) of this run, ${all.length} in all`);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
	const [mode, first, second] = process.argv.slice(2);
	if (mode === 'record' && first) record(first);
	else if (mode === 'merge' && first && second) merge(first, second);
	else throw new Error('published.mjs record <file> | merge <records> <branch>');
}
