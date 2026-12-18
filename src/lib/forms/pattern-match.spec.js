import { describe, expect, it } from 'vitest';
import { checkFormValues, checkTemplate } from './form-template.js';
import { patternAnswers } from './pattern-match.js';

const template = checkTemplate({
	v: 1,
	kind: 'form-template',
	lang: 'en',
	name: { en: 'Branch' },
	fields: [{ field: 'organization', required: true }],
	extras: [
		{
			key: 'branch-code',
			kind: 'text',
			required: true,
			label: { en: 'Branch code' },
			pattern: '[0-9]{4}'
		}
	],
	texts: { title: { en: 'Your details' }, intro: { en: '{inviter} asks.' }, button: { en: 'Save' } }
}).template;

describe('patterns, matched before the values are checked', () => {
	it('asks each pattern once, with the trimmed value, and answers checkFormValues', async () => {
		/** @type {[string, string][]} */
		const asked = [];
		const matches = await patternAnswers(
			template,
			{ organization: 'Beispiel GmbH', extras: { 'branch-code': ' 0042 ' } },
			async (pattern, value) => {
				asked.push([pattern, value]);
				return new RegExp('^(?:[0-9]{4})$', 'v').test(value);
			}
		);
		expect(asked).toEqual([['[0-9]{4}', '0042']]);
		expect(() =>
			checkFormValues(
				template,
				{ organization: 'Beispiel GmbH', extras: { 'branch-code': ' 0042 ' } },
				{ matches }
			)
		).not.toThrow();
	});

	it('a match that was stopped, or never asked, fails', async () => {
		const stopped = await patternAnswers(
			template,
			{ organization: 'Beispiel GmbH', extras: { 'branch-code': '0042' } },
			async () => false
		);
		expect(() =>
			checkFormValues(
				template,
				{ organization: 'Beispiel GmbH', extras: { 'branch-code': '0042' } },
				{ matches: stopped }
			)
		).toThrow('value-pattern-mismatch');
		const none = await patternAnswers(
			template,
			{ organization: 'Beispiel GmbH' },
			async () => true
		);
		expect(() =>
			checkFormValues(
				template,
				{ organization: 'Beispiel GmbH', extras: { 'branch-code': '0042' } },
				{ matches: none }
			)
		).toThrow('value-pattern-mismatch');
	});
});
