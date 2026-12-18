/**
 * `form-link` of contacts 0.2.0 (Le-Space/ucep-spec, extensions/contacts.md): a connected app
 * asks for a one-time link to a form made from a template, by the template's CID.
 *
 * - A template the person **added** gives a link at once; the same `requestId` within 24
 *   hours gives the same link (forms/form-store.js `byRequest`, also across restarts).
 * - One they **declined** for this app gives `template-declined`.
 * - **Neither**: deContact fetches the template, checks it, and asks the person in a dialog of
 *   its own whether to add it. Meanwhile the app gets `template-pending` with `retryAfterMs`,
 *   and asks again with a new `requestId`. A template that does not check out gives
 *   `template-invalid`, one that cannot be fetched `template-unreachable`, and the person is
 *   not asked. At most one question per app at a time; a question still open when the
 *   address book closes lapses.
 * - Only the person adds a template: an app asking for one never adds it.
 * - At most 50 open links per app (`too-many-open-links`).
 *
 * The templates, the links, fetching and making a link come in (lib/network/p2p-operations.js).
 */
import { UcepError } from '@le-space/ucep';
import { parseTemplateCid, readTemplate } from '#lib/forms/form-template.js';
import { MAX_OPEN_LINKS } from '#lib/forms/form-link.js';

/** how long a request waits for the template before it answers `template-pending` */
export const FETCH_WAIT_MS = 3000;
/** when the app should ask again: while the template is fetched, and while the person decides */
export const RETRY_FETCHING_MS = 5000;
export const RETRY_ASKING_MS = 10000;

/**
 * @typedef {{ id: string, grantId: string, app: string, did: string, cid: string,
 *   template: import('#lib/forms/form-template.js').FormTemplate }} TemplateQuestion
 */

/** @param {string} code @param {string} reason @param {Record<string, any>} [more] */
const refused = (code, reason, more = {}) =>
	new UcepError(code, reason, { data: { field: 'template', reason, ...more } });

/**
 * @param {{
 *   templates: () => ReturnType<typeof import('#lib/forms/form-store.js').templatesOf>,
 *   links: () => ReturnType<typeof import('#lib/forms/form-store.js').formLinksOf>,
 *   fetchTemplate: (cid: string) => Promise<Uint8Array>,
 *   addTemplate: (cid: string, file: Uint8Array) => Promise<void>,
 *   makeLink: (request: { cid: string, label: string, app: string, grantId: string, requestId?: string }) => Promise<{ link: string, expiresAt: number }>,
 *   ask: (question: TemplateQuestion) => void,
 *   lapse: (id: string) => void,
 *   wait?: number
 * }} deps ask: shows the question, whose answer comes back through `answer`; lapse: takes it away
 */
export function createFormLinkRequests({
	templates,
	links,
	fetchTemplate,
	addTemplate,
	makeLink,
	ask,
	lapse,
	wait = FETCH_WAIT_MS
}) {
	/** the question of each app: fetching its template, or asking the person @type {Map<string, any>} */
	const pending = new Map();
	/** what fetching found for `${grantId} ${cid}`: answered to the next request, once @type {Map<string, [string, string]>} */
	const outcomes = new Map();

	/** @param {{ link: string, expiresAt: number }} made */
	const answerOf = (made) => ({
		link: made.link,
		expiresAt: new Date(made.expiresAt).toISOString()
	});

	/** @param {any} question */
	const pendingError = (question) =>
		refused('UNAVAILABLE', 'template-pending', {
			retryAfterMs: question.state === 'asking' ? RETRY_ASKING_MS : RETRY_FETCHING_MS
		});

	/** @param {string} key */
	function takeOutcome(key) {
		const outcome = outcomes.get(key);
		if (!outcome) return;
		outcomes.delete(key);
		throw refused(...outcome);
	}

	/** fetches and checks the template, then asks; what goes wrong waits for the next request */
	async function fetchAndAsk(question) {
		const key = `${question.grantId} ${question.cid}`;
		const done = (/** @type {[string, string]} */ outcome) => {
			if (pending.get(question.grantId) !== question) return;
			pending.delete(question.grantId);
			outcomes.set(key, outcome);
		};
		let file;
		try {
			file = await fetchTemplate(question.cid);
		} catch {
			return done(['UNAVAILABLE', 'template-unreachable']);
		}
		let template;
		try {
			({ template } = await readTemplate(question.cid, file));
		} catch {
			return done(['INVALID_ARGUMENTS', 'template-invalid']);
		}
		// it lapsed meanwhile
		if (pending.get(question.grantId) !== question) return;
		Object.assign(question, { state: 'asking', file, template });
		ask({
			id: question.id,
			grantId: question.grantId,
			app: question.app,
			did: question.did,
			cid: question.cid,
			template
		});
	}

	return {
		/**
		 * @param {{ template: string, label: string, grant: { grantId: string, label?: string, did?: string }, requestId?: string }} request
		 * @returns {Promise<{ link: string, expiresAt: string }>}
		 */
		async request({ template: cid, label, grant, requestId }) {
			try {
				parseTemplateCid(cid);
			} catch {
				throw refused('INVALID_ARGUMENTS', 'template-invalid');
			}
			const { grantId } = grant;
			const app = typeof grant.label === 'string' ? grant.label : '';
			const made = { cid, label, app, grantId, ...(requestId ? { requestId } : {}) };
			// the same request again: the same link, whatever happened to the template since
			if (requestId && links().byRequest(grantId, requestId)) return answerOf(await makeLink(made));
			const kept = templates().get(cid);
			if (kept && !kept.removed) {
				if (links().openFor(grantId).length >= MAX_OPEN_LINKS) {
					throw new UcepError('RATE_LIMITED', 'too-many-open-links', {
						data: { reason: 'too-many-open-links' }
					});
				}
				return answerOf(await makeLink(made));
			}
			if (templates().isDeclined(grantId, cid))
				throw refused('INVALID_ARGUMENTS', 'template-declined');
			const key = `${grantId} ${cid}`;
			takeOutcome(key);
			const open = pending.get(grantId);
			if (open) throw pendingError(open);
			const question = {
				id: globalThis.crypto.randomUUID(),
				grantId,
				app,
				did: typeof grant.did === 'string' ? grant.did : '',
				cid,
				state: 'fetching'
			};
			pending.set(grantId, question);
			const fetched = fetchAndAsk(question);
			await Promise.race([fetched, new Promise((resolve) => setTimeout(resolve, wait))]);
			takeOutcome(key);
			throw pendingError(pending.get(grantId) ?? question);
		},

		/**
		 * The person's answer to a question: the template added, or declined for this app.
		 *
		 * @param {string} id
		 * @param {boolean} add
		 */
		async answer(id, add) {
			const question = [...pending.values()].find((it) => it.id === id);
			if (!question || question.state !== 'asking') return;
			pending.delete(question.grantId);
			if (add) await addTemplate(question.cid, question.file);
			else templates().decline(question.grantId, question.cid);
		},

		/** an app disconnected: its question lapses, and what it declined is forgotten @param {string} grantId */
		forget(grantId) {
			const question = pending.get(grantId);
			pending.delete(grantId);
			if (question) lapse(question.id);
			for (const key of outcomes.keys()) if (key.startsWith(`${grantId} `)) outcomes.delete(key);
			templates().forgetGrant(grantId);
		},

		/** the address book closes: every open question lapses */
		stop() {
			for (const question of pending.values()) lapse(question.id);
			pending.clear();
			outcomes.clear();
		}
	};
}
