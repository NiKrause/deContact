/**
 * Which cards did not reach the relay by themselves in the load test's exchange
 * (scripts/relay-load.mjs, step 2), told so that a pattern shows: which books they went
 * into and who wrote them, as ranges of the people's numbers.
 */

/**
 * numbers as ranges, "3, 7–9"
 * @param {number[]} numbers
 */
export function ranges(numbers) {
	const sorted = [...new Set(numbers)].sort((a, b) => a - b);
	const parts = [];
	for (let at = 0; at < sorted.length; ) {
		let end = at;
		while (end + 1 < sorted.length && sorted[end + 1] === sorted[end] + 1) end++;
		parts.push(end === at ? `${sorted[at]}` : `${sorted[at]}–${sorted[end]}`);
		at = end + 1;
	}
	return parts.join(', ');
}

/**
 * @param {{ writer: number, book: number, how: 'heads sent' | 'failed', why?: string }[]} late
 *   the cards that came only after their writer sent its heads, or not at all
 * @returns {{ cards: number, books: number, perBook: Record<number, number>, bookRanges: string, writerRanges: string, why: Record<string, number> }}
 *   perBook: how many of its cards came late, by the number of the book's owner; why: the
 *   failures by what the writer said
 */
export function lateSummary(late) {
	/** @type {Record<number, number>} */
	const perBook = {};
	/** @type {Record<string, number>} */
	const why = {};
	for (const { book, how, why: said } of late) {
		perBook[book] = (perBook[book] ?? 0) + 1;
		if (how === 'failed') why[said ?? 'unknown'] = (why[said ?? 'unknown'] ?? 0) + 1;
	}
	return {
		cards: late.length,
		books: Object.keys(perBook).length,
		perBook,
		bookRanges: ranges(late.map(({ book }) => book)),
		writerRanges: ranges(late.map(({ writer }) => writer)),
		why
	};
}

/**
 * the summary in a line or two, for the test's output; nothing when every card came by itself
 * @param {ReturnType<typeof lateSummary>} summary
 */
export function lateSaid(summary) {
	if (summary.cards === 0) return [];
	const counts = Object.values(summary.perBook);
	const each = counts.every((count) => count === counts[0])
		? `${counts[0]} each`
		: `${Math.min(...counts)} to ${Math.max(...counts)} each`;
	const lines = [
		`${summary.cards} cards did not reach the relay by themselves: into ${summary.books} books (${each}), those of ${summary.bookRanges}; written by ${summary.writerRanges}`
	];
	const reasons = Object.entries(summary.why);
	if (reasons.length > 0)
		lines.push(`failed: ${reasons.map(([said, count]) => `${count} × ${said}`).join('; ')}`);
	return lines;
}
