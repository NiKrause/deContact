import { describe, expect, it } from 'vitest';
import { UcepError } from '@le-space/ucep';
import {
	RETRY_ASKING_MS,
	RETRY_FETCHING_MS,
	createFormLinkRequests
} from './form-link-requests.js';
import { formLinksOf, templatesOf } from '#lib/forms/form-store.js';
import { templateCidOf } from '#lib/forms/form-template.js';
import { NEUTRAL_TEMPLATE, neutralTemplateFile } from '#lib/forms/neutral-template.js';
import { MAX_OPEN_LINKS } from '#lib/forms/form-link.js';

const ME = 'did:key:z6MkMe';
const GRANT = { grantId: 'grant-1', label: 'Invoices', did: 'did:key:z6MkUser' };
const OTHER = { grantId: 'grant-2', label: 'Shop', did: 'did:key:z6MkUser' };

/** a storage in memory */
function memory() {
	const items = new Map();
	return {
		getItem: (/** @type {string} */ key) => items.get(key) ?? null,
		setItem: (/** @type {string} */ key, /** @type {string} */ value) => void items.set(key, value)
	};
}

const encode = (/** @type {any} */ value) => new TextEncoder().encode(JSON.stringify(value));
const shop = { ...structuredClone(NEUTRAL_TEMPLATE), name: { en: 'Delivery address' } };

/**
 * The requests over a storage in memory, with a network that has `blocks` (CID → bytes) and
 * a person who is asked (`questions`).
 */
function requests({ blocks = new Map(), wait = 50 } = {}) {
	const storage = memory();
	const templates = () => templatesOf(storage, ME);
	const links = () => formLinksOf(storage, ME);
	/** @type {any[]} */
	const questions = [];
	const lapsed = [];
	let made = 0;
	const it = createFormLinkRequests({
		templates,
		links,
		fetchTemplate: async (cid) => {
			const bytes = blocks.get(cid);
			if (bytes === 'never') return new Promise(() => {});
			if (!bytes) throw new Error('not found');
			return bytes;
		},
		addTemplate: async (cid) => templates().add({ cid, file: 'e30', addedAt: 1 }),
		makeLink: async (request) => {
			const earlier = request.requestId
				? links().byRequest(request.grantId, request.requestId)
				: undefined;
			if (earlier)
				return {
					link: `https://contacts.example.org/#/form/x?k=${earlier.key}`,
					expiresAt: earlier.expiresAt
				};
			made++;
			const key = `key-${made}`;
			// one clock reading: the link kept and the link answered expire at the same moment,
			// else a millisecond between two readings made the same request answer another time
			const now = Date.now();
			const expiresAt = now + 14 * 86400000;
			links().add({
				id: key,
				key,
				cid: request.cid,
				name: { en: 'x' },
				label: request.label,
				app: request.app,
				grantId: request.grantId,
				...(request.requestId ? { requestId: request.requestId } : {}),
				createdAt: now,
				expiresAt,
				state: 'open'
			});
			return { link: `https://contacts.example.org/#/form/x?k=${key}`, expiresAt };
		},
		ask: (question) => questions.push(question),
		lapse: (id) => lapsed.push(id),
		wait
	});
	return { it, templates, links, questions, lapsed, made: () => made };
}

/** what a request was refused with */
async function refusal(promise) {
	try {
		await promise;
	} catch (error) {
		expect(error).toBeInstanceOf(UcepError);
		return { code: /** @type {any} */ (error).code, .../** @type {any} */ ((error).data ?? {}) };
	}
	throw new Error('not refused');
}

describe('form-link: a connected app asks for a link (extensions/contacts.md)', () => {
	it('a template the person added: a link at once; the same requestId gives the same link', async () => {
		const cid = await templateCidOf(neutralTemplateFile());
		const { it: forms, templates, made } = requests();
		templates().add({ cid, file: 'e30', addedAt: 1 });
		const first = await forms.request({
			template: cid,
			label: 'Beispiel GmbH',
			grant: GRANT,
			requestId: 'r1'
		});
		expect(first.link).toMatch(/^https:\/\/contacts\.example\.org\/#\/form\//);
		expect(first.expiresAt).toMatch(/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/);
		expect(
			await forms.request({ template: cid, label: 'Beispiel GmbH', grant: GRANT, requestId: 'r1' })
		).toEqual(first);
		expect(made()).toBe(1);
		// the same request still gives its link once the template is removed
		templates().remove(cid);
		expect(
			(await forms.request({ template: cid, label: '', grant: GRANT, requestId: 'r1' })).link
		).toBe(first.link);
	});

	it('a template not added: fetched, checked, asked about; pending until the person answers', async () => {
		const file = encode(shop);
		const cid = await templateCidOf(file);
		const { it: forms, templates, questions } = requests({ blocks: new Map([[cid, file]]) });
		expect(
			await refusal(forms.request({ template: cid, label: '', grant: GRANT, requestId: 'a' }))
		).toMatchObject({
			code: 'UNAVAILABLE',
			reason: 'template-pending',
			retryAfterMs: RETRY_ASKING_MS
		});
		expect(questions).toHaveLength(1);
		expect(questions[0]).toMatchObject({
			grantId: 'grant-1',
			app: 'Invoices',
			did: GRANT.did,
			cid
		});
		expect(questions[0].template.name).toEqual({ en: 'Delivery address' });
		// asked once: a repeat waits for the answer, and asks nothing
		expect(
			await refusal(forms.request({ template: cid, label: '', grant: GRANT, requestId: 'b' }))
		).toMatchObject({
			reason: 'template-pending'
		});
		expect(questions).toHaveLength(1);
		// an app asking never adds a template
		expect(templates().get(cid)).toBeUndefined();
		await forms.answer(questions[0].id, true);
		expect(templates().get(cid)).toBeDefined();
		expect(
			(await forms.request({ template: cid, label: '', grant: GRANT, requestId: 'c' })).link
		).toBeTruthy();
	});

	it('declined for one app: template-declined, never asked again; another app is asked', async () => {
		const file = encode(shop);
		const cid = await templateCidOf(file);
		const { it: forms, questions, templates } = requests({ blocks: new Map([[cid, file]]) });
		await refusal(forms.request({ template: cid, label: '', grant: GRANT, requestId: 'a' }));
		await forms.answer(questions[0].id, false);
		expect(
			await refusal(forms.request({ template: cid, label: '', grant: GRANT, requestId: 'b' }))
		).toMatchObject({
			code: 'INVALID_ARGUMENTS',
			reason: 'template-declined'
		});
		expect(questions).toHaveLength(1);
		await refusal(forms.request({ template: cid, label: '', grant: OTHER, requestId: 'c' }));
		expect(questions).toHaveLength(2);
		// disconnecting the first app forgets what it declined
		forms.forget(GRANT.grantId);
		expect(templates().isDeclined(GRANT.grantId, cid)).toBe(false);
	});

	it('not a template, or nowhere to be found: template-invalid, template-unreachable, nobody asked', async () => {
		const broken = encode({ ...shop, v: 2 });
		const brokenCid = await templateCidOf(broken);
		const missing = await templateCidOf(encode({ ...shop, lang: 'de', name: { de: 'Fehlt' } }));
		const { it: forms, questions } = requests({ blocks: new Map([[brokenCid, broken]]) });
		expect(
			await refusal(forms.request({ template: brokenCid, label: '', grant: GRANT }))
		).toMatchObject({
			code: 'INVALID_ARGUMENTS',
			reason: 'template-invalid'
		});
		expect(
			await refusal(forms.request({ template: missing, label: '', grant: GRANT }))
		).toMatchObject({
			code: 'UNAVAILABLE',
			reason: 'template-unreachable'
		});
		// a CID of another kind: a UnixFS file (dag-pb) is no template
		expect(
			await refusal(
				forms.request({
					template: 'bafybeigdyrzt5sfp7udm7hu76uh7y26nf3efuylqabf3oclgtqy55fbzdi',
					label: '',
					grant: GRANT
				})
			)
		).toMatchObject({ reason: 'template-invalid' });
		expect(questions).toHaveLength(0);
	});

	it('a template slow to come: pending while it is fetched; one question per app at a time', async () => {
		const file = encode(shop);
		const cid = await templateCidOf(file);
		const other = await templateCidOf(neutralTemplateFile());
		const { it: forms, questions, lapsed } = requests({ blocks: new Map([[cid, 'never']]) });
		expect(await refusal(forms.request({ template: cid, label: '', grant: GRANT }))).toMatchObject({
			reason: 'template-pending',
			retryAfterMs: RETRY_FETCHING_MS
		});
		// another template while this one is open: also pending, nothing more asked
		expect(
			await refusal(forms.request({ template: other, label: '', grant: GRANT }))
		).toMatchObject({
			reason: 'template-pending'
		});
		expect(questions).toHaveLength(0);
		// the address book closes: the open question lapses
		forms.stop();
		expect(lapsed).toHaveLength(1);
	});

	it(`at most ${MAX_OPEN_LINKS} open links per app`, async () => {
		const cid = await templateCidOf(neutralTemplateFile());
		const { it: forms, templates, links } = requests();
		templates().add({ cid, file: 'e30', addedAt: 1 });
		for (let i = 0; i < MAX_OPEN_LINKS; i++) {
			links().add({
				id: `l${i}`,
				key: `k${i}`,
				cid,
				name: { en: 'x' },
				label: '',
				app: 'Invoices',
				grantId: GRANT.grantId,
				createdAt: Date.now(),
				expiresAt: Date.now() + 1000000,
				state: 'open'
			});
		}
		expect(await refusal(forms.request({ template: cid, label: '', grant: GRANT }))).toMatchObject({
			code: 'RATE_LIMITED',
			reason: 'too-many-open-links'
		});
		// another app has its own
		expect((await forms.request({ template: cid, label: '', grant: OTHER })).link).toBeTruthy();
	});
});
