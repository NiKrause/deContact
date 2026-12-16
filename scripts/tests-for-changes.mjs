// Which tests a change needs, from the files it touches (tests/areas.js has the tables;
// docs/development.md, "Tests by area").
//
//   node scripts/tests-for-changes.mjs                  what this branch changed against origin/main
//   node scripts/tests-for-changes.mjs --base <ref>     … against another branch or commit
//   git diff --name-only A B | node scripts/tests-for-changes.mjs --stdin [--base A]
//   node scripts/tests-for-changes.mjs --run            … and run them (pnpm run test:changed)
//   node scripts/tests-for-changes.mjs --everything "a push to main"
//   … --github   also writes unit=, e2e=, specs= and shards= to $GITHUB_OUTPUT and the reasons
//                to the job summary (.github/workflows/main.yml)
//
// The English texts (src/lib/i18n/en.js) are read line by line from the diff against the base:
// with --stdin only if --base names it, otherwise a change to them runs every test.
//
// It runs before `pnpm install`: Node's own modules only.
import { execFileSync, spawnSync } from 'node:child_process';
import { appendFileSync, readFileSync, readdirSync } from 'node:fs';
import { EVERYTHING, NOTHING, SOURCE_AREAS, SPEC_AREAS, UNIT } from '../tests/areas.js';

/**
 * `tests/Notes.spec.js` → `Notes.spec.js`; anything else in or below tests/ is no spec of the
 * suite. Letters, digits, dots and dashes only: the names go to the shell and to $GITHUB_OUTPUT.
 */
const SPEC_FILE = /^tests\/([\w.-]+\.spec\.js)$/;

// A path of tests/areas.js as a pattern: a star is anything but a slash, two stars are
// anything, and two stars with a slash any directories or none (the unit specs below src,
// at any depth, also directly in it). In line comments: the path itself would end a block.
/** @param {string} files */
export function pattern(files) {
	const source = files
		.split(/(\*\*\/|\*\*|\*)/)
		.map((part) =>
			part === '**/'
				? '(?:.*/)?'
				: part === '**'
					? '.*'
					: part === '*'
						? '[^/]*'
						: part.replace(/[.+?^${}()|[\]\\]/g, '\\$&')
		)
		.join('');
	return new RegExp(`^${source}$`);
}

const RULES = SOURCE_AREAS.map(([files, needs, why]) => ({
	files,
	test: pattern(files),
	needs,
	why
}));

/**
 * What one changed file needs.
 *
 * @param {string} file a path relative to the repository's root
 * @param {string[]} specs the spec files there are in tests/, by name
 * @returns {{ file: string,
 *   needs: 'everything' | 'unit' | 'nothing' | 'spec' | 'areas' | 'texts',
 *   areas: string[], spec?: string, rule?: string, why: string,
 *   readers?: Record<string, string[]> }} `texts`: en.js read from its diff (englishNeeds)
 */
export function needsOf(file, specs = Object.keys(SPEC_AREAS)) {
	const spec = SPEC_FILE.exec(file)?.[1];
	if (spec) {
		return specs.includes(spec)
			? { file, needs: 'spec', areas: [], spec, why: 'a changed spec runs itself' }
			: { file, needs: 'nothing', areas: [], why: 'a spec that is gone' };
	}
	const rule = RULES.find((r) => r.test.test(file));
	if (!rule) {
		return {
			file,
			needs: 'everything',
			areas: [],
			why: 'no line of tests/areas.js knows this file'
		};
	}
	if (rule.needs === EVERYTHING) {
		return { file, needs: 'everything', areas: [], rule: rule.files, why: rule.why ?? '' };
	}
	if (rule.needs === UNIT) {
		return { file, needs: 'unit', areas: [], rule: rule.files, why: 'the unit tests only' };
	}
	if (rule.needs === NOTHING) {
		return { file, needs: 'nothing', areas: [], rule: rule.files, why: 'no test reads it' };
	}
	return { file, needs: 'areas', areas: [...rule.needs], rule: rule.files, why: '' };
}

/** the English texts: the specs find buttons and texts by their wording */
export const ENGLISH = 'src/lib/i18n/en.js';

/** a string literal on one line, with '…', "…" or `…` without ${} */
const LITERAL = /'((?:[^'\\\n]|\\.)*)'|"((?:[^"\\\n]|\\.)*)"|`((?:[^`\\$\n]|\\.|\$(?!\{))*)`/g;

/** @param {string} text the inside of a literal, as written */
const unescaped = (text) =>
	text.replace(/\\u([0-9a-fA-F]{4})|\\u\{([0-9a-fA-F]+)\}|\\(.)/g, (_, hex, point, char) =>
		hex || point
			? String.fromCodePoint(parseInt(hex || point, 16))
			: char === 'n'
				? '\n'
				: char === 't'
					? '\t'
					: char
	);

/** @param {string} line @returns {string[]} the texts of the line's string literals */
const literalsOf = (line) =>
	[...line.matchAll(LITERAL)].map((m) => unescaped(m[1] ?? m[2] ?? m[3] ?? ''));

/**
 * What a diff of src/lib/i18n/en.js changed. en.js is one object of texts: a line of it holds
 * keys, braces and string literals, and nothing else. A text on a removed line that no added
 * line has again was changed or taken away; a text on an added line alone is new. A line with
 * anything else (a text over several lines, code) is `unreadable`, and the change runs every
 * test.
 *
 * @param {string} diff `git diff` of en.js, with or without context lines
 * @returns {{ removed: string[], added: string[], unreadable: string[] }}
 */
export function englishChanges(diff) {
	/** @type {string[]} */
	const removed = [];
	/** @type {string[]} */
	const added = [];
	/** @type {string[]} */
	const unreadable = [];
	for (const line of diff.split('\n')) {
		if (line.startsWith('---') || line.startsWith('+++')) continue;
		const sign = line[0];
		if (sign !== '-' && sign !== '+') continue;
		// a key in quotes ('not-found': …) is a key, not a text
		const code = line
			.slice(1)
			.trim()
			.replace(/(['"])[\w$.-]+\1\s*:/g, 'key:');
		if (code === '' || /^(?:\/\/|\/\*|\*)/.test(code)) continue;
		const rest = code
			.replace(LITERAL, '')
			.replace(/\/\/.*$/, '')
			.replace(/^export default\b/, '')
			.replace(/[\w$]+\s*:/g, '');
		if (!/^[\s{},+;]*$/.test(rest)) {
			unreadable.push(code);
			continue;
		}
		(sign === '-' ? removed : added).push(...literalsOf(code).filter((text) => text.trim()));
	}
	const again = new Set(added);
	const before = new Set(removed);
	return {
		removed: [...before].filter((text) => !again.has(text)),
		added: [...again].filter((text) => !before.has(text)),
		unreadable
	};
}

/** a text as the comparison takes it: lower case, plain quotes, single spaces */
const plain = (/** @type {string} */ text) =>
	text.toLowerCase().replace(/[‘’]/g, "'").replace(/[“”„]/g, '"').replace(/\s+/g, ' ');

/**
 * The parts of a regular expression's source that are text as written: `Word \d+ \(“` gives
 * `word ` and ` (“`. A character a quantifier makes optional ends the part before it.
 *
 * @param {string} source
 */
function regexParts(source) {
	/** @type {string[]} */
	const parts = [];
	let part = '';
	const end = () => {
		parts.push(part);
		part = '';
	};
	for (let i = 0; i < source.length; i++) {
		const char = source[i];
		if (char === '\\') {
			const next = source[++i] ?? '';
			if (/[A-Za-z0-9]/.test(next)) end();
			else part += next;
		} else if (char === '[') {
			end();
			while (i < source.length && source[i] !== ']') i += source[i] === '\\' ? 2 : 1;
		} else if (char === '{' && /^\{\d+(?:,\d*)?\}/.test(source.slice(i))) {
			part = part.slice(0, -1);
			end();
			i = source.indexOf('}', i);
		} else if (char === '?' || char === '*') {
			part = part.slice(0, -1);
			end();
		} else if ('.+|()^$'.includes(char)) end();
		else part += char;
	}
	end();
	return parts;
}

/** a regular expression literal, where one can stand: after ( , = : [ ! & | ? { } ; or a line's start */
const REGEX =
	/(?<=(?:[(,=:[!&|?{};]|^)\s*)\/((?:[^/\\\n[*]|\\.|\[(?:[^\]\\\n]|\\.)*\])(?:[^/\\\n[]|\\.|\[(?:[^\]\\\n]|\\.)*\])*)\/[dgimsuvy]*/gm;

/**
 * What a spec or helper looks for: its strings and the text parts of its regular expressions.
 * A string of one lower-case word without a space is code (a role, a test id, a selector, a
 * path) and no wording.
 *
 * @param {string} source
 */
export function wordingOf(source) {
	// a comment may quote a text ("Card"), but nothing looks for it
	const code = source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
	const strings = literalsOf(code).filter((text) => !/^[a-z0-9_.\-/:#[\]=@]*$/.test(text));
	const parts = [...code.matchAll(REGEX)].flatMap((m) => regexParts(m[1]));
	return [...new Set([...strings, ...parts].map(plain).filter((text) => text.trim().length >= 3))];
}

/**
 * Whether a spec looking for these words looks for this English text: one of them is part of
 * the text, or a part of the text between its placeholders and tags is part of one of them
 * (`Word 5 (“abcx”) is not…` for `Word {position} (“{word}”) is not…`). A single word
 * (`'Details'`, a button's name) counts in a text of a few words only, a label or a heading,
 * not in every sentence that has it.
 *
 * @param {string} text
 * @param {string[]} wording from wordingOf
 */
function looksFor(text, wording) {
	const whole = plain(text);
	const parts = text
		.split(/\{[^}]*\}|<[^>]*>|&\w+;/)
		.map((part) => plain(part).trim())
		.filter((part) => part.length >= 4);
	const few = whole.trim().split(' ').length <= 4;
	return wording.some(
		(words) =>
			(whole.includes(words) && (few || words.trim().includes(' '))) ||
			parts.some((part) => words.includes(part))
	);
}

/** @param {string} from a file's path @param {string} to a relative import of it */
function joined(from, to) {
	const path = from.split('/').slice(0, -1);
	for (const step of to.split('/')) {
		if (step === '..') path.pop();
		else if (step !== '.') path.push(step);
	}
	return path.join('/');
}

/**
 * Which specs look for the English texts a change took away or changed: by their own wording
 * or through a helper they import (tests/helpers/, at any depth).
 *
 * @param {string[]} texts englishChanges().removed
 * @param {Record<string, string>} sources the specs and helpers of tests/ by path
 *   (`tests/Notes.spec.js`, `tests/helpers/passkeys.js`)
 * @returns {Record<string, string[]>} for each such spec (`Notes.spec.js`): the texts
 */
export function englishReaders(texts, sources) {
	/** @type {Record<string, string[]>} */
	const own = {};
	/** @type {Record<string, string[]>} */
	const imports = {};
	for (const [path, source] of Object.entries(sources)) {
		const wording = wordingOf(source);
		own[path] = texts.filter((text) => looksFor(text, wording));
		imports[path] = [...source.matchAll(/\bfrom\s+['"](\.{1,2}\/[^'"]+)['"]/g)]
			.map((m) => joined(path, m[1]))
			.filter((file) => file in sources);
	}
	/** @param {string} path @param {Set<string>} seen */
	const reach = (path, seen) => {
		if (seen.has(path)) return;
		seen.add(path);
		for (const file of imports[path] ?? []) reach(file, seen);
	};
	/** @type {Record<string, string[]>} */
	const readers = {};
	for (const path of Object.keys(sources)) {
		const spec = SPEC_FILE.exec(path)?.[1];
		if (!spec) continue;
		const seen = new Set();
		reach(path, seen);
		const read = texts.filter((text) => [...seen].some((file) => own[file].includes(text)));
		if (read.length > 0) readers[spec] = read;
	}
	return readers;
}

/** how many specs a runner takes at least before the run is shared out over another */
const SPECS_PER_SHARD = 6;
/** how many runners share a run of end-to-end specs at most */
export const SHARDS = 3;

/**
 * Over how many runners the end-to-end specs of a selection go (`playwright test --shard`):
 * every spec over all of them, a few specs over fewer, at least one.
 *
 * @param {{ everything: boolean, specs: string[] }} selection
 */
export function shardsOf(selection) {
	const count = selection.everything
		? SHARDS
		: Math.min(SHARDS, Math.max(1, Math.ceil(selection.specs.length / SPECS_PER_SHARD)));
	return Array.from({ length: count }, (_, i) => i + 1);
}

/** @param {string} text @returns {string} the first 40 characters, on one line */
const shortened = (text) => {
	const line = text.replace(/\s+/g, ' ').trim();
	return line.length > 40 ? `${line.slice(0, 39)}…` : line;
};

/**
 * What a change to en.js needs, from its diff: a line that holds more than keys and texts
 * every test; texts added alone the unit tests (the code that shows them brings its own
 * specs); a text changed or taken away the specs that look for it, and the tours of every
 * screen, as a longer text can break the layout at 344 px.
 *
 * @param {ReturnType<typeof englishChanges> & { readers: Record<string, string[]> }} english
 * @returns {ReturnType<typeof needsOf> & { readers?: Record<string, string[]> }}
 */
function englishNeeds({ removed, added, unreadable, readers }) {
	const file = ENGLISH;
	if (unreadable.length > 0) {
		return {
			file,
			needs: 'everything',
			areas: [],
			rule: file,
			why: `a line of its diff holds more than keys and texts: \`${shortened(unreadable[0])}\``
		};
	}
	if (removed.length === 0) {
		return {
			file,
			needs: 'texts',
			areas: [],
			rule: file,
			readers: {},
			why: added.length > 0 ? 'texts added, none changed' : 'no text changed'
		};
	}
	return {
		file,
		needs: 'texts',
		areas: ['screens'],
		rule: file,
		readers,
		why: `${removed.length} ${removed.length === 1 ? 'text' : 'texts'} changed or taken away`
	};
}

/**
 * The tests a list of changed files needs.
 *
 * @param {string[]} files paths relative to the repository's root
 * @param {{ specs?: string[], everything?: string,
 *   english?: ReturnType<typeof englishChanges> & { readers: Record<string, string[]> } }}
 *   [options] `specs`: the spec files there are in tests/ (tests/areas.js lists them, a new one
 *   may not be in it yet); `everything`: a reason to run every test whatever changed (a push to
 *   main, the label full-tests); `english`: what the diff of en.js changed, and the specs that
 *   look for its old texts (englishReaders). Without it, a change to en.js runs every test.
 * @returns {{
 *   everything: boolean,
 *   because: string[],
 *   unit: boolean,
 *   specs: string[],
 *   total: number,
 *   files: ReturnType<typeof needsOf>[],
 *   pulledIn: Record<string, string[]>
 * }} `specs` as paths (tests/Notes.spec.js), sorted; `because`: why everything runs;
 *   `pulledIn`: for each selected spec, what pulled it in (`card ← src/lib/card/vcard.js`)
 */
export function testsFor(files, { specs = Object.keys(SPEC_AREAS), everything, english } = {}) {
	const all = [...specs].sort().map((spec) => `tests/${spec}`);
	const changed = [...new Set(files)].map((file) =>
		file === ENGLISH && english ? englishNeeds(english) : needsOf(file, specs)
	);
	const because = [];
	if (everything) because.push(everything);
	// no list (a diff that came back empty) is no reason to test less
	else if (changed.length === 0) because.push('no changed file was given');
	for (const f of changed) {
		if (f.needs === 'everything') because.push(`\`${f.file}\`: ${f.why}`);
	}
	if (because.length > 0) {
		return {
			everything: true,
			because,
			unit: true,
			specs: all,
			total: all.length,
			files: changed,
			pulledIn: {}
		};
	}

	/** @type {Record<string, string[]>} */
	const pulledIn = {};
	const pull = (/** @type {string} */ spec, /** @type {string} */ reason) => {
		(pulledIn[`tests/${spec}`] ??= []).push(reason);
	};
	for (const f of changed) {
		if (f.needs === 'spec' && f.spec) pull(f.spec, 'changed itself');
		for (const [spec, texts] of Object.entries(f.readers ?? {})) {
			if (!specs.includes(spec)) continue;
			for (const text of texts) pull(spec, `“${shortened(text)}” ← \`${f.file}\``);
		}
		for (const area of f.areas) {
			for (const spec of specs) {
				if (SPEC_AREAS[spec]?.includes(area)) pull(spec, `${area} ← \`${f.file}\``);
			}
		}
	}
	return {
		everything: false,
		because: [],
		unit: changed.some((f) => f.needs === 'unit' || f.needs === 'areas' || f.needs === 'texts'),
		specs: Object.keys(pulledIn).sort(),
		total: all.length,
		files: changed,
		pulledIn
	};
}

/** how many reasons the report gives for one spec */
const SHOWN = 4;

/**
 * The selection as Markdown, for the job summary and the terminal.
 *
 * @param {ReturnType<typeof testsFor>} selection
 */
export function report(selection) {
	const lines = ['### Tests for this change', ''];
	if (selection.everything) {
		lines.push(
			`**Every test**: the unit tests and all ${selection.total} end-to-end specs, because of`,
			''
		);
		for (const reason of selection.because) lines.push(`- ${reason}`);
		return lines.join('\n') + '\n';
	}
	const count = `${selection.specs.length} of ${selection.total} end-to-end specs`;
	lines.push(
		selection.specs.length === 0 && !selection.unit
			? '**No test**: nothing the tests read has changed.'
			: `**${count}**, ${selection.unit ? 'and the unit tests' : 'without the unit tests'}.`,
		'',
		'A push to `main` runs every test again, before the deploy.',
		'',
		'| Changed file | Line of `tests/areas.js` | Runs |',
		'|---|---|---|'
	);
	for (const f of selection.files) {
		const readers = Object.keys(f.readers ?? {}).length;
		const runs =
			f.needs === 'texts'
				? [
						'the unit tests',
						...f.areas,
						...(readers > 0
							? [`${readers} ${readers === 1 ? 'spec' : 'specs'} that look for the old wording`]
							: [])
					].join(', ') + ` (${f.why})`
				: f.needs === 'areas'
					? f.areas.join(', ')
					: f.needs === 'spec'
						? 'itself'
						: f.needs === 'unit'
							? 'the unit tests'
							: `nothing (${f.why})`;
		lines.push(`| \`${f.file}\` | ${f.rule ? `\`${f.rule}\`` : ''} | ${runs} |`);
	}
	if (selection.specs.length > 0) {
		lines.push('', '| Spec | Pulled in by |', '|---|---|');
		for (const spec of selection.specs) {
			// the first few reasons: a spec of two areas is pulled in by every file of both
			const by = selection.pulledIn[spec];
			const more = by.length > SHOWN ? `<br>and ${by.length - SHOWN} more` : '';
			lines.push(`| \`${spec}\` | ${by.slice(0, SHOWN).join('<br>')}${more} |`);
		}
	}
	return lines.join('\n') + '\n';
}

/** the spec files there are in tests/ */
function specsOnDisk() {
	return readdirSync(new URL('../tests/', import.meta.url)).filter((name) =>
		SPEC_FILE.test(`tests/${name}`)
	);
}

/** @param {string[]} args @returns {string[]} */
function git(args) {
	return execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] })
		.split('\n')
		.map((line) => line.trim())
		.filter(Boolean);
}

/**
 * What this checkout changed against `base`: its commits since they parted, and what is not
 * committed yet (as `vitest --changed` reads it).
 *
 * @param {string} base
 */
function changedSince(base) {
	return [
		// both names of a renamed file: the old place lost it, the new one got it
		...git(['diff', '--name-only', '--no-renames', `${base}...HEAD`]),
		...git(['diff', '--name-only', '--no-renames', 'HEAD']),
		...git(['ls-files', '--others', '--exclude-standard'])
	];
}

/**
 * What en.js changed against `base`, and the specs that look for its old texts; undefined
 * (every test) if git cannot say.
 *
 * @param {string} base
 * @param {{ uncommitted: boolean }} options `uncommitted`: what is not committed yet as well
 */
function englishSince(base, { uncommitted }) {
	const diff = (/** @type {string[]} */ range) =>
		execFileSync('git', ['diff', '-U0', '--no-renames', ...range, '--', ENGLISH], {
			encoding: 'utf8',
			stdio: ['ignore', 'pipe', 'pipe']
		});
	let changes;
	try {
		changes = englishChanges(diff([`${base}...HEAD`]) + (uncommitted ? diff(['HEAD']) : ''));
	} catch {
		return undefined;
	}
	const tests = new URL('../tests/', import.meta.url);
	/** @type {Record<string, string>} */
	const sources = {};
	for (const spec of specsOnDisk())
		sources[`tests/${spec}`] = readFileSync(new URL(spec, tests), 'utf8');
	const helpers = new URL('helpers/', tests);
	for (const name of readdirSync(helpers).filter((name) => /\.m?js$/.test(name))) {
		sources[`tests/helpers/${name}`] = readFileSync(new URL(name, helpers), 'utf8');
	}
	return { ...changes, readers: englishReaders(changes.removed, sources) };
}

/**
 * Run a command of node_modules/.bin, as `pnpm run` finds it.
 *
 * @param {string} command
 * @param {string[]} args
 */
function run(command, args) {
	console.log(`\n$ ${command} ${args.join(' ')}`);
	const done = spawnSync(command, args, { stdio: 'inherit', shell: process.platform === 'win32' });
	if (done.error) throw done.error;
	if (done.status !== 0) process.exit(done.status ?? 1);
}

function main() {
	const args = process.argv.slice(2);
	const flag = (/** @type {string} */ name) => args.includes(name);
	const value = (/** @type {string} */ name) =>
		args.includes(name) ? args[args.indexOf(name) + 1] : undefined;
	const base = value('--base') ?? 'origin/main';
	const everything = value('--everything');

	let files = [];
	if (!everything) {
		try {
			files = flag('--stdin')
				? readFileSync(0, 'utf8')
						.split('\n')
						.map((line) => line.trim())
						.filter(Boolean)
				: changedSince(base);
		} catch (error) {
			const { stderr, message } = /** @type {Error & { stderr?: string }} */ (error);
			console.error(`Could not read what changed against ${base}: ${(stderr || message).trim()}`);
			console.error(`Is ${base} there? Try: git fetch origin`);
			process.exit(2);
		}
	}
	const specs = specsOnDisk();
	// the English texts line by line, where the diff against a base can be had
	const english =
		files.includes(ENGLISH) && (!flag('--stdin') || value('--base'))
			? englishSince(base, { uncommitted: !flag('--stdin') })
			: undefined;
	const selection = testsFor(files, { specs, everything, english });
	const text = report(selection);
	console.log(flag('--json') ? JSON.stringify(selection, null, '\t') : text);

	if (flag('--github')) {
		const e2e = selection.everything ? 'all' : selection.specs.length > 0 ? 'some' : 'none';
		const output = [
			`unit=${selection.unit}`,
			`e2e=${e2e}`,
			`specs=${selection.specs.join(' ')}`,
			`shards=${JSON.stringify(shardsOf(selection))}`
		];
		if (process.env.GITHUB_OUTPUT)
			appendFileSync(process.env.GITHUB_OUTPUT, output.join('\n') + '\n');
		if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, text);
	}

	if (flag('--run')) {
		if (selection.everything) {
			run('vitest', ['--run']);
			run('playwright', ['test', '-c', 'playwright.unit.config.js']);
			run('playwright', ['test']);
			return;
		}
		if (selection.unit) {
			// the unit tests that import what changed, and the handful that need a browser
			run('vitest', ['--run', '--changed', base, '--passWithNoTests']);
			run('playwright', ['test', '-c', 'playwright.unit.config.js']);
		}
		// never without a spec: `playwright test` alone runs them all
		if (selection.specs.length > 0) run('playwright', ['test', ...selection.specs]);
	}
}

// run as a command, not imported by its unit tests (no node:url here: the unit tests run
// under vite.config.js, whose polyfills for the browser replace it)
if (/[\\/]tests-for-changes\.mjs$/.test(process.argv[1] ?? '')) main();
