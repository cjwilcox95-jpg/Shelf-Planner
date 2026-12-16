import { useMemo, useRef, useState } from 'react'
import { ArrowLeftRight, Check, X } from 'lucide-react'
import { Sheet } from './Panels.jsx'
import Art from './Art.jsx'
import { fixList, tally, walkOrder } from '../lib/setcheck.js'
import { niceName, niceSize } from '../lib/text.js'

const SWIPE = 90 // px a card has to travel to count as a swipe

const when = (iso) => {
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

function Ring({ value, size = 64, stroke = 6, tone = 'var(--ember)' }) {
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true" className="ck-ring-svg">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--line)" strokeWidth={stroke} />
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={tone} strokeWidth={stroke} strokeLinecap="round"
        strokeDasharray={`${c * Math.max(0, Math.min(1, value))} ${c}`} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
    </svg>
  )
}

/**
 * Set Check: walk the set with the phone. One card per product, top shelf first, left to right.
 * Tap Here, Missing or Wrong spot (or swipe right for here, left for missing). The result is kept on the phone.
 */
export function SetCheckSheet({ plan, products, thumbs = {}, last = null, onSave, onShow, onClose }) {
  const order = useMemo(() => walkOrder(plan), [plan])
  const [results, setResults] = useState({})
  const [idx, setIdx] = useState(0)
  const [drag, setDrag] = useState(0)
  const [copied, setCopied] = useState('')
  const start = useRef(null)
  const name = (item) => niceName(products.info(item).description)
  const t = tally(order, results)
  const done = idx >= order.length

  const decide = (r) => {
    const e = order[idx]
    if (!e) return
    const next = { ...results, [e.uid]: r }
    setResults(next)
    setDrag(0)
    navigator.vibrate?.(r === 'ok' ? 10 : [10, 40, 10])
    if (idx + 1 >= order.length) onSave({ at: new Date().toISOString(), results: next })
    setIdx(idx + 1)
  }
  const back = () => {
    if (idx === 0) return
    const e = order[idx - 1]
    const { [e.uid]: _gone, ...rest } = results
    setResults(rest)
    setIdx(idx - 1)
  }
  const again = () => { setResults({}); setIdx(0); setCopied('') }

  if (!order.length) {
    return (
      <Sheet title="Set Check" onClose={onClose}>
        <p className="muted">There are no products on these shelves to check yet.</p>
      </Sheet>
    )
  }

  if (done) {
    const issues = order.filter((e) => results[e.uid] === 'miss' || results[e.uid] === 'wrong')
    const copy = async () => {
      try {
        await navigator.clipboard.writeText(fixList(plan.name, order, results, name))
        setCopied('List copied. Paste it into a text or a note.')
      } catch {
        setCopied('This phone would not let me copy. Take a screenshot instead.')
      }
    }
    return (
      <Sheet title="Set Check done" onClose={onClose} tall>
        <div className="ck-sum" data-testid="check-summary">
          <div className="ck-big">
            <Ring value={t.ok / t.total} size={150} stroke={12} tone="var(--ok)" />
            <b>{Math.round((t.ok / t.total) * 100)}%<small>in the right spot</small></b>
          </div>
          <div className="ck-counts">
            <div><b className="ok">{t.ok}</b><span>here</span></div>
            <div><b className="miss">{t.miss}</b><span>missing</span></div>
            <div><b className="wrong">{t.wrong}</b><span>wrong spot</span></div>
          </div>
        </div>
        {issues.length > 0 ? (
          <>
            <h3 className="sheet-section">To fix ({issues.length})</h3>
            <ul className="item-list">
              {issues.map((e) => (
                <li key={e.uid}>
                  <button className="row" onClick={() => onShow(e.uid)} data-testid="check-fix">
                    <span className="row-main">
                      <span className="row-name">{name(e.item)}</span>
                      <span className="row-sub">Shelf {e.shelf}, #{e.pos}</span>
                    </span>
                    <span className={`ck-badge ${results[e.uid]}`}>{results[e.uid] === 'miss' ? 'Missing' : 'Move'}</span>
                  </button>
                </li>
              ))}
            </ul>
            <button className="btn primary wide" onClick={copy} data-testid="check-copy">Copy the list</button>
            {copied && <p className="muted small" role="status">{copied}</p>}
          </>
        ) : (
          <p className="ok-msg">Everything is where the plan says. Nice work.</p>
        )}
        <button className="btn wide" onClick={again} data-testid="check-again">Walk it again</button>
      </Sheet>
    )
  }

  const e = order[idx]
  const info = products.info(e.item)
  const d = products.dims(e.item)
  const thumb = thumbs[e.item.upc]
  const onDown = (ev) => { start.current = ev.clientX; ev.currentTarget.setPointerCapture?.(ev.pointerId) }
  const onMove = (ev) => { if (start.current !== null) setDrag(ev.clientX - start.current) }
  const onUp = () => {
    if (start.current === null) return
    start.current = null
    if (drag > SWIPE) decide('ok')
    else if (drag < -SWIPE) decide('miss')
    else setDrag(0)
  }
  return (
    <Sheet title="Set Check" onClose={onClose} tall>
      <div className="ck-top">
        <div className="ck-ring"><Ring value={t.done / t.total} /><b>{t.done}/{t.total}</b></div>
        <div className="row-main">
          <span className="row-name">{plan.name}</span>
          <span className="row-sub">Top shelf first, left to right{last ? ` · last checked ${when(last.at)}` : ''}</span>
        </div>
      </div>
      <div className="ck-deck">
        <div className="ck-card" data-testid="check-card"
          style={{ transform: `translateX(${drag}px) rotate(${drag / 18}deg)` }}
          onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
          <span className="ck-stamp ok" style={{ opacity: Math.max(0, drag / SWIPE) }}>HERE</span>
          <span className="ck-stamp miss" style={{ opacity: Math.max(0, -drag / SWIPE) }}>MISSING</span>
          <div className="ck-art" style={{ '--brand': info.color }}>
            {thumb ? <img src={thumb} alt="" /> : <Art item={e.item} info={info} d={d} className="art" fit="xMidYMid meet" />}
          </div>
          <div className="ck-name">{name(e.item)}</div>
          <div className="ck-sub">{niceSize(info.size)}{e.item.upc ? ` · UPC ${e.item.upc}` : ''}</div>
          <div className="ck-where">
            <b>{e.top ? 'Top shelf' : e.bottom ? 'Bottom shelf' : `Shelf ${e.shelf}`}, #{e.pos}</b>
            <span>{e.item.facings} facing{e.item.facings === 1 ? '' : 's'}{e.item.high > 1 ? `, ${e.item.high} high` : ''}</span>
          </div>
        </div>
      </div>
      <div className="ck-btns">
        <button className="ck-btn miss" onClick={() => decide('miss')} data-testid="check-miss"><X size={22} aria-hidden="true" />Missing</button>
        <button className="ck-btn wrong" onClick={() => decide('wrong')} data-testid="check-wrong"><ArrowLeftRight size={22} aria-hidden="true" />Wrong spot</button>
        <button className="ck-btn ok" onClick={() => decide('ok')} data-testid="check-ok"><Check size={22} aria-hidden="true" />Here</button>
      </div>
      <div className="ck-foot">
        <button className="chip" onClick={back} disabled={idx === 0} data-testid="check-back">Back one</button>
        <span className="muted small">Swipe right for here, left for missing</span>
      </div>
    </Sheet>
  )
}
