/**
 * A load test of one relay (#234, step 2): how much memory, disk and processor time
 * src/relay.js needs for a number of people, and how long a changed card takes to arrive.
 *
 *   node scripts/relay-load.mjs --people 300 --contacts 20 --online 25,50,100
 *
 * It starts a relay of its own on this machine and scripted people (relay-load/person.mjs),
 * who do what the app does: each has an address book, writes a card of their own and a
 * placeholder per contact, and writes their card into every contact's book, sealed, with the
 * owner's invitation. The steps, each measured:
 *
 *   1. books      everybody opens their book for the first time, a few at a time
 *   2. exchange   everybody's card goes into their contacts' books, through the relay alone
 *   3. at rest    nobody connected: what the relay holds
 *   4. offline    a card changes while a contact's device is off; the device comes back
 *   5. restart    the relay stops and starts on its data; step 4 again
 *   6. online     apps that stay open, as many at once as --online says, in steps
 *
 * Who knows whom: people stand in a ring, each knows the --contacts nearest. What it prints
 * and writes to --out (results.json) is what docs/relays.md reports.
 *
 * The relay's limits per address are lifted (RELAY_WS_*_PER_IP, RELAY_HTTP_*_PER_IP): all the
 * scripted people come from this one machine. Everything else is the relay as it ships.
 *
 * With --relay the relay is one that runs elsewhere, on a server, as its operator started it
 * (docs/relays.md, "On a server"; relay/docker-compose.load-test.yml starts one for this):
 *
 *   node scripts/relay-load.mjs --people 300 --relay http://127.0.0.1:9090 \
 *     --relay-disk-command "ssh server 'docker exec relay-relay-1 du -sb /data | cut -f1'" \
 *     --relay-restart-command "ssh server 'cd deContact/relay && docker compose restart relay'"
 *
 * --relay is the relay's HTTP page as this machine reaches it (through an SSH tunnel: the
 * guide's relay shows it to its own server only). Its memory, processor time and open files
 * come from the page's /metrics. Without --relay-disk-command the size of its data is not
 * measured, without --relay-restart-command step 5 is left out. The scripted people dial the
 * WebSocket address the page names first, or --relay-address.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { monitorEventLoopDelay } from 'node:perf_hooks';
import { parseArgs } from 'node:util';
import { contactKey, createInvitation } from '@le-space/orbitdb-access-controller-decontact';
import { lateSaid, lateSummary } from './relay-load/late.mjs';
import { newIdentity, startPerson } from './relay-load/person.mjs';
import { runCommand, startRelayProcess } from './relay-load/relay-process.mjs';
import { connectRelay } from './relay-load/remote-relay.mjs';

const { values: options } = parseArgs({
	options: {
		people: { type: 'string', default: '100' },
		contacts: { type: 'string', default: '20' },
		'at-once': { type: 'string', default: '10' },
		photos: { type: 'string', default: '0' },
		samples: { type: 'string', default: '10' },
		online: { type: 'string', default: '' },
		hold: { type: 'string', default: '60' },
		port: { type: 'string', default: '29330' },
		// a relay that runs elsewhere: its HTTP page, and what only its server can say or do
		relay: { type: 'string', default: '' },
		'relay-address': { type: 'string', default: '' },
		'relay-disk-command': { type: 'string', default: '' },
		'relay-restart-command': { type: 'string', default: '' },
		'relay-memory': { type: 'string', default: '' },
		// the most files the relay may hold open (ulimit -n); without it, what this machine allows
		'relay-open-files': { type: 'string', default: '' },
		// gossipsub in the scripted apps does not score peers down for sharing an IP address
		'one-address-ok': { type: 'boolean', default: false },
		out: { type: 'string', default: path.join(os.tmpdir(), 'decontact-relay-load') }
	}
});
const PEOPLE = Number(options.people);
const CONTACTS = Number(options.contacts);
const AT_ONCE = Number(options['at-once']);
const PHOTO_SHARE = Number(options.photos);
const SAMPLES = Number(options.samples);
const ONLINE = options.online
	.split(',')
	.map(Number)
	.filter((count) => count > 0);
const HOLD_MS = Number(options.hold) * 1000;
const PORT = Number(options.port);
const OUT = path.resolve(options.out);
if (!(PEOPLE > CONTACTS) || CONTACTS % 2 !== 0)
	throw new Error('--people has to be more than --contacts, and --contacts even');

// one failed dial among thousands must not end the run: it is counted where it matters
const stray = new Map();
for (const event of ['unhandledRejection', 'uncaughtException']) {
	process.on(event, (error) => {
		const what = String(error?.message ?? error?.name ?? error?.type ?? error).slice(0, 80);
		stray.set(what, (stray.get(what) ?? 0) + 1);
	});
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const mb = (bytes) => Math.round(bytes / 1e5) / 10;
const seconds = (ms) => Math.round(ms / 100) / 10;

/** waits until `check` returns something, at most `timeout` ms: its value, or undefined */
async function until(check, timeout, every = 50) {
	const end = Date.now() + timeout;
	for (;;) {
		const value = await Promise.resolve()
			.then(check)
			.catch(() => undefined);
		if (value) return value;
		if (Date.now() >= end) return undefined;
		await sleep(every);
	}
}

/** `work` for every item, `limit` at a time */
async function pool(items, limit, work) {
	let next = 0;
	await Promise.all(
		Array.from({ length: Math.min(limit, items.length) }, async () => {
			while (next < items.length) {
				const index = next++;
				await work(items[index], index);
			}
		})
	);
}

function spread(values) {
	const sorted = values.filter((value) => typeof value === 'number').sort((a, b) => a - b);
	if (sorted.length === 0) return { count: 0 };
	const at = (share) => sorted[Math.min(sorted.length - 1, Math.floor(share * sorted.length))];
	return { count: sorted.length, median: at(0.5), p95: at(0.95), max: sorted[sorted.length - 1] };
}
const inSeconds = (stats) =>
	stats.count
		? `median ${seconds(stats.median)} s, 95 % within ${seconds(stats.p95)} s, longest ${seconds(stats.max)} s (${stats.count})`
		: 'none';

// --- the people -----------------------------------------------------------------------------

/** a photo as the app keeps it: a data URL of about 30 KB (docs/how-it-works.md, "The photo") */
const photo = () =>
	`data:image/webp;base64,${Buffer.from(crypto.getRandomValues(new Uint8Array(22_000))).toString('base64')}`;

const cardOf = (index, version = 1) => ({
	firstName: `Person ${index}`,
	lastName: `Loadtest`,
	organization: 'Relay load test',
	phones: [{ label: 'mobile', value: `+49 170 ${String(index).padStart(7, '0')}` }],
	emails: [{ label: 'private', value: `person${index}@example.org` }],
	addresses: [
		{
			label: 'home',
			street: `Teststraße ${version}`,
			postalCode: '12345',
			city: 'Teststadt',
			countryRegion: 'Germany'
		}
	],
	updatedAt: new Date().toISOString(),
	...(index < PEOPLE * PHOTO_SHARE ? { photo: photo() } : {})
});

/** who a person knows: the CONTACTS nearest in the ring */
const contactsOf = (index) => {
	const others = [];
	for (let step = 1; step <= CONTACTS / 2; step++)
		others.push((index + step) % PEOPLE, (index - step + PEOPLE) % PEOPLE);
	return others;
};

// --- the run --------------------------------------------------------------------------------

mkdirSync(OUT, { recursive: true });
const relayOptions = {
	directory: path.join(OUT, 'relay'),
	ports: { http: PORT, tcp: PORT + 1, ws: PORT + 2, webrtc: PORT + 3 },
	env: {
		RELAY_WS_NEW_PER_SECOND_PER_IP: '100000',
		RELAY_WS_MAX_OPEN_PER_IP: '100000',
		RELAY_HTTP_REQUESTS_PER_10S_PER_IP: '1000000',
		RELAY_HTTP_MAX_OPEN_PER_IP: '10000'
	},
	nodeOptions: options['relay-memory'] ? [`--max-old-space-size=${options['relay-memory']}`] : [],
	openFiles: options['relay-open-files'] ? Number(options['relay-open-files']) : undefined
};
const REMOTE = options.relay !== '';
if (REMOTE && (options['relay-memory'] || options['relay-open-files']))
	throw new Error('--relay-memory and --relay-open-files are for a relay this test starts: set them where the relay runs');
let relay = REMOTE
	? await connectRelay({
			http: options.relay,
			address: options['relay-address'],
			diskCommand: options['relay-disk-command'],
			restartCommand: options['relay-restart-command'],
			run: runCommand
		})
	: await startRelayProcess(relayOptions);
const results = {
	settings: {
		// where the relay runs; node, cpus and memoryGb below are those of the machine with the scripted people
		relay: REMOTE ? options.relay : 'this machine',
		relayAddress: relay.address,
		relayVersion: relay.version,
		people: PEOPLE,
		contacts: CONTACTS,
		atOnce: AT_ONCE,
		photoShare: PHOTO_SHARE,
		oneAddressOk: options['one-address-ok'],
		node: process.version,
		cpus: os.cpus().length,
		cpu: os.cpus()[0]?.model,
		memoryGb: Math.round(os.totalmem() / 2 ** 30)
	},
	steps: {}
};
// the app's modules say what they do on the console; here only the test speaks
const print = console.log.bind(console);
console.log = () => {};
const say = (...words) => print(`[${new Date().toISOString().slice(11, 19)}]`, ...words);
/**
 * The test cannot go on: said, and the run ends. (An error thrown here would be counted as a
 * stray one above, and the run would wait for ever on the relay it started.)
 */
async function giveUp(why) {
	say(`giving up: ${why}`);
	await relay.stop().catch(() => {});
	process.exit(1);
}
/** the relay's use; diskMb is undefined for a relay elsewhere without --relay-disk-command */
const relayUse = async () => {
	const use = await relay.use().catch((error) => giveUp(`the relay's use cannot be read: ${error?.message}`));
	return {
		memoryMb: mb(use.memory),
		diskMb: use.disk === undefined ? undefined : mb(use.disk),
		cpuSeconds: use.cpuSeconds,
		openFiles: use.openFiles,
		openFilesLimit: use.openFilesLimit
	};
};
const diskSaid = (megabytes) => (megabytes === undefined ? 'disk not measured' : `${megabytes} MB on disk`);
const stats = () =>
	fetch(`${relay.http}/pinning/stats`)
		.then((response) => response.json())
		.catch(() => undefined);

/** whether the relay holds the entry `hash` as the newest of its key in the book */
const relayHas = (address, hash, timeout = 60_000) =>
	until(
		async () => {
			const response = await fetch(`${relay.http}/pinning/has-entry`, {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ dbAddress: address, entryHash: hash })
			});
			return (await response.json()).hasEntry === true;
		},
		timeout,
		100
	);

/** nothing waiting in the relay's queue, twice in a row */
async function settled(timeout = 300_000) {
	let quiet = 0;
	return until(
		async () => {
			const queue = (await stats())?.syncQueue;
			quiet = queue && queue.waiting === 0 && queue.active === 0 ? quiet + 1 : 0;
			return quiet >= 2;
		},
		timeout,
		1000
	);
}

const base = await relayUse();
if (REMOTE) {
	const held = (await stats())?.totalPinned;
	say(`relay ${relay.version ?? ''} at ${relay.http}, dialled at ${relay.address}: ${base.memoryMb} MB of memory, ${diskSaid(base.diskMb)}, before anybody came`);
	// the numbers per book are above what the relay held when the test began
	if (held > 0) say(`  it holds ${held} address books already: start it on empty data for numbers that compare`);
	if (held === undefined) say('  its /pinning/stats does not answer: the test cannot see what the relay holds');
	results.steps.empty = { ...base, heldBefore: held };
} else {
	say(
		`relay started after ${seconds(relay.startedAfterMs)} s: ${base.memoryMb} MB of memory, ${diskSaid(base.diskMb)}, before anybody came`
	);
	results.steps.empty = { ...base, startedAfterSeconds: seconds(relay.startedAfterMs) };
}

const identities = await Promise.all(Array.from({ length: PEOPLE }, () => newIdentity()));
const dids = identities.map((identity) => identity.signer.did);
const addresses = new Array(PEOPLE);
const visit = (index, more) =>
	startPerson(identities[index], relay.address, path.join(OUT, 'people', String(index)), {
		oneAddressOk: options['one-address-ok'],
		...more
	});

// 1. books ------------------------------------------------------------------------------------
{
	const started = Date.now();
	const cpuBefore = (await relayUse()).cpuSeconds;
	const took = [];
	const series = [];
	let failed = 0;
	let pushed = 0;
	let done = 0;
	await pool(identities, AT_ONCE, async (_, index) => {
		let person;
		try {
			// an app that comes online with its book: the card and the placeholders are there
			// before the relay first looks. (A relay that first sees a book empty is another
			// matter, see docs/relays.md.)
			person = await visit(index, { connect: false });
			addresses[index] = person.address;
			await person.writeOwnCard(cardOf(index));
			let last;
			for (const other of contactsOf(index)) last = await person.writePlaceholder(dids[other]);
			const from = Date.now();
			await person.comeBack();
			if (!(await relayHas(person.address, last, 30_000))) {
				// as the app does when a code is shown: our heads sent, until the relay holds them all
				pushed++;
				if (!(await person.handToRelay()) || !(await relayHas(person.address, last, 10_000)))
					throw new Error('the relay did not take the book');
			}
			took.push(Date.now() - from);
		} catch (error) {
			failed++;
			if (failed <= 3) say(`  book ${index} failed: ${error?.message}`);
		} finally {
			await person?.stop();
		}
		if (++done % Math.max(10, Math.round(PEOPLE / 10)) === 0) {
			series.push({ books: done, ...(await relayUse()) });
			say(`  ${done} books: relay ${series.at(-1).memoryMb} MB`);
		}
	});
	const use = await relayUse();
	results.steps.books = {
		seconds: seconds(Date.now() - started),
		perSecond: Math.round((PEOPLE / (Date.now() - started)) * 10000) / 10,
		failed,
		pushed,
		took: spread(took),
		cpuSeconds: use.cpuSeconds - cpuBefore,
		series,
		...use
	};
	say(
		`1. books: ${PEOPLE} in ${results.steps.books.seconds} s (${AT_ONCE} at a time), ${failed} failed, ${pushed} only after the heads were sent; a new book on the relay: ${inSeconds(spread(took))}`
	);
}

// 2. exchange ---------------------------------------------------------------------------------
/** `writer`'s card into the book of `owner`, as an app does it; resolves with the times and the entry */
async function writeCardInto(person, writerIndex, ownerIndex, version) {
	const from = Date.now();
	const theirs = await person.open(addresses[ownerIndex]);
	try {
		// the card has to come after what the book holds for us, or it is never shown: the app
		// takes what the relay holds first (relay-heads.js catchUp), and waits for its placeholder
		await person.catchUp(theirs).catch(() => {});
		if (!(await until(async () => await theirs.get(contactKey(dids[writerIndex])), 30_000)))
			throw new Error('their book did not arrive within 30 s');
		const synced = Date.now();
		const invitation = await personInvitation(ownerIndex, writerIndex);
		const hash = await person.writeCardInto(theirs, cardOf(writerIndex, version), invitation);
		// the relay holds the book open and hears of the card by itself; where it does not, the heads are sent
		let pushed = false;
		if (!(await relayHas(addresses[ownerIndex], hash, 15_000))) {
			pushed = true;
			await person.handToRelay(theirs, { tries: 3 });
			if (!(await relayHas(addresses[ownerIndex], hash, 30_000)))
				throw new Error('the relay did not take the card');
		}
		return { hash, pushed, syncMs: synced - from, relayMs: Date.now() - synced };
	} finally {
		await theirs.close().catch(() => {});
	}
}
const personInvitation = (ownerIndex, inviteeIndex) =>
	createInvitation(identities[ownerIndex].signer, dids[ownerIndex], dids[inviteeIndex]);
{
	const started = Date.now();
	const cpuBefore = (await relayUse()).cpuSeconds;
	const sync = [];
	const taken = [];
	// the cards that did not reach the relay by themselves: whose, and into whose book
	const late = [];
	let failed = 0;
	let pushed = 0;
	let done = 0;
	await pool(identities, AT_ONCE, async (_, index) => {
		let person;
		try {
			person = await visit(index);
			await pool(contactsOf(index), 4, async (other) => {
				try {
					const { syncMs, relayMs, pushed: sent } = await writeCardInto(person, index, other, 1);
					if (sent) {
						pushed++;
						late.push({ writer: index, book: other, how: 'heads sent' });
					}
					sync.push(syncMs);
					taken.push(relayMs);
				} catch (error) {
					failed++;
					late.push({ writer: index, book: other, how: 'failed', why: error?.message });
					if (failed <= 3)
						say(`  card of ${index} into the book of ${other} failed: ${error?.message}`);
				}
			});
		} catch (error) {
			failed += CONTACTS;
			if (failed <= 3 * CONTACTS) say(`  visit of ${index} failed: ${error?.message}`);
		} finally {
			await person?.stop();
		}
		if (++done % Math.max(10, Math.round(PEOPLE / 10)) === 0)
			say(`  ${done} people's cards written: relay ${(await relayUse()).memoryMb} MB`);
	});
	const use = await relayUse();
	const cards = PEOPLE * CONTACTS;
	results.steps.exchange = {
		seconds: seconds(Date.now() - started),
		cards,
		perSecond: Math.round((cards / (Date.now() - started)) * 10000) / 10,
		failed,
		pushed,
		open: spread(sync),
		taken: spread(taken),
		cpuSeconds: use.cpuSeconds - cpuBefore,
		late: lateSummary(late),
		...use
	};
	say(
		`2. exchange: ${cards} cards in ${results.steps.exchange.seconds} s, ${failed} failed, ${pushed} reached the relay only after the heads were sent`
	);
	for (const line of lateSaid(results.steps.exchange.late)) say(`   ${line}`);
	say(`   a contact's book opened and read from the relay: ${inSeconds(spread(sync))}`);
	say(`   a written card on the relay: ${inSeconds(spread(taken))}`);
}

// 3. at rest ----------------------------------------------------------------------------------
async function atRest(name, label) {
	await settled();
	await sleep(5000);
	const use = await relayUse();
	const held = await stats();
	results.steps[name] = {
		...use,
		databases: held?.totalPinned,
		failedSyncs: held?.failedSyncs,
		perBookKb: Math.round(((use.memoryMb - base.memoryMb) * 1000) / PEOPLE),
		diskPerBookKb: use.diskMb === undefined ? undefined : Math.round(((use.diskMb - base.diskMb) * 1000) / PEOPLE)
	};
	const disk = use.diskMb === undefined ? diskSaid(undefined) : `${diskSaid(use.diskMb)} (${results.steps[name].diskPerBookKb} KB a book)`;
	// a relay elsewhere says its open files only where it runs on Linux
	const files = use.openFiles === undefined ? 'open files not said' : `${use.openFiles} open files of ${use.openFilesLimit} allowed`;
	say(
		`${label}: ${use.memoryMb} MB of memory (${results.steps[name].perBookKb} KB a book above the empty relay), ${disk}, ${files}; the relay counts ${held?.totalPinned} books, ${held?.failedSyncs} failed syncs`
	);
}
await atRest('atRest', '3. at rest');

// 4. offline ----------------------------------------------------------------------------------
/** a card changes while a contact's device is off; how long until the device has it after coming back */
async function offline(name, label, version) {
	const onRelay = [];
	const back = [];
	let failed = 0;
	const step = Math.max(1, Math.floor(PEOPLE / SAMPLES));
	for (let sample = 0; sample < SAMPLES; sample++) {
		const reader = (sample * step) % PEOPLE;
		const writer = contactsOf(reader)[0];
		let device;
		let other;
		try {
			device = await visit(reader);
			if (!(await until(async () => (await device.book.all()).length >= CONTACTS + 1, 60_000)))
				throw new Error('the device did not get its own book within a minute');
			await device.leave();
			other = await visit(writer);
			const { hash, relayMs } = await writeCardInto(other, writer, reader, version);
			await other.stop();
			other = undefined;
			onRelay.push(relayMs);
			const from = Date.now();
			await device.comeBack();
			if (
				!(await until(
					async () => (await device.book.get(contactKey(dids[writer])))?.hash === hash,
					120_000
				))
			)
				throw new Error('the changed card did not arrive within two minutes');
			back.push(Date.now() - from);
		} catch (error) {
			failed++;
			say(`  sample ${sample} failed: ${error?.message}`);
		} finally {
			await other?.stop();
			await device?.stop();
		}
	}
	results.steps[name] = { samples: SAMPLES, failed, onRelay: spread(onRelay), back: spread(back) };
	say(`${label}: a changed card on the relay: ${inSeconds(spread(onRelay))}`);
	say(
		`   on the device after it came back: ${inSeconds(spread(back))}; ${failed} of ${SAMPLES} failed`
	);
}
await offline('offline', '4. offline', 2);

// 5. restart ----------------------------------------------------------------------------------
if (REMOTE && !relay.restart) {
	say('5. restart: left out, the test cannot restart a relay elsewhere without --relay-restart-command');
} else {
	let startedAfterMs;
	if (REMOTE) {
		startedAfterMs = await relay.restart().catch((error) => giveUp(error?.message));
	} else {
		await relay.stop();
		relay = await startRelayProcess({ ...relayOptions, keep: true });
		startedAfterMs = relay.startedAfterMs;
	}
	await sleep(5000);
	const use = await relayUse();
	results.steps.restart = { startedAfterSeconds: seconds(startedAfterMs), ...use };
	say(
		`5. restart: up again after ${results.steps.restart.startedAfterSeconds} s with ${use.memoryMb} MB of memory, before anybody came back`
	);
	await offline('offlineAfterRestart', '   offline, after the restart', 3);
	results.steps.afterRestartVisits = await relayUse();
}

// 6. online -----------------------------------------------------------------------------------
if (ONLINE.length > 0) {
	results.steps.online = [];
	const online = [];
	const lag = monitorEventLoopDelay({ resolution: 20 });
	for (const count of ONLINE.filter((count) => count <= PEOPLE)) {
		let failedStarts = 0;
		const arriving = Array.from(
			{ length: count - online.length },
			(_, offset) => online.length + offset
		);
		const started = Date.now();
		await pool(arriving, 5, async (index) => {
			try {
				online[index] = await visit(index, { online: true });
			} catch (error) {
				failedStarts++;
				if (failedStarts <= 3) say(`  app ${index} did not start: ${error?.message}`);
			}
		});
		const startSeconds = seconds(Date.now() - started);
		const cpuBefore = (await relayUse()).cpuSeconds;
		lag.reset();
		lag.enable();
		const holdFrom = Date.now();
		// while they are all open: a card changes, how long until the open app of its contact shows it
		const live = [];
		const parts = [];
		let liveFailed = 0;
		const apps = online.filter(Boolean);
		const probes = Math.min(SAMPLES, apps.length);
		for (let probe = 0; probe < probes; probe++) {
			await sleep(Math.max(0, HOLD_MS / probes - 2000));
			const reader = Math.floor((probe * count) / probes);
			const writer = contactsOf(reader).find((other) => other < count && online[other]);
			if (writer === undefined || !online[reader]) continue;
			let step = 'writing';
			try {
				const from = Date.now();
				const { hash, syncMs, relayMs } = await writeCardInto(
					online[writer],
					writer,
					reader,
					10 + count + probe
				);
				step = `arriving (their book read after ${syncMs} ms, the card on the relay ${relayMs} ms later)`;
				if (
					!(await until(
						async () => (await online[reader].book.get(contactKey(dids[writer])))?.hash === hash,
						60_000
					))
				)
					throw new Error('not within a minute');
				live.push(Date.now() - from);
				parts.push({ readMs: syncMs, relayMs, arriveMs: Date.now() - from - syncMs - relayMs });
			} catch (error) {
				liveFailed++;
				const app = online[reader];
				if (liveFailed <= 3)
					say(
						`  live change ${probe} (${writer} into the book of ${reader}) failed while ${step}: ${error?.message}; the reader is connected to ${app.helia.libp2p.getPeers().length} peers, to the relay: ${app.connected()}`
					);
			}
		}
		await sleep(Math.max(0, HOLD_MS - (Date.now() - holdFrom)));
		lag.disable();
		const use = await relayUse();
		const held = (Date.now() - holdFrom) / 1000;
		const health = await fetch(`${relay.http}/health`)
			.then((response) => response.json())
			.catch(() => undefined);
		const peers = apps.map((app) => app.helia.libp2p.getPeers().length);
		const row = {
			apps: apps.length,
			failedStarts,
			startSeconds,
			...use,
			relayCpuPercent: Math.round(((use.cpuSeconds - cpuBefore) / held) * 100),
			relayConnections: health?.connections?.active,
			withPlace: apps.filter((app) => app.reachable()).length,
			peersPerApp: Math.round(
				peers.reduce((sum, value) => sum + value, 0) / Math.max(1, peers.length)
			),
			live: spread(live),
			liveRead: spread(parts.map((part) => part.readMs)),
			liveOnRelay: spread(parts.map((part) => part.relayMs)),
			liveArrive: spread(parts.map((part) => part.arriveMs)),
			liveFailed,
			// when this is high the machine running the scripted apps is the limit, not the relay
			driverLagMs: Math.round(lag.percentile(99) / 1e6),
			driverMemoryMb: mb(process.memoryUsage().rss)
		};
		results.steps.online.push(row);
		say(
			`6. online, ${row.apps} apps: relay ${row.memoryMb} MB, ${row.relayCpuPercent} % of a core, ${row.relayConnections} connections; ${row.withPlace} apps have a place on the relay, each connected to ${row.peersPerApp} peers; a change live: ${inSeconds(row.live)}, ${liveFailed} failed; driver lag ${row.driverLagMs} ms`
		);
		writeFileSync(path.join(OUT, 'results.json'), JSON.stringify(results, null, '\t'));
	}
	await Promise.all(online.filter(Boolean).map((app) => app.stop()));
}

results.stray = Object.fromEntries(stray);
results.relayExited = relay.exited() ?? null;
await relay.stop();
writeFileSync(path.join(OUT, 'results.json'), JSON.stringify(results, null, '\t'));
say(`written to ${path.join(OUT, 'results.json')}${relay.logPath ? `; the relay's log is ${relay.logPath}` : ''}`);
if (stray.size > 0) say('errors nobody waited for:', JSON.stringify(results.stray));
process.exit(0);
