import { describe, expect, it } from 'vitest'
import { MAX_LANGUAGES, altOf, inLanguage, languageFor, languageOf, languagesIn, withAlt } from './languages.js'

const FIELDS = ['firstName', 'lastName', 'organization', 'title']
const LENGTH = { firstName: 5, lastName: 100, organization: 100, title: 100 }

describe('a card in more than one language', () => {
    it('knows language tags as people use them on cards, nothing else', () => {
        expect(languageOf('ar')).toBe('ar')
        expect(languageOf(' zh-Hant ')).toBe('zh-hant')
        expect(languageOf('sr-Latn-RS')).toBe('sr-latn-rs')
        for (const tag of ['', 'a', 'arabic', '__proto__', 'de_DE', 'en-', 42, undefined]) expect(languageOf(tag)).toBe('')
    })

    it('reads the other languages checked: known tags and fields, text cut, the default left out', () => {
        const alt = altOf(
            {
                ar: { firstName: 'محمدعلي', lastName: 'عبد الله', devices: ['x'] },
                EN: { title: 'Director' },
                de: { firstName: 'Max' },
                xx_yy: { firstName: 'nope' },
                fr: 'not a record',
                es: { firstName: '   ' }
            },
            FIELDS,
            LENGTH,
            'de'
        )
        expect(alt).toEqual({ ar: { firstName: 'محمدع', lastName: 'عبد الله' }, en: { title: 'Director' } })
    })

    it(`reads at most ${MAX_LANGUAGES} languages and never throws`, () => {
        const many = Object.fromEntries(['ar', 'en', 'fr', 'es', 'it'].map((tag) => [tag, { firstName: tag }]))
        expect(Object.keys(altOf(many, FIELDS, LENGTH))).toEqual(['ar', 'en', 'fr'])
        for (const value of [null, [], 'x', 1, { ar: null }]) expect(() => altOf(value, FIELDS, LENGTH)).not.toThrow()
    })

    it('saves them cleaned, not cut and not dropped: problemsOf says what is too much', () => {
        const many = Object.fromEntries(['ar', 'en', 'fr', 'es'].map((tag) => [tag, { firstName: ` ${tag.repeat(10)} ` }]))
        const saved = withAlt(many, FIELDS)
        expect(Object.keys(saved)).toHaveLength(4)
        expect(saved.ar.firstName).toBe('ar'.repeat(10))
        expect(withAlt({ ar: { firstName: 'Müller' } }, FIELDS).ar.firstName).toBe('Müller')
    })

    it('shows a record in a language, the default where that language has nothing', () => {
        const card = { firstName: 'Mohammed', title: 'Director', alt: { ar: { firstName: 'محمد' } } }
        expect(inLanguage(card, 'ar')).toMatchObject({ firstName: 'محمد', title: 'Director' })
        expect(inLanguage(card, 'fr')).toBe(card)
        expect(inLanguage(card, '')).toBe(card)
        expect(languagesIn(card.alt)).toEqual(['ar'])
    })
})

describe('the languages the form offers', () => {
    it('are tags it reads, each once, and have names in the language on screen', async () => {
        const { LANGUAGE_CHOICES, languageName } = await import('./languages.js')
        expect(LANGUAGE_CHOICES.every((tag) => languageOf(tag) === tag)).toBe(true)
        expect(new Set(LANGUAGE_CHOICES).size).toBe(LANGUAGE_CHOICES.length)
        expect(languageName('ar', 'en')).toBe('Arabic')
        expect(languageName('ar', 'de')).toBe('Arabisch')
        expect(languageName('x-not-a-tag!', 'en')).toBe('x-not-a-tag!')
    })
})

describe('the language a reader gets a card in first', () => {
    const german = { lang: 'de', alt: { en: { title: 'Managing director' } } }

    it('is the reader’s own where the card has it, the default being one of them', () => {
        expect(languageFor(german, ['en-US'])).toBe('en')
        expect(languageFor(german, ['de-AT', 'en'])).toBe('')
        expect(languageFor(german, ['en', 'de'])).toBe('en')
    })

    it('walks the reader’s languages in their order: Arabic or English for a reader of German and English', () => {
        const card = { lang: 'ar', alt: { en: { firstName: 'Mohammed' } } }
        expect(languageFor(card, ['de-DE', 'en'])).toBe('en')
        expect(languageFor(card, ['ar-EG', 'en'])).toBe('')
    })

    it('is the default where the card has none of the reader’s languages, or only one language', () => {
        expect(languageFor(german, ['fr-FR', 'it'])).toBe('')
        expect(languageFor(german, [])).toBe('')
        expect(languageFor(german, undefined)).toBe('')
        expect(languageFor({ lang: 'de' }, ['en'])).toBe('')
        expect(languageFor({ lang: 'de', alt: {} }, ['en'])).toBe('')
        expect(languageFor(undefined, ['en'])).toBe('')
    })

    it('lets only the reader’s first language choose where the owner did not say what the default is in', () => {
        const card = { lang: '', alt: { en: { title: 'Director' } } }
        expect(languageFor(card, ['en-GB', 'de'])).toBe('en')
        // German may well be what the default is in
        expect(languageFor(card, ['de', 'en'])).toBe('')
    })

    it('tells Chinese in its two scripts apart, by the script or the region', () => {
        const card = { lang: 'zh-hans', alt: { 'zh-hant': { firstName: '陳' }, en: { firstName: 'Chan' } } }
        expect(languageFor(card, ['zh-TW'])).toBe('zh-hant')
        expect(languageFor(card, ['zh-Hant-HK'])).toBe('zh-hant')
        expect(languageFor(card, ['zh-CN'])).toBe('')
        expect(languageFor(card, ['zh'])).toBe('')
        expect(languageFor({ lang: 'en', alt: { 'zh-hant': { firstName: '陳' } } }, ['zh-CN', 'en'])).toBe('zh-hant')
    })

    it('ignores what is no language tag', () => {
        expect(languageFor(german, ['', null, 'not a tag', 'en'])).toBe('en')
    })
})
