import { describe, expect, it } from 'vitest';
import { passkeyLabel } from './passkey-label.js';

// The name a new passkey gets when none was typed (#181). A made-up person.

const NOW = new Date(2026, 10, 30, 14, 5);

describe('passkeyLabel', () => {
	it('says whose address book the passkey opens, and when it was made', () => {
		expect(passkeyLabel({ name: 'Bob Stromwerk', now: NOW, locale: 'en-GB' })).toBe('deContact · Bob Stromwerk · 30 Nov, 14:05');
		expect(passkeyLabel({ name: 'Bob Stromwerk', now: NOW, locale: 'de-DE' })).toBe('deContact · Bob Stromwerk · 30. Nov., 14:05');
	});

	it('without a name yet, the time tells two passkeys apart', () => {
		const first = passkeyLabel({ now: NOW, locale: 'en-GB' });
		const later = passkeyLabel({ now: new Date(2026, 10, 30, 14, 9), locale: 'en-GB' });
		expect(first).toBe('deContact · 30 Nov, 14:05');
		expect(later).not.toBe(first);
		expect(passkeyLabel({ name: '   ', now: NOW, locale: 'en-GB' })).toBe(first);
	});

	it('a long name is cut, and its spaces are single', () => {
		expect(passkeyLabel({ name: '  Wolkenfabrik   Hosting Gesellschaft mit beschränkter Haftung ', now: NOW, locale: 'en-GB' })).toBe(
			'deContact · Wolkenfabrik Hosting Gesellsch · 30 Nov, 14:05'
		);
	});
});
