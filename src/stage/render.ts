import { h } from '../lib/h'
import type { Cfg } from '../lib/cfg'
import { MODES, unitWord } from '../lib/modes'
import type { Session } from '../lib/session'

// 涂黑模式整页常驻段数（spec 基线：整页段落常驻，渐次涂黑）
const BLK_PAGE = 10

// 训练舞台渲染 —— 由 Train 持 ref 调用，每 tick 直写 DOM，不经 React state（plan 红线 1）
export function renderStage(el: HTMLElement, s: Session, cfg: Cfg): void {
  el.innerHTML = ''
  if (!s.book) {
    el.append(h('div', { class: 'hint' }, '请先选择文档'))
    return
  }
  if (s.state === 'idle') {
    const total = s.totalUnits()
    el.append(h('div', { class: 'hint' }, total ? `${MODES[cfg.mode].name} · 全文 ${total} ${unitWord(s.book)} · 就绪` : '就绪'))
    return
  }
  const st = s.steps[s.idx]
  if (!st) {
    el.append(h('div', { class: 'hint' }, '…'))
    return
  }
  if (s.mode === 'rsvp') el.append(rsvpView(st.s))
  else if (s.mode === 'flash') el.append(flashView(s, cfg, el.clientWidth))
  else {
    const page = blackoutView(s, cfg)
    el.append(page)
    fitBlkPage(el, page)
    // 兜底：极端超长段落页仍放不下时才滚动（正常已适配无滚动条）
    el.querySelector('.blkg.cur')?.scrollIntoView({ block: 'center' })
  }
}

// RSVP：ORP 关键字符钉死在舞台中轴 —— 前/后文各占一半 flex，视点永不游移
function rsvpView(text: string): HTMLElement {
  const chars = [...text]
  const len = chars.length
  const pi = len >= 5 ? Math.floor(len * 0.35) : len >= 3 ? 1 : 0
  return h('div', { class: 'w' },
    h('span', { class: 'a' }, chars.slice(0, pi).join('')),
    h('span', { class: 'pv' }, chars[pi] ?? ''),
    h('span', { class: 'c' }, chars.slice(pi + 1).join('')))
}

// 行组闪视：整组每行全亮（多行阅读训练，行行清晰）；字号按最宽行自适防截断
function flashView(s: Session, cfg: Cfg, stageWidth: number): HTMLElement {
  const rows = s.steps.slice(s.idx, s.idx + cfg.lines)
  const maxChars = Math.max(...rows.map(r => [...r.s].length), 1)
  // 全角字宽 ≈ 1em，按最宽行算安全字号（拉丁字符更窄，只松不紧）
  const fs = Math.max(12, Math.floor(Math.min(cfg.font, (stageWidth - 16) / maxChars)))
  return h('div', { class: 'stg-flash', style: `font-size:${fs}px;transform:translateY(${-cfg.lift}px)` },
    rows.map(r => h('div', { class: 'ln' }, r.s)))
}

// 涂黑页适配：整页必须放进舞台、不出滚动条 —— 先压行高（1.8→1.3），再压字号（→11px），上下各留 12px 呼吸
function fitBlkPage(stage: HTMLElement, page: HTMLElement): void {
  const avail = stage.clientHeight - 24
  if (avail <= 0 || page.scrollHeight <= avail) return
  for (let lh = 1.7; lh >= 1.3 && page.scrollHeight > avail; lh -= .1) {
    page.style.setProperty('--blk-lh', lh.toFixed(2))
  }
  let fs = parseFloat(page.style.fontSize)
  while (page.scrollHeight > avail && fs > 11) fs--, page.style.fontSize = `${fs}px`
}

// 涂黑：整页 BLK_PAGE 步常驻，每步一个 .blkg 组；孤行并步=组含两段 <p>（\n\n 拆回，原文不粘连）
// 已读=组底色带（并步一整块），当前=左缘竖线一杆跨全组，未读=正常文本
function blackoutView(s: Session, cfg: Cfg): HTMLElement {
  const start = Math.floor(s.idx / BLK_PAGE) * BLK_PAGE
  const cur = s.idx - start
  return h('div', { class: 'stg-blkpage', style: `font-size:${cfg.fontBlk}px` },
    s.steps.slice(start, start + BLK_PAGE).map((b, i) =>
      h('div', { class: `blkg ${i < cur ? 'done' : i === cur ? 'cur' : 'todo'}` },
        b.s.split('\n\n').map(p => h('p', { class: 'blk' }, p)))))
}
