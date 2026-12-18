/**
 * Matches a value against an extra field's pattern, whole, as HTML's pattern attribute does
 * (pattern-match.js). Runs apart from the page, so a pattern written to match for a very
 * long time blocks nothing: the page stops this worker after 100 ms.
 */
self.addEventListener('message', ({ data }) => {
	const { id, pattern, value } = data ?? {};
	let matches = false;
	try {
		matches = new RegExp(`^(?:${pattern})$`, 'v').test(String(value));
	} catch {
		matches = false;
	}
	self.postMessage({ id, matches });
});
