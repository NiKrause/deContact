/**
 * deContact relay: a circuit relay for the browsers and an OrbitDB replica of every
 * address book a browser opens (orbitdb-relay). Contact data therefore also arrives
 * when two browsers can't reach each other over WebRTC, or aren't online at the same time.
 *
 * Configuration is orbitdb-relay's environment (see its docs), e.g.
 *   RELAY_PRIV_KEY   hex protobuf private key for a stable peer id (otherwise one is
 *                    generated and kept in DATASTORE_PATH)
 *   RELAY_WS_PORT    WebSocket port the browsers dial (default 9092)
 *   DATASTORE_PATH   where blocks, keys and the OrbitDB replicas live
 *
 * and deContact's own (relay-circle.js, docs/relays.md):
 *   RELAY_OWNER_DIDS    the DIDs of the people the relay is run for, separated by commas.
 *                       Set, the relay keeps the address books of these people, of their
 *                       contacts and of their contacts' contacts, and no others. Not set, it
 *                       keeps every address book.
 *   RELAY_CIRCLE_DEPTH  how many steps from an owner a book may be: 0 the owners alone, 1
 *                       their contacts too, 2 (when not set) their contacts' contacts too, 3
 *
 * Run: node src/relay.js [--test]
 */
import 'dotenv/config'
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { useAccessController, useIdentityProvider } from '@orbitdb/core'
import { startRelay } from 'orbitdb-relay'
import AddressBookAccessController from '@le-space/orbitdb-access-controller-decontact'
import { DEPTH_ENV, OWNERS_ENV, circleAccessController, circleSettings, createCircle } from './relay-circle.js'
import { answerLists } from './lib/network/circle-list.js'

// The relay opens an address book from its manifest and checks every entry with the
// database's access controller, so it has to know deContact's: the owner writes
// anything, an invited contact only their own card. (An orbitdb-relay that supports
// RELAY_ACCESS_CONTROLLERS can load the same module from there instead.)
//
// With RELAY_OWNER_DIDS the controller is wrapped: a book outside the owners' circle is not
// opened. Who is whose contact, the people's apps tell the relay (lib/network/circle-list.js);
// what they said, and what the books of older apps say, is kept in a file beside the data
// (relay-circle.js).
const storageDir = process.env.DATASTORE_PATH || process.env.RELAY_DATASTORE_PATH || './orbitdb/relay'
const circlePath = join(storageDir, 'decontact-circle.json')
let settings
try {
	settings = circleSettings(process.env)
} catch (error) {
	// a relay that was meant to keep a circle must not run as an open one because of a typing mistake
	console.error(`relay: not starting. ${error?.message}`)
	process.exit(1)
}
let keepCircle = () => {}
if (settings) {
	let books = {}
	let lists = {}
	if (existsSync(circlePath)) {
		try {
			const kept = JSON.parse(readFileSync(circlePath, 'utf8'))
			books = kept.books ?? {}
			lists = kept.lists ?? {}
		} catch (error) {
			console.warn(`relay: could not read ${circlePath}, starting with the owners alone: ${error?.message}`)
		}
	} else if (existsSync(join(storageDir, 'orbitdb')) && readdirSync(join(storageDir, 'orbitdb')).length > 0) {
		// entries stored before are not shown to the access controller again
		console.warn(
			`relay: ${OWNERS_ENV} is set for the first time on a relay that holds address books already. ` +
				`It cannot tell the owners' contacts from what it stored: delete ${join(storageDir, 'orbitdb')} once (not the blocks beside it) and start again; the apps hand their books over again.`
		)
	}
	const circle = createCircle({ ...settings, books, lists })
	const people = () => circle.sizes().join(' + ')
	let timer
	keepCircle = () => {
		clearTimeout(timer)
		timer = undefined
		try {
			mkdirSync(storageDir, { recursive: true })
			writeFileSync(`${circlePath}.tmp`, JSON.stringify(circle))
			renameSync(`${circlePath}.tmp`, circlePath)
		} catch (error) {
			console.warn(`relay: could not write ${circlePath}: ${error?.message}`)
		}
	}
	let counted = people()
	const changed = () => {
		timer ??= setTimeout(() => {
			keepCircle()
			if (counted !== people()) console.log(`relay: the circle is ${(counted = people())} people now (owners + their contacts + …)`)
		}, 500)
	}
	// said once per book: the relay asks again whenever the book's topic shows up
	const told = new Set()
	const refused = (owner) => {
		if (told.has(owner)) return
		// a relay anybody can dial meets many books: the list must not grow for good
		if (told.size >= 1000) told.clear()
		told.add(owner)
		console.log(`relay: not keeping the address book of ${owner}: outside the circle`)
	}
	// The people's lists come over a protocol of the relay's libp2p, which orbitdb-relay keeps
	// to itself: the first book a browser brings shows it, opened or not, and from then on the
	// relay answers. An app asks again until it does (lib/network/p2p-operations.js).
	let answering = false
	const opening = (orbitdb) => {
		const libp2p = orbitdb?.ipfs?.libp2p
		if (answering || !libp2p) return
		answering = true
		answerLists(libp2p, (list) => {
			const taken = circle.tell(list)
			if (taken.changed) changed()
			return taken.list
		}).catch((error) => {
			answering = false
			console.warn(`relay: cannot take the lists of the people's contacts: ${error?.message}`)
		})
	}
	useAccessController(circleAccessController(AddressBookAccessController, circle, { changed, refused, opening }))
	console.log(
		`relay: keeps the address books of ${settings.owners.length} owner(s) and of whoever is up to ${settings.depth} step(s) from them (${OWNERS_ENV}, ${DEPTH_ENV}); ${counted} people so far`
	)
} else {
	useAccessController(AddressBookAccessController)
}

// pubsub peer discovery: the app announces itself on orbitdb-relay's default topic
// (todo._peer-discovery._p2p._pubsub), like on Le Space's relays; PUBSUB_TOPICS overrides it
// orbitdb-relay can hand attestations to a local attest bridge; deContact has none
process.env.RELAY_ATTEST_BRIDGE ??= 'off'

// a relay that hangs on its way up says how far it got
const uptime = () => `${process.uptime().toFixed(1)} s`
console.log(`relay: modules loaded after ${uptime()}, starting`)
// A promise nobody waits for must not end the relay: Node exits on one that rejects, and
// some of what runs here starts work without awaiting it. Said once per reason, so that a
// peer that provokes one again and again does not fill the log. orbitdb-relay (0.11.6 and
// later) also counts and logs these while it runs (relay_unhandled_rejections_total on
// /metrics); this listener covers the time before and after it too, so
// RELAY_UNHANDLED_REJECTIONS=exit does not make deContact's relay exit on one.
const rejections = new Set()
process.on('unhandledRejection', (reason) => {
	const message = String(reason?.message ?? reason).slice(0, 200)
	if (rejections.has(message)) return
	if (rejections.size >= 100) rejections.clear()
	rejections.add(message)
	console.warn(`relay: a promise nobody waited for was rejected: ${message}`)
})

const relay = await startRelay({ testMode: process.argv.includes('--test') })
// orbitdb-relay registers an identity provider for the type "did" too. deContact's apps
// have identities of the type "webauthn" only, so none of another type is taken here: the
// address books refuse them by themselves (WRITER_IDENTITY_TYPE), and the logs anybody may
// write to (link mailboxes, vault records) with this.
useIdentityProvider({ type: 'did', verifyIdentity: async () => false })
console.log(`relay: started after ${uptime()}`)

let stopping = false
const stop = async () => {
	if (stopping) process.exit(1)
	stopping = true
	keepCircle()
	await relay.stop().catch(() => {})
	process.exit(0)
}
process.on('SIGINT', stop)
process.on('SIGTERM', stop)
