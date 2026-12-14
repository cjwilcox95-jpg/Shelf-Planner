import { fmtIn } from '../lib/fit.js'
import { positions, shelfLabel } from '../lib/plan.js'
import { prettyUpc } from '../lib/upc.js'
import { niceName, niceSize } from '../lib/text.js'

/**
 * The set as AFI prints it: shelf 1 (the bottom) first, one line per product, left to right.
 * Tap a line to go to that product on its shelf.
 */
export default function AfiSheet({ plan, fits, products, onOpen }) {
  return (
    <div className="afi-sheet" data-testid="afi-sheet">
      <table>
        <thead>
          <tr><th>Pos</th><th>UPC</th><th>Description</th><th className="num">Size</th><th className="num">Fc</th><th className="num">Cap</th></tr>
        </thead>
        <tbody>
          {plan.shelves.map((shelf) => {
            const fit = fits[shelf.id]
            const posOf = positions(shelf.items)
            return [
              <tr key={`${shelf.id}-head`} className="shelf-break">
                <td colSpan={6}>
                  {shelfLabel(plan, shelf.id)}{' '}
                  <span>{fmtIn(shelf.widthIn)} in · {fit.isOver ? `${fmtIn(fit.overIn)} in over` : `${fmtIn(fit.remainingIn)} in left`}</span>
                </td>
              </tr>,
              ...shelf.items.map((item, i) => {
                const p = fit.items[i]
                if (item.kind === 'gap') {
                  return (
                    <tr key={item.uid} className="gap-row"><td /><td /><td colSpan={4}>Open space, {fmtIn(p.widthIn, 2)} in</td></tr>
                  )
                }
                const info = products.info(item)
                return (
                  <tr key={item.uid} className="prod" onClick={() => onOpen(item.uid)} data-testid="afi-row">
                    <td className="loc">{posOf.get(item.uid)}</td>
                    <td className="upc">{prettyUpc(info.upc)}</td>
                    <td className="desc">{niceName(info.description)}</td>
                    <td className="num">{niceSize(info.size)}</td>
                    <td className="num">{item.facings}{(item.high || 1) > 1 ? `×${item.high}` : ''}</td>
                    <td className="num">{p.tooDeep ? '–' : p.capacity}</td>
                  </tr>
                )
              }),
            ]
          })}
        </tbody>
      </table>
    </div>
  )
}
