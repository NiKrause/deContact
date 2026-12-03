// The relay (src/relay.js, orbitdb-relay) asks a delegated routing endpoint over HTTP who
// has a block: Helia's withHTTP, https://delegated-ipfs.dev, which orbitdb-relay has no
// setting for. @helia/delegated-routing-v1-http-api-client 9.0.2 cancels the answer's body
// when the request is aborted (its timeout, the caller, a stopping node) while it still
// reads that body; cancelling a locked stream rejects, nobody took the rejection, and Node
// ended the relay ("Invalid state: ReadableStream is locked", in the middle of an E2E run).
// patches/@helia__delegated-routing-v1-http-api-client@9.0.2.patch takes it.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { CID } from 'multiformats/cid';

// Node's own modules and its process, past Vite, which polyfills them away (vite.config.js)
const node = globalThis.process;
const { realpathSync, readFileSync } = node.getBuiltinModule('node:fs');
const http = node.getBuiltinModule('node:http');
const path = node.getBuiltinModule('node:path');
const { pathToFileURL } = node.getBuiltinModule('node:url');

/**
 * The directory of `name` as `from` gets it: pnpm puts a package's own dependencies
 * beside it, in the node_modules directory it lies in.
 *
 * @param {string} from directory of the package that depends on `name`
 * @param {string} name
 */
const dependencyOf = (from, name) => {
	const real = realpathSync(from);
	const modules = real.slice(
		0,
		real.lastIndexOf(`${path.sep}node_modules${path.sep}`) + '/node_modules'.length
	);
	return realpathSync(path.join(modules, name));
};

// the copy the relay runs: orbitdb-relay -> @helia/http -> @helia/delegated-routing-client -> the client
const clientDirectory = [
	'@helia/http',
	'@helia/delegated-routing-client',
	'@helia/delegated-routing-v1-http-api-client'
].reduce(dependencyOf, path.resolve('node_modules', 'orbitdb-relay'));

const cid = CID.parse('bafkreifjjcie6lypi6ny7amxnfftagclbuxndqonfipmb64f2km2devei4');
const record = JSON.stringify({
	Schema: 'peer',
	ID: '12D3KooWQmMRcN42peG5wDCpEp4DyDfygxaArF3fN7CgzCra9sHf',
	Addrs: ['/ip4/127.0.0.1/tcp/4001']
});

/** an endpoint that sends one record of an ndjson answer and then keeps the answer open */
let server;
/** @type {any} */
let client;
/** @type {unknown[]} */
const unhandled = [];
const onUnhandled = (/** @type {unknown} */ reason) => unhandled.push(reason);

beforeAll(async () => {
	server = http.createServer((_request, response) => {
		response.writeHead(200, { 'Content-Type': 'application/x-ndjson' });
		response.write(`${record}\n`);
	});
	await new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(undefined)));

	const { delegatedRoutingV1HttpApiClient } = await import(
		/* @vite-ignore */ pathToFileURL(path.join(clientDirectory, 'dist', 'src', 'index.js')).href
	);
	const log = Object.assign(() => {}, { error: () => {}, trace: () => {} });
	client = delegatedRoutingV1HttpApiClient({ url: `http://127.0.0.1:${server.address().port}` })({
		logger: { forComponent: () => log }
	});
	await client.start();
	node.on('unhandledRejection', onUnhandled);
});

afterAll(async () => {
	node.off('unhandledRejection', onUnhandled);
	await client?.stop();
	server?.closeAllConnections();
	await new Promise((resolve) => server?.close(resolve));
});

describe('the delegated routing client of the relay', () => {
	it('is the version the patch is for', () => {
		const manifest = JSON.parse(readFileSync(path.join(clientDirectory, 'package.json'), 'utf8'));
		expect(manifest.version).toBe('9.0.2');
	});

	for (const method of ['getProviders', 'getPeers', 'getClosestPeers']) {
		it(`${method}: a request aborted while its answer still arrives leaves no unhandled rejection`, async () => {
			unhandled.length = 0;
			const controller = new AbortController();
			const records = [];

			try {
				for await (const peer of client[method](cid, { signal: controller.signal })) {
					records.push(peer);
					// the body is being read: this is where 9.0.2 cancelled a locked stream
					controller.abort();
				}
			} catch {
				// getProviders throws the abort; the other two log it and end
			}
			expect(records).toHaveLength(1);

			// Node reports a rejection nobody handled after the microtasks of the turn it happened in
			await new Promise((resolve) => setTimeout(resolve, 50));
			expect(unhandled).toEqual([]);
		});
	}
});
