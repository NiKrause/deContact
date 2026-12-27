<script>
	/**
	 * @component Settings → Connected apps → Apps on your business card (#341,
	 * lib/card/card-apps.js): the apps we show our contacts, so that their apps can offer to
	 * work with ours.
	 *
	 * - An app is added by the link it shows for sharing, pasted in, and a name. The link is
	 *   checked by the rules of `contacts` 0.4.0; nothing is dialled for it. An invitation to
	 *   connect is refused: it would let whoever reads the card connect.
	 * - Nobody sees an app until we tick who does: a circle, or the contacts in none. Each
	 *   change is saved at once, with our circles, and our card goes to our contacts again.
	 * - Whoever sees an app can find out whether it is open: the screen says so.
	 */
	import { Button, TextInput } from 'carbon-components-svelte';
	import { _ } from '#lib/i18n/index.js';
	import { circles } from '../../stores.js';
	import { circleName } from '#lib/card/circles.js';
	import {
		MAX_APP_LABEL,
		NO_CIRCLE,
		appFromInput,
		appLinkOf,
		withApp,
		withAudience,
		withoutApp
	} from '#lib/card/card-apps.js';
	import { saveCardApps } from '#lib/network/p2p-operations.js';

	let link = $state('');
	let label = $state('');
	/** @type {'' | 'invitation' | 'link' | 'extension' | 'label' | 'known' | 'full' | 'save'} why the last try failed */
	let problem = $state('');
	let saving = $state(false);

	const apps = $derived($circles.apps ?? []);
	/** who an app can be shown to: each circle, then the contacts in none */
	const audiences = $derived([
		...$circles.circles.map((circle) => ({ id: circle.id, name: circleName($_, circle) })),
		{ id: NO_CIRCLE, name: $_('cardApps.noCircle') }
	]);
	/** what a link says the app offers, as text */
	const offersOf = (/** @type {string} */ link) => (appLinkOf(link)?.extensionIds ?? []).join(', ');

	/** @param {{ link: string, label: string, to: string[] }[]} next */
	async function save(next) {
		saving = true;
		try {
			await saveCardApps(next);
			return true;
		} catch (failure) {
			console.log(
				'could not save the apps on our card:',
				/** @type {any} */ (failure)?.message ?? failure
			);
			problem = 'save';
			return false;
		} finally {
			saving = false;
		}
	}

	async function add() {
		problem = '';
		const made = appFromInput(link, label);
		if (!made.ok) {
			problem = made.problem;
			return;
		}
		const next = withApp(apps, made.app);
		if (!next.ok) {
			problem = next.problem;
			return;
		}
		// the form is free for the next app at once: saving also writes our card into every
		// contact's book, and what is typed meanwhile must not be cleared when that is done
		const typed = { link, label };
		link = '';
		label = '';
		// not saved: what was typed comes back, unless something else was typed since
		if (!(await save(next.apps)) && !link && !label) {
			link = typed.link;
			label = typed.label;
		}
	}

	/**
	 * @param {string} app its link
	 * @param {string} audience a circle's id, or NO_CIRCLE
	 * @param {HTMLInputElement} box the box that was ticked or unticked
	 */
	async function show(app, audience, box) {
		problem = '';
		const shown = box.checked;
		// not saved: the box says again what is saved
		if (!(await save(withAudience(apps, app, audience, shown)))) box.checked = !shown;
	}

	/** @param {string} app its link */
	async function remove(app) {
		problem = '';
		await save(withoutApp(apps, app));
	}
</script>

<div class="card-apps" data-testid="card-apps">
	<h4>{$_('cardApps.title')}</h4>
	<p class="hint">{$_('cardApps.intro')}</p>
	<p class="hint" data-testid="card-apps-online">{$_('cardApps.online')}</p>

	{#if apps.length === 0}
		<p class="hint" data-testid="card-apps-none">{$_('cardApps.none')}</p>
	{:else}
		<ul class="list">
			{#each apps as app (app.link)}
				<li data-testid="card-app">
					<span class="name" data-testid="card-app-name">{app.label}</span>
					<span class="line">{$_('cardApps.offers', { extensions: offersOf(app.link) })}</span>
					<fieldset class="audiences" disabled={saving}>
						<legend>{$_('cardApps.shownTo', { name: app.label })}</legend>
						{#each audiences as audience (audience.id)}
							<label>
								<input
									type="checkbox"
									checked={app.to.includes(audience.id)}
									onchange={(event) => show(app.link, audience.id, event.currentTarget)}
									data-testid="card-app-audience"
									data-audience={audience.id || 'none'}
								/>
								{audience.name}
							</label>
						{/each}
					</fieldset>
					<Button
						kind="ghost"
						size="small"
						disabled={saving}
						on:click={() => remove(app.link)}
						data-testid="card-app-remove"
						aria-label={$_('cardApps.removeNamed', { name: app.label })}
						>{$_('cardApps.remove')}</Button
					>
				</li>
			{/each}
		</ul>
	{/if}

	<form
		class="add"
		onsubmit={(event) => {
			event.preventDefault();
			void add();
		}}
	>
		<h5>{$_('cardApps.add.title')}</h5>
		<p class="hint">{$_('cardApps.add.help')}</p>
		<TextInput
			size="sm"
			labelText={$_('cardApps.add.link')}
			bind:value={link}
			autocomplete="off"
			spellcheck="false"
			data-testid="card-app-link"
		/>
		<TextInput
			size="sm"
			labelText={$_('cardApps.add.label')}
			placeholder={$_('cardApps.add.labelPlaceholder')}
			maxlength={MAX_APP_LABEL}
			bind:value={label}
			autocomplete="off"
			data-testid="card-app-label"
		/>
		{#if problem}<p class="hint problem" role="alert" data-testid="card-app-problem">
				{$_(`cardApps.problem.${problem}`)}
			</p>{/if}
		<div class="actions">
			<Button
				type="submit"
				size="small"
				disabled={saving || !link.trim() || !label.trim()}
				data-testid="card-app-add">{$_('cardApps.add.button')}</Button
			>
		</div>
	</form>
</div>

<style>
	.card-apps {
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
		min-width: 0;
		margin-top: 2rem;
		padding-top: 1.5rem;
		border-top: 1px solid var(--cds-border-subtle, #e0e0e0);
	}
	h4,
	h5 {
		font-size: 1rem;
		font-weight: 600;
	}
	.hint,
	.line,
	.audiences {
		font-size: 0.875rem;
	}
	.hint {
		color: var(--cds-text-secondary, #c6c6c6);
	}
	.problem {
		color: var(--cds-text-error, #da1e28);
	}
	.list > li {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 0.375rem;
		padding-top: 0.75rem;
		border-top: 1px solid var(--cds-border-subtle, #e0e0e0);
	}
	.name {
		font-weight: 600;
		overflow-wrap: anywhere;
	}
	.line {
		overflow-wrap: anywhere;
	}
	.audiences {
		display: flex;
		flex-wrap: wrap;
		gap: 0.25rem 1rem;
		min-width: 0;
		border: none;
	}
	.audiences legend {
		width: 100%;
		padding: 0;
		margin-bottom: 0.25rem;
		color: var(--cds-text-secondary, #c6c6c6);
	}
	.audiences label {
		display: inline-flex;
		align-items: center;
		gap: 0.375rem;
		min-height: 2rem;
	}
	.add {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
		padding: 1rem;
		border: 1px solid var(--cds-border-subtle, #e0e0e0);
	}
	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
	}
</style>
