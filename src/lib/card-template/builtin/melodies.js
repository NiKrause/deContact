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
