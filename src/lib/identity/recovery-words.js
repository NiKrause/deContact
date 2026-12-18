/**
 * Recovery words: 24 words on paper that open the vault when no passkey is at hand.
 *
 * The format is BIP39 (256 random bits, a checksum, 24 words of the English list), as
 * deContact's seed phrase was and as Le-Space/belege's recovery words are, so one set of
 * words means the same in both. The words are the vault's recovery slot (vault.js), not
 * the identity: they are made here, never chosen by a person, shown once and never
 * stored. What is kept is a slot in the vault, sealed under a key derived from BIP39's
 * seed for the words (PBKDF2-HMAC-SHA512, 2048 rounds, salt "mnemonic", no passphrase).
 */
import { generateMnemonic, mnemonicToSeed, validateMnemonic, wordlists } from 'bip39'

/** 256 bits and an 8-bit checksum, 11 bits a word */
export const WORD_COUNT = 24

/** BIP39's English list: the only words recovery words are made of */
const LIST = wordlists.english
const IN_LIST = new Set(LIST)

/** new recovery words from the browser's random source */
export function newRecoveryWords() {
    return generateMnemonic(256).split(' ')
}

/**
 * The words in what a person typed or pasted: case, accents, numbering ("1." or "1)"),
 * commas, line breaks and any number of spaces do not matter.
 *
 * @param {string} text
 * @returns {string[]}
 */
export function normalizeWords(text) {
    return String(text ?? '')
        .normalize('NFKD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[0-9]+[.)]?/g, ' ')
        .split(/[^a-z]+/)
        .filter(Boolean)
}

/**
 * A word as BIP39's list has it. A word in the list stays as it is; one that begins with at
 * least four letters of exactly one list word, and goes no further than it, is that word:
 * BIP39 chose its list so that the first four letters tell every word apart, and some write
 * down only those ("aban" or "abando" for "abandon"). Anything else stays as typed.
 *
 * @param {string} word
 */
export function listWord(word) {
    if (IN_LIST.has(word) || word.length < 4) return word
    const matches = LIST.filter((candidate) => candidate.startsWith(word))
    return matches.length === 1 ? matches[0] : word
}

/** edits from a to b: a letter added, dropped, changed, or two neighbours swapped */
function distance(a, b) {
    const rows = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)])
    for (let j = 1; j <= b.length; j++) rows[0][j] = j
    for (let i = 1; i <= a.length; i++) {
        for (let j = 1; j <= b.length; j++) {
            const cost = a[i - 1] === b[j - 1] ? 0 : 1
            rows[i][j] = Math.min(rows[i - 1][j] + 1, rows[i][j - 1] + 1, rows[i - 1][j - 1] + cost)
            if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) rows[i][j] = Math.min(rows[i][j], rows[i - 2][j - 2] + 1)
        }
    }
    return rows[a.length][b.length]
}

/**
 * The list words a word not in the list was probably meant to be: at most three, the
 * closest first, one or two edits away (none for a word too short to tell).
 *
 * @param {string} word
 * @returns {string[]}
 */
export function suggestionsFor(word) {
    if (word.length < 3) return []
    const most = word.length < 5 ? 1 : 2
    return LIST.map((candidate) => ({ candidate, edits: distance(word, candidate) }))
        .filter(({ edits }) => edits <= most)
        .sort((a, b) => a.edits - b.edits || a.candidate.localeCompare(b.candidate))
        .slice(0, 3)
        .map(({ candidate }) => candidate)
}

/**
 * What a person typed, read as recovery words, and what is wrong with them: how many there
 * are, which are not in BIP39's list (by their place, with what they were probably meant to
 * be), and whether 24 list words fail the checksum. Abbreviations are written out
 * (listWord).
 *
 * @param {string} text
 * @returns {{ words: string[], count: number, unknown: { position: number, word: string, suggestions: string[] }[],
 *   checksum: boolean, ok: boolean }}
 *   checksum: false only for 24 list words that do not fit together
 */
export function readWords(text) {
    const words = normalizeWords(text).map(listWord)
    const unknown = words.flatMap((word, i) => (IN_LIST.has(word) ? [] : [{ position: i + 1, word, suggestions: suggestionsFor(word) }]))
    const complete = words.length === WORD_COUNT && unknown.length === 0
    const checksum = !complete || validateMnemonic(words.join(' '))
    return { words, count: words.length, unknown, checksum, ok: complete && checksum }
}

/** the error for words that do not open anything, with what readWords found */
export class RecoveryWordsError extends Error {
    /** @param {ReturnType<typeof readWords>} report */
    constructor(report) {
        super(
            report.count !== WORD_COUNT
                ? `These are ${report.count} words, not ${WORD_COUNT}.`
                : report.unknown.length > 0
                  ? `Word ${report.unknown[0].position} is not a recovery word.`
                  : 'These 24 words do not fit together (the checksum fails).'
        )
        this.name = 'RecoveryWordsError'
        this.code = 'RECOVERY_WORDS_INVALID'
        this.report = report
    }
}

/** whether these are 24 recovery words with a checksum that holds (a word misread from paper fails it, but for 1 in 256) */
export function checkWords(words) {
    return Array.isArray(words) && words.length === WORD_COUNT && validateMnemonic(words.join(' '))
}

/**
 * BIP39's seed for the words: what the recovery slot's key is derived from.
 *
 * @param {string[]} words
 * @returns {Promise<Uint8Array>} 64 bytes
 */
export async function seedFromWords(words) {
    if (!checkWords(words)) throw new RecoveryWordsError(readWords(Array.isArray(words) ? words.join(' ') : ''))
    return new Uint8Array(await mnemonicToSeed(words.join(' ')))
}
