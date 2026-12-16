import { describe, it, expect } from 'vitest'
import { cleanCheck, fixList, tally, walkOrder } from './setcheck.js'

const plan = {
  name: 'Ketchup',
  shelves: [
    { id: 's1', items: [{ uid: 'a', upc: '111111111111', facings: 2, size: '20 OZ' }, { uid: 'g', kind: 'gap', widthIn: 3 }, { uid: 'b', upc: '222222222222', facings: 1 }] },
    { id: 's2', items: [{ uid: 'c', upc: '333333333333', facings: 1 }] },
  ],
}

describe('Set Check', () => {
  it('walks the top shelf first, left to right, and skips empty spaces', () => {
    const o = walkOrder(plan)
    expect(o.map((e) => [e.uid, e.shelf])).toEqual([['c', 2], ['a', 1], ['b', 1]])
    expect(o[0].top).toBe(true)
    expect(o[2].bottom).toBe(true)
  })
  it('counts what was found', () => {
    const o = walkOrder(plan)
    expect(tally(o, { c: 'ok', a: 'miss', zzz: 'ok' })).toEqual({ total: 3, done: 2, ok: 1, miss: 1, wrong: 0 })
  })
  it('makes a list of what to fix', () => {
    const o = walkOrder(plan)
    const t = fixList('Ketchup', o, { c: 'ok', a: 'miss', b: 'wrong' }, (i) => `Item ${i.uid}`)
    expect(t.split('\n')).toEqual(['Ketchup: Set Check', 'MISSING: Item a 20 OZ, UPC 111111111111, shelf 1 #1', 'WRONG SPOT: Item b, UPC 222222222222, shelf 1 #2'])
    expect(fixList('K', o, { a: 'ok' }, () => '')).toBe('K: Set Check\nEverything is in its spot.')
  })
  it('keeps only known results when saved', () => {
    expect(cleanCheck({ at: '2026-12-16', results: { a: 'ok', b: 'bad' } })).toEqual({ at: '2026-12-16', results: { a: 'ok' } })
    expect(cleanCheck({})).toBeNull()
  })
})
