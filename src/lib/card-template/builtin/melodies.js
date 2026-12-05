/**
 * The melodies of the app's own templates (music-box.js), each a tune that is free to use:
 * its composer died more than seventy years ago, or nobody knows one.
 *
 * The four at the end (from "Tu scendi dalle stelle" on) were set from memory in a place
 * without a score at hand: to be checked against one, by ear at least, before a release.
 */

/**
 * "O du fröhliche": the tune is the Sicilian hymn "O sanctissima", in print since 1792, its
 * composer unknown. In C major, 4/4, one line of the hymn per line here.
 *
 * @type {import('../music-box.js').Melody}
 */
export const O_DU_FROEHLICHE = Object.freeze({
    v: 1,
    bpm: 92,
    transpose: 12,
    notes: [
        'G4:2 A4:2 G4:1.5 F4:.5 E4:1 F4:1',
        'G4:2 A4:2 G4:1.5 F4:.5 E4:1 F4:1',
        'G4:2 G4:2 A4:2 B4:1 C5:1 B4:2 A4:2 G4:4',
        'D4:1.5 E4:.5 D4:1 E4:1 F4:1.5 G4:.5 F4:2',
        'E4:1.5 F4:.5 E4:1 F4:1 G4:1.5 A4:.5 G4:2',
        'C5:1.5 B4:.5 A4:1 G4:1 C5:1.5 A4:.5 G4:1 F4:1 E4:2 D4:2 C4:4'
    ].join(' ')
})

/**
 * "Ihr Kinderlein, kommet": the tune is by Johann Abraham Peter Schulz, who wrote it in 1794
 * for another song and died in 1800; the words that made it a carol are by Christoph von
 * Schmid, a priest from Bavaria (died 1854). In C major, 2/4, one line of the carol per line
 * here, each beginning on the upbeat.
 *
 * @type {import('../music-box.js').Melody}
 */
export const IHR_KINDERLEIN_KOMMET = Object.freeze({
    v: 1,
    bpm: 80,
    transpose: 12,
    notes: [
        'G4:.5 G4:1 E4:.5 G4:.5 G4:1 E4:.5 G4:.5 F4:1 D4:.5 F4:.5 E4:1 -:.5',
        'G4:.5 G4:1 E4:.5 G4:.5 G4:1 E4:.5 G4:.5 F4:1 D4:.5 F4:.5 E4:1 -:.5',
        'E4:.5 D4:1 D4:.5 D4:.5 F4:1 F4:.5 F4:.5 E4:1 E4:.5 E4:.5 A4:1 -:.5',
        'A4:.5 G4:1 G4:.5 G4:.5 C5:1 G4:.5 E4:.5 G4:1 F4:.5 D4:.5 C4:2'
    ].join(' ')
})

/**
 * "The First Nowell": an English carol whose composer nobody knows, from Cornwall, in print
 * since 1823 (Davies Gilbert) and 1833 (William Sandys). The tune alone, without the
 * harmonies John Stainer set to it in 1871 (he died in 1901). In C major, 3/4: the line of
 * the verse twice, then the refrain, each beginning on its two upbeat notes.
 *
 * @type {import('../music-box.js').Melody}
 */
export const THE_FIRST_NOWELL = Object.freeze({
    v: 1,
    bpm: 112,
    transpose: 12,
    notes: [
        'E4:.5 D4:.5 C4:1.5 D4:.5 E4:.5 F4:.5 G4:2 A4:.5 B4:.5 C5:1 B4:1 A4:1 G4:2',
        'A4:.5 B4:.5 C5:1 B4:1 A4:1 G4:1 A4:1 B4:1 C5:1 G4:1 F4:1 E4:2',
        'E4:.5 D4:.5 C4:1.5 D4:.5 E4:.5 F4:.5 G4:2 A4:.5 B4:.5 C5:1 B4:1 A4:1 G4:2',
        'A4:.5 B4:.5 C5:1 B4:1 A4:1 G4:1 A4:1 B4:1 C5:1 G4:1 F4:1 E4:2',
        'E4:.5 D4:.5 C4:1.5 D4:.5 E4:.5 F4:.5 G4:2 C5:.5 B4:.5 A4:2 A4:1 G4:3',
        'C5:1 B4:1 A4:1 G4:1 A4:1 B4:1 C5:1 G4:1 F4:1 E4:3'
    ].join(' ')
})

/**
 * "Tu scendi dalle stelle": words and tune by Alfonso Maria de' Liguori, written in 1754; he
 * died in 1787. In C major, 6/8, the first half of the stanza, its second line twice as it
 * is sung, each line beginning on the upbeat.
 *
 * @type {import('../music-box.js').Melody}
 */
export const TU_SCENDI_DALLE_STELLE = Object.freeze({
    v: 1,
    bpm: 76,
    transpose: 12,
    notes: [
        'G4:.5 G4:1 A4:.5 G4:1 F4:.5 F4:1.5 E4:1',
        'D4:.5 E4:1 F4:.5 G4:1 F4:.5 E4:1.5 D4:1',
        'E4:.5 D4:1 E4:.5 F4:1 E4:.5 D4:1.5 D4:1',
        'G4:.5 A4:1 G4:.5 F4:1 E4:.5 D4:1.5 C4:1',
        'E4:.5 D4:1 E4:.5 F4:1 E4:.5 D4:1.5 D4:1',
        'G4:.5 A4:1 G4:.5 F4:1 E4:.5 D4:1.5 C4:4'
    ].join(' ')
})

/**
 * "Les anges dans nos campagnes": a French carol from the Languedoc whose composer nobody
 * knows, of the 18th century, in print since 1842. In C major, 4/4: the two lines of the
 * verse, then the "Gloria in excelsis Deo" twice.
 *
 * @type {import('../music-box.js').Melody}
 */
export const LES_ANGES_DANS_NOS_CAMPAGNES = Object.freeze({
    v: 1,
    bpm: 108,
    transpose: 12,
    notes: [
        'E4:1 E4:1 E4:1 G4:1 G4:1.5 F4:.5 E4:2 E4:1 D4:1 E4:1 G4:1 E4:1.5 D4:.5 C4:2',
        'E4:1 E4:1 E4:1 G4:1 G4:1.5 F4:.5 E4:2 E4:1 D4:1 E4:1 G4:1 E4:1.5 D4:.5 C4:2',
        'G4:2 A4:.5 G4:.5 F4:.5 E4:.5 F4:2 G4:.5 F4:.5 E4:.5 D4:.5 E4:2 F4:.5 E4:.5 D4:.5 C4:.5 D4:1.5 G3:.5 G3:2',
        'C4:1 D4:1 E4:1 F4:1 E4:2 D4:2',
        'G4:2 A4:.5 G4:.5 F4:.5 E4:.5 F4:2 G4:.5 F4:.5 E4:.5 D4:.5 E4:2 F4:.5 E4:.5 D4:.5 C4:.5 D4:1.5 G3:.5 G3:2',
        'C4:1 D4:1 E4:1 F4:1 E4:2 D4:2 C4:4'
    ].join(' ')
})

/**
 * "Campana sobre campana": a villancico from Andalusia whose composer nobody knows. In C
 * major, 2/4, played a fourth higher: the four lines of the verse, then the refrain
 * ("Belén, campanas de Belén").
 *
 * @type {import('../music-box.js').Melody}
 */
export const CAMPANA_SOBRE_CAMPANA = Object.freeze({
    v: 1,
    bpm: 100,
    transpose: 5,
    notes: [
        'C5:.5 C5:.5 C5:.5 C5:.5 B4:.5 C5:.5 D5:.5 B4:.5 G4:2',
        'D5:.5 D5:.5 E5:.5 F5:.5 E5:.5 D5:.5 E5:1 C5:2',
        'C5:.5 C5:.5 C5:.5 C5:.5 B4:.5 C5:.5 D5:.5 B4:.5 G4:2',
        'D5:.5 D5:.5 E5:.5 F5:.5 E5:.5 D5:.5 E5:1 C5:2',
        'E4:.5 G4:1.5 G4:.5 A4:.5 G4:.5 F4:.5 A4:.5 G4:1.5',
        'G4:.5 A4:.5 G4:.5 A4:.5 B4:.5 C5:.5 G4:1 G4:.5 F4:.5 E4:.5 D4:.5 C4:2'
    ].join(' ')
})

/**
 * The "Dance of the Sugar Plum Fairy" from "The Nutcracker", the ballet of a Christmas Eve:
 * by Pyotr Ilyich Tchaikovsky, first played in 1892; he died in 1893. Its opening phrase,
 * which the celesta plays, twice; in E minor, 2/4.
 *
 * @type {import('../music-box.js').Melody}
 */
export const DANCE_OF_THE_SUGAR_PLUM_FAIRY = Object.freeze({
    v: 1,
    bpm: 76,
    transpose: 12,
    notes: [
        'G4:.5 E4:.5 G4:.5 F#4:.5 D#4:1 E4:1',
        'D4:.25 D4:.25 D4:.5 C#4:.25 C#4:.25 C#4:.5 C4:.25 C4:.25 C4:.5 B3:.5 E4:.5 C4:.5 E4:.5 B3:1 -:1',
        'G4:.5 E4:.5 G4:.5 F#4:.5 D#4:1 E4:1',
        'D4:.25 D4:.25 D4:.5 C#4:.25 C#4:.25 C#4:.5 C4:.25 C4:.25 C4:.5 B3:.5 E4:.5 C4:.5 E4:.5 B3:2'
    ].join(' ')
})
