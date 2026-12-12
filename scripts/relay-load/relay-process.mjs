/**
 * The relay the load test starts itself (scripts/relay-load.mjs): src/relay.js as a process of
 * its own, on this machine, with nothing but what the test hands it, and what the operating
 * system says of it: its memory, its processor time and the size of its data. A relay that
 * runs elsewhere is remote-relay.mjs's.
 */
import { exec, spawn } from 'node:child_process';
import { createWriteStream, mkdirSync, readFileSync, readdirSync, rmSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { addressOf, metricsUse } from './remote-relay.mjs';

const relayScript = path.join(
	path.dirname(fileURLToPath(import.meta.url)),
	'..',
	'..',
	'src',
	'relay.js'
);

/** the bytes under a directory */
export function sizeOf(directory) {
	let bytes = 0;
	let entries = [];
	try {
		entries = readdirSync(directory, { withFileTypes: true });
	} catch {
		return 0;
	}
	for (const entry of entries) {
		const file = path.join(directory, entry.name);
		if (entry.isDirectory()) bytes += sizeOf(file);
		else {
			try {
				bytes += statSync(file).size;
			} catch {
				// a file the relay just replaced
			}
		}
	}
	return bytes;
}

/** what Linux says of a process: its memory in bytes, the processor seconds it used, its open files */
export function processUse(pid) {
	const status = readFileSync(`/proc/${pid}/status`, 'utf8');
	const kb = (name) => Number(status.match(new RegExp(`^${name}:\\s+(\\d+) kB`, 'm'))?.[1] ?? 0);
	// fields 14 and 15 of /proc/<pid>/stat, after the name in brackets: user and system time in ticks of 1/100 s
	const stat = readFileSync(`/proc/${pid}/stat`, 'utf8');
	const fields = stat.slice(stat.lastIndexOf(')') + 2).split(' ');
	// its limit of open files as it runs: node lifts the soft limit to the hard one when it starts
	const limit = Number(
		readFileSync(`/proc/${pid}/limits`, 'utf8').match(/^Max open files\s+(\d+)/m)?.[1] ?? 0
	);
	return {
		memory: kb('VmRSS') * 1024,
		memoryPeak: kb('VmHWM') * 1024,
		cpuSeconds: (Number(fields[11]) + Number(fields[12])) / 100,
		openFiles: readdirSync(`/proc/${pid}/fd`).length,
		openFilesLimit: limit
	};
}

/** runs `command` in a shell: what it printed, trimmed */
export const runCommand = (command, timeout = 120_000) =>
	new Promise((resolve, reject) =>
		exec(command, { timeout }, (error, stdout, stderr) =>
			error ? reject(new Error(`"${command}" failed: ${String(stderr || error.message).trim().slice(0, 300)}`)) : resolve(stdout.trim())
		)
	);

/**
 * @param {{ directory: string, ports: { http: number, tcp: number, ws: number, webrtc: number }, env?: Record<string, string>, nodeOptions?: string[] }} options
 *   directory: where the relay keeps its data and its log (emptied first); env: more of the
 *   relay's settings, e.g. RELAY_OWNER_DIDS; nodeOptions: for node itself, e.g. --max-old-space-size;
 *   keep: start on the data of an earlier start (a restart) instead of emptying the directory;
 *   openFiles: the most files the relay may hold open (ulimit -n), to see what a small limit does
 */
export async function startRelayProcess({
	directory,
	ports,
	env = {},
	nodeOptions = [],
	keep = false,
	openFiles
}) {
	const datastore = path.join(directory, 'data');
	if (!keep) rmSync(directory, { recursive: true, force: true });
	mkdirSync(datastore, { recursive: true });
	const logPath = path.join(directory, 'relay.log');
	const log = createWriteStream(logPath, { flags: keep ? 'a' : 'w' });
	// with a limit of open files: through a shell that sets it, then becomes node
	const command = openFiles
		? [
				'sh',
				[
					'-c',
					`ulimit -n ${Number(openFiles)} && exec node "$@"`,
					'sh',
					...nodeOptions,
					relayScript,
					'--test'
				]
			]
		: ['node', [...nodeOptions, relayScript, '--test']];
	const child = spawn(command[0], command[1], {
		cwd: datastore,
		env: {
			...process.env,
			NODE_ENV: 'development',
			RELAY_TCP_PORT: String(ports.tcp),
			RELAY_WS_PORT: String(ports.ws),
			RELAY_WEBRTC_PORT: String(ports.webrtc),
			METRICS_PORT: String(ports.http),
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
			DEBUG_COLORS: 'false',
			...env
		},
		stdio: ['ignore', 'pipe', 'pipe']
	});
	child.stdout.pipe(log, { end: false });
	child.stderr.pipe(log, { end: false });
	let exited;
	child.once('exit', (code, signal) => (exited = { code, signal }));

	const http = `http://127.0.0.1:${ports.http}`;
	const found = await addressOf(http, {
		stopped: () => exited,
		onStopped: () => {
			throw new Error(`the relay stopped while starting (${JSON.stringify(exited)}), see ${logPath}`);
		}
	});
	if (!found) throw new Error(`the relay did not start within a minute, see ${logPath}`);
	// what Linux says of the process; elsewhere (a Mac) what the relay says of itself
	const linux = process.platform === 'linux';

	return {
		remote: false,
		address: found.address,
		http,
		version: found.version,
		startedAfterMs: found.afterMs,
		logPath,
		pid: child.pid,
		/** undefined while it runs */
		exited: () => exited,
		use: async () => ({ ...(linux ? processUse(child.pid) : await metricsUse(http)), disk: sizeOf(datastore) }),
		stop: async () => {
			if (exited) return;
			child.kill('SIGTERM');
			await new Promise((resolve) => {
				const timer = setTimeout(() => {
					child.kill('SIGKILL');
					resolve(undefined);
				}, 10_000);
				child.once('exit', () => {
					clearTimeout(timer);
					resolve(undefined);
				});
			});
		}
	};
}
