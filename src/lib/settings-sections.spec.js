import { describe, expect, it } from 'vitest';
import { FIRST_SECTION, SECTIONS, sectionOf, sectionStates } from './settings-sections.js';
import { textIn } from '#lib/i18n/index.js';
import { DEFAULT_CIRCLES } from '#lib/card/circles.js';

// The sections of Settings (#110) and the line each shows in the list.

const en = (key, values) => textIn('en', key, values);
const de = (key, values) => textIn('de', key, values);

const relay = {
	id: 'relay',
	short: '12D3Koo…AbCd',
	kind: 'relay',
	best: { transport: 'wss', relayed: false },
	connections: []
};
const state = {
	theme: 'system',
	accent: 'blue',
	session: { did: 'did:key:z6MkExample', slots: [{ kid: 'a' }] },
	circles: structuredClone(DEFAULT_CIRCLES),
	peers: [relay],
	webRTC: true
};

describe('the sections of Settings', () => {
	it('an address names a section, or the list', () => {
		expect(SECTIONS).toEqual([
			'appearance',
			'security',
			'circles',
			'apps',
			'forms',
			'network',
			'developer'
		]);
		expect(sectionOf('circles')).toBe('circles');
		expect(sectionOf('')).toBeUndefined();
		expect(sectionOf(undefined)).toBeUndefined();
		// an old or mistyped link: the list
		expect(sectionOf('statistics')).toBeUndefined();
		expect(FIRST_SECTION).toBe('appearance');
	});

	it('each row says where its section stands', () => {
		const lines = sectionStates(state, en);
		expect(lines.appearance.text).toBe('light or dark as the device · Blue');
		expect(lines.security).toEqual({ text: '1 passkey · no recovery words' });
		expect(lines.circles.text).toBe('4 circles · new codes: your whole card');
		expect(lines.apps.text).toBe('No app connected');
		expect(lines.network.text).toBe('1 peer: 1 relay · WebRTC on');
		expect(lines.developer.text).toBe('DID, peer id, dropping the databases');
		expect(lines.forms.text).toBe('0 form templates · no link open');
		expect(sectionStates({ ...state, forms: { templates: 1, open: 2 } }, en).forms.text).toBe(
			'1 form template · 2 links open'
		);
	});

	it('in German, and with words, a circle for new codes and WebRTC off', () => {
		const lines = sectionStates(
			{
				...state,
				theme: 'dark',
				accent: 'teal',
				session: { slots: [{ kid: 'a' }, { kid: 'b' }, { kid: 'w', words: true }] },
				circles: { ...structuredClone(DEFAULT_CIRCLES), defaultCircle: 'business' },
				peers: [],
				webRTC: false
			},
			de
		);
		expect(lines.appearance.text).toBe('Dunkel · Petrol');
		expect(lines.security.text).toBe('2 Passkeys · Wiederherstellungswörter eingerichtet');
		expect(lines.circles.text).toBe('4 Kreise · neue Codes: Geschäftlich');
		expect(lines.network.text).toMatch(/· WebRTC aus$/);
		expect(sectionStates({ ...state, apps: 2 }, de).apps.text).toBe('2 Apps verbunden');
		expect(sectionStates({ ...state, apps: 1 }, en).apps.text).toBe('1 app connected');
		expect(sectionStates({ ...state, forms: { templates: 2, open: 1 } }, de).forms.text).toBe(
			'2 Formularvorlagen · 1 Link offen'
		);
	});

	it('a temporary identity: the one line that asks for something', () => {
		expect(
			sectionStates({ ...state, session: { slots: [], temporary: true } }, en).security
		).toEqual({
			text: 'Not secured yet: this tab only',
			attention: true
		});
	});
});
