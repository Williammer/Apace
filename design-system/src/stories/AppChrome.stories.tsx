import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, userEvent, within, fn } from 'storybook/test'
import { TopBar } from '../components/TopBar'
import { Rail } from '../components/Rail'
import { Quiz } from '../components/Quiz'
import { SessionStats } from '../components/SessionStats'
import { UndoToast } from '../components/UndoToast'
import { Toc } from '../components/Toc'
import { Drawer } from '../components/Drawer'
import { ParagraphStage } from '../components/ParagraphStage'
import { Reader } from '../components/Reader'
import {
  TrainerConfig,
  TrainerResult,
  TrainerStage,
} from '../components/Trainer'
import { ModeCard, ModeCardGroup } from '../components/ModeCard'
import { StepRow } from '../components/StepRow'

const meta: Meta = { title: 'App chrome' }
export default meta

export const TopBarStory: StoryObj = {
  name: 'TopBar',
  parameters: {
    docs: {
      description: {
        story: '品牌 + 页签 + 明暗速切/主题面板（native dialog）',
      },
    },
  },
  play: async ({ canvasElement, step }) => {
    const canvas = within(canvasElement)
    await step(
      'tabs reflect current path and navigate via callback',
      async () => {
        await expect(
          canvas.getByRole('button', { name: '训练台' }),
        ).toHaveAttribute('aria-current', 'page')
      },
    )
    await step('theme picker opens a labelled dialog and closes', async () => {
      await userEvent.click(canvas.getByRole('button', { name: '主题' }))
      const dlg = within(document.body).getByRole('dialog', {
        name: '界面主题',
      })
      await expect(dlg).toBeVisible()
      await userEvent.click(
        within(dlg).getByRole('button', { name: '关闭主题面板' }),
      )
    })
  },
  render: () => <TopBarDemo />,
}

function TopBarDemo() {
  const [path, setPath] = useState('/')
  return (
    <div style={{ padding: '0 24px' }}>
      <TopBar path={path} onNavigate={setPath} />
      <p className="mono" style={{ fontSize: 12, color: 'var(--muted)' }}>
        当前页：{path}
      </p>
    </div>
  )
}
export const RailStory: StoryObj = {
  name: 'Rail',
  parameters: {
    docs: { description: { story: '≥880px 显示；点亮数随阅读进度（0–6）' } },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await expect(
      canvas.getByRole('button', { name: '回到训练台' }),
    ).toBeInTheDocument()
  },
  render: () => <RailDemo />,
}

function RailDemo() {
  const [lit] = useState(4)
  return (
    <div style={{ minHeight: 320, position: 'relative' }}>
      <Rail lit={lit} onHome={() => {}} />
      <p style={{ marginLeft: 80, color: 'var(--muted)', fontSize: 13 }}>
        左缘位置轴：{lit}/6 点亮（拖宽窗口 ≥880px 可见）
      </p>
    </div>
  )
}

const QUIZ_TEXT =
  '速读训练需要专注的眼睛。稳定的节奏比爆发更重要。每一句话都在练习注视点的控制。理解与速度需要平衡。'

export const QuizStory: StoryObj = {
  name: 'Quiz',
  parameters: {
    docs: {
      description: { story: '本地 cloze 词句回忆（答 → 原句揭示 → 点分）' },
    },
  },
  render: () => (
    <div style={{ maxWidth: 480, margin: '0 auto' }}>
      <Quiz text={QUIZ_TEXT} cjk onScore={fn()} />
    </div>
  ),
}

const STATS_SESSIONS = [
  {
    id: 's6',
    book_id: 'b1',
    mode: 'flash',
    wpm: 430,
    comp: 67,
    duration_ms: 300000,
    finished_at: new Date('2026-09-16T10:00:00Z').getTime(),
    theme_mode: 'dark',
  },
  {
    id: 's5',
    book_id: 'b1',
    mode: 'rsvp',
    wpm: 360,
    duration_ms: 420000,
    finished_at: new Date('2026-09-15T10:00:00Z').getTime(),
    theme_mode: 'light',
  },
  {
    id: 's4',
    book_id: 'b2',
    mode: 'read',
    wpm: 240,
    comp: 80,
    duration_ms: 60000,
    finished_at: new Date('2026-09-14T10:00:00Z').getTime(),
    theme_mode: null,
  },
]

export const SessionStatsStory: StoryObj = {
  name: 'SessionStats',
  parameters: {
    docs: {
      description: {
        story:
          '近六次测定：测量表 + 双系列趋势图（记录页入口由 onAllRecords 提供）',
      },
    },
  },
  render: () => (
    <div style={{ maxWidth: 640, margin: '0 auto' }}>
      <SessionStats
        sessions={STATS_SESSIONS}
        books={[
          { id: 'b1', cjk: true },
          { id: 'b2', cjk: false },
        ]}
        onAllRecords={fn()}
      />
    </div>
  ),
}

export const SessionStatsEmptyStory: StoryObj = {
  name: 'SessionStats (empty)',
  parameters: {
    docs: { description: { story: '尚无记录时的空态' } },
  },
  render: () => (
    <div style={{ maxWidth: 640, margin: '0 auto' }}>
      <SessionStats sessions={[]} books={[]} />
    </div>
  ),
}

export const UndoToastStory: StoryObj = {
  name: 'UndoToast',
  parameters: {
    docs: {
      description: {
        story: '删除反馈 + 6 秒撤销窗（撤销栈与计时归路由所有）',
      },
    },
  },
  render: () => (
    <div style={{ maxWidth: 480, margin: '0 auto' }}>
      <UndoToast note="已删除三体（前 12 字）及 4 条记录" onUndo={fn()} />
    </div>
  ),
}

function TocDemo() {
  const [current, setCurrent] = useState('0')
  return (
    <div
      style={{ minHeight: 420, position: 'relative' }}
      className="rd has-toc"
    >
      <Toc
        items={[
          { key: '0', label: '第一章 · 起势' },
          { key: '1', label: '第二章 · 承转' },
          { key: '2', label: '第三章 · 合流' },
        ]}
        current={current}
        onJump={setCurrent}
      />
      <p style={{ marginLeft: 240, color: 'var(--muted)', fontSize: 13 }}>
        点击目录项切换当前章（拖宽窗口 ≥1200px 可见目录列）
      </p>
    </div>
  )
}

export const TocStory: StoryObj = {
  name: 'Toc',
  parameters: {
    docs: {
      description: {
        story:
          '左侧目录锚点列（≥1200px 显示；点击切换当前章 aria-current=location）',
      },
    },
    // .rd-toc is display:none below 1200px — the play needs the column visible,
    // and the SB10 manager chrome can leave the canvas narrower than that.
    // SB10 removed viewport.defaultViewport: a custom option + story globals instead.
    viewport: {
      options: {
        wide1280: {
          name: 'Wide 1280',
          styles: { width: '1280px', height: '800px' },
        },
      },
    },
  },
  globals: { viewport: 'wide1280' },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const ch3 = canvas.getByRole('button', { name: '第三章 · 合流' })
    await userEvent.click(ch3)
    await expect(ch3).toHaveAttribute('aria-current', 'location')
  },
  render: () => <TocDemo />,
}

function DrawerDemo() {
  const [open, setOpen] = useState(true)
  return (
    <div style={{ minHeight: 360, position: 'relative' }}>
      <button
        type="button"
        onClick={() => setOpen(true)}
        style={{ fontSize: 13, color: 'var(--hue-deep)' }}
      >
        点任意段落看伴读要点（重新打开抽屉）
      </button>
      <Drawer open={open} onClose={() => setOpen(false)} title="伴读">
        <p className="pts mono">第 2/10 段 · 25 字 · 已读 20%</p>
        <div className="wl">
          <h4>关键词</h4>
          <div className="kws">
            <span className="kw">注视点</span>
            <span className="kw">节奏</span>
          </div>
        </div>
      </Drawer>
    </div>
  )
}

export const DrawerStory: StoryObj = {
  name: 'Drawer',
  parameters: {
    docs: {
      description: {
        story: '非模态侧抽屉：右侧停靠（窄屏底部）· Esc 关闭 · 正文保持可滚动',
      },
    },
  },
  render: () => <DrawerDemo />,
}

export const ParagraphStageStory: StoryObj = {
  name: 'ParagraphStage',
  parameters: {
    docs: {
      description: {
        story:
          '整段涂黑舞台契约：done 涂黑 / cur 高亮+左侧浮动指针 / todo 待读 / .gu 逐词高亮',
      },
    },
  },
  render: () => (
    <div style={{ padding: '24px 34px', fontSize: 18 }}>
      <ParagraphStage
        steps={[
          {
            text: '读过的段落整段以色带隐去，行高与折行逐像素保持。',
            state: 'done',
          },
          {
            text: '当前的段落',
            state: 'cur',
            units: ['当前', '的', '段落', '保持', '全墨', '显示'],
          },
          { text: '未来的段落以九成墨色待读。', state: 'todo' },
        ]}
        guide={4}
      />
    </div>
  ),
}

function ReaderDemo() {
  const [cfg, setCfg] = useState({ lh: 2.1, fs: 17, w: 720 })
  const [timing, setTiming] = useState({
    elapsedSec: 75,
    running: true,
    paused: false,
  })
  const [cur, setCur] = useState(-1)
  void setTiming
  // live prev/next: step the highlighted paragraph and scroll it into view
  const step = (dir: 1 | -1) => {
    const ps = document.querySelectorAll('.rplist .rp')
    const next = Math.min(ps.length - 1, Math.max(0, (cur < 0 ? 0 : cur) + dir))
    setCur(next)
    ps[next]?.scrollIntoView({ block: 'center', behavior: 'smooth' })
  }
  return (
    <div
      className="rd"
      style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}
    >
      <Reader
        title="样章测试"
        meta="241 字符 · 10 段"
        paragraphs={[
          '速读训练需要专注的眼睛。稳定的节奏比爆发更重要。',
          '每一句话都在练习注视点的控制。理解与速度需要平衡。',
          '窗外的雨下了一整夜，清晨的空气里有泥土的气息。',
        ]}
        cfg={cfg}
        onCfg={(patch) => setCfg((c) => ({ ...c, ...patch }))}
        timing={timing}
        onToggleTimer={() =>
          setTiming((t) =>
            t.running
              ? { ...t, paused: !t.paused }
              : { ...t, running: true, paused: false },
          )
        }
        onSettle={() =>
          setTiming({ elapsedSec: 0, running: false, paused: false })
        }
        current={cur}
        onParagraphClick={setCur}
        onStep={step}
      />
    </div>
  )
}

export const ReaderStory: StoryObj = {
  name: 'Reader',
  parameters: {
    docs: {
      description: {
        story:
          '阅读屋整页壳：工具行（计时/暂停继续/结算/‹› 段落步进/Aa 版面）+ 衬线正文',
      },
    },
  },
  render: () => <ReaderDemo />,
}

function TrainerConfigDemo() {
  const [mode, setMode] = useState('rsvp')
  const [wpm, setWpm] = useState(350)
  return (
    <TrainerConfig
      heading="怎么练 · 样章测试"
      cardTitle="怎么练？"
      cardSub="样章测试 · 全文 241 字符"
      onStart={() => {}}
      footer={<button className="vc-mgmt-toggle">‹ 换一本书</button>}
    >
      <ModeCardGroup value={mode} onValue={setMode}>
        <ModeCard
          value="rsvp"
          title="逐词快闪"
          desc="文字定在一点闪现，眼睛不动"
        />
        <ModeCard
          value="flash"
          title="行组闪视"
          desc="几行一组，整组一起翻页"
        />
      </ModeCardGroup>
      <div className="vc-steps">
        <StepRow
          label="速度（字/分钟）"
          min={50}
          max={9000}
          step={10}
          value={wpm}
          onSet={setWpm}
          hint="新手建议 300–450，中文默读约 300–500。"
        />
      </div>
    </TrainerConfig>
  )
}

export const TrainerConfigStory: StoryObj = {
  name: 'Trainer · Config',
  parameters: {
    docs: {
      description: {
        story: '训练配置页壳：流程点 + 怎么练卡片（模式卡 + 步进器 + 开始）',
      },
    },
  },
  render: () => <TrainerConfigDemo />,
}

export const TrainerStageStory: StoryObj = {
  name: 'Trainer · Stage',
  parameters: {
    docs: {
      description: {
        story:
          '全屏训练态壳：退出条 + 进度条（ref 直写）+ 中央翻转区 + 边缘步进 + 暂停层',
      },
    },
  },
  render: () => (
    <div style={{ position: 'relative', height: 420, overflow: 'hidden' }}>
      <TrainerStage
        onExit={() => {}}
        title="样章测试"
        stageRef={() => {}}
        progRef={() => {}}
        stateRef={() => {}}
        charsRef={() => {}}
        paused
        playPop={0}
        onPlayPopEnd={() => {}}
        onSkip={() => {}}
        onToggleStage={() => {}}
        skipWord="一段"
        tcfgOpen
        onToggleTcfg={() => {}}
        tcfg={
          <StepRow
            label="字号"
            min={12}
            max={216}
            step={1}
            value={56}
            onSet={() => {}}
          />
        }
      />
    </div>
  ),
}

export const TrainerResultStory: StoryObj = {
  name: 'Trainer · Result',
  parameters: {
    docs: {
      description: {
        story: '结果卡壳：大读数 + 事实行 + 评分/测验插槽 + 行动钮',
      },
    },
  },
  render: () => (
    <TrainerResult
      heading="阅读完成"
      big={412}
      cap="字/分钟"
      facts={
        <>
          <span>
            <b>1:32</b>用时
          </span>
          <span>
            <b>241</b>总量 字
          </span>
          <span>
            <b>逐词快闪</b>模式
          </span>
        </>
      }
      onAgain={() => {}}
      onSwap={() => {}}
    />
  ),
}
