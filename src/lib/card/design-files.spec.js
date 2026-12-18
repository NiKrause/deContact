import { describe, expect, it } from 'vitest'
import { designsFromFiles, nameOfFile } from './design-files.js'
import { designOf } from './design-set.js'
import { textsOf } from '../card-template/import.js'

const svg = ({ width = 850, height = 550, name = 'Elena Goldner', id = 'dc-fn', colour = '#102030' } = {}) =>
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}"><rect width="${width}" height="${height}" fill="${colour}"/><text ${id ? `id="${id}" ` : ''}x="40" y="80">${name}</text></svg>`

describe('nameOfFile', () => {
    it('calls a design after its file', () => {
        expect(nameOfFile('golden-strings.svg')).toBe('Golden Strings')
        expect(nameOfFile('laser_harp 2077.SVG')).toBe('Laser Harp 2077')
        expect(nameOfFile('C:\\designs\\neon-riff.svg')).toBe('Neon Riff')
        expect(nameOfFile('harp-portrait.svg')).toBe('Harp')
        expect(nameOfFile('.svg')).toBe('')
    })
})

describe('designsFromFiles', () => {
    it('makes a design of each file, in their order, with keys of their own', () => {
        const { designs, problems } = designsFromFiles([
            { name: 'golden-strings.svg', text: svg({ colour: '#111111' }) },
            { name: 'neon-riff.svg', text: svg({ colour: '#222222' }) },
            { name: 'midnight-sax.svg', text: svg({ colour: '#333333' }) }
        ])
        expect(problems).toEqual([])
        expect(designs.map((it) => [it.of, it.name, it.template.variants.length])).toEqual([
            ['file:1', 'Golden Strings', 1],
            ['file:2', 'Neon Riff', 1],
            ['file:3', 'Midnight Sax', 1]
        ])
        // what a set and a collection take: each is a design as they check it
        for (const design of designs) expect(designOf(design)).toBeTruthy()
    })

    it('names a file that is no design and takes the others', () => {
        const { designs, problems } = designsFromFiles([
            { name: 'notes.svg', text: 'not an svg at all' },
            { name: 'golden-strings.svg', text: svg() },
            { name: 'empty.svg', text: '' }
        ])
        expect(problems).toEqual(['notes.svg', 'empty.svg'])
        expect(designs.map((it) => it.name)).toEqual(['Golden Strings'])
    })

    it('takes two files that differ in their format alone as the two formats of one design', () => {
        const { designs } = designsFromFiles([
            { name: 'harp-landscape.svg', text: svg() },
            { name: 'harp-portrait.svg', text: svg({ width: 550, height: 850 }) },
            { name: 'sax-quer.svg', text: svg({ colour: '#444444' }) },
            { name: 'sax-hoch.svg', text: svg({ width: 550, height: 850, colour: '#444444' }) }
        ])
        expect(designs.map((it) => [it.name, it.template.variants.length])).toEqual([
            ['Harp', 2],
            ['Sax', 2]
        ])
    })

    it('keeps two files of the same format apart, whatever their names say', () => {
        const { designs } = designsFromFiles([
            { name: 'harp-landscape.svg', text: svg({ colour: '#555555' }) },
            { name: 'harp-quer.svg', text: svg({ colour: '#666666' }) },
            { name: 'harp-portrait.svg', text: svg({ width: 550, height: 850 }) }
        ])
        // the portrait goes to the first; the second landscape is a design of its own
        expect(designs.map((it) => it.template.variants.length)).toEqual([2, 1])
    })

    it('takes the same drawing once', () => {
        const { designs } = designsFromFiles([
            { name: 'a.svg', text: svg() },
            { name: 'b.svg', text: svg() }
        ])
        expect(designs).toHaveLength(1)
    })

    it('binds a text that says one of our own values to its field', () => {
        const { designs } = designsFromFiles([{ name: 'mine.svg', text: svg({ id: '', name: 'Alice Wolkenfabrik' }) }], { firstName: 'Alice', lastName: 'Wolkenfabrik' })
        expect(textsOf(designs[0].template.variants[0]).map((text) => text.field)).toContain('fn')
    })

    it('gives files added later keys of their own', () => {
        const first = designsFromFiles([{ name: 'a.svg', text: svg({ colour: '#777777' }) }])
        const second = designsFromFiles([{ name: 'b.svg', text: svg({ colour: '#888888' }) }], undefined, { taken: first.designs.map((it) => it.of) })
        expect(second.designs[0].of).toBe('file:2')
    })

    it('never throws on what is no list of files', () => {
        expect(designsFromFiles(undefined)).toEqual({ designs: [], problems: [] })
        expect(designsFromFiles([null]).problems).toEqual([''])
    })
})
