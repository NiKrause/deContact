import { afterEach, describe, expect, it, vi } from 'vitest';
import { connectRelay, metricsUse } from './remote-relay.mjs';

// what a relay's HTTP page answers, as far as the load test reads it
const METRICS = `# HELP process_cpu_user_seconds_total Total user CPU time spent in seconds.
# TYPE process_cpu_user_seconds_total counter
process_cpu_user_seconds_total 12.5
process_cpu_system_seconds_total 2.25
# TYPE process_resident_memory_bytes gauge
process_resident_memory_bytes 425400000
process_open_fds 2412
process_max_fds 65536
nodejs_heap_size_used_bytes 1.2e+8
`;
const ADDRESS = '/ip4/203.0.113.50/tcp/12345/tls/sni/203-0-113-50.example.libp2p.direct/ws/p2p/12D3KooWExample';

/** a relay's page: `answers` by path, text or an object */
function page(answers) {
	const asked = [];
	vi.stubGlobal('fetch', async (url) => {
		const { pathname } = new URL(String(url));
		asked.push(pathname);
		const answer = answers[pathname];
		if (answer === undefined) return { ok: false, status: 404, text: async () => 'Not found', json: async () => ({}) };
		return { ok: true, status: 200, text: async () => String(answer), json: async () => answer };
	});
	return asked;
}

afterEach(() => vi.unstubAllGlobals());

describe("what a relay says of itself on /metrics", () => {
	it('gives its memory, its processor seconds and its open files', async () => {
		page({ '/metrics': METRICS });
		expect(await metricsUse('http://127.0.0.1:9090')).toEqual({ memory: 425400000, cpuSeconds: 14.75, openFiles: 2412, openFilesLimit: 65536 });
	});

	it('leaves the open files out where the relay does not count them (not Linux)', async () => {
		page({ '/metrics': METRICS.replace(/^process_(open|max)_fds .*\n/gm, '') });
		expect(await metricsUse('http://127.0.0.1:9090')).toMatchObject({ memory: 425400000, openFiles: undefined, openFilesLimit: undefined });
	});

	it('fails when the page has no metrics, or they say no memory', async () => {
		page({});
		await expect(metricsUse('http://127.0.0.1:9090')).rejects.toThrow('/metrics answered 404');
		page({ '/metrics': 'process_open_fds 12\n' });
		await expect(metricsUse('http://127.0.0.1:9090')).rejects.toThrow('does not say how much memory');
	});
});

describe('a relay that runs elsewhere', () => {
	it('is dialled at the WebSocket address its page names first, or at the one given', async () => {
		page({ '/multiaddrs': { version: '0.11.2', best: { websocket: ADDRESS } }, '/metrics': METRICS });
		const relay = await connectRelay({ http: 'http://127.0.0.1:9090/' });
		expect(relay).toMatchObject({ remote: true, address: ADDRESS, http: 'http://127.0.0.1:9090', version: '0.11.2' });
		expect((await connectRelay({ http: 'http://127.0.0.1:9090', address: '/dns4/relay.example.org/tcp/443/wss/p2p/12D3KooWExample' })).address).toBe(
			'/dns4/relay.example.org/tcp/443/wss/p2p/12D3KooWExample'
		);
	});

	it('says its disk only through a command, and restarts only through one', async () => {
		page({ '/multiaddrs': { best: { websocket: ADDRESS } }, '/metrics': METRICS });
		const plain = await connectRelay({ http: 'http://127.0.0.1:9090' });
		expect(await plain.use()).toMatchObject({ memory: 425400000, disk: undefined });
		expect(plain.restart).toBeUndefined();
		// nothing of it is the test's to stop
		await plain.stop();
		expect(plain.exited()).toBeUndefined();

		// what runs a command is handed in (relay-process.mjs runCommand): here it notes what it was asked
		const ran = [];
		const run = async (command) => {
			ran.push(command);
			if (command === 'disk') return '39845888\t/data';
			if (command === 'no-number') return 'nothing';
			if (command === 'restart') return '';
			throw new Error(`"${command}" failed`);
		};
		const withCommands = await connectRelay({ http: 'http://127.0.0.1:9090', diskCommand: 'disk', restartCommand: 'restart', run });
		expect(await withCommands.use()).toMatchObject({ memory: 425400000, disk: 39845888 });
		expect(typeof withCommands.restart).toBe('function');
		expect(ran).toEqual(['disk']);
		await expect((await connectRelay({ http: 'http://127.0.0.1:9090', diskCommand: 'no-number', run })).use()).rejects.toThrow('printed no number of bytes');
		await expect((await connectRelay({ http: 'http://127.0.0.1:9090', diskCommand: 'gone', run })).use()).rejects.toThrow('failed');
		// a command with nothing to run it is said at once
		await expect(connectRelay({ http: 'http://127.0.0.1:9090', diskCommand: 'disk' })).rejects.toThrow('needs something to run it');
	});

	it('is not there when its page names no WebSocket address', async () => {
		page({ '/multiaddrs': { best: {} } });
		await expect(connectRelay({ http: 'http://127.0.0.1:9090', wait: 300 })).rejects.toThrow('no relay answers at http://127.0.0.1:9090/multiaddrs');
	});
});
