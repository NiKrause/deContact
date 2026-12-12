import { describe, expect, it } from 'vitest';
import { lateSaid, lateSummary, ranges } from './late.mjs';

// The cards of the load test's exchange that did not reach the relay by themselves, told so
// that a pattern shows. The numbers are the scripted people's, 0 to 999.

describe('ranges', () => {
	it('names runs of numbers by their ends, sorted, each number once', () => {
		expect(ranges([999, 3, 968, 970, 969, 3])).toBe('3, 968–970, 999');
		expect(ranges([])).toBe('');
	});
});

describe('the cards that came late', () => {
	/** every card into the books `from` to `to` of 1,000, each written by the 20 nearest in the ring */
	const into = (from, to, how = () => 'heads sent') => {
		const late = [];
		for (let book = from; book <= to; book++)
			for (let step = 1; step <= 10; step++)
				for (const writer of [(book + step) % 1000, (book - step + 1000) % 1000])
					late.push({
						writer,
						book,
						how: how(writer),
						...(how(writer) === 'failed' ? { why: 'the relay did not take the card' } : {})
					});
		return late;
	};

	it('are counted by the book they went into, with the books and the writers as ranges', () => {
		const summary = lateSummary(into(968, 999));
		expect(summary.cards).toBe(640);
		expect(summary.books).toBe(32);
		expect(summary.perBook[968]).toBe(20);
		expect(summary.bookRanges).toBe('968–999');
		// the ring closes: the last books are also written by the first people
		expect(summary.writerRanges).toBe('0–9, 958–999');
		expect(lateSaid(summary)).toEqual([
			'640 cards did not reach the relay by themselves: into 32 books (20 each), those of 968–999; written by 0–9, 958–999'
		]);
	});

	it('say why the ones that never came failed, and how unevenly the books are hit', () => {
		const late = [
			...into(5, 5, (writer) => (writer < 5 ? 'failed' : 'heads sent')),
			{ writer: 7, book: 8, how: 'heads sent' }
		];
		const summary = lateSummary(late);
		expect(summary.why).toEqual({ 'the relay did not take the card': 5 });
		expect(lateSaid(summary)).toEqual([
			'21 cards did not reach the relay by themselves: into 2 books (1 to 20 each), those of 5, 8; written by 0–4, 6–15, 995–999',
			'failed: 5 × the relay did not take the card'
		]);
	});

	it('say nothing when every card came by itself', () => {
		expect(lateSaid(lateSummary([]))).toEqual([]);
	});
});
