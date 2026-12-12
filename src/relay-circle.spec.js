import { describe, expect, it } from 'vitest'
import { generateKeyPairFromSeed } from '@libp2p/crypto/keys'
import { base58btc } from 'multiformats/bases/base58'
import { circleAccessController, circleSettings, createCircle, outsideTheCircle } from './relay-circle.js'

async function didOf(n) {
    const key = await generateKeyPairFromSeed('Ed25519', new Uint8Array(32).fill(n))
    return `did:key:${base58btc.encode(new Uint8Array([0xed, 0x01, ...key.publicKey.raw]))}`
}
const [alice, bob, carol, dave, erin] = await Promise.all([1, 2, 3, 4, 5].map(didOf))

/** an entry as a log hands it to the access controller */
const entry = (op, key, time, id = 'writer') => ({ payload: { op, key }, clock: { time, id } })
const card = (did, time, id) => entry('PUT', `contact:${did}`, time, id)

describe('the circle a relay is set to', () => {
    it('is off without an owner: every book is kept', () => {
        expect(circleSettings({})).toBeNull()
        expect(circleSettings({ RELAY_OWNER_DIDS: '  ' })).toBeNull()
    })

    it('takes one or several owners, and two steps unless told', () => {
        expect(circleSettings({ RELAY_OWNER_DIDS: alice })).toEqual({ owners: [alice], depth: 2 })
        expect(circleSettings({ RELAY_OWNER_DIDS: `${alice}, ${bob}\n${alice}`, RELAY_CIRCLE_DEPTH: '1' })).toEqual({ owners: [alice, bob], depth: 1 })
        expect(circleSettings({ RELAY_OWNER_DIDS: alice, RELAY_CIRCLE_DEPTH: '0' })).toEqual({ owners: [alice], depth: 0 })
        // the text of one's own code, as the app copies it: a contact address, or an invitation link
        expect(circleSettings({ RELAY_OWNER_DIDS: `${alice}?peer=12D3KooWRBhwfeP2Y4TCx1SM6s9rUoHhR5STiGwxBhgFRcw3UERE` })).toEqual({ owners: [alice], depth: 2 })
        const link = `https://example.com/en/#/onboarding/${alice}?onBoardingToken=1.AAAAAAAAAAAAAAAAAAAAAA.1.1.sig&peer=12D3KooWRBhwfeP2Y4TCx1SM6s9rUoHhR5STiGwxBhgFRcw3UERE&k=AAAAAAAAAAAAAAAAAAAAAA`
        expect(circleSettings({ RELAY_OWNER_DIDS: `${link},${bob}` })).toEqual({ owners: [alice, bob], depth: 2 })
    })

    it('stops the relay on what is no DID, and on a depth it cannot go by', () => {
        expect(() => circleSettings({ RELAY_OWNER_DIDS: 'alice' })).toThrow(/RELAY_OWNER_DIDS: "alice" is not a deContact DID/)
        expect(() => circleSettings({ RELAY_OWNER_DIDS: `${alice},did:web:example.org` })).toThrow(/did:web:example.org/)
        for (const depth of ['-1', '4', '1.5', 'two']) {
            expect(() => circleSettings({ RELAY_OWNER_DIDS: alice, RELAY_CIRCLE_DEPTH: depth }), depth).toThrow(/RELAY_CIRCLE_DEPTH/)
        }
    })
})

describe('who is in the circle', () => {
    it('is the owner alone until their book names somebody', () => {
        const circle = createCircle({ owners: [alice] })
        expect(circle.keeps(alice)).toBe(true)
        expect(circle.keeps(bob)).toBe(false)
        expect(circle.sizes()).toEqual([1, 0, 0])
    })

    it("grows by the owner's contacts and by theirs, and no further", () => {
        const circle = createCircle({ owners: [alice] })
        expect(circle.note(alice, card(bob, 1))).toBe(true)
        expect(circle.note(bob, card(carol, 1))).toBe(true)
        expect(circle.note(carol, card(dave, 1))).toBe(true)
        expect(circle.levelOf(bob)).toBe(1)
        expect(circle.levelOf(carol)).toBe(2)
        expect(circle.keeps(dave)).toBe(false)
        expect(circle.sizes()).toEqual([1, 1, 1])
        // Dave's own book says nothing while he is outside
        circle.note(dave, card(erin, 1))
        expect(circle.keeps(erin)).toBe(false)
    })

    it('goes as far as the relay is set to', () => {
        const books = (circle) => {
            circle.note(alice, card(bob, 1))
            circle.note(bob, card(carol, 1))
            circle.note(carol, card(dave, 1))
            return circle
        }
        const of = (depth) => [alice, bob, carol, dave].filter((did) => books(createCircle({ owners: [alice], depth })).keeps(did))
        expect(of(0)).toEqual([alice])
        expect(of(1)).toEqual([alice, bob])
        expect(of(3)).toEqual([alice, bob, carol, dave])
    })

    it('counts the shortest way, from any of several owners', () => {
        const circle = createCircle({ owners: [alice, erin] })
        circle.note(alice, card(bob, 1))
        circle.note(bob, card(carol, 1))
        circle.note(erin, card(carol, 1))
        expect(circle.levelOf(carol)).toBe(1)
        expect(circle.levelOf(erin)).toBe(0)
    })

    it('loses a contact whose card was deleted or whose invitation was revoked, and takes them back', () => {
        const circle = createCircle({ owners: [alice] })
        circle.note(alice, card(bob, 1))
        circle.note(bob, card(carol, 1))
        circle.note(alice, entry('DEL', `contact:${bob}`, 2))
        expect(circle.keeps(bob)).toBe(false)
        // and with him whoever was in through him only
        expect(circle.keeps(carol)).toBe(false)
        circle.note(alice, card(bob, 3))
        expect(circle.keeps(carol)).toBe(true)
        circle.note(alice, entry('PUT', `revoked:${bob}`, 4))
        expect(circle.keeps(bob)).toBe(false)
        // he may write his card again: it does not count while the revocation stands
        circle.note(alice, card(bob, 5, 'bob'))
        expect(circle.keeps(bob)).toBe(false)
        circle.note(alice, entry('DEL', `revoked:${bob}`, 6))
        expect(circle.keeps(bob)).toBe(true)
    })

    it('skips a revocation that names nobody (#273): the owner deletes the card instead', () => {
        const circle = createCircle({ owners: [alice] })
        circle.note(alice, card(bob, 1))
        // as the app writes them now: a name only Alice and Bob can work out
        expect(circle.note(alice, entry('PUT', 'revoked:Zm9vYmFyYmF6cXV4MTIzNA', 2))).toBe(false)
        expect(circle.keeps(bob)).toBe(true)
        expect(JSON.stringify(circle)).not.toContain('revoked:')
        // the removal itself: his card goes, and one he writes back goes again
        circle.note(alice, entry('DEL', `contact:${bob}`, 3))
        expect(circle.keeps(bob)).toBe(false)
        circle.note(alice, card(bob, 4, 'bob'))
        expect(circle.keeps(bob)).toBe(true)
        circle.note(alice, entry('DEL', `contact:${bob}`, 5))
        expect(circle.keeps(bob)).toBe(false)
    })

    it('goes by the entry latest in the log, in whatever order the entries arrive', () => {
        const circle = createCircle({ owners: [alice] })
        circle.note(alice, entry('DEL', `contact:${bob}`, 5))
        // an older entry arriving later changes nothing
        expect(circle.note(alice, card(bob, 4))).toBe(false)
        expect(circle.keeps(bob)).toBe(false)
        // the same time: the clock with the greater id is the later one, as in OrbitDB
        circle.note(alice, card(carol, 7, 'a'))
        circle.note(alice, entry('DEL', `contact:${carol}`, 7, 'b'))
        expect(circle.keeps(carol)).toBe(false)
        expect(circle.note(alice, card(carol, 7, 'a'))).toBe(false)
    })

    it('reads nothing else out of a book', () => {
        const circle = createCircle({ owners: [alice] })
        expect(circle.note(alice, entry('PUT', 'card-of-my-own', 1))).toBe(false)
        expect(circle.note(alice, entry('PUT', undefined, 1))).toBe(false)
        expect(circle.note(alice, { payload: { op: 'PUT', key: `contact:${bob}` } })).toBe(false)
        expect(circle.note(alice, undefined)).toBe(false)
        // the owner's own place in their own book makes nobody a contact
        circle.note(alice, card(alice, 1))
        expect(circle.sizes()).toEqual([1, 0, 0])
    })

    it('is kept between starts', () => {
        const circle = createCircle({ owners: [alice] })
        circle.note(alice, card(bob, 1))
        circle.note(alice, entry('PUT', `revoked:${dave}`, 2))
        circle.note(bob, card(carol, 3, 'bob'))
        const kept = JSON.parse(JSON.stringify(circle))
        expect(kept).toEqual({
            v: 1,
            books: {
                [alice]: { [`contact:${bob}`]: [1, 'writer', 'PUT'], [`revoked:${dave}`]: [2, 'writer', 'PUT'] },
                [bob]: { [`contact:${carol}`]: [3, 'bob', 'PUT'] }
            },
            lists: {}
        })
        const again = createCircle({ owners: [alice], books: kept.books })
        expect(again.levelOf(carol)).toBe(2)
        // and goes on from there
        expect(again.note(alice, card(bob, 1))).toBe(false)
        again.note(alice, entry('DEL', `contact:${bob}`, 9))
        expect(again.keeps(carol)).toBe(false)
        // a file somebody broke is read as far as it holds
        expect(createCircle({ owners: [alice], books: { [alice]: { [`contact:${bob}`]: 'PUT' }, [bob]: null } }).keeps(bob)).toBe(false)
    })
})

describe('what the people tell the relay (#273)', () => {
    /** a list as lib/network/circle-list.js checked it */
    const list = (did, contacts, at = 1) => ({ did, at, contacts })

    it("grows by the owner's contacts and by theirs, as they say themselves", () => {
        const circle = createCircle({ owners: [alice] })
        expect(circle.tell(list(alice, [bob]))).toEqual({ list: 'kept', changed: true })
        expect(circle.tell(list(bob, [alice, carol]))).toEqual({ list: 'kept', changed: true })
        expect(circle.levelOf(bob)).toBe(1)
        expect(circle.levelOf(carol)).toBe(2)
        expect(circle.sizes()).toEqual([1, 1, 1])
    })

    it('takes no list from outside, and has no use for one from the edge', () => {
        const circle = createCircle({ owners: [alice] })
        // nobody named Bob yet: what he says brings nobody in, himself least of all
        expect(circle.tell(list(bob, [carol]))).toEqual({ list: 'outside', changed: false })
        expect(circle.keeps(bob)).toBe(false)
        expect(circle.keeps(carol)).toBe(false)
        circle.tell(list(alice, [bob]))
        circle.tell(list(bob, [carol]))
        expect(circle.tell(list(carol, [dave]))).toEqual({ list: 'far', changed: false })
        expect(circle.keeps(dave)).toBe(false)
        expect(JSON.parse(JSON.stringify(circle)).lists).toEqual({ [alice]: [1, [bob]], [bob]: [1, [carol]] })
    })

    it('goes by the latest list of a person: a contact left out is out, with whoever came through them', () => {
        const circle = createCircle({ owners: [alice] })
        circle.tell(list(alice, [bob, dave], 5))
        circle.tell(list(bob, [carol], 5))
        expect(circle.keeps(carol)).toBe(true)
        // an older one, arriving late, changes nothing
        expect(circle.tell(list(alice, [bob, dave, erin], 4))).toEqual({ list: 'kept', changed: false })
        expect(circle.keeps(erin)).toBe(false)
        expect(circle.tell(list(alice, [dave], 6))).toEqual({ list: 'kept', changed: true })
        expect(circle.keeps(bob)).toBe(false)
        expect(circle.keeps(carol)).toBe(false)
        // what Bob said is of no use any more, and is not kept
        expect(JSON.parse(JSON.stringify(circle)).lists).toEqual({ [alice]: [6, [dave]] })
    })

    it('counts a list in place of the keys of its person\'s book: those name nobody any more', () => {
        const circle = createCircle({ owners: [alice] })
        // Bob's card under the DID he has in her book alone
        circle.note(alice, card(erin, 1))
        expect(circle.keeps(erin)).toBe(true)
        circle.tell(list(alice, [bob]))
        expect(circle.keeps(erin)).toBe(false)
        expect(circle.sizes()).toEqual([1, 1, 0])
        // Bob's app is an older one: his book still says who his contacts are
        circle.note(bob, card(carol, 1))
        expect(circle.levelOf(carol)).toBe(2)
    })

    it('is kept between starts', () => {
        const circle = createCircle({ owners: [alice] })
        circle.tell(list(alice, [bob], 7))
        circle.tell(list(bob, [alice, carol], 8))
        const kept = JSON.parse(JSON.stringify(circle))
        expect(kept.lists).toEqual({ [alice]: [7, [bob]], [bob]: [8, [alice, carol]] })
        const again = createCircle({ owners: [alice], lists: kept.lists })
        expect(again.levelOf(carol)).toBe(2)
        expect(again.tell(list(bob, [alice], 8))).toEqual({ list: 'kept', changed: false })
        // a file somebody broke is read as far as it holds
        expect(createCircle({ owners: [alice], lists: { [alice]: 'bob', [bob]: [1, [3]] } }).keeps(bob)).toBe(false)
    })
})

describe("deContact's access controller on a relay with a circle", () => {
    /** stands in for @le-space/orbitdb-access-controller-decontact: the owner comes from the address */
    const Inner = Object.assign(
        () => async ({ address }) => ({ type: 'decontact-address-book', address, owner: address.split('/').at(-1), canAppend: async (entry) => entry.allowed !== false }),
        { type: 'decontact-address-book' }
    )
    const context = (owner) => ({ address: `/decontact-address-book/${owner}`, orbitdb: { identity: {} }, identities: {} })
    const setUp = ({ verify = async () => true } = {}) => {
        const circle = createCircle({ owners: [alice] })
        const seen = { changed: 0, refused: [] }
        const Controller = circleAccessController(Inner, circle, { changed: () => seen.changed++, refused: (owner) => seen.refused.push(owner), verify })
        return { circle, seen, open: (owner) => Controller()(context(owner)) }
    }

    it('keeps its type, so that it stands in for the one of the books', () => {
        expect(circleAccessController(Inner, createCircle({ owners: [alice] })).type).toBe('decontact-address-book')
    })

    it("opens the owner's book, and no book from outside the circle", async () => {
        const { seen, open } = setUp()
        expect((await open(alice)).owner).toBe(alice)
        await expect(open(bob)).rejects.toThrow(outsideTheCircle(bob))
        expect(seen.refused).toEqual([bob])
    })

    it('opens the book of a contact once the owner\'s book took their card', async () => {
        const { seen, open } = setUp()
        const book = await open(alice)
        expect(await book.canAppend(card(bob, 1))).toBe(true)
        expect(seen.changed).toBe(1)
        expect((await open(bob)).owner).toBe(bob)
    })

    it('notes nothing of an entry the book refuses, or whose signature does not hold', async () => {
        const refusing = setUp()
        expect(await (await refusing.open(alice)).canAppend({ ...card(bob, 1), allowed: false })).toBe(false)
        expect(refusing.circle.keeps(bob)).toBe(false)

        for (const verify of [async () => false, async () => { throw new Error('no key') }]) {
            const forged = setUp({ verify })
            // the log refuses it right after; here it only must not count
            expect(await (await forged.open(alice)).canAppend(card(bob, 1))).toBe(true)
            expect(forged.circle.keeps(bob)).toBe(false)
            expect(forged.seen.changed).toBe(0)
        }
    })

    it("shows the relay's OrbitDB at the first book that comes, opened or not", async () => {
        const circle = createCircle({ owners: [alice] })
        const shown = []
        const Controller = circleAccessController(Inner, circle, { opening: (orbitdb) => shown.push(orbitdb) })
        const outside = context(bob)
        await expect(Controller()(outside)).rejects.toThrow(outsideTheCircle(bob))
        expect(shown).toEqual([outside.orbitdb])
    })

    it('lets a book it holds take nothing more once its owner left the circle', async () => {
        const { open } = setUp()
        const hers = await open(alice)
        await hers.canAppend(card(bob, 1))
        const his = await open(bob)
        expect(await his.canAppend(card(carol, 1))).toBe(true)
        await hers.canAppend(entry('PUT', `revoked:${bob}`, 2))
        expect(await his.canAppend(card(dave, 2))).toBe(false)
        await expect(open(bob)).rejects.toThrow(/outside this relay's circle/)
    })
})
