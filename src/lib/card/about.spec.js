import { describe, expect, it } from 'vitest';

import { MAX_NOTE_LENGTH, aboutContacts, circleOnly, isAbout, isWithheld, newAboutKey, noteOf, withNote, withBusinessCard, withOffer, withOfferSeen, withWithheld } from './about.js';

const bob = 'did:key:z6MkBob';
const carol = 'did:key:z6MkCarol';

describe('what we keep about a contact (#109)', () => {
	it('has a random key that does not name the contact', () => {
		const key = newAboutKey();
		expect(key).toMatch(/^about:[A-Za-z0-9_-]{22}$/);
		expect(newAboutKey()).not.toBe(key);
		const note = withNote(undefined, bob, 'met at the stand', { now: 1 });
		expect(note._id).not.toContain(bob);
		expect(note._id).not.toContain('z6Mk');
	});

	it('a note: trimmed, cut to its length, in the document we already have', () => {
		const first = withNote(undefined, bob, '  met at the stand  ', { now: 1, key: () => 'about:one' });
		expect(first).toEqual({ _id: 'about:one', about: bob, note: 'met at the stand', changedAt: 1 });
		const second = withNote(first, bob, 'x'.repeat(MAX_NOTE_LENGTH + 10), { now: 2, key: () => 'about:two' });
		expect(second._id).toBe('about:one');
		expect(second.note).toHaveLength(MAX_NOTE_LENGTH);
		expect(() => withNote(undefined, '', 'x')).toThrow();
	});

	it('finds the documents among the others of our book; the later one counts', () => {
		const records = [
			{ value: { _id: 'contact:did:key:z6MkBob', owner: bob, firstName: 'Bob' } },
			{ value: { _id: 'about:a', about: bob, note: 'older', changedAt: 1 } },
			{ value: { _id: 'about:b', about: bob, note: 'newer', changedAt: 2 } },
			{ value: { _id: 'about:c', about: carol, note: 'Carol', changedAt: 1 } },
			{ value: { _id: 'about:d', note: 'about nobody' } },
			{ value: { _id: 'revoked:x', about: bob } },
			{ value: null }
		];
		const about = aboutContacts(records);
		expect([...about.keys()]).toEqual([bob, carol]);
		expect(noteOf(about.get(bob))).toBe('newer');
		expect(noteOf(about.get('did:key:z6MkNobody'))).toBe('');
		expect(isAbout(records[0].value)).toBe(false);
		expect(isAbout(records[4].value)).toBe(false);
	});
});

describe('a card withheld from a contact we keep', () => {
	const key = () => 'about:new';

	it('the mark goes into the document we have, and comes off again', () => {
		const about = { _id: 'about:x', about: bob, note: 'Met at the stand', circle: 'business', changedAt: 1 };
		const withheld = withWithheld(about, bob, true, { now: 2 });
		expect(withheld).toEqual({ ...about, withheld: true, changedAt: 2 });
		expect(isWithheld(withheld)).toBe(true);
		const shared = withWithheld(withheld, bob, false, { now: 3 });
		expect(shared).toEqual({ ...about, changedAt: 3 });
		expect(isWithheld(shared)).toBe(false);
		expect(isAbout(withheld)).toBe(true);
	});

	it('a new document when we have none about them', () => {
		expect(withWithheld(undefined, carol, true, { now: 5, key })).toEqual({ _id: 'about:new', about: carol, withheld: true, changedAt: 5 });
		expect(isWithheld(undefined)).toBe(false);
		expect(() => withWithheld(undefined, '', true)).toThrow(TypeError);
	});
});

describe('a contact removed who keeps our card', () => {
	it('their circle stays, the note and the rest go', () => {
		const about = { _id: 'about:x', about: bob, note: 'Met at the stand', circle: 'business', withheld: true, changedAt: 1 };
		expect(circleOnly(about, { now: 9 })).toEqual({ _id: 'about:x', about: bob, circle: 'business', changedAt: 9 });
	});

	it('the business card they get stays too (docs/business-card-templates.md)', () => {
		const about = { _id: 'about:x', about: bob, note: 'Met at the stand', businessCard: 'le-space', changedAt: 1 };
		expect(circleOnly(about, { now: 9 })).toEqual({ _id: 'about:x', about: bob, businessCard: 'le-space', changedAt: 9 });
		expect(circleOnly({ ...about, circle: 'business' }, { now: 9 })).toEqual({ _id: 'about:x', about: bob, circle: 'business', businessCard: 'le-space', changedAt: 9 });
	});

	it('in no circle: nothing to keep', () => {
		expect(circleOnly({ _id: 'about:x', about: bob, note: 'Met at the stand' })).toBeUndefined();
		expect(circleOnly(undefined)).toBeUndefined();
	});
});

describe('the businessCard a contact gets (docs/business-card-templates.md)', () => {
	it('is kept in our document about them, with the note and the circle', () => {
		const about = { _id: 'about:x', about: 'did:key:z6MkBob', note: 'met at the stand', circle: 'business', changedAt: 1 };
		const next = withBusinessCard(about, 'did:key:z6MkBob', 'le-space', { now: 2 });
		expect(next).toEqual({ ...about, businessCard: 'le-space', businessCardAt: 2, changedAt: 2 });
		expect(withBusinessCard(next, 'did:key:z6MkBob', undefined, { now: 3 })).not.toHaveProperty('businessCard');
		expect(withBusinessCard(undefined, 'did:key:z6MkBob', 'le-space', { now: 4, key: () => 'about:new' })).toMatchObject({ _id: 'about:new', businessCard: 'le-space' });
		expect(() => withBusinessCard(about, '', 'le-space')).toThrow();
	});

	it("keeps '' as the main business card chosen for them; undefined follows their circle", () => {
		const about = { _id: 'about:x', about: 'did:key:z6MkBob', circle: 'business', changedAt: 1 };
		expect(withBusinessCard(about, 'did:key:z6MkBob', '', { now: 2 })).toEqual({ ...about, businessCard: '', businessCardAt: 2, changedAt: 2 });
		expect(circleOnly({ _id: 'about:x', about: 'did:key:z6MkBob', businessCard: '' }, { now: 9 })).toEqual({ _id: 'about:x', about: 'did:key:z6MkBob', businessCard: '', changedAt: 9 });
	});
});

describe('when the business card a contact gets was last chosen (businessCardAt)', () => {
	const about = { _id: 'about:x', about: bob, note: 'met at the stand', changedAt: 1 };

	it('is the time of each change of the choice: chosen, another, none again', () => {
		const chosen = withBusinessCard(about, bob, 'strings', { now: 2 });
		expect(chosen.businessCardAt).toBe(2);
		expect(withBusinessCard(chosen, bob, '', { now: 3 }).businessCardAt).toBe(3);
		// none chosen again: they get another card than before, so it changed then too
		const none = withBusinessCard(chosen, bob, undefined, { now: 4 });
		expect(none).not.toHaveProperty('businessCard');
		expect(none.businessCardAt).toBe(4);
	});

	it('stays when the same business card is chosen again: nothing changed for them', () => {
		const chosen = withBusinessCard(about, bob, 'strings', { now: 2 });
		expect(withBusinessCard(chosen, bob, 'strings', { now: 5 })).toMatchObject({ businessCardAt: 2, changedAt: 5 });
		expect(withBusinessCard(about, bob, undefined, { now: 6 })).not.toHaveProperty('businessCardAt');
	});

	it('stays with the business card of a contact removed who keeps our card', () => {
		const chosen = withBusinessCard(about, bob, 'strings', { now: 2 });
		expect(circleOnly(chosen, { now: 9 })).toEqual({ _id: 'about:x', about: bob, businessCard: 'strings', businessCardAt: 2, changedAt: 9 });
		// without a business card chosen there is no time to keep
		expect(circleOnly({ ...about, circle: 'business', businessCardAt: 2 }, { now: 9 })).not.toHaveProperty('businessCardAt');
	});
});

describe('designs offered to a contact, and theirs we looked at (design-offer.js)', () => {
	const offer = { k: 'k'.repeat(43), name: 'Harp cards', count: 2, at: 5 };

	it('an offer is kept with the note and the circle, and goes again', () => {
		const about = { _id: 'about:x', about: bob, note: 'met at the stand', circle: 'business', changedAt: 1 };
		const offered = withOffer(about, bob, offer, { now: 2 });
		expect(offered).toEqual({ ...about, designs: offer, changedAt: 2 });
		expect(withOffer(offered, bob, undefined, { now: 3 })).toEqual({ ...about, changedAt: 3 });
		expect(withOffer(undefined, carol, offer, { now: 4, key: () => 'about:new' })).toEqual({ _id: 'about:new', about: carol, designs: offer, changedAt: 4 });
		expect(() => withOffer(about, '', offer)).toThrow(TypeError);
	});

	it('which set of theirs we opened, beside what we offered them', () => {
		const about = { _id: 'about:x', about: bob, designs: offer, changedAt: 1 };
		expect(withOfferSeen(about, bob, 'their-key', { now: 2 })).toEqual({ ...about, seenDesigns: 'their-key', changedAt: 2 });
		expect(withOfferSeen(undefined, carol, 'their-key', { now: 3, key: () => 'about:new' })).toEqual({ _id: 'about:new', about: carol, seenDesigns: 'their-key', changedAt: 3 });
		expect(() => withOfferSeen(about, '', 'their-key')).toThrow(TypeError);
	});

	it('neither stays for a contact we removed who keeps our card', () => {
		const about = { _id: 'about:x', about: bob, circle: 'business', designs: offer, seenDesigns: 'their-key', changedAt: 1 };
		expect(circleOnly(about, { now: 9 })).toEqual({ _id: 'about:x', about: bob, circle: 'business', changedAt: 9 });
	});
});
