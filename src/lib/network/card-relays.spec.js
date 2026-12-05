import { describe, expect, it } from 'vitest';
import { MAX_CONTACT_RELAYS, contactRelays, namesRelays, relaysOfCard, relaysToAdopt, sameRelays, withRelays } from './card-relays.js';
import { MAX_OWN_RELAYS } from './own-relays.js';

const a = '12D3KooWQmMRcN42peG5wDCpEp4DyDfygxaArF3fN7CgzCra9sHf';
const b = '12D3KooWAekFAw4rmF3vpu6gXvdtF76JVoqba84xJAXGNXqoXi6V';
const c = '12D3KooWGMYMmN1RGUYjWaSV6P3XtnBjwnosnJGNMnttfVCRnd6g';
const d = '12D3KooWRBhwfeP2Y4TCx1SM6s9rUoHhR5STiGwxBhgFRcw3UERE';
const secure = (id, host = 'relay.example.org') => `/dns4/${host}/tcp/443/tls/ws/p2p/${id}`;
const plain = (id) => `/ip4/192.0.2.7/tcp/9092/ws/p2p/${id}`;
const relay = (id, addresses = [secure(id)]) => ({ id, addresses });
const https = 'https:';

describe('relaysOfCard', () => {
	it('reads the relays a card names', () => {
		expect(relaysOfCard({ relays: [relay(a), relay(b)] }, https)).toEqual([relay(a), relay(b)]);
	});

	it('is empty for a card that says nothing, and tells that apart from a card with none', () => {
		expect(relaysOfCard({ firstName: 'Alice' }, https)).toEqual([]);
		expect(relaysOfCard(undefined, https)).toEqual([]);
		expect(namesRelays({ firstName: 'Alice' })).toBe(false);
		expect(namesRelays({ relays: [] })).toBe(true);
		expect(namesRelays({ relays: 'none' })).toBe(false);
	});

	it("leaves out what a browser may not dial, whatever a contact's card says", () => {
		const card = {
			relays: [
				relay(a, [plain(a)]),
				relay(b, [secure(a)]),
				{ id: c, addresses: 'no list' },
				null,
				{ id: 7, addresses: [secure(c)] },
				relay(d, [secure(d), `/ip4/192.0.2.7/tcp/9091/p2p/${d}`, 42]),
				relay(d, [secure(d, 'again.example.org')])
			]
		};
		expect(relaysOfCard(card, https)).toEqual([relay(d)]);
		// a page served over http may dial a plain WebSocket (local development)
		expect(relaysOfCard({ relays: [relay(a, [plain(a)])] }, 'http:')).toEqual([relay(a, [plain(a)])]);
	});

	it('keeps to the maximum', () => {
		const ids = [a, b, c, d];
		expect(ids.length).toBeGreaterThan(MAX_OWN_RELAYS);
		expect(relaysOfCard({ relays: ids.map((id) => relay(id)) }, https).map((it) => it.id)).toEqual(ids.slice(0, MAX_OWN_RELAYS));
	});
});

describe('withRelays', () => {
	const card = { _id: 'own', firstName: 'Alice', devices: [{ peer: a, seenAt: 1 }] };

	it('names our relays on our card, and keeps the rest of it', () => {
		expect(withRelays(card, [relay(a)], https)).toEqual({ ...card, relays: [relay(a)] });
	});

	it('writes nothing when the card says so already', () => {
		expect(withRelays({ ...card, relays: [relay(a)] }, [relay(a)], https)).toBeNull();
		expect(withRelays({ ...card, relays: [] }, [], https)).toBeNull();
	});

	it('writes nothing on a card that never named a relay while there is none', () => {
		expect(withRelays(card, [], https)).toBeNull();
	});

	it('says that the last one is gone', () => {
		expect(withRelays({ ...card, relays: [relay(a)] }, [], https)).toEqual({ ...card, relays: [] });
	});

	it('takes other addresses of a relay, and another order, for a change', () => {
		expect(withRelays({ ...card, relays: [relay(a)] }, [relay(a, [secure(a, 'new.example.org')])], https)?.relays).toEqual([relay(a, [secure(a, 'new.example.org')])]);
		expect(sameRelays([relay(a), relay(b)], [relay(b), relay(a)])).toBe(false);
	});
});

describe('relaysToAdopt', () => {
	it('takes nothing from a card that says nothing about relays', () => {
		expect(relaysToAdopt({ firstName: 'Alice' }, [relay(a)], https)).toBeUndefined();
		expect(relaysToAdopt(undefined, [relay(a)], https)).toBeUndefined();
	});

	it("takes nothing when the card names the device's list", () => {
		expect(relaysToAdopt({ relays: [relay(a)] }, [relay(a)], https)).toBeUndefined();
		expect(relaysToAdopt({ relays: [] }, [], https)).toBeUndefined();
	});

	it('takes a relay another device entered, and the removal of one', () => {
		expect(relaysToAdopt({ relays: [relay(a), relay(b)] }, [relay(a)], https)).toEqual([relay(a), relay(b)]);
		expect(relaysToAdopt({ relays: [] }, [relay(a)], https)).toEqual([]);
	});
});

describe('contactRelays', () => {
	const me = 'did:key:me';
	const card = (owner, relays) => ({ owner, relays });

	it('names each relay once, with the contacts who name it, most contacts first', () => {
		const cards = [card('did:key:bob', [relay(b)]), card('did:key:carol', [relay(a), relay(b)]), card('did:key:dave', undefined)];
		expect(contactRelays(cards, { me, pageProtocol: https })).toEqual([
			{ ...relay(b), contacts: ['did:key:bob', 'did:key:carol'] },
			{ ...relay(a), contacts: ['did:key:carol'] }
		]);
	});

	it('puts the relay of a card we still wait for first, whoever else names relays (#234)', () => {
		// the placeholder of somebody whose code we read names the relay of that code
		const placeholder = { owner: 'did:key:erin', firstName: 'invited', lastName: 'did:key:erin', relays: [relay(c)] };
		const cards = [card('did:key:bob', [relay(b)]), card('did:key:carol', [relay(a), relay(b)]), placeholder];
		const waiting = (it) => it.firstName === 'invited' && it.lastName === it.owner;
		expect(contactRelays(cards, { me, pageProtocol: https, waiting }).map((it) => it.id)).toEqual([c, b, a]);
		expect(contactRelays(cards, { me, pageProtocol: https, waiting, max: 1 }).map((it) => it.id)).toEqual([c]);
		// and marks it: this device takes a place there
		expect(contactRelays(cards, { me, pageProtocol: https, waiting }).map((it) => it.awaited)).toEqual([true, undefined, undefined]);
		// without that, it is one relay among those a single contact names
		expect(contactRelays(cards, { me, pageProtocol: https }).map((it) => it.id)).toEqual([b, c, a]);
	});

	it('leaves out our own cards, and the relays this device uses anyway', () => {
		const cards = [card(me, [relay(a)]), card('did:key:bob', [relay(b), relay(c)]), { relays: [relay(d)] }];
		expect(contactRelays(cards, { me, known: [b], pageProtocol: https }).map((it) => it.id)).toEqual([c]);
	});

	it('keeps to the maximum, and is empty without cards', () => {
		expect(MAX_CONTACT_RELAYS).toBe(8);
		const cards = [card('did:key:bob', [relay(a), relay(b)]), card('did:key:carol', [relay(b), relay(c)])];
		expect(contactRelays(cards, { me, max: 1, pageProtocol: https }).map((it) => it.id)).toEqual([b]);
		expect(contactRelays(undefined, { me })).toEqual([]);
	});
});
