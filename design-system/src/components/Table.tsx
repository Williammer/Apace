import type { ReactNode } from 'react'

export interface TableColumn<T> {
  key: string
  head: ReactNode
  /** numeric column: right-aligned header (.num on th) */
  num?: boolean
  /** monospace cells (.mono on td) — dates and measurements */
  mono?: boolean
  cell: (row: T) => ReactNode
}

// Measurements table family (.tb): hairline rules, 12px base, mono numerals.
// Columns own their cells; rowKey keeps row identity stable across reorders.
// Extracted from SessionStats' stats table — the host shapes the domain
// (which columns, verdicts, embedded meters), this renders the table chrome.
export function Table<T>({
  columns,
  rows,
  rowKey,
}: {
  columns: TableColumn<T>[]
  rows: T[]
  rowKey: (row: T) => string
}) {
  return (
    <table className="tb">
      <thead>
        <tr>
          {columns.map((c) => (
            <th key={c.key} className={c.num ? 'num' : undefined}>
              {c.head}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={rowKey(r)}>
            {columns.map((c) => (
              <td key={c.key} className={c.mono ? 'mono' : undefined}>
                {c.cell(r)}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  )
}
