// Checks a business card template before it goes into a pull request
// (docs/templates/CONTRIBUTING.md): whether deContact can read it, what it shows, and whether
// it renders for cards of every kind. The same code the app runs (src/lib/card-template/),
// so what passes here imports in the app.
//
//   node scripts/check-template.mjs docs/templates/my-design.svg [more.svg …]
//
// Exits with 1 when a file has a problem (it would not import, or shows no name); warnings
// are things to look at, not to fix at any price.
import { parseXml, attributeOf } from '../src/lib/card-template/xml.js';
import { importDesign } from '../src/lib/card-template/import.js';
import { renderCard } from '../src/lib/card-template/render.js';
import { placeholderOf, valueOf } from '../src/lib/card-template/fields.js';

/** cards of every kind a template meets: they are made up */
export const SAMPLE_CARDS = {
	full: {
		firstName: 'Alice',
		lastName: 'Wolkenfabrik',
		organization: 'Wolkenfabrik GmbH',
		title: 'Managing director',
		phones: [
			{ label: 'mobile', value: '+49 170 1234567' },
			{ label: 'work', value: '+49 30 123456' }
		],
		emails: [
			{ label: 'work', value: 'alice@wolkenfabrik.example' },
			{ label: 'private', value: 'alice@example.org' }
		],
		addresses: [
			{
				label: 'work',
				street: 'Musterstraße 1',
				postalCode: '10115',
				city: 'Berlin',
				countryRegion: 'Germany'
			},
			{
				label: 'home',
				street: 'Am Hang 7',
				postalCode: '48149',
				city: 'Münster',
				countryRegion: 'Germany'
			}
		],
		// a 1 × 1 WebP: what a photo looks like to a template
		photo: 'data:image/webp;base64,UklGRhoAAABXRUJQVlA4TA0AAAAvAAAAEAcQERGIiP4HAA==',
		social: [
			{ network: 'website', handle: 'https://wolkenfabrik.example' },
			{ network: 'linkedin', handle: 'alice-wolkenfabrik' },
			{ network: 'github', handle: 'alicew' },
			{ network: 'mastodon', handle: '@alice@social.example' }
		]
	},
	nameOnly: { firstName: 'Bob', lastName: 'Stromwerk' },
	long: {
		firstName: 'Maximiliane-Theodora',
		lastName: 'von Hohenzollern-Sigmaringen-Wolkenfabrik',
		organization: 'Internationale Gesellschaft für ausgesprochen lange Firmennamen mbH & Co. KG',
		title: 'Head of Research, Incubation and Very Long Job Titles',
		emails: [
			{
				label: 'work',
				value: 'maximiliane-theodora.von-hohenzollern@international-long-names.example'
			}
		],
		phones: [{ label: 'work', value: '+49 (0) 30 1234 5678 - 90' }]
	},
	arabic: {
		firstName: 'ليلى',
		lastName: 'الحسيني',
		organization: 'شركة السحاب',
		title: 'مديرة',
		emails: [{ label: 'work', value: 'layla@example.org' }]
	},
	japanese: {
		firstName: '花子',
		lastName: '山田',
		organization: '雲工場株式会社',
		title: '代表取締役'
	}
};

/** every element of a parsed tree */
function* elementsOf(node) {
	if (!node || typeof node !== 'object' || !node.name) return;
	yield node;
	for (const child of node.children ?? []) yield* elementsOf(child);
}

/**
 * What deContact makes of a template.
 *
 * @param {string} text the SVG file's text
 * @returns {{ ok: boolean, orientation?: string, size: number, placeholders: { id: string, field: string, language: string, shows: boolean }[], problems: string[], warnings: string[] }}
 */
export function checkTemplate(text) {
	const problems = [];
	const warnings = [];
	const result = {
		ok: false,
		size: typeof text === 'string' ? text.length : 0,
		placeholders: [],
		problems,
		warnings
	};
	let design;
	try {
		design = importDesign(text);
	} catch (error) {
		problems.push(`deContact cannot import it: ${error?.message ?? error}`);
		return result;
	}
	result.orientation = design.orientation;

	// what the cleaner took out: everything it does not show (scripts, links, outside files …)
	const before = [...elementsOf(parseXml(text))];
	const after = [...elementsOf(parseXml(design.svg))];
	if (after.length < before.length) {
		const kept = new Set(after.map((element) => element.name));
		const dropped = [
			...new Set(before.map((element) => element.name).filter((name) => !kept.has(name)))
		];
		warnings.push(
			`${before.length - after.length} element(s) are taken out on import${dropped.length ? ` (${dropped.join(', ')})` : ''}: the app shows the design without them`
		);
	}

	for (const element of after) {
		const id = attributeOf(element, 'id');
		if (!id?.toLowerCase().startsWith('dc-')) continue;
		const placeholder = placeholderOf(id);
		if (!placeholder) {
			warnings.push(
				`${id}: not a placeholder deContact knows (see the table in docs/templates/CONTRIBUTING.md)`
			);
			continue;
		}
		const field = placeholder.field.startsWith('if-')
			? placeholder.field.slice(3)
			: placeholder.field;
		const shows = Boolean(valueOf(field, SAMPLE_CARDS.full, placeholder.language));
		result.placeholders.push({ id, ...placeholder, shows });
		if (!shows)
			warnings.push(
				`${id}: shows nothing even for a card with every field (a typo, or a label or network deContact does not have?)`
			);
		if (
			!placeholder.field.startsWith('if-') &&
			placeholder.field !== 'photo' &&
			element.name !== 'text' &&
			element.name !== 'tspan'
		)
			problems.push(`${id}: a text placeholder must be a <text> or <tspan>, not <${element.name}>`);
		if (placeholder.field === 'photo' && element.name !== 'image')
			problems.push(`${id}: the photo goes into an <image>, not <${element.name}>`);
	}
	const fields = new Set(result.placeholders.map((it) => it.field));
	if (!fields.has('fn') && !(fields.has('n-given') || fields.has('n-family')))
		problems.push('no name: a business card needs dc-fn (or dc-n-given and dc-n-family)');
	if (result.placeholders.length === 0)
		problems.push('no placeholders: nothing of the card would show');

	for (const element of after) {
		const family = attributeOf(element, 'font-family');
		if (
			family &&
			!/(sans-serif|serif|monospace|system-ui|cursive|fantasy)\s*['"]?\s*$/i.test(family)
		)
			warnings.push(
				`font-family="${family}" has no generic family at its end (sans-serif, serif, monospace): a device without that font picks any`
			);
	}
	if (/@font-face/.test(design.svg))
		warnings.push(
			'the design embeds a font: fine if its licence allows it (OFL, Apache); say so in the pull request'
		);
	if (design.svg.length > 64 * 1024)
		warnings.push(
			`${Math.round(design.svg.length / 1024)} KB: it travels to every contact; under 64 KB is kind`
		);

	for (const [kind, card] of Object.entries(SAMPLE_CARDS)) {
		try {
			renderCard([design.svg], card, { orientation: design.orientation });
		} catch (error) {
			problems.push(`does not render a card of kind "${kind}": ${error?.message ?? error}`);
		}
	}
	result.ok = problems.length === 0;
	return result;
}

// run as a script, not imported (by its spec): node's own modules, which vitest would polyfill if imported above
const builtin = globalThis.process?.getBuiltinModule;
const script = globalThis.process?.argv?.[1];
if (builtin && script && import.meta.url === builtin('node:url').pathToFileURL(script).href) {
	const { readFileSync } = builtin('node:fs');
	const files = process.argv.slice(2);
	if (files.length === 0) {
		console.error('usage: node scripts/check-template.mjs <design.svg> [more.svg …]');
		process.exit(2);
	}
	let failed = false;
	for (const file of files) {
		const result = checkTemplate(readFileSync(file, 'utf8'));
		failed ||= !result.ok;
		console.log(
			`\n${result.ok ? '✓' : '✗'} ${file}: ${result.orientation ?? 'unreadable'}, ${Math.round(result.size / 1024)} KB`
		);
		for (const it of result.placeholders)
			console.log(`    ${it.id}${it.shows ? '' : '  (shows nothing)'}`);
		for (const problem of result.problems) console.log(`  problem: ${problem}`);
		for (const warning of result.warnings) console.log(`  warning: ${warning}`);
	}
	process.exit(failed ? 1 : 0);
}
