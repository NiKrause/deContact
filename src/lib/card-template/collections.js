/**
 * The app's own collections of designs (#240, card/design-collection.js): the Christmas
 * designs (#238) as a collection on IPFS, made from the designs built into the app, each with
 * its cover and its melody.
 *
 * Every app makes the same files from its bundle and so knows their CIDs without asking
 * anybody: it puts them into its own blockstore at start (network/design-blocks.js
 * holdCollection), and bitswap serves them to whoever asks for them, the relays included once
 * they pin them. CHRISTMAS_COLLECTION is the collection's CID; a unit test says that the files
 * still make it. A changed design makes a new CID: the constant is changed with it.
 */
import { BUILTINS, EXTRAS } from './builtins.js'
import { collectionBlocks } from '../card/design-collection.js'

/** the Christmas designs, in the order of the app's design picker, with their names and what each shows */
const CHRISTMAS = Object.freeze([
    ['christmas-pyramid', 'Christmas pyramid', 'A Christmas pyramid from the Ore Mountains; its wheel turns. The cover greets in German; the music box plays the hymn "O sanctissima".'],
    ['christmas-nativity', 'Christmas nativity scene', 'A carved crib from Bavaria under the Alps. The cover greets in Bavarian; the music box plays a carol by J. A. P. Schulz (1794).'],
    ['christmas-robin', 'Christmas robin', 'England: a robin on a branch of holly under the moon. Cover: "Merry Christmas and a Happy New Year!" Melody: "The First Nowell".'],
    ['christmas-pipers', 'Christmas pipers', 'Italy: two zampognari before a town on its hill. Cover: "Buon Natale e felice anno nuovo!" Melody: "Tu scendi dalle stelle".'],
    ['christmas-santons', 'Christmas santons', 'France: the santons of a crib in Provence, a windmill. Cover: "Joyeux Noël et bonne année !" Melody: "Les anges dans nos campagnes".'],
    ['christmas-kings', 'Three Kings', 'Spain: three kings on camels over the dunes. Cover: "¡Feliz Navidad y felices Reyes!" Melody: "El cant dels ocells".'],
    ['christmas-koliada', 'Koliada', 'The Russian Orthodox Christmas: a wooden church, singers with a star on a pole. Cover in Russian. Melody: the "Dance of the Sugar Plum Fairy".']
])

/** the CID of the Christmas collection, as christmasCollection makes it */
export const CHRISTMAS_COLLECTION = 'bagaaierasqze4tmtgjfhnvhczni2l4q3ikvghtb4kvg4pwwtocolqr2vhz5q'

/**
 * The Christmas collection's files, from the designs built into the app.
 *
 * @returns {ReturnType<typeof collectionBlocks>}
 */
export const christmasCollection = () =>
    collectionBlocks({
        name: 'Christmas',
        description: 'Christmas cards from seven regions, each with a cover that greets in its own words and a music box that plays a carol from there. Made by deContact.',
        designs: CHRISTMAS.map(([id, name, description]) => ({ name, description, variants: BUILTINS[id], cover: EXTRAS[id].cover, melody: EXTRAS[id].melody }))
    })

/** the app's own collections, by CID, each made from the bundle */
export const OWN_COLLECTIONS = Object.freeze({ [CHRISTMAS_COLLECTION]: christmasCollection })
