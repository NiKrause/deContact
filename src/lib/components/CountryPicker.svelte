<script>
	/**
	 * @component The country of an address, picked from a list (card/countries.js): every
	 * country by its name in the language on screen, sorted as that language sorts. Typing
	 * filters the list: a word of a country's name that starts with what was typed, in that
	 * language or another the app speaks ("ger" finds Deutschland too), or its code. The arrow
	 * keys move through the list, Enter or a click picks; Escape or the clear button takes the
	 * country away. A name typed in full and left with Tab or a click elsewhere is picked too,
	 * in any language the app speaks or as people write it ("USA"); text that names no country
	 * is not kept.
	 *
	 * `value` is bound: the country's code, '' for none. A country written as text before
	 * there was a list stays as it was, shows so, and a line under the field asks to pick the
	 * country; picking one replaces it, and emptying the field takes it away.
	 *
	 * Free of the app's stores but its language, so that a plain form can use it too.
	 */
	import { ComboBox } from 'carbon-components-svelte';
	import { countriesFor, countryCodeOf, countryMatches, countryName } from '#lib/card/countries.js';
	import { _, language } from '#lib/i18n/index.js';

	/**
	 * @type {{ value?: string, labelText: string, id?: string, placeholder?: string,
	 *   autocomplete?: import('svelte/elements').FullAutoFill, size?: 'sm' | 'md' | 'lg' | 'xl',
	 *   hideLabel?: boolean,
	 *   locale?: string, onchange?: (value: string) => void }}
	 *   autocomplete: what the browser may fill in (`country-name`), nothing without it;
	 *   locale: the language of the names, the one on screen without it; onchange: after a
	 *   country was picked or taken away
	 */
	let {
		value = $bindable(''),
		labelText,
		id = undefined,
		placeholder = '',
		autocomplete = 'off',
		size = undefined,
		hideLabel = false,
		locale = undefined,
		onchange = undefined
	} = $props();

	const shownLocale = $derived(locale ?? $language);
	const items = $derived(
		countriesFor(shownLocale).map(({ code, name }) => ({ id: code, text: name }))
	);
	/** the country picked: the value's code, also where it was written as a name before */
	const code = $derived(countryCodeOf(value));
	/** a country written as text before, that names no country of the list */
	const written = $derived(!code && typeof value === 'string' ? value.trim() : '');
	/** what the field shows while nothing is typed */
	const shown = $derived(code ? countryName(code, shownLocale) : written);

	/** what the field holds: what is shown, or what is being typed */
	let text = $state('');
	$effect.pre(() => {
		text = shown;
	});

	/** @param {string} next a code, or '' */
	function choose(next) {
		if (next === value) return;
		value = next;
		onchange?.(next);
	}

	/**
	 * Leaving the field: a country typed in full is picked, a field emptied without a country
	 * takes the text of before away, anything else typed goes and the field shows the value
	 * again. Not while the focus only moves into the list or onto its buttons.
	 *
	 * @param {FocusEvent} event
	 */
	function leave(event) {
		const to = event.relatedTarget;
		const field = /** @type {Element} */ (event.target).closest('.bx--list-box__wrapper');
		if (to instanceof Element && (field?.contains(to) || to.closest('[role="listbox"]'))) return;
		const typed = countryCodeOf(text);
		if (typed) choose(typed);
		else if (!code && text.trim() === '') choose('');
		text = shown;
	}

	/** every country while the field shows the value; else those that fit what was typed */
	const fits = (/** @type {{ id: string }} */ item, /** @type {string} */ typed) =>
		typed === shown || countryMatches(item.id, typed, shownLocale);

	/** the words of the list for a screen reader, in the language on screen */
	const words = $derived.by(() => {
		const tr = $_;
		return {
			menu: (/** @type {string} */ id) =>
				tr(id === 'close' ? 'form.countryList.close' : 'form.countryList.open'),
			clear: () => tr('form.countryList.clear'),
			cleared: tr('form.countryList.cleared'),
			found: (/** @type {number} */ count) =>
				count === 0 ? tr('form.countryList.none') : tr('form.countryList.found', { count }),
			none: tr('form.countryList.none'),
			asWritten: tr('form.countryAsWritten')
		};
	});
</script>

<ComboBox
	{...id ? { id } : {}}
	{items}
	{labelText}
	{hideLabel}
	{placeholder}
	{autocomplete}
	{size}
	selectedId={code}
	bind:value={text}
	shouldFilterItem={fits}
	allowCustomValue
	selectTextOnFocus
	warn={written !== ''}
	warnText={words.asWritten}
	translateWithId={words.menu}
	translateWithIdSelection={words.clear}
	selectionClearedText={words.cleared}
	filterResultsText={words.found}
	emptyText={words.none}
	on:select={(event) => choose(event.detail.selectedId)}
	on:clear={() => choose('')}
	on:blur={leave}
/>
