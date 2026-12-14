import { ensureArt } from '../lib/art.js'

/**
 * Drawn package art for one product, the size of one unit. `info` is products.info(item), `d` is products.dims(item).
 * Drawn once per product and size, then reused (see lib/art.js).
 */
export default function Art({ item, info, d, className = 'art', style, fit = 'none' }) {
  const { id, viewBox } = ensureArt({
    upc: item.upc, desc: info.description, size: info.size,
    scope: `${info.className || ''} ${info.subclass || ''}`, w: d?.w, h: d?.h,
  })
  return (
    <svg className={className} viewBox={viewBox} preserveAspectRatio={fit} style={style} aria-hidden="true" focusable="false">
      <use href={`#${id}`} />
    </svg>
  )
}
