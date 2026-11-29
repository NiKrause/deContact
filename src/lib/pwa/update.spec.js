import { describe, expect, it } from 'vitest';
import { DISMISS_MS, fetchNextVersion, shownVersion, updateOffer } from './update.js';

const now = 1_800_000_000_000;
const ready = { updated: true, now, temporary: false, exchanging: false };

describe('what the banner offers when a new version is out', () => {
	it('offers nothing while the running build is the newest', () => {
		expect(updateOffer({ ...ready, updated: false })).toBe('none');
	});

	it('offers to reload once a newer build is out', () => {
		expect(updateOffer(ready)).toBe('reload');
	});

	it('is put away for an hour, then comes back', () => {
		expect(updateOffer({ ...ready, dismissedAt: now - DISMISS_MS + 1 })).toBe('none');
		expect(updateOffer({ ...ready, dismissedAt: now - DISMISS_MS })).toBe('reload');
	});

	it('waits while an exchange is under way: a reload would break it off', () => {
		expect(updateOffer({ ...ready, exchanging: true })).toBe('later');
		expect(updateOffer({ ...ready, exchanging: true, temporary: true })).toBe('later');
	});

	it('asks to secure an address book that lives in this tab only, before any reload', () => {
		expect(updateOffer({ ...ready, temporary: true })).toBe('secure');
	});
});

describe('the version a build names', () => {
	it('is the version without the commit', () => {
		expect(shownVersion('0.5.78+26a6047deadb')).toBe('0.5.78');
		expect(shownVersion('0.5.78')).toBe('0.5.78');
		expect(shownVersion('')).toBeUndefined();
		expect(shownVersion(42)).toBeUndefined();
	});

	it('comes from the build\'s version.json, asked past every cache', async () => {
		const asked = [];
		const fetchImpl = async (url, options) => {
			asked.push([url, options.headers['cache-control']]);
			return { ok: true, json: async () => ({ version: '0.5.78+26a6047deadb' }) };
		};
		expect(await fetchNextVersion('/_app/version.json', fetchImpl)).toBe('0.5.78');
		expect(asked).toEqual([['/_app/version.json', 'no-cache']]);
	});

	it('is unknown when the file does not answer', async () => {
		expect(await fetchNextVersion('/x', async () => ({ ok: false }))).toBeUndefined();
		expect(
			await fetchNextVersion('/x', async () => {
				throw new Error('offline');
			})
		).toBeUndefined();
	});
});
