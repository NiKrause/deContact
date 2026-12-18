<script>
	/**
	 * @component Settings → Form links (lib/forms): the templates added for this address book,
	 * a link made from one, and the links that are open or were used lately.
	 *
	 * - A template is added by its CID (from peers over bitswap) or as a file; deContact's own
	 *   is there from the start. Removing one leaves the links made from it working.
	 * - "Make a link" makes one for the template, as an app would ask for it; the link shows
	 *   once, to copy. An open link can be copied again, and cancelled.
	 */
	import {
		Button,
		FileUploaderButton,
		InlineNotification,
		Tag,
		TextInput
	} from 'carbon-components-svelte';
	import { _, language } from '#lib/i18n/index.js';
	import { formLinks, formTemplates } from '#lib/forms/forms-state.js';
	import { textIn } from '#lib/forms/form-template.js';
	import { session } from '#lib/identity/session.js';
	import FormPreview from './FormPreview.svelte';
	import {
		addFormTemplateByCid,
		addressOfFormLink,
		addFormTemplateFile,
		cancelFormLink,
		makeFormLink,
		removeFormTemplate
	} from '#lib/network/p2p-operations.js';

	let cidText = $state('');
	let adding = $state(false);
	/** what went wrong in adding: a sentence */
	let problem = $state('');
	/** the link just made, to copy */
	let made = $state(/** @type {{ cid: string, link: string } | undefined} */ (undefined));
	let copied = $state('');
	/** the template whose form shows */
	let previewed = $state('');

	/** @param {unknown} error */
	function problemOf(error) {
		const rule = /** @type {any} */ (error)?.rule;
		const at = /** @type {any} */ (error)?.at;
		if (rule === 'template-unreachable') return $_('formLink.settings.unreachable');
		if (typeof rule === 'string' && rule.startsWith('cid-')) return $_('formLink.settings.notACid');
		if (rule) return $_('formLink.settings.refused', { rule: at ? `${rule} ${at}` : rule });
		return $_('formLink.settings.addFailed');
	}

	async function addByCid() {
		if (!cidText.trim() || adding) return;
		adding = true;
		problem = '';
		try {
			await addFormTemplateByCid(cidText);
			cidText = '';
		} catch (error) {
			problem = problemOf(error);
		} finally {
			adding = false;
		}
	}

	/** @param {CustomEvent<readonly File[]>} event */
	async function addFile(event) {
		const file = event.detail[0];
		if (!file || adding) return;
		adding = true;
		problem = '';
		try {
			await addFormTemplateFile(new Uint8Array(await file.arrayBuffer()));
		} catch (error) {
			problem = problemOf(error);
		} finally {
			adding = false;
		}
	}

	/** @param {string} cid */
	async function makeLink(cid) {
		const { link } = await makeFormLink({ cid });
		made = { cid, link };
	}

	/** @param {string} link */
	async function copy(link) {
		await navigator.clipboard?.writeText(link).catch(() => {});
		copied = link;
	}

	/** @param {number} at */
	const dateOf = (at) =>
		new Date(at).toLocaleDateString($language, { day: 'numeric', month: 'long' });
	/** @param {Record<string, string>} name */
	const nameIn = (name) => textIn(name, $language, Object.keys(name)[0]);
	/** @param {import('#lib/forms/form-store.js').FormLink} link */
	const linkState = (link) =>
		link.state === 'used'
			? $_('formLink.settings.used', { date: dateOf(link.closedAt ?? link.createdAt) })
			: link.state === 'cancelled'
				? $_('formLink.settings.cancelled')
				: link.expiresAt <= Date.now()
					? $_('formLink.settings.expired')
					: $_('formLink.settings.openUntil', { date: dateOf(link.expiresAt) });
</script>

<div class="forms-settings" data-testid="forms-settings">
	<p class="intro">{$_('formLink.settings.intro')}</p>
	{#if $session?.temporary}
		<p>{$_('formLink.settings.notSecured')}</p>
	{:else}
		<h4>{$_('formLink.settings.templates')}</h4>
		<ul class="templates" data-testid="form-templates">
			{#each $formTemplates as kept (kept.cid)}
				<li data-testid="form-template" data-cid={kept.cid}>
					<div class="head">
						<strong>{nameIn(kept.template.name)}</strong>
						{#if kept.builtin}<Tag size="sm" type="cool-gray">{$_('formLink.settings.builtin')}</Tag
							>{/if}
					</div>
					<p class="fields">
						{[
							...kept.template.fields.map((f) => $_(`formLink.field.${f.field}`)),
							...(kept.template.extras ?? []).map((x) =>
								textIn(x.label, $language, kept.template.lang)
							)
						].join(' · ')}
					</p>
					<code class="cid">{kept.cid}</code>
					<div class="buttons">
						<Button size="small" kind="tertiary" on:click={() => makeLink(kept.cid)}>
							{$_('formLink.settings.makeLink')}
						</Button>
						<Button
							size="small"
							kind="ghost"
							on:click={() => (previewed = previewed === kept.cid ? '' : kept.cid)}
						>
							{previewed === kept.cid
								? $_('formLink.settings.hidePreview')
								: $_('formLink.settings.preview')}
						</Button>
						<Button size="small" kind="ghost" on:click={() => removeFormTemplate(kept.cid)}>
							{$_('formLink.settings.remove')}
						</Button>
					</div>
					{#if previewed === kept.cid}
						<FormPreview template={kept.template} font={kept.font} lang={$language} />
					{/if}
					{#if made?.cid === kept.cid}
						<div class="made" data-testid="form-link-made">
							<TextInput readonly labelText={$_('formLink.settings.link')} value={made.link} />
							<Button size="small" kind="secondary" on:click={() => made && copy(made.link)}>
								{copied === made.link
									? $_('formLink.settings.copied')
									: $_('formLink.settings.copy')}
							</Button>
						</div>
					{/if}
				</li>
			{:else}
				<li class="none">{$_('formLink.settings.noTemplates')}</li>
			{/each}
		</ul>

		<div class="add">
			<TextInput
				labelText={$_('formLink.settings.cid')}
				helperText={$_('formLink.settings.cidHelp')}
				bind:value={cidText}
				data-testid="form-template-cid"
			/>
			<div class="buttons">
				<Button size="small" disabled={adding || !cidText.trim()} on:click={addByCid}>
					{$_('formLink.settings.add')}
				</Button>
				<FileUploaderButton
					size="small"
					kind="ghost"
					accept={['.json', 'application/json']}
					labelText={$_('formLink.settings.addFile')}
					disableLabelChanges
					disabled={adding}
					on:change={addFile}
				/>
			</div>
			{#if problem}
				<InlineNotification kind="error" lowContrast hideCloseButton title={problem} />
			{/if}
		</div>

		<h4>{$_('formLink.settings.links')}</h4>
		<ul class="links" data-testid="form-links">
			{#each $formLinks as link (link.id)}
				<li data-testid="form-link" data-state={link.state}>
					<div class="head">
						<strong>{link.label || nameIn(link.name)}</strong>
						{#if link.app}<span class="app">{$_('formLink.settings.byApp', { app: link.app })}</span
							>{/if}
					</div>
					<p class="state">{linkState(link)}</p>
					{#if link.state === 'open' && link.expiresAt > Date.now()}
						<div class="buttons">
							<Button size="small" kind="ghost" on:click={() => copy(addressOfFormLink(link))}>
								{copied === addressOfFormLink(link)
									? $_('formLink.settings.copied')
									: $_('formLink.settings.copy')}
							</Button>
							<Button size="small" kind="danger-ghost" on:click={() => cancelFormLink(link.id)}>
								{$_('formLink.settings.cancel')}
							</Button>
						</div>
					{/if}
				</li>
			{:else}
				<li class="none">{$_('formLink.settings.noLinks')}</li>
			{/each}
		</ul>
	{/if}
</div>

<style>
	.forms-settings {
		display: flex;
		flex-direction: column;
		gap: 1rem;
		max-width: 40rem;
	}
	ul {
		list-style: none;
		margin: 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
	}
	li:not(.none) {
		border: 1px solid var(--cds-border-subtle, #e0e0e0);
		border-radius: 0.5rem;
		padding: 0.75rem 1rem;
	}
	.head {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		flex-wrap: wrap;
	}
	.fields,
	.state,
	.app,
	.none {
		color: var(--cds-text-secondary, #525252);
		font-size: 0.875rem;
		margin: 0.25rem 0 0;
	}
	.cid {
		display: block;
		font-size: 0.75rem;
		overflow-wrap: anywhere;
		color: var(--cds-text-secondary, #525252);
		margin-top: 0.25rem;
	}
	.buttons {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
		margin-top: 0.5rem;
	}
	.made {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
		margin-top: 0.75rem;
	}
	h4 {
		margin-top: 0.5rem;
	}
</style>
