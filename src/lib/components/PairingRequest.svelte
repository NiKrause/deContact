<script>
	/**
	 * @component An app asks to connect (lib/apps, docs/connected-apps.md): on every screen, as
	 * the request may come while the person is elsewhere. It names the app, the person who uses
	 * it (the DID the app proved, by name where the person knows it), the device, and what it
	 * asks for; and it connects only once the person typed the six digits the app shows
	 * (ucep-auth.md recommends typing over clicking "matches"). A wrong code says so and the
	 * request stays; Decline refuses it. One request at a time, the oldest first.
	 *
	 * Each request gets a modal of its own, open from the start: a modal that closed itself (X,
	 * Escape, Decline) keeps itself closed and would not open again for the next request.
	 */
	import {
		ComposedModal,
		ModalBody,
		ModalFooter,
		ModalHeader,
		TextInput
	} from 'carbon-components-svelte';
	import { _ } from '#lib/i18n/index.js';
	import { myAddressBook, orbitdb } from '../../stores.js';
	import {
		approvePairing,
		declinePairing,
		pairingRequests,
		shortDid,
		whoIs
	} from '#lib/apps/apps.js';

	const request = $derived($pairingRequests[0]);
	let code = $state('');
	let wrong = $state(false);
	let busy = $state(false);
	/** the request the field belongs to: another one starts empty */
	let shownId = '';
	$effect(() => {
		if (request?.id !== shownId) {
			shownId = request?.id ?? '';
			code = '';
			wrong = false;
		}
	});

	const who = $derived(
		request?.did
			? whoIs(request.did, {
					me: $orbitdb?.identity?.id,
					cards: $myAddressBook ?? [],
					you: $_('apps.you')
				})
			: ''
	);
	const ready = $derived(/^\d{6}$/.test(code.replace(/\s+/g, '')));

	async function connect() {
		if (!request || !ready || busy) return;
		busy = true;
		try {
			await approvePairing(request.id, code);
		} catch {
			wrong = true;
		} finally {
			busy = false;
		}
	}
</script>

{#if request}
	{#key request.id}
		<ComposedModal
			open
			size="sm"
			preventCloseOnClickOutside
			class="pairing-request"
			data-testid="pairing-request"
			on:submit={connect}
			on:close={() => declinePairing(request.id)}
		>
			<ModalHeader
				title={$_('apps.request.title', { app: request.label || shortDid(request.peerId) })}
				iconDescription={$_('apps.request.decline')}
			/>
			<ModalBody hasForm>
				<div class="request">
					<p data-testid="pairing-request-who">{$_('apps.request.who', { who })}</p>
					<p class="hint">
						<code>{$_('apps.request.device', { peer: shortDid(request.peerId) })}</code>
					</p>
					<p>{$_('apps.request.asks')}</p>
					<ul class="scopes">
						{#each request.scopes as scope (scope)}<li>{$_(`apps.scopes.${scope}`)}</li>{/each}
					</ul>
					<TextInput
						id="pairing-code"
						labelText={$_('apps.request.code')}
						helperText={$_('apps.request.codeHelp')}
						inputmode="numeric"
						autocomplete="one-time-code"
						maxlength={7}
						bind:value={code}
						invalid={wrong}
						invalidText={$_('apps.request.wrongCode')}
						on:input={() => (wrong = false)}
						data-testid="pairing-code"
					/>
				</div>
			</ModalBody>
			<!-- the modal does not close itself here: it would then close the next request too -->
			<ModalFooter
				primaryButtonText={$_('apps.request.connect')}
				primaryButtonDisabled={!ready || busy}
				secondaryButtonText={$_('apps.request.decline')}
				on:click:button--secondary={(event) => {
					event.preventDefault();
					declinePairing(request.id);
				}}
			/>
		</ComposedModal>
	{/key}
{/if}

<style>
	.request {
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
	}
	.hint {
		font-size: 0.875rem;
		color: var(--cds-text-secondary, #c6c6c6);
		overflow-wrap: anywhere;
	}
	.scopes {
		list-style: disc;
		padding-left: 1.25rem;
	}
</style>
