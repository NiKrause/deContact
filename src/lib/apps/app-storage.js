/**
 * Where the apps paired with this address book are kept: on this device, beside the identity
 * (identity/held-storage.js), apart for each identity (the spec's "keeps the grants of each
 * address book apart"). A grant belongs to the app's PeerId and to this device's PeerId, so it
 * is no part of the address book and does not travel to the person's other devices.
 *
 * The stores are the key-value stores @le-space/ucep asks for: each one JSON object under one
 * key, read fresh on every call, so what the library changes in a value it got is not kept
 * until it sets it.
 */

const isRecord = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);

/**
 * A key-value store as @le-space/ucep takes one (its src/store.js).
 * @template T
 * @typedef {{ get: (key: string) => Promise<T | undefined>, set: (key: string, value: T) => Promise<void>,
 *   delete: (key: string) => Promise<void>, values: () => Promise<T[]> }} KeyValue
 */

/**
 * @param {Pick<Storage, 'getItem' | 'setItem'>} storage e.g. deviceStorage
 * @param {string} key
 * @returns {KeyValue<any>}
 */
export function keyValueIn(storage, key) {
	const read = () => {
		try {
			const all = JSON.parse(storage.getItem(key) ?? '{}');
			return isRecord(all) ? all : {};
		} catch {
			return {};
		}
	};
	const write = (all) => storage.setItem(key, JSON.stringify(all));
	return {
		async get(id) {
			return read()[id];
		},
		async set(id, value) {
			const all = read();
			all[id] = value;
			write(all);
		},
		async delete(id) {
			const all = read();
			delete all[id];
			write(all);
		},
		async values() {
			return Object.values(read());
		}
	};
}

/** the keys of an identity's grants and invitations */
export const grantsKey = (did) => `decontact.apps.grants.${did}`;
export const invitationsKey = (did) => `decontact.apps.invitations.${did}`;

/**
 * Forget the invitations that ran out, with their secrets (ucep-auth.md §11): the library keeps
 * an invitation until it is used or cancelled.
 *
 * @param {KeyValue<any>} invitations
 * @param {number} nowMs
 */
export async function forgetExpiredInvitations(invitations, nowMs) {
	const now = Math.floor(nowMs / 1000);
	for (const invitation of await invitations.values()) {
		if (!isRecord(invitation) || typeof invitation.invitationId !== 'string') continue;
		if (!(invitation.expiresAt >= now)) await invitations.delete(invitation.invitationId);
	}
}
