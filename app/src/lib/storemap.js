import { niceName } from './text.js'

// The store map: where each plan stands in the store, by aisle number and side.
// A plan keeps its own spot ({ aisle, side, pos }), so it travels with backups. An AFI set can carry a spot
// too; it shows on the map until a plan is made from it.

export const MIN_AISLES = 12
export const MAX_AISLE = 40
export const MAX_POS = 8 // spots along one side of an aisle, front to back

/** A spot with only sensible values, or null. side is L (left as you walk in) or R. */
export function cleanSpot(s) {
  if (!s || typeof s !== 'object') return null
  const aisle = Number(s.aisle)
  if (!Number.isInteger(aisle) || aisle < 1 || aisle > MAX_AISLE) return null
  const side = s.side === 'R' ? 'R' : 'L'
  const pos = Number(s.pos)
  return { aisle, side, ...(Number.isInteger(pos) && pos >= 1 && pos <= MAX_POS ? { pos } : {}) }
}

/** Where a plan shows on the map: its own spot, or its AFI set's (see mapLayout). null when not on the map. */
export function spotOf(layout, id) {
  for (const [aisle, list] of layout.byAisle) {
    const e = list.find((x) => x.kind === 'plan' && x.id === id)
    if (e) return { aisle, side: e.side, ...(e.pos ? { pos: e.pos } : {}) }
  }
  return null
}

export const spotLabel = (s) => (s ? `Aisle ${s.aisle}, ${s.side === 'R' ? 'right' : 'left'} side` : 'Not on the map')

/**
 * Everything on the map. plans: id -> plan; resets: the AFI sets in the store data.
 * Returns { count, byAisle: Map(aisle -> entries), unplaced: plans with no spot }.
 * An entry is { kind: 'plan' | 'afi', id, name, side, pos } and is sorted left side first, then front to back.
 */
export function mapLayout(plans, resets = []) {
  const byAisle = new Map()
  const unplaced = []
  const made = new Set()
  const add = (spot, e) => {
    if (!byAisle.has(spot.aisle)) byAisle.set(spot.aisle, [])
    byAisle.get(spot.aisle).push({ ...e, side: spot.side, pos: spot.pos || 0 })
  }
  // plans made from an AFI set before plans remembered their set are known by the name they were given
  const byName = new Map(resets.map((r) => [`${niceName(r.name)} (AFI ${r.date})`, r]))
  for (const p of Object.values(plans)) {
    const from = p.fromReset ? resets.find((r) => r.id === p.fromReset) : byName.get(p.name)
    if (from) made.add(from.id)
    const s = cleanSpot(p.spot) || (p.spot === undefined && from ? cleanSpot(from) : null)
    if (s) add(s, { kind: 'plan', id: p.id, name: p.name })
    else unplaced.push(p)
  }
  for (const r of resets) {
    const s = cleanSpot(r)
    if (s && !made.has(r.id)) add(s, { kind: 'afi', id: r.id, name: r.name })
  }
  for (const list of byAisle.values()) list.sort((a, b) => a.side.localeCompare(b.side) || a.pos - b.pos || a.name.localeCompare(b.name))
  unplaced.sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''))
  const count = Math.max(MIN_AISLES, ...byAisle.keys())
  return { count, byAisle, unplaced }
}

/** The next free spot along one side of an aisle (1 = nearest the front). */
export function nextPos(layout, aisle, side) {
  const taken = new Set((layout.byAisle.get(aisle) || []).filter((e) => e.side === side).map((e) => e.pos))
  for (let p = 1; p <= MAX_POS; p++) if (!taken.has(p)) return p
  return MAX_POS
}
