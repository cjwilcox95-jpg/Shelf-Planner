import { checkDigit, digits, isValidUpc12 } from '../lib/upc.js'

const L = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011']
const R = L.map((s) => s.replace(/./g, (c) => (c === '0' ? '1' : '0')))

/** The 12 digits a UPC-A barcode would carry, or null if this number isn't one. */
export function upc12(raw) {
  let s = digits(raw)
  if (s.length === 13 && s[0] === '0') s = s.slice(1)
  if (s.length === 11) s += checkDigit(s)
  return isValidUpc12(s) ? s : null
}

/** A UPC-A barcode drawn from its digits, like the one on the package (it scans, too). */
export default function Barcode({ upc }) {
  const u = upc12(upc)
  if (!u) return null
  let bits = '101'
  for (let i = 0; i < 6; i++) bits += L[+u[i]]
  bits += '01010'
  for (let i = 6; i < 12; i++) bits += R[+u[i]]
  bits += '101'
  const guard = (i) => i < 10 || (i >= 45 && i < 50) || i >= 85
  const W = bits.length + 18
  return (
    <span className="hero-barcode" aria-label={`UPC ${u}`}>
      <svg viewBox={`0 0 ${W} 40`} preserveAspectRatio="none" aria-hidden="true">
        {[...bits].map((b, i) => (b === '1' ? <rect key={i} x={i + 9} y="0" width="1" height={guard(i) ? 40 : 34} fill="#111" /> : null))}
      </svg>
      <span>{`${u[0]} ${u.slice(1, 6)} ${u.slice(6, 11)} ${u[11]}`}</span>
    </span>
  )
}
