import { describe, expect, it } from 'vitest';
import { browserLink, inAppBrowser } from './in-app-browser.js';

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)';
const ANDROID = 'Mozilla/5.0 (Linux; Android 15; SM-A576B';
const agents = {
	safari: `${IPHONE} Version/18.5 Mobile/15E148 Safari/604.1`,
	chromeIos: `${IPHONE} CriOS/131.0.6778.73 Mobile/15E148 Safari/604.1`,
	homeScreen: `${IPHONE} Mobile/15E148`,
	instagramIos: `${IPHONE} Mobile/15E148 Instagram 361.0.0.35.82 (iPhone15,2; iOS 18_5; de_DE; de; scale=3.00; 1179x2556; 674117118)`,
	webViewIos: `${IPHONE} Mobile/15E148`,
	oldIphone: 'Mozilla/5.0 (iPhone; CPU iPhone OS 16_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148',
	chrome: `${ANDROID}) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36`,
	facebookAndroid: `${ANDROID}; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0.0.0 Mobile Safari/537.36 [FB_IAB/FB4A;FBAV/489.0.0.66.81;]`,
	webViewAndroid: `${ANDROID}; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0.0.0 Mobile Safari/537.36`,
	desktop: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Safari/605.1.15'
};
const nav = (userAgent, more = {}) => /** @type {any} */ ({ userAgent, platform: '', maxTouchPoints: 5, ...more });
const page = (more = {}) => ({ matchMedia: () => ({ matches: false }), ...more });

describe('inAppBrowser', () => {
	it('is none in a browser: Safari, Chrome on an iPhone, Chrome on Android, a desktop', () => {
		for (const agent of [agents.safari, agents.chromeIos, agents.chrome]) expect(inAppBrowser(nav(agent), page())).toBeUndefined();
		expect(inAppBrowser(nav(agents.desktop, { maxTouchPoints: 0 }), page())).toBeUndefined();
		expect(inAppBrowser(nav(''), page())).toBeUndefined();
	});

	it('names the app that names itself', () => {
		expect(inAppBrowser(nav(agents.instagramIos), page())).toEqual({ platform: 'ios', app: 'Instagram' });
		expect(inAppBrowser(nav(agents.facebookAndroid), page())).toEqual({ platform: 'android', app: 'Facebook' });
	});

	it('knows Telegram by what it gives the page', () => {
		expect(inAppBrowser(nav(agents.safari), page({ TelegramWebviewProxy: {} }))).toEqual({ platform: 'ios', app: 'Telegram' });
		expect(inAppBrowser(nav(agents.chrome), page({ TelegramWebview: {} }))).toEqual({ platform: 'android', app: 'Telegram' });
	});

	it('knows any other web view, without a name', () => {
		expect(inAppBrowser(nav(agents.webViewAndroid), page())).toEqual({ platform: 'android' });
		expect(inAppBrowser(nav(agents.webViewIos), page())).toEqual({ platform: 'ios' });
	});

	it('is none in the installed app, whose user agent on an iPhone looks like a web view', () => {
		expect(inAppBrowser(nav(agents.homeScreen, { standalone: true }), page())).toBeUndefined();
		expect(inAppBrowser(nav(agents.webViewAndroid), page({ matchMedia: () => ({ matches: true }) }))).toBeUndefined();
	});
});

describe('browserLink', () => {
	const href = 'https://nikrause.github.io/deContact/#/onboarding/did:key:z6Mk?onBoardingToken=abc&peer=12D3&k=xyz';
	it('is an intent on Android, with the invitation in front of it', () => {
		expect(browserLink(href, { platform: 'android' }, nav(agents.webViewAndroid))).toBe(
			'intent://nikrause.github.io/deContact/#/onboarding/did:key:z6Mk?onBoardingToken=abc&peer=12D3&k=xyz#Intent;scheme=https;action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;end'
		);
	});
	it('opens Safari on an iPhone from iOS 17', () => {
		expect(browserLink(href, { platform: 'ios' }, nav(agents.instagramIos))).toBe(`x-safari-${href}`);
		expect(browserLink(href, { platform: 'ios' }, nav(agents.oldIphone))).toBeUndefined();
	});
	it('is none elsewhere, and for an address that is no web address', () => {
		expect(browserLink(href, { platform: 'other' }, nav(agents.desktop))).toBeUndefined();
		expect(browserLink('javascript:alert(1)', { platform: 'android' }, nav(agents.webViewAndroid))).toBeUndefined();
		expect(browserLink(undefined, { platform: 'android' }, nav(agents.webViewAndroid))).toBeUndefined();
	});
	it('keeps http, as a test server has it', () => {
		expect(browserLink('http://127.0.0.1:4173/#/onboarding/x', { platform: 'ios' }, nav(agents.instagramIos))).toBe('x-safari-http://127.0.0.1:4173/#/onboarding/x');
		expect(browserLink('http://127.0.0.1:4173/#/onboarding/x', { platform: 'android' }, nav(agents.webViewAndroid))).toMatch(/^intent:\/\/127\.0\.0\.1:4173\/#\/onboarding\/x#Intent;scheme=http;/);
	});
});
