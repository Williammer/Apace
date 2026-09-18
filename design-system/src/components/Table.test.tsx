import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Table, type TableColumn } from './Table'

interface Row {
  id: string
  name: string
  wpm: number
}

const COLUMNS: TableColumn<Row>[] = [
  { key: 'name', head: '书名', cell: (r) => r.name },
  { key: 'wpm', head: '速度', num: true, mono: true, cell: (r) => r.wpm },
]

const ROWS: Row[] = [
  { id: 'a', name: '三体', wpm: 360 },
  { id: 'b', name: '球状闪电', wpm: 430 },
]

function rendered() {
  const { container } = render(
    <Table columns={COLUMNS} rows={ROWS} rowKey={(r) => r.id} />,
  )
  return container.querySelector('table.tb') as HTMLTableElement
}

describe('Table (measurements family on .tb)', () => {
  it('renders one header cell per column with the given heads', () => {
    const table = rendered()
    const heads = within(table).getAllByRole('columnheader')
    expect(heads.map((h) => h.textContent)).toEqual(['书名', '速度'])
  })

  it('numeric column right-aligns the header (.num) and mono-sets its cells', () => {
    const table = rendered()
    expect(
      within(table).getByRole('columnheader', { name: '速度' }),
    ).toHaveClass('num')
    const rows = table.querySelectorAll('tbody tr')
    expect(rows[0].children[1]).toHaveClass('mono')
    expect(rows[0].children[0]).not.toHaveClass('mono')
  })

  it('rowKey gives each row a stable identity and cells receive the row', () => {
    const table = rendered()
    const rows = table.querySelectorAll('tbody tr')
    expect(rows).toHaveLength(2)
    expect(within(rows[0] as HTMLElement).getByText('三体')).toBeInTheDocument()
    expect(within(rows[1] as HTMLElement).getByText('430')).toBeInTheDocument()
  })
})
