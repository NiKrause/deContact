/**
 * What deContact keeps of form links on this device, per identity (lib/identity/held-storage.js
 * `deviceStorage`): the templates the person added, the ones they declined for an app, and
 * the links that are open, used or cancelled. Each is one JSON object under one key, read
 * afresh on every call, so two tabs see each other's changes.
 *
 * - A template is kept with its file, so a link can be made while the network is slow, and
 *   by its CID, which names those very bytes.
 * - A link keeps its key: its mailbox is read for the values, and the note that it closed is
 *   sealed to it. A link is done with once used, cancelled or expired; such links are
 *   forgotten a while later (FORGET_AFTER_MS).
 *
 * Pure: the storage comes in.
 */

/** how long a used, cancelled or expired link stays in the list */
export const FORGET_AFTER_MS = 30 * 24 * 60 * 60 * 1000;
/** the most templates one identity keeps */
export const MAX_TEMPLATES = 20;

/** @typedef {Pick<Storage, 'getItem' | 'setItem'>} KeyValueStorage */

/**
 * @param {KeyValueStorage} storage
 * @param {string} key
 */
function objectIn(storage, key) {
	const read = () => {
		try {
			const value = JSON.parse(storage.getItem(key) ?? '{}');
			return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
		} catch {
			return {};
		}
	};
	return {
		read,
		/** @param {(value: Record<string, any>) => Record<string, any>} change */
		change(change) {
			const next = change(read());
			storage.setItem(key, JSON.stringify(next));
			return next;
		}
	};
}

/**
 * @typedef {{ cid: string, file: string, addedAt: number, builtin?: true, removed?: true }} KeptTemplate
 *   file: base64url; removed: the person removed it while an open link still needed it
 */

/**
 * The templates an identity added, and the ones it declined for an app.
 *
 * @param {KeyValueStorage} storage
 * @param {string} did
 */
export function templatesOf(storage, did) {
	const added = objectIn(storage, `decontact.forms.templates.${did}`);
	const declined = objectIn(storage, `decontact.forms.declined.${did}`);
	return {
		/** @returns {KeptTemplate[]} oldest first */
		all: () =>
			Object.values(added.read())
				.filter((it) => typeof it?.cid === 'string' && typeof it?.file === 'string')
				.sort((a, b) => a.addedAt - b.addedAt),
		/** @param {string} cid @returns {KeptTemplate | undefined} */
		get: (cid) => added.read()[cid],
		/** @param {KeptTemplate} template */
		add(template) {
			added.change((all) => {
				if (!all[template.cid] && Object.keys(all).length >= MAX_TEMPLATES) {
					throw new Error(`at most ${MAX_TEMPLATES} templates`);
				}
				return { ...all, [template.cid]: template };
			});
		},
		/** @param {string} cid */
		remove(cid) {
			added.change((all) => {
				// eslint-disable-next-line no-unused-vars
				const { [cid]: _gone, ...rest } = all;
				return rest;
			});
		},
		/** @param {string} grantId @param {string} cid */
		isDeclined: (grantId, cid) => (declined.read()[grantId] ?? []).includes(cid),
		/** @param {string} grantId @param {string} cid */
		decline(grantId, cid) {
			declined.change((all) => ({
				...all,
				[grantId]: [...new Set([...(all[grantId] ?? []), cid])]
			}));
		},
		/** what an app that was disconnected declined is forgotten with it @param {string} grantId */
		forgetGrant(grantId) {
			declined.change((all) => {
				// eslint-disable-next-line no-unused-vars
				const { [grantId]: _gone, ...rest } = all;
				return rest;
			});
		}
	};
}

/**
 * @typedef {{
 *   id: string, key: string, cid: string, name: Record<string, string>, label: string,
 *   app: string, grantId: string, requestId?: string, createdAt: number, expiresAt: number,
 *   state: 'open' | 'used' | 'cancelled', closedAt?: number, contact?: string
 * }} FormLink id: its mailbox's id; key: the link's key; name: the template's name;
 *   label: what the app called it; app: the app's label; contact: the card it made
 */

/**
 * The form links of an identity.
 *
 * @param {KeyValueStorage} storage
 * @param {string} did
 * @param {{ now?: () => number }} [options]
 */
export function formLinksOf(storage, did, { now = Date.now } = {}) {
	const links = objectIn(storage, `decontact.forms.links.${did}`);
	/** @param {FormLink} link */
	const isOpen = (link) => link.state === 'open' && link.expiresAt > now();
	return {
		/** @returns {FormLink[]} newest first, the ones long done with forgotten */
		all() {
			const all = links.read();
			const kept = Object.values(all).filter(
				(link) => isOpen(link) || (link.closedAt ?? link.expiresAt) > now() - FORGET_AFTER_MS
			);
			if (kept.length !== Object.keys(all).length) {
				links.change(() => Object.fromEntries(kept.map((link) => [link.id, link])));
			}
			return kept.sort((a, b) => b.createdAt - a.createdAt);
		},
		/** @returns {FormLink[]} the links whose mailbox is read */
		open: () => Object.values(links.read()).filter(isOpen),
		isOpen,
		/** @param {string} id */
		get: (id) => /** @type {FormLink | undefined} */ (links.read()[id]),
		/** an app's request that made a link within the last 24 hours, for the same link again
		 * @param {string} grantId @param {string} requestId */
		byRequest: (grantId, requestId) =>
			Object.values(links.read()).find(
				(link) =>
					link.grantId === grantId &&
					link.requestId === requestId &&
					link.createdAt > now() - 24 * 60 * 60 * 1000
			),
		/** @param {string} grantId */
		openFor: (grantId) =>
			Object.values(links.read()).filter((l) => l.grantId === grantId && isOpen(l)),
		/** @param {FormLink} link */
		add(link) {
			links.change((all) => ({ ...all, [link.id]: link }));
		},
		/** @param {string} id @param {'used' | 'cancelled'} state @param {{ contact?: string }} [more] */
		close(id, state, more = {}) {
			links.change((all) =>
				all[id] ? { ...all, [id]: { ...all[id], state, closedAt: now(), ...more } } : all
			);
		}
	};
}
