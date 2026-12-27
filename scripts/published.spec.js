import { describe, expect, it } from 'vitest';
import { checked, merged, page } from './published.mjs';

const cid = (letter) => `bafybei${letter.repeat(52)}`;
const entry = (over = {}) => ({
	app: 'p2p-kontakt',
	domain: 'kontakt.example.org',
	cid: cid('a'),
	commit: '1'.repeat(40),
	run: 'https://github.com/NiKrause/deContact/actions/runs/1',
	at: '2026-12-27T10:00:00Z',
	...over
});

describe('what the deploy writes down about an instance', () => {
	it('is a deploy, and nothing else', () => {
		expect(checked({ ...entry(), extra: 'x' })).toEqual(entry());
		expect(() => checked(entry({ cid: '' }))).toThrow(/cid/);
		expect(() => checked(entry({ domain: 'a|b' }))).toThrow(/domain/);
	});

	it('stands newest first; the same files from the same commit are no news', () => {
		const first = entry();
		const next = entry({ cid: cid('b'), at: '2026-12-27T12:00:00Z' });
		expect(merged([first], [entry({ at: '2026-12-27T11:00:00Z' })])).toEqual([first]);
		expect(merged([first], [next])).toEqual([next, first]);
	});

	it('is a page that tells what is served now from what was before', () => {
		const text = page([entry({ cid: cid('b'), at: '2026-12-27T12:00:00Z' }), entry()]);
		const [now, before] = text.split('## Before');
		expect(now).toContain(cid('b'));
		expect(now).not.toContain(cid('a'));
		expect(before).toContain(cid('a'));
		expect(now).toContain('https://dns.google/query?name=_dnslink.kontakt.example.org&type=TXT');
	});
});
