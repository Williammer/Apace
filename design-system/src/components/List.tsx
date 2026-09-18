import type { ReactNode } from 'react'

// Record-row list (.vc-mrow family): a hairline-ruled stack of one-line rows —
// muted main text plus an optional trailing action per row, and an optional
// headline row for the section head with its bulk action. Extracted from the
// records page; rows and actions stay with the host.
export function List<T>({
  headline,
  rows,
  rowKey,
  main,
  action,
  dense,
}: {
  /** section head row (e.g. 全部记录（4） + 清空全部) */
  headline?: ReactNode
  rows: T[]
  rowKey: (row: T) => string
  /** the row's text (gets the muted .dim treatment) */
  main: (row: T) => ReactNode
  /** trailing control slot (delete ×, …) — the host owns behavior */
  action?: (row: T) => ReactNode
  /** compact data rows (12.5px) — the headline row keeps full size */
  dense?: boolean
}) {
  return (
    <>
      {headline && <div className="vc-mrow vc-mrow-h">{headline}</div>}
      {rows.map((r) => (
        <div className={`vc-mrow${dense ? ' dense' : ''}`} key={rowKey(r)}>
          <span className="dim">{main(r)}</span>
          {action?.(r)}
        </div>
      ))}
    </>
  )
}
