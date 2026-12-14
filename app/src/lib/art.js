// Drawn package art: what a product looks like until it has a photo.
// Each product gets a small drawing in the shape of its package (bottle, can, jar, bag, cereal box, cup, box),
// in its brand's colours, with its name and size printed on it like a label. Drawn once per product and size,
// then reused for every facing (an SVG <symbol> in one hidden <svg> at the end of the page).

const BRANDS = [
  ['FDC ', 'Food Club'], ['FC ', 'Food Club'], ['CRAVN', "Crav'n"], ['HNZ', 'Heinz'], ['HEINZ', 'Heinz'], ['HUNTS', "Hunt's"],
  ['RED GOLD', 'Red Gold'], ['WHATABURGER', 'Whataburger'], ['DEL MONTE', 'Del Monte'], ['DM ', 'Del Monte'], ['FRENCHS', "French's"],
  ['GRIFFIN', "Griffin's"], ['GULDENS', "Gulden's"], ['GREY POUPON', 'Grey Poupon'], ['BUSHS', "Bush's"], ['GM ', 'General Mills'],
  ['KLG', "Kellogg's"], ['POST ', 'Post'], ['HMB HELPER', 'Hamburger Helper'], ['KR ', 'Kraft'], ['KRAFT', 'Kraft'], ['VEL ', 'Velveeta'],
  ['CAMPBELLS', "Campbell's"], ['GREEN GIANT', 'Green Giant'], ['QUAKER', 'Quaker'], ['NABISCO', 'Nabisco'], ['LAYS', "Lay's"],
  ['FRITO', 'Frito-Lay'], ['DORITOS', 'Doritos'], ['PRINGLES', 'Pringles'], ['HELLMANNS', "Hellmann's"], ['JIF', 'Jif'],
  ['SMUCKERS', "Smucker's"], ['FOLGERS', 'Folgers'], ['MAXWELL', 'Maxwell House'], ['COKE', 'Coca-Cola'], ['PEPSI', 'Pepsi'],
]
const BRAND_PREFIX = {
  'Food Club': /^(FDC|FC)\s+/, "Crav'n": /^CRAVN\s+/, Heinz: /^(HNZ|HEINZ)\s+/, "Hunt's": /^HUNTS\s+/, 'Red Gold': /^RED GOLD\s+/,
  Whataburger: /^WHATABURGER\s+/, 'Del Monte': /^(DEL MONTE|DM)\s+/, "French's": /^FRENCHS\s+/, "Griffin's": /^GRIFFIN\s+/,
  "Gulden's": /^GULDENS\s+/, 'Grey Poupon': /^GREY POUPON\s+/, "Bush's": /^BUSHS\s+/, 'General Mills': /^GM\s+/, "Kellogg's": /^KLG\s+/,
  Post: /^POST\s+/, 'Hamburger Helper': /^HMB HELPER\s+/, Kraft: /^(KR|KRAFT)\s+/,
}
/** Store brands: Food Club and Crav'n. */
export const STORE_BRANDS = new Set(['Food Club', "Crav'n"])

export function brandOf(desc) {
  const d = String(desc || '').toUpperCase()
  for (const [p, b] of BRANDS) if (d.startsWith(p)) return b
  const w = d.split(' ')[0] || ''
  return w.charAt(0) + w.slice(1).toLowerCase()
}

const PHR = [
  [/SHREDE?D WHT|SHRDED WHEAT/g, 'SHREDDED WHEAT'], [/SHRDED|SHREDED/g, 'SHREDDED'], [/UPSIDE DO?WN|EASY SQZ INVERT|INVERT/g, 'UPSIDE-DOWN'],
  [/BRN SUGAR HCK/g, 'BROWN SUGAR HICKORY'], [/CRM STL|CREAM STYLE/g, 'CREAM STYLE'], [/REST STY/g, 'RESTAURANT STYLE'], [/L SLT/g, 'LOW SALT'],
  [/HLVS ?\/ ?PCS/g, 'HALVES & PIECES'], [/HNY NUT/g, 'HONEY NUT'], [/SEA SLT VINE/g, 'SEA SALT VINEGAR'], [/POT CHI?P/g, 'POTATO CHIP'],
  [/POT CRISP/g, 'POTATO CRISPS'], [/PET POIS 1 SIEVE/g, 'PETITE'], [/2 SIEVE/g, ''], [/\bPLASTIC\b/g, ''], [/\bCANNED\b/g, ''],
  [/\bCAN\b(?! TOM)/g, ''], [/\b2\/6 ?PP\b/g, ''], [/\bFAMILY SIZE\b/g, 'FAMILY'], [/\b\d+(\.\d+)? ?OZ\b/g, ''], [/\bCEREAL\b/g, ''],
  [/\bBTL\b/g, ''], [/^DINNER /, ''], [/^NUTS PISTACH/, 'PISTACH'], [/^NUTS (.*)$/, '$1 NUTS'], [/ \d+\.\d+$/, ''],
]
const TOK = {
  SQZ: 'Squeeze', KTL: 'Kettle', KETL: 'Kettle', HNY: 'Honey', MST: 'Mustard', ORG: 'Original', ORIG: 'Original', 'ORIG.': 'Original',
  REST: 'Restaurant', CANSTR: '', CHP: 'Chip', TORT: 'Tortilla', TRI: 'Triangle', WHT: 'White', KRN: 'Kernel', WK: 'Whole Kernel',
  DCD: 'Diced', PCS: 'Pieces', LS: 'Lightly Salted', DLX: 'Deluxe', CHS: 'Cheese', CHSE: 'Cheese', CHSY: 'Cheesy', SKLLET: 'Skillet',
  HMBRGR: 'Hamburger', CINN: 'Cinnamon', CIN: 'Cinnamon', TST: 'Toast', FRT: 'Fruit', RABOW: 'Rainbow', FRSTD: 'Frosted', TOSTD: 'Toasted',
  MPLE: 'Maple', BKD: 'Baked', BAK: 'Baked', JAL: 'Jalapeño', WHLE: 'Whole', WHL: 'Whole', DRK: 'Dark', BF: 'Beef', STROG: 'Stroganoff',
  BRKFST: 'Breakfast', PSTA: 'Pasta', DBL: 'Double', BRGR: 'Burger', MEX: 'Mexican', SC: 'Sour Cream', GRN: 'Green', RD: 'Red', W: 'w/',
  HBO: 'Honey Bunches of Oats', BTR: 'Butter', NSA: 'No Salt Added', SWT: 'Sweet', CHED: 'Cheddar', MAC: 'Mac', AND: '&', N: '&',
  SLT: 'Salt', VINE: 'Vinegar', MARSH: 'Marshmallow', CRNCHY: 'Crunchy', SMKD: 'Smoked', PK: 'Pack',
}
const ACR = new Set(['BBQ', 'XL', 'XXL', 'TV', 'USA', 'PB', 'OK'])

/** "FDC KETCHUP SQZ" -> "Ketchup Squeeze" (the brand is printed separately). */
export function cleanName(desc, brand = brandOf(desc)) {
  let s = String(desc || '').toUpperCase()
  const pre = BRAND_PREFIX[brand]
  const known = BRANDS.find(([p]) => s.startsWith(p))
  if (pre) s = s.replace(pre, '')
  else if (known) s = s.slice(known[0].length).trim() || s
  else if (s.split(/\s+/).length > 2) s = s.replace(/^\S+\s+/, '') // the brand is the first word, printed on its own
  for (const [r, t] of PHR) s = s.replace(r, t)
  return s.split(/\s+/).filter(Boolean)
    .map((w) => (w in TOK ? TOK[w] : /\d/.test(w) || ACR.has(w) ? w : w.charAt(0) + w.slice(1).toLowerCase()))
    .filter(Boolean).join(' ').replace(/\s+/g, ' ').replace(/ & & /g, ' & ').trim()
}

export const prettySize = (s) => {
  let t = String(s || '').trim()
  if (/^[\d.]+ ?O$/.test(t)) t = t.replace(/ ?O$/, ' OZ')
  if (/^[\d.]+$/.test(t)) t += ' OZ'
  return t.replace(/\bOZ\b/, 'oz').replace(/\bLB\b/, 'lb').replace(/\bCT\b/, 'ct')
}

/** Which package shape to draw. */
export function kindOf(desc, scope = '') {
  const d = String(desc || '').toUpperCase()
  const c = String(scope || '').toUpperCase()
  if (/KETCHUP|MUSTARD|SQZ|SQUEEZE/.test(d) && !/POUPON|SPICY BROWN|GULDENS/.test(d)) return 'bottle'
  if (/POUPON|SPICY BROWN|GULDENS|\bJAR\b|PEANUT BUTTER|JELLY|JAM|SALSA|MAYO|PICKLE|RELISH|OLIVE/.test(d) || /PEANUT BUTTER|PICKLE|SALAD DRESS/.test(c)) return 'jar'
  if (/CANSTR/.test(d) || (/^CRAVN NUTS/.test(d) && !/IN SHELL/.test(d))) return 'canister'
  if (/\bCUP\b/.test(d) && /PASTA|SOUP/.test(c)) return 'cup'
  if (/CHIP|CHP|PRETZEL|TORT|IN SHELL|PORK RIND|POPCORN|CURLS|PUFFS|JERKY|CANDY|COOKIE/.test(d) || /SALTY SNACK|CANDY|CHIP/.test(c)) return 'bag'
  if (/VEGETABLE|FRUITS? CANNED|MEATS? CANNED|SOUP|INSTITUTIONAL|MEXICAN|FROZEN/.test(c) && !/FROZEN/.test(c)) return 'can'
  if (/BEANS|CORN GOLDEN|SOUP|CHILI|\bCAN\b/.test(d)) return 'can'
  if (/BREAKFAST|CEREAL/.test(c) && /FLAKES|FAMILY|GIANT|CHEERIOS|LOOPS|PEBBLES|CRUNCH|KRISPIES|CHARMS|O'S|OATS|BRAN|SQUARES|RINGS|POPS|JACKS|KIX|CEREAL|WHEAT|RICE/.test(d)) return 'cereal'
  if (/WATER|SOFT DRINK|JUICE|DRINK|SYRUP|VINEGAR|SAUCE|DRESSING|OIL/.test(c) || /\bSAUCE\b|\bOIL\b|SYRUP|VINEGAR/.test(d)) return 'bottle'
  return 'box'
}

const BSTYLE = {
  'Food Club': ['#d3122d', '#ffffff', '#7d0a19'], "Crav'n": ['#1d1b20', '#ff7a12', '#000000'], Heinz: ['#c4161c', '#f6f0e1', '#7a0c10'],
  "Hunt's": ['#b31b1b', '#ffffff', '#5a0d0d'], 'Red Gold': ['#9e1b32', '#f3b512', '#580f1c'], Whataburger: ['#f26f21', '#ffffff', '#a34410'],
  'Del Monte': ['#0b6a3b', '#ffd21f', '#04361d'], "French's": ['#d5261e', '#ffd400', '#7d140f'], "Griffin's": ['#6e2a1f', '#f4d03f', '#3b140e'],
  "Gulden's": ['#7b4a1e', '#f2e1b8', '#3f250d'], 'Grey Poupon': ['#1c3a2a', '#d4b26a', '#0b1d14'], "Bush's": ['#8a1e1e', '#f4c542', '#4a0e0e'],
  'General Mills': ['#0a4fa3', '#ffffff', '#052a59'], "Kellogg's": ['#d41c25', '#ffffff', '#7a0e14'], Post: ['#062a6b', '#ffcd00', '#02143a'],
  'Hamburger Helper': ['#e2231a', '#ffd200', '#83110c'], Kraft: ['#0059b8', '#ffffff', '#032f63'], Velveeta: ['#f7b500', '#c8102e', '#9b6d00'],
}
function hashHue(s) {
  let h = 0
  for (const ch of String(s)) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  return h % 360
}
/** [main, label, dark] colours for a brand. Brands without their own colours get steady ones from their name. */
export function brandColors(b) {
  if (BSTYLE[b]) return BSTYLE[b]
  const h = hashHue(b)
  return [`hsl(${h} 55% 38%)`, '#ffffff', `hsl(${h} 60% 20%)`]
}
const CC = [
  [/KETCHUP/, '#b3141c'], [/SPICY BROWN|GULDENS/, '#8a5a1c'], [/POUPON|DIJON/, '#c59b2b'], [/MUSTARD/, '#f2c200'], [/GREEN BEAN/, '#4b8a2a'],
  [/PEAS (AND|&) CARROTS/, '#7aa63a'], [/CARROT/, '#ee7d1a'], [/PEA/, '#5ba52c'], [/CORN/, '#f3c623'], [/BEET/, '#8b1e4b'],
  [/POTATO(?!.*CHIP)/, '#d6b98a'], [/MIXED VEG/, '#6aa84f'], [/MUSHROOM/, '#b8936a'], [/SAUERKRAUT/, '#e3d8a1'],
  [/BAKED BEAN|BAK BEAN|BKD BEAN|PORK AND BEANS/, '#8d4a1e'], [/BBQ/, '#a5381c'], [/JAL/, '#3f8f2f'], [/MESQUITE/, '#7a4a2a'],
  [/VINE/, '#2f7fb8'], [/RIPPLE/, '#e0a31a'], [/NACHO/, '#f08a00'], [/LIME/, '#7cc242'], [/RANCH/, '#2e8b57'], [/WHITE|WHT/, '#efe6cf'],
  [/YELLOW/, '#f4c542'], [/PRETZEL/, '#b5651d'], [/CASHEW/, '#e3c07a'], [/PISTACH/, '#8fb04a'], [/HONEY/, '#e5a823'],
  [/NUTS|PEANUT/, '#c48a4a'], [/CHIP|CRISP/, '#f5c24c'], [/FROSTED/, '#1e73be'], [/CORN FLAKE/, '#f2b318'], [/RAISIN/, '#6b2c91'],
  [/CRISP RICE|RICE KRISP/, '#2a9df4'], [/CHEERIOS/, '#f7d117'], [/CINN|CIN TOAST/, '#c98b4a'], [/LUCKY/, '#2e9e47'], [/KIX/, '#e8463a'],
  [/FROOT|RAINBOW|RABOW|FRT/, '#ff4f9a'], [/APPLE/, '#e4002b'], [/POPS/, '#f7c600'], [/COCOA/, '#5a2d0c'], [/FRUITY/, '#ff5ea8'],
  [/BRAN/, '#8a5a2b'], [/SHRED/, '#c49a6c'], [/LASAGN/, '#c0392b'], [/CHILI/, '#b22222'], [/STROG/, '#c9a36b'],
  [/SALISBURY|BEEF/, '#7a3b1e'], [/CHEESEBURGER|HMBRGR/, '#e8932b'], [/MAC|SHELLS|CHEESE|CHS/, '#f68b1f'],
  [/SALSA/, '#c8381f'], [/PICKLE|RELISH/, '#5c8a2a'], [/HOT SAUCE/, '#d4241b'], [/STEAK SAUCE/, '#4a2214'],
]
/** The colour of what is inside (ketchup red, corn yellow…), so neighbours on a shelf look different. */
export function contentsColor(desc) {
  const d = String(desc || '').toUpperCase()
  for (const [r, c] of CC) if (r.test(d)) return c
  return `hsl(${hashHue(d)} 55% 50%)`
}
function shade(hex, a) {
  if (!hex.startsWith('#')) return hex
  const n = parseInt(hex.slice(1), 16)
  let r = n >> 16
  let g = (n >> 8) & 255
  let b = n & 255
  const f = a < 0 ? 0 : 255
  const t = Math.abs(a)
  r = Math.round((f - r) * t + r)
  g = Math.round((f - g) * t + g)
  b = Math.round((f - b) * t + b)
  return `rgb(${r},${g},${b})`
}
function lum(hex) {
  if (!hex.startsWith('#')) return 0.4
  const n = parseInt(hex.slice(1), 16)
  return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255
}

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
const f1 = (n) => (Math.round(n * 10) / 10).toString()

/** Text squeezed to fit a width, like a printed label. */
function T(x, y, sz, txt, fill, max, wt = 700, fam = 'Barlow Condensed', extra = '') {
  txt = String(txt)
  if (!txt) return ''
  const est = txt.length * sz * (fam === 'Barlow' ? 0.55 : 0.47)
  const fit = est > max ? ` textLength="${f1(max)}" lengthAdjust="spacingAndGlyphs"` : ''
  return `<text x="${f1(x)}" y="${f1(y)}" font-size="${f1(sz)}" font-family="${fam},Barlow,Arial Narrow,sans-serif" font-weight="${wt}" fill="${fill}" text-anchor="middle"${fit} ${extra}>${esc(txt)}</text>`
}

/** The name in one or two lines for the label. */
export function artWords(desc, brand) {
  const n = cleanName(desc, brand).replace(/\b(Family|Giant)\b/g, '').replace(/\s+/g, ' ').trim()
  const w = n.split(' ')
  if (n.length <= 15 || w.length <= 2) return [n, '']
  let k = 2
  while (k < w.length - 1 && /^(&|of|with|in|w\/)$/i.test(w[k])) k++
  if (/^(&|of|with)$/i.test(w[k - 1])) k++
  return [w.slice(0, k).join(' '), w.slice(k).join(' ')]
}
const BRAND_SHORT = { 'Food Club': 'FOOD CLUB', "Crav'n": "CRAV'N", 'General Mills': 'GENERAL MILLS', 'Hamburger Helper': 'HAMBURGER HELPER' }
const brandShort = (b) => BRAND_SHORT[b] || String(b).toUpperCase()

/**
 * The drawing for one product, as the inside of an SVG with a 20-units-per-inch viewBox.
 * p: { id, desc, size, scope, w, h } (w and h in inches)
 */
export function artBody(p) {
  const desc = String(p.desc || '').toUpperCase()
  const b = brandOf(desc)
  const W = Math.max(1, p.w) * 20
  const H = Math.max(1, p.h) * 20
  const id = p.id
  const [c1, c2, c3] = brandColors(b)
  const cc = contentsColor(desc)
  const [l1, l2] = artWords(desc, b)
  const bs = brandShort(b)
  const sz = prettySize(p.size)
  const k = p.kind || kindOf(desc, p.scope)
  const defs = `<defs><linearGradient id="${id}cy" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity=".38"/><stop offset=".22" stop-color="#fff" stop-opacity=".16"/><stop offset=".42" stop-color="#fff" stop-opacity="0"/><stop offset=".85" stop-color="#000" stop-opacity=".22"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></linearGradient><linearGradient id="${id}mt" x1="0" x2="1"><stop offset="0" stop-color="#8d939b"/><stop offset=".35" stop-color="#f1f3f5"/><stop offset=".7" stop-color="#b9bfc6"/><stop offset="1" stop-color="#6d737b"/></linearGradient><linearGradient id="${id}bx" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="${shade(c1, 0.12)}"/><stop offset="1" stop-color="${shade(c1, -0.25)}"/></linearGradient></defs>`
  let g
  if (k === 'bottle') {
    const inv = /UPSIDE|INVERT|INV\b|EASY SQZ/.test(desc)
    const capH = H * 0.13
    const capW = inv ? W * 0.78 : W * 0.5
    const by0 = inv ? 0 : capH
    const by1 = inv ? H - capH : H
    const r = W * 0.42
    const heinz = b === 'Heinz'
    const cap = inv
      ? `<rect x="${f1((W - capW) / 2)}" y="${f1(H - capH - 2)}" width="${f1(capW)}" height="${f1(capH + 2)}" rx="${f1(W * 0.12)}" fill="${c3}"/>`
      : `<rect x="${f1((W - capW) / 2)}" y="0" width="${f1(capW)}" height="${f1(capH + 4)}" rx="${f1(W * 0.08)}" fill="${heinz ? '#f3efe6' : c3}"/>`
    const body = inv
      ? `M${f1(W * 0.05)} ${f1(by0 + r)} Q${f1(W * 0.05)} ${f1(by0)} ${f1(W * 0.5)} ${f1(by0)} Q${f1(W * 0.95)} ${f1(by0)} ${f1(W * 0.95)} ${f1(by0 + r)} L${f1(W * 0.95)} ${f1(by1 - W * 0.18)} Q${f1(W * 0.95)} ${f1(by1)} ${f1(W * 0.75)} ${f1(by1)} L${f1(W * 0.25)} ${f1(by1)} Q${f1(W * 0.05)} ${f1(by1)} ${f1(W * 0.05)} ${f1(by1 - W * 0.18)} Z`
      : `M${f1(W * 0.22)} ${f1(by0)} L${f1(W * 0.78)} ${f1(by0)} Q${f1(W * 0.95)} ${f1(by0 + r * 0.6)} ${f1(W * 0.95)} ${f1(by0 + r * 1.1)} L${f1(W * 0.95)} ${f1(by1 - W * 0.12)} Q${f1(W * 0.95)} ${f1(by1)} ${f1(W * 0.8)} ${f1(by1)} L${f1(W * 0.2)} ${f1(by1)} Q${f1(W * 0.05)} ${f1(by1)} ${f1(W * 0.05)} ${f1(by1 - W * 0.12)} L${f1(W * 0.05)} ${f1(by0 + r * 1.1)} Q${f1(W * 0.05)} ${f1(by0 + r * 0.6)} ${f1(W * 0.22)} ${f1(by0)} Z`
    const ly = inv ? H * 0.3 : H * 0.4
    const lh = H * 0.42
    const lx = W * 0.11
    const lw = W * 0.78
    const lab = ['Heinz', "Hunt's", 'Red Gold'].includes(b) ? '#f6f0e1' : c2
    g = `${cap}<path d="${body}" fill="${cc}"/><path d="${body}" fill="url(#${id}cy)"/>` +
      `<rect x="${f1(lx)}" y="${f1(ly)}" width="${f1(lw)}" height="${f1(lh)}" rx="${f1(W * 0.08)}" fill="${lab}"/>` +
      `<rect x="${f1(lx)}" y="${f1(ly)}" width="${f1(lw)}" height="${f1(lh * 0.3)}" rx="${f1(W * 0.08)}" fill="${c1}"/><rect x="${f1(lx)}" y="${f1(ly + lh * 0.2)}" width="${f1(lw)}" height="${f1(lh * 0.1)}" fill="${c1}"/>` +
      T(W / 2, ly + lh * 0.22, lh * 0.17, bs, lab, lw * 0.9) + T(W / 2, ly + lh * 0.6, lh * 0.24, l1.toUpperCase(), c3, lw * 0.92, 800) +
      (l2 ? T(W / 2, ly + lh * 0.78, lh * 0.12, l2.toUpperCase(), '#3a332b', lw * 0.9, 600, 'Barlow') : '') +
      T(W / 2, ly + lh * 0.94, lh * 0.1, sz, '#3a332b', lw * 0.6, 600, 'Barlow') +
      `<path d="${body}" fill="url(#${id}cy)" opacity=".55"/><rect x="${f1(W * 0.14)}" y="${f1(by0 + H * 0.06)}" width="${f1(W * 0.07)}" height="${f1((by1 - by0) * 0.75)}" rx="${f1(W * 0.03)}" fill="#fff" opacity=".22"/>`
  } else if (k === 'can' || k === 'canister') {
    const rim = Math.max(6, W * 0.06)
    const lidH = k === 'canister' ? H * 0.1 : rim
    const lt = lidH + H * 0.04
    const lb = H - rim - H * 0.03
    const lh = lb - lt
    g = `<rect x="0" y="${f1(rim * 0.3)}" width="${f1(W)}" height="${f1(H - rim * 0.6)}" rx="${f1(W * 0.05)}" fill="url(#${id}mt)"/>` +
      (k === 'canister'
        ? `<rect x="-1" y="0" width="${f1(W + 2)}" height="${f1(lidH)}" rx="${f1(W * 0.06)}" fill="${c3}"/><rect x="-1" y="${f1(lidH * 0.65)}" width="${f1(W + 2)}" height="${f1(lidH * 0.35)}" fill="#000" opacity=".25"/>`
        : `<rect x="0" y="0" width="${f1(W)}" height="${f1(rim)}" rx="${f1(rim / 2)}" fill="url(#${id}mt)"/>`) +
      `<rect x="0" y="${f1(H - rim)}" width="${f1(W)}" height="${f1(rim)}" rx="${f1(rim / 2)}" fill="url(#${id}mt)"/>` +
      `<rect x="0" y="${f1(lt)}" width="${f1(W)}" height="${f1(lh)}" fill="url(#${id}bx)"/>` +
      `<rect x="0" y="${f1(lt)}" width="${f1(W)}" height="${f1(lh * 0.2)}" fill="${c3}" opacity=".55"/>` +
      T(W / 2, lt + lh * 0.15, lh * 0.12, bs, c2, W * 0.86) +
      `<ellipse cx="${f1(W / 2)}" cy="${f1(lt + lh * 0.5)}" rx="${f1(W * 0.4)}" ry="${f1(lh * 0.22)}" fill="${c2}" opacity=".95"/>` +
      `<circle cx="${f1(W * 0.4)}" cy="${f1(lt + lh * 0.5)}" r="${f1(lh * 0.11)}" fill="${cc}"/><circle cx="${f1(W * 0.58)}" cy="${f1(lt + lh * 0.47)}" r="${f1(lh * 0.09)}" fill="${shade(cc, -0.15)}"/><circle cx="${f1(W * 0.52)}" cy="${f1(lt + lh * 0.58)}" r="${f1(lh * 0.07)}" fill="${shade(cc, 0.2)}"/>` +
      T(W / 2, lt + lh * 0.84, lh * 0.14, l1.toUpperCase(), c2, W * 0.9, 800) + T(W / 2, lt + lh * 0.96, lh * 0.075, sz, c2, W * 0.5, 600, 'Barlow') +
      `<rect x="0" y="0" width="${f1(W)}" height="${f1(H)}" fill="url(#${id}cy)"/>`
  } else if (k === 'jar') {
    const lidH = H * 0.15
    g = `<rect x="${f1(W * 0.06)}" y="0" width="${f1(W * 0.88)}" height="${f1(lidH)}" rx="${f1(W * 0.06)}" fill="${c3}"/><rect x="${f1(W * 0.06)}" y="${f1(lidH * 0.55)}" width="${f1(W * 0.88)}" height="${f1(lidH * 0.45)}" fill="#000" opacity=".2"/>` +
      `<path d="M${f1(W * 0.04)} ${f1(lidH + W * 0.12)} Q${f1(W * 0.04)} ${f1(lidH)} ${f1(W * 0.2)} ${f1(lidH)} L${f1(W * 0.8)} ${f1(lidH)} Q${f1(W * 0.96)} ${f1(lidH)} ${f1(W * 0.96)} ${f1(lidH + W * 0.12)} L${f1(W * 0.96)} ${f1(H - W * 0.1)} Q${f1(W * 0.96)} ${f1(H)} ${f1(W * 0.85)} ${f1(H)} L${f1(W * 0.15)} ${f1(H)} Q${f1(W * 0.04)} ${f1(H)} ${f1(W * 0.04)} ${f1(H - W * 0.1)} Z" fill="${cc}"/>` +
      `<rect x="${f1(W * 0.04)}" y="${f1(H * 0.35)}" width="${f1(W * 0.92)}" height="${f1(H * 0.48)}" fill="${c1}"/><rect x="${f1(W * 0.04)}" y="${f1(H * 0.35)}" width="${f1(W * 0.92)}" height="${f1(H * 0.06)}" fill="${c2}"/>` +
      T(W / 2, H * 0.52, H * 0.085, bs, c2, W * 0.85) + T(W / 2, H * 0.68, H * 0.1, l1.toUpperCase(), '#fff', W * 0.86, 800) + T(W / 2, H * 0.78, H * 0.055, sz, c2, W * 0.5, 600, 'Barlow') +
      `<rect x="0" y="${f1(lidH)}" width="${f1(W)}" height="${f1(H - lidH)}" fill="url(#${id}cy)"/>`
  } else if (k === 'bag') {
    const t = Math.max(10, W / 12)
    const n = Math.max(2, Math.round(W / t))
    let top = ''
    let bot = ''
    for (let i = 0; i <= n; i++) top += `${i ? 'L' : 'M'}${f1((i * W) / n)} ${f1(i % 2 ? H * 0.035 : 0)} `
    for (let i = n; i >= 0; i--) bot += `L${f1((i * W) / n)} ${f1(i % 2 ? H * 0.965 : H)} `
    const path = `${top}L${f1(W)} ${f1(H * 0.07)} Q${f1(W * 1.01)} ${f1(H * 0.5)} ${f1(W)} ${f1(H * 0.93)} ${bot}L0 ${f1(H * 0.93)} Q${f1(-W * 0.01)} ${f1(H * 0.5)} 0 ${f1(H * 0.07)} Z`
    const chips = Array.from({ length: 6 }, (_, i) => `<ellipse cx="${f1(W * (0.3 + 0.08 * i))}" cy="${f1(H * (0.52 + ((i * 37) % 5) * 0.02))}" rx="${f1(W * 0.12)}" ry="${f1(W * 0.07)}" fill="${shade(cc, ((i % 3) - 1) * 0.12)}" transform="rotate(${((i * 47) % 60) - 30} ${f1(W * (0.3 + 0.08 * i))} ${f1(H * 0.54)})"/>`).join('')
    g = `<path d="${path}" fill="url(#${id}bx)"/><rect x="0" y="${f1(H * 0.07)}" width="${f1(W)}" height="${f1(H * 0.16)}" fill="${c3}" opacity=".6"/>` +
      T(W / 2, H * 0.19, H * 0.085, bs, c2, W * 0.8, 800) +
      `<ellipse cx="${f1(W / 2)}" cy="${f1(H * 0.55)}" rx="${f1(W * 0.36)}" ry="${f1(H * 0.16)}" fill="${shade(c1, 0.25)}" opacity=".55"/>${chips}` +
      `<rect x="${f1(W * 0.08)}" y="${f1(H * 0.72)}" width="${f1(W * 0.84)}" height="${f1(H * 0.11)}" rx="${f1(H * 0.03)}" fill="${cc}"/>` +
      T(W / 2, H * 0.8, H * 0.065, (l1 + (l2 ? ` ${l2}` : '')).toUpperCase(), lum(cc) > 0.55 ? '#2a1a0a' : '#fff', W * 0.78, 800) +
      T(W / 2, H * 0.9, H * 0.045, sz, c2, W * 0.4, 600, 'Barlow') +
      `<path d="${path}" fill="url(#${id}cy)" opacity=".7"/>`
  } else if (k === 'cereal') {
    const big = /FAMILY|GIANT/.test(desc)
    g = `<rect x="0" y="0" width="${f1(W)}" height="${f1(H)}" rx="3" fill="url(#${id}bx)"/><rect x="0" y="0" width="${f1(W)}" height="${f1(H * 0.13)}" fill="${c3}"/>` +
      T(W / 2, H * 0.095, H * 0.065, bs, c2, W * 0.8, 800) +
      `<circle cx="${f1(W * 0.82)}" cy="${f1(H * 0.22)}" r="${f1(W * 0.1)}" fill="${c2}" opacity=".9"/>` +
      T(W / 2, H * 0.3, H * 0.095, l1.toUpperCase(), '#fff', W * 0.88, 800, 'Barlow Condensed', `stroke="${c3}" stroke-width="${f1(H * 0.006)}" paint-order="stroke"`) +
      (l2 ? T(W / 2, H * 0.39, H * 0.06, l2.toUpperCase(), c2, W * 0.8, 700) : '') +
      `<ellipse cx="${f1(W / 2)}" cy="${f1(H * 0.6)}" rx="${f1(W * 0.38)}" ry="${f1(H * 0.06)}" fill="${shade(cc, 0.15)}"/>` +
      Array.from({ length: 9 }, (_, i) => `<circle cx="${f1(W * (0.24 + 0.065 * i))}" cy="${f1(H * (0.585 + (i % 3) * 0.012))}" r="${f1(W * 0.045)}" fill="${shade(cc, ((i % 3) - 1) * 0.15)}"/>`).join('') +
      `<path d="M${f1(W * 0.12)} ${f1(H * 0.6)} Q${f1(W * 0.5)} ${f1(H * 0.85)} ${f1(W * 0.88)} ${f1(H * 0.6)} Z" fill="#fbfaf6"/>` +
      `<rect x="${f1(W * 0.08)}" y="${f1(H * 0.86)}" width="${f1(W * 0.36)}" height="${f1(H * 0.08)}" rx="${f1(H * 0.02)}" fill="${c2}"/>` + T(W * 0.26, H * 0.915, H * 0.04, sz, c3, W * 0.32, 700, 'Barlow') +
      (big ? `<rect x="${f1(W * 0.54)}" y="${f1(H * 0.86)}" width="${f1(W * 0.38)}" height="${f1(H * 0.08)}" rx="${f1(H * 0.02)}" fill="#ffd400"/>` + T(W * 0.73, H * 0.915, H * 0.042, /GIANT/.test(desc) ? 'GIANT SIZE' : 'FAMILY SIZE', '#3a2200', W * 0.34, 800) : '') +
      `<rect x="0" y="0" width="${f1(W * 0.05)}" height="${f1(H)}" fill="#000" opacity=".2"/>`
  } else if (k === 'cup') {
    g = `<path d="M${f1(W * 0.06)} ${f1(H * 0.12)} L${f1(W * 0.94)} ${f1(H * 0.12)} L${f1(W * 0.84)} ${f1(H)} L${f1(W * 0.16)} ${f1(H)} Z" fill="url(#${id}bx)"/><rect x="0" y="0" width="${f1(W)}" height="${f1(H * 0.15)}" rx="${f1(H * 0.05)}" fill="#f4f1ea"/>` +
      T(W / 2, H * 0.4, H * 0.14, bs, c2, W * 0.7, 800) + T(W / 2, H * 0.66, H * 0.17, l1.toUpperCase(), '#fff', W * 0.7, 800) + T(W / 2, H * 0.86, H * 0.1, sz, c2, W * 0.4, 600, 'Barlow')
  } else {
    const land = W > H
    const m = Math.min(W, H)
    g = `<rect x="0" y="0" width="${f1(W)}" height="${f1(H)}" rx="3" fill="url(#${id}bx)"/>` +
      `<path d="M0 ${f1(H * 0.62)} L${f1(W)} ${f1(H * 0.42)} L${f1(W)} ${f1(H * 0.58)} L0 ${f1(H * 0.78)} Z" fill="${c2}" opacity=".9"/>` +
      T(W / 2, H * (land ? 0.2 : 0.13), H * (land ? 0.12 : 0.075), bs, c2, W * 0.85, 800) +
      T(W / 2, H * (land ? 0.38 : 0.28), H * (land ? 0.14 : 0.09), l1.toUpperCase(), '#fff', W * 0.88, 800) +
      (l2 && !land ? T(W / 2, H * 0.36, H * 0.06, l2.toUpperCase(), c2, W * 0.85, 700) : '') +
      `<circle cx="${f1(W * (land ? 0.72 : 0.5))}" cy="${f1(H * (land ? 0.7 : 0.68))}" r="${f1(m * 0.2)}" fill="#fbf8f1"/><circle cx="${f1(W * (land ? 0.72 : 0.5))}" cy="${f1(H * (land ? 0.7 : 0.68))}" r="${f1(m * 0.14)}" fill="${cc}"/>` +
      T(W * (land ? 0.25 : 0.5), H * (land ? 0.84 : 0.93), H * (land ? 0.09 : 0.045), sz, '#fff', W * 0.4, 700, 'Barlow') +
      `<rect x="0" y="0" width="${f1(W * 0.05)}" height="${f1(H)}" fill="#000" opacity=".22"/>`
  }
  return { W, H, body: defs + g, kind: k, brand: b }
}

const made = new Set()
let defsEl = null
const symbolId = (upc, w, h) => `art-${String(upc || 'x').replace(/[^\w-]/g, '')}-${Math.round(w * 10)}x${Math.round(h * 10)}`

/** Makes sure the drawing for this product is on the page; returns its id and viewBox. */
export function ensureArt({ upc, desc, size, scope, w, h }) {
  const ww = w > 0 ? w : 3
  const hh = h > 0 ? h : 5
  const id = symbolId(upc, ww, hh)
  const W = ww * 20
  const H = hh * 20
  if (!made.has(id) && typeof document !== 'undefined') {
    if (!defsEl || !defsEl.isConnected) {
      defsEl = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
      defsEl.setAttribute('aria-hidden', 'true')
      defsEl.setAttribute('id', 'art-defs')
      defsEl.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden'
      document.body.appendChild(defsEl)
      made.clear()
    }
    const a = artBody({ id, desc, size, scope, w: ww, h: hh })
    defsEl.insertAdjacentHTML('beforeend', `<symbol id="${id}" viewBox="0 0 ${f1(W)} ${f1(H)}" overflow="visible">${a.body}</symbol>`)
    made.add(id)
  }
  return { id, viewBox: `0 0 ${f1(W)} ${f1(H)}` }
}

/** A whole SVG file for one product (for a printed page or a download): no page needed. */
export function artSvgText({ upc, desc, size, scope, w, h }) {
  const id = symbolId(upc, w, h)
  const a = artBody({ id, desc, size, scope, w: w > 0 ? w : 3, h: h > 0 ? h : 5 })
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${f1(a.W)} ${f1(a.H)}">${a.body}</svg>`
}
