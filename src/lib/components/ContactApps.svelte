<script>
	/**
	 * @component The apps a contact shows us (#341, lib/card/card-apps.js), on their page below
	 * their details: an offer, in words. Nothing is dialled and nothing connects by itself.
	 *
	 * - The entries come with the contact's card, from any app, so they are checked as read
	 *   (appsOf): one that is no provider link with a name is not shown. The name and what the
	 *   app offers are text; the link is only copied, never opened.
	 * - What an entry says is what the contact wrote. Whether the app is theirs, and whether it
	 *   offers what the link says, an app of ours finds out when it connects, which needs the
	 *   person on the other side.
	 */
	import { Button } from 'carbon-components-svelte';
	import { _ } from '#lib/i18n/index.js';
	import { appsOf } from '#lib/card/card-apps.js';

	/** @type {{ card: any, name?: string }} card: the contact's; name: what we call them */
	let { card, name = '' } = $props();

	const apps = $derived(appsOf(card?.apps));
	/** the link copied last */
	let copied = $state('');

	/** @param {string} link */
	async function copy(link) {
		await navigator.clipboard.writeText(link);
		copied = link;
	}
</script>

{#if apps.length > 0}
	<section class="their-apps" data-testid="contact-apps">
		<h4>{name ? $_('cardApps.theirs.title', { name }) : $_('cardApps.theirs.titleNameless')}</h4>
		<p class="hint">{$_('cardApps.theirs.help')}</p>
		<ul>
			{#each apps as app (app.link)}
				<li data-testid="contact-app">
					<div class="what">
						<span class="name" data-testid="contact-app-name">{app.label}</span>
						<span class="line"
							>{$_('cardApps.offers', { extensions: app.extensionIds.join(', ') })}</span
						>
					</div>
					<Button
						kind="ghost"
						size="small"
						on:click={() => copy(app.link)}
						data-testid="contact-app-copy"
						>{copied === app.link
							? $_('cardApps.theirs.copied')
							: $_('cardApps.theirs.copy')}</Button
					>
				</li>
			{/each}
		</ul>
	</section>
{/if}

<style>
	.their-apps {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
		min-width: 0;
		padding: 0.75rem 1rem;
		background: var(--cds-layer-01, #262626);
	}
	h4 {
		font-size: 1rem;
		font-weight: 600;
		overflow-wrap: anywhere;
	}
	.hint,
	.line {
		font-size: 0.875rem;
	}
	.hint {
		color: var(--cds-text-secondary, #c6c6c6);
	}
	li {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 0.125rem 0.75rem;
		padding-top: 0.5rem;
		border-top: 1px solid var(--cds-border-subtle, #e0e0e0);
	}
	/* the name above what the app offers; the button beside them, below where there is no room */
	.what {
		display: flex;
		flex-direction: column;
		flex: 1 1 10rem;
		min-width: 0;
	}
	.name {
		font-weight: 600;
		overflow-wrap: anywhere;
	}
	.line {
		overflow-wrap: anywhere;
	}
</style>
