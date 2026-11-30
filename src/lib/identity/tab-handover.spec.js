import { describe, expect, it } from 'vitest';
import { createTabHandover } from './tab-handover.js';
import { createHeldStorage } from './held-storage.js';

// Tabs of one browser, as BroadcastChannels of one origin and one Web Lock: a tab that is
// about to make a temporary identity takes over the one another tab has.

/** the channels of one origin: what one posts, the others get, asynchronously */
function origin() {
	const channels = new Set();
	return () => {
		const listeners = [];
		const channel = {
			postMessage(message) {
				const copy = structuredClone(message);
				for (const other of channels) if (other !== channel) setTimeout(() => other.listeners.forEach((listener) => listener({ data: copy })));
			},
			addEventListener: (type, listener) => type === 'message' && listeners.push(listener),
			listeners
		};
		channels.add(channel);
		return channel;
	};
}

/** one lock: callbacks run one after the other */
function lock() {
	let tail = Promise.resolve();
	return {
		request(name, callback) {
			const run = tail.then(() => callback());
			tail = run.catch(() => {});
			return run;
		}
	};
}

const root = (byte) => new Uint8Array(32).fill(byte);

describe('the temporary identity between tabs', () => {
	it('a second tab takes over the identity of the first, with what it held; the first steps back', async () => {
		const channel = origin();
		const locks = lock();
		const first = createTabHandover({ channel: channel(), locks, answerMs: 50 });
		const second = createTabHandover({ channel: channel(), locks, answerMs: 50 });

		const made = await first.start(async (adopted) => adopted);
		expect(made).toBeUndefined();
		let given = false;
		first.serve({ did: 'did:key:z6MkFirst', give: () => ({ root: root(7), held: [['decontact.exchanges.v1', '{"a":1}']] }), onGiven: () => (given = true) });

		const adopted = await second.start(async (it) => it);
		expect(adopted).toEqual({ did: 'did:key:z6MkFirst', root: root(7), held: [['decontact.exchanges.v1', '{"a":1}']] });
		expect(given).toBe(true);

		// the first serves no more: a third tab finds the second
		second.serve({ did: 'did:key:z6MkFirst', give: () => ({ root: root(7), held: [] }), onGiven: () => {} });
		const third = createTabHandover({ channel: channel(), locks, answerMs: 50 });
		expect((await third.start(async (it) => it))?.did).toBe('did:key:z6MkFirst');
	});

	it('without another tab, or with one that serves nothing, a tab makes its own', async () => {
		const channel = origin();
		const alone = createTabHandover({ channel: channel(), locks: lock(), answerMs: 30 });
		expect(await alone.start(async (adopted) => adopted ?? 'own')).toBe('own');
		const secured = createTabHandover({ channel: channel(), locks: lock(), answerMs: 30 });
		secured.serve({ did: 'did:key:z6MkSecured', give: () => ({ root: root(1), held: [] }) });
		secured.stop();
		const next = createTabHandover({ channel: channel(), locks: lock(), answerMs: 30 });
		expect(await next.start(async (adopted) => adopted ?? 'own')).toBe('own');
	});

	it('two tabs starting at once under the lock: the second takes the first one\'s', async () => {
		const channel = origin();
		const locks = lock();
		const a = createTabHandover({ channel: channel(), locks, answerMs: 50 });
		const b = createTabHandover({ channel: channel(), locks, answerMs: 50 });
		const make = (tab, did) => (adopted) => {
			const identity = adopted?.did ?? did;
			tab.serve({ did: identity, give: () => ({ root: root(3), held: [] }), onGiven: () => {} });
			return Promise.resolve(identity);
		};
		const [one, two] = await Promise.all([a.start(make(a, 'did:key:z6MkA')), b.start(make(b, 'did:key:z6MkB'))]);
		expect([one, two]).toEqual(['did:key:z6MkA', 'did:key:z6MkA']);
	});

	it('without a BroadcastChannel, every tab makes its own', async () => {
		const tab = createTabHandover({ channel: null, locks: undefined });
		expect(await tab.start(async (adopted) => adopted ?? 'own')).toBe('own');
	});
});

describe('held storage handed over', () => {
	it('what is held goes as entries, and is held in the other tab', () => {
		const written = new Map();
		const backing = { getItem: (key) => written.get(key) ?? null, setItem: (key, value) => written.set(key, value), removeItem: (key) => written.delete(key) };
		const one = createHeldStorage(backing);
		one.hold();
		one.setItem('decontact.exchanges.v1', '{"a":1}');
		one.removeItem('onboardingTokens');
		expect(one.snapshot()).toEqual([
			['decontact.exchanges.v1', '{"a":1}'],
			['onboardingTokens', null]
		]);
		const two = createHeldStorage(backing);
		two.adopt([...one.snapshot(), ['bad', 1], 'nonsense']);
		expect(two.holding).toBe(true);
		expect(two.getItem('decontact.exchanges.v1')).toBe('{"a":1}');
		expect(two.getItem('bad')).toBeNull();
		expect(written.size).toBe(0);
	});
});
