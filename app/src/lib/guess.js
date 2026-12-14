// Default dimension GUESSES. None of the store files has real product sizes, so every
// product starts with a guess based on its package type and its size (oz, lb, ...).
// Common types carry `points`: real packages with their makers' or standard sizes (Dec 2026).
// A size between two points is read between them; outside them, it grows by the type's `grow`
// (bottles mostly get taller, bags wider, cans every way).
// Guesses are always labeled "guess" and drawn dashed with a "~". Stage 3 makes this
// table editable and lets you replace any guess with a real measurement.

const LAUNDRY = /\b(LAUNDRY|BLEACH|FABRIC SOFTENER|STAIN|PREWASH)/
const CLEANING = /\b(LAUNDRY|BLEACH|STAIN|CLEANERS?|CLEANING|DISINFECT\w*|HOUSEHOLD|GLASS|FABRIC)/

/**
 * Package types, checked in order. `scope` (when set) must match the product's store
 * category names, so a laundry rule never catches, say, baking powder or snack packs. `ref` is a typical product of that type:
 * at `oz` ounces it is w x h x d inches. Other sizes are scaled by the cube root
 * of the size ratio (twice the volume -> about 1.26x each way).
 */
export const PACKAGE_TYPES = [
  // Sizes below marked * were refined from measurements of CJ's laundry-aisle photos (Oct 2026).
  { id: 'pouch', label: 'Pouch / bag of pods', words: /\b(POUCH|PCH|POU)\b/, ref: { oz: 5, w: 4.5, h: 7, d: 1.25 } },
  {
    // standard can sizes, diameter x height: 211x304, 211x400 picnic, 300x407, 303x406, 401x411 (No. 2 1/2), 603x700 (No. 10)
    id: 'can', label: 'Food can', words: /\b(CAN|CANS|CND|CANNED)\b/, cats: /\b(CANNED|SOUPS?)\b/, ref: { oz: 15, w: 3, h: 4.44, d: 3 },
    points: [
      { oz: 8, w: 2.69, h: 3.25, d: 2.69 }, { oz: 10.75, w: 2.69, h: 4, d: 2.69 }, { oz: 16, w: 3.19, h: 4.38, d: 3.19 },
      { oz: 28, w: 4.06, h: 4.69, d: 4.06 }, { oz: 106, w: 6.19, h: 7, d: 6.19 },
    ],
  },
  { id: 'dye', label: 'Fabric dye box or bottle', words: /\b(RIT|DYE)\b/, scope: /\bDYES?\b/, ref: { oz: 0, w: 2.7, h: 4.5, d: 1.5 } }, // *
  { id: 'podbag', label: 'Bag of laundry pods', words: /\b(FLINGS|FLNG|FLING)\b/, scope: LAUNDRY, ref: { oz: 0, w: 7.5, h: 9.5, d: 3 } }, // *
  { id: 'aerosol', label: 'Aerosol / spray can', words: /\b(STARCH|AEROSOL|AERSL|AER)\b/, ref: { oz: 20, w: 2.6, h: 9.6, d: 2.6 } }, // *
  { id: 'trigger', label: 'Trigger spray bottle', words: /\b(TRIGGER|TRIG|SPRAY|SPRY|SPR|FEBREZE)\b/, scope: CLEANING, ref: { oz: 22, w: 4.2, h: 10, d: 2.5 } }, // *
  { id: 'tub', label: 'Tub (pods, powders)', words: /\b(PODS|PDS|PACS|PACKS|TUB|OXI CLEAN|OXICLEAN|OXY|POWDER|PWD|PWDR)\b/, scope: LAUNDRY, ref: { oz: 48, w: 7.2, h: 6, d: 7.2 } }, // *
  { id: 'sheets', label: 'Box of dryer sheets', words: /\b(SHEETS?|SHTS?|SHT|DRYR|DRYER)\b/, scope: /\bSHEETS?\b/, ref: { oz: 0, w: 7.3, h: 5.5, d: 2.75 } }, // *
  {
    id: 'bleachjug', label: 'Bleach jug', // * 121 oz measured about 6 in wide, 10 in tall
    words: /\b(BLEACH|BLCH|CLORALEN|CLOROX|ALAMO)\b/,
    scope: /\bBLEACH\b/,
    ref: { oz: 121, w: 6, h: 10.2, d: 5 },
  },
  {
    id: 'squeeze', label: 'Squeeze bottle',
    words: /\b(SQZ|SQUEEZE|SQUEEZ|PLASTIC|PLSTC|INVERT|UPSIDE|EZ SQ|EZ SQZ|KETCHUP|MUSTARD|MSTRD|MUSTD|MAYO|MAYONNAISE|DISH|DISHWASHING)\b/,
    // Heinz 20 oz ketchup, 14 oz mustard and 38 oz ketchup, as Kraft Heinz lists them
    ref: { oz: 20, w: 3.69, h: 7.06, d: 2.22 },
    points: [{ oz: 14, w: 3.25, h: 6.46, d: 2.19 }, { oz: 38, w: 4.14, h: 9.45, d: 2.75 }],
    grow: { w: 0.2, h: 0.4, d: 0.3 },
  },
  {
    id: 'jug', label: 'Detergent / softener jug', // * 100 oz measured about 7.6 in wide, 10.5 in tall
    words: /\b(DETERGENT|DETERG|DTRGNT|DET|LIQ|LQ|LIQUID|LAUNDRY|LNDRY|SOFTENER|SOFTNER|SFTNR|SFNR|FAB SOFT|FABRIC|HEC|HE)\b/,
    scope: LAUNDRY,
    ref: { oz: 100, w: 7.6, h: 10.5, d: 4.6 },
  },
  {
    id: 'jar', label: 'Glass jar',
    words: /\b(GLASS|GLS|JAR|PICKLES?|DILLS?|SPEARS?|RELISH|OLIVES?|PEPPERS?|JALAPENOS?|PEPERONCINI|SALSA|GHERKINS?|OKRA|CAPERS|ARTICHOKE|PEANUT BUTTER|JELLY|JAM|PRESERVES)\b/,
    ref: { oz: 24, w: 3.4, h: 6.6, d: 3.4 },
    grow: { w: 0.3, h: 0.4, d: 0.3 },
  },
  {
    id: 'bottle', label: 'Bottle',
    words: /\b(BTL|BOTTLE|DRESSING|SAUCE|SCE|SYRUP|OIL|VINEGAR|JUICE|WATER|SODA|DRINK)\b/,
    // Kraft dressings, 8 and 24 fl oz, as Kraft Heinz lists them
    ref: { oz: 24, w: 3.8, h: 9.13, d: 2.46 },
    points: [{ oz: 8, w: 2.84, h: 6.81, d: 1.53 }],
    grow: { w: 0.25, h: 0.5, d: 0.25 },
  },
  {
    // Kraft Mac & Cheese 7.25 oz (Kraft Heinz) and an 18 oz cereal box (store's shipping size)
    id: 'box', label: 'Box', words: /\b(BOX|CEREAL|CRL|CRACKERS?|MIX|PASTA|MAC)\b/, cats: /\b(CEREALS?|BOX DINNERS?|CRACKERS?)\b/, ref: { oz: 18, w: 7.75, h: 12.75, d: 3.9 },
    points: [{ oz: 7.25, w: 3.52, h: 7.15, d: 1.58 }],
    grow: { w: 0.4, h: 0.4, d: 0.2 },
  },
  {
    // Lay's 8 oz and 13 oz bags (store's shipping sizes)
    id: 'bag', label: 'Bag', words: /\b(BAG|CHIPS?|SNACKS?|CANDY|POPCORN)\b/, cats: /\b(SALTY SNACKS?|CHIPS|POPCORN)\b/, ref: { oz: 8, w: 7.69, h: 13.05, d: 3.52 },
    points: [{ oz: 13, w: 10.24, h: 12.79, d: 4.35 }],
    grow: { w: 0.5, h: 0.1, d: 0.4 },
  },
  { id: 'other', label: 'Other', words: null, ref: { oz: 16, w: 3.5, h: 6, d: 3.5 } },
]

// Size -> ounces (fluid ounces and weight ounces are treated alike; this is a rough guess).
const TO_OZ = {
  OZ: 1, O: 1, FZ: 1, 'FL OZ': 1, 'FL O': 1, // O and FL O: the AFI sheet cuts some sizes short ("14.5 O")
  LB: 16, GL: 128, GAL: 128, QT: 32, PT: 16,
  LT: 33.8, L: 33.8, ML: 1 / 29.57, GR: 1 / 28.35, GM: 1 / 28.35, G: 1 / 28.35, KG: 35.27,
}

export function sizeInOz(sizeValue, uom) {
  const f = TO_OZ[(uom || '').toUpperCase()]
  return f && sizeValue > 0 ? sizeValue * f : null
}

/** Parse "20 OZ" / "64.00 OZ" when sizeValue/uom were not stored separately. */
export function parseSize(size) {
  const m = /^\s*(\d*\.?\d+)\s*([A-Za-z][A-Za-z ]*)?\s*$/.exec(size || '')
  return m ? { value: Number(m[1]), uom: (m[2] || '').trim().toUpperCase() } : { value: null, uom: null }
}

/**
 * The package type a product looks like, from its name (`text`) and its store category names (`scope`).
 * `types` lets you pass an edited table.
 */
export function packageTypeFor(text, types = PACKAGE_TYPES, scope = '') {
  const t = (text || '').toUpperCase()
  const sc = (scope || '').toUpperCase()
  return types.find((p) => p.words && p.words.test(t) && (!p.scope || p.scope.test(sc)))
    // nothing in the name: go by the store category ("VEGETABLES CANNED" -> can)
    || types.find((p) => p.cats && p.cats.test(sc))
    || types.find((p) => p.id === 'other') || types[types.length - 1]
}

/** The table with any numbers CJ has edited (saved as { typeId: { oz, w, h, d } }). */
/** Saved or imported guess edits: known package types only, sizes as sensible positive numbers. */
export function cleanGuessEdits(edits) {
  const out = {}
  if (!edits || typeof edits !== 'object') return out
  for (const p of PACKAGE_TYPES) {
    const e = edits[p.id]
    if (!e || typeof e !== 'object') continue
    const r = {}
    for (const k of ['w', 'h', 'd']) if (typeof e[k] === 'number' && e[k] > 0 && e[k] < 100) r[k] = e[k]
    if (typeof e.oz === 'number' && e.oz >= 0 && e.oz < 10000) r.oz = e.oz
    if (Object.keys(r).length) out[p.id] = r
  }
  return out
}

export function withEdits(edits = {}) {
  edits = cleanGuessEdits(edits)
  // an edited type uses CJ's numbers alone, so its real-package points no longer apply
  return PACKAGE_TYPES.map((p) => (edits[p.id] ? { ...p, ref: { ...p.ref, ...edits[p.id] }, original: p.ref, points: undefined, edited: true } : p))
}

const round = (x) => Math.round(x * 4) / 4 // nearest quarter inch

/**
 * Guess w/h/d for a product. `text` is the description plus its category names.
 * Returns { w, h, d, type, basis }.
 */
export function guessDims({ text, scope, sizeValue, uom, size }, { types = PACKAGE_TYPES, typeId } = {}) {
  const type = (typeId && types.find((p) => p.id === typeId)) || packageTypeFor(text, types, scope ?? text)
  let value = sizeValue
  let unit = uom
  if (value == null && size) ({ value, uom: unit } = parseSize(size))
  const oz = sizeInOz(value, unit)
  const pts = [type.ref, ...(type.points || [])].filter((p) => p.oz > 0).sort((a, b) => a.oz - b.oz)
  const label = type.label.toLowerCase()
  let dims = { w: type.ref.w, h: type.ref.h, d: type.ref.d }
  let basis = `typical ${label}`
  if (oz && pts.length) {
    const lo = pts[0], hi = pts[pts.length - 1]
    const near = pts.find((p) => Math.abs(p.oz - oz) / p.oz < 0.03)
    if (near) {
      dims = { w: near.w, h: near.h, d: near.d }
      basis = pts.length > 1 ? `${label}, ${near.oz === oz ? 'a' : 'close to a'} real ${near.oz} oz package` : `${label}, ${near.oz} oz`
    } else if (oz > lo.oz && oz < hi.oz) {
      // between two real packages: read along the line between them (by the log of the size)
      const i = pts.findIndex((p) => p.oz > oz)
      const a = pts[i - 1], b = pts[i]
      const t = Math.log(oz / a.oz) / Math.log(b.oz / a.oz)
      dims = Object.fromEntries(['w', 'h', 'd'].map((k) => [k, a[k] + (b[k] - a[k]) * t]))
      basis = `${label}, between real ${a.oz} and ${b.oz} oz packages`
    } else {
      // outside them: grow from the nearest one, each side by its own share of the change in size
      const from = oz <= lo.oz ? lo : hi
      const grow = type.grow || { w: 1 / 3, h: 1 / 3, d: 1 / 3 }
      dims = Object.fromEntries(['w', 'h', 'd'].map((k) => {
        const f = Math.min(2.5, Math.max(0.5, (oz / from.oz) ** grow[k]))
        return [k, from[k] * f]
      }))
      basis = `${label}, scaled from ${pts.length > 1 ? 'a real ' : ''}${from.oz} oz`
    }
  }
  return {
    w: Math.max(0.5, round(dims.w)),
    h: Math.max(0.5, round(dims.h)),
    d: Math.max(0.5, round(dims.d)),
    type: type.id,
    basis,
  }
}
