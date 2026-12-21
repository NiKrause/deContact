import { describe, expect, it } from 'vitest';

import {
	MAX_MY_DESIGNS,
	designChangedOn,
	designDocument,
	designsToAdd,
	isMyDesign,
	myDesignsOf,
	newDesignKey,
	placesUsing,
	takeOverOf,
	withDesignEntries
} from './my-designs.js';
import { templateOf, withoutDesignId } from './template.js';
import { cardForContact } from './business-cards.js';

const svg = (n) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 85 55"><text>${n}</text></svg>`;
const drawing = (n) => ({ v: 1, variants: [svg(n)] });
let keys = 0;
const key = () => `design:k${(keys += 1)}`;

describe('"Meine Designs" (#321)', () => {
	it('has a random key that says nothing of the design', () => {
		const one = newDesignKey();
		expect(one).toMatch(/^design:[A-Za-z0-9_-]{22}$/);
		expect(newDesignKey()).not.toBe(one);
		expect(isMyDesign({ _id: one })).toBe(true);
		expect(isMyDesign({ _id: 'about:x' })).toBe(false);
		expect(isMyDesign({ _id: 'settings:circles' })).toBe(false);
	});

	it('an entry keeps a design of our own, never one of the app\'s', () => {
		const entry = designDocument({ name: 'Harp', template: { ...drawing(1), design: 'design:old' } }, { now: 5, key: () => 'design:a' });
		expect(entry).toEqual({ _id: 'design:a', name: 'Harp', template: drawing(1), addedAt: 5 });
		expect(designDocument({ name: 'x', template: { v: 1, builtin: 'classic' } })).toBeUndefined();
		expect(designDocument({ name: 'x', template: { v: 1, variants: [] } })).toBeUndefined();
	});

	it('reads the entries of the book: in the order added, each drawing once, only well-formed ones', () => {
		const records = [
			{ key: 'design:b', value: { _id: 'design:b', name: 'Second', template: drawing(2), addedAt: 20 } },
			{ key: 'design:a', value: { _id: 'design:a', name: 'First', template: drawing(1), addedAt: 10 } },
			// the same drawing taken over on another device before they synced
			{ key: 'design:c', value: { _id: 'design:c', name: 'Again', template: drawing(1), addedAt: 30 } },
			{ key: 'design:bad', value: { _id: 'design:bad', name: 'Built in', template: { v: 1, builtin: 'classic' } } },
			{ key: 'design:x y', value: { _id: 'design:x y', name: 'Bad key', template: drawing(3) } },
			{ key: 'about:z', value: { _id: 'about:z', about: 'did:key:z', template: drawing(4) } },
			{ key: 'own', value: { _id: 'own', own: true, template: drawing(5) } }
		];
		const designs = myDesignsOf(records);
		expect(designs.map((it) => it._id)).toEqual(['design:a', 'design:b']);
		expect(designs[0]).toEqual({ _id: 'design:a', name: 'First', template: drawing(1), addedAt: 10 });
		expect(myDesignsOf(records.map((record) => record.value)).map((it) => it._id)).toEqual(['design:a', 'design:b']);
		expect(myDesignsOf(undefined)).toEqual([]);
	});

	it('holds at most MAX_MY_DESIGNS', () => {
		const many = Array.from({ length: MAX_MY_DESIGNS + 3 }, (_, i) => ({ _id: `design:n${i}`, name: `${i}`, template: drawing(i), addedAt: i + 1 }));
		expect(myDesignsOf(many)).toHaveLength(MAX_MY_DESIGNS);
	});

	it('adding: a drawing there already is not added again; beyond the limit there is no room', () => {
		const designs = myDesignsOf([{ _id: 'design:a', name: 'First', template: drawing(1), addedAt: 1 }]);
		const { added, entries, full } = designsToAdd(designs, [
			{ name: 'Same', template: drawing(1) },
			{ name: 'New', template: drawing(2) },
			{ name: 'New twice', template: drawing(2) },
			{ name: 'App', template: { v: 1, builtin: 'classic' } }
		], { now: 9, key: () => 'design:new' });
		expect(added).toEqual([{ _id: 'design:new', name: 'New', template: drawing(2), addedAt: 9 }]);
		expect(entries).toEqual(['design:a', 'design:new', 'design:new', '']);
		expect(full).toBe(0);

		const almost = Array.from({ length: MAX_MY_DESIGNS }, (_, i) => ({ _id: `design:n${i}`, name: `${i}`, template: drawing(i), addedAt: i + 1 }));
		const over = designsToAdd(myDesignsOf(almost), [{ name: 'One more', template: drawing('more') }, { name: 'Known', template: drawing(0) }], { key });
		expect(over.added).toEqual([]);
		expect(over.full).toBe(1);
		expect(over.entries).toEqual(['', 'design:n0']);
	});

	it('several added at once keep their order', () => {
		const { added } = designsToAdd([], [3, 1, 2].map((n) => ({ name: `${n}`, template: drawing(n) })), { now: 100, key });
		expect(added.map((it) => it.addedAt)).toEqual([100, 101, 102]);
		expect(myDesignsOf(added).map((it) => it.name)).toEqual(['3', '1', '2']);
	});

	it('takes over the designs of our own a card has from before, named after their business card', () => {
		const card = {
			organization: 'Le Space',
			template: drawing(1),
			businessCards: [
				{ id: 'b1', name: 'Harp club', organization: 'Harps', template: drawing(2) },
				{ id: 'b2', name: '', organization: 'Classic Inc', template: { v: 1, builtin: 'classic' } },
				{ id: 'b3', name: 'Known', organization: '', template: { ...drawing(3), design: 'design:known' } },
				{ id: 'b4', name: 'Gone', organization: '', template: { ...drawing(4), design: 'design:gone' } }
			]
		};
		const designs = myDesignsOf([{ _id: 'design:known', name: 'Known', template: drawing(3), addedAt: 1 }]);
		expect(takeOverOf(card, designs)).toEqual([
			{ of: '', name: 'Le Space', template: drawing(1) },
			{ of: 'b1', name: 'Harp club', template: drawing(2) },
			{ of: 'b4', name: 'Gone', template: drawing(4) }
		]);
		expect(takeOverOf(undefined, [])).toEqual([]);
	});

	it('names on the card the entry each design came from; a contact never sees it', () => {
		const card = { fn: 'Alice', template: drawing(1), businessCards: [{ id: 'b1', name: 'Club', template: drawing(2) }, { id: 'b2', name: 'App', template: { v: 1, builtin: 'classic' } }] };
		const named = withDesignEntries(card, new Map([['', 'design:a'], ['b1', 'design:b'], ['b2', 'design:c']]));
		expect(named.template).toEqual({ ...drawing(1), design: 'design:a' });
		expect(named.businessCards[0].template).toEqual({ ...drawing(2), design: 'design:b' });
		expect(named.businessCards[1].template).toEqual({ v: 1, builtin: 'classic' });
		expect(templateOf(named.template)?.design).toBe('design:a');
		expect(placesUsing(named, 'design:b')).toEqual(['b1']);
		expect(placesUsing(named, 'design:a')).toEqual(['']);
		// what a contact gets
		const theirs = cardForContact(named, { businessCard: 'b1' });
		expect(theirs.template.design).toBeUndefined();
		expect(cardForContact(named).template.design).toBeUndefined();
		expect(withoutDesignId({ v: 1, builtin: 'classic' })).toEqual({ v: 1, builtin: 'classic' });
	});

	it('a design changed in a save reaches its entry; what the save did not change does not', () => {
		const designs = myDesignsOf([
			{ _id: 'design:a', name: 'First', template: drawing(1), addedAt: 1 },
			{ _id: 'design:b', name: 'Second', template: drawing(2), addedAt: 2 }
		]);
		const before = { template: { ...drawing(1), design: 'design:a' }, businessCards: [{ id: 'b1', name: 'x', template: { ...drawing('2 other'), design: 'design:b' } }] };
		const card = { template: { ...drawing('1 bound'), design: 'design:a' }, businessCards: [{ id: 'b1', name: 'x', template: { ...drawing('2 other'), design: 'design:b' } }] };
		// b1 differs from its entry, but this save did not change it
		expect(designChangedOn(card, before, designs, 7)).toEqual([{ _id: 'design:a', name: 'First', template: drawing('1 bound'), addedAt: 1, changedAt: 7 }]);
		expect(designChangedOn(card, card, designs, 7)).toEqual([]);
		// two business cards of one design changed in one save: the first counts, once
		const both = { template: { ...drawing('x'), design: 'design:a' }, businessCards: [{ id: 'b1', name: 'x', template: { ...drawing('y'), design: 'design:a' } }] };
		expect(designChangedOn(both, undefined, designs, 7)).toEqual([{ _id: 'design:a', name: 'First', template: drawing('x'), addedAt: 1, changedAt: 7 }]);
		expect(designChangedOn({ template: { ...drawing(9), design: 'design:gone' } }, undefined, designs, 7)).toEqual([]);
	});
});
