import { describe, expect, it, vi } from 'vitest'
import { MAX_NOTES, frequencyOf, playMelody, scheduleOf } from './music-box.js'
import { EXTRAS } from './builtins.js'

describe('a melody for the music box', () => {
    it('gives every note its time and its pitch; a rest only takes time', () => {
        const { notes, seconds } = scheduleOf({ v: 1, bpm: 120, notes: 'A4:1 -:.5 C5:1.5 F#4:2 Bb3:1' })
        expect(notes.map((note) => note.at)).toEqual([0, 0.75, 1.5, 2.5])
        expect(notes.map((note) => note.seconds)).toEqual([0.5, 0.75, 1, 0.5])
        expect(notes[0].frequency).toBe(440)
        expect(notes[1].frequency).toBeCloseTo(523.25, 1)
        expect(notes[2].frequency).toBeCloseTo(369.99, 1)
        expect(notes[3].frequency).toBeCloseTo(233.08, 1)
        expect(seconds).toBe(3)
    })

    it('plays higher with transpose', () => {
        expect(scheduleOf({ v: 1, bpm: 60, transpose: 12, notes: 'A3:1' }).notes[0].frequency).toBe(440)
        expect(frequencyOf(60)).toBeCloseTo(261.63, 1)
    })

    it('reads nothing but notes: anything else is no melody', () => {
        for (const notes of ['', 'H4:1', 'C4', 'C4:0', 'C9:1', 'C4:1;alert(1)', 'C4:1e9', '<svg>:1']) {
            expect(() => scheduleOf({ v: 1, bpm: 100, notes }), notes).toThrow(/no melody/)
        }
        expect(() => scheduleOf({ v: 1, bpm: 100, notes: ['C4:1'] })).toThrow(/no melody/)
        expect(() => scheduleOf({ v: 1, bpm: 5, notes: 'C4:1' })).toThrow(/no melody/)
        expect(() => scheduleOf({ v: 1, bpm: 100, transpose: 99, notes: 'C4:1' })).toThrow(/transpose/)
        expect(() => scheduleOf(undefined)).toThrow(/no melody/)
    })

    it('"The First Nowell" has its three lines of eight bars in 3/4, and the upbeat before the first', () => {
        expect(scheduleOf({ ...EXTRAS['christmas-robin'].melody, bpm: 60 }).seconds).toBe(1 + 3 * 8 * 3)
    })

    it('the melodies in bars: after its upbeat, none ends in the middle of one', () => {
        // the beats of a bar, and of the upbeat the melody begins on
        const bars = { 'christmas-pipers': [3, 0.5], 'christmas-santons': [4, 0], 'christmas-kings': [2, 0], 'christmas-koliada': [2, 0] }
        for (const [id, [beats, upbeat]] of Object.entries(bars)) {
            const { seconds } = scheduleOf({ ...EXTRAS[id].melody, bpm: 60 })
            expect((seconds - upbeat) % beats, id).toBe(0)
        }
        expect(scheduleOf({ ...EXTRAS['christmas-pipers'].melody, bpm: 60 }).seconds).toBe(0.5 + 18 * 3)
        expect(scheduleOf({ ...EXTRAS['christmas-koliada'].melody, bpm: 60 }).seconds).toBe(2 * 8 * 2)
    })

    it('is neither endless nor huge', () => {
        expect(() => scheduleOf({ v: 1, bpm: 100, notes: Array(MAX_NOTES + 1).fill('C4:.25').join(' ') })).toThrow(/too many/)
        expect(() => scheduleOf({ v: 1, bpm: 30, notes: Array(40).fill('C4:4').join(' ') })).toThrow(/too long/)
    })

    it('the melodies of the app\'s own templates can be played, and are short', () => {
        const melodies = Object.values(EXTRAS).map((extras) => extras.melody).filter(Boolean)
        expect(melodies.length).toBeGreaterThan(0)
        for (const melody of melodies) {
            const { notes, seconds } = scheduleOf(melody)
            expect(notes.length).toBeGreaterThan(20)
            expect(seconds).toBeLessThan(60)
            // a music box plays high, and nothing a phone's speaker cannot play
            for (const note of notes) expect(note.frequency).toBeGreaterThan(250)
        }
    })

    it('"O du fröhliche" has its sixteen bars of four beats', () => {
        const { seconds } = scheduleOf({ ...EXTRAS['christmas-pyramid'].melody, bpm: 60 })
        expect(seconds).toBe(64)
    })

    it('"Ihr Kinderlein, kommet" has its four lines of eight bars in 2/4, each from its upbeat to the next', () => {
        const melody = EXTRAS['christmas-nativity'].melody
        // the last line ends on a long note instead of the next upbeat
        expect(scheduleOf({ ...melody, bpm: 60 }).seconds).toBe(3 * 8 + 8.5)
        const lines = melody.notes.split(/(?<=-:\.5) /)
        expect(lines).toHaveLength(4)
        for (const line of lines.slice(0, 3)) expect(scheduleOf({ ...melody, bpm: 60, notes: line }).seconds).toBe(8)
        // it ends where it is at home, an octave above the transposed C
        expect(scheduleOf(melody).notes.at(-1).frequency).toBeCloseTo(523.25, 1)
    })
})

describe('the music box', () => {
    /** a Web Audio context that only counts */
    function fakeAudio() {
        const made = { oscillators: [], closed: 0 }
        const param = () => ({ value: 0, setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() })
        class Context {
            currentTime = 0
            destination = {}
            resume = () => Promise.resolve()
            close = () => (made.closed++, Promise.resolve())
            createGain = () => ({ gain: param(), connect: vi.fn() })
            createOscillator = () => {
                const oscillator = { type: '', frequency: param(), connect: vi.fn(), start: vi.fn(), stop: vi.fn() }
                made.oscillators.push(oscillator)
                return oscillator
            }
        }
        return { Context, made }
    }

    it('plays every note once, says when it is over, and puts the box away', () => {
        vi.useFakeTimers()
        try {
            const { Context, made } = fakeAudio()
            const onended = vi.fn()
            playMelody({ v: 1, bpm: 60, notes: 'C5:1 E5:1 G5:1' }, { onended, AudioContext: Context })
            // three partials for each of the three notes
            expect(made.oscillators).toHaveLength(9)
            expect(made.oscillators.every((it) => it.start.mock.calls.length === 1 && it.stop.mock.calls.length === 1)).toBe(true)
            vi.advanceTimersByTime(3000)
            expect(onended).not.toHaveBeenCalled()
            vi.advanceTimersByTime(3000)
            expect(onended).toHaveBeenCalledTimes(1)
            expect(made.closed).toBe(1)
        } finally {
            vi.useRealTimers()
        }
    })

    it('is silent at once when stopped, and then says nothing more', () => {
        vi.useFakeTimers()
        try {
            const { Context, made } = fakeAudio()
            const onended = vi.fn()
            const playing = playMelody({ v: 1, bpm: 60, notes: 'C5:4 E5:4' }, { onended, AudioContext: Context })
            playing.stop()
            playing.stop()
            expect(made.closed).toBe(1)
            vi.advanceTimersByTime(60000)
            expect(onended).not.toHaveBeenCalled()
        } finally {
            vi.useRealTimers()
        }
    })

    it('says so where there is no Web Audio', () => {
        expect(() => playMelody({ v: 1, bpm: 60, notes: 'C5:1' }, { AudioContext: undefined })).toThrow()
    })
})
