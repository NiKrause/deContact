import { describe, expect, it } from 'vitest'
import { problemWithBuild, problemWithServed, problemWithText } from './check-related-origins.mjs'

// vitest polyfills node:fs away; the real ones, for a built site in a temporary folder
const { mkdtempSync, mkdirSync, writeFileSync } = globalThis.process.getBuiltinModule('node:fs')
const { tmpdir } = globalThis.process.getBuiltinModule('node:os')
const { join } = globalThis.process.getBuiltinModule('node:path')

const origins = ['https://nikrause.github.io', 'https://kontakte.le-space.de']
const served = (status, type, body) => async () => new Response(body, { status, headers: { 'content-type': type } })

describe('the related origins of a passkey domain', () => {
    it('are exactly those of the instance, in any order', () => {
        expect(problemWithText(JSON.stringify({ origins: [...origins].reverse() }), origins)).toBeNull()
        expect(problemWithText(JSON.stringify({ origins: ['https://example.org', ...origins] }), origins)).toMatch(/expected/)
        expect(problemWithText('{', origins)).toBe('not JSON')
    })

    it('are in the build when named, and no file is there when none are', () => {
        const dir = mkdtempSync(join(tmpdir(), 'related-'))
        expect(problemWithBuild(dir, [])).toBeNull()
        expect(problemWithBuild(dir, origins)).toMatch(/missing/)
        mkdirSync(join(dir, '.well-known'))
        writeFileSync(join(dir, '.well-known/webauthn'), JSON.stringify({ origins }))
        expect(problemWithBuild(dir, origins)).toBeNull()
        expect(problemWithBuild(dir, [])).toMatch(/names no related origins/)
    })

    it('are served as application/json, as a browser accepts them', async () => {
        const body = JSON.stringify({ origins })
        expect(await problemWithServed('https://kontakt.nicokrause.com', origins, served(200, 'application/json', body))).toBeNull()
        expect(await problemWithServed('https://nikrause.github.io', origins, served(200, 'application/octet-stream', body))).toMatch(/Content-Type/)
        expect(await problemWithServed('https://kontakt.nicokrause.com', origins, served(301, 'text/html', ''))).toMatch(/status 301/)
    })
})
