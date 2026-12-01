import { describe, expect, it } from 'vitest';
import { createOwedCards, owedStep } from './card-owed.js';

const alicesBook = '/orbitdb/zdpuAliceWolkenfabrik';
const carolsBook = '/orbitdb/zdpuCarolBeispiel';
const KEY = 'decontact.card-owed.v1';

const memoryStorage = () => {
	const items = new Map();
	return { getItem: (key) => items.get(key) ?? null, setItem: (key, value) => items.set(key, value), items };
};

describe('what to do about our card in a book we owe it', () => {
	const invitation = { v: 1, owner: 'did:key:z6MkAlice', invitee: 'did:key:z6MkBob', sig: 'sig' };

	it('writes it once our copy of the book holds our invitation', () => {
		expect(owedStep({ invitation })).toBe('write');
		expect(owedStep({ invitation, relayAnswered: true })).toBe('write');
	});

	it('waits while our copy does not hold our card and no relay told what it holds', () => {
		expect(owedStep({})).toBe('wait');
		expect(owedStep({ invitation: undefined, relayAnswered: false })).toBe('wait');
	});

	it('leaves a book we were never invited into: a relay holds it, without our card', () => {
		expect(owedStep({ relayAnswered: true })).toBe('leave');
	});

	it('leaves the book of somebody who removed us, also with an invitation at hand', () => {
		expect(owedStep({ removed: true, invitation })).toBe('leave');
		expect(owedStep({ removed: true })).toBe('leave');
	});

	it('leaves the book of somebody we stopped sharing with', () => {
		expect(owedStep({ withheld: true, invitation })).toBe('leave');
		expect(owedStep({ withheld: true, relayAnswered: true })).toBe('leave');
	});
});

describe('the books this device still owes our card', () => {
	it('owes nothing at first', () => {
		const owed = createOwedCards(memoryStorage());
		expect(owed.all()).toEqual([]);
		expect(owed.of(alicesBook)).toBeUndefined();
	});

	it('remembers every book a change is to go into, until each is settled', () => {
		const owed = createOwedCards(memoryStorage());
		const change = owed.owe([alicesBook, carolsBook]);
		expect(owed.all()).toEqual([alicesBook, carolsBook]);
		expect(owed.of(alicesBook)).toBe(change);

		expect(owed.settle(alicesBook, change)).toBe(true);
		expect(owed.all()).toEqual([carolsBook]);
		// settled once: a second try finds nothing to do
		expect(owed.settle(alicesBook, change)).toBe(false);
	});

	it('outlives the page: another start reads what the last one owed', () => {
		const storage = memoryStorage();
		const change = createOwedCards(storage).owe([alicesBook]);
		const next = createOwedCards(storage);
		expect(next.all()).toEqual([alicesBook]);
		expect(next.of(alicesBook)).toBe(change);
	});

	it('keeps nothing of the card: the addresses and the numbers of the changes', () => {
		const storage = memoryStorage();
		createOwedCards(storage).owe([alicesBook]);
		expect(JSON.parse(storage.items.get(KEY))).toEqual({ changes: 1, books: { [alicesBook]: 1 } });
	});

	it('a card written while a later change came leaves the book owed', () => {
		const owed = createOwedCards(memoryStorage());
		const first = owed.owe([alicesBook]);
		// the try read our card, and while it wrote, the card changed again
		const second = owed.owe([alicesBook]);
		expect(second).toBeGreaterThan(first);
		expect(owed.settle(alicesBook, first)).toBe(false);
		expect(owed.all()).toEqual([alicesBook]);
		expect(owed.settle(alicesBook, second)).toBe(true);
		expect(owed.all()).toEqual([]);
	});

	it('a change for one book leaves what another is owed', () => {
		const owed = createOwedCards(memoryStorage());
		const first = owed.owe([alicesBook, carolsBook]);
		const second = owed.owe([carolsBook]);
		expect(owed.of(alicesBook)).toBe(first);
		expect(owed.of(carolsBook)).toBe(second);
	});

	it('gives a later change a number of its own, also after every book was settled', () => {
		const storage = memoryStorage();
		const owed = createOwedCards(storage);
		const first = owed.owe([alicesBook]);
		owed.settle(alicesBook, first);
		expect(createOwedCards(storage).owe([alicesBook])).toBeGreaterThan(first);
	});

	it('settles nothing without the change the try saw', () => {
		const owed = createOwedCards(memoryStorage());
		owed.owe([alicesBook]);
		expect(owed.settle(alicesBook, undefined)).toBe(false);
		expect(owed.settle(carolsBook, 1)).toBe(false);
		expect(owed.all()).toEqual([alicesBook]);
	});

	it('owes nothing to a book we follow no more', () => {
		const owed = createOwedCards(memoryStorage());
		owed.owe([alicesBook, carolsBook]);
		owed.keep([carolsBook, '/orbitdb/zdpuSomebodyNew']);
		expect(owed.all()).toEqual([carolsBook]);
	});

	it('a change for no book changes nothing', () => {
		const storage = memoryStorage();
		const owed = createOwedCards(storage);
		expect(owed.owe([])).toBe(0);
		expect(storage.items.has(KEY)).toBe(false);
	});

	it("takes only what can be an address: a contact's card names their book in their words", () => {
		const owed = createOwedCards(memoryStorage());
		owed.owe([alicesBook, alicesBook, undefined, 42, { address: alicesBook }, 'not an address', '__proto__', `/orbitdb/${'z'.repeat(200)}`]);
		expect(owed.all()).toEqual([alicesBook]);
	});

	it('reads only what it wrote: anything else in the storage is owed nothing', () => {
		for (const kept of ['not json', '[]', 'null', '{"books":[]}', `{"changes":"3","books":{"${alicesBook}":"1","elsewhere":2,"${carolsBook}":-1}}`]) {
			const storage = memoryStorage();
			storage.setItem(KEY, kept);
			expect(createOwedCards(storage).all(), kept).toEqual([]);
		}
	});

	it('numbers a change after the ones the storage names, whatever its counter says', () => {
		const storage = memoryStorage();
		storage.setItem(KEY, JSON.stringify({ changes: 1, books: { [alicesBook]: 7 } }));
		const owed = createOwedCards(storage);
		expect(owed.owe([carolsBook])).toBe(8);
		expect(owed.of(alicesBook)).toBe(7);
	});

	it('a storage that takes nothing does not fail a change: it is remembered while the page lives', () => {
		const full = {
			getItem: () => null,
			setItem: () => {
				throw new DOMException('The quota has been exceeded.', 'QuotaExceededError');
			}
		};
		const owed = createOwedCards(full);
		const change = owed.owe([alicesBook]);
		expect(owed.all()).toEqual([alicesBook]);
		expect(owed.settle(alicesBook, change)).toBe(true);
		expect(owed.all()).toEqual([]);
	});

	it('a storage that cannot be read owes nothing, and still takes a change', () => {
		const refusing = {
			getItem: () => {
				throw new DOMException('The operation is insecure.', 'SecurityError');
			},
			setItem: () => {
				throw new DOMException('The operation is insecure.', 'SecurityError');
			}
		};
		const owed = createOwedCards(refusing);
		expect(owed.all()).toEqual([]);
		owed.owe([alicesBook]);
		expect(owed.all()).toEqual([alicesBook]);
	});
});
