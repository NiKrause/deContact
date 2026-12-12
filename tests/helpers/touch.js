/**
 * A finger on a touch screen, through the browser's own input (CDP `Input.dispatchTouchEvent`),
 * so that the page gets what a phone gives it: pointer events as `touch-action` allows them,
 * a `pointercancel` where the browser takes the touch for a scroll. A `PointerEvent` made in
 * the page knows none of that. The context needs `hasTouch: true`.
 *
 * @param {import('@playwright/test').Page} page
 */
export async function finger(page) {
	const cdp = await page.context().newCDPSession(page);
	const touch = (type, points) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points.map(({ x, y }) => ({ x: Math.round(x), y: Math.round(y) })) });
	let at;
	return {
		/** the finger comes down */
		async down(point) {
			at = point;
			await touch('touchStart', [point]);
		},
		/** it moves on to a point, in steps, as a finger does */
		async move(point, steps = 10) {
			const from = at;
			for (let i = 1; i <= steps; i++) {
				at = { x: from.x + ((point.x - from.x) * i) / steps, y: from.y + ((point.y - from.y) * i) / steps };
				await touch('touchMove', [at]);
				await page.waitForTimeout(10);
			}
		},
		/** it lifts */
		async up() {
			await touch('touchEnd', []);
		},
		/** down, across and up */
		async swipe(from, to) {
			await this.down(from);
			await this.move(to);
			await this.up();
		}
	};
}
