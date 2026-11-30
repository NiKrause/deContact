import { mount, unmount } from 'svelte';
import { writable } from 'svelte/store';
import Modal from './AddressModal.svelte';

/** how many request dialogs are open: a new version waits until they are answered (#121) */
export const requestDialogsOpen = writable(0);

/**
 * Creates a Confirmation Dialog and waits for the user to click a button
 * @param {import('#lib/interfaces.js').AddressModalOptions? } options
 * @returns {Promise<{ choice: boolean | 'ONLY_HANDOUT', circle?: string, merge?: boolean }>}
 */
export async function confirm(options) {
  // where the focus was: the dialog is taken away, not closed, so Carbon gives none back
  const before = document.activeElement
  return new Promise((resolve) => {
    // the first answer counts: closing after a button click answers again
    let answered = false
    requestDialogsOpen.update((open) => open + 1)
    const modal = mount(Modal, {
      target: document.body,
      props: {
        ...options,
        onresult: (result) => {
          if (answered) return
          answered = true
          resolve(result);
          unmount(modal);
          requestDialogsOpen.update((open) => Math.max(0, open - 1))
          giveFocusBack(before);
        }
      }
    });
  });
}

/** the focus back where it was before the dialog, unless it went somewhere since */
function giveFocusBack(element) {
  const lost = !document.activeElement || document.activeElement === document.body
  if (lost && element instanceof HTMLElement && element !== document.body && element.isConnected) element.focus()
}
