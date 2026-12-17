import { expect } from '@playwright/test';
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';

// A third relay beside the suite's two, with owners: src/relay.js with RELAY_OWNER_DIDS, which
// keeps the address books of its owners' circle only (#228, step 3; src/relay-circle.js). A
// spec starts it once it knows the owner's DID, and stops it when it is done
// (tests/RelayCircle.spec.js, tests/InvitationRelay.spec.js). Without owners it keeps every
// book, as the suite's relays do, and settings of the spec's own go with it: a relay that
// stays connected to the suite's first one (tests/PeerRelays.spec.js). The suite runs one spec
// at a time, so they share the ports.

const rootDir = process.cwd();
const ports = {
	http: process.env.E2E_CIRCLE_RELAY_HTTP_PORT || '29312',
	tcp: process.env.E2E_CIRCLE_RELAY_TCP_PORT || '29313',
	ws: process.env.E2E_CIRCLE_RELAY_WS_PORT || '29314',
	webrtc: process.env.E2E_CIRCLE_RELAY_WEBRTC_PORT || '29315'
};

/**
 * @param {string} name names the relay's data and its log under test-results/
 * @returns the relay, not started yet. datastore: where it keeps its data; circlePath: what it
 *   noted of the books (decontact-circle.json); reset(): empties data and log; start(owner, { env }):
 *   starts it for the DID(s), or for everybody without them, with `env` besides the suite's
 *   settings, and resolves with what its page prints of its addresses; stop(); log(): what it
 *   printed since the log was emptied; clearLog()
 */
export function circleRelay(name) {
	const datastore = path.join(rootDir, 'test-results', `e2e-${name}-datastore`);
	const logPath = path.join(rootDir, 'test-results', `${name}.log`);
	/** @type {import('node:child_process').ChildProcess | undefined} */
	let relay;

	async function start(owner, { env = {} } = {}) {
		relay = spawn('node', [path.join(rootDir, 'src', 'relay.js'), '--test'], {
			cwd: datastore,
			env: {
				...process.env,
				NODE_ENV: 'development',
				...(owner ? { RELAY_OWNER_DIDS: owner } : {}),
				RELAY_TCP_PORT: ports.tcp,
				RELAY_WS_PORT: ports.ws,
				RELAY_WEBRTC_PORT: ports.webrtc,
				METRICS_PORT: ports.http,
				DATASTORE_PATH: datastore,
				PUBSUB_TOPICS: 'todo._peer-discovery._p2p._pubsub',
				RELAY_LISTEN_IPV4: '127.0.0.1',
				RELAY_DISABLE_IPV6: 'true',
				RELAY_DISABLE_QUIC: 'true',
				RELAY_DISABLE_WEBRTC: 'true',
				RELAY_DISABLE_BOOTSTRAP: 'true',
				RELAY_DISABLE_DHT: 'true',
				RELAY_DISABLE_AUTONAT: 'true',
				disableAutoTLS: 'true',
				STRUCTURED_LOGS: 'false',
				ENABLE_GENERAL_LOGS: 'true',
				DEBUG_COLORS: 'false',
				ENABLE_SYNC_LOGS: 'true',
				...env
			},
			stdio: ['ignore', 'pipe', 'pipe']
		});
		for (const out of [relay.stdout, relay.stderr]) out?.on('data', (data) => writeFileSync(logPath, data, { flag: 'a' }));
		let printed = '';
		await expect
			.poll(
				async () => {
					printed = await fetch(`http://127.0.0.1:${ports.http}/multiaddrs`)
						.then((response) => response.text())
						.catch(() => '');
					return printed;
				},
				{ timeout: 60000, message: `the relay's addresses on port ${ports.http} (test-results/${name}.log)` }
			)
			.toContain('/ws/p2p/');
		return printed;
	}

	async function stop() {
		const stopped = relay;
		relay = undefined;
		if (!stopped || stopped.exitCode !== null) return;
		const gone = new Promise((resolve) => stopped.once('exit', resolve));
		stopped.kill('SIGTERM');
		await gone;
	}

	const clearLog = () => writeFileSync(logPath, '');
	return {
		datastore,
		circlePath: path.join(datastore, 'decontact-circle.json'),
		reset() {
			rmSync(datastore, { recursive: true, force: true });
			mkdirSync(datastore, { recursive: true });
			clearLog();
		},
		start,
		stop,
		log: () => readFileSync(logPath, 'utf8'),
		clearLog
	};
}
