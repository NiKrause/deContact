import { describe, expect, it, vi } from 'vitest'
import { shareFiles } from './share-card.js'

const picture = new File(['png'], 'Alice.png', { type: 'image/png' })
const vcard = new File(['vcard'], 'Alice.vcf', { type: 'text/vcard' })

describe('sharing a business card', () => {
    it('shares the picture and the vCard together where the share sheet takes both', async () => {
        const navigator = { canShare: () => true, share: vi.fn(async () => {}) }
        expect(await shareFiles([picture, vcard], { title: 'Alice', navigator })).toBe('shared')
        expect(navigator.share).toHaveBeenCalledWith({ files: [picture, vcard], title: 'Alice', text: undefined })
    })

    it('shares the picture alone where both cannot go together', async () => {
        const navigator = { canShare: ({ files }) => files.length === 1, share: vi.fn(async () => {}) }
        expect(await shareFiles([picture, vcard], { navigator })).toBe('shared')
        expect(navigator.share.mock.calls[0][0].files).toEqual([picture])
    })

    it('says so when the person closes the share sheet, and fails on anything else', async () => {
        const closed = Object.assign(new Error('closed'), { name: 'AbortError' })
        expect(await shareFiles([picture], { navigator: { canShare: () => true, share: async () => Promise.reject(closed) } })).toBe('cancelled')
        await expect(shareFiles([picture], { navigator: { canShare: () => true, share: async () => Promise.reject(new Error('denied')) } })).rejects.toThrow('denied')
    })
})
