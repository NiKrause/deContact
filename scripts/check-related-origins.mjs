// The origins that may use an instance's passkeys (WebAuthn Related Origin Requests,
// docs/run-your-own-instance.md): `/.well-known/webauthn` of the passkey domain's own
// instance, which names them in `relatedOrigins`. As Belege checks its own (Le-Space/belege).
//
//   INSTANCE=p2p-kontakt node scripts/check-related-origins.mjs build build
//   INSTANCE=p2p-kontakt node scripts/check-related-origins.mjs served https://kontakt.nicokrause.com [tries]
//
// `build`: the file in the built site names exactly the instance's related origins (every
// origin listed may use the passkey that opens the address book), and an instance without
// any has no such file.
//
// `served`: fetched as a browser does before it lets another origin use the passkey: no
// credentials, no redirect, status 200, Content-Type application/json. Aleph's gateway gives
// a file without an extension its type by reading it, not by a setting of ours; this is where
// a change of that shows. A domain just linked to a new CID may serve the old one for a while,
// so it is asked again, `tries` times, 30 s apart.
// the real node:fs, node:path and node:url, also where vitest polyfills them away
const { readFileSync } = globalThis.process.getBuiltinModule('node:fs');
const { join } = globalThis.process.getBuiltinModule('node:path');
const { fileURLToPath } = globalThis.process.getBuiltinModule('node:url');

export const WELL_KNOWN_PATH = '.well-known/webauthn';

/** what is wrong with the file's text, or null */
export function problemWithText(text, expected) {
	let parsed;
	try {
		parsed = JSON.parse(text);
	} catch {
		return 'not JSON';
	}
	const origins = parsed?.origins;
	if (!Array.isArray(origins) || !origins.every((o) => typeof o === 'string'))
		return '"origins" is not a list of strings';
	const listed = [...origins].sort();
	const want = [...expected].sort();
	if (listed.length !== want.length || listed.some((o, i) => o !== want[i]))
		return `origins ${JSON.stringify(origins)}, expected ${JSON.stringify(expected)}`;
	return null;
}

/** the file in a built site: there with exactly `expected`, or not there when none */
export function problemWithBuild(dir, expected) {
	let text;
	try {
		text = readFileSync(join(dir, WELL_KNOWN_PATH), 'utf8');
	} catch {
		return expected.length ? `${WELL_KNOWN_PATH} is missing` : null;
	}
	return expected.length ? problemWithText(text, expected) : `${WELL_KNOWN_PATH} is there, though the instance names no related origins`;
}

/** the file as a site serves it */
export async function problemWithServed(site, expected, fetcher = fetch) {
	const url = new URL(`/${WELL_KNOWN_PATH}`, site);
	let response;
	try {
		response = await fetcher(url, { redirect: 'manual', credentials: 'omit' });
	} catch (error) {
		return `fetch failed: ${error instanceof Error ? error.message : String(error)}`;
	}
	if (response.status !== 200) return `status ${response.status}, expected 200 (no redirect)`;
	const type = (response.headers.get('content-type') ?? '').split(';')[0].trim().toLowerCase();
	if (type !== 'application/json') return `Content-Type "${type}", expected application/json`;
	return problemWithText(await response.text(), expected);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
	const { loadInstance } = await import('../instances/load.js');
	const expected = [...loadInstance().relatedOrigins];
	const [mode, target, triesArg] = process.argv.slice(2);
	if (mode === 'build' && target) {
		const problem = problemWithBuild(target, expected);
		if (problem) {
			console.error(`${target}: ${problem}`);
			process.exit(1);
		}
		console.log(`${target}: ${expected.length ? `${WELL_KNOWN_PATH} names ${expected.join(', ')}` : `no ${WELL_KNOWN_PATH}, as none is named`}.`);
	} else if (mode === 'served' && target) {
		if (!expected.length) {
			console.log(`${target}: the instance names no related origins, nothing to check.`);
			process.exit(0);
		}
		const tries = Math.max(1, Number(triesArg) || 1);
		let problem = null;
		for (let i = 1; i <= tries; i++) {
			problem = await problemWithServed(target, expected);
			if (!problem) break;
			console.error(`${target} (try ${i} of ${tries}): ${problem}`);
			if (i < tries) await new Promise((r) => setTimeout(r, 30_000));
		}
		if (problem) process.exit(1);
		console.log(`${target}/${WELL_KNOWN_PATH}: 200, application/json, ${expected.join(', ')}.`);
	} else {
		console.error('usage: node scripts/check-related-origins.mjs build <dir> | served <https://site> [tries]');
		process.exit(2);
	}
}
