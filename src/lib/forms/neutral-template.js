/**
 * deContact's own form template (extensions/contacts.md: a provider SHOULD ship a neutral
 * one): the example of the spec's "Format", in the languages of the app, its words from the
 * catalogues (`formLink.template`). Its file is this object as JSON without white space, so
 * its CID stays the same from build to build; a new text there makes a new template.
 */
import { CATALOGUES_BRANDED } from '#lib/i18n/catalogues.js';
import { templateCidOf } from './form-template.js';

/** @param {'name' | 'title' | 'intro' | 'button'} key */
const inEach = (key) =>
	Object.fromEntries(
		Object.entries(CATALOGUES_BRANDED).map(([lang, catalogue]) => [
			lang,
			/** @type {any} */ (catalogue).formLink.template[key]
		])
	);

export const NEUTRAL_TEMPLATE = Object.freeze({
	v: 1,
	kind: 'form-template',
	lang: 'en',
	name: inEach('name'),
	fields: [
		{ field: 'name', required: true },
		{ field: 'organization', required: false },
		{ field: 'street', required: false },
		{ field: 'postalCode', required: false },
		{ field: 'city', required: false },
		{ field: 'country', required: false },
		{ field: 'email', required: true },
		{ field: 'phone', required: false }
	],
	texts: { title: inEach('title'), intro: inEach('intro'), button: inEach('button') }
});

/** the template's file */
export const neutralTemplateFile = () => new TextEncoder().encode(JSON.stringify(NEUTRAL_TEMPLATE));

/** @type {Promise<string> | undefined} */
let cid;
/** the template's CID, as an app asks for a link with it */
export const neutralTemplateCid = () => (cid ??= templateCidOf(neutralTemplateFile()));
