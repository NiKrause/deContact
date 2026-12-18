import { describe, expect, it } from 'vitest';
import { COUNTRIES } from '#lib/card/countries.js';
import {
	TemplateRefused,
	checkFormValues,
	checkTemplate,
	checkTemplateCid,
	formLanguage,
	introOf,
	readTemplate,
	readTemplateFile,
	templateCidOf,
	textIn
} from './form-template.js';
// the spec's test vectors, as Le-Space/ucep-spec test-vectors/form-templates-v1.json has them.
// Read as text: a lone surrogate written as an escape (\ud800) is a vector, which a JSON
// import refuses.
import vectorsText from './form-templates-v1.json?raw';

/** @type {any} */
const vectors = JSON.parse(vectorsText);

/** @param {string} base64 */
const bytesOf = (base64) => Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));

/** a vector of `files`, as bytes */
function fileBytes(/** @type {any} */ file) {
	if (file.bytesBase64) return bytesOf(file.bytesBase64);
	const from = bytesOf(vectors.files.find((f) => f.name === file.bytesFrom).bytesBase64);
	const out = new Uint8Array(file.padWithSpacesTo).fill(0x20);
	out.set(from);
	return out;
}

/** the outcome of a check as the vectors write it @param {() => unknown} run */
async function outcome(run) {
	try {
		await run();
		return 'ok';
	} catch (error) {
		if (error instanceof TemplateRefused) return 'template-invalid';
		throw error;
	}
}

describe('form templates: the spec’s test vectors', () => {
	it('the countries are the ones a card knows', () => {
		const expected = [...vectors.countries.officiallyAssigned, ...vectors.countries.alsoAccepted];
		expect([...COUNTRIES].sort()).toEqual(expected.sort());
	});

	for (const file of vectors.files) {
		it(`file ${file.name}: ${file.expected}`, async () => {
			const bytes = fileBytes(file);
			expect(bytes.length).toBe(file.size);
			const got = await outcome(() => checkTemplate(readTemplateFile(bytes)));
			expect(got).toBe(file.expected === 'valid' ? 'ok' : 'template-invalid');
		});
	}

	for (const cid of vectors.cids) {
		it(`cid ${cid.name}: ${cid.expected}`, async () => {
			const block = fileBytes(vectors.files.find((f) => f.name === cid.block));
			const got = await outcome(() => checkTemplateCid(cid.cid, block));
			expect(got).toBe(cid.expected === 'accepted' ? 'ok' : 'template-invalid');
		});
	}

	for (const vector of vectors.templates) {
		it(`template ${vector.name}: ${vector.expected}`, async () => {
			if (vector.expected === 'valid') {
				const { font } = checkTemplate(structuredClone(vector.template));
				expect(font).toBe(/** @type {any} */ (vector).font ?? null);
			} else {
				expect(await outcome(() => checkTemplate(structuredClone(vector.template)))).toBe(
					'template-invalid'
				);
			}
		});
	}

	for (const vector of vectors.values) {
		it(`values ${vector.name}: ${vector.expected}`, async () => {
			const { template } = checkTemplate(
				structuredClone(vectors.templates.find((t) => t.name === vector.template).template)
			);
			const got = await outcome(() => checkFormValues(template, structuredClone(vector.values)));
			expect(got).toBe(vector.expected === 'accepted' ? 'ok' : 'template-invalid');
		});
	}

	for (const vector of vectors.intro) {
		it(`intro ${vector.name}`, () => {
			expect(introOf(vector.intro, vector.inviter)).toBe(vector.expected);
		});
	}
});

describe('form templates in deContact', () => {
	const minimal = vectors.templates.find((t) => t.name === 'minimal').template;
	const full = vectors.templates.find((t) => t.name === 'full').template;

	it('a refusal names the rule and where', () => {
		const broken = { ...structuredClone(minimal), extra: true };
		try {
			checkTemplate(broken);
			throw new Error('not refused');
		} catch (error) {
			expect(error).toBeInstanceOf(TemplateRefused);
			expect(/** @type {any} */ (error).rule).toBe('unknown-member');
			expect(/** @type {any} */ (error).at).toBe('/extra');
		}
	});

	it('the CID of a file is the one other apps ask with, and reads back', async () => {
		const bytes = new TextEncoder().encode(JSON.stringify(minimal));
		const cid = await templateCidOf(bytes);
		expect(cid).toMatch(/^bagaaiera[a-z2-7]+$/);
		const { template } = await readTemplate(cid, bytes);
		expect(template.name).toEqual(minimal.name);
		await expect(readTemplate(cid, new TextEncoder().encode('{}'))).rejects.toThrow(
			TemplateRefused
		);
	});

	it('the language best matching the browser, else the default', () => {
		const { template } = checkTemplate(structuredClone(full));
		expect(formLanguage(template, ['en-GB', 'de'])).toBe('en');
		expect(formLanguage(template, ['fr', 'de-AT'])).toBe('de');
		expect(formLanguage(template, ['fr'])).toBe(template.lang);
		expect(formLanguage(template, [])).toBe(template.lang);
	});

	it('a text in a language it lacks falls back to the default', () => {
		expect(textIn({ en: ' Save ', de: 'Speichern' }, 'de', 'en')).toBe('Speichern');
		expect(textIn({ en: ' Save ' }, 'de', 'en')).toBe('Save');
		expect(textIn(undefined, 'de', 'en')).toBe('');
	});

	it('a stopped match fails the value', () => {
		const { template } = checkTemplate(structuredClone(full));
		const values = structuredClone(vectors.values.find((v) => v.name === 'all-fields').values);
		expect(() => checkFormValues(template, values, { matches: () => false })).toThrow(
			'value-pattern-mismatch'
		);
	});
});
