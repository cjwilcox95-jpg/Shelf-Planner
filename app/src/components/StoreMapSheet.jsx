import { useMemo, useState } from 'react'
import { MapPin } from 'lucide-react'
import { Sheet } from './Panels.jsx'
import { MAX_AISLE, mapLayout, nextPos, spotLabel, spotOf } from '../lib/storemap.js'
import { niceName } from '../lib/text.js'

const SLOT = 20 // height of one place along an aisle, in map units

/** The store from above: numbered aisles, with a mark for every plan (and AFI set) on its side of the aisle. */
function MapDrawing({ layout, selected, currentId, onPick }) {
  const n = layout.count
  const step = 24
  const W = Math.max(340, 20 + n * step)
  const H = 190
  const top = 34
  const len = 112
  return (
    <svg className="store-map" viewBox={`0 0 ${W} ${H}`} role="group" aria-label="Store map">
      <rect x="4" y="4" width={W - 8} height="18" rx="6" className="map-wall" />
      <text x={W / 2} y="17" className="map-wall-text">COOLERS · BACK WALL</text>
      {Array.from({ length: n }, (_, k) => {
        const a = k + 1
        const x = 14 + k * step
        const list = layout.byAisle.get(a) || []
        const sel = selected === a
        return (
          <g key={a} className={`map-aisle${list.length ? ' has' : ''}${sel ? ' sel' : ''}`} onClick={() => onPick(sel ? null : a)}
            role="button" tabIndex={0} aria-label={`Aisle ${a}${list.length ? `, ${list.length} set${list.length === 1 ? '' : 's'}` : ''}`}
            aria-pressed={sel} onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), onPick(sel ? null : a))}
            data-testid="map-aisle" data-aisle={a}>
            <rect x={x - 5} y={top - 6} width={step} height={len + 26} fill="transparent" />
            <rect className="map-run" x={x} y={top} width="14" height={len} rx="4" />
            {list.map((e) => {
              const p = e.pos || 1
              const y = top + len - p * SLOT + 4 // place 1 is nearest the front (bottom of the map)
              const mx = e.side === 'L' ? x - 3 : x + 13
              const cls = `map-mark ${e.kind}${e.id === currentId ? ' here' : ''}`
              return <rect key={`${e.kind}${e.id}`} className={cls} x={mx} y={Math.max(top + 2, y)} width="4" height="14" rx="2" />
            })}
            <text x={x + 7} y={top + len + 16} className="map-num">{a}</text>
          </g>
        )
      })}
      <rect x="4" y={H - 16} width={W - 8} height="13" rx="5" className="map-wall" />
      <text x={W / 2} y={H - 6} className="map-wall-text small">FRONT · REGISTERS</text>
    </svg>
  )
}

/**
 * Where each plan stands in the store. Tap an aisle to see its sets; open one, make a plan from an AFI set,
 * or put the open plan (or any plan not on the map yet) in that aisle.
 */
export function StoreMapSheet({ plans, plan, resets = [], onOpenPlan, onNewAfi, onSetSpot, onClose }) {
  const layout = useMemo(() => mapLayout(plans, resets), [plans, resets])
  const single = !plan.sections
  const mine = single ? spotOf(layout, plan.id) : null
  const [aisle, setAisle] = useState(() => mine?.aisle || null)
  const [side, setSide] = useState(() => mine?.side || 'L')
  const here = aisle ? layout.byAisle.get(aisle) || [] : []
  const placeAt = (planId) => onSetSpot(planId, { aisle, side, pos: nextPos(layout, aisle, side) })
  const placed = Object.values(plans).length - layout.unplaced.length
  return (
    <Sheet title="Store map" onClose={onClose} tall>
      <p className="muted small map-key">
        <span className="key-dot plan" /> your plans <span className="key-dot afi" /> AFI sets not opened yet <span className="key-dot here" /> the plan you have open
      </p>
      <div className="map-card"><MapDrawing layout={layout} selected={aisle} currentId={single ? plan.id : null} onPick={setAisle} /></div>
      {!aisle && (
        <p className="muted" data-testid="map-hint">
          {placed ? 'Tap an aisle to see what is in it.' : 'No plan is on the map yet. Tap an aisle, then put a plan in it.'}
        </p>
      )}
      {aisle && (
        <>
          <h3 className="sheet-section" data-testid="map-aisle-title">Aisle {aisle}</h3>
          {here.length === 0 && <p className="muted">Nothing in this aisle yet.</p>}
          {here.length > 0 && (
            <ul className="item-list">
              {here.map((e) => (
                <li key={`${e.kind}${e.id}`}>
                  <button className="row" onClick={() => (e.kind === 'plan' ? onOpenPlan(e.id) : onNewAfi(resets.find((r) => r.id === e.id)))} data-testid="map-entry">
                    <MapPin size={20} className={`map-pin ${e.kind}`} aria-hidden="true" />
                    <span className="row-main">
                      <span className="row-name">{e.kind === 'plan' ? e.name : niceName(e.name)}</span>
                      <span className="row-sub">
                        {e.side === 'R' ? 'Right side' : 'Left side'}{e.pos ? `, place ${e.pos} from the front` : ''}
                        {e.kind === 'afi' ? ' · AFI set, tap to make it a plan' : e.id === plan.id ? ' · open now' : ''}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          <div className="seg-row" role="group" aria-label="Which side of the aisle">
            <span className="muted small">Put a plan on the</span>
            <button className={`chip${side === 'L' ? ' on' : ''}`} onClick={() => setSide('L')} aria-pressed={side === 'L'}>Left side</button>
            <button className={`chip${side === 'R' ? ' on' : ''}`} onClick={() => setSide('R')} aria-pressed={side === 'R'}>Right side</button>
          </div>
          {single && (mine?.aisle !== aisle || mine?.side !== side) && (
            <button className="btn primary wide" onClick={() => placeAt(plan.id)} data-testid="map-place-open">
              Put “{plan.name}” here
            </button>
          )}
        </>
      )}
      <h3 className="sheet-section">The plan you have open</h3>
      {single ? (
        <div className="map-open">
          <span className="row-main">
            <span className="row-name">{plan.name}</span>
            <span className="row-sub" data-testid="map-open-spot">{spotLabel(mine)}</span>
          </span>
          {mine && <button className="btn ghost" onClick={() => onSetSpot(plan.id, null)} data-testid="map-remove">Take off the map</button>}
        </div>
      ) : (
        <p className="muted">This is an aisle of several sections. Open one section from Plans to put it on the map.</p>
      )}
      {layout.unplaced.filter((p) => p.id !== plan.id).length > 0 && (
        <>
          <h3 className="sheet-section">Not on the map yet</h3>
          <ul className="item-list">
            {layout.unplaced.filter((p) => p.id !== plan.id).map((p) => (
              <li key={p.id} className="map-unplaced">
                <span className="row-main">
                  <span className="row-name">{p.name}</span>
                  <span className="row-sub">{aisle ? `Put it in aisle ${aisle}, ${side === 'R' ? 'right' : 'left'} side` : 'Tap an aisle first to put it there'}</span>
                </span>
                <button className="btn" disabled={!aisle} onClick={() => placeAt(p.id)} data-testid="map-place">Put here</button>
              </li>
            ))}
          </ul>
        </>
      )}
      <p className="muted small">Up to {MAX_AISLE} aisles. Aisle 1 is on the left as you face the back wall.</p>
    </Sheet>
  )
}
