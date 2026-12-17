import { describe, expect, it } from 'vitest';
import { duplicatesOf, lastSeen, likelyCameBefore, mergedAbout, onlyOn, samePerson, toKeep } from './duplicates.js';

// One person under two DIDs: which contacts look alike, what only one card says, and what of
// ours goes to the one we keep. Made-up people and DIDs.

const ME = 'did:key:z6MkAlice';
const NOW = 1_800_000_000_000;
const peer = (n) => `12D3KooW${'A'.repeat(43)}${n}`;

const card = (owner, fields = {}) => ({ owner, firstName: 'Bob', lastName: 'Stromwerk', emails: [{ label: 'work', value: 'bob@example.com' }], ...fields });

describe('samePerson', () => {
	it('an email in common, whatever its case, or the same full name', () => {
		expect(samePerson(card('a'), card('b', { firstName: 'Robert', emails: [{ label: 'private', value: 'BOB@example.com ' }] }))).toBe(true);
		expect(samePerson(card('a'), card('b', { emails: [] }))).toBe(true);
		expect(samePerson(card('a', { lastName: 'Stromwerk-Beispiel' }), card('b', { emails: [{ label: 'work', value: 'other@example.com' }] }))).toBe(false);
	});

	it('a first name alone is no name to compare', () => {
		expect(samePerson(card('a', { lastName: '', emails: [] }), card('b', { lastName: '', emails: [] }))).toBe(false);
	});
});

describe('likelyCameBefore: a link of ours that comes back from a second DID', () => {
	it('is the same person when both carry the same name, or one of them carries none', () => {
		expect(likelyCameBefore(undefined, { firstName: 'Bob', lastName: 'Stromwerk' })).toBe(true);
		expect(likelyCameBefore('', undefined)).toBe(true);
		expect(likelyCameBefore('Bob Stromwerk', { firstName: ' bob', lastName: 'STROMWERK ' })).toBe(true);
		// a request sent as the link opens, before its sender typed a name
		expect(likelyCameBefore('Bob Stromwerk', {})).toBe(true);
		expect(likelyCameBefore('Bob Stromwerk', undefined)).toBe(true);
	});
	it('is somebody else with the link when both carry a name and the names differ', () => {
		expect(likelyCameBefore('Bob Stromwerk', { firstName: 'Carol', lastName: 'Beispiel' })).toBe(false);
		expect(likelyCameBefore('Bob Stromwerk', { firstName: 'Bob' })).toBe(false);
	});
});

describe('duplicatesOf', () => {
	it("the other contacts that look like this one: not our own card, not a placeholder, not somebody else", () => {
		const cards = [
			card('did:key:z6MkBobOne'),
			card('did:key:z6MkBobTwo', { photo: 'data:image/webp;base64,AA' }),
			{ owner: 'did:key:z6MkBobThree', firstName: 'invited', lastName: 'did:key:z6MkBobThree' },
			card(ME, { own: true }),
			card('did:key:z6MkCarol', { firstName: 'Carol', lastName: 'Beispiel', emails: [{ label: 'work', value: 'carol@example.com' }] })
		];
		expect(duplicatesOf(cards, 'did:key:z6MkBobOne', ME).map((it) => it.owner)).toEqual(['did:key:z6MkBobTwo']);
		expect(duplicatesOf(cards, 'did:key:z6MkCarol', ME)).toEqual([]);
		expect(duplicatesOf(cards, 'did:key:z6MkNobody', ME)).toEqual([]);
	});
});

describe('which one to keep', () => {
	it('the one seen last on one of its devices', () => {
		const older = card('a', { devices: [{ peer: peer(1), seenAt: NOW - 60_000 }] });
		const newer = card('b', { devices: [{ peer: peer(2), seenAt: NOW - 1_000 }] });
		expect(lastSeen(newer, NOW)).toBe(NOW - 1_000);
		expect(lastSeen(card('c'), NOW)).toBe(0);
		expect(toKeep(older, newer, NOW)).toBe(newer);
		expect(toKeep(newer, older, NOW)).toBe(newer);
		// never seen either: the first
		expect(toKeep(card('c'), card('d'), NOW).owner).toBe('c');
	});
});

describe('onlyOn', () => {
	it('what one card says that the other does not, as lines', () => {
		const old = card('a', {
			organization: 'Wolkenfabrik Hosting GmbH',
			phones: [{ label: 'mobile', value: '+49 170 0000000' }],
			emails: [
				{ label: 'work', value: 'bob@example.com' },
				{ label: 'private', value: 'bob.private@example.com' }
			],
			addresses: [{ label: 'home', street: 'Beispielweg 1', postalCode: '12345', city: 'Musterstadt', countryRegion: '' }],
			social: [{ network: 'mastodon', handle: '@bob@example.social' }]
		});
		const kept = card('b', { phones: [{ label: 'work', value: '+491700000000' }], emails: [{ label: 'work', value: 'Bob@Example.com' }] });
		expect(onlyOn(old, kept)).toEqual([
			'Wolkenfabrik Hosting GmbH',
			'bob.private@example.com',
			'Beispielweg 1, 12345 Musterstadt',
			'@bob@example.social'
		]);
		expect(onlyOn(kept, old)).toEqual([]);
	});

	it('a country is the same however it was written, and reads in the language on screen', () => {
		/** @param {string} owner @param {string} countryRegion */
		const at = (owner, countryRegion) =>
			card(owner, { addresses: [{ label: 'home', street: 'Beispielweg 1', postalCode: '12345', city: 'Musterstadt', countryRegion }] });
		expect(onlyOn(at('a', 'Germany'), at('b', 'DE'))).toEqual([]);
		expect(onlyOn(at('a', 'DE'), at('b', 'AT'), 'de')).toEqual(['Beispielweg 1, 12345 Musterstadt, Deutschland']);
		expect(onlyOn(at('a', 'Musterland'), at('b', 'DE'), 'de')).toEqual(['Beispielweg 1, 12345 Musterstadt, Musterland']);
	});
});

describe('mergedAbout', () => {
	const key = () => 'about:new';

	it('both notes, the kept one first, then what only the other card said; the kept circle', () => {
		const kept = { _id: 'about:kept', about: 'b', note: 'Met at the stand', circle: 'business', changedAt: 1 };
		const other = { _id: 'about:other', about: 'a', note: 'Interested in the relay', circle: 'family', changedAt: 2 };
		expect(mergedAbout(kept, other, 'b', { carried: 'From the earlier card: +49 170 0000000', now: NOW, key })).toEqual({
			_id: 'about:kept',
			about: 'b',
			note: 'Met at the stand\n\nInterested in the relay\n\nFrom the earlier card: +49 170 0000000',
			circle: 'business',
			changedAt: NOW
		});
	});

	it("the other's circle and note when the kept one has none, in a new document", () => {
		expect(mergedAbout(undefined, { _id: 'about:other', about: 'a', note: 'Interested', circle: 'business' }, 'b', { now: NOW, key })).toEqual({
			_id: 'about:new',
			about: 'b',
			note: 'Interested',
			circle: 'business',
			changedAt: NOW
		});
	});

	it('nothing of ours on either: nothing to write', () => {
		expect(mergedAbout(undefined, undefined, 'b', { now: NOW, key })).toBeUndefined();
	});
});

describe('mergedAbout and the business card a contact gets (docs/business-card-templates.md)', () => {
	it('keeps the one of the card kept, else takes the other one', () => {
		const key = () => 'about:new';
		expect(mergedAbout({ _id: 'about:k', businessCard: 'le-space' }, { businessCard: 'other' }, 'b', { now: 1, key })).toMatchObject({ businessCard: 'le-space' });
		expect(mergedAbout(undefined, { businessCard: 'other' }, 'b', { now: 1, key })).toEqual({ _id: 'about:new', about: 'b', businessCard: 'other', changedAt: 1 });
	});
});
