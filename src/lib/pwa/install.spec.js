import { describe, expect, it } from 'vitest';
import { get } from 'svelte/store';
import { install, installOffer, installPrompt, isIos, keepInstallPrompt } from './install.js';

describe('installing deContact (#146)', () => {
	it("keeps Chrome's prompt instead of its banner, and uses it once", async () => {
		let prevented = false;
		let prompted = 0;
		const event = {
			preventDefault: () => (prevented = true),
			prompt: async () => prompted++,
			userChoice: Promise.resolve({ outcome: 'accepted' })
		};
		keepInstallPrompt(event);
		expect(prevented).toBe(true);
		expect(get(installPrompt)).toBe(event);
		expect(await install(get(installPrompt))).toBe(true);
		expect(prompted).toBe(1);
		expect(get(installPrompt)).toBeUndefined();
		expect(await install(get(installPrompt))).toBe(false);
	});

	it('knows an iPhone and an iPad, also one that says it is a Mac', () => {
		expect(isIos({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)', platform: 'iPhone', maxTouchPoints: 5 })).toBe(true);
		expect(isIos({ userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', platform: 'MacIntel', maxTouchPoints: 5 })).toBe(true);
		expect(isIos({ userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', platform: 'MacIntel', maxTouchPoints: 0 })).toBe(false);
		expect(isIos({ userAgent: 'Mozilla/5.0 (Linux; Android 15; SM-A576B)', platform: 'Linux armv8l', maxTouchPoints: 5 })).toBe(false);
	});

	it('on an iPhone: secure first, then wait for a relay, then the guide (#181)', () => {
		const ios = true;
		expect(installOffer({ ios, temporary: true, onRelay: false })).toBe('secure-first');
		expect(installOffer({ ios, temporary: true, onRelay: true })).toBe('secure-first');
		expect(installOffer({ ios, temporary: false, onRelay: false })).toBe('wait');
		expect(installOffer({ ios, temporary: false, onRelay: true })).toBe('guide');
		expect(installOffer({ ios, installed: true, onRelay: true })).toBe('none');
	});

	it("where Chrome offered its dialog: secure first too, then the dialog, without waiting for a relay", () => {
		// a temporary identity lives in the tab: the installed app, a window of its own, would open without it
		expect(installOffer({ prompt: {}, temporary: true, onRelay: false })).toBe('secure-first');
		expect(installOffer({ prompt: {}, temporary: true, onRelay: true })).toBe('secure-first');
		// the installed app shares Chrome's storage: no relay needed
		expect(installOffer({ prompt: {}, temporary: false, onRelay: false })).toBe('install');
		expect(installOffer({ prompt: {}, installed: true })).toBe('none');
	});

	it('a browser that cannot install the app is offered nothing, whatever the identity', () => {
		expect(installOffer({ temporary: false, onRelay: true })).toBe('none');
		expect(installOffer({ temporary: true, onRelay: false })).toBe('none');
	});
});
