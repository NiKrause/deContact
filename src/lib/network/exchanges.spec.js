import { describe, expect, it } from 'vitest';
import { createExchangeStore, exchangeNeeds } from './exchanges.js';

const alice = 'did:key:z6MkAlice';
const carol = 'did:key:z6MkCarol';
const now = 1_800_000_000_000;
const link = (extra = {}) => ({ inviter: alice, token: '1.token', expiresAt: now + 1000, twoWay: true, ...extra });

const memoryStorage = () => {
	const items = new Map();
	return { getItem: (key) => items.get(key) ?? null, setItem: (key, value) => items.set(key, value) };
};

describe('what the invitee asks for (#86)', () => {
	const needs = (exchange, state) => exchangeNeeds({ twoWay: true, ...exchange }, { cardArrived: false, ...state });

	it("asks for the inviter's card and, in case we share, an invitation", () => {
		expect(needs({}, {})).toEqual({ send: true, twoWay: true, waiting: true });
		// an invitation that waits for our choice is not asked for again
		expect(needs({}, { invitationHeld: true })).toEqual({ send: true, twoWay: false, waiting: true });
		// before the choice, the invitation comes with the card or not at all
		expect(needs({}, { cardArrived: true })).toEqual({ send: false, twoWay: false, waiting: false });
	});

	it('asks for no invitation when the link allows no two-way exchange', () => {
		expect(needs({ twoWay: false }, {})).toEqual({ send: true, twoWay: false, waiting: true });
		expect(needs({ twoWay: false, choice: 'save' }, { cardArrived: true }).send).toBe(false);
	});

	it('after "Save and share": asks for an invitation until our card went over', () => {
		expect(needs({ choice: 'share' }, { cardArrived: true })).toEqual({ send: true, twoWay: true, waiting: true });
		expect(needs({ choice: 'share', shared: true }, { cardArrived: true })).toEqual({ send: false, twoWay: false, waiting: false });
		// shared, but their card has not arrived yet
		expect(needs({ choice: 'share', shared: true }, {})).toEqual({ send: true, twoWay: false, waiting: true });
	});

	it('after "Save only": asks for their card only', () => {
		expect(needs({ choice: 'only' }, {})).toEqual({ send: true, twoWay: false, waiting: true });
		expect(needs({ choice: 'only' }, { cardArrived: true })).toEqual({ send: false, twoWay: false, waiting: false });
	});

	it('stops when the inviter canceled our request', () => {
		expect(needs({ choice: 'share' }, { cardArrived: true, declinedByInviter: true })).toEqual({ send: false, twoWay: false, waiting: false });
	});

	it("asks their phone on while their card is only the copy from the link's mailbox (#163)", () => {
		const copy = { cardArrived: true, cardIsCopy: true };
		// a card to look at: the person waits for nothing. Their phone has not heard of us, and
		// still shows its code: it is asked as if no card had come, for an invitation too
		expect(needs({}, copy)).toEqual({ send: true, twoWay: true, waiting: false });
		expect(needs({}, { ...copy, invitationHeld: true })).toEqual({ send: true, twoWay: false, waiting: false });
		expect(needs({ twoWay: false }, copy)).toEqual({ send: true, twoWay: false, waiting: false });
		// whatever was chosen: until the card their phone writes replaces the copy
		expect(needs({ choice: 'only' }, copy)).toEqual({ send: true, twoWay: false, waiting: false });
		expect(needs({ twoWay: false, choice: 'save' }, copy)).toEqual({ send: true, twoWay: false, waiting: false });
		expect(needs({ choice: 'share' }, copy)).toEqual({ send: true, twoWay: true, waiting: true });
		expect(needs({ choice: 'share', shared: true }, copy)).toEqual({ send: true, twoWay: false, waiting: false });
		// their own card is here: as before
		expect(needs({}, { cardArrived: true, cardIsCopy: false })).toEqual({ send: false, twoWay: false, waiting: false });
		expect(needs({ choice: 'share' }, { ...copy, declinedByInviter: true }).send).toBe(false);
	});
});

describe('the exchanges of this device', () => {
	it('remembers a link and the choice across reloads', () => {
		const storage = memoryStorage();
		expect(createExchangeStore(storage).opened(link(), now)).toEqual(link());
		createExchangeStore(storage).chose(alice, 'share', now);
		const reloaded = createExchangeStore(storage);
		expect(reloaded.get(alice, now)).toEqual({ ...link(), choice: 'share' });
		reloaded.shared(alice, now);
		expect(reloaded.get(alice, now)).toEqual({ ...link(), choice: 'share', shared: true });
		expect(reloaded.get(carol, now)).toBeUndefined();
	});

	it('remembers the relay a link names, across reloads (#234)', () => {
		const storage = memoryStorage();
		const relay = '/dns4/relay.example.org/tcp/443/tls/ws/p2p/12D3KooWQmMRcN42peG5wDCpEp4DyDfygxaArF3fN7CgzCra9sHf';
		expect(createExchangeStore(storage).opened({ ...link(), relay }, now).relay).toBe(relay);
		expect(createExchangeStore(storage).get(alice, now).relay).toBe(relay);
		// a link without one names none
		expect(createExchangeStore(memoryStorage()).opened(link(), now).relay).toBeUndefined();
	});

	it('keeps the choice when the same link is opened again, and starts over with a new one', () => {
		const store = createExchangeStore(memoryStorage());
		store.opened(link(), now);
		store.chose(alice, 'only', now);
		expect(store.opened(link(), now).choice).toBe('only');
		// opened again, the person chooses again
		expect(store.chose(alice, 'share', now).choice).toBe('share');
		expect(store.opened(link({ token: '1.other', twoWay: false }), now)).toEqual(link({ token: '1.other', twoWay: false }));
	});

	it('remembers whether we had the inviter when the link was opened first (#263)', () => {
		const storage = memoryStorage();
		const store = createExchangeStore(storage);
		const me = 'did:key:zBob';
		// no exchange, nothing to remember
		expect(store.knew(alice, true, me, now)).toBeUndefined();
		store.opened(link(), now);
		expect(store.knew(alice, false, me, now)).toBe(false);
		// the link opened again finds the card this exchange brought: they are still new
		expect(createExchangeStore(storage).knew(alice, true, me, now)).toBe(false);
		expect(createExchangeStore(storage).get(alice, now).known).toBe(false);
		// another identity on this device has a book of its own: it looks anew
		expect(store.knew(alice, true, 'did:key:zBobsPasskey', now)).toBe(true);
		// another link of theirs, later: now we have them
		store.opened({ ...link(), token: '1.other' }, now);
		expect(store.get(alice, now).known).toBeUndefined();
		expect(store.knew(alice, true, me, now)).toBe(true);
		expect(store.knew(alice, false, me, now)).toBe(true);
	});

	it('tells the phone of an inviter we had already once that the link was opened (#263)', () => {
		const store = createExchangeStore(memoryStorage());
		const me = 'did:key:zBob';
		store.opened(link(), now);
		store.knew(alice, true, me, now);
		const here = { cardArrived: true };
		// their card is here and nothing is needed, but their code is still on their screen
		expect(exchangeNeeds(store.get(alice, now), here)).toEqual({ send: true, twoWay: false, waiting: false });
		store.heard(alice, now);
		expect(exchangeNeeds(store.get(alice, now), here)).toEqual({ send: false, twoWay: false, waiting: false });
		// "Send my contact details back": the invitation is asked for, as for anybody
		store.chose(alice, 'share', now);
		expect(exchangeNeeds(store.get(alice, now), here)).toEqual({ send: true, twoWay: true, waiting: true });
		// another identity looks anew, and their phone has not heard of it
		store.knew(alice, true, 'did:key:zBobsPasskey', now);
		expect(store.get(alice, now).heard).toBeUndefined();
		// somebody new is asked as before
		store.opened(link({ inviter: carol }), now);
		store.knew(carol, false, me, now);
		expect(exchangeNeeds(store.get(carol, now), here)).toEqual({ send: false, twoWay: false, waiting: false });
	});

	it('forgets a link when its token expires', () => {
		const storage = memoryStorage();
		const store = createExchangeStore(storage);
		store.opened(link(), now);
		store.opened(link({ inviter: carol, expiresAt: now + 5000 }), now);
		expect(store.all(now).map((it) => it.inviter)).toEqual([alice, carol]);
		expect(store.get(alice, now + 1000)).toBeUndefined();
		expect(store.chose(alice, 'share', now + 1000)).toBeUndefined();
		expect(store.all(now + 1000).map((it) => it.inviter)).toEqual([carol]);
		store.opened(link({ inviter: carol, expiresAt: now + 5000 }), now + 2000);
		expect(Object.keys(JSON.parse(storage.getItem('decontact.exchanges.v1')))).toEqual([carol]);
	});

	it('forgets the link of an inviter we removed (#82)', () => {
		const storage = memoryStorage();
		const store = createExchangeStore(storage);
		store.opened(link(), now);
		store.opened(link({ inviter: carol }), now);
		store.chose(alice, 'share', now);
		expect(store.forget(alice, now)).toBe(true);
		expect(store.get(alice, now)).toBeUndefined();
		expect(createExchangeStore(storage).all(now).map((it) => it.inviter)).toEqual([carol]);
		expect(store.forget(alice, now)).toBe(false);
		expect(store.forget('__proto__', now)).toBe(false);
	});

	it('accepts only the known choices', () => {
		const store = createExchangeStore(memoryStorage());
		store.opened(link(), now);
		expect(() => store.chose(alice, 'maybe', now)).toThrow();
	});

	it('starts over when what it stored is unreadable', () => {
		const storage = memoryStorage();
		storage.setItem('decontact.exchanges.v1', '{broken');
		const store = createExchangeStore(storage);
		expect(store.all(now)).toEqual([]);
		store.opened(link(), now);
		expect(store.get(alice, now)).toEqual(link());
		// nothing from the prototype of an object
		expect(store.get('__proto__', now)).toBeUndefined();
	});
});

describe("the link's mailbox, for the invitee (#163)", () => {
	it('keeps the key of the link, and what was left in and taken from its mailbox', () => {
		const storage = memoryStorage();
		const store = createExchangeStore(storage);
		expect(store.opened({ ...link(), key: 'k'.repeat(22) }, now).key).toBe('k'.repeat(22));
		store.chose(alice, 'share', now);
		store.mailed(alice, 'share', now);
		expect(createExchangeStore(storage).get(alice, now)).toMatchObject({ choice: 'share', mailed: 'share', key: 'k'.repeat(22) });
		// a mail is taken once, also after a reload
		expect(store.takeMail(alice, 'zdpuHash1', now)).toBe(true);
		expect(createExchangeStore(storage).takeMail(alice, 'zdpuHash1', now)).toBe(false);
		expect(store.takeMail(alice, 'zdpuHash2', now)).toBe(true);
		expect(store.takeMail('did:key:nobody', 'zdpuHash1', now)).toBe(false);
	});

	it('forgets the answer left there when the person chooses otherwise', () => {
		const store = createExchangeStore(memoryStorage());
		store.opened({ ...link(), key: 'k'.repeat(22) }, now);
		store.chose(alice, 'only', now);
		store.mailed(alice, 'only', now);
		expect(store.chose(alice, 'only', now)).toMatchObject({ mailed: 'only' });
		expect(store.chose(alice, 'share', now)).not.toHaveProperty('mailed');
	});
});

describe('a link for a post we opened (#298)', () => {
	it('is noted as one once, while it works', () => {
		const storage = memoryStorage();
		const store = createExchangeStore(storage);
		store.opened(link(), now);
		expect(store.get(alice, now).post).toBeUndefined();
		store.forPost(alice, now);
		store.forPost(alice, now);
		expect(createExchangeStore(storage).get(alice, now)).toMatchObject({ post: true });
		// opening the same link again keeps it
		store.opened(link(), now);
		expect(store.get(alice, now).post).toBe(true);
		// nothing for a link we did not open
		store.forPost(carol, now);
		expect(store.get(carol, now)).toBeUndefined();
	});
});
