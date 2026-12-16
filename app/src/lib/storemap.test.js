import { describe, it, expect } from 'vitest'
import { cleanSpot, mapLayout, nextPos, spotLabel, spotOf } from './storemap.js'
import { applyPlanAction, duplicatePlan, newPlan, planFromAfi } from './plan.js'
import { cleanCatalog, cleanPlan } from './clean.js'

describe('cleanSpot', () => {
  it('keeps an aisle number, a side and a place along the aisle', () => {
    expect(cleanSpot({ aisle: 6, side: 'R', pos: 3 })).toEqual({ aisle: 6, side: 'R', pos: 3 })
    expect(cleanSpot({ aisle: '4', side: 'x' })).toEqual({ aisle: 4, side: 'L' })
    expect(cleanSpot({ aisle: 0 })).toBeNull()
    expect(cleanSpot({ aisle: 2.5 })).toBeNull()
    expect(cleanSpot(null)).toBeNull()
    expect(spotLabel({ aisle: 6, side: 'R' })).toBe('Aisle 6, right side')
  })
})

describe('mapLayout', () => {
  const a = { ...newPlan({ name: 'Ketchup' }), spot: { aisle: 6, side: 'L', pos: 2 }, fromReset: 'sample-ketchup' }
  const b = { ...newPlan({ name: 'Chips' }), spot: { aisle: 14, side: 'R', pos: 1 } }
  const c = newPlan({ name: 'Loose plan' })
  const resets = [{ id: 'sample-ketchup', name: 'Ketchup', aisle: 6, side: 'L', pos: 2 }, { id: 'sample-cereal', name: 'Cereal', aisle: 6, side: 'L', pos: 1 }, { id: 'no-spot', name: 'Soup' }]
  const m = mapLayout({ [a.id]: a, [b.id]: b, [c.id]: c }, resets)
  it('puts plans and AFI sets in their aisles, without showing a set twice once it is a plan', () => {
    expect(m.count).toBe(14)
    expect(m.byAisle.get(6).map((e) => [e.kind, e.name])).toEqual([['afi', 'Cereal'], ['plan', 'Ketchup']])
    expect(m.byAisle.get(14)[0]).toMatchObject({ kind: 'plan', name: 'Chips', side: 'R', pos: 1 })
    expect(m.unplaced.map((p) => p.name)).toEqual(['Loose plan'])
  })
  it('finds the next free place along one side', () => {
    expect(nextPos(m, 6, 'L')).toBe(3)
    expect(nextPos(m, 6, 'R')).toBe(1)
  })
  it('finds an older plan made from an AFI set by its name, and shows it at the set\'s spot', () => {
    const old = newPlan({ name: 'Cereal (AFI 2026-09)' })
    const m2 = mapLayout({ [old.id]: old }, [{ id: 'sample-cereal', name: 'CEREAL', date: '2026-09', aisle: 4, side: 'R', pos: 2 }])
    expect(m2.byAisle.get(4)).toEqual([expect.objectContaining({ kind: 'plan', id: old.id, side: 'R', pos: 2 })])
    expect(m2.unplaced).toEqual([])
    expect(spotOf(m2, old.id)).toEqual({ aisle: 4, side: 'R', pos: 2 })
    const off = { ...old, spot: 'off' }
    expect(mapLayout({ [off.id]: off }, [{ id: 'sample-cereal', name: 'CEREAL', date: '2026-09', aisle: 4, side: 'R', pos: 2 }]).unplaced.length).toBe(1)
  })
  it('shows at least 12 aisles', () => {
    expect(mapLayout({}, []).count).toBe(12)
  })
})

describe('spots on plans', () => {
  it('a plan made from an AFI set takes its spot and remembers the set', () => {
    const p = planFromAfi({ id: 'sample-ketchup', name: 'KETCHUP', date: '2026-09', widthFt: 4, aisle: 6, side: 'L', pos: 3, shelves: [{ shelf: 1, depthIn: 20, items: [] }] })
    expect(p.spot).toEqual({ aisle: 6, side: 'L', pos: 3 })
    expect(p.fromReset).toBe('sample-ketchup')
  })
  it('can be moved or taken off the map, and a copy stays off it', () => {
    const p = applyPlanAction(newPlan(), { type: 'spot', spot: { aisle: 3, side: 'R' } })
    expect(p.spot).toEqual({ aisle: 3, side: 'R' })
    expect(duplicatePlan(p).spot).toBeUndefined()
    expect(applyPlanAction(p, { type: 'spot', spot: null }).spot).toBe('off')
    expect(cleanPlan({ ...p, spot: 'off' }).spot).toBe('off')
  })
  it('survive a backup, and bad spots are dropped', () => {
    const p = { ...newPlan(), spot: { aisle: 3, side: 'R', pos: 2 }, fromReset: 'x' }
    expect(cleanPlan(p).spot).toEqual({ aisle: 3, side: 'R', pos: 2 })
    expect(cleanPlan(p).fromReset).toBe('x')
    expect(cleanPlan({ ...p, spot: { aisle: 99 } }).spot).toBeUndefined()
  })
  it('AFI sets in the store data keep their aisle and side', () => {
    const c = cleanCatalog({ items: [], resets: [{ id: 'r', name: 'R', aisle: 6, side: 'L', pos: 3, shelves: [{ shelf: 1, items: [] }] }] })
    expect(c.resets[0]).toMatchObject({ aisle: 6, side: 'L', pos: 3 })
  })
})
