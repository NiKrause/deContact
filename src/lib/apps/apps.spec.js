import { describe, expect, it } from 'vitest';
import { shortDid, whoIs } from './apps.js';

// Who uses a connected app, as the person knows them (docs/connected-apps.md); made-up people.

const ME = 'did:key:z6MkhAliceExampleOnlyNotARealKeyAtAll000000000001';
const ERIKA = 'did:key:z6MkhErikaExampleOnlyNotARealKeyAtAll000000000002';
const cards = [
	{ owner: ME, own: true, firstName: 'Alice', lastName: 'Example' },
	{ owner: ERIKA, firstName: 'Erika', lastName: 'Mustermann' }
];

describe('who uses an app', () => {
	it('the person themselves, a contact by name, anybody else by a short DID', () => {
		expect(whoIs(ME, { me: ME, cards, you: 'you' })).toBe('you');
		expect(whoIs(ERIKA, { me: ME, cards, you: 'you' })).toBe('Erika Mustermann');
		const stranger = 'did:key:z6MkhStrangerExampleOnlyNotARealKey0000000000003';
		expect(whoIs(stranger, { me: ME, cards, you: 'you' })).toBe('did:key:z6MkhS…0003');
		expect(whoIs('', { me: ME, cards, you: 'you' })).toBe('');
	});
	it('a contact without a name: the short DID', () => {
		expect(
			whoIs(ERIKA, { me: ME, cards: [{ owner: ERIKA, firstName: ' ', lastName: '' }], you: 'you' })
		).toBe(shortDid(ERIKA));
	});
	it('a DID shortened to its start and end', () => {
		expect(shortDid(ERIKA)).toBe('did:key:z6MkhE…0002');
		expect(shortDid('did:key:z6Mk')).toBe('did:key:z6Mk');
	});
});
