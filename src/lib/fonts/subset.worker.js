/**
 * The font subsetter (harfbuzz.js) in a Web Worker, so that cutting a font of several
 * megabytes does not stop the page. HarfBuzz's WebAssembly is loaded from the app's own host,
 * once, when the first font is cut: the page's policy allows compiling it
 * (`'wasm-unsafe-eval'`, src/lib/csp.js), and nothing else.
 *
 * A message `{ id, font, codePoints }` is answered with `{ id, subset }` or `{ id, error }`.
 */
import wasmUrl from 'harfbuzzjs/dist/harfbuzz-subset.wasm?url'
import { subsetFont } from './harfbuzz.js'

let harfbuzz
// not instantiateStreaming: a host may serve .wasm without its media type
const exportsOf = () =>
    (harfbuzz ??= fetch(wasmUrl)
        .then((response) => response.arrayBuffer())
        .then((bytes) => WebAssembly.instantiate(bytes, {}))
        .then(({ instance }) => instance.exports))

self.addEventListener('message', async ({ data }) => {
    const { id, font, codePoints } = data ?? {}
    try {
        const subset = subsetFont(await exportsOf(), new Uint8Array(font), codePoints)
        self.postMessage({ id, subset }, [subset.buffer])
    } catch (error) {
        self.postMessage({ id, error: error?.message ?? String(error) })
    }
})
