import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CID } from 'multiformats/cid';
import { sha256 } from 'multiformats/hashes/sha2';
import { peerIdFromString } from '@libp2p/peer-id';
import { WantList } from '../../../node_modules/@helia/bitswap/dist/src/want-list.js';
import { cidToPrefix } from '../../../node_modules/@helia/bitswap/dist/src/utils/cid-prefix.js';

// How the app and the relay ask their peers for a block they lack: bitswap's list of wants.
// There were several ways a want was not sent, sent late or never answered, although a
// connected peer had the block: whoever asked waited until their timeout (30 s when OrbitDB
// opens a database). deContact's patch closes them (patches/@helia__bitswap@4.0.20.patch). The file under test is the patched
// package's: this spec fails when the patch is lost. The network is a stand-in, the blocks
// are made up.

const ALICE = peerIdFromString('12D3KooWLbXvjJnG2HttkzqANFCsKbK167qiFi1MBEiAy7RLC6Ca');
const BOB = peerIdFromString('12D3KooWQ55iWS5PpVYYnUVJbFaYziCHb3waBM1VsyXsEnJVXiSE');

/** a block of one line of text, and its CID */
async function blockOf(text) {
	const data = new TextEncoder().encode(text);
	return { data, cid: CID.createV1(0x55, await sha256.digest(data)) };
}

describe("bitswap's wants", () => {
	/** @type {any} */
	let manifest;
	/** @type {any} */
	let entry;
	beforeEach(async () => {
		[manifest, entry] = await Promise.all([blockOf('a manifest'), blockOf('an entry')]);
		vi.useFakeTimers();
	});
	afterEach(() => vi.useRealTimers());

	/**
	 * a list of wants over a network that only notes who was asked for what;
	 * `send` is what sending to a peer does
	 */
	function wantsOver(send = async () => {}) {
		/** @type {{ peer: string, cid: string, cancel: boolean }[]} */
		const sent = [];
		const network = Object.assign(new EventTarget(), {
			sendMessage: async (peer, message) => {
				const wants = [...message.wantlist.values()].map((want) => ({
					peer: peer.toString(),
					cid: CID.decode(want.cid).toString(),
					cancel: want.cancel === true
				}));
				await send(peer);
				sent.push(...wants);
			}
		});
		const log = Object.assign(() => {}, { error: () => {} });
		const list = new WantList(/** @type {any} */ ({ network, logger: { forComponent: () => log } }));
		return {
			list,
			/** what `peer` was sent for the block, in order: that we want it, or no longer do */
			toldTo: (peer, { cid }) =>
				sent
					.filter((want) => want.peer === peer.toString() && want.cid === cid.toString())
					.map((want) => (want.cancel ? 'cancel' : 'want')),
			/** `peer` sends the block */
			answers: (peer, { cid, data }) =>
				network.dispatchEvent(
					new CustomEvent('bitswap:message', {
						detail: {
							connection: { remotePeer: peer },
							message: { blocks: [{ prefix: cidToPrefix(cid), data }], blockPresences: [] }
						}
					})
				)
		};
	}

	/** wants the block, and gives up after `ms`; what came of it is in the object returned */
	function want(list, { cid }, ms = 60_000) {
		const controller = new AbortController();
		setTimeout(() => controller.abort(), ms);
		const result = { block: undefined, gaveUp: false };
		list.wantBlock(cid, { signal: controller.signal }).then(
			(answer) => (result.block = answer.block),
			() => (result.gaveUp = true)
		);
		return result;
	}

	it('a block somebody just gave up on is asked for again when it is wanted again', async () => {
		const { list, toldTo, answers } = wantsOver();
		await list.peerConnected(ALICE);
		const first = want(list, manifest, 5000);
		// to the millisecond: before the next send takes the given up want off the list
		await vi.advanceTimersByTimeAsync(5000);
		expect(first.gaveUp).toBe(true);
		const second = want(list, manifest);
		await vi.advanceTimersByTimeAsync(100);
		// the peer forgets the first want before it is asked again: what it had noted for that
		// one, a block sent or not there, would count for the second too
		expect(toldTo(ALICE, manifest)).toEqual(['want', 'cancel', 'want']);
		answers(ALICE, manifest);
		await vi.advanceTimersByTimeAsync(100);
		expect(second.block).toEqual(manifest.data);
	});

	it('who gives up leaves the want to those who still wait for the same block', async () => {
		const { list, toldTo } = wantsOver();
		const first = want(list, manifest, 5000);
		const second = want(list, manifest);
		await vi.advanceTimersByTimeAsync(6000);
		expect([first.gaveUp, second.gaveUp]).toEqual([true, false]);
		// the peer who has it comes only now
		await list.peerConnected(ALICE);
		expect(toldTo(ALICE, manifest)).toEqual(['want']);
	});

	it('what is wanted while a new peer gets the list reaches that peer too', async () => {
		const { list, toldTo } = wantsOver(() => new Promise((sent) => setTimeout(sent, 200)));
		want(list, manifest);
		await vi.advanceTimersByTimeAsync(50);
		list.peerConnected(ALICE);
		await vi.advanceTimersByTimeAsync(50);
		want(list, entry);
		await vi.advanceTimersByTimeAsync(1000);
		expect([toldTo(ALICE, manifest), toldTo(ALICE, entry)]).toEqual([['want'], ['want']]);
	});

	it('a peer that no longer answers keeps no want from the others', async () => {
		const { list, toldTo } = wantsOver(async (peer) => {
			if (!peer.equals(ALICE)) return;
			await new Promise((over) => setTimeout(over, 10_000));
			throw new Error('timed out');
		});
		await list.peerConnected(ALICE);
		await list.peerConnected(BOB);
		want(list, manifest);
		await vi.advanceTimersByTimeAsync(100);
		want(list, entry);
		await vi.advanceTimersByTimeAsync(100);
		expect([toldTo(BOB, manifest), toldTo(BOB, entry)]).toEqual([['want'], ['want']]);
	});

	it('a want that could not be sent goes out with the next one', async () => {
		let reachable = false;
		const { list, toldTo } = wantsOver(async () => {
			if (!reachable) throw new Error('no stream');
		});
		await list.peerConnected(ALICE);
		want(list, manifest);
		await vi.advanceTimersByTimeAsync(100);
		reachable = true;
		want(list, entry);
		await vi.advanceTimersByTimeAsync(100);
		expect([toldTo(ALICE, manifest), toldTo(ALICE, entry)]).toEqual([['want'], ['want']]);
	});

	it('an answer that comes before the send has returned is not missed', async () => {
		const { list, answers } = wantsOver(async () => {
			answers(ALICE, manifest);
			await new Promise((sent) => setTimeout(sent, 200));
		});
		await list.peerConnected(ALICE);
		const wanted = want(list, manifest);
		await vi.advanceTimersByTimeAsync(1000);
		expect(wanted.block).toEqual(manifest.data);
	});

	it('who comes a moment after the block was here is given it, without asking again', async () => {
		const { list, toldTo, answers } = wantsOver();
		await list.peerConnected(ALICE);
		want(list, manifest);
		await vi.advanceTimersByTimeAsync(100);
		answers(ALICE, manifest);
		// looked in the blockstore before the block was stored there, and comes right after it
		const late = want(list, manifest);
		await vi.advanceTimersByTimeAsync(100);
		const later = want(list, manifest);
		await vi.advanceTimersByTimeAsync(100);
		expect([late.block, later.block]).toEqual([manifest.data, manifest.data]);
		expect(toldTo(ALICE, manifest)).toEqual(['want']);
		// long after, it is a want like any other
		await vi.advanceTimersByTimeAsync(20_000);
		want(list, manifest);
		await vi.advanceTimersByTimeAsync(100);
		expect(toldTo(ALICE, manifest)).toEqual(['want', 'want']);
	});

	it('a block nobody asked for is not kept', async () => {
		const { list, toldTo, answers } = wantsOver();
		await list.peerConnected(ALICE);
		answers(ALICE, manifest);
		await vi.advanceTimersByTimeAsync(100);
		want(list, manifest);
		await vi.advanceTimersByTimeAsync(100);
		expect(toldTo(ALICE, manifest)).toEqual(['want']);
	});
});
