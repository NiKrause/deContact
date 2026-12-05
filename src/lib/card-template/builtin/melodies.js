/**
 * The melodies of the app's own templates (music-box.js), each a tune that is free to use:
 * its composer died more than seventy years ago, or nobody knows one.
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
