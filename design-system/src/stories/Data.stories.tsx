import type { Meta, StoryObj } from '@storybook/react-vite'
import { Table, type TableColumn } from '../components/Table'
import { Chart, type ChartSeries } from '../components/Chart'
import { List } from '../components/List'

const meta: Meta = { title: 'Data' }
export default meta

// ---- Table ----

interface Rec {
  id: string
  d: string
  name: string
  wpm: number
}

const COLS: TableColumn<Rec>[] = [
  { key: 'd', head: '日期', mono: true, cell: (r) => r.d },
  { key: 'name', head: '书名', cell: (r) => r.name },
  { key: 'wpm', head: '速度', num: true, mono: true, cell: (r) => r.wpm },
  {
    key: 'jd',
    head: '判定',
    cell: (r) => (
      <span className={`jd ${r.wpm > 500 ? 'fast' : 'ok'}`}>
        {r.wpm > 500 ? '↑ 偏快' : '在区间'}
      </span>
    ),
  },
]

export const TableStory: StoryObj = {
  name: 'Table',
  parameters: {
    docs: {
      description: {
        story:
          '测定表家族（.tb）：列定义持有个性格式（num 表头右对齐、mono 数据格），行键保稳定身份。SessionStats 即此表 + 领域列。',
      },
    },
  },
  render: () => (
    <div style={{ maxWidth: 560 }}>
      <Table
        columns={COLS}
        rows={[
          { id: 'a', d: '9/17', name: '三体', wpm: 360 },
          { id: 'b', d: '9/16', name: '球状闪电', wpm: 430 },
          { id: 'c', d: '9/15', name: '球状闪电', wpm: 620 },
        ]}
        rowKey={(r) => r.id}
      />
    </div>
  ),
}

// ---- Chart ----

const SERIES: ChartSeries[] = [
  {
    key: 'l',
    points: [
      { i: 0, v: 320, title: '9/12 · 320', label: '320' },
      { i: 1, v: 360, title: '9/13 · 360', label: '360' },
      { i: 3, v: 430, title: '9/15 · 430', label: '430' },
    ],
  },
  {
    key: 'd',
    dashed: true,
    points: [
      { i: 1, v: 280, title: '9/13 · 280', label: '280' },
      { i: 2, v: 300, title: '9/14 · 300', label: '300' },
    ],
  },
]

export const ChartStory: StoryObj = {
  name: 'Chart',
  parameters: {
    docs: {
      description: {
        story:
          '双系列趋势图（.trend）：亮=实线实点、暗=虚线空点；舒适区色带、刻度、单位文案由宿主给定。空数据显示占位态。',
      },
    },
  },
  render: () => (
    <div style={{ maxWidth: 560 }}>
      <Chart
        categories={['9/12', '9/13', '9/14', '9/15']}
        series={SERIES}
        ticks={[200, 400, 600]}
        band={{ lo: 300, hi: 500, title: '舒适区 300–500' }}
        padLow
        ariaLabel="趋势图示例"
      />
    </div>
  ),
}

// ---- List ----

export const ListStory: StoryObj = {
  name: 'List',
  parameters: {
    docs: {
      description: {
        story:
          '记录行列表（.vc-mrow）：标题行 + 弱化主文本 + 行尾动作槽；dense 为紧凑数据行。记录页即此列表。',
      },
    },
  },
  render: () => (
    <div style={{ maxWidth: 560 }}>
      <List
        dense
        headline={<b>全部记录（2）</b>}
        rows={[
          {
            id: 'r1',
            text: '9/17 23:56 · 三体 · 逐词快闪 · 360/分 · 理解 80%',
          },
          { id: 'r2', text: '9/16 22:10 · 球状闪电 · 伴读 · 240/分' },
        ]}
        rowKey={(r) => r.id}
        main={(r) => r.text}
        action={() => (
          <button type="button" className="del" aria-label="删除这条记录">
            ×
          </button>
        )}
      />
    </div>
  ),
}
