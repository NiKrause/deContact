import { describe, expect, it } from 'vitest';
import { UcepError } from '@le-space/ucep';
import {
	ENTRIES_PER_HOUR,
	MAILBOX_PREFIX,
	MAIL_MAX_BYTES,
	createMailboxes,
	newMailbox,
	openMail,
	recipientOf,
	relaysOf,
	sealMail
} from './contacts-mailbox.js';
import { cardAdder, contactsCommands } from './contacts-provider.js';
import { keyValueIn } from './app-storage.js';
import { SCOPES, refKeyOf } from './contacts-cards.js';

// The mailboxes of contacts 0.3.0 (extensions/contacts.md "Mailboxes", #317): an app leaves
// cards sealed in a log on a relay while the address book is closed, and the address book adds
// them when it opens, as `add` adds them. All data are made up.

/** a signer that signs alike every time, as Ed25519 does */
const signerOf = (seed) => ({
	sign: async (data) =>
		new Uint8Array(await crypto.subtle.digest('SHA-256', new Uint8Array([...seed, ...data])))
});
const SIGNER = signerOf([1]);
const RELAY =
	'/dns4/relay.example.org/tcp/443/wss/p2p/12D3KooWRRTABGpNfhK6AsTtgKunE3UDqZD4wTt7S7kheKr3kXtL';
const ADDRESS = '/orbitdb/zdpuAx3s6qE9gYbYxwq2TxQ7m5b4fJkLsVwBn8cR1tH2pUoZe';
const KEY = 'q3V9mX0aB7cD2eF5gH8iJ1kL4mN6oP9qR2sT5uV8wXw';
const CARD = { givenName: 'Max', familyName: 'Mustermann', organization: 'Muster & Co. KG' };

/** a log as OrbitDB's events log is to the reader: entries, newest first, and 'update' */
function fakeLog(address) {
	const entries = [];
	const listeners = [];
	let n = 0;
	return {
		address,
		closed: false,
		entries,
		events: { on: (name, run) => name === 'update' && listeners.push(run) },
		async *iterator() {
			for (const entry of [...entries].reverse()) yield entry;
		},
		/** an entry as an app appends it; with `arrive`, it arrives while the address book is open */
		append(value, { arrive = false } = {}) {
			entries.push({ hash: `zdpu-entry-${++n}`, value });
			if (arrive) for (const run of listeners) run();
		},
		async close() {
			this.closed = true;
		}
	};
}

/** a store in memory, as localStorage keeps the grants */
function memoryStorage() {
	const map = new Map();
	return {
		getItem: (key) => map.get(key) ?? null,
		setItem: (key, value) => map.set(key, String(value))
	};
}

const GRANT = {
	grantId: 'g1',
	consumerPeerId: '12D3KooWConsumerExampleOnly',
	scopes: [SCOPES.create],
	label: 'Invoices',
	expiresAt: 0
};

/**
 * The mailboxes of one address book, with the `add` of the commands behind them: a clock the
 * test moves, timers it runs, and the cards added.
 */
function setup({ grants = [GRANT], relays = [RELAY], perHour } = {}) {
	const clock = { now: 1_000_000 };
	const timers = [];
	const logs = new Map();
	const opened = [];
	const book = [];
	const storage = memoryStorage();
	let refKey;
	const adder = cardAdder({
		added: keyValueIn(storage, 'added'),
		addCard: async (entries, app) => {
			book.push({ entries, app });
			return `card-${book.length}`;
		},
		refKey: () => (refKey ??= refKeyOf(SIGNER)),
		now: () => clock.now,
		...(perHour ? { perHour } : {})
	});
	const current = { grants };
	let recipient;
	const mailboxes = createMailboxes({
		kept: keyValueIn(storage, 'mailboxes'),
		open: async (name) => {
			opened.push(name);
			let log = logs.get(name);
			if (!log) logs.set(name, (log = fakeLog(`/orbitdb/zdpu-${name.slice(-8)}`)));
			return log;
		},
		relays: () => relays,
		recipient: () => (recipient ??= recipientOf(SIGNER)),
		grants: async () => current.grants,
		add: (args, grant) => adder.add(args, grant, grant.consumerPeerId),
		now: () => clock.now,
		later: (run, ms) => {
			const timer = { at: clock.now + ms, run, cancelled: false };
			timers.push(timer);
			return () => (timer.cancelled = true);
		}
	});
	const commands = contactsCommands({
		cards: () => [],
		me: () => 'did:key:z6MkMe',
		refKey: () => (refKey ??= refKeyOf(SIGNER)),
		adder,
		mailbox: mailboxes,
		now: () => clock.now
	});
	/** the timers due, run */
	const runDue = async () => {
		for (const timer of timers.splice(0)) {
			if (timer.cancelled) continue;
			if (timer.at <= clock.now) timer.run();
			else timers.push(timer);
		}
		await mailboxes.read();
	};
	return {
		clock,
		timers,
		logs,
		opened,
		book,
		storage,
		adder,
		mailboxes,
		commands,
		current,
		runDue
	};
}

/** the error a promise rejects with */
async function errorOf(promise) {
	try {
		await promise;
	} catch (error) {
		return error;
	}
	throw new Error('it did not fail');
}

describe('a mail', () => {
	it('opens with the private key, the mailbox key and the address it was sealed for', async () => {
		const { keyPair, recipient } = await recipientOf(SIGNER);
		const args = { id: 'c-2026-0042', card: CARD };
		const mail = await sealMail({ recipient, key: KEY, address: ADDRESS }, args);
		expect(Object.keys(mail)).toEqual(['v', 'enc', 'ct']);
		expect(mail.v).toBe(1);
		// 1120 bytes of X-Wing's encapsulated key, base64url without padding
		expect(mail.enc).toHaveLength(1494);
		expect(await openMail(mail, { keyPair, key: KEY, address: ADDRESS })).toEqual({
			ok: true,
			args
		});
	});

	it('does not open with another mailbox key, in another mailbox, or for another address book', async () => {
		const { keyPair, recipient } = await recipientOf(SIGNER);
		const mail = await sealMail(
			{ recipient, key: KEY, address: ADDRESS },
			{ id: 'c-1', card: CARD }
		);
		const otherKey = newMailbox().key;
		expect((await openMail(mail, { keyPair, key: otherKey, address: ADDRESS })).ok).toBe(false);
		// moved into another mailbox: psk_id names the mailbox
		expect((await openMail(mail, { keyPair, key: KEY, address: `${ADDRESS}x` })).ok).toBe(false);
		const other = await recipientOf(signerOf([2]));
		expect((await openMail(mail, { keyPair: other.keyPair, key: KEY, address: ADDRESS })).ok).toBe(
			false
		);
	});

	it('is skipped when it is no mail, too large, changed or not arguments', async () => {
		const { keyPair, recipient } = await recipientOf(SIGNER);
		const box = { keyPair, key: KEY, address: ADDRESS };
		const mail = await sealMail(
			{ recipient, key: KEY, address: ADDRESS },
			{ id: 'c-1', card: CARD }
		);
		for (const value of [null, 'mail', [], { ...mail, v: 2 }, { v: 1 }, { ...mail, enc: 'AAAA' }]) {
			expect((await openMail(value, box)).ok).toBe(false);
		}
		const flipped = mail.ct[5] === 'A' ? 'B' : 'A';
		const changed = { ...mail, ct: mail.ct.slice(0, 5) + flipped + mail.ct.slice(6) };
		expect(await openMail(changed, box)).toEqual({ ok: false, why: 'does not open' });
		expect(await openMail({ ...mail, pad: 'x'.repeat(MAIL_MAX_BYTES) }, box)).toEqual({
			ok: false,
			why: 'too large'
		});
		const notArgs = await sealMail(
			{ recipient, key: KEY, address: ADDRESS },
			/** @type {any} */ ([1])
		);
		expect(await openMail(notArgs, box)).toEqual({ ok: false, why: 'not arguments' });
	});
});

describe('the keys', () => {
	it('the recipient is the same for one identity and another for another, 1216 bytes', async () => {
		const one = await recipientOf(SIGNER);
		expect((await recipientOf(SIGNER)).recipient).toBe(one.recipient);
		expect((await recipientOf(signerOf([2]))).recipient).not.toBe(one.recipient);
		expect(one.recipient).toHaveLength(1622);
	});

	it('a new mailbox has a name that says nothing and a key of 32 random bytes', () => {
		const one = newMailbox();
		expect(one.name.startsWith(MAILBOX_PREFIX)).toBe(true);
		expect(one.name.slice(MAILBOX_PREFIX.length)).toMatch(/^[A-Za-z0-9_-]{20}$/);
		expect(one.key).toMatch(/^[A-Za-z0-9_-]{43}$/);
		expect(newMailbox().key).not.toBe(one.key);
	});

	it('the relays are those this device keeps a place on, secure ones first, at most five', () => {
		const us = '12D3KooWUsExampleOnly';
		const through = (relay) => `${relay}/p2p-circuit/p2p/${us}`;
		const plain = '/ip4/192.0.2.1/tcp/9091/ws/p2p/12D3KooWPlainRelay';
		expect(
			relaysOf([
				'/ip4/192.0.2.9/udp/4001/webrtc-direct/p2p/' + us,
				through(plain),
				through(RELAY),
				`${through(RELAY)}/webrtc`,
				...[1, 2, 3, 4].map((n) => through(`/dns4/r${n}.example.org/tcp/443/wss/p2p/12D3KooWR${n}`))
			])
		).toEqual([
			RELAY,
			...[1, 2, 3, 4].map((n) => `/dns4/r${n}.example.org/tcp/443/wss/p2p/12D3KooWR${n}`)
		]);
	});
});

describe('the command mailbox', () => {
	it('answers the same mailbox for a grant every time, and a new one for another grant', async () => {
		const { commands, opened } = setup();
		const one = await commands.mailbox.handler({ argsJson: {}, grant: GRANT });
		expect(Object.keys(one).sort()).toEqual(['address', 'key', 'name', 'recipient', 'relays']);
		expect(one.relays).toEqual([RELAY]);
		expect(await commands.mailbox.handler({ argsJson: null, grant: GRANT })).toEqual(one);
		expect(opened).toHaveLength(1);
		const other = await commands.mailbox.handler({
			argsJson: {},
			grant: { ...GRANT, grantId: 'g2' }
		});
		expect(other.name).not.toBe(one.name);
		expect(other.key).not.toBe(one.key);
		expect(other.recipient).toBe(one.recipient);
	});

	it('makes one mailbox when a grant asks twice at once', async () => {
		const { commands, opened } = setup();
		const [a, b] = await Promise.all([
			commands.mailbox.handler({ argsJson: {}, grant: GRANT }),
			commands.mailbox.handler({ argsJson: {}, grant: GRANT })
		]);
		expect(a).toEqual(b);
		expect(opened).toHaveLength(1);
	});

	it('says no-mailbox while no relay is reached, and refuses arguments', async () => {
		const { commands } = setup({ relays: [] });
		const error = await errorOf(commands.mailbox.handler({ argsJson: {}, grant: GRANT }));
		expect(error).toBeInstanceOf(UcepError);
		expect(error.code).toBe('UNAVAILABLE');
		expect(error.data).toEqual({ reason: 'no-mailbox' });
		const args = await errorOf(
			setup().commands.mailbox.handler({ argsJson: { x: 1 }, grant: GRANT })
		);
		expect(args.code).toBe('INVALID_ARGUMENTS');
		expect(args.data).toEqual({ field: '/x' });
	});

	it('is offered with add, under its scope, and listed by help', async () => {
		const { commands } = setup();
		expect(commands.mailbox.scope).toBe(SCOPES.create);
		const help = await commands.help.handler();
		expect(help.commands.map((command) => command.name)).toContain('mailbox');
		const without = contactsCommands({
			cards: () => [],
			me: () => 'did:key:z6MkMe',
			refKey: () => refKeyOf(SIGNER),
			mailbox: { answer: async () => ({}) }
		});
		expect(without.mailbox).toBeUndefined();
	});
});

describe('reading the mailboxes', () => {
	/** the app's side: what `mailbox` answered, and a mail left in the log */
	async function leave(env, args, grant = GRANT) {
		const answer = await env.commands.mailbox.handler({ argsJson: {}, grant });
		const log = env.logs.get(answer.name);
		log.append(await sealMail(answer, args));
		return { answer, log };
	}

	it('adds a card that waited, as add adds it: marked, once, and add with its id answers it', async () => {
		const env = setup();
		await leave(env, { id: 'c-2026-0042', card: CARD });
		await env.mailboxes.read();
		expect(env.book).toHaveLength(1);
		expect(env.book[0].app).toEqual({ label: 'Invoices', at: env.clock.now });
		await env.mailboxes.read();
		expect(env.book).toHaveLength(1);
		// the app, online again, sends the same id: the card's ref, nothing added a second time
		const live = await env.commands.add.handler({
			argsJson: { id: 'c-2026-0042', card: CARD },
			grant: GRANT,
			peerId: GRANT.consumerPeerId
		});
		expect(live.ref).toMatch(/^[A-Za-z0-9_-]{22}$/);
		expect(env.book).toHaveLength(1);
	});

	it('reads what arrives while the address book is open', async () => {
		const env = setup();
		const { answer, log } = await leave(env, { id: 'c-1', card: CARD });
		await env.mailboxes.read();
		log.append(await sealMail(answer, { id: 'c-2', card: { ...CARD, givenName: 'Erika' } }), {
			arrive: true
		});
		await env.mailboxes.read();
		expect(env.book.map((it) => it.entries.firstName)).toEqual(['Max', 'Erika']);
	});

	it('skips what does not open and drops a card add refuses, and reads neither again', async () => {
		const env = setup();
		const { answer, log } = await leave(env, {
			id: 'c-1',
			card: { ...CARD, birthday: '1970-01-01' }
		});
		log.append({ v: 1, enc: 'AAAA', ct: 'AAAA' });
		log.append(await sealMail({ ...answer, key: newMailbox().key }, { id: 'c-2', card: CARD }));
		log.append(await sealMail(answer, { id: 'c-3', card: CARD }));
		await env.mailboxes.read();
		expect(env.book).toHaveLength(1);
		const kept = await keyValueIn(env.storage, 'mailboxes').get(GRANT.grantId);
		expect(kept.read).toHaveLength(4);
	});

	it('keeps to the hourly limit of add, and adds the rest once it allows', async () => {
		const env = setup({ perHour: 2 });
		const { answer, log } = await leave(env, { id: 'c-1', card: CARD });
		for (const id of ['c-2', 'c-3']) log.append(await sealMail(answer, { id, card: CARD }));
		await env.mailboxes.read();
		expect(env.book).toHaveLength(2);
		expect(env.timers.filter((timer) => !timer.cancelled)).toHaveLength(1);
		env.clock.now += 30 * 60_000;
		await env.runDue();
		expect(env.book).toHaveLength(2);
		env.clock.now += 31 * 60_000;
		await env.runDue();
		expect(env.book).toHaveLength(3);
	});

	it(`looks at no more than ${ENTRIES_PER_HOUR} entries of a mailbox an hour`, async () => {
		const env = setup();
		const { answer, log } = await leave(env, { id: 'c-0', card: CARD });
		log.entries.length = 0;
		for (let n = 0; n < ENTRIES_PER_HOUR; n++)
			log.entries.push({ hash: `junk-${n}`, value: 'junk' });
		log.entries.push({ hash: 'mail', value: await sealMail(answer, { id: 'c-1', card: CARD }) });
		await env.mailboxes.read();
		expect(env.book).toHaveLength(0);
		env.clock.now += 60 * 60_000 + 1;
		await env.runDue();
		expect(env.book).toHaveLength(1);
	});

	it('no longer reads the mailbox of a grant that was removed or replaced, and forgets its key', async () => {
		const env = setup();
		const { log } = await leave(env, { id: 'c-1', card: CARD });
		env.current.grants = [{ ...GRANT, grantId: 'g-new' }];
		await env.mailboxes.read();
		expect(env.book).toHaveLength(0);
		expect(log.closed).toBe(true);
		expect(await keyValueIn(env.storage, 'mailboxes').values()).toEqual([]);
	});

	it('no longer reads the mailbox of a grant without add', async () => {
		const env = setup();
		await leave(env, { id: 'c-1', card: CARD });
		env.current.grants = [{ ...GRANT, scopes: [SCOPES.search] }];
		await env.mailboxes.read();
		expect(env.book).toHaveLength(0);
	});
});
