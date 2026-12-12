import { describe, expect, it } from 'vitest'
import { switchableIdentity, withWriter, writeAs } from './book-writer.js'

/** an identity as OrbitDB's log uses one: `sign(identity, data)` signs with the key of `identity.id` */
const identity = (id) => ({
    id,
    publicKey: `key of ${id}`,
    hash: `hash of ${id}`,
    type: 'webauthn',
    signatures: { id: `signature of ${id}` },
    bytes: new Uint8Array([id.length]),
    sign: async (who, data) => `${data} signed by ${who.id}`,
    verify: async (signature, publicKey, data) => signature === `${data} signed by ${publicKey.replace('key of ', '')}`
})

describe('an identity that stands for another', () => {
    it('is the one it stands for, in everything OrbitDB reads of it', async () => {
        const writer = switchableIdentity(identity('alice'))
        expect([writer.id, writer.publicKey, writer.hash, writer.type]).toEqual(['alice', 'key of alice', 'hash of alice', 'webauthn'])
        expect(writer.signatures).toEqual({ id: 'signature of alice' })
        // as the log calls it: with the identity it holds
        expect(await writer.sign(writer, 'entry')).toBe('entry signed by alice')
        expect(await writer.verify('entry signed by alice', writer.publicKey, 'entry')).toBe(true)
    })

    it('is another from the moment it is told to be', async () => {
        const writer = switchableIdentity(identity('alice'))
        writer.use(identity('alice-in-bobs-book'))
        expect([writer.id, writer.publicKey, writer.hash]).toEqual(['alice-in-bobs-book', 'key of alice-in-bobs-book', 'hash of alice-in-bobs-book'])
        expect(await writer.sign(writer, 'entry')).toBe('entry signed by alice-in-bobs-book')
    })
})

describe('writing as an identity', () => {
    it('makes it the writer for the write, one write at a time', async () => {
        const db = { address: '/orbitdb/zdpuBook' }
        const writer = withWriter(db, identity('alice'))
        const written = []
        const write = (ms) => async () => {
            await new Promise((resolve) => setTimeout(resolve, ms))
            written.push(await writer.sign(writer, 'entry'))
            return writer.id
        }
        // the slow one first: the second does not change the writer under it
        const results = await Promise.all([
            writeAs(db, identity('alice-in-bobs-book'), write(20)),
            writeAs(db, identity('alice'), write(0))
        ])
        expect(results).toEqual(['alice-in-bobs-book', 'alice'])
        expect(written).toEqual(['entry signed by alice-in-bobs-book', 'entry signed by alice'])
    })

    it('goes on after a write that failed', async () => {
        const db = { address: '/orbitdb/zdpuBook' }
        withWriter(db, identity('alice'))
        await expect(writeAs(db, identity('alice'), async () => { throw new Error('refused') })).rejects.toThrow('refused')
        expect(await writeAs(db, identity('alice'), async () => 'written')).toBe('written')
    })

    it('refuses a database that was not opened for it', async () => {
        await expect(writeAs({ address: '/orbitdb/zdpuOther' }, identity('alice'), async () => 'written')).rejects.toThrow('was not opened to write as another identity')
    })
})
