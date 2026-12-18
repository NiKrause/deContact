/**
 * Designs from SVG files, to share without laying each on a business card first (#321): a
 * card has room for one design of its own, so a maker with seven files had to overwrite the
 * designs of the cards she uses, and could not publish more than six at once.
 *
 * - Each file is read as an imported design is (card-template/import.js): cleaned, within its
 *   size, with its orientation. A file that cannot be read is named, the others are taken.
 * - A text that says one of our own values is bound to its field (bindByValue), as in the
 *   form. What a design was drawn with never leaves: sharing takes the values out
 *   (card-template/neutral.js, in design-set.js and publishDesignCollection).
 * - Two files that differ only in a format at the end of their names ("harp-portrait.svg",
 *   "harp-landscape.svg"; "-hoch", "-quer" too) and in their orientation are the two formats
 *   of one design.
 * - A design is called after its file ("golden-strings.svg" → "Golden Strings"); the dialog
 *   lets the maker change it.
 *
 * Nothing is saved: the designs live in the dialog until they are shared. Pure functions
 * (design-files.spec.js).
 */
import { MAX_DESIGN_NAME } from './design-set.js'
import { cut } from './text.js'
import { bindByValue, importDesign } from '../card-template/import.js'

/** a format named at the end of a file's name */
const FORMAT = /[-_ .](portrait|landscape|hoch|quer|hochformat|querformat)$/i

/** a file's name without its ending */
const stemOf = (fileName) => String(fileName ?? '').replace(/^.*[\\/]/, '').replace(/\.svgz?$/i, '')

/**
 * What a design is called after its file: "golden-strings.svg" → "Golden Strings".
 * @param {string} fileName
 * @returns {string}
 */
export function nameOfFile(fileName) {
    const words = stemOf(fileName).replace(FORMAT, '').split(/[-_\s]+/).filter(Boolean)
    return cut(words.map((word) => word.charAt(0).toLocaleUpperCase() + word.slice(1)).join(' '), MAX_DESIGN_NAME)
}

/**
 * Designs from files.
 *
 * @param {{ name: string, text: string }[]} files a file's name and what it says
 * @param {any} [card] our own card: a text that says one of its values is bound to its field
 * @param {{ taken?: Iterable<string> }} [options] taken: the keys in use, so that files added
 *   later get keys of their own
 * @returns {{ designs: { of: string, name: string, template: { v: 1, variants: string[] } }[], problems: string[] }}
 *   of: a key of its own (`file:<n>`), apart from a business card's id and the app's designs;
 *   problems: the names of the files that are no design
 */
export function designsFromFiles(files, card, { taken = [] } = {}) {
    const used = new Set(taken)
    const designs = []
    const problems = []
    /** by the name without its format: the design the two formats go into */
    const pairs = new Map()
    let n = 0
    const key = () => {
        do n += 1
        while (used.has(`file:${n}`))
        used.add(`file:${n}`)
        return `file:${n}`
    }
    for (const file of Array.isArray(files) ? files : []) {
        let design
        try {
            design = importDesign(String(file?.text ?? ''))
        } catch {
            problems.push(String(file?.name ?? ''))
            continue
        }
        const svg = bindByValue(design.svg, card ?? {}).svg
        const stem = stemOf(file.name)
        const base = FORMAT.test(stem) ? stem.replace(FORMAT, '').toLocaleLowerCase() : undefined
        const pair = base === undefined ? undefined : pairs.get(base)
        if (pair && pair.orientations.length === 1 && !pair.orientations.includes(design.orientation)) {
            pair.design.template.variants.push(svg)
            pair.orientations.push(design.orientation)
            continue
        }
        // the same drawing twice is one design
        if (designs.some((it) => it.template.variants.includes(svg))) continue
        const made = { of: key(), name: nameOfFile(file.name), template: { v: /** @type {1} */ (1), variants: [svg] } }
        designs.push(made)
        if (base !== undefined && !pair) pairs.set(base, { design: made, orientations: [design.orientation] })
    }
    return { designs, problems }
}
