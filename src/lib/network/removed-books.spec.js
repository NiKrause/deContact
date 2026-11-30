import { describe, expect, it } from 'vitest';
import { Entry, Identities, KeyStore, MemoryStorage } from '@orbitdb/core';
import { CID } from 'multiformats/cid';
import { base58btc } from 'multiformats/bases/base58';
import { copiesToForget, deleteCopy, localBooks } from './removed-books.js';
import { entryHash } from './relay-heads.js';

// Our copy of a removed contact's book: what goes, and which copies. Made-up books; the
// entries are OrbitDB's own.

const BOOK = '/orbitdb/zdpuAwolkenfabrikExampleBookAaaaaaaaaaaaaaaaaaaaaaa';
const MANIFEST = BOOK.split('/').pop();

async function entries(count) {
	const keystore = await KeyStore({ storage: await MemoryStorage() });
	const identities = await Identities({ keystore, storage: await MemoryStorage() });
	const identity = await identities.createIdentity({ id: 'example' });
	const made = [];
	for (let i = 0; i < count; i++) {
		// as the log stores it: with its hash and bytes (oplog/log.js append)
		made.push(await Entry.encode(await Entry.create(identity, BOOK, { op: 'PUT', key: `card-${i}`, value: { i } })));
	}
	return made;
}


describe('deleteCopy', () => {
	it('drops and closes the database, deletes its entries\' blocks, unpinned first, and its IndexedDB databases', async () => {
		const made = await entries(2);
		const controller = (await entryHash(new Uint8Array([7]))).toString();
		const manifest = (await entryHash(new Uint8Array([8]))).toString();
		const address = `/orbitdb/${manifest}`;
		const held = new Set([...made.map((entry) => entry.hash), controller, manifest, 'other-block']);
		const pinned = new Set([...made.map((entry) => entry.hash), manifest]);
		const steps = [];
		const helia = {
			pins: {
				isPinned: async (cid) => pinned.has(cid.toString(base58btc)),
				async *rm(cid) {
					pinned.delete(cid.toString(base58btc));
					yield cid;
				}
			},
			// Helia's own, which cancels a reprovide first: without content routers it throws
			blockstore: {
				delete: async () => {
					throw new Error('No content routers available');
				}
			}
		};
		// the blockstore Helia was given
		const store = {
			has: async (cid) => held.has(cid.toString(base58btc)),
			delete: async (cid) => {
				const hash = cid.toString(base58btc);
				if (pinned.has(hash)) throw new Error('CID was pinned');
				held.delete(hash);
			}
		};
		const deletedNames = [];
		const indexedDB = {
			databases: async () => [
				{ name: `level-js-deContact/orbitdb/${manifest}/log/_heads/` },
				{ name: `level-js-deContact/orbitdb/${manifest}/log/_index/` },
				{ name: 'level-js-deContact/orbitdb/zdpuAnotherBook/log/_heads/' },
				{ name: 'level-js-./helia-blocks' }
			],
			deleteDatabase: (name) => deletedNames.push(name)
		};
		const db = {
			address,
			access: { address: `/decontact-address-book/${controller}` },
			log: { values: async () => made },
			drop: async () => steps.push('drop'),
			close: async () => steps.push('close')
		};
		expect(await deleteCopy(db, { helia, store, indexedDB })).toBe(2);
		expect(steps).toEqual(['drop', 'close']);
		// the manifest and the access controller stay: a new request of theirs is checked by them
		expect([...held].sort()).toEqual([controller, manifest, 'other-block'].sort());
		expect([...pinned]).toEqual([manifest]);
		expect(deletedNames).toEqual([`level-js-deContact/orbitdb/${manifest}/log/_heads/`, `level-js-deContact/orbitdb/${manifest}/log/_index/`]);
		// what is parsed is a CID
		expect(() => CID.parse(manifest, base58btc)).not.toThrow();
	});
});

describe('localBooks', () => {
	it("the books OrbitDB keeps heads of in this browser's IndexedDB", () => {
		expect(
			localBooks([
				{ name: `level-js-deContact/orbitdb/${MANIFEST}/log/_heads/` },
				{ name: `level-js-deContact/orbitdb/${MANIFEST}/log/_index/` },
				{ name: 'level-js-deContact/orbitdb/zdpuBexample/log/_heads/' },
				{ name: 'level-js-deContact/keystore' },
				{ name: 'level-js-./helia-data' },
				{}
			])
		).toEqual([BOOK, '/orbitdb/zdpuBexample']);
	});
});

describe('copiesToForget', () => {
	it('the books of people we removed, not one we keep, not one whose owner is unknown', async () => {
		const owners = { '/orbitdb/zdpuA': 'did:key:removed', '/orbitdb/zdpuB': 'did:key:contact', '/orbitdb/zdpuC': 'did:key:removed', '/orbitdb/zdpuD': undefined };
		const ownerOf = async (address) => {
			if (address === '/orbitdb/zdpuE') throw new Error('block not found');
			return owners[address];
		};
		expect(
			await copiesToForget(['/orbitdb/zdpuA', '/orbitdb/zdpuB', '/orbitdb/zdpuC', '/orbitdb/zdpuD', '/orbitdb/zdpuE'], {
				keep: new Set(['/orbitdb/zdpuC']),
				removed: new Set(['did:key:removed']),
				ownerOf
			})
		).toEqual([{ address: '/orbitdb/zdpuA', owner: 'did:key:removed' }]);
	});
});
