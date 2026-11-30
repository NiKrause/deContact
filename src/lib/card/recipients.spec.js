import { describe, expect, it } from 'vitest';
import { recipientsNotListed } from './recipients.js';

// Who has our card without being in our contacts. Made-up people and books.

const ME = 'did:key:z6MkAlice';
const book = (owner, extra = {}) => ({ _id: `book-of-${owner}`, sharedAddress: `/orbitdb/zdpuBookOf${owner.slice(-3)}`, owner, subscriber: true, ...extra });

describe('recipientsNotListed', () => {
	it('the people whose book we keep our card in, of whom our list shows nothing', () => {
		const documents = [
			{ _id: 'own', owner: ME, own: true, firstName: 'Alice' },
			// a contact: their card and the record of their book
			{ _id: 'contact:did:key:z6MkBob', owner: 'did:key:z6MkBob', firstName: 'Bob', lastName: 'Stromwerk' },
			book('did:key:z6MkBob'),
			// we wait for their card: the placeholder is in our list
			{ _id: 'contact:did:key:z6MkDave', owner: 'did:key:z6MkDave', firstName: 'invited', lastName: 'did:key:z6MkDave' },
			book('did:key:z6MkDave'),
			// removed while they keep our card: the record names them
			book('did:key:z6MkCarol', { name: 'Carol Beispiel' }),
			// answered with "Only share mine": no name was kept
			book('did:key:z6MkErin'),
			// what we keep about somebody is no contact
			{ _id: 'about:x', about: 'did:key:z6MkErin', owner: ME, circle: 'business' },
			{ _id: 'settings:circles', circles: [] }
		];
		expect(recipientsNotListed(documents, ME)).toEqual([
			{ did: 'did:key:z6MkCarol', name: 'Carol Beispiel' },
			{ did: 'did:key:z6MkErin', name: '' }
		]);
	});

	it('two records of one person are one recipient, with the name either has', () => {
		const documents = [book('did:key:z6MkCarol'), { ...book('did:key:z6MkCarol', { name: ' Carol Beispiel ' }), _id: 'second' }];
		expect(recipientsNotListed(documents, ME)).toEqual([{ did: 'did:key:z6MkCarol', name: 'Carol Beispiel' }]);
	});

	it('nothing without documents', () => {
		expect(recipientsNotListed(undefined, ME)).toEqual([]);
	});
});
