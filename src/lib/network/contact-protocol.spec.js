import { describe, expect, it } from 'vitest';
import { multiaddr } from '@multiformats/multiaddr';
import { peerIdFromString } from '@libp2p/peer-id';
import { circuitAddresses, circuitsThrough, deliveryTargets } from './contact-protocol.js';

const alice = '12D3KooWAekFAw4rmF3vpu6gXvdtF76JVoqba84xJAXGNXqoXi6V';
const relayA = '12D3KooWQmMRcN42peG5wDCpEp4DyDfygxaArF3fN7CgzCra9sHf';
const relayB = '12D3KooWPHqmGqmyWpkvNrheZJwr3zMftnQTYmViLRk3FLAmoCAU';
const viaA = multiaddr(`/ip4/127.0.0.1/tcp/29302/ws/p2p/${relayA}/p2p-circuit/p2p/${alice}`);
const viaB = multiaddr(`/ip4/127.0.0.1/tcp/29306/ws/p2p/${relayB}/p2p-circuit/p2p/${alice}`);
const peer = peerIdFromString(alice);
const labels = (targets) => targets.map((target) => target.label);

describe('deliveryTargets', () => {
	it('tries her relays first, then ours, then her peer id', () => {
		const targets = deliveryTargets({ peer, connected: false, announced: [viaA], viaOurRelays: [viaB] });
		expect(labels(targets)).toEqual([`her relay ${relayA.slice(-6)}`, `our relay ${relayB.slice(-6)}`, 'peer id']);
		expect(targets[0].target).toBe(viaA);
		expect(targets.at(-1).target).toBe(peer);
	});

	it('names a relay once: her announced circuit through it is kept', () => {
		const targets = deliveryTargets({ peer, connected: false, announced: [viaA, viaA], viaOurRelays: [viaA, viaB] });
		expect(labels(targets)).toEqual([`her relay ${relayA.slice(-6)}`, `our relay ${relayB.slice(-6)}`, 'peer id']);
	});

	it('uses a connection already open first, and her peer id only that way', () => {
		const targets = deliveryTargets({ peer, connected: true, announced: [], viaOurRelays: [viaB] });
		expect(labels(targets)).toEqual(['open connection', `our relay ${relayB.slice(-6)}`]);
	});

	it('tries the relay she named after ours: hers may have to be dialled first', () => {
		const targets = deliveryTargets({ peer, connected: false, announced: [], viaOurRelays: [viaB], viaNamedRelays: [viaA] });
		expect(labels(targets)).toEqual([`our relay ${relayB.slice(-6)}`, `the relay she named ${relayA.slice(-6)}`, 'peer id']);
		expect(targets[1].target).toBe(viaA);
	});

	it('names the relay she named once, when we are connected to it or she announces it', () => {
		expect(labels(deliveryTargets({ peer, connected: false, announced: [], viaOurRelays: [viaA], viaNamedRelays: [viaA] }))).toEqual([`our relay ${relayA.slice(-6)}`, 'peer id']);
		expect(labels(deliveryTargets({ peer, connected: false, announced: [viaA], viaOurRelays: [], viaNamedRelays: [viaA] }))).toEqual([`her relay ${relayA.slice(-6)}`, 'peer id']);
	});

	it('still has her peer id without any relay', () => {
		expect(labels(deliveryTargets({ peer, connected: false, announced: [], viaOurRelays: [] }))).toEqual(['peer id']);
	});
});

describe('circuitsThrough', () => {
	it('goes through each address of the relays she named, and leaves out what is no address', () => {
		const named = [`/ip4/127.0.0.1/tcp/29302/ws/p2p/${relayA}`, 'not an address', `/ip4/127.0.0.1/tcp/29306/ws/p2p/${relayB}`];
		expect(circuitsThrough(named, alice).map(String)).toEqual([viaA.toString(), viaB.toString()]);
		expect(circuitsThrough(undefined, alice)).toEqual([]);
	});
});

describe('circuitAddresses', () => {
	const connection = (remotePeer, remoteAddr) => ({ remotePeer: peerIdFromString(remotePeer), remoteAddr: multiaddr(remoteAddr) });

	it('goes through each relay we are connected to, once', () => {
		const connections = [
			connection(relayA, `/ip4/127.0.0.1/tcp/29302/ws/p2p/${relayA}`),
			connection(relayA, `/ip4/127.0.0.1/tcp/29302/ws`),
			connection(relayB, `/ip4/127.0.0.1/tcp/29306/ws`),
			connection(alice, `/ip4/127.0.0.1/tcp/1/ws`)
		];
		const addresses = circuitAddresses(connections, new Set([relayA, relayB]), alice).map(String);
		expect(addresses).toEqual([viaA.toString(), viaB.toString()]);
	});
});
