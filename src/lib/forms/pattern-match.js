/**
 * The patterns of a template's extra fields, matched where a runaway match cannot block the
 * page (extensions/contacts.md, "Security and privacy"): in a Web Worker, stopped after
 * 100 ms. A stopped match counts as failed, and the next one gets a new worker.
 *
 * The page requires Trusted Types for script addresses (src/lib/csp.js): the policy
 * `decontact-pattern-worker` lets the address of this one worker of the app's own origin
 * through, nothing else.
 */
import workerUrl from './pattern.worker.js?worker&url';

/** how long one match may take */
export const MATCH_MS = 100;

/** @type {any} */
let trustedUrl;
function trustedWorkerUrl() {
	if (trustedUrl) return trustedUrl;
	const expected = new URL(workerUrl, globalThis.location.href);
	const policy = /** @type {any} */ (globalThis).trustedTypes?.createPolicy(
		'decontact-pattern-worker',
		{
			createScriptURL: (/** @type {string} */ url) => {
				const asked = new URL(url, globalThis.location.href);
				if (asked.href !== expected.href || asked.origin !== globalThis.location.origin) {
					throw new TypeError('only the pattern worker');
				}
				return asked.href;
			}
		}
	);
	trustedUrl = policy ? policy.createScriptURL(expected.href) : expected.href;
	return trustedUrl;
}

/** @type {Worker | undefined} */
let worker;
let next = 0;

/**
 * Whether `value` matches `pattern` whole, in the worker, within MATCH_MS; false when it
 * took longer.
 *
 * @param {string} pattern
 * @param {string} value
 * @returns {Promise<boolean>}
 */
export function matchInWorker(pattern, value) {
	const id = ++next;
	worker ??= new Worker(trustedWorkerUrl(), { type: 'module' });
	const current = worker;
	return new Promise((resolve) => {
		const done = (/** @type {boolean} */ matches) => {
			clearTimeout(timer);
			current.removeEventListener('message', onMessage);
			current.removeEventListener('error', onError);
			resolve(matches);
		};
		const onMessage = (/** @type {MessageEvent} */ { data }) => {
			if (data?.id === id) done(data.matches === true);
		};
		const onError = () => {
			if (worker === current) worker = undefined;
			current.terminate();
			done(false);
		};
		const timer = setTimeout(() => {
			// the match runs on: this worker goes, the next match starts a new one
			if (worker === current) worker = undefined;
			current.terminate();
			done(false);
		}, MATCH_MS);
		current.addEventListener('message', onMessage);
		current.addEventListener('error', onError);
		current.postMessage({ id, pattern, value });
	});
}

/**
 * Every pattern of a template matched against the values a form holds, before they are
 * checked: checkFormValues (form-template.js) then asks the answers, which it gets at once.
 *
 * @param {import('./form-template.js').FormTemplate} template
 * @param {any} values
 * @param {(pattern: string, value: string) => Promise<boolean>} [match]
 * @returns {Promise<import('./form-template.js').Matcher>}
 */
export async function patternAnswers(template, values, match = matchInWorker) {
	/** @type {Map<string, boolean>} */
	const answers = new Map();
	const given = values?.extras && typeof values.extras === 'object' ? values.extras : {};
	for (const extra of template.extras ?? []) {
		const value = given[extra.key];
		if (extra.pattern === undefined || typeof value !== 'string') continue;
		const trimmed = value.trim();
		answers.set(`${extra.pattern}\n${trimmed}`, await match(extra.pattern, trimmed));
	}
	return (pattern, value) => answers.get(`${pattern}\n${value}`) ?? false;
}
