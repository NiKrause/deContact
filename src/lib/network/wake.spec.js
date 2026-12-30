import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MIN_GAP_MS, SLEEP_GAP_MS, TICK_MS, watchWake } from './wake.js';

// The signs that the app is back, with stand-ins for the page: an EventTarget each for the
// window, the document and the browser's network information.

function page({ onLine = true, visibilityState = 'visible', type } = {}) {
	const window = Object.assign(new EventTarget(), { navigator: { onLine } });
	const document = Object.assign(new EventTarget(), { visibilityState });
	const connection = Object.assign(new EventTarget(), { type });
	return { window, document, connection };
}

function watch(stage, options = {}) {
	const reasons = [];
	const online = [];
	const stop = watchWake({ ...stage, onWake: (reason) => reasons.push(reason), onOnline: (is) => online.push(is), ...options });
	return { reasons, online, stop };
}

describe('watchWake', () => {
	beforeEach(() => vi.useFakeTimers());
	afterEach(() => vi.useRealTimers());

	it('the network is back: said at once, and that the browser is online', () => {
		const stage = page({ onLine: false });
		const { reasons, online, stop } = watch(stage);
		expect(online).toEqual([false]);
		stage.window.dispatchEvent(new Event('online'));
		expect(reasons).toEqual(['online']);
		expect(online).toEqual([false, true]);
		stage.window.dispatchEvent(new Event('offline'));
		expect(online).toEqual([false, true, false]);
		// going offline wakes nothing
		expect(reasons).toEqual(['online']);
		stop();
	});

	it('the page shows again: said; a page that hides says nothing', () => {
		const stage = page({ visibilityState: 'hidden' });
		const { reasons, stop } = watch(stage);
		stage.document.dispatchEvent(new Event('visibilitychange'));
		expect(reasons).toEqual([]);
		stage.document.visibilityState = 'visible';
		stage.document.dispatchEvent(new Event('visibilitychange'));
		expect(reasons).toEqual(['visible']);
		stop();
	});

	it('a page brought back as it was, and one the browser had frozen', () => {
		const stage = page();
		const { reasons, stop } = watch(stage, { minGapMs: 0 });
		stage.window.dispatchEvent(Object.assign(new Event('pageshow'), { persisted: false }));
		expect(reasons).toEqual([]);
		stage.window.dispatchEvent(Object.assign(new Event('pageshow'), { persisted: true }));
		stage.document.dispatchEvent(new Event('resume'));
		expect(reasons).toEqual(['restored', 'resumed']);
		stop();
	});

	it('the device slept: the clock jumped between two looks', () => {
		const { reasons, stop } = watch(page());
		vi.advanceTimersByTime(10 * TICK_MS);
		expect(reasons).toEqual([]);
		// the timers stood still while the clock went on
		vi.setSystemTime(Date.now() + SLEEP_GAP_MS + 1);
		vi.advanceTimersByTime(TICK_MS);
		expect(reasons).toEqual(['woke']);
		stop();
	});

	it('timers slowed to once a minute, as in a window out of view, are no sleep', () => {
		const { reasons, stop } = watch(page({ visibilityState: 'hidden' }), { tickMs: 60_000 });
		vi.advanceTimersByTime(10 * 60_000);
		expect(reasons).toEqual([]);
		stop();
	});

	it('from Wi-Fi to mobile data: said; a new estimate of the same network is not', () => {
		const stage = page({ type: 'wifi' });
		const { reasons, stop } = watch(stage);
		stage.connection.dispatchEvent(new Event('change'));
		expect(reasons).toEqual([]);
		stage.connection.type = 'cellular';
		stage.connection.dispatchEvent(new Event('change'));
		expect(reasons).toEqual(['network']);
		stop();
	});

	it('a browser that does not name the kind of network says nothing of it', () => {
		const stage = page();
		const { reasons, stop } = watch(stage);
		stage.connection.dispatchEvent(new Event('change'));
		expect(reasons).toEqual([]);
		stop();
	});

	it('signs in a cluster wake once, and the last of them once more when the gap is over', () => {
		const stage = page();
		const { reasons, stop } = watch(stage);
		stage.document.dispatchEvent(new Event('visibilitychange'));
		vi.advanceTimersByTime(1_000);
		stage.document.dispatchEvent(new Event('resume'));
		stage.window.dispatchEvent(new Event('online'));
		expect(reasons).toEqual(['visible']);
		vi.advanceTimersByTime(MIN_GAP_MS);
		expect(reasons).toEqual(['visible', 'online']);
		// nothing more waits
		vi.advanceTimersByTime(10 * MIN_GAP_MS);
		expect(reasons).toEqual(['visible', 'online']);
		stop();
	});

	it('stopped, it says nothing more', () => {
		const stage = page();
		const { reasons, stop } = watch(stage);
		stage.window.dispatchEvent(new Event('online'));
		stage.document.dispatchEvent(new Event('resume'));
		stop();
		vi.advanceTimersByTime(MIN_GAP_MS);
		stage.window.dispatchEvent(new Event('online'));
		vi.setSystemTime(Date.now() + 2 * SLEEP_GAP_MS);
		vi.advanceTimersByTime(TICK_MS);
		expect(reasons).toEqual(['online']);
	});
});
