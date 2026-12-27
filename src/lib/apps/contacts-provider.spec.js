import { describe, expect, it } from 'vitest';
import { UcepError } from '@le-space/ucep';
import { PER_HOUR, contactsCommands } from './contacts-provider.js';
import {
	ADDED_KEPT_MS,
	forgetExpiredInvitations,
	forgetOldAdded,
	keyValueIn
} from './app-storage.js';
import { refKeyOf } from './contacts-cards.js';
import { encodeProviderLink } from '@le-space/ucep';
// the sequences of the spec's vectors for `add` (contacts-add.spec.js has its cards)
import addVectorsText from './contacts-add-v1.json?raw';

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
			['get', 'contacts:card:read'],
			['apps', 'contacts:app:read']
		]);
	});
});

// made-up peers, as the spec's examples have them
const PEER = '12D3KooWNwxuvbxdgRfVHKgGBXjfEc6VMVT2pKZoKzsqAvNT5jie';
const appLink = (ext) => encodeProviderLink({ peerId: PEER, extensionIds: [ext] });
const INVOICES = { link: appLink('invoice'), label: 'Invoices' };
const CALENDAR = { link: appLink('calendar'), label: 'Calendar' };
/** CARDS, where Erika shows two apps, Max one, and our own card and the placeholder one each */
const WITH_APPS = CARDS.map((card) => ({
	...card,
	apps:
		card.firstName === 'Erika'
			? [INVOICES, { link: 'https://example.org/', label: 'No app' }, CALENDAR]
			: [INVOICES]
}));

describe('apps', () => {
	it('lists the apps the contacts show, with the name of each card; never those of our own card', async () => {
		const { all } = commands(WITH_APPS);
		const answer = await all.apps.handler({ argsJson: {}, grant });
		expect(answer.next).toBe(undefined);
		const byName = (name) =>
			answer.apps.filter((it) => it.name === name).map(({ link, label }) => ({ link, label }));
		// what is no app on Erika's card is left out, without an error
		expect(byName('Erika Mustermann')).toEqual([INVOICES, CALENDAR]);
		expect(byName('Max Mustermann')).toEqual([INVOICES]);
		expect(answer.apps.length).toBe(3);
		// each entry names its card by the ref `search` gives
		const found = (await all.search.handler({ argsJson: { query: 'mu' }, grant })).cards;
		for (const app of answer.apps)
			expect(app.ref).toBe(found.find((it) => it.name === app.name).ref);
		expect(Object.keys(answer.apps[0]).sort()).toEqual(['label', 'link', 'name', 'ref']);
	});
	it('a card without a name is named by its organisation', async () => {
		const { all } = commands([
			{
				_id: 'contact:did:key:z6MkFirm',
				owner: 'did:key:z6MkFirm',
				organization: 'Beispiel GmbH',
				apps: [INVOICES]
			}
		]);
		expect((await all.apps.handler({ argsJson: {}, grant })).apps).toMatchObject([
			{ name: 'Beispiel GmbH', ...INVOICES }
		]);
	});
	it('no card shows an app: an empty list, not an error', async () => {
		const { all } = commands();
		expect(await all.apps.handler({ argsJson: {}, grant })).toEqual({ apps: [] });
		expect(await all.apps.handler({ argsJson: undefined, grant })).toEqual({ apps: [] });
	});
	it('only the apps of one extension, with ext', async () => {
		const { all } = commands(WITH_APPS);
		const answer = await all.apps.handler({ argsJson: { ext: 'calendar' }, grant });
		expect(answer.apps).toMatchObject([{ name: 'Erika Mustermann', ...CALENDAR }]);
		expect((await all.apps.handler({ argsJson: { ext: 'sheet' }, grant })).apps).toEqual([]);
	});
	it('reads on with next, in the same order, each entry once', async () => {
		const { all } = commands(WITH_APPS);
		const whole = (await all.apps.handler({ argsJson: {}, grant })).apps;
		const first = await all.apps.handler({ argsJson: { limit: 2 }, grant });
		expect(first.apps).toEqual(whole.slice(0, 2));
		expect(first.next).toMatch(/^[A-Za-z0-9_-]{1,64}$/);
		const second = await all.apps.handler({ argsJson: { limit: 2, after: first.next }, grant });
		expect(second).toEqual({ apps: whole.slice(2) });
		// a page that ends where the list ends has no next
		expect((await all.apps.handler({ argsJson: { limit: 3 }, grant })).next).toBe(undefined);
	});
	it('search and get do not tell who shows which app', async () => {
		const { all } = commands(WITH_APPS);
		const found = await all.search.handler({ argsJson: { query: 'erika' }, grant });
		expect(JSON.stringify(found)).not.toContain('web+ucep');
		const card = await all.get.handler({ argsJson: { ref: found.cards[0].ref }, grant });
		expect(card).not.toHaveProperty('apps');
		expect(JSON.stringify(card)).not.toContain('web+ucep');
	});
	it('arguments outside the rules name their field, an after that is none /after', async () => {
		const { all } = commands(WITH_APPS);
		for (const [argsJson, field] of [
			[{ limit: 0 }, '/limit'],
			[{ limit: 21 }, '/limit'],
			[{ limit: '2' }, '/limit'],
			[{ ext: 'Invoice' }, '/ext'],
			[{ ext: 7 }, '/ext'],
			[{ after: 'nothing' }, '/after'],
			[{ after: 7 }, '/after'],
			[{ after: `${'a'.repeat(22)}8` }, '/after'],
			[{ query: 'mu' }, '/query']
		]) {
			const error = await errorOf(all.apps.handler({ argsJson, grant }));
			expect(error.code, JSON.stringify(argsJson)).toBe('INVALID_ARGUMENTS');
			expect(error.data, JSON.stringify(argsJson)).toEqual({ field });
		}
		// one that names a card we do not have, or an app its card no longer shows
		const [first] = (await all.apps.handler({ argsJson: {}, grant })).apps;
		for (const after of [`${'_'.repeat(22)}0`, `${first.ref}7`]) {
			const error = await errorOf(all.apps.handler({ argsJson: { after }, grant }));
			expect(error.code, after).toBe('INVALID_ARGUMENTS');
			expect(error.data, after).toEqual({ field: '/after' });
		}
	});
	it('a full page stays below 44 KiB, also when every character takes four bytes', async () => {
		// as long as a link may be: a relay's address, as often as fits in 1000 characters
		const addr =
			'/dns4/relay.example.org/tcp/443/wss/p2p/12D3KooWRRTABGpNfhK6AsTtgKunE3UDqZD4wTt7S7kheKr3kXtL/p2p-circuit';
		const longLink = (ext) => {
			let link = appLink(ext);
			for (let n = 1; ; n++) {
				const next = encodeProviderLink({
					peerId: PEER,
					addrs: Array.from({ length: n }, () => addr),
					extensionIds: [ext]
				});
				if (next.length > 1000) return link;
				link = next;
			}
		};
		const wide = (count) => '𝒜'.repeat(count);
		const cards = Array.from({ length: 3 }, (_, i) => ({
			_id: `contact:did:key:z6MkWide${i}`,
			owner: `did:key:z6MkWide${i}`,
			firstName: wide(100),
			lastName: wide(100),
			apps: Array.from({ length: 8 }, (_, n) => ({ link: longLink(`ext-${n}`), label: wide(60) }))
		}));
		const { all } = commands(cards);
		const answer = await all.apps.handler({ argsJson: {}, grant });
		expect(answer.apps.length).toBe(20);
		expect(answer.apps[0].link.length).toBeGreaterThan(900);
		expect([...answer.apps[0].name].length).toBeLessThanOrEqual(200);
		expect(answer.next).toMatch(/^[A-Za-z0-9_-]{1,64}$/);
		expect(new TextEncoder().encode(JSON.stringify(answer)).length).toBeLessThan(44 * 1024);
		// and the rest follows
		const rest = await all.apps.handler({ argsJson: { after: answer.next }, grant });
		expect(rest.apps.length).toBe(4);
		expect(rest.next).toBe(undefined);
	});
	it(`at most ${PER_HOUR.apps} calls an hour, then RATE_LIMITED with too-many-requests and when to try again`, async () => {
		const { all, clock } = commands(WITH_APPS);
		for (let i = 0; i < PER_HOUR.apps; i++) await all.apps.handler({ argsJson: {}, grant });
		const error = await errorOf(all.apps.handler({ argsJson: {}, grant }));
		expect(error.code).toBe('RATE_LIMITED');
		expect(error.data).toEqual({ reason: 'too-many-requests', retryAfterMs: 60 * 60_000 });
		await all.apps.handler({ argsJson: {}, grant: { grantId: 'g2' } });
		clock.now += 60 * 60_000 + 1;
		await all.apps.handler({ argsJson: {}, grant });
	});
});

/** a storage in memory */
function memory() {
	const items = new Map();
	return {
		getItem: (key) => items.get(key) ?? null,
		setItem: (key, value) => void items.set(key, value)
	};
}

/**
 * The commands with `add`, over a book that starts with CARDS: what an app adds lands in it,
 * as p2p-operations.js puts it (an owner of its own, a copy, the app's mark).
 */
function adding({ perHour, slow = false } = {}) {
	const cards = [...CARDS];
	const marks = [];
	let made = 0;
	let key;
	const all = contactsCommands({
		cards: () => cards,
		me: () => ME,
		refKey: () => (key ??= refKeyOf(signer)),
		added: keyValueIn(memory(), 'added'),
		addCard: async (entries, app) => {
			if (slow) await new Promise((resolve) => setTimeout(resolve, 20));
			made++;
			const owner = `did:key:z6MkAdded${made}`;
			cards.push({ ...entries, _id: `contact:${owner}`, owner, snapshot: true, app });
			marks.push(app);
			return `contact:${owner}`;
		},
		...(perHour ? { perHour } : {})
	});
	return { all, cards, marks, made: () => made };
}
const appGrant = { grantId: 'g-app', label: 'Invoices (test)' };
const add = (all, args, { grant: g = appGrant, peerId = 'peer-app' } = {}) =>
	all.add.handler({ argsJson: args, grant: g, peerId, requestId: crypto.randomUUID() });

describe('add', () => {
	const addVectors = JSON.parse(addVectorsText);
	for (const sequence of addVectors.sequences) {
		it(`the spec's sequence ${sequence.name}: ${sequence.description}`, async () => {
			const { all, cards } = adding({ perHour: { add: sequence.limitPerHour } });
			const before = cards.length;
			/** @type {(string | undefined)[]} */
			const refs = [];
			for (const step of sequence.steps) {
				const answer = await add(all, step.args).then(
					(value) => ({ value }),
					(error) => ({ error })
				);
				if (step.expected.refused) {
					expect(answer.error?.code).toBe(
						step.expected.refused === 'card-invalid' ? 'INVALID_ARGUMENTS' : 'RATE_LIMITED'
					);
					expect(answer.error?.data?.reason).toBe(step.expected.refused);
					refs.push(undefined);
				} else if (step.expected.added) {
					expect(answer.value.ref).toMatch(/^[A-Za-z0-9_-]{22}$/);
					expect(refs).not.toContain(answer.value.ref);
					refs.push(answer.value.ref);
				} else {
					expect(answer.value).toEqual({ ref: refs[step.expected.sameAs] });
					refs.push(answer.value.ref);
				}
			}
			expect(cards.length - before).toBe(sequence.cards);
		});
	}

	it('the card lands in the book marked with the app, and search and get answer it', async () => {
		const { all, marks } = adding();
		const { ref } = await add(all, {
			id: 'c-1',
			card: {
				givenName: 'Lena',
				familyName: 'Beispiel',
				organization: 'Beispiel AG',
				addresses: [{ label: 'work', city: 'Musterdorf', country: 'AT' }],
				extras: [{ key: 'customer-number', label: 'Customer number', value: '10042' }]
			}
		});
		expect(marks).toEqual([{ label: 'Invoices (test)', at: expect.any(Number) }]);
		const found = await all.search.handler({ argsJson: { query: 'lena' }, grant });
		expect(found.cards).toEqual([
			{ ref, name: 'Lena Beispiel', organization: 'Beispiel AG', city: 'Musterdorf' }
		]);
		expect(await all.get.handler({ argsJson: { ref }, grant })).toMatchObject({
			ref,
			addresses: [{ label: 'work', city: 'Musterdorf', country: 'AT' }],
			extras: [{ key: 'customer-number', label: 'Customer number', value: '10042' }]
		});
	});

	it('a card like one in the book is added all the same, with the same kind of answer', async () => {
		const { all, made } = adding();
		const twin = await add(all, {
			id: 'twin',
			card: { givenName: 'Erika', familyName: 'Mustermann' }
		});
		const other = await add(all, { id: 'other', card: { givenName: 'Nora', familyName: 'Neu' } });
		expect(Object.keys(twin)).toEqual(['ref']);
		expect(Object.keys(other)).toEqual(['ref']);
		expect(made()).toBe(2);
	});

	it('a card sent twice at once is one card', async () => {
		const { all, made } = adding({ slow: true });
		const args = { id: 'c-1', card: { name: 'Erika Mustermann' } };
		const [a, b] = await Promise.all([add(all, args), add(all, args)]);
		expect(a).toEqual(b);
		expect(made()).toBe(1);
	});

	it('ids are kept per app: another app may use the same id, pairing again keeps them', async () => {
		const { all, made } = adding();
		const args = { id: 'c-1', card: { name: 'Erika Mustermann' } };
		const first = await add(all, args);
		// the same app under a new grant (it paired again): the same card
		expect(await add(all, args, { grant: { grantId: 'g-new', label: 'Invoices (test)' } })).toEqual(
			first
		);
		// another app: its own card
		expect(await add(all, args, { peerId: 'peer-other' })).not.toEqual(first);
		expect(made()).toBe(2);
	});

	it(`at most ${PER_HOUR.add} cards an hour, then RATE_LIMITED with too-many-cards and when to try again`, async () => {
		const { all } = adding({ perHour: { add: 2 } });
		await add(all, { id: 'a', card: { name: 'A' } });
		await add(all, { id: 'b', card: { name: 'B' } });
		const error = await errorOf(add(all, { id: 'c', card: { name: 'C' } }));
		expect(error).toBeInstanceOf(UcepError);
		expect(error).toMatchObject({ code: 'RATE_LIMITED', data: { reason: 'too-many-cards' } });
		expect(error.data.retryAfterMs).toBeGreaterThan(0);
	});

	it('a refused card names its member; nothing is added', async () => {
		const { all, made } = adding();
		const error = await errorOf(
			add(all, { id: 'c-1', card: { name: 'Erika', emails: [{ label: 'work', value: 'erika@' }] } })
		);
		expect(error).toMatchObject({
			code: 'INVALID_ARGUMENTS',
			data: { field: '/card/emails/0/value', reason: 'card-invalid' }
		});
		expect((await errorOf(add(all, { id: 'a.b', card: { name: 'Erika' } }))).data).toEqual({
			field: '/id'
		});
		expect(made()).toBe(0);
	});

	it('is offered only with a place to keep cards, and help lists it then', () => {
		expect(commands().all).not.toHaveProperty('add');
		const { all } = adding();
		expect(all.add).toMatchObject({ scope: 'contacts:card:create', idempotent: true });
		expect(all.help.handler().commands.map((it) => it.name)).toContain('add');
	});

	it('mailbox answers that no mailbox is kept at the moment: the app adds while the book is open', async () => {
		expect(commands().all).not.toHaveProperty('mailbox');
		const { all } = adding();
		expect(all.mailbox).toMatchObject({ scope: 'contacts:card:create' });
		expect(all.help.handler().commands.map((it) => it.name)).toContain('mailbox');
		const error = await errorOf(all.mailbox.handler({ argsJson: {}, grant }));
		expect(error.code).toBe('UNAVAILABLE');
		expect(error.data).toEqual({ reason: 'no-mailbox' });
	});

	it('forgets the ids of cards added long ago', async () => {
		const added = keyValueIn(memory(), 'added');
		const now = 10 * ADDED_KEPT_MS;
		await added.set('peer a', { key: 'peer a', ref: 'r1', at: now - ADDED_KEPT_MS - 1 });
		await added.set('peer b', { key: 'peer b', ref: 'r2', at: now - 1000 });
		await forgetOldAdded(added, now);
		expect((await added.values()).map((it) => it.key)).toEqual(['peer b']);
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
