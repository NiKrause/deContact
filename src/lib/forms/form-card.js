/**
 * The card a form makes (extensions/contacts.md, "The form page"): from the values a new
 * contact entered, as the inviter's app builds it once it checked them against the template
 * (form-template.js checkFormValues). It never takes a card from outside, only values.
 *
 * - The name: the form asks for the given and the family name apart (the spec allows it); the
 *   template's `name` is the two joined. Values whose parts do not make up the name keep the
 *   name whole as the family name.
 * - The address, the e-mail address and the phone number are the card's first, labelled work.
 * - Extra fields keep their key, the value, and the label in the language the form was shown in.
 *
 * Pure.
 */
import { textIn } from './form-template.js';

/**
 * The name a form's two fields make, as the template's `name`.
 *
 * @param {{ given?: string, family?: string }} parts
 */
export const nameOf = ({ given = '', family = '' } = {}) =>
	[given.trim(), family.trim()].filter(Boolean).join(' ');

/** @param {unknown} value */
const trimmed = (value) => (typeof value === 'string' ? value.trim() : '');

/**
 * @param {import('./form-template.js').FormTemplate} template checked
 * @param {Record<string, any>} values checked against it
 * @param {{ lang: string, parts?: { given?: string, family?: string } }} shown the form's
 *   language, and the two parts of the name as they were entered
 */
export function cardOfForm(template, values, { lang, parts }) {
	const name = trimmed(values.name);
	const fromParts = parts && nameOf(parts) === name;
	const firstName = fromParts ? trimmed(parts?.given) : '';
	const lastName = fromParts ? trimmed(parts?.family) : name;
	const address = {
		street: trimmed(values.street),
		postalCode: trimmed(values.postalCode),
		city: trimmed(values.city),
		region: trimmed(values.region),
		countryRegion: trimmed(values.country)
	};
	const hasAddress = Object.values(address).some(Boolean);
	const email = trimmed(values.email);
	const phone = trimmed(values.phone);
	const given = values.extras ?? {};
	const extras = (template.extras ?? [])
		.filter((extra) => trimmed(given[extra.key]) !== '')
		.map((extra) => ({
			key: extra.key,
			label: textIn(extra.label, lang, template.lang),
			value: trimmed(given[extra.key])
		}));
	return {
		firstName,
		lastName,
		organization: trimmed(values.organization),
		title: trimmed(values.title),
		addresses: hasAddress
			? [
					{
						label: 'work',
						street: address.street,
						postalCode: address.postalCode,
						city: address.city,
						countryRegion: address.countryRegion,
						...(address.region ? { region: address.region } : {})
					}
				]
			: [],
		emails: email ? [{ label: 'work', value: email }] : [],
		phones: phone ? [{ label: 'work', value: phone }] : [],
		social: [],
		...(extras.length > 0 ? { extras } : {})
	};
}
