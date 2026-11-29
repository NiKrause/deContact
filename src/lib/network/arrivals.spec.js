import { describe, expect, it } from 'vitest';
import { createArrivals } from './arrivals.js';

const me = 'did:key:z6MkAlice';
const bob = 'did:key:z6MkBob';
const carol = 'did:key:z6MkCarol';
const ours = { id: 'own', owner: me, firstName: 'Alice', lastName: 'Wolkenfabrik' };
const cardOf = (did, extra = {}) => ({
	id: `contact-${did}`,
	_id: `contact-${did}`,
	owner: did,
	firstName: did === bob ? 'Bob' : 'Carol',
	lastName: did === bob ? 'Stromwerk' : 'Beispiel',
	...extra
});

/** arrivals and every event they sent */
function watch() {
	const arrivals = createArrivals();
	const events = [];
	arrivals.subscribe((event) => events.push(event));
	return { arrivals, events };
}

describe('a contact whose card arrived', () => {
	it('says nothing at the first look: opening the book is no news', () => {
		const { arrivals, events } = watch();
		expect(arrivals.look([ours, cardOf(bob)], { me })).toEqual([]);
		expect(events).toEqual([]);
	});

	it('says once that a new contact is there, with their name and their card', () => {
		const { arrivals, events } = watch();
		arrivals.look([ours], { me });
		expect(arrivals.look([ours, cardOf(bob)], { me })).toEqual([
			{ kind: 'arrived', did: bob, name: 'Bob Stromwerk', id: `contact-${bob}` }
		]);
		// a changed card of theirs is no arrival
		expect(arrivals.look([ours, cardOf(bob, { city: 'Beispielort' })], { me })).toEqual([]);
		expect(events.map((event) => event.did)).toEqual([bob]);
	});

	it('takes neither our own card, nor a placeholder of ours, nor "request canceled" for a contact', () => {
		const { arrivals } = watch();
		arrivals.look([], { me });
		const placeholder = { id: 'p', owner: bob, firstName: 'invited', lastName: bob };
		const declined = { id: 'd', owner: carol, firstName: 'request canceled', lastName: '' };
		expect(
			arrivals.look([ours, placeholder, declined, { id: 'no owner', firstName: 'Dave' }], { me })
		).toEqual([]);
		// their card replaces the placeholder: that is the arrival
		expect(arrivals.look([ours, cardOf(bob)], { me }).map((event) => event.did)).toEqual([bob]);
	});

	it('leaves a card that a code we showed waits for to that code', () => {
		const { arrivals } = watch();
		arrivals.look([ours], { me });
		const toldElsewhere = (did) => did === bob;
		expect(
			arrivals
				.look([ours, cardOf(bob), cardOf(carol)], { me, toldElsewhere })
				.map((event) => event.did)
		).toEqual([carol]);
		// and does not bring it up later
		expect(arrivals.look([ours, cardOf(bob), cardOf(carol)], { me })).toEqual([]);
	});

	it('says it again for a contact who was removed and came back', () => {
		const { arrivals } = watch();
		arrivals.look([ours, cardOf(bob)], { me });
		expect(arrivals.look([ours], { me })).toEqual([]);
		expect(arrivals.look([ours, cardOf(bob)], { me })).toHaveLength(1);
	});

	it('names nobody when the card has no name', () => {
		const { arrivals } = watch();
		arrivals.look([], { me });
		expect(arrivals.look([cardOf(bob, { firstName: '', lastName: '' })], { me })).toEqual([
			{ kind: 'arrived', did: bob, name: undefined, id: `contact-${bob}` }
		]);
	});

	it('starts over for another book: its first look says nothing', () => {
		const { arrivals } = watch();
		arrivals.look([ours], { me });
		arrivals.forget();
		expect(arrivals.look([ours, cardOf(bob)], { me })).toEqual([]);
	});

	it('one listener that fails does not keep the others from hearing', () => {
		const arrivals = createArrivals();
		const heard = [];
		arrivals.subscribe(() => {
			throw new Error('broken');
		});
		const stop = arrivals.subscribe((event) => heard.push(event.did));
		arrivals.look([], { me });
		arrivals.look([cardOf(bob)], { me });
		stop();
		arrivals.look([cardOf(bob), cardOf(carol)], { me });
		expect(heard).toEqual([bob]);
	});
});
