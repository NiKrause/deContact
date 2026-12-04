import { describe, expect, it } from 'vitest'
import { draftKey, formIdOf, isChanged, placeOfProblem } from './draft.js'

const card = () => ({ _id: 'a', own: true, firstName: 'Alice', lastName: 'Wolkenfabrik', organization: 'Wolkenfabrik GmbH', phones: [{ label: 'mobile', value: '+49 30 1234567' }] })

describe('the card in the form, against the one it started from', () => {
    it('is unchanged as loaded', () => {
        expect(isChanged(card(), draftKey(card()))).toBe(false)
    })
    it('an empty row, an empty field and spaces at an end are no change', () => {
        const baseline = draftKey(card())
        expect(isChanged({ ...card(), emails: [{ label: 'private', value: '' }] }, baseline)).toBe(false)
        expect(isChanged({ ...card(), title: '' }, baseline)).toBe(false)
        expect(isChanged({ ...card(), organization: 'Wolkenfabrik GmbH ' }, baseline)).toBe(false)
        expect(isChanged({ ...card(), phones: [...card().phones, { label: 'work', value: '' }] }, baseline)).toBe(false)
    })
    it('a field typed into, an entry added or removed, a design chosen are changes', () => {
        const baseline = draftKey(card())
        expect(isChanged({ ...card(), title: 'CTO' }, baseline)).toBe(true)
        expect(isChanged({ ...card(), emails: [{ label: 'private', value: 'alice@example.com' }] }, baseline)).toBe(true)
        expect(isChanged({ ...card(), phones: [] }, baseline)).toBe(true)
        expect(isChanged({ ...card(), template: { v: 1, builtin: 'bold' } }, baseline)).toBe(true)
        expect(isChanged({ ...card(), businessCards: [{ id: 'side-job', name: 'Side job' }] }, baseline)).toBe(true)
    })
    it('without a card to start from nothing counts as changed', () => {
        expect(isChanged(card(), undefined)).toBe(false)
    })
    it('a form is named by its card: the saved one by its id, a new one by whether it is our own', () => {
        expect(formIdOf(card())).toBe('a')
        expect(formIdOf({ own: true })).toBe('new-own')
        expect(formIdOf({ own: false })).toBe('new')
        expect(formIdOf({})).toBe('new')
        expect(formIdOf(undefined)).toBe('new')
    })
    it('a problem shows in the part of the form its field is in', () => {
        expect(placeOfProblem('title')).toEqual({ tab: 'details' })
        expect(placeOfProblem('phones.1.value')).toEqual({ tab: 'details' })
        expect(placeOfProblem('addresses.0.alt.ar.street')).toEqual({ tab: 'details' })
        expect(placeOfProblem('alt.ar.firstName')).toEqual({ tab: 'languages' })
        expect(placeOfProblem('businessCards.2.name')).toEqual({ tab: 'cards', index: 2 })
        expect(placeOfProblem('businessCards')).toEqual({ tab: 'cards' })
    })
    it('never throws', () => {
        expect(typeof draftKey(undefined)).toBe('string')
        expect(typeof draftKey('no card')).toBe('string')
    })
})
