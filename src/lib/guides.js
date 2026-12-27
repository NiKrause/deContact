import { INSTANCE } from './instance.js'

/**
 * The guides the app links to. They are pages of the repository (docs/), read on GitHub: a
 * link opens in a new tab, and nothing of them is in the app.
 */
const DOCS = 'https://github.com/NiKrause/deContact/blob/main/docs'

/** from a rented server with Docker to a relay the app uses (OwnRelays.svelte, PeersStatus.svelte) */
export const RELAY_GUIDE = `${DOCS}/run-a-relay.md`

/** the app in one more language (LanguageMissing.svelte) */
export const LANGUAGE_GUIDE = `${DOCS}/add-a-language.md`

/**
 * whether the site serves the published app (VerifyNote.svelte); in the repository this instance
 * is served from, as that one says what it published
 */
export const VERIFY_GUIDES = {
	en: `${INSTANCE.source}/blob/main/docs/verify.md`,
	de: `${INSTANCE.source}/blob/main/docs/verify.de.md`
}
