// Every design in docs/templates/ and every built-in one passes scripts/check-template.mjs: a
// pull request with a new template is checked here, as its author checks it before.
import { describe, expect, it } from 'vitest';
import { checkTemplate } from './check-template.mjs';

// vitest polyfills node:fs away; the real one, for reading the files
const fs = globalThis.process.getBuiltinModule('node:fs');
const path = globalThis.process.getBuiltinModule('node:path');

const svgsIn = (dir) =>
	fs
		.readdirSync(dir)
		.filter((name) => name.endsWith('.svg'))
		.map((name) => path.join(dir, name));

describe('the business card templates', () => {
	const files = [...svgsIn('docs/templates'), ...svgsIn('src/lib/card-template/builtin')];

	it('are there', () => {
		expect(files.length).toBeGreaterThanOrEqual(5);
	});

	for (const file of files) {
		it(`${file}: imports, shows a name, renders every kind of card`, () => {
			const result = checkTemplate(fs.readFileSync(file, 'utf8'));
			expect(result.problems).toEqual([]);
			expect(result.ok).toBe(true);
		});
	}
});

describe('checkTemplate', () => {
	const svg = (body, viewBox = '0 0 850 550') =>
		`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}">${body}</svg>`;

	it('takes a small design with a name', () => {
		const result = checkTemplate(
			svg('<text id="dc-fn" x="40" y="80" font-family="Inter, sans-serif">Max Mustermann</text>')
		);
		expect(result.ok).toBe(true);
		expect(result.orientation).toBe('landscape');
		expect(result.placeholders.map((it) => it.id)).toEqual(['dc-fn']);
	});

	it('refuses a design without a name', () => {
		const result = checkTemplate(svg('<text id="dc-org" x="40" y="80">Firma</text>'));
		expect(result.ok).toBe(false);
		expect(result.problems.join()).toContain('no name');
	});

	it('refuses what is no SVG, and a DOCTYPE', () => {
		expect(checkTemplate('<html></html>').ok).toBe(false);
		expect(checkTemplate('<!DOCTYPE svg><svg viewBox="0 0 10 10"></svg>').ok).toBe(false);
	});

	it('says what it takes out, and which ids show nothing', () => {
		const result = checkTemplate(
			svg(
				'<script>alert(1)</script><text id="dc-fn" x="40" y="80">Max</text><text id="dc-tel-fax" x="40" y="120">0</text>'
			)
		);
		expect(result.ok).toBe(true);
		expect(result.warnings.join('\n')).toContain('script');
		expect(result.warnings.join('\n')).toContain('dc-tel-fax');
	});

	it('wants a text placeholder in a text, and the photo in an image', () => {
		const result = checkTemplate(
			svg('<text id="dc-fn" x="40" y="80">Max</text><rect id="dc-email" width="10" height="10"/>')
		);
		expect(result.problems.join()).toContain('dc-email');
	});

	it('warns of a font without a generic family to fall back on', () => {
		const result = checkTemplate(
			svg('<text id="dc-fn" x="40" y="80" font-family="Brand Sans">Max</text>')
		);
		expect(result.warnings.join()).toContain('Brand Sans');
	});
});
