// Starts what the E2E tests need, the way simple-todo's suite does: a fresh local
// deContact relay (orbitdb-relay with deContact's access controller, src/relay.js),
// then a production build of the app pointed at that relay, served by vite preview.
// Playwright's webServer runs this and waits for the preview port.
//
// A second relay runs beside it, which the app is not told of: tests/TwoRelays.spec.js
// gives a browser one relay, the other, or both (p2p-operations.js testRelays). It may be
// stopped by a test (its pid is in test-results/e2e-relays.json) and comes back by itself,
// with the same peer id: its key stays in its datastore.
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import process from 'node:process';

const rootDir = process.cwd();
const previewPort = process.env.E2E_PREVIEW_PORT || '4431';
// Below 32768, outside the ports the OS hands out to outgoing connections (Linux:
// 32768-60999, macOS and Windows: 49152-65535). In that range any connection on the
// machine can be holding the relay's port at the moment it starts; orbitdb-relay then
// moves its HTTP server to a random port without a word, and nothing answers here.
const relayPorts = {
	http: process.env.E2E_RELAY_HTTP_PORT || '29300',
	tcp: process.env.E2E_RELAY_TCP_PORT || '29301',
	ws: process.env.E2E_RELAY_WS_PORT || '29302',
	webrtc: process.env.E2E_RELAY_WEBRTC_PORT || '29303'
};
const relay2Ports = {
	http: process.env.E2E_RELAY2_HTTP_PORT || '29304',
	tcp: process.env.E2E_RELAY2_TCP_PORT || '29305',
	ws: process.env.E2E_RELAY2_WS_PORT || '29306',
	webrtc: process.env.E2E_RELAY2_WEBRTC_PORT || '29307'
};
const relayStartTimeoutMs = 60_000;
// the topic Le Space's orbitdb-relays forward, as in production
const discoveryTopic = 'todo._peer-discovery._p2p._pubsub';
const relayDatastorePath = path.join(rootDir, 'test-results', 'e2e-relay-datastore');
const relayLogPath = path.join(rootDir, 'test-results', 'relay.log');
const relay2DatastorePath = path.join(rootDir, 'test-results', 'e2e-relay2-datastore');
const relay2LogPath = path.join(rootDir, 'test-results', 'relay2.log');
/** what the tests read of the relays: their WebSocket address and the second one's pid */
const relaysInfoPath = path.join(rootDir, 'test-results', 'e2e-relays.json');

let relayProcess = null;
let relay2Process = null;
let previewProcess = null;
let stopping = false;
const relaysInfo = {};

process.on('SIGINT', () => stop(0));
process.on('SIGTERM', () => stop(0));
process.on('exit', () => {
	killChild(previewProcess);
	killChild(relayProcess);
	killChild(relay2Process);
});

for (const [datastore, log] of [
	[relayDatastorePath, relayLogPath],
	[relay2DatastorePath, relay2LogPath]
]) {
	rmSync(datastore, { recursive: true, force: true });
	mkdirSync(datastore, { recursive: true });
	writeFileSync(log, '');
}
rmSync(relaysInfoPath, { force: true });

/** an orbitdb-relay on `ports`; cwd is its own directory: OrbitDB keeps its identities under ./orbitdb */
function spawnRelay(ports, datastore, logPath, portVariable) {
	const child = spawn('node', [path.join(rootDir, 'src', 'relay.js'), '--test'], {
		cwd: datastore,
		env: {
			...process.env,
			NODE_ENV: 'development',
			RELAY_TCP_PORT: ports.tcp,
			RELAY_WS_PORT: ports.ws,
			RELAY_WEBRTC_PORT: ports.webrtc,
			METRICS_PORT: ports.http,
			DATASTORE_PATH: datastore,
			PUBSUB_TOPICS: discoveryTopic,
			RELAY_LISTEN_IPV4: '127.0.0.1',
			RELAY_DISABLE_IPV6: 'true',
			RELAY_DISABLE_QUIC: 'true',
			RELAY_DISABLE_WEBRTC: 'true',
			RELAY_DISABLE_BOOTSTRAP: 'true',
			RELAY_DISABLE_DHT: 'true',
			RELAY_DISABLE_AUTONAT: 'true',
			disableAutoTLS: 'true',
			STRUCTURED_LOGS: 'false',
			// peer id, addresses, and whether the HTTP port was taken; plain text with timestamps
			ENABLE_GENERAL_LOGS: 'true',
			DEBUG_COLORS: 'false',
			ENABLE_SYNC_LOGS: 'true'
		},
		stdio: ['ignore', 'pipe', 'pipe']
	});
	for (const out of [child.stdout, child.stderr]) {
		out.on('data', (data) => {
			writeFileSync(logPath, data, { flag: 'a' });
			if (String(data).includes(`Metrics port ${ports.http} in use`)) {
				fail(
					`Port ${ports.http} is taken, so the relay serves HTTP on a random port. ` +
						`Choose another one with ${portVariable}.`
				);
			}
		});
	}
	return child;
}

/** the WebSocket address the relay on `ports` reports, or the run fails */
async function relayReady(ports, name) {
	const startedAt = Date.now();
	try {
		const address = await waitForRelayMultiaddr(ports);
		console.log(`E2E ${name} ready after ${Date.now() - startedAt} ms: ${address}`);
		return address;
	} catch (error) {
		fail(
			`The ${name} did not report a WebSocket address within ${relayStartTimeoutMs / 1000} s ` +
				`on http://127.0.0.1:${ports.http}/multiaddrs (${error.message}).`
		);
		await new Promise(() => {}); // fail() exits
	}
}

function writeRelaysInfo() {
	writeFileSync(relaysInfoPath, JSON.stringify(relaysInfo, null, 1));
}

/** the second relay: when it exits (a test stopped it), it starts again */
function startRelay2() {
	relay2Process = spawnRelay(relay2Ports, relay2DatastorePath, relay2LogPath, 'E2E_RELAY2_HTTP_PORT');
	relaysInfo.second = { ...relaysInfo.second, pid: relay2Process.pid };
	writeRelaysInfo();
	relay2Process.on('exit', (code, signal) => {
		if (stopping) return;
		writeFileSync(relay2LogPath, `\n--- exited (${signal ?? code}), starting again ---\n`, { flag: 'a' });
		setTimeout(() => {
			if (!stopping) startRelay2();
		}, 1000);
	});
}

relayProcess = spawnRelay(relayPorts, relayDatastorePath, relayLogPath, 'E2E_RELAY_HTTP_PORT');
relayProcess.on('exit', (code, signal) => {
	fail(`Relay exited (${signal ?? code}) before the tests ended.`, code || 1);
});
startRelay2();

const relayMultiaddr = await relayReady(relayPorts, 'relay');
relaysInfo.first = { address: relayMultiaddr };
relaysInfo.second = { ...relaysInfo.second, address: await relayReady(relay2Ports, 'second relay') };
writeRelaysInfo();

const env = {
	...process.env,
	VITE_SEED_NODES: relayMultiaddr,
	VITE_SEED_NODES_DEV: relayMultiaddr,
	VITE_P2P_PUPSUB: discoveryTopic,
	VITE_P2P_PUPSUB_DEV: discoveryTopic,
	// only the local relay: the tests must not depend on Aleph or reach real relays
	VITE_ALEPH_RELAY_DISCOVERY: 'false',
	// window.__decontactE2E (src/lib/network/e2e-hook.js), which a production build lacks
	VITE_E2E: 'true'
};
// Windows has no program named pnpm (it is pnpm.cmd, which Node starts only through a shell):
// there Vite's own script runs with this Node, which `pnpm exec vite` comes down to
const [vite, viteArgs] =
	process.platform === 'win32'
		? [process.execPath, [path.join(rootDir, 'node_modules', 'vite', 'bin', 'vite.js')]]
		: ['pnpm', ['exec', 'vite']];
await run(vite, [...viteArgs, 'build'], env);
previewProcess = spawn(
	vite,
	[...viteArgs, 'preview', '--host', '127.0.0.1', '--port', previewPort, '--strictPort'],
	{ cwd: rootDir, env, stdio: ['ignore', 'inherit', 'inherit'] }
);
previewProcess.on('exit', (code) => {
	if (!stopping) stop(code ?? 0);
});

async function waitForRelayMultiaddr(ports) {
	const deadline = Date.now() + relayStartTimeoutMs;
	let lastError;
	while (Date.now() < deadline && !stopping) {
		try {
			const payload = await getJson(`http://127.0.0.1:${ports.http}/multiaddrs`);
			const ws =
				payload?.byTransport?.websocket?.find((addr) => addr.includes('/ip4/127.0.0.1/')) ||
				payload?.best?.websocket;
			if (typeof ws === 'string' && ws.includes('/p2p/')) return ws;
		} catch (error) {
			lastError = error;
		}
		await new Promise((resolve) => setTimeout(resolve, 500));
	}
	throw new Error(String(lastError ?? 'no answer'));
}

// Ends the run with the reason and the relay's last log lines in the test output,
// so a failed CI run explains itself without downloading test-results/relay.log
function fail(message, code = 1) {
	if (stopping) return;
	let log = '';
	try {
		log = readFileSync(relayLogPath, 'utf8').trimEnd().split('\n').slice(-40).join('\n');
	} catch {
		// no log yet
	}
	console.error(
		`${message}\nLast lines of ${relayLogPath}:\n${log || '(empty: the relay printed nothing)'}`
	);
	stop(code);
}

function getJson(url) {
	return new Promise((resolve, reject) => {
		http
			.get(url, (res) => {
				let body = '';
				res.setEncoding('utf8');
				res.on('data', (chunk) => (body += chunk));
				res.on('end', () => {
					if (res.statusCode !== 200) return reject(new Error(`${url}: ${res.statusCode}`));
					try {
						resolve(JSON.parse(body));
					} catch (error) {
						reject(error);
					}
				});
			})
			.on('error', reject);
	});
}

function run(command, args, runEnv) {
	return new Promise((resolve, reject) => {
		const child = spawn(command, args, { cwd: rootDir, env: runEnv, stdio: ['ignore', 'inherit', 'inherit'] });
		child.on('exit', (code) => (code === 0 ? resolve() : reject(new Error(`${command} ${args.join(' ')}: ${code}`))));
		child.on('error', reject);
	});
}

function stop(code) {
	if (stopping) return;
	stopping = true;
	killChild(previewProcess);
	killChild(relayProcess);
	killChild(relay2Process);
	setTimeout(() => process.exit(code), 250);
}

function killChild(child) {
	if (!child?.pid || child.killed) return;
	try {
		child.kill('SIGTERM');
	} catch {
		// already gone
	}
}
