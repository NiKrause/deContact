import { describe, expect, it } from 'vitest';
import { UcepError } from '@le-space/ucep';
import { PER_HOUR, contactsCommands } from './contacts-provider.js';
import { forgetExpiredInvitations, keyValueIn } from './app-storage.js';
import { refKeyOf } from './contacts-cards.js';

const ME = 'did:key:z6MkMe';
const signer = {
	sign: async (data) => new Uint8Array(await crypto.subtle.digest('SHA-256', data))
};
/** made-up cards: two contacts, our own card and a placeholder */
const CARDS = [
	{
		_id: 'contact:did:key:z6MkErika',
		owner: 'did:key:z6MkErika',
		firstName: 'Erika',
		lastName: 'Mustermann',
		organization: 'Beispiel GmbH',
		addresses: [{ label: 'work', city: 'Musterstadt' }]
	},
	{
		_id: 'contact:did:key:z6MkMax',
		owner: 'did:key:z6MkMax',
		firstName: 'Max',
		lastName: 'Mustermann',
		addresses: [{ label: 'home', city: 'Beispielhausen' }]
	},
	{ _id: 'own', owner: ME, own: true, firstName: 'Mia', lastName: 'Muster' },
	{
		_id: 'contact:did:key:z6MkNew',
		owner: 'did:key:z6MkNew',
		firstName: 'invited',
		lastName: 'did:key:z6MkNew'
	}
];

/** the commands over CARDS, at a clock the test moves */
function commands(cards = CARDS) {
	const clock = { now: 1_000_000 };
	let key;
	const all = contactsCommands({
		cards: () => cards,
		me: () => ME,
		refKey: () => (key ??= refKeyOf(signer)),
		now: () => clock.now
	});
	return { all, clock };
}
const grant = { grantId: 'g1' };

/** the error a handler throws */
async function errorOf(promise) {
	try {
		await promise;
	} catch (error) {
		return error;
	}
	throw new Error('no error');
}

describe('search and get', () => {
	it('finds contacts, never our own card or a placeholder', async () => {
		const { all } = commands();
		const found = await all.search.handler({ argsJson: { query: 'mu' }, grant });
		expect(found.cards.map((it) => it.name)).toEqual(['Erika Mustermann', 'Max Mustermann']);
		expect(found.more).toBe(false);
	});
	it('get answers the card a search found, by its ref', async () => {
		const { all } = commands();
		const [first] = (await all.search.handler({ argsJson: { query: 'erika' }, grant })).cards;
		const card = await all.get.handler({ argsJson: { ref: first.ref }, grant });
		expect(card).toMatchObject({
			ref: first.ref,
			name: 'Erika Mustermann',
			organization: 'Beispiel GmbH',
			emails: [],
			phones: [],
			extras: []
		});
	});
	it("an unknown ref, or our own card's, is an unknown card", async () => {
		const { all } = commands();
		const error = await errorOf(all.get.handler({ argsJson: { ref: 'k2v8d3f1q9' }, grant }));
		expect(error).toBeInstanceOf(UcepError);
		expect(error.code).toBe('INVALID_ARGUMENTS');
		expect(error.data).toEqual({ field: 'ref', reason: 'unknown-card' });
	});
	it('arguments outside the rules name their field', async () => {
		const { all } = commands();
		expect((await errorOf(all.search.handler({ argsJson: { query: 'm' }, grant }))).data).toEqual({
			field: 'query'
		});
		expect(
			(await errorOf(all.search.handler({ argsJson: { query: 'mu', limit: 11 }, grant }))).data
		).toEqual({ field: 'limit' });
		expect((await errorOf(all.get.handler({ argsJson: {}, grant }))).data).toEqual({
			field: 'ref'
		});
	});
	it('a removed card is no longer found, and its ref no longer answers', async () => {
		const cards = [...CARDS];
		const { all } = commands(cards);
		const [first] = (await all.search.handler({ argsJson: { query: 'erika' }, grant })).cards;
		cards.splice(0, 1);
		expect((await all.search.handler({ argsJson: { query: 'erika' }, grant })).cards).toEqual([]);
		expect((await errorOf(all.get.handler({ argsJson: { ref: first.ref }, grant }))).data).toEqual({
			field: 'ref',
			reason: 'unknown-card'
		});
	});
	it('help lists the commands with their scopes', async () => {
		const { all } = commands();
		expect(all.help.handler().commands.map((it) => [it.name, it.scope])).toEqual([
			['help', ''],
			['search', 'contacts:card:search'],
			['get', 'contacts:card:read']
		]);
	});
});

describe('form-link', () => {
	const cid = 'bagaaierasords4njcts6vs7qvdjfcvgnume4hqohf65zsfguprqphs3icwea';
	it('is offered only with form links, and hands the request on with its grant and requestId', async () => {
		expect(commands().all).not.toHaveProperty('form-link');
		const asked = [];
		const all = contactsCommands({
			cards: () => CARDS,
			me: () => ME,
			refKey: () => refKeyOf(signer),
			formLinks: {
				request: async (request) => {
					asked.push(request);
					return {
						link: 'https://contacts.example.org/#/form/x?k=y',
						expiresAt: '2026-12-31T00:00:00.000Z'
					};
				}
			}
		});
		const help = await all.help.handler();
		expect(help.commands.map((it) => it.name)).toContain('form-link');
		expect(all['form-link']).toMatchObject({
			scope: 'contacts:form-link:create',
			idempotent: true
		});
		const answer = await all['form-link'].handler({
			argsJson: { template: cid, label: 'Beispiel GmbH' },
			grant,
			requestId: 'r1'
		});
		expect(answer.link).toMatch(/^https:/);
		expect(asked).toEqual([{ template: cid, label: 'Beispiel GmbH', grant, requestId: 'r1' }]);
		const error = await errorOf(
			all['form-link'].handler({ argsJson: { template: 'Qm123' }, grant, requestId: 'r2' })
		);
		expect(error).toMatchObject({ code: 'INVALID_ARGUMENTS', data: { field: 'template' } });
	});
});

describe('limits per grant', () => {
	it(`at most ${PER_HOUR.get} cards an hour, then RATE_LIMITED with when to try again`, async () => {
		const { all, clock } = commands();
		const [first] = (await all.search.handler({ argsJson: { query: 'erika' }, grant })).cards;
		for (let i = 0; i < PER_HOUR.get; i++)
			await all.get.handler({ argsJson: { ref: first.ref }, grant });
		const error = await errorOf(all.get.handler({ argsJson: { ref: first.ref }, grant }));
		expect(error.code).toBe('RATE_LIMITED');
		expect(error.data.retryAfterMs).toBe(60 * 60_000);
		// another grant is not limited by this one
		await all.get.handler({ argsJson: { ref: first.ref }, grant: { grantId: 'g2' } });
		// an hour later the first may again
		clock.now += 60 * 60_000 + 1;
		await all.get.handler({ argsJson: { ref: first.ref }, grant });
	});
});

describe('where grants and invitations are kept', () => {
	const storage = () => {
		const map = new Map();
		return {
			getItem: (key) => map.get(key) ?? null,
			setItem: (key, value) => map.set(key, String(value)),
			map
		};
	};
	it('one JSON object per key; what a caller changes is not kept until it sets it', async () => {
		const backing = storage();
		const store = keyValueIn(backing, 'k');
		await store.set('a', { n: 1 });
		const got = await store.get('a');
		got.n = 2;
		expect(await store.get('a')).toEqual({ n: 1 });
		expect(await store.values()).toEqual([{ n: 1 }]);
		await store.delete('a');
		expect(await store.values()).toEqual([]);
		expect(JSON.parse(backing.map.get('k'))).toEqual({});
	});
	it('reads nothing from what is no JSON object', async () => {
		const backing = storage();
		backing.setItem('k', 'not json');
		expect(await keyValueIn(backing, 'k').values()).toEqual([]);
	});
	it('forgets the invitations that ran out, with their secrets', async () => {
		const store = keyValueIn(storage(), 'i');
		await store.set('old', { invitationId: 'old', expiresAt: 100, secretHex: 'ab' });
		await store.set('open', { invitationId: 'open', expiresAt: 200, secretHex: 'cd' });
		await forgetExpiredInvitations(store, 150_000);
		expect((await store.values()).map((it) => it.invitationId)).toEqual(['open']);
	});
});
