/**
 * What Settings shows of form links (lib/forms): the templates added, and the links of this
 * identity, as p2p-operations.js last read them. The form page's state is its own.
 */
import { writable } from 'svelte/store';

/** @type {import('svelte/store').Writable<{ cid: string, template: import('./form-template.js').FormTemplate, font: string, builtin: boolean, addedAt: number }[]>} */
export const formTemplates = writable([]);

/** @type {import('svelte/store').Writable<import('./form-store.js').FormLink[]>} */
export const formLinks = writable([]);
