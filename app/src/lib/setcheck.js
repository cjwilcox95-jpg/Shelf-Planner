// Set Check: walk a set with the phone, top shelf first, left to right, and mark each product
// here, missing or in the wrong spot. The last check of each plan is kept on the phone.

import { positions } from './plan.js'

export const RESULTS = ['ok', 'miss', 'wrong']

/** Products to walk, in order: top shelf first, then left to right. Empty spaces are skipped. */
export function walkOrder(plan) {
  const out = []
  const n = plan.shelves.length
  for (let k = n - 1; k >= 0; k--) {
    const s = plan.shelves[k]
    const pos = positions(s.items)
    for (const i of s.items) if (i.kind !== 'gap') out.push({ uid: i.uid, item: i, shelf: k + 1, shelfId: s.id, pos: pos.get(i.uid), top: k === n - 1, bottom: k === 0 })
  }
  return out
}

/** Counts for a finished or partly finished walk. results: uid -> 'ok' | 'miss' | 'wrong'. */
export function tally(order, results) {
  const t = { total: order.length, done: 0, ok: 0, miss: 0, wrong: 0 }
  for (const e of order) {
    const r = results[e.uid]
    if (!RESULTS.includes(r)) continue
    t.done++
    t[r]++
  }
  return t
}

/** A plain-text list of what to fix, to paste into a text or a note. name(item) gives a product's name. */
export function fixList(planName, order, results, name) {
  const lines = order.filter((e) => results[e.uid] === 'miss' || results[e.uid] === 'wrong')
    .map((e) => `${results[e.uid] === 'miss' ? 'MISSING' : 'WRONG SPOT'}: ${name(e.item)}${e.item.size ? ` ${e.item.size}` : ''}, UPC ${e.item.upc || 'none'}, shelf ${e.shelf} #${e.pos}`)
  return [`${planName}: Set Check`, ...(lines.length ? lines : ['Everything is in its spot.'])].join('\n')
}

/** A saved check with only known values, or null. */
export function cleanCheck(c) {
  if (!c || typeof c !== 'object' || typeof c.at !== 'string') return null
  const results = {}
  for (const [uid, r] of Object.entries(c.results || {})) if (RESULTS.includes(r)) results[uid] = r
  return { at: c.at, results }
}
