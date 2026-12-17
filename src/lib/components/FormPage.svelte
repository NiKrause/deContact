<script>
	/**
	 * @component The page behind a form link (lib/forms; extensions/contacts.md of UCEP,
	 * "The form page"): somebody without an address book here adds their card to the
	 * inviter's. No passkey, no address book: a key for this one form, and blocks and the
	 * link's mailbox in memory only (p2p-operations.js watchFormLink).
	 *
	 * 1. The inviter's offer arrives from the relay: her card, the template, when the link
	 *    expires. The template must be the very one its CID names (form-template.js).
	 * 2. Her card, then the template's form: in its language (the first of the reader's that it
	 *    speaks, else its own) and its look, and a line of the app's own under it: the details
	 *    are kept in the inviter's address book.
	 * 3. "Save": the values are checked as the inviter's app will check them (the patterns in
	 *    a worker, pattern-match.js), sealed to her, and left in the link's mailbox. Once a
	 *    relay holds them, nothing of the form stays here (forgetForm).
	 *
	 * The link expired, was used or cancelled: said so, and no form. A link whose offer does
	 * not arrive keeps the page waiting, and says why that can take a moment.
	 */
	import { onDestroy } from 'svelte';
	import { Button, InlineLoading, InlineNotification, TextInput } from 'carbon-components-svelte';
	import { did, query } from '../../routes/router.js';
	import { formLinkParts } from '#lib/forms/form-link.js';
	import {
		FIELD_LIMITS,
		MAX_EXTRA_VALUE,
		checkFormValues,
		formLanguage,
		introOf,
		readTemplate,
		textIn
	} from '#lib/forms/form-template.js';
	import { patternAnswers } from '#lib/forms/pattern-match.js';
	import { nameOf } from '#lib/forms/form-card.js';
	import { forgetForm, sendFormValues, watchFormLink } from '#lib/network/p2p-operations.js';
	import { entriesOf } from '#lib/card/entries.js';
	import { fullNameOf } from '#lib/card-template/fields.js';
	import { LOCALES, language, textIn as appText } from '#lib/i18n/index.js';
	import BusinessCard from './BusinessCard.svelte';
	import CountryPicker from './CountryPicker.svelte';

	/** the two parts of a name, each as long as the spec allows */
	const NAME_PART = 100;

	const link = formLinkParts($did, $query);

	/** @type {{ template: string, file: Uint8Array, card: any, expiresAt: number } | undefined} */
	let offer = $state();
	/** @type {'used' | 'cancelled' | undefined} */
	let closed = $state();
	/** @type {import('#lib/forms/form-template.js').FormTemplate | undefined} */
	let template = $state();
	let font = $state('sans-serif');
	/** the offer's template does not check out */
	let broken = $state(false);
	/** @type {'form' | 'sending' | 'sent' | 'failed'} */
	let phase = $state('form');
	/** @type {Record<string, string>} */
	let values = $state({});
	/** @type {Record<string, string>} */
	let extras = $state({});
	let given = $state('');
	let family = $state('');
	/** where the values do not fit: the field (`/email`, `/extras/<key>`), and the rule */
	let problem = $state(/** @type {{ at: string, rule: string } | undefined} */ (undefined));

	const stop = link
		? watchFormLink(link.inviter, link.key, async (state) => {
				closed ??= state.closed;
				if (!state.offer || offer) return;
				offer = state.offer;
				try {
					const read = await readTemplate(offer.template, offer.file);
					template = read.template;
					font = read.font ?? 'sans-serif';
				} catch (error) {
					console.log('the template of the form link does not check out:', error?.message);
					broken = true;
				}
			})
		: () => {};
	onDestroy(stop);

	/** the form's language: the first the reader reads that the template speaks */
	const lang = $derived(
		template
			? formLanguage(template, [$language, ...(globalThis.navigator?.languages ?? [])])
			: $language
	);
	/** the app's own words in the form's language where the app speaks it */
	const chrome = $derived(LOCALES.includes(/** @type {any} */ (lang)) ? lang : $language);
	/** @param {string} key @param {Record<string, any>} [more] */
	const say = (key, more) => appText(chrome, key, more);

	const inviterEntries = $derived(offer ? entriesOf(offer.card) : undefined);
	const inviterName = $derived(
		inviterEntries ? fullNameOf(inviterEntries) || inviterEntries.organization || '' : ''
	);
	const expired = $derived(offer ? offer.expiresAt <= Date.now() : false);

	/** what the page shows */
	const shown = $derived(
		!link
			? 'invalid'
			: phase === 'sent'
				? 'sent'
				: closed
					? closed
					: !offer
						? 'waiting'
						: broken
							? 'broken'
							: expired
								? 'expired'
								: template
									? 'form'
									: 'waiting'
	);

	/** @param {string} at */
	const invalid = (at) => problem?.at === at;
	/** @param {string} at */
	const problemText = (at) => (problem?.at === at ? say(`formLink.problem.${problem.rule}`) : '');

	/** the values as the template asks for them; empty ones are left out */
	function filled() {
		/** @type {Record<string, any>} */
		const out = {};
		for (const { field } of template?.fields ?? []) {
			const value = field === 'name' ? nameOf({ given, family }) : (values[field] ?? '').trim();
			if (value) out[field] = value;
		}
		const extra = Object.fromEntries(
			(template?.extras ?? [])
				.map((x) => [x.key, (extras[x.key] ?? '').trim()])
				.filter(([, value]) => value)
		);
		if (Object.keys(extra).length > 0) out.extras = extra;
		return out;
	}

	/** @param {SubmitEvent} event */
	async function save(event) {
		event.preventDefault();
		if (!template || !link || phase === 'sending') return;
		const out = filled();
		try {
			checkFormValues(template, out, { matches: await patternAnswers(template, out) });
		} catch (error) {
			const at = /** @type {any} */ (error)?.at ?? '';
			problem = { at, rule: /** @type {any} */ (error)?.rule ?? 'wrong-type' };
			document.getElementById(`form-field-${at.split('/').pop()}`)?.focus();
			return;
		}
		problem = undefined;
		phase = 'sending';
		const asksName = template.fields.some((f) => f.field === 'name');
		const held = await sendFormValues(link.inviter, link.key, {
			values: out,
			lang,
			...(asksName ? { parts: { given: given.trim(), family: family.trim() } } : {})
		}).catch((error) => {
			console.log('could not leave the values of the form:', error?.message);
			return false;
		});
		phase = held ? 'sent' : 'failed';
		if (held) {
			stop();
			await forgetForm();
		}
	}

	/** @param {string} field */
	const labelOf = (field) => say(`formLink.field.${field}`);
	/** @param {boolean} required */
	const optional = (required) => (required ? '' : ` ${say('formLink.optional')}`);
</script>

<section
	class="form-page font-{font}"
	class:with-look={Boolean(template?.look?.colors)}
	style:--form-background={template?.look?.colors?.background}
	style:--form-text={template?.look?.colors?.text}
	style:--form-accent={template?.look?.colors?.accent}
	lang={shown === 'form' ? lang : chrome}
	data-testid="form-page"
	data-state={shown}
>
	{#if shown === 'invalid'}
		<h2>{say('formLink.invalid.title')}</h2>
		<p>{say('formLink.invalid.text')}</p>
	{:else if shown === 'waiting'}
		<InlineLoading description={say('formLink.waiting')} />
		<p class="note">{say('formLink.waitingWhy')}</p>
	{:else if shown === 'sent'}
		<h2>{say('formLink.sent.title')}</h2>
		<p data-testid="form-sent">{say('formLink.sent.text', { name: inviterName })}</p>
	{:else if shown === 'used' || shown === 'cancelled' || shown === 'expired' || shown === 'broken'}
		<h2>{say(`formLink.${shown}.title`)}</h2>
		<p data-testid="form-closed">{say(`formLink.${shown}.text`, { name: inviterName })}</p>
	{:else if template && offer}
		<div class="inviter">
			<BusinessCard card={offer.card} size="small" testid="form-inviter-card" />
		</div>
		<form class="form" onsubmit={save} novalidate>
			<h2>{textIn(template.texts.title, lang, template.lang)}</h2>
			<p class="intro">
				{introOf(textIn(template.texts.intro, lang, template.lang), {
					name: inviterName,
					organization: inviterEntries?.organization
				})}
			</p>
			{#each template.fields as { field, required } (field)}
				{#if field === 'name'}
					<div class="pair">
						<TextInput
							id="form-field-name"
							labelText={labelOf('givenName') + optional(required)}
							bind:value={given}
							maxlength={NAME_PART}
							autocomplete="given-name"
							invalid={invalid('/name')}
							invalidText={problemText('/name')}
						/>
						<TextInput
							labelText={labelOf('familyName') + optional(required)}
							bind:value={family}
							maxlength={NAME_PART}
							autocomplete="family-name"
						/>
					</div>
				{:else if field === 'country'}
					<CountryPicker
						id="form-field-country"
						labelText={labelOf('country') + optional(required)}
						bind:value={values.country}
						locale={chrome}
						autocomplete="country-name"
					/>
					{#if invalid('/country')}<p class="problem">{problemText('/country')}</p>{/if}
				{:else}
					<TextInput
						id="form-field-{field}"
						type={field === 'email' ? 'email' : field === 'phone' ? 'tel' : 'text'}
						labelText={labelOf(field) + optional(required)}
						bind:value={values[field]}
						maxlength={/** @type {any} */ (FIELD_LIMITS)[field]}
						autocomplete={/** @type {any} */ ({
							organization: 'organization',
							title: 'organization-title',
							street: 'street-address',
							postalCode: 'postal-code',
							city: 'address-level2',
							region: 'address-level1',
							email: 'email',
							phone: 'tel'
						})[field] ?? 'off'}
						invalid={invalid(`/${field}`)}
						invalidText={problemText(`/${field}`)}
					/>
				{/if}
			{/each}
			{#each template.extras ?? [] as extra (extra.key)}
				<TextInput
					id="form-field-{extra.key}"
					type={extra.kind === 'email' ? 'email' : 'text'}
					labelText={textIn(extra.label, lang, template.lang) + optional(extra.required)}
					helperText={extra.hint ? textIn(extra.hint, lang, template.lang) : ''}
					bind:value={extras[extra.key]}
					maxlength={MAX_EXTRA_VALUE}
					invalid={invalid(`/extras/${extra.key}`)}
					invalidText={problemText(`/extras/${extra.key}`)}
				/>
			{/each}
			<p class="note" data-testid="form-provider-note">
				{say('formLink.kept', { name: inviterName })}
			</p>
			{#if phase === 'failed'}
				<InlineNotification
					kind="error"
					lowContrast
					hideCloseButton
					title={say('formLink.failed')}
				/>
			{/if}
			<div class="actions">
				{#if phase === 'sending'}
					<InlineLoading description={say('formLink.sending')} />
				{:else}
					<Button type="submit" data-testid="form-save">
						{textIn(template.texts.button, lang, template.lang)}
					</Button>
				{/if}
			</div>
			{#if template.look?.footer}
				<footer class="footer">
					{#if template.look.footer.text}
						<span>{textIn(template.look.footer.text, lang, template.lang)}</span>
					{/if}
					{#if template.look.footer.link}
						<a href={template.look.footer.link.url} target="_blank" rel="noopener noreferrer">
							{textIn(template.look.footer.link.label, lang, template.lang)}
						</a>
					{/if}
				</footer>
			{/if}
		</form>
	{/if}
</section>

<style>
	.form-page {
		max-width: 34rem;
		margin: 0 auto;
		padding: clamp(4.5rem, 10vh, 6rem) 1rem 2rem;
	}
	.with-look .form {
		background: var(--form-background);
		color: var(--form-text);
		padding: 1.5rem;
		border-radius: 0.75rem;
	}
	.with-look .form :global(.bx--label),
	.with-look .form :global(.bx--form__helper-text),
	.with-look .form .note {
		color: var(--form-text);
	}
	.with-look .form :global(.bx--btn--primary) {
		background: var(--form-accent);
		color: var(--form-background);
	}
	.with-look .form a {
		color: var(--form-accent);
	}
	.font-serif {
		font-family: Georgia, 'Times New Roman', serif;
	}
	.font-monospace {
		font-family: ui-monospace, Menlo, Consolas, monospace;
	}
	.font-rounded {
		font-family: ui-rounded, 'Arial Rounded MT Bold', system-ui, sans-serif;
	}
	.form-page :global(input) {
		font-family: inherit;
	}
	.inviter {
		display: flex;
		justify-content: center;
		margin-bottom: 1.5rem;
	}
	.form {
		display: flex;
		flex-direction: column;
		gap: 1rem;
	}
	.pair {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 1rem;
	}
	@media (max-width: 30rem) {
		.pair {
			grid-template-columns: 1fr;
		}
	}
	.intro,
	.note {
		margin: 0;
	}
	.note {
		font-size: 0.875rem;
		opacity: 0.85;
	}
	.problem {
		color: var(--cds-text-error, #da1e28);
		font-size: 0.75rem;
		margin: -0.75rem 0 0;
	}
	.footer {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem 1rem;
		font-size: 0.75rem;
		border-top: 1px solid currentColor;
		padding-top: 0.75rem;
	}
</style>
