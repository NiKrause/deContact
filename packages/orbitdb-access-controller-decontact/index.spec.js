import { describe, expect, it } from 'vitest';
import { generateKeyPairFromSeed } from '@libp2p/crypto/keys';
import { base58btc } from 'multiformats/bases/base58';
import AddressBookAccessController, {
	DELETES_INVITED,
	WRITER_IDENTITY_TYPE,
	contactKey,
	createInvitation,
	deleteOperation,
	mayWrite,
	publicKeyFromDid,
	type,
	verifyInvitation
} from './index.js';

const seedOf = (n) => new Uint8Array(32).fill(n);
async function didOf(seed) {
	const key = await generateKeyPairFromSeed('Ed25519', seed);
	return `did:key:${base58btc.encode(new Uint8Array([0xed, 0x01, ...key.publicKey.raw]))}`;
}

const alice = { seed: seedOf(1) };
const bob = { seed: seedOf(2) };
const mallory = { seed: seedOf(3) };
alice.did = await didOf(alice.seed);
bob.did = await didOf(bob.seed);
mallory.did = await didOf(mallory.seed);

const card = (did, invitation, extra = {}) => ({
	op: 'PUT',
	key: contactKey(did),
	value: { _id: contactKey(did), owner: did, firstName: 'Bob', lastName: 'Stromwerk', invitation, ...extra }
});

describe('invitations', () => {
	it('reads the Ed25519 key from a did:key', () => {
		expect(publicKeyFromDid(alice.did)).not.toBeNull();
		expect(publicKeyFromDid('did:web:example.com')).toBeNull();
		expect(publicKeyFromDid(undefined)).toBeNull();
	});

	it('verifies for the invitee and nobody else', async () => {
		const invitation = await createInvitation(alice.seed, alice.did, bob.did);
		expect(await verifyInvitation(invitation, { owner: alice.did, invitee: bob.did })).toBe(true);
		expect(await verifyInvitation(invitation, { owner: alice.did, invitee: mallory.did })).toBe(false);
		expect(await verifyInvitation({ ...invitation, invitee: mallory.did }, { owner: alice.did, invitee: mallory.did })).toBe(false);
	});

	it('cannot be made for somebody else with your own seed', async () => {
		await expect(createInvitation(mallory.seed, alice.did, mallory.did)).rejects.toThrow(/does not belong/);
		const forged = { ...(await createInvitation(mallory.seed, mallory.did, mallory.did)), owner: alice.did };
		expect(await verifyInvitation(forged, { owner: alice.did, invitee: mallory.did })).toBe(false);
	});

	it('is made by a signer of the owner\'s did:key as by its seed', async () => {
		// the shape createSecretSigner of the passkey vault returns
		const key = await generateKeyPairFromSeed('Ed25519', alice.seed);
		const signer = { did: alice.did, sign: (bytes) => key.sign(bytes) };
		const invitation = await createInvitation(signer, alice.did, bob.did);
		expect(invitation).toEqual(await createInvitation(alice.seed, alice.did, bob.did));
		expect(await verifyInvitation(invitation, { owner: alice.did, invitee: bob.did })).toBe(true);
		// a signer cannot sign for another DID than its own
		await expect(createInvitation({ ...signer, did: mallory.did }, alice.did, bob.did)).rejects.toThrow(/does not belong/);
		await expect(createInvitation(signer, mallory.did, bob.did)).rejects.toThrow(/does not belong/);
	});
});

describe('mayWrite', () => {
	it('lets the owner write anything', async () => {
		expect(await mayWrite({ owner: alice.did, writer: alice.did, payload: { op: 'PUT', key: 'x', value: { _id: 'x' } } })).toBe(true);
		expect(await mayWrite({ owner: alice.did, writer: alice.did, payload: { op: 'DEL', key: 'x' } })).toBe(true);
	});

	it('lets an invited contact put their own card', async () => {
		const invitation = await createInvitation(alice.seed, alice.did, bob.did);
		expect(await mayWrite({ owner: alice.did, writer: bob.did, payload: card(bob.did, invitation) })).toBe(true);
	});

	it('refuses a card without, or with somebody else\'s, invitation', async () => {
		expect(await mayWrite({ owner: alice.did, writer: bob.did, payload: card(bob.did, undefined) })).toBe(false);
		const forMallory = await createInvitation(alice.seed, alice.did, mallory.did);
		expect(await mayWrite({ owner: alice.did, writer: bob.did, payload: card(bob.did, forMallory) })).toBe(false);
	});

	it('refuses anything but their own card, even when invited', async () => {
		const invitation = await createInvitation(alice.seed, alice.did, bob.did);
		// Alice's own card
		const overwrite = { op: 'PUT', key: 'alice-card', value: { _id: 'alice-card', owner: bob.did, invitation } };
		expect(await mayWrite({ owner: alice.did, writer: bob.did, payload: overwrite })).toBe(false);
		// a card under Bob's key that claims to be Mallory's
		expect(await mayWrite({ owner: alice.did, writer: bob.did, payload: card(bob.did, invitation, { owner: mallory.did }) })).toBe(false);
		// Mallory's card, written by Bob
		expect(await mayWrite({ owner: alice.did, writer: bob.did, payload: card(mallory.did, invitation) })).toBe(false);
		// deleting another document
		expect(await mayWrite({ owner: alice.did, writer: bob.did, payload: { op: 'DEL', key: 'alice-card' } })).toBe(false);
	});

	it('lets a contact delete their own card', async () => {
		expect(await mayWrite({ owner: alice.did, writer: bob.did, payload: { op: 'DEL', key: contactKey(bob.did) } })).toBe(true);
		// with the invitation or without: a book that does not ask for it takes both
		const invitation = await createInvitation(alice.seed, alice.did, bob.did);
		expect(deleteOperation(bob.did, invitation)).toEqual({ op: 'DEL', key: contactKey(bob.did), value: { invitation } });
		expect(await mayWrite({ owner: alice.did, writer: bob.did, payload: deleteOperation(bob.did, invitation) })).toBe(true);
		// and whoever was never invited deletes "their card" there too: what such a book cannot refuse
		expect(await mayWrite({ owner: alice.did, writer: mallory.did, payload: { op: 'DEL', key: contactKey(mallory.did) } })).toBe(true);
	});

	it('in a book that asks for it, takes a delete only with the invitation of its writer', async () => {
		const deletes = DELETES_INVITED;
		const invitation = await createInvitation(alice.seed, alice.did, bob.did);
		expect(await mayWrite({ owner: alice.did, writer: bob.did, payload: deleteOperation(bob.did, invitation), deletes })).toBe(true);
		// none, as OrbitDB's own del writes it; somebody else's; one of another owner
		expect(await mayWrite({ owner: alice.did, writer: bob.did, payload: { op: 'DEL', key: contactKey(bob.did), value: null }, deletes })).toBe(false);
		expect(await mayWrite({ owner: alice.did, writer: mallory.did, payload: { op: 'DEL', key: contactKey(mallory.did) }, deletes })).toBe(false);
		expect(await mayWrite({ owner: alice.did, writer: mallory.did, payload: deleteOperation(mallory.did, invitation), deletes })).toBe(false);
		const ofMallory = await createInvitation(mallory.seed, mallory.did, bob.did);
		expect(await mayWrite({ owner: alice.did, writer: bob.did, payload: deleteOperation(bob.did, ofMallory), deletes })).toBe(false);
		// their own card only, as before
		expect(await mayWrite({ owner: alice.did, writer: bob.did, payload: { op: 'DEL', key: 'alice-card', value: { invitation } }, deletes })).toBe(false);
		// the owner deletes what they like
		expect(await mayWrite({ owner: alice.did, writer: alice.did, payload: { op: 'DEL', key: contactKey(bob.did) }, deletes })).toBe(true);
		// a card is put as before
		expect(await mayWrite({ owner: alice.did, writer: bob.did, payload: card(bob.did, invitation), deletes })).toBe(true);
	});

	it('refuses a contact\'s delete under a rule it does not know', async () => {
		const invitation = await createInvitation(alice.seed, alice.did, bob.did);
		expect(await mayWrite({ owner: alice.did, writer: bob.did, payload: deleteOperation(bob.did, invitation), deletes: 'signed-twice' })).toBe(false);
		expect(await mayWrite({ owner: alice.did, writer: alice.did, payload: { op: 'DEL', key: 'x' }, deletes: 'signed-twice' })).toBe(true);
	});
});

describe('AddressBookAccessController', () => {
	const memoryStorage = () => {
		const blocks = new Map();
		return { put: async (hash, bytes) => blocks.set(hash, bytes), get: async (hash) => blocks.get(hash) };
	};
	const identitiesWith = (ids) => ({
		getIdentity: async (hash) => (ids[hash] ? { id: ids[hash], type: WRITER_IDENTITY_TYPE } : undefined),
		verifyIdentity: async () => true
	});

	it('keeps the owner in its manifest and applies the rule to entries', async () => {
		const storage = memoryStorage();
		const identities = identitiesWith({ a: alice.did, b: bob.did, m: mallory.did });
		const created = await AddressBookAccessController({ storage })({ orbitdb: { identity: { id: alice.did } }, identities });
		expect(created.address.startsWith(`/${type}/`)).toBe(true);
		expect(created.owner).toBe(alice.did);

		// a second peer opens the book by address: the owner comes from the manifest
		const opened = await AddressBookAccessController({ storage })({
			orbitdb: { identity: { id: bob.did } },
			identities,
			address: created.address
		});
		expect(opened.owner).toBe(alice.did);

		const invitation = await createInvitation(alice.seed, alice.did, bob.did);
		expect(await opened.canAppend({ identity: 'a', payload: { op: 'PUT', key: 'x', value: { _id: 'x' } } })).toBe(true);
		expect(await opened.canAppend({ identity: 'b', payload: card(bob.did, invitation) })).toBe(true);
		expect(await opened.canAppend({ identity: 'm', payload: card(mallory.did, undefined) })).toBe(false);
		expect(await opened.canAppend({ identity: 'unknown', payload: card(bob.did, invitation) })).toBe(false);
	});

	it('a book made with the rule for deletes keeps it in its manifest: another address, and every peer goes by it', async () => {
		const storage = memoryStorage();
		const identities = identitiesWith({ a: alice.did, b: bob.did, m: mallory.did });
		const orbitdb = { identity: { id: alice.did } };
		const plain = await AddressBookAccessController({ storage })({ orbitdb, identities });
		const strict = await AddressBookAccessController({ storage, deletes: DELETES_INVITED })({ orbitdb, identities });
		expect(plain.deletes).toBeUndefined();
		expect(strict.deletes).toBe(DELETES_INVITED);
		expect(strict.address).not.toBe(plain.address);
		// a book without the rule has the address it always had
		expect((await AddressBookAccessController({ storage })({ orbitdb, identities })).address).toBe(plain.address);
		await expect(AddressBookAccessController({ storage, deletes: 'never' })({ orbitdb, identities })).rejects.toThrow(/deletes is never/);

		// opened by address, whatever the peer that opens it passes
		const opened = await AddressBookAccessController({ storage })({ orbitdb: { identity: { id: bob.did } }, identities, address: strict.address });
		expect(opened.deletes).toBe(DELETES_INVITED);
		const lenient = await AddressBookAccessController({ storage, deletes: DELETES_INVITED })({ orbitdb: { identity: { id: bob.did } }, identities, address: plain.address });
		expect(lenient.deletes).toBeUndefined();

		const invitation = await createInvitation(alice.seed, alice.did, bob.did);
		const bare = { op: 'DEL', key: contactKey(bob.did), value: null };
		expect(await opened.canAppend({ identity: 'b', payload: deleteOperation(bob.did, invitation) })).toBe(true);
		expect(await opened.canAppend({ identity: 'b', payload: bare })).toBe(false);
		expect(await opened.canAppend({ identity: 'm', payload: { op: 'DEL', key: contactKey(mallory.did), value: null } })).toBe(false);
		expect(await opened.canAppend({ identity: 'a', payload: bare })).toBe(true);
		// the book without the rule takes both, as it always did
		expect(await lenient.canAppend({ identity: 'b', payload: bare })).toBe(true);
		expect(await lenient.canAppend({ identity: 'b', payload: deleteOperation(bob.did, invitation) })).toBe(true);
	});

	it('refuses a writer whose identity does not verify', async () => {
		const identities = { getIdentity: async () => ({ id: alice.did, type: WRITER_IDENTITY_TYPE }), verifyIdentity: async () => false };
		const ac = await AddressBookAccessController({ storage: memoryStorage() })({ orbitdb: { identity: { id: alice.did } }, identities });
		expect(await ac.canAppend({ identity: 'a', payload: { op: 'PUT', key: 'x', value: { _id: 'x' } } })).toBe(false);
	});

	it('refuses a writer of another identity type, even one a provider of the node vouches for', async () => {
		// the node that checks may have providers for other types registered: what they vouch
		// for is not what deContact's own type proves about a DID
		const write = { identity: 'a', payload: { op: 'PUT', key: 'x', value: { _id: 'x' } } };
		for (const other of ['did', 'publickey', undefined]) {
			const identities = { getIdentity: async () => ({ id: alice.did, type: other }), verifyIdentity: async () => true };
			const ac = await AddressBookAccessController({ storage: memoryStorage() })({ orbitdb: { identity: { id: alice.did } }, identities });
			expect(await ac.canAppend(write), `type ${other}`).toBe(false);
		}
		const identities = { getIdentity: async () => ({ id: alice.did, type: WRITER_IDENTITY_TYPE }), verifyIdentity: async () => true };
		const ac = await AddressBookAccessController({ storage: memoryStorage() })({ orbitdb: { identity: { id: alice.did } }, identities });
		expect(await ac.canAppend(write)).toBe(true);
	});
});
