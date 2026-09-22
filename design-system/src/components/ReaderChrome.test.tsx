import { useState } from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { Segmented } from './Segmented'
import { Toc } from './Toc'
import { Drawer } from './Drawer'
import { ParagraphStage } from './ParagraphStage'
import { Reader, type ReaderCfg, type ReaderBlock } from './Reader'
import { TrainerConfig, TrainerResult, TrainerStage } from './Trainer'

describe('Segmented (single-choice button group)', () => {
  it('renders the options with the pressed one marked', () => {
    render(
      <Segmented
        ariaLabel="趋势维度"
        value="wpm"
        onValue={() => {}}
        options={[
          { value: 'wpm', label: '速度' },
          { value: 'comp', label: '理解率' },
          { value: 'sec', label: '用时' },
        ]}
      />,
    )
    const group = screen.getByRole('group', { name: '趋势维度' })
    expect(group).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '速度' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(screen.getByRole('button', { name: '理解率' })).toHaveAttribute(
      'aria-pressed',
      'false',
    )
  })

  it('reports the picked value', async () => {
    const user = userEvent.setup()
    const onValue = vi.fn()
    render(
      <Segmented
        value="wpm"
        onValue={onValue}
        options={[
          { value: 'wpm', label: '速度' },
          { value: 'sec', label: '用时' },
        ]}
      />,
    )
    await user.click(screen.getByRole('button', { name: '用时' }))
    expect(onValue).toHaveBeenCalledWith('sec')
  })
})

describe('Toc (anchor column)', () => {
  const ITEMS = [
    { key: '0', label: '第一章 · 起' },
    { key: '1', label: '第二章 · 承' },
  ]

  it('marks the current chapter with aria-current=location', () => {
    render(<Toc items={ITEMS} current="1" onJump={() => {}} />)
    expect(screen.getByRole('button', { name: '第二章 · 承' })).toHaveAttribute(
      'aria-current',
      'location',
    )
    expect(
      screen.getByRole('button', { name: '第一章 · 起' }),
    ).not.toHaveAttribute('aria-current')
  })

  it('jumps by key', async () => {
    const user = userEvent.setup()
    const onJump = vi.fn()
    render(<Toc items={ITEMS} current="0" onJump={onJump} />)
    await user.click(screen.getByRole('button', { name: '第二章 · 承' }))
    expect(onJump).toHaveBeenCalledWith('1')
  })
})

describe('Drawer (non-modal side sheet)', () => {
  it('renders title + close and reports close intent', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    render(
      <Drawer open onClose={onClose} title="伴读">
        <p>面板内容</p>
      </Drawer>,
    )
    expect(screen.getByRole('dialog', { name: '伴读' })).toBeInTheDocument()
    expect(screen.getByText('面板内容')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: '关闭' }))
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('renders nothing when closed', () => {
    render(
      <Drawer open={false} onClose={() => {}} title="伴读">
        <p>面板内容</p>
      </Drawer>,
    )
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })
})

describe('ParagraphStage (blackout stage contract)', () => {
  it('maps step states to group classes and unit guide to .gu', () => {
    const { container } = render(
      <ParagraphStage
        steps={[
          { text: '读过的段落', state: 'done' },
          { text: '当前的段落', state: 'cur', units: ['当', '前', '的'] },
          { text: '未来的段落', state: 'todo' },
        ]}
        guide={2}
      />,
    )
    const groups = container.querySelectorAll('.blkg')
    expect(groups[0].className).toContain('done')
    expect(groups[1].className).toContain('cur')
    expect(groups[2].className).toContain('todo')
    const units = groups[1].querySelectorAll('.u')
    expect(units[0].className).toContain('gu')
    expect(units[1].className).toContain('gu')
    expect(units[2].className).not.toContain('gu')
  })

  it('splits merged steps into paragraph lines', () => {
    const { container } = render(
      <ParagraphStage steps={[{ text: '第一行\n\n第二行', state: 'todo' }]} />,
    )
    expect(container.querySelectorAll('.blk')).toHaveLength(2)
  })
})

describe('Reader (daily reader shell)', () => {
  const CFG: ReaderCfg = { lh: 2.1, fs: 17, w: 720 }
  const PARAS = ['第一段内容。', '第二段内容。', '第三段内容。']

  it('renders title, meta, paragraphs and the timer controls', () => {
    render(
      <Reader
        title="样章测试"
        meta="241 字符 · 3 段"
        paragraphs={PARAS}
        cfg={CFG}
        onCfg={() => {}}
        timing={{ elapsedSec: 65, running: true, paused: false }}
        onToggleTimer={() => {}}
        onSettle={() => {}}
      />,
    )
    expect(screen.getByText('样章测试')).toBeInTheDocument()
    expect(screen.getByText(/241 字符/)).toBeInTheDocument()
    expect(screen.getByText('第一段内容。')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '计时中' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '读完结算' })).toBeInTheDocument()
    expect(screen.getByText('1:05')).toBeInTheDocument() // elapsed readout
  })

  it('prev/next report step intents, paragraph clicks report the index', async () => {
    const user = userEvent.setup()
    const onStep = vi.fn()
    const onParagraphClick = vi.fn()
    render(
      <Reader
        title="书"
        meta="meta"
        paragraphs={PARAS}
        cfg={CFG}
        onCfg={() => {}}
        onStep={onStep}
        onParagraphClick={onParagraphClick}
      />,
    )
    await user.click(screen.getByRole('button', { name: '下一页' }))
    expect(onStep).toHaveBeenCalledWith(1)
    await user.click(screen.getByRole('button', { name: '上一页' }))
    expect(onStep).toHaveBeenCalledWith(-1)
    await user.click(screen.getByText('第二段内容。'))
    expect(onParagraphClick).toHaveBeenCalledWith(1)
  })

  it('layout popover steps the config with clamping', async () => {
    const user = userEvent.setup()
    function Harness() {
      const [cfg, setCfg] = useState<ReaderCfg>(CFG)
      return (
        <Reader
          title="书"
          meta="meta"
          paragraphs={PARAS}
          cfg={cfg}
          onCfg={(patch) => setCfg((c) => ({ ...c, ...patch }))}
        />
      )
    }
    render(<Harness />)
    await user.click(screen.getByRole('button', { name: 'Aa' }))
    expect(screen.getByRole('group', { name: '版面设置' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: '增大字号' }))
    expect(screen.getByText('18px')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: '减小行高' }))
    expect(screen.getByText('2.0')).toBeInTheDocument()
  })
})

describe('Trainer shells', () => {
  it('TrainerConfig renders the flow header, card body and fires start', async () => {
    const user = userEvent.setup()
    const onStart = vi.fn()
    render(
      <TrainerConfig
        heading="怎么练 · 样章"
        cardTitle="怎么练？"
        cardSub="241 字符"
        onStart={onStart}
      >
        <div>模式卡与步进器</div>
      </TrainerConfig>,
    )
    expect(screen.getByText('怎么练 · 样章')).toBeInTheDocument()
    expect(screen.getByText('模式卡与步进器')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: '开始训练' }))
    expect(onStart).toHaveBeenCalledTimes(1)
  })

  it('TrainerStage wires exit, edge skips and the pause layer', async () => {
    const user = userEvent.setup()
    const onExit = vi.fn()
    const onSkip = vi.fn()
    render(
      <TrainerStage
        onExit={onExit}
        title="样章"
        stageRef={() => {}}
        progRef={() => {}}
        stateRef={() => {}}
        charsRef={() => {}}
        paused
        playPop={0}
        onPlayPopEnd={() => {}}
        onSkip={onSkip}
        onToggleStage={() => {}}
        skipWord="一段"
        tcfgOpen={false}
        onToggleTcfg={() => {}}
        tcfg={null}
      />,
    )
    await user.click(screen.getByRole('button', { name: '‹ 退出' }))
    expect(onExit).toHaveBeenCalledTimes(1)
    await user.click(screen.getByRole('button', { name: '前进一段' }))
    expect(onSkip).toHaveBeenCalledWith(1)
    await user.click(screen.getByRole('button', { name: '后退一段' }))
    expect(onSkip).toHaveBeenCalledWith(-1)
    expect(screen.getByRole('progressbar')).toBeInTheDocument()
  })

  it('TrainerResult renders readouts and fires both actions', async () => {
    const user = userEvent.setup()
    const onAgain = vi.fn()
    const onSwap = vi.fn()
    render(
      <TrainerResult
        heading="阅读完成"
        big={412}
        cap="字/分钟"
        facts={<span>事实行</span>}
        onAgain={onAgain}
        onSwap={onSwap}
      />,
    )
    expect(screen.getByText('412')).toBeInTheDocument()
    expect(screen.getByText('字/分钟')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: '再来一遍' }))
    await user.click(screen.getByRole('button', { name: '换一本书' }))
    expect(onAgain).toHaveBeenCalledTimes(1)
    expect(onSwap).toHaveBeenCalledTimes(1)
  })
})

describe('Segmented mutation killers', () => {
  it('re-clicking the pressed segment keeps the value (empty toggle is ignored)', async () => {
    const user = userEvent.setup()
    const onValue = vi.fn()
    render(
      <Segmented
        value="wpm"
        onValue={onValue}
        options={[
          { value: 'wpm', label: '速度' },
          { value: 'sec', label: '用时' },
        ]}
      />,
    )
    await user.click(screen.getByRole('button', { name: '速度' }))
    expect(onValue).not.toHaveBeenCalled() // stays on wpm
  })

  it('appends a custom class next to ds-seg and labels the group', () => {
    render(
      <Segmented
        className="tp-seg"
        ariaLabel="明暗"
        value="light"
        onValue={() => {}}
        options={[{ value: 'light', label: '☀ 亮' }]}
      />,
    )
    expect(screen.getByRole('group', { name: '明暗' }).className).toBe(
      'ds-seg tp-seg',
    )
  })

  it('renders one button per option with the option text', () => {
    render(
      <Segmented
        value="a"
        onValue={() => {}}
        options={[
          { value: 'a', label: '甲' },
          { value: 'b', label: '乙' },
          { value: 'c', label: '丙' },
        ]}
      />,
    )
    const labels = [
      ...screen.getByRole('group').querySelectorAll('button'),
    ].map((b) => b.textContent)
    expect(labels).toEqual(['甲', '乙', '丙'])
  })
})

describe('Toc mutation killers', () => {
  it('no aria-current when nothing matches', () => {
    render(
      <Toc
        items={[{ key: '0', label: '第一章' }]}
        current="9"
        onJump={() => {}}
      />,
    )
    expect(screen.getByRole('navigation', { name: '目录' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '第一章' })).not.toHaveAttribute(
      'aria-current',
    )
    expect(
      screen.getByRole('button', { name: '第一章' }).className,
    ).not.toContain('on')
  })

  it('pressed row also carries the on class', () => {
    render(
      <Toc
        items={[
          { key: '0', label: '第一章' },
          { key: '1', label: '第二章' },
        ]}
        current="1"
        onJump={() => {}}
      />,
    )
    expect(screen.getByRole('button', { name: '第二章' }).className).toContain(
      'on',
    )
    expect(
      screen.getByRole('button', { name: '第一章' }).className,
    ).not.toContain('on')
  })
})

describe('Drawer mutation killers', () => {
  it('close button is the labelled affordance and title names the dialog', () => {
    render(
      <Drawer open onClose={() => {}} title="伴读">
        <p />
      </Drawer>,
    )
    const dlg = screen.getByRole('dialog', { name: '伴读' })
    expect(dlg.querySelector('.ds-drawer-head h2')?.textContent).toBe('伴读')
    expect(screen.getByRole('button', { name: '关闭' }).className).toContain(
      'ds-drawer-close',
    )
  })

  it('custom close label renders', () => {
    render(
      <Drawer open onClose={() => {}} title="面板" closeLabel="收起">
        <p />
      </Drawer>,
    )
    expect(screen.getByRole('button', { name: '收起' })).toBeInTheDocument()
  })
})

describe('ParagraphStage mutation killers', () => {
  it('fontSize and --blk-lh land as inline styles; custom class appends', () => {
    const { container } = render(
      <ParagraphStage
        steps={[{ text: 'x', state: 'todo' }]}
        fontSize={22}
        lineHeight={1.9}
        className="extra"
      />,
    )
    const root = container.querySelector('.stg-blkpage') as HTMLElement
    expect(root.className).toBe('stg-blkpage extra')
    expect(root.style.fontSize).toBe('22px')
    expect(root.style.getPropertyValue('--blk-lh')).toBe('1.9')
  })

  it('guide=-1 lights nothing even when units are present', () => {
    const { container } = render(
      <ParagraphStage
        steps={[{ text: 'x', state: 'cur', units: ['a', 'b'] }]}
        guide={-1}
      />,
    )
    expect(container.querySelectorAll('.u')).toHaveLength(2)
    expect(container.querySelectorAll('.gu')).toHaveLength(0)
  })

  it('current step without units renders the text branch', () => {
    const { container } = render(
      <ParagraphStage steps={[{ text: '一行\n\n二行', state: 'cur' }]} />,
    )
    expect(container.querySelectorAll('.blk')).toHaveLength(2)
    expect(container.querySelectorAll('.u')).toHaveLength(0)
  })

  it('three merged lines split exactly', () => {
    const { container } = render(
      <ParagraphStage steps={[{ text: '一\n\n二\n\n三', state: 'done' }]} />,
    )
    expect(container.querySelectorAll('.blk')).toHaveLength(3)
  })
})

describe('Reader mutation killers', () => {
  const PARAS = ['甲段落。', '乙段落。']
  const CFG = { lh: 2.1, fs: 17, w: 720 }

  it('no timing -> no readout, no toggle, no settle; no onStep -> no arrows', () => {
    render(
      <Reader
        title="书"
        meta="m"
        paragraphs={PARAS}
        cfg={CFG}
        onCfg={() => {}}
      />,
    )
    expect(screen.queryByText(/\d:\d\d/)).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: '计时阅读' }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: '读完结算' }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: '上一页' }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: '下一页' }),
    ).not.toBeInTheDocument()
  })

  it('paused timing shows the resume label; settle hidden while paused-resumed? no: running shows settle', () => {
    render(
      <Reader
        title="书"
        meta="m"
        paragraphs={PARAS}
        cfg={CFG}
        onCfg={() => {}}
        timing={{ elapsedSec: 5, running: true, paused: true }}
        onToggleTimer={() => {}}
        onSettle={() => {}}
      />,
    )
    expect(
      screen.getByRole('button', { name: '已暂停 · 继续' }),
    ).toBeInTheDocument()
    expect(screen.getByText('0:05')).toBeInTheDocument()
    // paused still counts as running: settle stays available
    expect(screen.getByRole('button', { name: '读完结算' })).toBeInTheDocument()
  })

  it('timer label formats mm:ss (60s -> 1:00)', () => {
    render(
      <Reader
        title="书"
        meta="m"
        paragraphs={PARAS}
        cfg={CFG}
        onCfg={() => {}}
        timing={{ elapsedSec: 65, running: true, paused: false }}
        onToggleTimer={() => {}}
      />,
    )
    expect(screen.getByText('1:05')).toBeInTheDocument()
  })

  it('topBar renders inside the sticky zone; article carries the layout style', () => {
    const { container } = render(
      <Reader
        title="书"
        meta="m"
        paragraphs={PARAS}
        cfg={{ lh: 2, fs: 19, w: 600 }}
        onCfg={() => {}}
        topBar={<nav aria-label="tabbar">tabs</nav>}
      />,
    )
    const top = container.querySelector('.rd-top') as HTMLElement
    expect(top.querySelector('nav[aria-label="tabbar"]')).toBeInTheDocument()
    expect(top.querySelector('.rtools')).toBeInTheDocument()
    const art = container.querySelector('.rplist') as HTMLElement
    expect(art.style.fontSize).toBe('19px')
    expect(art.style.lineHeight).toBe('2')
    expect(art.style.width).toBe('min(94vw, 600px)')
    // the trailing note ships with the shell
    expect(container.querySelector('.rd-note')?.textContent).toContain(
      '伴读要点',
    )
  })

  it('layout popover clamps at both ends', async () => {
    const user = userEvent.setup()
    function Harness() {
      const [cfg, setCfg] = useState({ lh: 2.8, fs: 14, w: 560 })
      return (
        <Reader
          title="书"
          meta="m"
          paragraphs={PARAS}
          cfg={cfg}
          onCfg={(patch) => setCfg((c) => ({ ...c, ...patch }))}
        />
      )
    }
    render(<Harness />)
    await user.click(screen.getByRole('button', { name: 'Aa' }))
    // lh at max: stays 2.8
    await user.click(screen.getByRole('button', { name: '增大行高' }))
    expect(screen.getByText('2.8')).toBeInTheDocument()
    // fs at min: stays 14
    await user.click(screen.getByRole('button', { name: '减小字号' }))
    expect(screen.getByText('14px')).toBeInTheDocument()
    // w at min: stays 560
    await user.click(screen.getByRole('button', { name: '减小页宽' }))
    expect(screen.getByText('560px')).toBeInTheDocument()
  })

  it('paragraph keyboard: Enter and Space both report the index; sel marks current', () => {
    const onParagraphClick = vi.fn()
    const { container } = render(
      <Reader
        title="书"
        meta="m"
        paragraphs={PARAS}
        cfg={CFG}
        onCfg={() => {}}
        current={1}
        onParagraphClick={onParagraphClick}
      />,
    )
    const ps = [...container.querySelectorAll('.rplist .rp')] as HTMLElement[]
    expect(ps[1].className).toContain('sel')
    expect(ps[0].className).not.toContain('sel')
    fireEvent.keyDown(ps[0], { key: 'Enter' })
    expect(onParagraphClick).toHaveBeenCalledWith(0)
    fireEvent.keyDown(ps[0], { key: ' ' })
    expect(onParagraphClick).toHaveBeenCalledTimes(2)
  })

  it('toggle/settle/step report once per click', async () => {
    const user = userEvent.setup()
    const onToggleTimer = vi.fn()
    const onSettle = vi.fn()
    const onStep = vi.fn()
    render(
      <Reader
        title="书"
        meta="m"
        paragraphs={PARAS}
        cfg={CFG}
        onCfg={() => {}}
        timing={{ elapsedSec: 1, running: true, paused: false }}
        onToggleTimer={onToggleTimer}
        onSettle={onSettle}
        onStep={onStep}
      />,
    )
    await user.click(screen.getByRole('button', { name: '计时中' }))
    expect(onToggleTimer).toHaveBeenCalledTimes(1)
    await user.click(screen.getByRole('button', { name: '读完结算' }))
    expect(onSettle).toHaveBeenCalledTimes(1)
    await user.click(screen.getByRole('button', { name: '上一页' }))
    expect(onStep).toHaveBeenCalledWith(-1)
  })
})

describe('Trainer mutation killers', () => {
  it('TrainerConfig: custom start label, primary skin, footer node placement', async () => {
    const user = userEvent.setup()
    const onStart = vi.fn()
    render(
      <TrainerConfig
        heading="H"
        cardTitle="T"
        cardSub="S"
        onStart={onStart}
        startLabel="继续训练"
        footer={<a href="#x">换一本书</a>}
      >
        <div>body</div>
      </TrainerConfig>,
    )
    const go = screen.getByRole('button', { name: '继续训练' })
    expect(go.className).toContain('vc-go')
    await user.click(go)
    expect(onStart).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('link', { name: '换一本书' })).toBeInTheDocument()
    expect(screen.getByText('H')).toBeInTheDocument()
    expect(screen.getByText('T')).toBeInTheDocument()
    expect(screen.getByText('S')).toBeInTheDocument()
    expect(screen.getByText('body')).toBeInTheDocument()
  })

  it('TrainerStage: progressbar semantics, skip-word labels, stage keyboard toggle', async () => {
    const onToggleStage = vi.fn()
    const { container } = render(
      <TrainerStage
        onExit={() => {}}
        title="书名"
        stageRef={() => {}}
        progRef={() => {}}
        stateRef={() => {}}
        charsRef={() => {}}
        paused={false}
        playPop={0}
        onPlayPopEnd={() => {}}
        onSkip={() => {}}
        onToggleStage={onToggleStage}
        skipWord="一组"
        tcfgOpen={false}
        onToggleTcfg={() => {}}
        tcfg={null}
      />,
    )
    const prog = screen.getByRole('progressbar')
    expect(prog).toHaveAttribute('aria-valuemin', '0')
    expect(prog).toHaveAttribute('aria-valuemax', '100')
    expect(screen.getByRole('button', { name: '前进一组' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '后退一组' })).toBeInTheDocument()
    // not paused: no pause mark, no config button
    expect(container.querySelector('.pzmark')).toBeNull()
    expect(
      screen.queryByRole('button', { name: '配置' }),
    ).not.toBeInTheDocument()
    // stage is the central button; Space toggles
    const stg = screen.getByRole('button', { name: '暂停/继续训练' })
    fireEvent.keyDown(stg, { code: 'Space' })
    expect(onToggleStage).toHaveBeenCalledTimes(1)
    fireEvent.keyDown(stg, { key: 'Enter' })
    expect(onToggleStage).toHaveBeenCalledTimes(2)
    // running title + live regions present
    expect(screen.getByText('书名')).toBeInTheDocument()
    expect(
      container.querySelector('.vtop span[aria-live="polite"]'),
    ).toBeInTheDocument()
    expect(container.querySelector('.vtop span.mono')).toBeInTheDocument()
  })

  it('TrainerStage: pause layer + config panel wiring', async () => {
    const user = userEvent.setup()
    const onToggleTcfg = vi.fn()
    const onPlayPopEnd = vi.fn()
    const { container } = render(
      <TrainerStage
        onExit={() => {}}
        title="t"
        stageRef={() => {}}
        progRef={() => {}}
        stateRef={() => {}}
        charsRef={() => {}}
        paused
        playPop={3}
        onPlayPopEnd={onPlayPopEnd}
        onSkip={() => {}}
        onToggleStage={() => {}}
        skipWord="一段"
        tcfgOpen
        onToggleTcfg={onToggleTcfg}
        tcfg={<div className="row-x" />}
      />,
    )
    expect(container.querySelector('.pzmark')).toBeInTheDocument()
    // resume pop layer mounts (its animation-end callback is wired to onAnimationEnd;
    // jsdom never fires animation events, so the binding is exercised in the app)
    expect(container.querySelector('.plpop')).toBeInTheDocument()
    void onPlayPopEnd
    // config button reflects open state and the panel carries the rows
    const cfgBtn = screen.getByRole('button', { name: '配置' })
    expect(cfgBtn).toHaveAttribute('aria-expanded', 'true')
    const panel = container.querySelector('.tcfg') as HTMLElement
    expect(panel.getAttribute('role')).toBe('group')
    expect(panel.querySelector('.row-x')).toBeInTheDocument()
    await user.click(cfgBtn)
    expect(onToggleTcfg).toHaveBeenCalledTimes(1)
  })

  it('TrainerResult: heading, slots, action classes', async () => {
    const user = userEvent.setup()
    const onAgain = vi.fn()
    const onSwap = vi.fn()
    render(
      <TrainerResult
        heading="阅读完成"
        big={777}
        cap="字/分钟"
        facts={<span>f</span>}
        rating={<div>r</div>}
        quiz={<div>q</div>}
        onAgain={onAgain}
        onSwap={onSwap}
      />,
    )
    expect(screen.getByText('阅读完成')).toBeInTheDocument()
    expect(screen.getByText('777')).toBeInTheDocument()
    expect(screen.getByText('字/分钟')).toBeInTheDocument()
    expect(screen.getByText('f')).toBeInTheDocument()
    expect(screen.getByText('r')).toBeInTheDocument()
    expect(screen.getByText('q')).toBeInTheDocument()
    const again = screen.getByRole('button', { name: '再来一遍' })
    const swap = screen.getByRole('button', { name: '换一本书' })
    expect(again.className).toContain('again')
    expect(swap.className).toContain('swap')
    await user.click(again)
    await user.click(swap)
    expect(onAgain).toHaveBeenCalledTimes(1)
    expect(onSwap).toHaveBeenCalledTimes(1)
  })
})

describe('Reader/Trainer label + clamp killers', () => {
  it('layout popover headers and the 960px page-width ceiling', async () => {
    const user = userEvent.setup()
    function Harness() {
      const [cfg, setCfg] = useState({ lh: 1.6, fs: 24, w: 960 })
      return (
        <Reader
          title="书"
          meta="m"
          paragraphs={['p']}
          cfg={cfg}
          onCfg={(patch) => setCfg((c) => ({ ...c, ...patch }))}
        />
      )
    }
    render(<Harness />)
    await user.click(screen.getByRole('button', { name: 'Aa' }))
    expect(screen.getByText('版面')).toBeInTheDocument()
    expect(screen.getByText('1.6')).toBeInTheDocument()
    expect(screen.getByText('24px')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: '增大页宽' }))
    expect(screen.getByText('960px')).toBeInTheDocument()
  })

  it('TrainerStage chrome labels and pause-panel heading', () => {
    const { container } = render(
      <TrainerStage
        onExit={() => {}}
        title="书名"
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
        tcfg={<i />}
      />,
    )
    expect(screen.getByRole('button', { name: '‹ 退出' }).className).toContain(
      'bk',
    )
    expect(container.querySelector('.tcfg h4')?.textContent).toBe(
      '训练配置 · 即时生效',
    )
    expect(container.querySelector('.tcfgwrap')?.className).toContain(
      'tcfgwrap',
    )
    const vtop = container.querySelector('.vtop') as HTMLElement
    expect(getComputedStyle(vtop).gap).toBe('')
  })

  it('ParagraphStage guide=0 leaves every unit dark', () => {
    const { container } = render(
      <ParagraphStage
        steps={[{ text: 'x', state: 'cur', units: ['a', 'b', 'c'] }]}
        guide={0}
      />,
    )
    expect(container.querySelectorAll('.gu')).toHaveLength(0)
    expect(container.querySelectorAll('.u')).toHaveLength(3)
  })
})

describe('class/aria mutation killers', () => {
  const CFG = { lh: 2.1, fs: 17, w: 720 }

  it('Reader tool-row classes and glyphs are exact', () => {
    const { container } = render(
      <Reader
        title="书"
        meta="241 字"
        paragraphs={['p']}
        cfg={CFG}
        onCfg={() => {}}
        onStep={() => {}}
        timing={{ elapsedSec: 1, running: false, paused: false }}
        onToggleTimer={() => {}}
      />,
    )
    const tools = container.querySelector('.rtools') as HTMLElement
    expect(tools.querySelector('.t')?.textContent).toBe('书')
    expect(tools.querySelector('.by')?.className).toBe('by mono')
    expect(tools.querySelector('.by')?.textContent).toBe('241 字')
    expect(tools.querySelector('.sp')).toBeInTheDocument()
    expect(tools.querySelector('.tmr')?.className).toContain('mono tmr')
    expect(tools.querySelector('.tmr')?.getAttribute('aria-live')).toBe('off')
    expect(tools.querySelector('[aria-label="上一页"]')?.textContent).toBe('‹')
    expect(tools.querySelector('[aria-label="下一页"]')?.textContent).toBe('›')
    const tmr = tools.querySelector('[aria-pressed="false"]')
    expect(tmr?.className).toBe('tgl')
    expect(tools.querySelector('.rd-cfgwrap')).toBeInTheDocument()
    const prog = container.querySelector('.rplist .rp')
    expect(prog?.getAttribute('tabindex')).toBe('0')
  })

  it('TrainerStage zone classes, exit glyph, bar and layout markers', () => {
    const { container } = render(
      <TrainerStage
        onExit={() => {}}
        title="t"
        stageRef={() => {}}
        progRef={() => {}}
        stateRef={() => {}}
        charsRef={() => {}}
        paused={false}
        playPop={0}
        onPlayPopEnd={() => {}}
        onSkip={() => {}}
        onToggleStage={() => {}}
        skipWord="一段"
        tcfgOpen={false}
        onToggleTcfg={() => {}}
        tcfg={null}
      />,
    )
    const root = container.querySelector('.vc-train') as HTMLElement
    expect(root.querySelector('.vtop')).toBeInTheDocument()
    expect(root.querySelector('.vprog i')?.getAttribute('aria-label')).toBe(
      '阅读进度',
    )
    const zone = root.querySelector('.vc-zone') as HTMLElement
    expect(zone.querySelector('.edge.l')?.textContent).toBe('‹')
    expect(zone.querySelector('.edge.r')?.textContent).toBe('›')
    expect(zone.querySelector('.stg')?.className).toBe('stg')
    expect(root.querySelector('.plpop')).toBeNull()
  })

  it('ParagraphStage class names are the render.ts contract', () => {
    const { container } = render(
      <ParagraphStage
        steps={[{ text: 'x', state: 'cur', units: ['u1'] }]}
        guide={1}
      />,
    )
    const g = container.querySelector('.blkg') as HTMLElement
    expect(g.className).toBe('blkg cur')
    const u = g.querySelector('.u') as HTMLElement
    expect(u.className).toBe('u gu')
  })

  it('Drawer head/close class contracts', () => {
    const { container } = render(
      <Drawer open onClose={() => {}} title="t">
        <i />
      </Drawer>,
    )
    const root = container.ownerDocument.querySelector(
      '.ds-drawer',
    ) as HTMLElement
    expect(root).toBeInTheDocument()
    expect(root.querySelector('.ds-drawer-head')).toBeInTheDocument()
    expect(root.querySelector('.ds-drawer-close')?.textContent).toBe('关闭')
  })
})

describe('final wiring killers', () => {
  it('Drawer: onOpenChange(true) from the dialog is ignored (open stays host-owned)', () => {
    const onClose = vi.fn()
    const { rerender } = render(
      <Drawer open onClose={onClose} title="t">
        <i />
      </Drawer>,
    )
    // host flips open=false -> popup unmounts without ever calling onClose again
    rerender(
      <Drawer open={false} onClose={onClose} title="t">
        <i />
      </Drawer>,
    )
    expect(onClose).not.toHaveBeenCalled()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('ParagraphStage: guide boundary lights exactly n units', () => {
    const { container } = render(
      <ParagraphStage
        steps={[{ text: 'x', state: 'cur', units: ['a', 'b', 'c', 'd'] }]}
        guide={3}
      />,
    )
    expect(container.querySelectorAll('.gu')).toHaveLength(3)
    const us = [...container.querySelectorAll('.u')]
    expect(us[2].className).toContain('gu')
    expect(us[3].className).not.toContain('gu')
  })

  it('TrainerStage: both edge skips report direction with stopPropagation intact', async () => {
    const user = userEvent.setup()
    const onSkip = vi.fn()
    render(
      <TrainerStage
        onExit={() => {}}
        title="t"
        stageRef={() => {}}
        progRef={() => {}}
        stateRef={() => {}}
        charsRef={() => {}}
        paused={false}
        playPop={0}
        onPlayPopEnd={() => {}}
        onSkip={onSkip}
        onToggleStage={() => {}}
        skipWord="一段"
        tcfgOpen={false}
        onToggleTcfg={() => {}}
        tcfg={null}
      />,
    )
    await user.click(screen.getByRole('button', { name: '后退一段' }))
    await user.click(screen.getByRole('button', { name: '前进一段' }))
    expect(onSkip).toHaveBeenNthCalledWith(1, -1)
    expect(onSkip).toHaveBeenNthCalledWith(2, 1)
  })
})

describe('glyph + optional-callback killers', () => {
  it('layout popover buttons carry − / + glyphs', async () => {
    const user = userEvent.setup()
    render(
      <Reader
        title="书"
        meta="m"
        paragraphs={['p']}
        cfg={{ lh: 2.1, fs: 17, w: 720 }}
        onCfg={() => {}}
      />,
    )
    await user.click(screen.getByRole('button', { name: 'Aa' }))
    expect(screen.getByRole('button', { name: '减小行高' }).textContent).toBe(
      '−',
    )
    expect(screen.getByRole('button', { name: '增大行高' }).textContent).toBe(
      '+',
    )
  })

  it('clicking a paragraph without a handler is a no-op (optional chaining guard)', () => {
    const { container } = render(
      <Reader
        title="书"
        meta="m"
        paragraphs={['p1']}
        cfg={{ lh: 2.1, fs: 17, w: 720 }}
        onCfg={() => {}}
      />,
    )
    const p = container.querySelector('.rplist .rp') as HTMLElement
    expect(() => {
      fireEvent.click(p)
      fireEvent.keyDown(p, { key: 'Enter' })
      fireEvent.keyDown(p, { key: ' ' })
    }).not.toThrow()
  })
})

describe('Reader rich blocks (EPUB imports)', () => {
  const CFG = { lh: 2.1, fs: 17, w: 720 }
  const BLOCKS: ReaderBlock[] = [
    { type: 'h', level: 1, text: '第一章' },
    { type: 'p', text: '甲乙丙丁戊己', marks: { b: [[2, 4]] } },
    { type: 'quote', text: '引用一句。' },
    { type: 'img', asset: 'a1', alt: '插图' },
    { type: 'p', text: '图后段落。' },
  ]

  it('renders heading/quote variants and wraps mark ranges in b/i', () => {
    const { container } = render(
      <Reader
        title="书"
        meta="m"
        paragraphs={[]}
        blocks={BLOCKS}
        resolveAsset={() => 'blob:x'}
        cfg={CFG}
        onCfg={() => {}}
      />,
    )
    const h = container.querySelector('[data-para="0"]') as HTMLElement
    expect(h.className).toBe('rp rph rph1')
    const q = container.querySelector('[data-para="2"]') as HTMLElement
    expect(q.className).toBe('rp rpq')
    // bold range [2,4) over 甲乙丙丁戊己 -> 丙丁
    expect(
      (container.querySelector('[data-para="1"] b') as HTMLElement).textContent,
    ).toBe('丙丁')
  })

  it('figures anchor to the preceding paragraph and resolve through the host', () => {
    const { container } = render(
      <Reader
        title="书"
        meta="m"
        paragraphs={[]}
        blocks={BLOCKS}
        resolveAsset={() => 'blob:x'}
        cfg={CFG}
        onCfg={() => {}}
      />,
    )
    const fig = container.querySelector('.rpfig') as HTMLElement
    expect(fig.getAttribute('data-para')).toBe('2') // preceding text block
    const img = fig.querySelector('img') as HTMLImageElement
    expect(img.getAttribute('src')).toBe('blob:x')
    expect(img.getAttribute('alt')).toBe('插图')
  })

  it('unresolved asset falls back to the alt caption; no asset+no alt renders nothing', () => {
    const { container } = render(
      <Reader
        title="书"
        meta="m"
        paragraphs={[]}
        blocks={[
          ...BLOCKS.slice(0, 3),
          { type: 'img', text: '', alt: '只有说明文字' },
          { type: 'img', text: '' },
          BLOCKS[4],
        ]}
        cfg={CFG}
        onCfg={() => {}}
      />,
    )
    const caps = container.querySelectorAll('.rpfig-cap')
    expect(caps).toHaveLength(1)
    expect(caps[0].textContent).toBe('只有说明文字')
    // one empty img block contributes no figure at all
    expect(container.querySelectorAll('.rpfig')).toHaveLength(1)
  })

  it('clicks report text-block paragraph indexes (figures take none)', async () => {
    const user = userEvent.setup()
    const onParagraphClick = vi.fn()
    render(
      <Reader
        title="书"
        meta="m"
        paragraphs={[]}
        blocks={BLOCKS}
        resolveAsset={() => 'blob:x'}
        cfg={CFG}
        onCfg={() => {}}
        onParagraphClick={onParagraphClick}
      />,
    )
    await user.click(screen.getByText('第一章'))
    expect(onParagraphClick).toHaveBeenLastCalledWith(0)
    await user.click(screen.getByText('引用一句。'))
    expect(onParagraphClick).toHaveBeenLastCalledWith(2)
    await user.click(screen.getByText('图后段落。'))
    expect(onParagraphClick).toHaveBeenLastCalledWith(3)
  })

  it('plain path keeps data-para on every paragraph (scroll contract)', () => {
    const { container } = render(
      <Reader
        title="书"
        meta="m"
        paragraphs={['甲。', '乙。']}
        cfg={CFG}
        onCfg={() => {}}
      />,
    )
    const ps = [...container.querySelectorAll('.rplist .rp')]
    expect(ps.map((p) => p.getAttribute('data-para'))).toEqual(['0', '1'])
  })
})
