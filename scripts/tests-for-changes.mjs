// Which tests a change needs, from the files it touches (tests/areas.js has the tables;
// docs/development.md, "Tests by area").
//
//   node scripts/tests-for-changes.mjs                  what this branch changed against origin/main
//   node scripts/tests-for-changes.mjs --base <ref>     … against another branch or commit
//   git diff --name-only A B | node scripts/tests-for-changes.mjs --stdin
//   node scripts/tests-for-changes.mjs --run            … and run them (pnpm run test:changed)
//   node scripts/tests-for-changes.mjs --everything "a push to main"
//   … --github   also writes unit=, e2e= and specs= to $GITHUB_OUTPUT and the reasons to the
//                job summary (.github/workflows/main.yml)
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
 * @returns {{ file: string, needs: 'everything' | 'unit' | 'nothing' | 'spec' | 'areas',
 *   areas: string[], spec?: string, rule?: string, why: string }}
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

/**
 * The tests a list of changed files needs.
 *
 * @param {string[]} files paths relative to the repository's root
 * @param {{ specs?: string[], everything?: string }} [options] `specs`: the spec files there
 *   are in tests/ (tests/areas.js lists them, a new one may not be in it yet); `everything`:
 *   a reason to run every test whatever changed (a push to main, the label full-tests)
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
export function testsFor(files, { specs = Object.keys(SPEC_AREAS), everything } = {}) {
	const all = [...specs].sort().map((spec) => `tests/${spec}`);
	const changed = [...new Set(files)].map((file) => needsOf(file, specs));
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
		for (const area of f.areas) {
			for (const spec of specs) {
				if (SPEC_AREAS[spec]?.includes(area)) pull(spec, `${area} ← \`${f.file}\``);
			}
		}
	}
	return {
		everything: false,
		because: [],
		unit: changed.some((f) => f.needs === 'unit' || f.needs === 'areas'),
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
		const runs =
			f.needs === 'areas'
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
	const selection = testsFor(files, { specs: specsOnDisk(), everything });
	const text = report(selection);
	console.log(flag('--json') ? JSON.stringify(selection, null, '\t') : text);

	if (flag('--github')) {
		const e2e = selection.everything ? 'all' : selection.specs.length > 0 ? 'some' : 'none';
		const output = [`unit=${selection.unit}`, `e2e=${e2e}`, `specs=${selection.specs.join(' ')}`];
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
