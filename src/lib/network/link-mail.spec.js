import { describe, expect, it } from 'vitest';
import { generateKeyPairFromSeed } from '@libp2p/crypto/keys';
import { base58btc } from 'multiformats/bases/base58';
import { encryptionKeysFromSeed } from '../encryption/sealing.js';
import { createSigner } from './contact-messages.js';
import { MAX_MAIL_LENGTH, MailTooLarge, isLinkKey, linkKeysOf, mailboxIdOf, newLinkKey, openAnswer, openDesign, openFormClosed, openFormOffer, openFormValues, openOffer, openReply, openTaken, openWithdrawn, sealAnswer, sealDesign, sealFormClosed, sealFormOffer, sealFormValues, sealMail, sealOffer, sealReply, sealTaken, sealWithdrawn, takenMark } from './link-mail.js';

async function person(n) {
	const seed = new Uint8Array(32).fill(n);
	const key = await generateKeyPairFromSeed('Ed25519', seed);
	const did = `did:key:${base58btc.encode(new Uint8Array([0xed, 0x01, ...key.publicKey.raw]))}`;
	return { did, signer: await createSigner(seed, did), keys: await encryptionKeysFromSeed(seed, { did }) };
}
const alice = await person(1);
const bob = await person(2);
const carol = await person(3);
const key = newLinkKey();
const token = 'token-of-the-link';
const card = { owner: alice.did, firstName: 'Alice', lastName: 'Wolkenfabrik' };

describe("a link's key", () => {
	it('is 22 characters, new each time, and gives the same mailbox and keys to both sides', async () => {
		expect(isLinkKey(key)).toBe(true);
		expect(newLinkKey()).not.toBe(key);
		for (const no of ['', 'short', `${key}x`, `${key.slice(0, 21)}+`, undefined, 5]) expect(isLinkKey(no)).toBe(false);
		expect(await mailboxIdOf(key)).toBe(await mailboxIdOf(key));
		expect(await mailboxIdOf(key)).not.toBe(await mailboxIdOf(newLinkKey()));
		expect((await linkKeysOf(key)).publicKey).toEqual((await linkKeysOf(key)).publicKey);
	});

	it('is not in the name of the mailbox', async () => {
		expect(await mailboxIdOf(key)).not.toContain(key.slice(0, 8));
		await expect(mailboxIdOf('nonsense')).rejects.toThrow();
	});
});

describe("the inviter's offer", () => {
	it('opens for whoever has the link, as her card for this token', async () => {
		const offer = await sealOffer(alice.signer, key, { token, card }, { now: 1000 });
		expect(JSON.stringify(offer)).not.toContain('Wolkenfabrik');
		expect(await openOffer(offer, key, { inviter: alice.did, token })).toEqual({ ok: true, card, at: 1000, post: false });
	});

	it('says, signed and sealed, when it is a link for a post (#298)', async () => {
		const offer = await sealOffer(alice.signer, key, { token, card, post: true }, { now: 1000 });
		expect(await openOffer(offer, key, { inviter: alice.did, token })).toEqual({ ok: true, card, at: 1000, post: true });
		// only true is a link for a post
		const to = await mailboxIdOf(key);
		const odd = await sealMail(alice.signer, { kind: 'offer', to, key: (await linkKeysOf(key)).publicKey, body: { token, card, post: 'yes' } });
		expect(await openOffer(odd, key, { inviter: alice.did, token })).toMatchObject({ ok: true, post: false });
	});

	it('does not open with another link, for another token, or from somebody who is not the inviter', async () => {
		const offer = await sealOffer(alice.signer, key, { token, card });
		expect(await openOffer(offer, newLinkKey(), { inviter: alice.did, token })).toMatchObject({ ok: false, reason: 'not sealed for us' });
		expect(await openOffer(offer, key, { inviter: alice.did, token: 'another' })).toMatchObject({ ok: false, reason: 'for another link' });
		// Carol has the link, and writes an offer of her own into its mailbox
		const forged = await sealOffer(carol.signer, key, { token, card: { ...card, firstName: 'Mallory' } });
		expect(await openOffer(forged, key, { inviter: alice.did, token })).toMatchObject({ ok: false, reason: 'not from the inviter' });
	});

	it('is nothing when it is altered, or no offer at all', async () => {
		const offer = await sealOffer(alice.signer, key, { token, card });
		const altered = { ...offer, sealed: { ...offer.sealed, ct: offer.sealed.ct.slice(0, -4) + 'AAAA' } };
		expect((await openOffer(altered, key, { inviter: alice.did, token })).ok).toBe(false);
		for (const no of [undefined, 'text', {}, { v: 1, kind: 'answer', sealed: offer.sealed }, { v: 2, kind: 'offer', sealed: offer.sealed }]) {
			expect((await openOffer(no, key, { inviter: alice.did, token })).ok, JSON.stringify(no)).toBe(false);
		}
	});

	it('needs the signature of the DID it names', async () => {
		// Carol signs, and says she is Alice
		const to = await mailboxIdOf(key);
		const lying = await sealMail({ did: alice.did, sign: carol.signer.sign }, { kind: 'offer', to, key: (await linkKeysOf(key)).publicKey, body: { token, card } });
		expect(await openOffer(lying, key, { inviter: alice.did, token })).toMatchObject({ ok: false, reason: 'signature does not match the sender' });
	});
});

describe("the inviter's note that she withdrew a link for a post (#298)", () => {
	it('opens for whoever has the link, for this token, from the inviter only', async () => {
		const note = await sealWithdrawn(alice.signer, key, { token }, { now: 3000 });
		expect(await openWithdrawn(note, key, { inviter: alice.did, token })).toEqual({ ok: true, at: 3000 });
		expect(await openWithdrawn(note, key, { inviter: alice.did, token: 'another' })).toMatchObject({ ok: false, reason: 'for another link' });
		expect(await openWithdrawn(note, newLinkKey(), { inviter: alice.did, token })).toMatchObject({ ok: false, reason: 'not sealed for us' });
		// Carol has the link, and would have it withdrawn
		const forged = await sealWithdrawn(carol.signer, key, { token });
		expect(await openWithdrawn(forged, key, { inviter: alice.did, token })).toMatchObject({ ok: false, reason: 'not from the inviter' });
		// an offer is no note
		expect((await openWithdrawn(await sealOffer(alice.signer, key, { token, card }), key, { inviter: alice.did, token })).ok).toBe(false);
	});
});

describe("the inviter's note that a link was taken", () => {
	it('opens for whoever has the link, and names who took it so that only that DID can tell', async () => {
		const by = await takenMark(key, bob.did);
		const note = await sealTaken(alice.signer, key, { token, by }, { now: 2000 });
		expect(JSON.stringify(note)).not.toContain(bob.did);
		expect(by).not.toContain(bob.did.slice(8, 20));
		expect(await openTaken(note, key, { inviter: alice.did, token })).toEqual({ ok: true, by, at: 2000 });
		// the same DID makes the same mark; another DID, or the same DID with another link, another one
		expect(await takenMark(key, bob.did)).toBe(by);
		expect(await takenMark(key, carol.did)).not.toBe(by);
		expect(await takenMark(newLinkKey(), bob.did)).not.toBe(by);
	});

	it('does not open with another link, for another token, from somebody else, or as an offer', async () => {
		const note = await sealTaken(alice.signer, key, { token, by: await takenMark(key, bob.did) });
		expect(await openTaken(note, newLinkKey(), { inviter: alice.did, token })).toMatchObject({ ok: false, reason: 'not sealed for us' });
		expect(await openTaken(note, key, { inviter: alice.did, token: 'another' })).toMatchObject({ ok: false, reason: 'for another link' });
		// anybody with the link may write into its mailbox: a note not signed by the inviter counts for nothing
		const forged = await sealTaken(carol.signer, key, { token, by: 'somebody' });
		expect(await openTaken(forged, key, { inviter: alice.did, token })).toMatchObject({ ok: false, reason: 'not from the inviter' });
		expect((await openOffer(note, key, { inviter: alice.did, token })).ok).toBe(false);
		expect((await openTaken(await sealOffer(alice.signer, key, { token, card }), key, { inviter: alice.did, token })).ok).toBe(false);
	});
});

describe("an invitee's answer", () => {
	const his = { owner: bob.did, firstName: 'Bob' };

	it('opens for the inviter only, with his request and his card', async () => {
		const answer = await sealAnswer(bob.signer, alice.did, { token, request: 'sealed request', card: his }, { now: 2000 });
		expect(await openAnswer(answer, { me: alice.did, keys: alice.keys, token })).toEqual({ ok: true, sender: bob.did, request: 'sealed request', card: his, at: 2000 });
		expect((await openAnswer(answer, { me: carol.did, keys: carol.keys, token })).ok).toBe(false);
		// the link's own keys do not open it either: whoever has the link reads no answer
		expect((await openAnswer(answer, { me: alice.did, keys: await linkKeysOf(key), token })).ok).toBe(false);
	});

	it('comes without a card when he saves only, and drops a card that is not his own', async () => {
		const only = await sealAnswer(bob.signer, alice.did, { token, request: 'r' });
		expect(await openAnswer(only, { me: alice.did, keys: alice.keys, token })).toMatchObject({ ok: true, sender: bob.did });
		expect(await openAnswer(only, { me: alice.did, keys: alice.keys, token })).not.toHaveProperty('card');
		const others = await sealAnswer(bob.signer, alice.did, { token, request: 'r', card: { owner: carol.did, firstName: 'Carol' } });
		expect(await openAnswer(others, { me: alice.did, keys: alice.keys, token })).not.toHaveProperty('card');
	});

	it('is for one link: not taken for another token', async () => {
		const answer = await sealAnswer(bob.signer, alice.did, { token, request: 'r' });
		expect(await openAnswer(answer, { me: alice.did, keys: alice.keys, token: 'another' })).toMatchObject({ ok: false, reason: 'for another link' });
	});
});

describe("the inviter's reply", () => {
	it('opens for the invitee it is for, from the inviter of his link', async () => {
		const reply = await sealReply(alice.signer, bob.did, { token, request: 'her request back' }, { now: 3000 });
		expect(await openReply(reply, { me: bob.did, keys: bob.keys, inviter: alice.did, token })).toEqual({ ok: true, request: 'her request back', at: 3000 });
		expect((await openReply(reply, { me: carol.did, keys: carol.keys, inviter: alice.did, token })).ok).toBe(false);
		const fromCarol = await sealReply(carol.signer, bob.did, { token, request: 'r' });
		expect(await openReply(fromCarol, { me: bob.did, keys: bob.keys, inviter: alice.did, token })).toMatchObject({ ok: false, reason: 'not from the inviter' });
	});

	it('is not an answer, and an answer is no reply', async () => {
		const reply = await sealReply(alice.signer, bob.did, { token, request: 'r' });
		expect((await openAnswer(reply, { me: bob.did, keys: bob.keys, token })).ok).toBe(false);
		expect((await openAnswer({ ...reply, kind: 'answer' }, { me: bob.did, keys: bob.keys, token })).ok).toBe(false);
	});
});

describe('a design of a set (#215)', () => {
	const part = { set: 'Harps', of: 2, n: 0, name: 'Harp', template: { v: 1, variants: ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 340 200"/>'] } };

	it('opens for whoever has the link, and says who signed it', async () => {
		const mail = await sealDesign(alice.signer, key, part, { now: 4000 });
		expect(mail.kind).toBe('design');
		expect(JSON.stringify(mail)).not.toContain('Harp');
		expect(JSON.stringify(mail)).not.toContain(alice.did);
		expect(await openDesign(mail, key)).toEqual({ ok: true, sender: alice.did, at: 4000, body: part });
	});

	it('does not open with another link, and is no offer', async () => {
		const mail = await sealDesign(alice.signer, key, part);
		expect((await openDesign(mail, newLinkKey())).ok).toBe(false);
		expect((await openOffer(mail, key, { inviter: alice.did, token })).ok).toBe(false);
		expect((await openOffer({ ...mail, kind: 'offer' }, key, { inviter: alice.did, token })).ok).toBe(false);
		const offer = await sealOffer(alice.signer, key, { token, card });
		expect((await openDesign(offer, key)).ok).toBe(false);
		expect((await openDesign({ ...offer, kind: 'design' }, key)).ok).toBe(false);
	});

	it('is refused when it is more than a mail holds', async () => {
		const large = { ...part, template: { v: 1, variants: ['x'.repeat(MAX_MAIL_LENGTH)] } };
		await expect(sealDesign(alice.signer, key, large)).rejects.toBeInstanceOf(MailTooLarge);
	});
});

describe('a form link (lib/forms)', () => {
	const file = new TextEncoder().encode('{"v":1}');
	const offered = { template: 'bagaaieraexample', file, card, expiresAt: 5000 };

	it("the offer opens for whoever has the link, from the inviter the link names only", async () => {
		const offer = await sealFormOffer(alice.signer, key, offered, { now: 1000 });
		expect(JSON.stringify(offer)).not.toContain('Wolkenfabrik');
		expect(await openFormOffer(offer, key, { inviter: alice.did })).toEqual({ ok: true, ...offered, at: 1000 });
		expect(await openFormOffer(offer, newLinkKey(), { inviter: alice.did })).toMatchObject({ ok: false });
		// Carol has the link, and offers a form of her own in its mailbox
		const forged = await sealFormOffer(carol.signer, key, offered);
		expect(await openFormOffer(forged, key, { inviter: alice.did })).toMatchObject({ ok: false, reason: 'not from the inviter' });
	});

	it('an offer without a template file, a card or an expiry is none', async () => {
		const to = await mailboxIdOf(key);
		const sealTo = (await linkKeysOf(key)).publicKey;
		for (const body of [
			{ template: 'b', card, expiresAt: 1 },
			{ template: 'b', file: '***', card, expiresAt: 1 },
			{ template: 'b', file: 'AAAA', expiresAt: 1 },
			{ template: 'b', file: 'AAAA', card },
			{ file: 'AAAA', card, expiresAt: 1 }
		]) {
			const mail = await sealMail(alice.signer, { kind: 'form', to, key: sealTo, body });
			expect((await openFormOffer(mail, key, { inviter: alice.did })).ok, JSON.stringify(body)).toBe(false);
		}
	});

	it('the values open for the inviter only, for this one link', async () => {
		const values = { name: 'Bob Beispiel', extras: { 'branch-code': '0042' } };
		const mail = await sealFormValues(bob.signer, alice.did, key, { values, lang: 'de' }, { now: 2000 });
		expect(JSON.stringify(mail)).not.toContain('Beispiel');
		expect(await openFormValues(mail, { me: alice.did, keys: alice.keys, linkKey: key })).toEqual({ ok: true, sender: bob.did, values, lang: 'de', at: 2000 });
		expect((await openFormValues(mail, { me: carol.did, keys: carol.keys, linkKey: key })).ok).toBe(false);
		// copied into the mailbox of another link of hers, it does not count there
		expect(await openFormValues(mail, { me: alice.did, keys: alice.keys, linkKey: newLinkKey() })).toMatchObject({ ok: false, reason: 'for another link' });
	});

	it('the note that a link closed: used or cancelled, from the inviter only', async () => {
		const used = await sealFormClosed(alice.signer, key, { reason: 'used' }, { now: 3000 });
		expect(await openFormClosed(used, key, { inviter: alice.did })).toEqual({ ok: true, reason: 'used', at: 3000 });
		const forged = await sealFormClosed(carol.signer, key, { reason: 'cancelled' });
		expect(await openFormClosed(forged, key, { inviter: alice.did })).toMatchObject({ ok: false, reason: 'not from the inviter' });
		await expect(sealFormClosed(alice.signer, key, { reason: 'gone' })).rejects.toThrow();
	});
});
