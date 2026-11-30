/**
 * Cutting a font down to the characters a business card shows (docs/business-card-templates.md,
 * Fonts): HarfBuzz's subsetter (`hb-subset`, harfbuzzjs), which keeps the OpenType layout
 * tables (GSUB, GPOS) that Arabic, Devanagari, Thai and every other complex script need.
 *
 * Pure: it is given the WebAssembly module's exports, so the tests run it in Node and the app
 * in a Web Worker (subset.worker.js). It reads TrueType and OpenType fonts (TTF, OTF); WOFF and
 * WOFF2 are compressed, which HarfBuzz does not undo.
 */

/** what a font file starts with: TrueType, OpenType (CFF), Apple's TrueType */
const SFNT = [[0x00, 0x01, 0x00, 0x00], [0x4f, 0x54, 0x54, 0x4f], [0x74, 0x72, 0x75, 0x65]]
const COMPRESSED = [[0x77, 0x4f, 0x46, 0x46], [0x77, 0x4f, 0x46, 0x32]]
const startsWith = (bytes, magic) => magic.every((byte, i) => bytes[i] === byte)

/**
 * What kind of font the bytes are: 'ttf', 'otf' (CFF outlines), 'woff' (compressed, not read),
 * or undefined for no font.
 *
 * @param {Uint8Array} bytes
 * @returns {'ttf' | 'otf' | 'woff' | undefined}
 */
export function fontKindOf(bytes) {
    if (!(bytes instanceof Uint8Array) || bytes.length < 12) return undefined
    if (startsWith(bytes, SFNT[1])) return 'otf'
    if (startsWith(bytes, SFNT[0]) || startsWith(bytes, SFNT[2])) return 'ttf'
    if (COMPRESSED.some((magic) => startsWith(bytes, magic))) return 'woff'
    return undefined
}

/** HB_MEMORY_MODE_WRITABLE: HarfBuzz may use the copy in its memory as it is */
const WRITABLE = 2

/**
 * The font cut to `codePoints`, as TTF or OTF bytes like the font it came from.
 *
 * @param {any} hb the exports of harfbuzz-subset.wasm
 * @param {Uint8Array} font a TTF or OTF font
 * @param {Iterable<number>} codePoints the characters to keep
 * @returns {Uint8Array}
 */
export function subsetFont(hb, font, codePoints) {
    const kind = fontKindOf(font)
    if (kind === 'woff') throw new Error('a WOFF font: TTF or OTF expected')
    if (!kind) throw new Error('no font')
    const heap = () => new Uint8Array(hb.memory.buffer)
    const pointer = hb.malloc(font.byteLength)
    if (!pointer) throw new Error('no memory for the font')
    let face = 0
    let input = 0
    let subset = 0
    let result = 0
    try {
        heap().set(font, pointer)
        const blob = hb.hb_blob_create(pointer, font.byteLength, WRITABLE, 0, 0)
        face = hb.hb_face_create(blob, 0)
        hb.hb_blob_destroy(blob)
        input = hb.hb_subset_input_create_or_fail()
        if (!input) throw new Error('no subset input')
        const unicodes = hb.hb_subset_input_unicode_set(input)
        for (const codePoint of codePoints) hb.hb_set_add(unicodes, codePoint)
        subset = hb.hb_subset_or_fail(face, input)
        if (!subset) throw new Error('the font could not be cut')
        result = hb.hb_face_reference_blob(subset)
        const data = hb.hb_blob_get_data(result, 0)
        const length = hb.hb_blob_get_length(result)
        if (!length) throw new Error('the font could not be cut')
        return heap().slice(data, data + length)
    } finally {
        if (result) hb.hb_blob_destroy(result)
        if (subset) hb.hb_face_destroy(subset)
        if (input) hb.hb_subset_input_destroy(input)
        if (face) hb.hb_face_destroy(face)
        hb.free(pointer)
    }
}
