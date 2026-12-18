<script>
	/**
	 * @component A connected app asks for a link from a form template this address book has not
	 * added (lib/apps/form-link-requests.js, extensions/contacts.md "Asking"): on every screen,
	 * as it may come while the person is elsewhere. It names the app, the template, every field
	 * the form asks for, where its footer link leads, and shows the form. "Add" adds the
	 * template to Settings → Form links, and the app's next request gets a link; "Decline", the
	 * close button and Escape decline it for this app, which is not asked about it again. The
	 * person can still add it in Settings.
	 *
	 * One question at a time, each in a modal of its own (as PairingRequest.svelte, whose notes
	 * say why).
	 */
	import { ComposedModal, ModalBody, ModalFooter, ModalHeader } from 'carbon-components-svelte';
	import { _, language } from '#lib/i18n/index.js';
	import { answerTemplateQuestion, templateQuestions } from '#lib/apps/apps.js';
	import { textIn } from '#lib/forms/form-template.js';
	import FormPreview from './FormPreview.svelte';

	const question = $derived($templateQuestions[0]);
	const name = $derived(
		question ? textIn(question.template.name, $language, question.template.lang) : ''
	);
</script>

{#if question}
	{#key question.id}
		<ComposedModal
			open
			size="sm"
			preventCloseOnClickOutside
			data-testid="template-question"
			on:submit={() => answerTemplateQuestion(question.id, true)}
			on:close={() => answerTemplateQuestion(question.id, false)}
		>
			<ModalHeader
				title={$_('formLink.question.title', {
					app: question.app || $_('formLink.question.anApp')
				})}
				iconDescription={$_('formLink.question.decline')}
			/>
			<ModalBody>
				<div class="question">
					<p>{$_('formLink.question.text', { name })}</p>
					<FormPreview
						template={question.template}
						lang={$language}
						testid="template-question-preview"
					/>
					<p class="hint">{$_('formLink.question.hint')}</p>
				</div>
			</ModalBody>
			<!-- the modal does not close itself here: it would then close the next question too -->
			<ModalFooter
				primaryButtonText={$_('formLink.question.add')}
				secondaryButtonText={$_('formLink.question.decline')}
				on:click:button--secondary={(event) => {
					event.preventDefault();
					answerTemplateQuestion(question.id, false);
				}}
			/>
		</ComposedModal>
	{/key}
{/if}

<style>
	.question {
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
	}
	.hint {
		font-size: 0.875rem;
		color: var(--cds-text-secondary, #c6c6c6);
	}
</style>
