/**
 * The mailboxes of `contacts` 0.3.0 (Le-Space/ucep-spec, extensions/contacts.md "Mailboxes";
 * #317): an app the person paired may leave cards for `add` on a relay while the address book
 * is closed, and the address book adds them when it opens.
 *
 * - One mailbox per grant, made at the grant's first `mailbox` call: an OrbitDB log anyone may
 *   append to (link-mailbox.js), opened by a name that says nothing of the person, and a mailbox
 *   key of 32 random bytes made for that grant. Pairing again gives a new grant, and with it a
 *   new mailbox; the old one is no longer read, nor is the one of a grant the person removed.
 * - A mail is sealed with HPKE (RFC 9180) in mode_psk: X-Wing, HKDF-SHA256, AES-256-GCM, the
 *   mailbox key as psk and the mailbox's address as psk_id. Only this address book opens it,
 *   only the app that holds the key makes one that opens, and a mail moved into another mailbox
 *   does not open there. X-Wing because a relay deletes nothing: what is sealed today has to
 *   stay sealed against a later quantum computer too.
 * - The X-Wing key pair comes from the identity's signer, as the key of the cards' refs does
 *   (contacts-cards.js refKeyOf): the same on every device of the address book, never stored.
 * - A mail is handled as an `add` of its grant, by the same code: the same checks, the same
 *   ids, the same hourly limit and the same mark. A card that is refused is dropped; a card over
 *   the limit waits in the mailbox until the limit allows it.
 * - Each entry is read once, and at most 500 an hour per mailbox: anyone who learns a
 *   mailbox's address, its relay too, can append entries that do not open.
 */
import { UcepError } from '@le-space/ucep';
import { base64url } from 'multiformats/bases/base64';
import { SCOPES } from './contacts-cards.js';

/** the start of every mailbox's name; the rest is random */
export const MAILBOX_PREFIX = 'ucep/contacts/mailbox/';
/** HPKE's `info` for a mail */
export const MAIL_INFO = 'ucep/contacts/mailbox/v1';
/** the largest entry that is read, as JSON */
export const MAIL_MAX_BYTES = 48 * 1024;
/** how many entries of one mailbox are looked at in an hour */
export const ENTRIES_PER_HOUR = 500;
/** how many relays a `mailbox` answer names, and how long each address may be */
export const MAX_RELAYS = 5;
export const MAX_RELAY_LENGTH = 300;
/** how many hashes of entries read are kept per mailbox; one read again is an `add` again, which knows its id */
const READ_KEPT = 5000;
const KEY_BYTES = 32;
const ENC_BYTES = 1120;
const HOUR = 60 * 60_000;

const utf8 = new TextEncoder();
const isRecord = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const encode = (bytes) => base64url.baseEncode(bytes);
/** the bytes of `view` alone, as hpke-js takes them */
const bufferOf = (view) => view.buffer.slice(view.byteOffset, view.byteOffset + view.byteLength);
/** @param {unknown} text @returns {Uint8Array | undefined} */
function decode(text) {
	if (typeof text !== 'string' || !/^[A-Za-z0-9_-]*$/.test(text)) return undefined;
	try {
		return base64url.baseDecode(text);
	} catch {
		return undefined;
	}
}

/** HPKE with X-Wing, loaded when a mailbox is first used: the address book starts without it */
let suiteOnce;
function suite() {
	suiteOnce ??= Promise.all([import('@hpke/core'), import('@hpke/hybridkem-x-wing')]).then(
		([core, xwing]) =>
			new core.CipherSuite({
				kem: new xwing.XWing(),
				kdf: new core.HkdfSha256(),
				aead: new core.Aes256Gcm()
			})
	);
	return suiteOnce;
}

/**
 * The X-Wing key pair that mails to this identity are sealed to, and its public key as a
 * `mailbox` answer gives it (`recipient`, 1216 bytes).
 *
 * @param {{ sign: (data: Uint8Array) => Promise<Uint8Array> }} signer a signer that signs the
 *   same bytes alike every time, as Ed25519 does
 * @returns {Promise<{ keyPair: CryptoKeyPair, recipient: string }>}
 */
export async function recipientOf(signer) {
	const signature = await signer.sign(utf8.encode('decontact/apps/mailbox-recipient/v1'));
	const ikm = new Uint8Array(await crypto.subtle.digest('SHA-256', signature));
	const hpke = await suite();
	const keyPair = await hpke.kem.deriveKeyPair(bufferOf(ikm));
	const publicKey = new Uint8Array(await hpke.kem.serializePublicKey(keyPair.publicKey));
	return { keyPair, recipient: encode(publicKey) };
}

/** a new mailbox's name and key: a prefix and 20 random characters, and 32 random bytes */
export function newMailbox() {
	const random = (length) => crypto.getRandomValues(new Uint8Array(length));
	return { name: MAILBOX_PREFIX + encode(random(15)), key: encode(random(KEY_BYTES)) };
}

/** HPKE's psk of a mailbox: its key, and its address as the psk's id */
function pskOf(key, address) {
	const bytes = decode(key);
	return bytes?.length === KEY_BYTES
		? { id: bufferOf(utf8.encode(address)), key: bufferOf(bytes) }
		: undefined;
}

/**
 * A mail, as an app leaves one: `argsJson` of `add` sealed to the address book.
 *
 * @param {{ recipient: string, key: string, address: string }} mailbox what `mailbox` answered
 * @param {{ id: string, card: Record<string, unknown> }} args
 * @returns {Promise<{ v: 1, enc: string, ct: string }>}
 */
export async function sealMail({ recipient, key, address }, args) {
	const hpke = await suite();
	const publicKey = decode(recipient);
	const psk = pskOf(key, address);
	if (!publicKey || !psk) throw new Error('not a mailbox');
	const sender = await hpke.createSenderContext({
		recipientPublicKey: await hpke.kem.deserializePublicKey(bufferOf(publicKey)),
		psk,
		info: bufferOf(utf8.encode(MAIL_INFO))
	});
	const ct = await sender.seal(bufferOf(utf8.encode(JSON.stringify(args))));
	return { v: 1, enc: encode(new Uint8Array(sender.enc)), ct: encode(new Uint8Array(ct)) };
}

/**
 * The arguments of `add` in an entry of a mailbox, if it is a mail that opens.
 *
 * @param {unknown} value the entry
 * @param {{ keyPair: CryptoKeyPair, key: string, address: string }} mailbox
 * @returns {Promise<{ ok: true, args: Record<string, unknown> } | { ok: false, why: string }>}
 */
export async function openMail(value, { keyPair, key, address }) {
	if (!isRecord(value) || value.v !== 1) return { ok: false, why: 'not a mail' };
	let size;
	try {
		size = utf8.encode(JSON.stringify(value)).length;
	} catch {
		return { ok: false, why: 'not a mail' };
	}
	if (size > MAIL_MAX_BYTES) return { ok: false, why: 'too large' };
	const enc = decode(value.enc);
	const ct = decode(value.ct);
	if (enc?.length !== ENC_BYTES || !ct) return { ok: false, why: 'not a mail' };
	const psk = pskOf(key, address);
	if (!psk) return { ok: false, why: 'not a mailbox' };
	let plain;
	try {
		const hpke = await suite();
		const recipient = await hpke.createRecipientContext({
			recipientKey: keyPair,
			enc: bufferOf(enc),
			psk,
			info: bufferOf(utf8.encode(MAIL_INFO))
		});
		plain = new TextDecoder('utf-8', { fatal: true }).decode(await recipient.open(bufferOf(ct)));
	} catch {
		return { ok: false, why: 'does not open' };
	}
	try {
		const args = JSON.parse(plain);
		return isRecord(args) ? { ok: true, args } : { ok: false, why: 'not arguments' };
	} catch {
		return { ok: false, why: 'not arguments' };
	}
}

/**
 * The relays a `mailbox` answer names, from this device's addresses through a relay
 * (`<relay>/p2p/<id>/p2p-circuit/p2p/<us>`): each relay once, those a browser dials over a
 * secure WebSocket first, at most five.
 *
 * @param {string[]} addresses this device's multiaddrs
 */
export function relaysOf(addresses) {
	const relays = [];
	for (const address of addresses.map(String)) {
		const at = address.indexOf('/p2p-circuit');
		if (at === -1) continue;
		const relay = address.slice(0, at);
		if (!/\/p2p\/[^/]+$/.test(relay) || relay.length > MAX_RELAY_LENGTH) continue;
		if (!relays.includes(relay)) relays.push(relay);
	}
	const secure = (address) => /\/(wss|tls\/ws)(\/|$)/.test(address);
	return [...relays.filter(secure), ...relays.filter((relay) => !secure(relay))].slice(
		0,
		MAX_RELAYS
	);
}

const noMailbox = (why) =>
	new UcepError('UNAVAILABLE', `no mailbox: ${why}`, { data: { reason: 'no-mailbox' } });

/**
 * @typedef {{ grantId: string, peerId: string, name: string, address: string, key: string,
 *   at: number, read?: string[], since?: number, looked?: number, waitUntil?: number }} Kept
 *   since, looked: when this hour of reading began, and how many entries were looked at in it;
 *   waitUntil: when the hourly limit of `add` lets the next card in
 */

/**
 * The mailboxes of the grants of one identity: `answer` for the command `mailbox`, `read` to
 * add what waits in them.
 *
 * @param {{
 *   kept: import('./app-storage.js').KeyValue<Kept>,
 *   open: (name: string) => Promise<any>,
 *   relays: () => string[],
 *   recipient: () => Promise<{ keyPair: CryptoKeyPair, recipient: string }>,
 *   grants: () => Promise<any[]>,
 *   add: (args: Record<string, unknown>, grant: any) => Promise<unknown>,
 *   fresh?: (db: any) => Promise<unknown>,
 *   now?: () => number,
 *   later?: (run: () => void, ms: number) => () => void,
 *   log?: (text: string) => void
 * }} init kept: the mailboxes made, per grant; open: a mailbox's log, opened by its name
 *   (link-mailbox.js); relays: where this device is reachable through a relay now (relaysOf);
 *   grants: the grants now; add: `add` of a grant, as the command runs it; fresh: takes what a
 *   relay holds of a log before it is first read (relay-heads.js catchUp); later: a timer, which
 *   returns what cancels it
 */
export function createMailboxes({
	kept,
	open,
	relays,
	recipient,
	grants,
	add,
	fresh = async () => {},
	now = Date.now,
	later = (run, ms) => {
		const timer = setTimeout(run, ms);
		return () => clearTimeout(timer);
	},
	log = () => {}
}) {
	/** grantId -> its log, opened once @type {Map<string, Promise<any>>} */
	const logs = new Map();
	/** grantId -> the `mailbox` call that makes it */
	const making = new Map();
	let stopped = false;
	let reading = Promise.resolve();
	let again = false;
	let cancelTimer = () => {};

	/** a grant's log, opened once; whatever arrives in it is read */
	function logOf(record) {
		let opening = logs.get(record.grantId);
		if (!opening) {
			opening = open(record.name).then(async (db) => {
				// what a relay held before this device opened it: read once it is here
				await fresh(db).catch(() => {});
				return db;
			});
			logs.set(record.grantId, opening);
			opening.then(
				(db) => db.events?.on?.('update', () => void read()),
				() => logs.delete(record.grantId)
			);
		}
		return opening;
	}

	async function close(grantId) {
		const opening = logs.get(grantId);
		logs.delete(grantId);
		await opening?.then((db) => db.close?.()).catch(() => {});
	}

	const answerOf = async (record, at) => ({
		name: record.name,
		address: record.address,
		key: record.key,
		recipient: (await recipient()).recipient,
		relays: at
	});

	/** @param {any} grant @returns {Promise<Record<string, unknown>>} */
	async function answer(grant) {
		const at = relays();
		if (at.length === 0) throw noMailbox('this address book reaches no relay now');
		const record = await kept.get(grant.grantId);
		if (record) return answerOf(record, at);
		let made = making.get(grant.grantId);
		if (!made) {
			made = (async () => {
				const { name, key } = newMailbox();
				let db;
				try {
					db = await open(name);
				} catch (error) {
					throw noMailbox(`could not open it: ${error?.message}`);
				}
				const record = {
					grantId: grant.grantId,
					peerId: String(grant.consumerPeerId ?? ''),
					name,
					address: String(db.address),
					key,
					at: now()
				};
				await kept.set(grant.grantId, record);
				logs.set(grant.grantId, Promise.resolve(db));
				db.events?.on?.('update', () => void read());
				log(`made a mailbox for the app ${record.peerId}`);
				return record;
			})();
			making.set(grant.grantId, made);
			made.finally(() => making.delete(grant.grantId)).catch(() => {});
		}
		return answerOf(await made, at);
	}

	/** reads one mailbox, as far as its limits let it; what has to wait is read again later */
	async function readOne(record, grant, keyPair) {
		const at = now();
		if ((record.waitUntil ?? 0) > at) return later_(record.waitUntil);
		if (!(record.since > at - HOUR)) Object.assign(record, { since: at, looked: 0 });
		const db = await logOf(record);
		const read = new Set(record.read ?? []);
		const entries = [];
		for await (const entry of db.iterator()) entries.unshift(entry);
		let changed = false;
		try {
			for (const { hash, value } of entries) {
				if (stopped) break;
				if (read.has(hash)) continue;
				if ((record.looked ?? 0) >= ENTRIES_PER_HOUR) {
					later_(record.since + HOUR);
					break;
				}
				record.looked = (record.looked ?? 0) + 1;
				changed = true;
				const mail = await openMail(value, { keyPair, key: record.key, address: record.address });
				if (mail.ok) {
					try {
						await add(mail.args, grant);
						log(`a card waited in the mailbox of the app ${record.peerId}`);
					} catch (error) {
						const code = /** @type {any} */ (error)?.code;
						if (code === 'RATE_LIMITED') {
							// the card waits in the mailbox until the limit lets it in
							record.looked -= 1;
							record.waitUntil = at + Number(/** @type {any} */ (error).data?.retryAfterMs ?? HOUR);
							later_(record.waitUntil);
							break;
						}
						if (code !== 'INVALID_ARGUMENTS') throw error;
						log(`dropped a card from the mailbox of the app ${record.peerId}: ${error?.message}`);
					}
				}
				read.add(hash);
			}
		} finally {
			if (changed) {
				record.read = [...read].slice(-READ_KEPT);
				await kept.set(record.grantId, record);
			}
		}
	}

	/** another read once `at` is here; the earliest one asked for wins */
	let timerAt = Infinity;
	function later_(at) {
		if (stopped || at >= timerAt) return;
		cancelTimer();
		timerAt = at;
		cancelTimer = later(
			() => {
				timerAt = Infinity;
				void read();
			},
			Math.max(0, at - now())
		);
	}

	async function readNow() {
		const records = await kept.values();
		if (records.length === 0) return;
		const current = new Map((await grants()).map((grant) => [grant.grantId, grant]));
		let keyPair;
		for (const record of records) {
			if (stopped) return;
			if (!isRecord(record) || typeof record.grantId !== 'string') continue;
			const grant = current.get(record.grantId);
			const live =
				grant &&
				grant.scopes?.includes(SCOPES.create) &&
				!(grant.expiresAt > 0 && grant.expiresAt <= now());
			if (!live) {
				// removed, replaced by pairing again, or without `add`: its mailbox is not read again
				await close(record.grantId);
				await kept.delete(record.grantId);
				log(`no longer reads the mailbox of the app ${record.peerId}`);
				continue;
			}
			keyPair ??= (await recipient()).keyPair;
			await readOne(record, grant, keyPair).catch((error) =>
				log(`could not read the mailbox of the app ${record.peerId}: ${error?.message}`)
			);
		}
	}

	/** reads every mailbox, one read at a time; a read asked for meanwhile follows it */
	function read() {
		if (stopped) return reading;
		if (again) return reading;
		again = true;
		reading = reading
			.then(() => {
				again = false;
				return readNow();
			})
			.catch((error) => log(`could not read the mailboxes: ${error?.message}`));
		return reading;
	}

	return {
		answer,
		read,
		async stop() {
			stopped = true;
			cancelTimer();
			await reading;
			for (const grantId of [...logs.keys()]) await close(grantId);
		}
	};
}
