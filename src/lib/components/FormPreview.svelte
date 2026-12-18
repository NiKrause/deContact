<script>
	/**
	 * @component A form template as its form will look (lib/forms), to read, not to fill in:
	 * its title, intro, fields, extra fields, button and footer, in its look and in the language
	 * given. Settings → Form links and the question whether to add an app's template show it.
	 */
	import { introOf, textIn } from '#lib/forms/form-template.js';
	import { LOCALES, language, textIn as appText } from '#lib/i18n/index.js';

	/**
	 * @type {{ template: import('#lib/forms/form-template.js').FormTemplate, font?: string,
	 *   lang?: string, inviter?: { name?: string, organization?: string }, testid?: string }}
	 */
	let {
		template,
		font = 'sans-serif',
		lang = undefined,
		inviter = {},
		testid = 'form-preview'
	} = $props();

	const shown = $derived(lang ?? template.lang);
	const chrome = $derived(LOCALES.includes(/** @type {any} */ (shown)) ? shown : $language);
	/** @param {string} key */
	const say = (key) => appText(chrome, key);
	/** @param {Record<string, string>} text */
	const inShown = (text) => textIn(text, shown, template.lang);
	/** @param {boolean} required */
	const optional = (required) => (required ? '' : ` ${say('formLink.optional')}`);
	/** the host the footer link leads to: said, as the spec asks */
	const footerHost = $derived.by(() => {
		try {
			return template.look?.footer?.link ? new URL(template.look.footer.link.url).host : '';
		} catch {
			return '';
		}
	});
</script>

<div
	class="preview font-{font}"
	class:with-look={Boolean(template.look?.colors)}
	style:--form-background={template.look?.colors?.background}
	style:--form-text={template.look?.colors?.text}
	style:--form-accent={template.look?.colors?.accent}
	lang={shown}
	data-testid={testid}
>
	<strong class="title">{inShown(template.texts.title)}</strong>
	<p>{introOf(inShown(template.texts.intro), inviter)}</p>
	<ul class="fields">
		{#each template.fields as { field, required } (field)}
			<li>{say(`formLink.field.${field}`)}{optional(required)}</li>
		{/each}
		{#each template.extras ?? [] as extra (extra.key)}
			<li>
				{inShown(extra.label)}{optional(extra.required)}
				{#if extra.hint}<span class="hint">· {inShown(extra.hint)}</span>{/if}
			</li>
		{/each}
	</ul>
	<span class="button">{inShown(template.texts.button)}</span>
	{#if template.look?.footer}
		<p class="footer">
			{#if template.look.footer.text}{inShown(template.look.footer.text)}{/if}
			{#if footerHost}
				<span data-testid="{testid}-footer-host"
					>{inShown(template.look.footer.link?.label ?? {})} → {footerHost}</span
				>
			{/if}
		</p>
	{/if}
</div>

<style>
	.preview {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
		border: 1px solid var(--cds-border-subtle, #e0e0e0);
		border-radius: 0.5rem;
		padding: 0.75rem 1rem;
		font-size: 0.875rem;
	}
	.with-look {
		background: var(--form-background);
		color: var(--form-text);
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
	.title {
		font-size: 1rem;
	}
	p {
		margin: 0;
	}
	.fields {
		list-style: disc;
		padding-left: 1.25rem;
		margin: 0;
	}
	.hint,
	.footer {
		opacity: 0.85;
		font-size: 0.75rem;
	}
	.button {
		align-self: flex-start;
		padding: 0.25rem 0.75rem;
		border-radius: 0.25rem;
		background: var(--form-accent, var(--cds-interactive-01, #0f62fe));
		color: var(--form-background, #fff);
	}
	.footer {
		display: flex;
		flex-wrap: wrap;
		gap: 0.25rem 0.75rem;
	}
</style>
