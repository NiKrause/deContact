import { describe, expect, it } from 'vitest';

import { earlierBusinessCards } from './earlier-business-cards.js';

const at = (day) => Date.UTC(2026, 11, day, 9);
const businessCard = (id, organization) => ({ id, name: organization, organization, title: '', phones: [], emails: [], addresses: [], social: [] });
const version = (day, ...businessCards) => ({ owner: 'did:key:me', own: true, firstName: 'Nico', updatedAt: at(day), businessCards });

describe('business cards an earlier version of our card had', () => {
	it('are those our card has no more, each once, as its newest version had it, newest first', () => {
		const versions = [
			version(14, businessCard('le-space', 'Le Space UG')),
			version(13, businessCard('le-space', 'Le Space UG'), businessCard('verein', 'Verein e. V.'), businessCard('studio', 'Studio')),
			version(12, businessCard('verein', 'Verein'), businessCard('studio', 'Studio'), businessCard('alt', 'Alte Firma'))
		];
		const earlier = earlierBusinessCards(versions, versions[0]);
		expect(earlier.map((it) => it.businessCard.id)).toEqual(['verein', 'studio', 'alt']);
		// the newest version of each, and when it was saved
		expect(earlier[0].businessCard.organization).toBe('Verein e. V.');
		expect(earlier[0].at).toBe(at(13));
		expect(earlier[2].at).toBe(at(12));
	});

	it('are none when our card has every one it ever had', () => {
		const now = version(14, businessCard('a', 'A'), businessCard('b', 'B'));
		expect(earlierBusinessCards([now, version(13, businessCard('a', 'A'))], now)).toEqual([]);
	});

	it('compare with the card given, e.g. the form that has brought one back already', () => {
		const versions = [version(14), version(13, businessCard('a', 'A'), businessCard('b', 'B'))];
		const form = version(14, businessCard('a', 'A'));
		expect(earlierBusinessCards(versions, form).map((it) => it.businessCard.id)).toEqual(['b']);
	});

	it('read only what a card may hold: no id of the wrong form, no time that is not plausible', () => {
		const versions = [{ ...version(13, businessCard('Not An Id!', 'X'), businessCard('ok', 'OK')), updatedAt: 'yesterday' }];
		const earlier = earlierBusinessCards(versions, undefined);
		expect(earlier.map((it) => it.businessCard.id)).toEqual(['ok']);
		expect(earlier[0].at).toBeUndefined();
		expect(earlierBusinessCards(undefined, undefined)).toEqual([]);
	});
});
