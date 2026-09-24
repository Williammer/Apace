import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, userEvent, within } from 'storybook/test'
import { Field } from '../components/Field'
import { Button } from '../components/Button'

const meta: Meta = { title: 'Forms' }
export default meta

export const TextField: StoryObj = {
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement)
    await step('typing updates the input', async () => {
      const input = canvas.getByLabelText('书名')
      await userEvent.clear(input)
      await userEvent.type(input, '长书验证')
      await expect(input).toHaveValue('长书验证')
    })
  },
  render: () => (
    <Field
      label="书名"
      description="仅本地显示，导入时取自文件名或元数据"
      defaultValue="apace-test"
    />
  ),
}

export const Validation: StoryObj = {
  render: () => (
    <div style={{ display: 'grid', gap: 18 }}>
      <Field label="书名" error="书名不能为空" />
      <Field
        label="标签"
        description="2–6 个字，可选"
        error="超过 6 个字"
        defaultValue="想读的速读书籍"
      />
    </div>
  ),
}

function WithSubmitDemo() {
  const [saved, setSaved] = useState('')
  return (
    <form
      style={{ display: 'grid', gap: 18 }}
      onSubmit={(e) => {
        e.preventDefault()
        const raw = new FormData(e.currentTarget).get('book')
        setSaved(typeof raw === 'string' ? raw : '')
      }}
    >
      <Field label="书名" name="book" defaultValue="大书测试" />
      <Button variant="primary">保存</Button>
      {saved && (
        <p className="mono" style={{ fontSize: 12, color: 'var(--muted)' }}>
          已提交：{saved}
        </p>
      )}
    </form>
  )
}

export const WithSubmit: StoryObj = {
  render: () => <WithSubmitDemo />,
}

/* ===== Controls × Form 组合案例 ===== */

import { StepRow } from '../components/StepRow'
import { Slider } from '../components/Slider'
import { Select } from '../components/Select'
import { CheckRow } from '../components/CheckRow'

// 案例 1 · 训练设置表单：Field 文本输入 + StepRow + Slider + Select + CheckRow 一次提交收集
function MixedFormDemo() {
  const [title, setTitle] = useState('')
  const [wpm, setWpm] = useState(350)
  const [font, setFont] = useState(18)
  const [start, setStart] = useState('从头开始')
  const [dim, setDim] = useState(true)
  const [saved, setSaved] = useState('')
  return (
    <form
      style={{ display: 'grid', gap: 16, maxWidth: 460 }}
      onSubmit={(e) => {
        e.preventDefault()
        setSaved(
          `书名=${title || '（空）'} · 速度=${wpm} · 字号=${font} · 开始=${start.slice(0, 3)} · 涂黑=${dim}`,
        )
      }}
    >
      <Field label="书名" description="训练对象，从书库选择或输入">
        <input
          className="ds-field-input"
          style={{ width: '100%' }}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          aria-label="书名"
        />
      </Field>
      <StepRow
        label="速度（字/分钟）"
        min={50}
        max={9000}
        step={10}
        value={wpm}
        onSet={setWpm}
        hint="速度即每分钟闪过的字数。新手建议 300–450。"
      />
      <div style={{ display: 'grid', gap: 6 }}>
        <span style={{ fontSize: 13 }}>字号</span>
        <Slider
          ariaLabel="字号"
          value={font}
          onValue={setFont}
          min={10}
          max={58}
        />
        <span className="mono" style={{ fontSize: 12, color: 'var(--muted)' }}>
          {font}px
        </span>
      </div>
      <Select
        ariaLabel="开始位置"
        value={start}
        onValue={setStart}
        options={['从头开始', '第一章 测试（0%）', '第二章 继续（48%）']}
      />
      <CheckRow label="已读段落涂黑" checked={dim} onCheck={setDim} />
      <div style={{ marginTop: 8 }}>
        <Button variant="primary" type="submit">
          保存设置
        </Button>
      </div>
      {saved && (
        <p className="mono" style={{ fontSize: 12, color: 'var(--muted)' }}>
          {saved}
        </p>
      )}
    </form>
  )
}

export const MixedForm: StoryObj = {
  name: 'Mixed Controls Form',
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement)
    await step('fill every control, then submit', async () => {
      await userEvent.type(canvas.getByLabelText('书名'), '长书验证')
      await userEvent.click(
        canvas.getByRole('button', { name: '增加速度（字/分钟）' }),
      )
      // native <select>: selectOptions is the interaction that works in a real
      // browser (clicking <option>s of a closed select selects nothing)
      await userEvent.selectOptions(
        canvas.getByRole('combobox', { name: '开始位置' }),
        '第二章 继续（48%）',
      )
      await userEvent.click(
        canvas.getByRole('checkbox', { name: '已读段落涂黑' }),
      )
      await userEvent.click(canvas.getByRole('button', { name: '保存设置' }))
      await expect(canvas.getByText(/书名=长书验证/)).toBeInTheDocument()
      await expect(canvas.getByText(/速度=360/)).toBeInTheDocument()
      await expect(canvas.getByText(/开始=第二/)).toBeInTheDocument()
      await expect(canvas.getByText(/涂黑=false/)).toBeInTheDocument()
    })
  },
  render: () => <MixedFormDemo />,
}

// 案例 2 · 校验流：blur 触发校验、输入合法即时清除（Field 内建 validate）
export const ValidationFlow: StoryObj = {
  name: 'Validation Flow (Blur + Live Clear)',
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement)
    await step('blur empty shows the error', async () => {
      const input = canvas.getByLabelText('书名')
      await userEvent.click(input)
      await userEvent.tab()
      await expect(canvas.getByText('书名不能为空')).toBeVisible()
    })
    await step('typing valid clears it live', async () => {
      await userEvent.type(canvas.getByLabelText('书名'), 'snap-test')
      await expect(canvas.queryByText('书名不能为空')).not.toBeInTheDocument()
    })
    await step('checkbox rides along on submit', async () => {
      await userEvent.click(
        canvas.getByRole('checkbox', { name: '导入后立即进入训练' }),
      )
      await userEvent.click(canvas.getByRole('button', { name: '添加书籍' }))
      await expect(canvas.getByText(/书名=snap-test/)).toBeInTheDocument()
      await expect(canvas.getByText(/立即训练=true/)).toBeInTheDocument()
    })
  },
  render: () => <ValidationFlowDemo />,
}

function ValidationFlowDemo() {
  const [jump, setJump] = useState(false)
  const [done, setDone] = useState('')
  return (
    <form
      style={{ display: 'grid', gap: 16, maxWidth: 460 }}
      onSubmit={(e) => {
        e.preventDefault()
        const raw = new FormData(e.currentTarget).get('book')
        const title = typeof raw === 'string' ? raw : ''
        if (!title.trim()) return
        setDone(`书名=${title.trim()} · 立即训练=${jump}`)
      }}
    >
      <Field
        label="书名"
        name="book"
        width={320}
        description="必填；blur 触发校验，输入合法即时清除"
        validate={(v) => (v.trim() ? undefined : '书名不能为空')}
      />
      <CheckRow
        label="导入后立即进入训练"
        checked={jump}
        onCheck={setJump}
        hint="跳过怎么练配置页，按上次设置直接开始。"
      />
      <Button variant="primary" type="submit">
        添加书籍
      </Button>
      {done && (
        <p className="mono" style={{ fontSize: 12, color: 'var(--muted)' }}>
          {done}
        </p>
      )}
    </form>
  )
}

// 案例 3 · 紧凑设置面板：Field + Slider + Select + CheckRow 的密排组合（暂停面板形态）
function CompactSettingsDemo() {
  const [lh, setLh] = useState(2.1)
  const [font, setFont] = useState('楷体 · 仓耳今楷')
  const [toc, setToc] = useState(true)
  return (
    <div
      className="ds-panel ds-panel-pad"
      style={{ display: 'grid', gap: 14, maxWidth: 420 }}
    >
      <Field label="版面" description="行高与正文字体，即时生效">
        <div style={{ display: 'grid', gap: 10, marginTop: 4 }}>
          <Slider
            ariaLabel="行高"
            value={lh}
            onValue={setLh}
            min={1.6}
            max={2.8}
            step={0.1}
          />
          <span
            className="mono"
            style={{ fontSize: 12, color: 'var(--muted)' }}
          >
            行高 {lh.toFixed(1)}
          </span>
        </div>
      </Field>
      <Field label="正文字体">
        <div style={{ marginTop: 4 }}>
          <Select
            ariaLabel="正文字体"
            value={font}
            onValue={setFont}
            options={[
              '楷体 · 仓耳今楷',
              '宋体',
              '仿宋',
              '黑体 · 系统',
              'Inter · 英文',
            ]}
          />
        </div>
      </Field>
      <CheckRow
        label="显示左侧目录"
        checked={toc}
        onCheck={setToc}
        hint="章节锚点导航，仅有目录的书显示。"
      />
    </div>
  )
}

export const CompactSettings: StoryObj = {
  name: 'Compact Settings Panel',
  render: () => <CompactSettingsDemo />,
}
