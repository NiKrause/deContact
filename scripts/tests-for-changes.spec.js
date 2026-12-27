import { describe, expect, it } from 'vitest';
import { AREAS, EVERYTHING, NOTHING, SOURCE_AREAS, SPEC_AREAS, UNIT } from '../tests/areas.js';
import {
	ENGLISH,
	SHARDS,
	englishChanges,
	englishReaders,
	needsOf,
	pattern,
	report,
	shardsOf,
	testsFor,
	wordingOf
} from './tests-for-changes.mjs';

// Node's own modules, past Vite: under Vite `node:fs`, `node:child_process` and `process`
// are polyfilled away (vite.config.js), as scripts/carbon-fonts.spec.js finds too
const { readdirSync } = globalThis.process.getBuiltinModule('node:fs');
const { execFileSync } = globalThis.process.getBuiltinModule('node:child_process');

/** the specs of an area, as paths */
const specsOf = (/** @type {string[]} */ ...areas) =>
	Object.keys(SPEC_AREAS)
		.filter((spec) => SPEC_AREAS[spec].some((area) => areas.includes(area)))
		.sort()
		.map((spec) => `tests/${spec}`);

const every = Object.keys(SPEC_AREAS)
	.sort()
	.map((spec) => `tests/${spec}`);

describe('the tests a change needs', () => {
	it('docs only: no test at all', () => {
		const selection = testsFor(['docs/development.md', 'docs/screens/contacts.png', 'README.md']);
		expect(selection).toMatchObject({ everything: false, unit: false, specs: [] });
		expect(report(selection)).toContain('**No test**');
	});

	it('one area: its specs and the unit tests, nothing else', () => {
		const selection = testsFor(['src/lib/card/vcard.js']);
		expect(selection).toMatchObject({ everything: false, unit: true, specs: specsOf('card') });
		expect(selection.specs).toContain('tests/VCard.spec.js');
		expect(selection.specs).not.toContain('tests/Passkeys.spec.js');
		expect(selection.specs).not.toContain('tests/Accessibility.spec.js');
		expect(selection.pulledIn['tests/VCard.spec.js']).toEqual(['card ← `src/lib/card/vcard.js`']);
	});

	it('a more exact line comes first: the code carries what a circle shows', () => {
		expect(testsFor(['src/lib/card/circles.js']).specs).toEqual(specsOf('card', 'exchange'));
		expect(testsFor(['src/lib/network/peer-list.js']).specs).toEqual(specsOf('network', 'card'));
		expect(testsFor(['src/lib/network/relay-heads.js']).specs).toEqual(
			specsOf('network', 'exchange')
		);
		expect(testsFor(['static/theme.js']).specs).toEqual(specsOf('shell', 'screens'));
		expect(testsFor(['static/icons/icon-192.png']).specs).toEqual(specsOf('shell'));
	});

	it('a component: its area and the tours of every screen', () => {
		const selection = testsFor(['src/lib/components/ContactNotes.svelte']);
		expect(selection.specs).toEqual(specsOf('card', 'screens'));
		expect(selection.specs).toContain('tests/Accessibility.spec.js');
		expect(selection.specs).toContain('tests/Screens.spec.js');
	});

	it('several files: the areas of each', () => {
		const selection = testsFor([
			'src/lib/identity/vault.js',
			'src/lib/components/PeersStatus.svelte',
			'docs/how-it-works.md'
		]);
		expect(selection.specs).toEqual(specsOf('identity', 'network', 'screens'));
		expect(selection.pulledIn['tests/MyDevicesAutoSync.spec.js']).toEqual([
			'identity ← `src/lib/identity/vault.js`',
			'network ← `src/lib/components/PeersStatus.svelte`'
		]);
	});

	it('i18n only: German alone runs the specs that switch to German, English without its diff every spec', () => {
		const german = testsFor(['src/lib/i18n/de.js']);
		expect(german).toMatchObject({
			everything: false,
			unit: true,
			specs: specsOf('shell', 'screens')
		});
		expect(german.specs).toContain('tests/Language.spec.js');

		// another language: the spec that starts the app in it, not the tours
		for (const code of ['es', 'fr', 'hi', 'it', 'ru', 'zh']) {
			const other = testsFor([`src/lib/i18n/${code}.js`]);
			expect(other, code).toMatchObject({ everything: false, unit: true, specs: specsOf('shell') });
			expect(other.specs).toContain('tests/Language.spec.js');
		}

		const english = testsFor(['src/lib/i18n/en.js', 'src/lib/i18n/de.js']);
		expect(english).toMatchObject({ everything: true, unit: true, specs: every });
		expect(english.because).toEqual([
			'`src/lib/i18n/en.js`: the specs find buttons and texts by their English wording'
		]);
	});

	it('English with its diff: added texts the unit tests, a changed one its specs and the tours', () => {
		const english = (
			/** @type {Partial<ReturnType<typeof englishChanges>>} */ changes,
			readers = {}
		) => ({
			removed: [],
			added: [],
			unreadable: [],
			readers,
			...changes
		});

		const added = testsFor([ENGLISH], { english: english({ added: ['Run a relay'] }) });
		expect(added).toMatchObject({ everything: false, unit: true, specs: [] });
		expect(report(added)).toContain('the unit tests (texts added, none changed)');

		const changed = testsFor([ENGLISH], {
			english: english(
				{ removed: ['Show my code', 'Not looked for'], added: ['Show the code'] },
				{ 'VCard.spec.js': ['Show my code'], 'Gone.spec.js': ['Show my code'] }
			)
		});
		expect(changed.everything).toBe(false);
		expect(changed.unit).toBe(true);
		expect(changed.specs).toEqual(
			[...new Set([...specsOf('screens'), 'tests/VCard.spec.js'])].sort()
		);
		expect(changed.pulledIn['tests/VCard.spec.js']).toEqual([`“Show my code” ← \`${ENGLISH}\``]);
		// a spec there is not (renamed since) is not run
		expect(changed.specs).not.toContain('tests/Gone.spec.js');
		expect(report(changed)).toContain(
			'the unit tests, screens, 2 specs that look for the old wording (2 texts changed or taken away)'
		);

		const unreadable = testsFor([ENGLISH, 'docs/README.md'], {
			english: english({ unreadable: ['text: `over', 'two lines`'] })
		});
		expect(unreadable).toMatchObject({ everything: true, specs: every });
		expect(unreadable.because).toEqual([
			`\`${ENGLISH}\`: a line of its diff holds more than keys and texts: \`text: \`over\``
		]);
	});

	it('a core file: every test, and the reason names it', () => {
		for (const file of [
			'src/lib/network/p2p-operations.js',
			'src/lib/identity/session.js',
			'src/stores.js',
			'src/operations.js',
			'src/routes/+layout.svelte',
			'patches/@orbitdb__core@4.0.4.patch',
			'package.json',
			'pnpm-lock.yaml',
			'vite.config.js',
			'playwright.config.js',
			'playwright.unit.config.js',
			'tests/helpers/passkeys.js',
			'tests/start-e2e-server.mjs',
			'.github/workflows/main.yml',
			'tests/areas.js',
			'scripts/tests-for-changes.mjs'
		]) {
			const selection = testsFor([file, 'src/lib/card/vcard.js']);
			expect(selection, file).toMatchObject({ everything: true, unit: true, specs: every });
			expect(selection.because.join('\n'), file).toContain(`\`${file}\``);
		}
	});

	it('a file no line knows: every test', () => {
		for (const file of [
			'src/lib/sync/new-module.js',
			'src/lib/components/NewDialog.svelte',
			// a language that is not there yet
			'src/lib/i18n/pt.js',
			'tests/fixtures/card.json',
			'.github/workflows/new.yml',
			'new-thing.txt'
		]) {
			const selection = testsFor([file]);
			expect(selection, file).toMatchObject({ everything: true, unit: true, specs: every });
			expect(selection.because, file).toEqual([
				`\`${file}\`: no line of tests/areas.js knows this file`
			]);
		}
	});

	it('a changed spec runs itself, without the unit tests', () => {
		const selection = testsFor(['tests/Notes.spec.js']);
		expect(selection).toMatchObject({
			everything: false,
			unit: false,
			specs: ['tests/Notes.spec.js']
		});
		expect(selection.pulledIn['tests/Notes.spec.js']).toEqual(['changed itself']);
	});

	it('a new spec runs itself, also before it has a line in the table', () => {
		const specs = [...Object.keys(SPEC_AREAS), 'Brand.spec.js'];
		expect(testsFor(['tests/Brand.spec.js'], { specs }).specs).toEqual(['tests/Brand.spec.js']);
		// and with a module of an area: beside that area's specs
		const selection = testsFor(['tests/Brand.spec.js', 'src/lib/photo/photo.js'], { specs });
		expect(selection.specs).toEqual([...specsOf('card'), 'tests/Brand.spec.js'].sort());
		expect(selection.total).toBe(specs.length);
	});

	it('a spec with a name the shell would read otherwise is no spec: it runs everything', () => {
		const specs = [...Object.keys(SPEC_AREAS), 'Two words.spec.js'];
		expect(testsFor(['tests/Two words.spec.js'], { specs })).toMatchObject({ everything: true });
		expect(testsFor(['tests/A;b.spec.js'], { specs })).toMatchObject({ everything: true });
	});

	it('a spec that is gone runs nothing; a spec of another suite is no spec of this one', () => {
		expect(testsFor(['tests/Gone.spec.js'])).toMatchObject({
			everything: false,
			unit: false,
			specs: []
		});
		expect(testsFor(['tests/remote/AliceAndBob.remote.js'])).toMatchObject({
			everything: false,
			unit: false,
			specs: []
		});
	});

	it('a unit spec, or a module only unit tests read: the unit tests, no end-to-end spec', () => {
		for (const file of [
			'src/lib/card/vcard.spec.js',
			'src/lib/photo/photo.browser.spec.js',
			'scripts/csp-check.spec.js',
			'packages/orbitdb-access-controller-decontact/index.spec.js',
			'scripts/test-hooks.js'
		]) {
			expect(testsFor([file]), file).toMatchObject({ everything: false, unit: true, specs: [] });
		}
	});

	it('no list of files is no reason to test less', () => {
		expect(testsFor([])).toMatchObject({ everything: true, unit: true, specs: every });
	});

	it('a reason to run everything wins over any list: a push to main, the label full-tests', () => {
		const selection = testsFor(['docs/relays.md'], { everything: 'a push to `main`' });
		expect(selection).toMatchObject({ everything: true, unit: true, specs: every });
		expect(selection.because).toEqual(['a push to `main`']);
		expect(report(selection)).toContain('- a push to `main`');
	});

	it('the report names each spec with what pulled it in, and each file with its line', () => {
		const text = report(testsFor(['src/lib/pwa/update.js', 'tests/Notes.spec.js', 'README.md']));
		expect(text).toContain(
			`**${specsOf('shell').length + 1} of ${every.length} end-to-end specs**, and the unit tests.`
		);
		expect(text).toContain('| `src/lib/pwa/update.js` | `src/lib/pwa/**` | shell |');
		expect(text).toContain('| `tests/Notes.spec.js` |  | itself |');
		expect(text).toContain('| `README.md` | `*.md` | nothing (no test reads it) |');
		expect(text).toContain('| `tests/UpdateBanner.spec.js` | shell ← `src/lib/pwa/update.js` |');
		expect(text).toContain('| `tests/Notes.spec.js` | changed itself |');
	});

	it('the report gives the first few reasons for a spec many files pull in, and counts the rest', () => {
		const files = ['about', 'duplicates', 'recipients', 'save-vcard', 'vcard', 'own'].map(
			(name) => `src/lib/card/${name}.js`
		);
		const text = report(testsFor(files));
		expect(text).toContain(
			'| `tests/Notes.spec.js` | card ← `src/lib/card/about.js`<br>card ← `src/lib/card/duplicates.js`<br>' +
				'card ← `src/lib/card/recipients.js`<br>card ← `src/lib/card/save-vcard.js`<br>and 2 more |'
		);
	});
});

describe('the English texts, from the diff of en.js', () => {
	const diff = (/** @type {string[]} */ ...lines) =>
		[
			'diff --git a/src/lib/i18n/en.js b/src/lib/i18n/en.js',
			'--- a/src/lib/i18n/en.js',
			'+++ b/src/lib/i18n/en.js',
			'@@ -10,4 +10,4 @@ export default {',
			...lines
		].join('\n');

	it('a text taken away or changed is removed; one added alone, or moved, is not', () => {
		expect(
			englishChanges(
				diff(
					"-\t\tsave: 'Save and share',",
					"+\t\tsave: 'Save & share',",
					"+\t\tstart: 'Start a relay',",
					"-\t\tmoved: 'Moved without a change',",
					"+\t\tmovedHere: 'Moved without a change',",
					"-\t\tshown: { one: '{count} word', other: '{count} words' },",
					'-\t\tdescription:',
					"-\t\t\t'A long text on a line of its own, ' +",
					'-\t\t\t"and “more” with an escaped \\" quote",',
					"-\t\t'not-found': 'The collection was not found.',",
					"-\t\t// a comment, with an apostrophe: the app's",
					"-\t\tcount: 'Count', // the app's",
					'-\t},',
					'-\tpeers: {',
					'-'
				)
			)
		).toEqual({
			removed: [
				'Save and share',
				'{count} word',
				'{count} words',
				'A long text on a line of its own, ',
				'and “more” with an escaped " quote',
				'The collection was not found.',
				'Count'
			],
			added: ['Save & share', 'Start a relay'],
			unreadable: []
		});
	});

	it('a line with more than keys and texts is unreadable: a text over lines, code', () => {
		expect(
			englishChanges(
				diff(
					'-\t\ttext: `a text',
					'-\tover two lines`,',
					'+\t\tcount: (n) => `${n} words`,',
					"+\t\tfine: 'Fine',"
				)
			)
		).toEqual({
			removed: [],
			added: ['Fine'],
			unreadable: ['text: `a text', 'over two lines`,', 'count: (n) => `${n} words`,']
		});
	});

	it('what a spec looks for: strings and the text of its expressions, no code, no comment', () => {
		const wording = wordingOf(
			[
				'// it clicks \'Not in a comment\' and "Card"',
				'/** nor in "Details" */',
				"await page.getByRole('button', { name: 'Save and share' }).click();",
				"await page.getByTestId('peer-version').click();",
				'await expect(page.getByText(/^Word \\d+ \\(“\\w+”\\) is not a recovery word\\.$/)).toBeVisible();',
				'await expect(dialog).toContainText(/colou?r scheme/i);',
				"const path = 'tests/helpers/x.js'; const a = 6 / 2 / 3;",
				'const name = `Alice Wolkenfabrik`;'
			].join('\n')
		);
		expect(wording).toEqual([
			'save and share',
			'alice wolkenfabrik',
			'word ',
			// plain quotes, and nothing shorter than three letters
			'") is not a recovery word.',
			'colo',
			'r scheme'
		]);
	});

	it('the specs that look for a text: by their own wording, through a helper, filled in', () => {
		const sources = {
			'tests/Exchange.spec.js': "import { share } from './helpers/share.js';\ntest('x', () => {});",
			'tests/Words.spec.js':
				"await expect(problem).toHaveText('Word 5 (“abcx”) is not a recovery word.');",
			'tests/Details.spec.js': "await page.getByRole('tab', { name: 'Details' }).click();",
			'tests/Other.spec.js': "await page.getByRole('button', { name: 'Something else' });",
			'tests/helpers/share.js': "import { open } from './open.js';",
			'tests/helpers/open.js':
				"import { x } from '../../src/lib/x.js';\nawait page.getByRole('button', { name: 'Show my code' }).click();"
		};
		expect(
			englishReaders(
				[
					'Show my code',
					'Word {position} (“{word}”) is not a recovery word.',
					'Your contact details, as much as you like, in a few short steps.',
					'Details'
				],
				sources
			)
		).toEqual({
			'Exchange.spec.js': ['Show my code'],
			'Words.spec.js': ['Word {position} (“{word}”) is not a recovery word.'],
			// a single word counts in a label, not in every sentence that has it
			'Details.spec.js': ['Details']
		});
	});
});

describe('the runners a run goes over', () => {
	it('every spec over all, a few specs over fewer, at least one', () => {
		expect(SHARDS).toBe(3);
		expect(shardsOf({ everything: true, specs: [] })).toEqual([1, 2, 3]);
		expect(shardsOf({ everything: false, specs: [] })).toEqual([1]);
		expect(shardsOf({ everything: false, specs: Array(6).fill('s') })).toEqual([1]);
		expect(shardsOf({ everything: false, specs: Array(7).fill('s') })).toEqual([1, 2]);
		expect(shardsOf({ everything: false, specs: Array(40).fill('s') })).toEqual([1, 2, 3]);
	});
});

describe('a path of the table as a pattern', () => {
	it('* stays within a directory, ** does not, and a dot is a dot', () => {
		expect(pattern('*.md').test('README.md')).toBe(true);
		expect(pattern('*.md').test('docs/relays.md')).toBe(false);
		expect(pattern('docs/**').test('docs/screens/contacts.png')).toBe(true);
		expect(pattern('src/**/*.spec.js').test('src/lib/card/own.spec.js')).toBe(true);
		expect(pattern('scripts/**/*.spec.js').test('scripts/csp-check.spec.js')).toBe(true);
		expect(pattern('scripts/**/*.spec.js').test('scripts-old/csp-check.spec.js')).toBe(false);
		expect(pattern('src/**/*.spec.js').test('src/lib/card/own.js')).toBe(false);
		expect(pattern('package.json').test('packageXjson')).toBe(false);
		expect(pattern('src/routes/+page.svelte').test('src/routes/+page.svelte')).toBe(true);
		expect(pattern('src/routes/+page.svelte').test('src/routes//page.svelte')).toBe(false);
	});
});

describe('the tables of tests/areas.js', () => {
	const areas = Object.keys(AREAS);
	/** every file of the checkout that is not ignored */
	const files = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], {
		encoding: 'utf8',
		maxBuffer: 64 * 1024 * 1024
	})
		.split('\n')
		.filter(Boolean);

	it('every spec in tests/ has its areas: a new spec needs a line in SPEC_AREAS', () => {
		const onDisk = readdirSync(new URL('../tests/', import.meta.url))
			.filter((name) => name.endsWith('.spec.js'))
			.sort();
		expect(onDisk.filter((spec) => !(spec in SPEC_AREAS))).toEqual([]);
		// and no line for a spec that is gone or renamed
		expect(Object.keys(SPEC_AREAS).filter((spec) => !onDisk.includes(spec))).toEqual([]);
	});

	it('every spec is in at least one area, and only in areas there are', () => {
		for (const [spec, itsAreas] of Object.entries(SPEC_AREAS)) {
			expect(itsAreas.length, spec).toBeGreaterThan(0);
			expect(
				itsAreas.filter((area) => !areas.includes(area)),
				spec
			).toEqual([]);
		}
	});

	it('every area has a spec', () => {
		for (const area of areas) expect(specsOf(area).length, area).toBeGreaterThan(0);
	});

	it('every line names areas there are, or everything, the unit tests or nothing', () => {
		for (const [path, needs] of SOURCE_AREAS) {
			if (Array.isArray(needs)) {
				expect(needs.length, path).toBeGreaterThan(0);
				expect(
					needs.filter((area) => !areas.includes(area)),
					path
				).toEqual([]);
			} else {
				expect([EVERYTHING, UNIT, NOTHING], path).toContain(needs);
			}
		}
	});

	it('every line is the one that counts for at least one file: none is stale, none hidden by a line before it', () => {
		const counting = new Set(files.map((file) => needsOf(file).rule));
		expect(SOURCE_AREAS.map(([path]) => path).filter((path) => !counting.has(path))).toEqual([]);
	});

	it('every line that runs everything says why', () => {
		for (const [path, needs, why] of SOURCE_AREAS) {
			if (needs === EVERYTHING) expect(why, path).toBeTruthy();
		}
	});
});
