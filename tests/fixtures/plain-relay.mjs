// An orbitdb-relay as it comes, without deContact's access controller (src/relay.js registers
// it): it relays connections, but cannot open an address book. tests/OwnRelay.spec.js starts
// one to see that the app does not take it as a relay of the person's own.
import { startRelay } from 'orbitdb-relay';

process.env.RELAY_ATTEST_BRIDGE ??= 'off';

const relay = await startRelay({ testMode: true });

let stopping = false;
const stop = async () => {
	if (stopping) process.exit(1);
	stopping = true;
	await relay.stop().catch(() => {});
	process.exit(0);
};
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
