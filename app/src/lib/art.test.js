import { describe, expect, it } from 'vitest'
import { artBody, brandOf, cleanName, kindOf, prettySize } from './art.js'
import { upc12 } from '../components/Barcode.jsx'

describe('drawn package art', () => {
  it('knows the store brands and leaves them off the name', () => {
    expect(brandOf('FDC KETCHUP SQZ')).toBe('Food Club')
    expect(cleanName('FDC KETCHUP SQZ')).toBe('Ketchup Squeeze')
    expect(brandOf('CRAVN NUTS CASHEW CANSTR')).toBe("Crav'n")
    expect(cleanName('CRAVN NUTS CASHEW CANSTR')).toBe('Cashew Nuts')
  })
  it('takes an unknown brand from the first word', () => {
    expect(brandOf('VLASIC KOSHER DILL BABY WHOLE')).toBe('Vlasic')
    expect(cleanName('VLASIC KOSHER DILL BABY WHOLE')).toBe('Kosher Dill Baby Whole')
  })
  it('picks a package shape', () => {
    expect(kindOf('FDC KETCHUP SQZ')).toBe('bottle')
    expect(kindOf('CRAVN NUTS CASHEW CANSTR')).toBe('canister')
    expect(kindOf('GM CHEERIOS FAMILY SIZE', 'CEREAL')).toBe('cereal')
    expect(kindOf('DEL MONTE CUT GREEN BEANS', 'VEGETABLE CANNED')).toBe('can')
    expect(kindOf('LAYS POT CHIP CLASSIC', 'SALTY SNACK')).toBe('bag')
    expect(kindOf('VLASIC KOSHER DILL', 'PICKLE')).toBe('jar')
  })
  it('writes sizes the way a label does', () => {
    expect(prettySize('20 OZ')).toBe('20 oz')
    expect(prettySize('14.5')).toBe('14.5 oz')
  })
  it('draws every shape without broken numbers', () => {
    for (const [desc, scope] of [['FDC KETCHUP SQZ', ''], ['CRAVN NUTS CASHEW CANSTR', ''], ['GM CHEERIOS', 'CEREAL'], ['DEL MONTE CORN', 'VEGETABLE CANNED'],
      ['LAYS POT CHIP', 'SALTY SNACK'], ['VLASIC DILL', 'PICKLE'], ['KR MAC & CHS', 'DINNERS'], ['FDC PASTA CUP', 'PASTA']]) {
      const a = artBody({ id: 'x', desc, size: '10 OZ', scope, w: 3, h: 6 })
      expect(a.body).not.toMatch(/NaN|undefined/)
    }
  })
  it('escapes text from the product list', () => {
    expect(artBody({ id: 'x', desc: 'A & B <C>', size: '1', w: 3, h: 6 }).body).not.toMatch(/<C>/)
  })
})

describe('barcode digits', () => {
  it('adds the check digit to 11 digits and checks 12', () => {
    expect(upc12('03680016244')).toBe('036800162440')
    expect(upc12('036800162440')).toBe('036800162440')
    expect(upc12('036800162441')).toBe(null)
    expect(upc12('0036800162440')).toBe('036800162440')
  })
})
