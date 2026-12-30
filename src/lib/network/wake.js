/**
 * When the app is back: its network, its page or its device.
 *
 * A browser tells a page little about its connections. A phone puts a page in the background to
 * sleep within seconds and ends its connections; a computer that sleeps stops everything, and
 * says nothing when it wakes. The connections are gone then, some still look open, and whatever
 * waits out an earlier failure (peer-connectivity.js, up to five minutes) goes on waiting. So
 * the app watches for the moments at which trying again is worth it, and tries at once:
 *
 * - `online`: the browser has a network again. It says so when an interface comes up, which
 *   is not the same as reaching anything, and a virtual interface (a VPN, a virtual machine)
 *   can keep a computer "online" throughout: one sign among several.
 * - the page is visible again (`visibilitychange`), was brought back as it was (`pageshow`,
 *   persisted) or runs again after the browser froze it (`resume`, Chromium): the sign a phone
 *   gives, iOS and Android alike.
 * - the clock jumped: a timer that runs every two seconds finds that far more time has passed.
 *   The only sign a computer gives after it slept with the window in view. A page in the
 *   background has its timers slowed to once a minute, which is no jump.
 * - the kind of network changed, Wi-Fi to mobile data (`navigator.connection`, Chromium on
 *   Android): the addresses are new, the old connections are not.
 *
 * Signs come in clusters (visible, then online a moment later), so `onWake` runs at most once
 * in MIN_GAP_MS, and a sign inside the gap is kept for its end: the last one is the one that
 * counts, the network may only be up by then. A hidden page is told as well: on a computer a
 * window out of view goes on running and should be connected again when it is looked at.
 *
 * A page cannot stay connected in the background, on no phone: this is about being back
 * quickly, not about staying.
 */

/** at most one wake in this time */
export const MIN_GAP_MS = 5_000;
/** how often the clock is looked at */
export const TICK_MS = 2_000;
/** more time than this between two looks: the device slept, or the page was held */
export const SLEEP_GAP_MS = 90_000;

/**
 * @typedef {'online' | 'visible' | 'restored' | 'resumed' | 'woke' | 'network'} WakeReason
 */

/**
 * @param {{
 *   onWake: (reason: WakeReason) => void,
 *   onOnline?: (online: boolean) => void,
 *   window?: any,
 *   document?: any,
 *   connection?: any,
 *   now?: () => number,
 *   minGapMs?: number,
 *   tickMs?: number,
 *   sleepGapMs?: number
 * }} options onWake: the app is back, and why. onOnline: whether the browser says it has a
 *   network, at the start and at each change. window, document, connection: the page's, or
 *   stand-ins
 * @returns {() => void} stop
 */
export function watchWake({
	onWake,
	onOnline = () => {},
	window: page = globalThis,
	document: doc = globalThis.document,
	connection = globalThis.navigator?.connection,
	now = () => Date.now(),
	minGapMs = MIN_GAP_MS,
	tickMs = TICK_MS,
	sleepGapMs = SLEEP_GAP_MS
}) {
	let last = -Infinity;
	/** a sign that came inside the gap @type {WakeReason | undefined} */
	let kept;
	/** @type {ReturnType<typeof setTimeout> | undefined} */
	let later;

	function run(/** @type {WakeReason} */ reason) {
		kept = undefined;
		last = now();
		onWake(reason);
	}

	function wake(/** @type {WakeReason} */ reason) {
		const wait = last + minGapMs - now();
		if (wait <= 0) return run(reason);
		kept = reason;
		later ??= setTimeout(() => {
			later = undefined;
			if (kept) run(kept);
		}, wait);
	}

	const online = () => {
		onOnline(true);
		wake('online');
	};
	const offline = () => onOnline(false);
	const shown = () => doc?.visibilityState === 'visible' && wake('visible');
	const restored = (/** @type {any} */ event) => event?.persisted && wake('restored');
	const resumed = () => wake('resumed');

	let type = connection?.type;
	const networkChanged = () => {
		const before = type;
		type = connection?.type;
		// a new estimate of the speed is no new network
		if (type !== undefined && before !== undefined && type !== before && type !== 'none') wake('network');
	};

	let looked = now();
	const tick = setInterval(() => {
		const time = now();
		const gap = time - looked;
		looked = time;
		if (gap > sleepGapMs) wake('woke');
	}, tickMs);

	page?.addEventListener?.('online', online);
	page?.addEventListener?.('offline', offline);
	page?.addEventListener?.('pageshow', restored);
	doc?.addEventListener?.('visibilitychange', shown);
	doc?.addEventListener?.('resume', resumed);
	connection?.addEventListener?.('change', networkChanged);
	if (typeof page?.navigator?.onLine === 'boolean') onOnline(page.navigator.onLine);

	return () => {
		clearInterval(tick);
		clearTimeout(later);
		page?.removeEventListener?.('online', online);
		page?.removeEventListener?.('offline', offline);
		page?.removeEventListener?.('pageshow', restored);
		doc?.removeEventListener?.('visibilitychange', shown);
		doc?.removeEventListener?.('resume', resumed);
		connection?.removeEventListener?.('change', networkChanged);
	};
}
