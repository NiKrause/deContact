import { describe, expect, it } from 'vitest';
import { generateKeyPairFromSeed } from '@libp2p/crypto/keys';
import { base58btc } from 'multiformats/bases/base58';
import { base64url } from 'multiformats/bases/base64';
import { createInvitation } from '@le-space/orbitdb-access-controller-decontact';
import { encryptionKeysFromSeed, openSeal, seal } from '../encryption/sealing.js';
import { createPairwise } from '../identity/pairwise.js';
import {
	MAX_CLOCK_SKEW_MS,
	MAX_ANSWERS_PER_POST,
	MAX_MAILBOXES,
	ONBOARDING_TOKEN_TTL_MS,
	POST_LINK_DAYS,
	REQUEST_ADDRESS,
	answerAgeOf,
	codeChoiceOf,
	createOnboardingToken,
	createOnboardingTokenStore,
	createReplayGuard,
	createSigner,
	openMessage,
	parseOnboardingToken,
	redeemOnboardingToken,
	replyAgeOf,
	sealMessage,
	verifyOnboardingToken
} from './contact-messages.js';

const seedOf = (n) => new Uint8Array(32).fill(n);
async function person(n) {
	const seed = seedOf(n);
	const key = await generateKeyPairFromSeed('Ed25519', seed);
	const did = `did:key:${base58btc.encode(new Uint8Array([0xed, 0x01, ...key.publicKey.raw]))}`;
	return { seed, did, signer: await createSigner(seed, did), keys: await encryptionKeysFromSeed(seed, { did }) };
}

const alice = await person(1);
const bob = await person(2);
const carol = await person(3);
const bookOf = (p) => `/orbitdb/zdpu${p.did.slice(-20)}`;

const now = 1_800_000_000_000;
/** how `me` opens what arrives on its topic */
const as = (me, extra = {}) => ({ me: me.did, keys: me.keys, now, ...extra });

/** a request from `from` to `to`, as their app sends it */
async function request(from, to, extra = {}, options = { now }) {
	const data = { sharedAddress: bookOf(from), invitation: await createInvitation(from.seed, from.did, to.did) };
	return sealMessage(from.signer, { command: REQUEST_ADDRESS, recipient: to.did, data, ...extra }, options);
}

// part of the format (contact-messages.js)
const contextFor = (recipient) => `decontact/request/v1\n${recipient.did}`;

/** the signed message inside, as `to` opens it */
async function unsealed(text, to = alice) {
	const bytes = await openSeal(to.keys, JSON.parse(text).sealed, { context: contextFor(to) });
	return new TextDecoder().decode(bytes);
}

/** a signed message sealed for `to`, as anybody can make one */
async function sealedFor(signedText, to = alice) {
	const sealed = await seal(to.keys.publicKey, new TextEncoder().encode(signedText), { context: contextFor(to) });
	return JSON.stringify({ v: 3, sealed });
}

/** change the signed payload without signing again (and seal it again for Alice) */
async function tamper(text, change) {
	const envelope = JSON.parse(await unsealed(text));
	const payload = JSON.parse(envelope.payload);
	change(payload);
	return sealedFor(JSON.stringify({ ...envelope, payload: JSON.stringify(payload) }));
}

/**
 * A request `from` signs with exactly these extra fields, as a newer or another app may send
 * them: sealMessage itself would leave out a photo it does not accept.
 */
async function signedWith(from, to, extra) {
	const data = { sharedAddress: bookOf(from), invitation: await createInvitation(from.seed, from.did, to.did) };
	const fields = { command: REQUEST_ADDRESS, sender: from.did, recipient: to.did, timestamp: now, nonce: 'A'.repeat(22), data, ...extra };
	const payload = JSON.stringify(fields);
	const sig = base64url.baseEncode(await from.signer.sign(new TextEncoder().encode(`decontact/message/v2\n${payload}`)));
	return sealedFor(JSON.stringify({ v: 2, payload, sig }), to);
}

/** a data URL of `bytes` bytes, as a photo of that size would be */
const imageUrl = (type, bytes) => `data:${type};base64,${Buffer.alloc(bytes, 7).toString('base64')}`;

const memoryStorage = () => {
	const items = new Map();
	return { getItem: (key) => items.get(key) ?? null, setItem: (key, value) => items.set(key, value) };
};

describe('signed requests', () => {
	it('accepts a request signed by its sender', async () => {
		const opened = await openMessage(await request(bob, alice, { nopingpong: true }), as(alice));
		expect(opened.ok).toBe(true);
		expect(opened.message).toMatchObject({
			command: REQUEST_ADDRESS,
			sender: bob.did,
			recipient: alice.did,
			timestamp: now,
			nopingpong: true,
			data: { sharedAddress: bookOf(bob) }
		});
	});

	it('names the request a resend repeats, signed like the rest (answered.js)', async () => {
		const resend = await openMessage(await request(bob, alice, { resentOf: now - 10_000 }), as(alice));
		expect(resend).toMatchObject({ ok: true, message: { sender: bob.did, timestamp: now, resentOf: now - 10_000 } });
		// a request made anew names none
		expect((await openMessage(await request(bob, alice), as(alice))).message.resentOf).toBeUndefined();
		// a resend cannot repeat a request from its own future, and names a time
		for (const resentOf of [now + 1, String(now - 10_000), 1.5]) {
			expect(await openMessage(await request(bob, alice, { resentOf }), as(alice))).toMatchObject({ ok: false });
		}
	});

	it('rejects a request that names somebody else as sender', async () => {
		// Carol signs, then claims to be Bob
		const forged = await tamper(await request(carol, alice), (payload) => (payload.sender = bob.did));
		expect(await openMessage(forged, as(alice))).toEqual({
			ok: false,
			reason: 'signature does not match the sender',
			sender: bob.did
		});
	});

	it('rejects a request signed with another key', async () => {
		const signedByCarol = { did: bob.did, sign: carol.signer.sign };
		const data = { sharedAddress: bookOf(bob), invitation: await createInvitation(bob.seed, bob.did, alice.did) };
		const forged = await sealMessage(signedByCarol, { command: REQUEST_ADDRESS, recipient: alice.did, data }, { now });
		expect((await openMessage(forged, as(alice))).reason).toBe('signature does not match the sender');
	});

	it('rejects changes to any signed field', async () => {
		const genuine = await request(bob, alice, { from: { firstName: 'Bob' } });
		const changes = [
			(p) => (p.data.sharedAddress = bookOf(carol)),
			(p) => (p.timestamp += 1),
			(p) => (p.nonce = 'A'.repeat(22)),
			(p) => (p.onBoardingToken = 'whatever'),
			(p) => (p.nopingpong = true),
			(p) => Object.assign(p, { onBoardingToken: 'whatever', twoWay: true }),
			(p) => (p.from.firstName = 'Carol')
		];
		for (const change of changes) {
			expect((await openMessage(await tamper(genuine, change), as(alice))).reason).toBe('signature does not match the sender');
		}
	});

	it('rejects a request for somebody else', async () => {
		// Bob's request for Carol, which Carol seals again for Alice
		const forwarded = await sealedFor(await unsealed(await request(bob, carol), carol), alice);
		expect((await openMessage(forwarded, as(alice))).reason).toBe('not addressed to us');
	});

	it('rejects a request that is too old or from the future', async () => {
		const old = await request(bob, alice, {}, { now: now - MAX_CLOCK_SKEW_MS - 1 });
		const future = await request(bob, alice, {}, { now: now + MAX_CLOCK_SKEW_MS + 1 });
		expect((await openMessage(old, as(alice))).reason).toBe('too old or from the future');
		expect((await openMessage(future, as(alice))).reason).toBe('too old or from the future');
		const justInTime = await request(bob, alice, {}, { now: now - MAX_CLOCK_SKEW_MS });
		expect((await openMessage(justInTime, as(alice))).ok).toBe(true);
	});

	it("rejects an invitation that is not the sender's for us", async () => {
		const data = { sharedAddress: bookOf(bob), invitation: await createInvitation(bob.seed, bob.did, carol.did) };
		const message = await sealMessage(bob.signer, { command: REQUEST_ADDRESS, recipient: alice.did, data }, { now });
		expect((await openMessage(message, as(alice))).reason).toBe('invitation is not from the sender for us');
	});

	it('drops malformed messages without throwing', async () => {
		const genuine = await request(bob, alice);
		const envelope = JSON.parse(await unsealed(genuine));
		const outer = JSON.parse(genuine);
		const malformed = [
			undefined,
			'',
			'not json',
			'null',
			'[]',
			'"text"',
			'x'.repeat(30_000),
			// the old, unsigned format
			JSON.stringify({ command: REQUEST_ADDRESS, sender: bob.did, recipient: alice.did, data: '{}' }),
			JSON.stringify({ ...outer, v: 2 }),
			JSON.stringify({ ...outer, sealed: { ...outer.sealed, v: 2 } }),
			JSON.stringify({ ...outer, sealed: 'text' }),
			await sealedFor('not json'),
			await sealedFor('x'.repeat(17_000)),
			await sealedFor(JSON.stringify({ ...envelope, v: 1 })),
			await sealedFor(JSON.stringify({ ...envelope, payload: 'not json' })),
			await sealedFor(JSON.stringify({ ...envelope, payload: { nested: true } })),
			await sealedFor(JSON.stringify({ ...envelope, sig: 42 })),
			await sealedFor(JSON.stringify({ ...envelope, sig: 'too short' })),
			await tamper(genuine, (p) => (p.command = 'CANCEL_REQUEST')),
			await tamper(genuine, (p) => (p.sender = '__proto__')),
			await tamper(genuine, (p) => (p.sender = 'did:web:example.com')),
			await tamper(genuine, (p) => delete p.recipient),
			await tamper(genuine, (p) => (p.timestamp = String(now))),
			await tamper(genuine, (p) => (p.nonce = 'short')),
			await tamper(genuine, (p) => (p.data = JSON.stringify(p.data))),
			await tamper(genuine, (p) => (p.data.sharedAddress = 'https://example.com')),
			await tamper(genuine, (p) => (p.data.sharedAddress = `/orbitdb/${'z'.repeat(300)}`)),
			await tamper(genuine, (p) => delete p.data.invitation),
			await tamper(genuine, (p) => (p.onBoardingToken = { nonce: 'x' })),
			await tamper(genuine, (p) => (p.onBoardingToken = 'x'.repeat(600))),
			await tamper(genuine, (p) => (p.nopingpong = 'yes')),
			await tamper(genuine, (p) => (p.twoWay = 'yes')),
			await tamper(genuine, (p) => (p.from = 'Bob')),
			await tamper(genuine, (p) => (p.from = { street: 'Example Street 1' })),
			await tamper(genuine, (p) => (p.from = { firstName: 42 })),
			await tamper(genuine, (p) => (p.from = { firstName: 'x'.repeat(201) }))
		];
		for (const text of malformed) {
			const opened = await openMessage(text, as(alice));
			expect(opened.ok, String(text).slice(0, 80)).toBe(false);
		}
	});

	it('only signs for the DID of the seed', async () => {
		await expect(createSigner(bob.seed, alice.did)).rejects.toThrow();
	});
});

describe('two-way exchange (#86)', () => {
	it("asks for an invitation with the link's token, signed like every request", async () => {
		const token = await createOnboardingToken(alice.signer, { now });
		const opened = await openMessage(await request(bob, alice, { onBoardingToken: token.text, twoWay: true }), as(alice));
		expect(opened.ok).toBe(true);
		expect(opened.message).toMatchObject({ sender: bob.did, onBoardingToken: token.text, twoWay: true });
		// without the flag the field is left out, as nopingpong is
		const plain = await openMessage(await request(bob, alice, { onBoardingToken: token.text, twoWay: false }), as(alice));
		expect(plain.message).not.toHaveProperty('twoWay');
	});

	it('asks the inviter to hold it if somebody else took the link, only with a link', async () => {
		const token = await createOnboardingToken(alice.signer, { now });
		const quiet = await openMessage(await request(bob, alice, { onBoardingToken: token.text, twoWay: true, quietIfTaken: true }), as(alice));
		expect(quiet.ok).toBe(true);
		expect(quiet.message).toMatchObject({ onBoardingToken: token.text, quietIfTaken: true });
		// without the flag, or without a link, the field is left out
		expect((await openMessage(await request(bob, alice, { onBoardingToken: token.text }), as(alice))).message).not.toHaveProperty('quietIfTaken');
		expect((await openMessage(await request(bob, alice, { quietIfTaken: true }), as(alice))).message).not.toHaveProperty('quietIfTaken');
	});

	it('needs an invitation link', async () => {
		const data = { sharedAddress: bookOf(bob), invitation: await createInvitation(bob.seed, bob.did, alice.did) };
		await expect(sealMessage(bob.signer, { command: REQUEST_ADDRESS, recipient: alice.did, data, twoWay: true }, { now })).rejects.toThrow();
		// made by hand, signed and sealed: dropped all the same
		const token = await createOnboardingToken(alice.signer, { now });
		const genuine = await request(bob, alice, { onBoardingToken: token.text, twoWay: true });
		const envelope = JSON.parse(await unsealed(genuine));
		const payload = JSON.parse(envelope.payload);
		delete payload.onBoardingToken;
		const text = JSON.stringify(payload);
		const sig = base64url.baseEncode(await bob.signer.sign(new TextEncoder().encode(`decontact/message/v2\n${text}`)));
		const forged = await sealedFor(JSON.stringify({ v: 2, payload: text, sig }));
		expect(await openMessage(forged, as(alice))).toEqual({
			ok: false,
			reason: 'two-way exchange without an invitation link',
			sender: bob.did
		});
	});

	it("is answered by the inviter's invitation, which names the link it answers", async () => {
		const token = await createOnboardingToken(alice.signer, { now });
		// Alice's device answers Bob: her book, an invitation for him, no ping-pong
		const answer = await openMessage(await request(alice, bob, { onBoardingToken: token.text, nopingpong: true }), as(bob));
		expect(answer.ok).toBe(true);
		expect(answer.message).toMatchObject({ sender: alice.did, nopingpong: true, onBoardingToken: token.text });
		expect(answer.message).not.toHaveProperty('twoWay');
		// Bob checks that the token is Alice's, against the DID in the link
		expect(await verifyOnboardingToken(answer.message.onBoardingToken, { inviter: alice.did, now })).toMatchObject({ ok: true });
	});
});

describe('a request that invites under a DID per relationship (#273)', () => {
	const hers = createPairwise({ me: alice.did, keys: alice.keys });
	const his = createPairwise({ me: bob.did, keys: bob.keys });
	/** Bob's request to Alice, with his invitation for the DID she has in his book */
	async function pairwiseRequest(extra = {}, invitee) {
		const data = { sharedAddress: bookOf(bob), invitation: await createInvitation(bob.seed, bob.did, invitee ?? (await his.didInOurBook(alice.did))) };
		return sealMessage(bob.signer, { command: REQUEST_ADDRESS, recipient: alice.did, data, pairwise: true, ...extra }, { now });
	}
	const ourDidIn = (owner) => hers.ourDidIn(owner);

	it('is taken by an app that knows its DID in the sender\'s book, and says so', async () => {
		const opened = await openMessage(await pairwiseRequest(), as(alice, { ourDidIn }));
		expect(opened.ok).toBe(true);
		expect(opened.message.pairwise).toBe(true);
		expect(opened.message.data.invitation.invitee).toBe(await hers.ourDidIn(bob.did));
		expect(opened.message.data.invitation.invitee).not.toBe(alice.did);
	});

	it('is dropped by an earlier app, which looks for an invitation for its own DID', async () => {
		expect(await openMessage(await pairwiseRequest(), as(alice))).toMatchObject({ ok: false, reason: 'invitation is not from the sender for us' });
	});

	it('is dropped when the invitation is for anybody else, or for a DID of ours in another book', async () => {
		const forCarol = await pairwiseRequest({}, await his.didInOurBook(carol.did));
		expect(await openMessage(forCarol, as(alice, { ourDidIn }))).toMatchObject({ ok: false, reason: 'invitation is not from the sender for us' });
		const inCarolsBook = await pairwiseRequest({}, await hers.ourDidIn(carol.did));
		expect(await openMessage(inCarolsBook, as(alice, { ourDidIn }))).toMatchObject({ ok: false, reason: 'invitation is not from the sender for us' });
	});

	it('says what the sender\'s app can do also with an invitation for our own DID', async () => {
		const opened = await openMessage(await request(bob, alice, { pairwise: true }), as(alice, { ourDidIn }));
		expect(opened.message.pairwise).toBe(true);
		// an earlier app says nothing, and one that says something else is dropped
		expect((await openMessage(await request(bob, alice), as(alice, { ourDidIn }))).message).not.toHaveProperty('pairwise');
		const odd = await signedWith(bob, alice, { pairwise: 'yes' });
		expect(await openMessage(odd, as(alice, { ourDidIn }))).toMatchObject({ ok: false, reason: 'bad pairwise' });
	});
});

describe('sealed requests (#59, finding 3 of #58)', () => {
	it('show a peer on the topic nothing of the sender, their book or their name', async () => {
		const text = await request(bob, alice, { from: { firstName: 'Bob', lastName: 'Stromwerk', city: 'Example City' } });
		for (const plain of [bob.did, bookOf(bob), 'Stromwerk', 'Example City', REQUEST_ADDRESS]) {
			expect(text).not.toContain(plain);
		}
		expect(await openMessage(text, as(carol))).toEqual({ ok: false, reason: 'not sealed for us' });
	});

	it('open for the recipient only, with its key', async () => {
		const text = await request(bob, alice);
		expect((await openMessage(text, as(alice))).ok).toBe(true);
		expect(await openMessage(text, { me: alice.did, now })).toEqual({ ok: false, reason: 'no key to open it' });
		// Carol's key, under Alice's name
		expect((await openMessage(text, { me: alice.did, keys: carol.keys, now })).reason).toBe('not sealed for us');
	});

	it('drop a request that was signed but not sealed', async () => {
		const signedOnly = await unsealed(await request(bob, alice));
		expect(await openMessage(signedOnly, as(alice))).toEqual({ ok: false, reason: 'not a sealed deContact message' });
	});

	it("carry the sender's name, and nothing else of the card", async () => {
		const card = { firstName: 'Bob', lastName: 'Stromwerk', city: 'Example City', street: 'Example Street 1', email: 'bob@example.com', own: true };
		const opened = await openMessage(await request(bob, alice, { from: card }), as(alice));
		expect(opened.message.from).toEqual({ firstName: 'Bob', lastName: 'Stromwerk', city: 'Example City' });
		expect((await openMessage(await request(bob, alice, { from: { firstName: '' } }), as(alice))).message.from).toBeUndefined();
	});

	it("carry a small photo of the sender's card at the top level, signed, never in `from` (#110)", async () => {
		const photo = imageUrl('image/webp', 3000);
		const card = { firstName: 'Carol', lastName: 'Beispiel', photo: 'data:image/webp;base64,AAAA' };
		const text = await request(carol, alice, { from: card, photo });
		const opened = await openMessage(text, as(alice));
		expect(opened.ok).toBe(true);
		expect(opened.message.photo).toBe(photo);
		// an older app checks `from` field by field and would drop the whole request for a photo there
		expect(opened.message.from).toEqual({ firstName: 'Carol', lastName: 'Beispiel' });
		// the signature covers it: another photo is another request
		expect((await openMessage(await tamper(text, (p) => (p.photo = imageUrl('image/webp', 2000))), as(alice))).ok).toBe(false);
		// and the whole request stays far below what an older app accepts
		expect(text.length).toBeLessThan(16 * 1024);
	});

	it('leave out a photo they would not show, and still count (#110)', async () => {
		const unfit = [
			['too large', imageUrl('image/webp', 7 * 1024)],
			['an SVG', imageUrl('image/svg+xml', 100)],
			['a PNG', imageUrl('image/png', 100)],
			['a link', 'https://example.com/carol.webp'],
			['not text', { src: imageUrl('image/webp', 100) }]
		];
		for (const [what, photo] of unfit) {
			const opened = await openMessage(await signedWith(carol, alice, { photo }), as(alice));
			expect(opened.ok, what).toBe(true);
			expect(opened.message.photo, what).toBeUndefined();
		}
		// what the sender's own app would not send either
		const opened = await openMessage(await request(carol, alice, { photo: imageUrl('image/png', 100) }), as(alice));
		expect(opened.message.photo).toBeUndefined();
		// one it would show stays
		const kept = await openMessage(await signedWith(carol, alice, { photo: imageUrl('image/jpeg', 4000) }), as(alice));
		expect(kept.message.photo).toBe(imageUrl('image/jpeg', 4000));
	});

	it('can only be made for a did:key', async () => {
		const data = { sharedAddress: bookOf(bob), invitation: await createInvitation(bob.seed, bob.did, alice.did) };
		await expect(sealMessage(bob.signer, { command: REQUEST_ADDRESS, recipient: 'did:web:example.com', data })).rejects.toThrow();
	});
});

describe('replay guard', () => {
	it('lets each message through once', async () => {
		const guard = createReplayGuard();
		const first = (await openMessage(await request(bob, alice), as(alice))).message;
		const second = (await openMessage(await request(bob, alice), as(alice))).message;
		expect(guard.firstTime(first, now)).toBe(true);
		expect(guard.firstTime(first, now)).toBe(false);
		// a resend is a new message
		expect(guard.firstTime(second, now)).toBe(true);
		// the same nonce from another sender is another message
		expect(guard.firstTime({ ...first, sender: carol.did }, now)).toBe(true);
	});

	it('remembers a message as long as it would be accepted', async () => {
		const guard = createReplayGuard();
		const message = (await openMessage(await request(bob, alice), as(alice))).message;
		guard.firstTime(message, now);
		expect(guard.firstTime(message, now + MAX_CLOCK_SKEW_MS)).toBe(false);
	});

	it('stays small', () => {
		const guard = createReplayGuard({ maxEntries: 3 });
		const messages = [1, 2, 3, 4].map((n) => ({ sender: bob.did, nonce: String(n), timestamp: now }));
		for (const message of messages) expect(guard.firstTime(message, now)).toBe(true);
		expect(guard.firstTime(messages[3], now)).toBe(false);
		expect(guard.firstTime(messages[0], now)).toBe(true); // forgotten first
	});
});

describe('invitation link tokens', () => {
	it('verifies a token of the inviter until it expires', async () => {
		const token = await createOnboardingToken(alice.signer, { twoWay: false, now });
		expect(token.expiresAt).toBe(now + ONBOARDING_TOKEN_TTL_MS);
		expect(parseOnboardingToken(token.text)).toMatchObject({ nonce: token.nonce, expiresAt: token.expiresAt, twoWay: false });
		expect(await verifyOnboardingToken(token.text, { inviter: alice.did, now })).toMatchObject({ ok: true });
		expect(await verifyOnboardingToken(token.text, { inviter: alice.did, now: token.expiresAt })).toEqual({
			ok: false,
			reason: 'has expired'
		});
	});

	it('tells what the code chose, also once it expired, for our tokens only', async () => {
		const both = await createOnboardingToken(alice.signer, { twoWay: true, now });
		const only = await createOnboardingToken(alice.signer, { twoWay: false, now });
		expect(await codeChoiceOf(both.text, { inviter: alice.did })).toBe(true);
		expect(await codeChoiceOf(only.text, { inviter: alice.did })).toBe(false);
		// somebody else's token, or none
		expect(await codeChoiceOf(both.text, { inviter: carol.did })).toBeUndefined();
		expect(await codeChoiceOf('not a token', { inviter: alice.did })).toBeUndefined();
	});

	it("rejects somebody else's token and changed tokens", async () => {
		const token = await createOnboardingToken(alice.signer, { twoWay: false, now });
		const [v, nonce, expiresAt, twoWay, sig] = token.text.split('.');
		const changed = [
			[v, nonce, expiresAt + '0', twoWay, sig],
			// nobody can turn a two-way exchange on (or off) after Alice signed
			[v, nonce, expiresAt, '1', sig],
			[v, 'B'.repeat(22), expiresAt, twoWay, sig]
		].map((parts) => parts.join('.'));
		for (const text of changed) {
			expect((await verifyOnboardingToken(text, { inviter: alice.did, now })).reason).toBe('is not signed by us');
		}
		expect((await verifyOnboardingToken(token.text, { inviter: carol.did, now })).reason).toBe('is not signed by us');
		const carols = await createOnboardingToken(carol.signer, { now });
		expect((await verifyOnboardingToken(carols.text, { inviter: alice.did, now })).reason).toBe('is not signed by us');
	});

	it('rejects malformed tokens', async () => {
		const token = await createOnboardingToken(alice.signer, { now });
		const [, ...rest] = token.text.split('.');
		for (const text of [undefined, '', 'mytoken', 'a'.repeat(140), ['2', ...rest].join('.'), token.text + '.x', { text: token.text }]) {
			expect((await verifyOnboardingToken(text, { inviter: alice.did, now })).reason).toBe('is malformed');
		}
	});

	it('works for the first invitee only', async () => {
		const store = createOnboardingTokenStore(memoryStorage());
		const token = await createOnboardingToken(alice.signer, { now });
		store.issued(token, now);
		const redeem = (invitee, at = now) => redeemOnboardingToken(token.text, { inviter: alice.did, invitee, store, now: at });

		// and when it stops working: how long the inviter waits for a card back (link-outcomes.js)
		expect(await redeem(bob.did)).toEqual({ ok: true, twoWay: true, expiresAt: token.expiresAt });
		// Bob's app resends its request until it is answered
		expect(await redeem(bob.did, now + 1000)).toEqual({ ok: true, twoWay: true, expiresAt: token.expiresAt });
		// who used it: Carol may be Bob under a second DID (duplicates.js)
		expect(await redeem(carol.did)).toEqual({ ok: false, reason: 'was already used', usedBy: bob.did });
		expect(await redeem(bob.did, token.expiresAt)).toEqual({ ok: false, reason: 'has expired' });
	});

	it('is worth nothing to its invitee once it was withdrawn from them, also after a reload', async () => {
		const storage = memoryStorage();
		const store = createOnboardingTokenStore(storage);
		const used = await createOnboardingToken(alice.signer, { now });
		const unused = await createOnboardingToken(alice.signer, { now });
		const carols = await createOnboardingToken(alice.signer, { now });
		store.issued({ ...used, key: 'k'.repeat(22) }, now);
		store.issued(unused, now);
		store.issued(carols, now);
		store.offered(used.nonce, now);
		expect(store.redeem(used, bob.did, now)).toMatchObject({ ok: true });
		expect(store.redeem(carols, carol.did, now)).toMatchObject({ ok: true });
		expect(store.mailboxes(now).map((link) => link.nonce)).toEqual([used.nonce]);

		// nobody used a link under this DID: nothing to withdraw
		expect(store.withdrawFrom('did:key:z6MkNobody', now)).toBe(0);
		// Alice removes Bob, or stops sharing with him: the link he used, and only that one
		expect(store.withdrawFrom(bob.did, now)).toBe(1);
		expect(store.withdrawFrom(bob.did, now)).toBe(0);

		// Bob's app resends its request with the link: it gets him nothing any more
		const reloaded = createOnboardingTokenStore(storage);
		expect(reloaded.redeem(used, bob.did, now + 1000)).toEqual({ ok: false, reason: 'was withdrawn' });
		// what lies in its mailbox is read no more
		expect(reloaded.mailboxes(now)).toEqual([]);
		// somebody else with the same link is still told who came first, and its mailbox is still found for that note
		expect(reloaded.redeem(used, carol.did, now)).toEqual({ ok: false, reason: 'was already used', usedBy: bob.did });
		expect(reloaded.linkOf(used.text, now)).toEqual({ nonce: used.nonce, key: 'k'.repeat(22) });
		// the links of others, and the ones nobody used, are as they were
		expect(reloaded.redeem(carols, carol.did, now)).toMatchObject({ ok: true });
		expect(reloaded.redeem(unused, bob.did, now)).toMatchObject({ ok: true });
	});

	it('keeps the circle and the business card chosen for it on this device, not in the link (docs/business-card-templates.md)', async () => {
		const store = createOnboardingTokenStore(memoryStorage());
		const token = await createOnboardingToken(alice.signer, { now });
		store.issued({ ...token, circle: 'business', businessCard: 'le-space' }, now);
		expect(token.text).not.toContain('le-space');
		expect(await redeemOnboardingToken(token.text, { inviter: alice.did, invitee: bob.did, store, now })).toEqual({ ok: true, twoWay: true, circle: 'business', businessCard: 'le-space', expiresAt: token.expiresAt });
		const plain = await createOnboardingToken(alice.signer, { now });
		store.issued(plain, now);
		expect(await redeemOnboardingToken(plain.text, { inviter: alice.did, invitee: carol.did, store, now })).not.toHaveProperty('businessCard', expect.anything());
	});

	it('says whether a two-way exchange is allowed, on by default', async () => {
		const store = createOnboardingTokenStore(memoryStorage());
		const twoWay = await createOnboardingToken(alice.signer, { now });
		const oneWay = await createOnboardingToken(alice.signer, { twoWay: false, now });
		expect(twoWay.twoWay).toBe(true);
		expect(twoWay.text.split('.')[3]).toBe('1');
		expect(oneWay.text.split('.')[3]).toBe('0');
		for (const token of [twoWay, oneWay]) store.issued(token, now);
		const redeem = (token) => redeemOnboardingToken(token.text, { inviter: alice.did, invitee: bob.did, store, now });
		expect(await redeem(twoWay)).toMatchObject({ ok: true, twoWay: true });
		expect(await redeem(oneWay)).toMatchObject({ ok: true, twoWay: false });
	});

	it('remembers the circle chosen for a token on this device, not in the link (#100)', async () => {
		const store = createOnboardingTokenStore(memoryStorage());
		const forBusiness = await createOnboardingToken(alice.signer, { now });
		const wholeCard = await createOnboardingToken(alice.signer, { now });
		const unchosen = await createOnboardingToken(alice.signer, { now });
		store.issued({ ...forBusiness, circle: 'business' }, now);
		store.issued({ ...wholeCard, circle: '' }, now);
		store.issued(unchosen, now);
		expect(forBusiness.text).not.toContain('business');
		const redeem = (token) => redeemOnboardingToken(token.text, { inviter: alice.did, invitee: bob.did, store, now });
		expect(await redeem(forBusiness)).toMatchObject({ ok: true, twoWay: true, circle: 'business' });
		expect(await redeem(wholeCard)).toMatchObject({ ok: true, twoWay: true, circle: '' });
		expect((await redeem(unchosen)).circle).toBeUndefined();
		// used already: the circle comes with who used it, for whoever comes second
		expect(await redeemOnboardingToken(forBusiness.text, { inviter: alice.did, invitee: carol.did, store, now })).toEqual({
			ok: false,
			reason: 'was already used',
			usedBy: bob.did,
			circle: 'business'
		});
	});

	it('expires an unused token', async () => {
		const store = createOnboardingTokenStore(memoryStorage());
		const token = await createOnboardingToken(alice.signer, { now });
		store.issued(token, now);
		const later = now + ONBOARDING_TOKEN_TTL_MS + 1;
		expect(await redeemOnboardingToken(token.text, { inviter: alice.did, invitee: bob.did, store, now: later })).toEqual({
			ok: false,
			reason: 'has expired'
		});
	});

	it('accepts only tokens issued on this device', async () => {
		const store = createOnboardingTokenStore(memoryStorage());
		const token = await createOnboardingToken(alice.signer, { now });
		expect(await redeemOnboardingToken(token.text, { inviter: alice.did, invitee: bob.did, store, now })).toEqual({
			ok: false,
			reason: 'was not issued on this device'
		});
	});

	it('keeps tokens across reloads and forgets expired ones', async () => {
		const storage = memoryStorage();
		const token = await createOnboardingToken(alice.signer, { now });
		const short = await createOnboardingToken(alice.signer, { now, ttlMs: 1000 });
		createOnboardingTokenStore(storage).issued(token, now);
		createOnboardingTokenStore(storage).issued(short, now);
		createOnboardingTokenStore(storage).redeem(token, bob.did, now);

		const reloaded = createOnboardingTokenStore(storage);
		expect(reloaded.redeem(token, carol.did, now + 1)).toEqual({ ok: false, reason: 'was already used', usedBy: bob.did });
		reloaded.issued(await createOnboardingToken(alice.signer, { now: now + 2000 }), now + 2000);
		expect(Object.keys(JSON.parse(storage.getItem('onboardingTokens')))).not.toContain(short.nonce);
	});

	it('starts over when the stored tokens are unreadable', async () => {
		const storage = memoryStorage();
		storage.setItem('onboardingTokens', '{broken');
		const store = createOnboardingTokenStore(storage);
		const token = await createOnboardingToken(alice.signer, { now });
		store.issued(token, now);
		expect(store.redeem(token, bob.did, now)).toEqual({ ok: true });
	});
});

describe("the link's mailbox, for the inviter (#163)", () => {
	it('lists the links that have one until they expire, and takes a mail once', async () => {
		const storage = memoryStorage();
		const store = createOnboardingTokenStore(storage);
		const withKey = await createOnboardingToken(alice.signer, { now });
		const without = await createOnboardingToken(alice.signer, { now });
		store.issued({ ...withKey, key: 'k'.repeat(22) }, now);
		store.issued(without, now);
		// not before our card is in it: a link that was on screen for a moment has no mailbox to read
		expect(store.mailboxes(now)).toEqual([]);
		store.offered(withKey.nonce, now);
		store.offered(without.nonce, now);
		expect(store.mailboxes(now)).toEqual([{ nonce: withKey.nonce, key: 'k'.repeat(22), text: withKey.text, expiresAt: withKey.expiresAt }]);
		expect(store.mailboxes(withKey.expiresAt)).toEqual([]);
		expect(store.takeMail(withKey.nonce, 'zdpuHash1', now)).toBe(true);
		expect(createOnboardingTokenStore(storage).takeMail(withKey.nonce, 'zdpuHash1', now)).toBe(false);
		expect(store.takeMail('no-such-nonce', 'zdpuHash1', now)).toBe(false);
		// the token is still whose it was
		expect(store.redeem(withKey, bob.did, now)).toMatchObject({ ok: true });
		expect(createOnboardingTokenStore(storage).takeMail(withKey.nonce, 'zdpuHash1', now)).toBe(false);
	});

	it("finds a link by its token, with or without our card in its mailbox, until it expires", async () => {
		const store = createOnboardingTokenStore(memoryStorage());
		const withKey = await createOnboardingToken(alice.signer, { now });
		const without = await createOnboardingToken(alice.signer, { now });
		store.issued({ ...withKey, key: 'k'.repeat(22) }, now);
		store.issued(without, now);
		// a link that was on screen for a moment only has a key too: the note that it was taken goes there
		expect(store.linkOf(withKey.text, now)).toEqual({ nonce: withKey.nonce, key: 'k'.repeat(22) });
		expect(store.linkOf(without.text, now)).toBeUndefined();
		expect(store.linkOf('no-such-token', now)).toBeUndefined();
		expect(store.linkOf(withKey.text, withKey.expiresAt)).toBeUndefined();
	});

	it('reads the mailboxes of the links shown last, MAX_MAILBOXES at most', async () => {
		const store = createOnboardingTokenStore(memoryStorage());
		const tokens = [];
		for (let i = 0; i < MAX_MAILBOXES + 2; i++) {
			const token = await createOnboardingToken(alice.signer, { now: now + i * 1000 });
			store.issued({ ...token, key: 'k'.repeat(22) }, now);
			store.offered(token.nonce, now);
			tokens.push(token);
		}
		const read = store.mailboxes(now + 60_000).map((link) => link.nonce);
		expect(read).toHaveLength(MAX_MAILBOXES);
		expect(read[0]).toBe(tokens.at(-1).nonce);
		expect(read).not.toContain(tokens[0].nonce);
		expect(read).not.toContain(tokens[1].nonce);
	});

	it('opens a request that waited in a mailbox for hours, when told how long it may have', async () => {
		const sent = now - 5 * 60 * 60 * 1000;
		const text = await request(bob, alice, {}, { now: sent });
		expect(await openMessage(text, as(alice))).toMatchObject({ ok: false, reason: 'too old or from the future' });
		expect(await openMessage(text, as(alice, { maxAgeMs: ONBOARDING_TOKEN_TTL_MS }))).toMatchObject({ ok: true });
		// never one from the future, and none older than that
		const ahead = await request(bob, alice, {}, { now: now + 60 * 60 * 1000 });
		expect(await openMessage(ahead, as(alice, { maxAgeMs: ONBOARDING_TOKEN_TTL_MS }))).toMatchObject({ ok: false });
		const old = await request(bob, alice, {}, { now: now - 25 * 60 * 60 * 1000 });
		expect(await openMessage(old, as(alice, { maxAgeMs: ONBOARDING_TOKEN_TTL_MS }))).toMatchObject({ ok: false });
	});
});

describe('a link for a post (#298)', () => {
	const DAY = ONBOARDING_TOKEN_TTL_MS;
	const key = 'k'.repeat(22);
	/** a link for a post of Alice's, issued and offered at `at` */
	const issuePost = async (store, { days = 7, at = now, twoWay = true, circle, businessCard } = {}) => {
		const token = await createOnboardingToken(alice.signer, { now: at, twoWay, ttlMs: days * DAY });
		store.issued({ ...token, key, post: true, days, circle, businessCard }, at);
		store.offered(token.nonce, at);
		return token;
	};

	it('works for days, and its token says nothing of it', async () => {
		const store = createOnboardingTokenStore(memoryStorage());
		const token = await issuePost(store, { days: 30 });
		expect(token.expiresAt).toBe(now + 30 * DAY);
		expect(Object.keys(parseOnboardingToken(token.text)).sort()).toEqual(['expiresAt', 'nonce', 'sig', 'twoWay']);
		expect(await verifyOnboardingToken(token.text, { inviter: alice.did, now: now + 29 * DAY })).toMatchObject({ ok: true });
		expect(await verifyOnboardingToken(token.text, { inviter: alice.did, now: now + 30 * DAY })).toMatchObject({ ok: false, reason: 'has expired' });
		expect(POST_LINK_DAYS).toEqual([7, 30]);
	});

	it('takes nobody without asking: every answer is asked for, with the circle and the card chosen for it', async () => {
		const store = createOnboardingTokenStore(memoryStorage());
		const token = await issuePost(store, { circle: 'friends', businessCard: 'christmas' });
		const redeem = (invitee, at = now + DAY) => redeemOnboardingToken(token.text, { inviter: alice.did, invitee, store, now: at });
		const asked = { ok: false, reason: 'is for a post', circle: 'friends', businessCard: 'christmas' };
		expect(await redeem(bob.did)).toEqual(asked);
		expect(await redeem(carol.did)).toEqual(asked);
		// Bob again: nothing was taken in his name
		expect(await redeem(bob.did, now + 2 * DAY)).toEqual(asked);
		expect(await redeem(bob.did, now + 7 * DAY)).toMatchObject({ ok: false, reason: 'has expired' });
	});

	it('is listed until it expires or is withdrawn, and then works no more', async () => {
		const storage = memoryStorage();
		const store = createOnboardingTokenStore(storage);
		const week = await issuePost(store);
		const month = await issuePost(store, { days: 30 });
		// a one-time link is none, nor one that was on screen for a moment only
		const once = await createOnboardingToken(alice.signer, { now });
		store.issued({ ...once, key }, now);
		store.offered(once.nonce, now);
		const moment = await createOnboardingToken(alice.signer, { now, ttlMs: 7 * DAY });
		store.issued({ ...moment, key, post: true, days: 7 }, now);
		expect(store.posts(now).map((link) => link.nonce)).toEqual([week.nonce, month.nonce]);
		expect(store.posts(now + 8 * DAY).map((link) => link.nonce)).toEqual([month.nonce]);
		expect(createOnboardingTokenStore(storage).withdraw(month.nonce, now + DAY)).toEqual({ key, text: month.text });
		expect(store.posts(now + DAY).map((link) => link.nonce)).toEqual([week.nonce]);
		// once is enough, and only a link for a post is withdrawn so
		expect(store.withdraw(month.nonce, now + DAY)).toBeUndefined();
		expect(store.withdraw(once.nonce, now + DAY)).toBeUndefined();
		expect(await redeemOnboardingToken(month.text, { inviter: alice.did, invitee: bob.did, store, now: now + 2 * DAY })).toMatchObject({ ok: false, reason: 'was withdrawn' });
		// its mailbox is read no more
		expect(store.mailboxes(now + DAY).map((link) => link.nonce)).not.toContain(month.nonce);
	});

	it('is shown again for the same choices, a new one for others', async () => {
		const store = createOnboardingTokenStore(memoryStorage());
		const token = await issuePost(store, { circle: 'friends' });
		expect(store.postLink({ twoWay: true, circle: 'friends', days: 7 }, now + DAY)).toEqual({ nonce: token.nonce, text: token.text, key, expiresAt: token.expiresAt });
		for (const other of [{ twoWay: false, circle: 'friends', days: 7 }, { twoWay: true, days: 7 }, { twoWay: true, circle: 'friends', days: 30 }, { twoWay: true, circle: 'friends', businessCard: 'christmas', days: 7 }]) {
			expect(store.postLink(other, now + DAY), JSON.stringify(other)).toBeUndefined();
		}
		expect(store.postLink({ twoWay: true, circle: 'friends', days: 7 }, token.expiresAt)).toBeUndefined();
		store.withdraw(token.nonce, now + DAY);
		expect(store.postLink({ twoWay: true, circle: 'friends', days: 7 }, now + DAY)).toBeUndefined();
	});

	it('has its mailbox read with answers as old as the link, a month at most', async () => {
		const store = createOnboardingTokenStore(memoryStorage());
		const token = await issuePost(store, { days: 30 });
		const [link] = store.mailboxes(now + 10 * DAY);
		expect(link).toMatchObject({ nonce: token.nonce, post: true, issuedAt: now });
		expect(answerAgeOf(link, now + 10 * DAY)).toBe(10 * DAY + MAX_CLOCK_SKEW_MS);
		expect(answerAgeOf(link, now + 60_000)).toBe(DAY);
		expect(answerAgeOf({ ...link, issuedAt: now - 90 * DAY }, now)).toBe(30 * DAY);
		// a one-time link: a day, as before
		expect(answerAgeOf({ nonce: 'x', key, text: 'x', expiresAt: now + DAY }, now)).toBe(DAY);
		// and the invitee takes the inviter's late answer
		expect(replyAgeOf({ post: true })).toBe(30 * DAY);
		expect(replyAgeOf({})).toBe(DAY);
		// a request Bob left nine days ago opens with it
		const text = await request(bob, alice, {}, { now: now + DAY });
		expect(await openMessage(text, as(alice, { now: now + 10 * DAY, maxAgeMs: answerAgeOf(link, now + 10 * DAY) }))).toMatchObject({ ok: true });
	});

	it('knows which mail of its mailbox was taken, without taking it', async () => {
		const store = createOnboardingTokenStore(memoryStorage());
		const token = await issuePost(store);
		expect(store.tookMail(token.nonce, 'zdpuHash1', now)).toBe(false);
		expect(store.tookMail(token.nonce, 'zdpuHash1', now)).toBe(false);
		expect(store.takeMail(token.nonce, 'zdpuHash1', now)).toBe(true);
		expect(store.tookMail(token.nonce, 'zdpuHash1', now)).toBe(true);
		expect(store.tookMail('no-such-nonce', 'zdpuHash1', now)).toBe(false);
	});

	it('remembers what was decided on each answer, also after a reload, and counts who got the card', async () => {
		const storage = memoryStorage();
		const store = createOnboardingTokenStore(storage);
		const token = await issuePost(store);
		expect(store.answerOf(token.nonce, bob.did, now)).toBeUndefined();
		expect(store.answered(token.nonce, bob.did, 'share', now)).toBe(true);
		expect(store.answered(token.nonce, carol.did, 'decline', now)).toBe(true);
		expect(store.answered(token.nonce, alice.did, 'only', now)).toBe(true);
		const reloaded = createOnboardingTokenStore(storage);
		expect(reloaded.answerOf(token.nonce, bob.did, now + DAY)).toBe('share');
		expect(reloaded.answerOf(token.nonce, carol.did, now + DAY)).toBe('decline');
		expect(reloaded.answerOf(token.nonce, alice.did, now + DAY)).toBe('only');
		// our card went to Bob and to the one who took ours only
		expect(reloaded.posts(now + DAY)).toMatchObject([{ nonce: token.nonce, shared: 2 }]);
		// decided again: the newest counts
		reloaded.answered(token.nonce, carol.did, 'share', now + DAY);
		expect(reloaded.posts(now + DAY)[0].shared).toBe(3);
		// nothing else is a decision, and nothing is noted for a one-time link or after the link expired
		expect(store.answered(token.nonce, bob.did, 'maybe', now)).toBe(false);
		expect(store.answered(token.nonce, bob.did, 'share', token.expiresAt)).toBe(false);
		expect(store.answerOf(token.nonce, bob.did, token.expiresAt)).toBeUndefined();
		const once = await createOnboardingToken(alice.signer, { now });
		store.issued({ ...once, key }, now);
		expect(store.answered(once.nonce, bob.did, 'share', now)).toBe(false);
		expect(store.answerOf(once.nonce, bob.did, now)).toBeUndefined();
	});

	it('remembers at most so many decisions, the newest', async () => {
		const store = createOnboardingTokenStore(memoryStorage());
		const token = await issuePost(store);
		for (let i = 0; i <= MAX_ANSWERS_PER_POST; i++) store.answered(token.nonce, `did:key:z${i}`, 'share', now);
		expect(store.answerOf(token.nonce, 'did:key:z0', now)).toBeUndefined();
		expect(store.answerOf(token.nonce, 'did:key:z1', now)).toBe('share');
		expect(store.answerOf(token.nonce, `did:key:z${MAX_ANSWERS_PER_POST}`, now)).toBe('share');
		expect(store.posts(now)[0].shared).toBe(MAX_ANSWERS_PER_POST);
	});
});
