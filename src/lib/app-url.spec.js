import { describe, expect, it } from 'vitest';
import { appUrl, appUrlIn, invitationUrlIn, onInvitationPage } from './app-url.js';

const at = (href) => ({ href });

describe('appUrl', () => {
	it('is the page the app runs at, under a base path', () => {
		expect(appUrl(at('https://example.github.io/deContact/'), '')).toBe(
			'https://example.github.io/deContact/'
		);
		expect(
			appUrl(
				at('https://example.github.io/deContact/#/onboarding/did:key:z6Mk?onBoardingToken=1.x'),
				''
			)
		).toBe('https://example.github.io/deContact/');
		expect(appUrl(at('https://example.github.io/deContact/index.html?x=1'), '')).toBe(
			'https://example.github.io/deContact/'
		);
	});

	it('is the page the app runs at, at the root', () => {
		expect(appUrl(at('http://localhost:4431/'), undefined)).toBe('http://localhost:4431/');
		expect(appUrl(at('http://localhost:4431/#/settings'), undefined)).toBe(
			'http://localhost:4431/'
		);
	});

	it('takes the address a build names, with or without a trailing slash', () => {
		expect(appUrl(at('http://localhost:5173/'), 'https://contacts.example.com')).toBe(
			'https://contacts.example.com/'
		);
		expect(appUrl(at('http://localhost:5173/'), 'https://contacts.example.com/app/')).toBe(
			'https://contacts.example.com/app/'
		);
	});

	it('gives a hash route of the app for an invitation link', () => {
		const link = `${appUrl(at('https://example.github.io/deContact/'), '')}#/onboarding/did:key:z6Mk`;
		expect(new URL(link).pathname).toBe('/deContact/');
		expect(new URL(link).hash).toBe('#/onboarding/did:key:z6Mk');
	});

	it('is the app\'s address on the page of a language too', () => {
		expect(appUrl(at('https://example.github.io/deContact/de/'), '')).toBe('https://example.github.io/deContact/');
		expect(appUrl(at('https://example.github.io/deContact/de/#/onboarding/did:key:z6Mk'), '')).toBe(
			'https://example.github.io/deContact/'
		);
		expect(appUrl(at('http://localhost:4431/de/'), undefined)).toBe('http://localhost:4431/');
		// a folder that only ends in "de" is no language page
		expect(appUrl(at('https://example.com/made/'), '')).toBe('https://example.com/made/');
	});

	it('gives the page of the language on screen for an invitation link', () => {
		expect(appUrlIn('de', at('https://example.github.io/deContact/'), '')).toBe('https://example.github.io/deContact/de/');
		expect(appUrlIn('en', at('https://example.github.io/deContact/de/'), '')).toBe('https://example.github.io/deContact/');
		expect(appUrlIn('de', at('http://localhost:5173/'), 'https://contacts.example.com')).toBe('https://contacts.example.com/de/');
		expect(appUrlIn('fr', at('https://example.github.io/deContact/'), '')).toBe('https://example.github.io/deContact/');
	});

	it("is the app's address on the page of an invitation too", () => {
		expect(appUrl(at('https://example.github.io/deContact/invite/#/onboarding/did:key:z6Mk'), '')).toBe(
			'https://example.github.io/deContact/'
		);
		expect(appUrl(at('https://example.github.io/deContact/de/einladung/#/onboarding/did:key:z6Mk'), '')).toBe(
			'https://example.github.io/deContact/'
		);
		expect(appUrl(at('http://localhost:4431/de/einladung/'), undefined)).toBe('http://localhost:4431/');
		// a link made on the page of an invitation leads over the page of the language again
		expect(appUrlIn('de', at('https://example.github.io/deContact/invite/'), '')).toBe('https://example.github.io/deContact/de/');
	});

	it('gives the page of an invitation in the language on screen for a link that is sent', () => {
		expect(invitationUrlIn('en', at('https://example.github.io/deContact/'), '')).toBe('https://example.github.io/deContact/invite/');
		expect(invitationUrlIn('de', at('https://example.github.io/deContact/'), '')).toBe(
			'https://example.github.io/deContact/de/einladung/'
		);
		expect(invitationUrlIn('de', at('https://example.github.io/deContact/de/einladung/'), '')).toBe(
			'https://example.github.io/deContact/de/einladung/'
		);
		expect(invitationUrlIn('de', at('http://localhost:5173/'), 'https://contacts.example.com')).toBe(
			'https://contacts.example.com/de/einladung/'
		);
		for (const page of ['invite/', 'de/einladung/', 'invite/#/contacts', 'de/einladung/index.html'])
			expect(onInvitationPage(at(`https://example.github.io/deContact/${page}`))).toBe(true);
		for (const page of ['', 'de/', '#/onboarding/did:key:z6Mk', 'de/#/invite/'])
			expect(onInvitationPage(at(`https://example.github.io/deContact/${page}`))).toBe(false);
		// a language without a page of its own: the English one
		expect(invitationUrlIn('fr', at('https://example.github.io/deContact/'), '')).toBe('https://example.github.io/deContact/invite/');
	});
});
