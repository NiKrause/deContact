/**
 * A DID per relationship (#273, step 2).
 *
 * A contact's card lies in the owner's address book under `contact:<the contact's DID>`,
 * with that DID as `owner`, in an invitation and as the writer of every entry: all in the
 * clear, because the access controller checks them (encryption/cards.js). So every holder
 * of a book, a relay and the owner's other contacts, read whose contacts its owner has.
 *
 * Instead a contact writes into a book as an identity made for that one book:
 *
 * - Its key comes from a secret only the two of them can work out, each from their own
 *   key and the other's DID (encryption/sealing.js `sharedSecret`), for this book and this
 *   writer. No message carries it and nothing stores it: every device of either gets it
 *   again. Alice's DID in Bob's book is another one than Bob's in hers.
 * - The owner signs the invitation for that DID, and the contact writes with its key. The
 *   access controller and the relays see an invited did:key as before, and nothing changes
 *   for them. Nobody else can tell whose it is, nor check a guess.
 * - Who the card is of stands inside, sealed to the owner (`person`). The owner's app takes
 *   it only if the DID the card was written with is the one this person has in this book
 *   (encryption/cards.js `openCard`): only the two of them have its key.
 *
 * The owner has the key too. That gives them nothing: an owner writes anything into their
 * own book anyway, and the DID is invited nowhere else.
 *
 * What stays visible: the owner of a book, how many contacts wrote into it and when, and
 * to a relay that watches connections, which devices bring which books.
 */
import { createSecretSigner } from '@le-space/orbitdb-identity-provider-webauthn-did'
import { areKeysOf, sharedSecret } from '../encryption/sealing.js'

/** changed, nobody finds their card in a book again */
const CONTEXT = 'decontact/pairwise/v1'

/**
 * The identity `writer` has in `bookOwner`'s address book.
 *
 * @param {{ publicKey: Uint8Array, privateKey: CryptoKey }} keys of whoever asks: the owner or the writer
 * @param {{ bookOwner: string, writer: string }} of the DIDs of the two people
 * @returns {Promise<{ did: string, type: string, publicKey: Uint8Array, sign: (data: Uint8Array) => Promise<Uint8Array> }>}
 */
export async function pairwiseSigner(keys, { bookOwner, writer }) {
    if (bookOwner === writer) throw new Error('The owner of a book writes into it as themselves')
    // the one of the two whose keys these are not
    const other = areKeysOf(keys, bookOwner) ? writer : bookOwner
    const secret = await sharedSecret(keys, other, { context: `${CONTEXT}\n${bookOwner}\n${writer}` })
    try {
        return await createSecretSigner(secret, { info: CONTEXT })
    } finally {
        secret.fill(0)
    }
}

/**
 * The identities of one person's relationships, each worked out once.
 *
 * @param {{ me: string, keys: { publicKey: Uint8Array, privateKey: CryptoKey } }} options our DID and keys
 */
export function createPairwise({ me, keys }) {
    /** @type {Map<string, Promise<any>>} */
    const signers = new Map()
    const signer = (bookOwner, writer) => {
        const id = `${bookOwner} ${writer}`
        let made = signers.get(id)
        if (!made) {
            made = pairwiseSigner(keys, { bookOwner, writer })
            signers.set(id, made)
            // somebody without such a key: asked again next time, not remembered as a failure
            made.catch(() => signers.delete(id))
        }
        return made
    }
    return {
        /** what we sign with in `owner`'s book */
        ourSignerIn: (owner) => signer(owner, me),
        /** our DID in `owner`'s book */
        ourDidIn: async (owner) => (await signer(owner, me)).did,
        /** the DID `contact` has in our book */
        didInOurBook: async (contact) => (await signer(me, contact)).did
    }
}
