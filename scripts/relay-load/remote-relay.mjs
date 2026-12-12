/**
 * A relay that runs elsewhere, on a server, as its operator started it (scripts/relay-load.mjs
 * --relay; docs/relays.md, "On a server"). The test reaches its HTTP page, and reads its
 * memory, processor time and open files from the page's /metrics. The size of its data and a
 * restart need a command each, since only the server can say or do that.
 *
 * No built-ins of Node here: what runs a command is handed in (remote-relay.spec.js).
 */

/**
 * What a relay says of itself on the /metrics of its HTTP page (prom-client's default
 * metrics): its memory in bytes, the processor seconds it used, and, on Linux, its open
 * files and their limit.
 *
 * @param {string} http the relay's HTTP page, e.g. http://127.0.0.1:9090
 */
export async function metricsUse(http) {
	const response = await fetch(`${http}/metrics`);
	if (!response.ok) throw new Error(`${http}/metrics answered ${response.status}`);
	const text = await response.text();
	const value = (name) => {
		const found = text.match(new RegExp(`^${name}(?:\\{[^}]*\\})? ([0-9.eE+-]+)$`, 'm'));
		return found ? Number(found[1]) : undefined;
	};
	const memory = value('process_resident_memory_bytes');
	if (memory === undefined) throw new Error(`${http}/metrics does not say how much memory the relay uses`);
	return {
		memory,
		cpuSeconds: (value('process_cpu_user_seconds_total') ?? 0) + (value('process_cpu_system_seconds_total') ?? 0),
		openFiles: value('process_open_fds'),
		openFilesLimit: value('process_max_fds')
	};
}

/** the WebSocket address a relay's HTTP page names first, once it names one */
export async function addressOf(http, { timeout = 60_000, stopped = () => undefined, onStopped = () => {} } = {}) {
	const started = Date.now();
	for (;;) {
		if (stopped()) onStopped();
		const printed = await fetch(`${http}/multiaddrs`)
			.then((response) => response.json())
			.catch(() => undefined);
		const address = printed?.best?.websocket ?? undefined;
		if (address) return { address, version: printed.version, afterMs: Date.now() - started };
		if (Date.now() - started > timeout) return undefined;
		await new Promise((resolve) => setTimeout(resolve, 250));
	}
}

/**
 * A relay that runs elsewhere, as its operator started it (docs/relays.md, "On a server").
 *
 * @param {{ http: string, address?: string, diskCommand?: string, restartCommand?: string, run?: (command: string, timeout?: number) => Promise<string>, wait?: number }} options
 *   http: its HTTP page as this machine reaches it, e.g. through an SSH tunnel; address: the
 *   address the scripted people dial, when it is not the WebSocket address the page names first;
 *   diskCommand: a shell command that prints the bytes of the relay's data, e.g. over SSH;
 *   restartCommand: a shell command that restarts the relay; run: what runs the two
 *   (relay-process.mjs runCommand); wait: how long its page may take to name an address, in ms
 */
export async function connectRelay({ http, address, diskCommand, restartCommand, run, wait = 15_000 }) {
	if ((diskCommand || restartCommand) && !run) throw new Error('a command needs something to run it');
	const page = http.replace(/\/+$/, '');
	const found = await addressOf(page, { timeout: wait });
	if (!found) throw new Error(`no relay answers at ${page}/multiaddrs with a WebSocket address`);
	const disk = async () => {
		if (!diskCommand) return undefined;
		const bytes = Number((await run(diskCommand)).match(/\d+/)?.[0]);
		if (!Number.isFinite(bytes)) throw new Error(`"${diskCommand}" printed no number of bytes`);
		return bytes;
	};
	return {
		remote: true,
		address: address || found.address,
		http: page,
		version: found.version,
		startedAfterMs: undefined,
		logPath: undefined,
		exited: () => undefined,
		use: async () => ({ ...(await metricsUse(page)), disk: await disk() }),
		stop: async () => {},
		/** restarts the relay with the operator's command: how long until it answered again, or undefined without a command */
		restart: restartCommand
			? async () => {
					const started = Date.now();
					await run(restartCommand, 300_000);
					// the page of the relay that was stopped may still answer for a moment
					await new Promise((resolve) => setTimeout(resolve, 2000));
					const again = await addressOf(page, { timeout: 180_000 });
					if (!again) throw new Error(`the relay did not answer again within three minutes of "${restartCommand}"`);
					return Date.now() - started;
				}
			: undefined
	};
}
