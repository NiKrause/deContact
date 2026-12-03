/**
 * A music box for a business card (docs/business-card-templates.md, Two sides and a melody):
 * a template's melody is a list of notes, a few hundred bytes, and the app plays it with Web
 * Audio. No sound file: nothing to decode, nothing the page's policy would have to allow, no
 * recording whose rights would have to be cleared. Only the tune must be free to use.
 *
 * A melody: `{ v: 1, bpm, notes, transpose? }`. `notes` are separated by spaces, each
 * `<pitch>:<beats>`: the pitch a note name with its octave (`C4` is middle C, `F#4`, `Bb3`),
 * or `-` for a rest; the beats a number (`1`, `.5`, `1.5`). `transpose` moves every note by
 * that many semitones: a music box plays high.
 *
 * It only ever plays after a tap (CardViewer.svelte): no browser lets a page make a sound by
 * itself, and nobody wants a card that does.
 */

/** @typedef {{ v: 1, bpm: number, notes: string, transpose?: number }} Melody */

/** the most notes of a melody, rests included */
export const MAX_NOTES = 400
/** the longest a melody may last, in seconds */
export const MAX_SECONDS = 120

const SEMITONES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }
const NOTE = /^([A-G])([#b]?)([0-8]):(\d{0,2}(?:\.\d{1,3})?)$/
const REST = /^-:(\d{0,2}(?:\.\d{1,3})?)$/

/** the frequency of a MIDI note number, A4 (69) at 440 Hz */
export const frequencyOf = (midi) => 440 * 2 ** ((midi - 69) / 12)

/**
 * When each note of a melody sounds: seconds from its start, checked. Throws on anything
 * that is no melody; a melody is data from a template and is read as nothing else.
 *
 * @param {unknown} melody
 * @returns {{ notes: { at: number, seconds: number, frequency: number }[], seconds: number }}
 */
export function scheduleOf(melody) {
    const { bpm, notes, transpose = 0 } = /** @type {any} */ (melody) ?? {}
    if (typeof notes !== 'string' || !Number.isFinite(bpm) || bpm < 30 || bpm > 300) throw new Error('no melody')
    if (!Number.isInteger(transpose) || Math.abs(transpose) > 36) throw new Error('no melody: transpose')
    const beat = 60 / bpm
    const tokens = notes.trim().split(/\s+/)
    if (tokens.length > MAX_NOTES) throw new Error('no melody: too many notes')
    const scheduled = []
    let at = 0
    for (const token of tokens) {
        const rest = REST.exec(token)
        const note = rest ? undefined : NOTE.exec(token)
        const beats = Number(rest ? rest[1] : note?.[4])
        if ((!rest && !note) || !(beats > 0)) throw new Error(`no melody: ${token.slice(0, 12)}`)
        if (note) {
            const midi = 12 * (Number(note[3]) + 1) + SEMITONES[note[1]] + (note[2] === '#' ? 1 : note[2] === 'b' ? -1 : 0) + transpose
            scheduled.push({ at, seconds: beats * beat, frequency: frequencyOf(midi) })
        }
        at += beats * beat
        if (at > MAX_SECONDS) throw new Error('no melody: too long')
    }
    return { notes: scheduled, seconds: at }
}

/**
 * The partials of one plucked tooth of the comb: its pitch, the octave above it softly, and
 * a short, high ring, which is what makes it a music box and not a flute. Each: the multiple
 * of the frequency, how loud, and how long it rings, in seconds.
 */
const PARTIALS = [
    [1, 1, 1.9],
    [2, 0.28, 0.9],
    [6.27, 0.07, 0.12]
]
/** how loud the box is at most: of the device's own volume */
const VOLUME = 0.22

/**
 * Plays a melody once. Call it from a tap: the browser lets the sound start only then.
 *
 * @param {Melody} melody
 * @param {{ onended?: () => void, AudioContext?: typeof AudioContext }} [options]
 * @returns {{ stop: () => void }} stop: silence at once; `onended` is not called then
 */
export function playMelody(melody, { onended, AudioContext: Context = globalThis.AudioContext ?? globalThis.webkitAudioContext } = {}) {
    const { notes, seconds } = scheduleOf(melody)
    if (typeof Context !== 'function') throw new Error('no Web Audio here')
    const context = new Context()
    // a context made in a tap may still start suspended (Safari)
    context.resume?.()?.catch?.(() => {})
    const out = context.createGain()
    out.gain.value = VOLUME
    out.connect(context.destination)
    const start = context.currentTime + 0.08
    for (const note of notes) {
        for (const [multiple, level, ring] of PARTIALS) {
            const frequency = note.frequency * multiple
            if (frequency > 16000) continue
            const oscillator = context.createOscillator()
            const gain = context.createGain()
            oscillator.type = 'sine'
            oscillator.frequency.value = frequency
            const at = start + note.at
            gain.gain.setValueAtTime(0.0001, at)
            gain.gain.exponentialRampToValueAtTime(level, at + 0.006)
            gain.gain.exponentialRampToValueAtTime(0.0001, at + ring)
            oscillator.connect(gain)
            gain.connect(out)
            oscillator.start(at)
            oscillator.stop(at + ring + 0.05)
        }
    }
    let over = false
    const close = () => {
        over = true
        context.close?.()?.catch?.(() => {})
    }
    // the last note rings out before the box is put away
    const timer = setTimeout(() => {
        if (over) return
        close()
        onended?.()
    }, (seconds + 2.2) * 1000)
    return {
        stop() {
            if (over) return
            clearTimeout(timer)
            close()
        }
    }
}
