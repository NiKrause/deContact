<script>
	/**
	 * @component Settings → Connected apps (lib/apps, docs/connected-apps.md): what a connected
	 * app may do, the two ways to connect one, and the apps connected, each with who uses it,
	 * what it may do, when it was connected and last used, and a way to disconnect it.
	 *
	 * - With a link: an invitation for one app, as a link and a QR code, for ten minutes.
	 * - With a code: for two minutes, apps that add this address book by its address may ask.
	 * Either way the app's request opens the pairing dialog (PairingRequest.svelte), which asks
	 * for the six digits the app shows. A temporary identity (#97) connects nothing: it is kept
	 * nowhere yet.
	 */
	import { Button } from 'carbon-components-svelte';
	import { _, formatDate, formatTime } from '#lib/i18n/index.js';
	import { session } from '#lib/identity/session.js';
	import { myAddressBook, orbitdb } from '../../stores.js';
	import {
		closePairingWindow,
		connectedApps,
		disconnectApp,
		inviteApp,
		openPairingWindow,
		pairingWindow,
		refreshConnectedApps,
		shortDid,
		whoIs
	} from '#lib/apps/apps.js';
	import QrCodeImage from './QrCodeImage.svelte';

	/** @type {{ uri: string, expiresAt: number } | undefined} the invitation on screen */
	let invitation = $state(undefined);
	/** @type {string | undefined} the address apps add this address book by, while the window is open */
	let address = $state(undefined);
	let copied = $state(false);
	/** @type {string | undefined} */
	let error = $state(undefined);

	const me = $derived($orbitdb?.identity?.id);
	// when each app was last used, as it is now
	$effect(() => {
		void refreshConnectedApps();
	});
	const temporary = $derived(Boolean($session?.temporary));
	// the window closed by itself (after two minutes, or after an app connected through it)
	$effect(() => {
		if (!$pairingWindow) address = undefined;
	});

	async function connectWithLink() {
		error = undefined;
		copied = false;
		try {
			invitation = await inviteApp();
		} catch (failure) {
			error = String(/** @type {any} */ (failure)?.message ?? failure);
		}
	}

	function connectWithCode() {
		error = undefined;
		try {
			address = openPairingWindow().link;
		} catch (failure) {
			error = String(/** @type {any} */ (failure)?.message ?? failure);
		}
	}

	async function copy(/** @type {string} */ text) {
		await navigator.clipboard.writeText(text);
		copied = true;
	}

	/** @param {string} did */
	const who = (did) => whoIs(did, { me, cards: $myAddressBook ?? [], you: $_('apps.you') });
</script>

<div class="apps" data-testid="connected-apps">
	<p class="hint">{$_('apps.intro')}</p>

	{#if temporary}
		<p class="hint" data-testid="apps-not-secured">{$_('apps.notSecured')}</p>
	{:else}
		<div class="ways">
			<Button kind="primary" size="field" on:click={connectWithLink} data-testid="apps-connect-link"
				>{$_('apps.connectWithLink')}</Button
			>
			<Button
				kind="tertiary"
				size="field"
				on:click={connectWithCode}
				data-testid="apps-connect-code">{$_('apps.connectWithCode')}</Button
			>
		</div>
		{#if error}<p class="hint problem" role="alert">{error}</p>{/if}

		{#if invitation}
			<div class="panel" data-testid="apps-invitation">
				<h4>{$_('apps.link.title')}</h4>
				<p class="hint">{$_('apps.link.help')}</p>
				<div class="qr"><QrCodeImage value={invitation.uri} label={$_('apps.link.qr')} /></div>
				<label class="field">
					<span>{$_('apps.link.label')}</span>
					<input
						class="value"
						readonly
						value={invitation.uri}
						data-testid="apps-invitation-link"
						onfocus={(event) => event.currentTarget.select()}
					/>
				</label>
				<p class="hint">{$_('apps.link.until', { time: formatTime(invitation.expiresAt) })}</p>
				<div class="actions">
					<Button
						kind="ghost"
						size="small"
						class="flush"
						on:click={() => copy(/** @type {any} */ (invitation).uri)}
						data-testid="apps-invitation-copy"
					>
						{copied ? $_('apps.link.copied') : $_('apps.link.copy')}
					</Button>
					<Button kind="ghost" size="small" on:click={() => (invitation = undefined)}
						>{$_('apps.link.close')}</Button
					>
				</div>
			</div>
		{/if}

		{#if address && $pairingWindow}
			<div class="panel" data-testid="apps-window">
				<h4>{$_('apps.window.title')}</h4>
				<p class="hint">{$_('apps.window.help')}</p>
				<label class="field">
					<span>{$_('apps.window.address')}</span>
					<input
						class="value"
						readonly
						value={address}
						data-testid="apps-window-address"
						onfocus={(event) => event.currentTarget.select()}
					/>
				</label>
				<p class="hint">{$_('apps.window.until', { time: formatTime($pairingWindow) })}</p>
				<div class="actions">
					<Button
						kind="ghost"
						size="small"
						class="flush"
						on:click={closePairingWindow}
						data-testid="apps-window-close">{$_('apps.window.close')}</Button
					>
				</div>
			</div>
		{/if}
	{/if}

	<h4>{$_('apps.list')}</h4>
	{#if $connectedApps.length === 0}
		<p class="hint" data-testid="apps-none">{$_('apps.none')}</p>
	{:else}
		<ul class="list">
			{#each $connectedApps as app (app.grantId)}
				<li data-testid="connected-app" data-grant={app.grantId}>
					<span class="name">{app.label || shortDid(app.consumerPeerId)}</span>
					{#if app.did}<span class="line" data-testid="connected-app-who"
							>{$_('apps.usedBy', { who: who(app.did) })}</span
						>{/if}
					<ul class="scopes">
						{#each app.scopes as scope (scope)}<li>{$_(`apps.scopes.${scope}`)}</li>{/each}
					</ul>
					<span class="line">{$_('apps.connected', { date: formatDate(app.createdAt) })}</span>
					<span class="line" data-testid="connected-app-used">
						{app.lastUsedAt > app.createdAt
							? $_('apps.lastUsed', { date: formatDate(app.lastUsedAt) })
							: $_('apps.neverUsed')}
					</span>
					<Button
						kind="ghost"
						size="small"
						class="flush"
						on:click={() => disconnectApp(app.grantId)}
						data-testid="connected-app-disconnect"
					>
						{$_('apps.disconnect')}
					</Button>
				</li>
			{/each}
		</ul>
	{/if}
</div>

<style>
	.apps,
	.panel,
	.list {
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
		min-width: 0;
	}
	.ways,
	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
	}
	.panel {
		padding: 1rem;
		border: 1px solid var(--cds-border-subtle, #e0e0e0);
	}
	.qr {
		max-width: 16rem;
	}
	h4 {
		font-size: 1rem;
		font-weight: 600;
	}
	.hint,
	.line {
		font-size: 0.875rem;
	}
	.hint {
		color: var(--cds-text-secondary, #c6c6c6);
	}
	.problem {
		color: var(--cds-text-error, #da1e28);
	}
	.field {
		display: flex;
		flex-direction: column;
		gap: 0.25rem;
		font-size: 0.75rem;
	}
	.value {
		width: 100%;
		padding: 0.5rem;
		font-family: var(--cds-code-01-font-family, 'IBM Plex Mono', monospace);
		font-size: 0.75rem;
		color: var(--cds-text-primary, #161616);
		background: var(--cds-field-01, #f4f4f4);
		border: none;
		border-bottom: 1px solid var(--cds-border-strong-01, #8d8d8d);
	}
	.list > li {
		display: flex;
		flex-direction: column;
		gap: 0.125rem;
		padding-top: 0.75rem;
		border-top: 1px solid var(--cds-border-subtle, #e0e0e0);
	}
	.name {
		font-weight: 600;
		overflow-wrap: anywhere;
	}
	.scopes {
		list-style: disc;
		padding-left: 1.25rem;
		font-size: 0.875rem;
	}
</style>
