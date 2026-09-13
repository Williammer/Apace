import { h } from '../lib/h'
import { graphemes } from '../lib/graphemes'
import type { Cfg } from '../lib/cfg'
import { MODES, unitWord } from '../lib/modes'
import type { Session } from '../lib/session'

// Paragraphs resident per blackout page (spec baseline: the whole page stays resident, progressively blacked out)
const BLK_PAGE = 10

// Training-stage rendering — called by Train via ref, writes DOM directly every tick, bypassing React state (plan red line 1)
export function renderStage(el: HTMLElement, s: Session, cfg: Cfg): void {
  el.innerHTML = ''
  if (!s.book) {
    el.append(h('div', { class: 'hint' }, '请先选择文档'))
    return
  }
  if (s.state === 'idle') {
    const total = s.totalUnits()
    el.append(
      h(
        'div',
        { class: 'hint' },
        total
          ? `${MODES[cfg.mode].name} · 全文 ${total} ${unitWord(s.book)} · 就绪`
          : '就绪',
      ),
    )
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
    // Fallback: scroll only when an extreme overlong page still doesn't fit (normally adapted, no scrollbar)
    el.querySelector('.blkg.cur')?.scrollIntoView({ block: 'center' })
  }
}

// RSVP: the ORP key character is pinned on the stage axis — before/after text each take half the flex, the gaze never wanders
function rsvpView(text: string): HTMLElement {
  const chars = graphemes(text)
  const len = chars.length
  const pi = len >= 5 ? Math.floor(len * 0.35) : len >= 3 ? 1 : 0
  return h(
    'div',
    { class: 'w' },
    h('span', { class: 'a' }, chars.slice(0, pi).join('')),
    h('span', { class: 'pv' }, chars[pi] ?? ''),
    h('span', { class: 'c' }, chars.slice(pi + 1).join('')),
  )
}

// Flash: every line of the group fully lit (multi-line reading drill, each line crisp); font size adapts to the widest line to prevent truncation
function flashView(s: Session, cfg: Cfg, stageWidth: number): HTMLElement {
  const rows = s.steps.slice(s.idx, s.idx + cfg.lines)
  const maxChars = Math.max(...rows.map((r) => graphemes(r.s).length), 1)
  // Full-width char ~= 1em; compute a safe size from the widest line (latin chars are narrower, so this only loosens)
  const fs = Math.max(
    12,
    Math.floor(Math.min(cfg.font, (stageWidth - 16) / maxChars)),
  )
  return h(
    'div',
    {
      class: 'stg-flash',
      style: `font-size:${fs}px;transform:translateY(${-cfg.lift}px)`,
    },
    rows.map((r) => h('div', { class: 'ln' }, r.s)),
  )
}

// Blackout page fitting: the whole page must fit the stage with no scrollbar — squeeze line-height first (1.8→1.3), then font size (→11px), keeping 12px breathing top and bottom
function fitBlkPage(stage: HTMLElement, page: HTMLElement): void {
  const avail = stage.clientHeight - 24
  if (avail <= 0 || page.scrollHeight <= avail) return
  for (let lh = 1.7; lh >= 1.3 && page.scrollHeight > avail; lh -= 0.1) {
    page.style.setProperty('--blk-lh', lh.toFixed(2))
  }
  let fs = parseFloat(page.style.fontSize)
  while (page.scrollHeight > avail && fs > 11) {
    fs--
    page.style.fontSize = `${fs}px`
  }
}

// Blackout: BLK_PAGE steps resident per page, one .blkg group per step; a merged step = the group holds two <p> (split back on \n\n, original text stays intact)
// Done = band background on the group (merged steps become one block); current = one vertical bar spanning the whole group; upcoming = normal text
function blackoutView(s: Session, cfg: Cfg): HTMLElement {
  const start = Math.floor(s.idx / BLK_PAGE) * BLK_PAGE
  const cur = s.idx - start
  return h(
    'div',
    { class: 'stg-blkpage', style: `font-size:${cfg.fontBlk}px` },
    s.steps.slice(start, start + BLK_PAGE).map((b, i) =>
      h(
        'div',
        { class: `blkg ${i < cur ? 'done' : i === cur ? 'cur' : 'todo'}` },
        b.s.split('\n\n').map((p) => h('p', { class: 'blk' }, p)),
      ),
    ),
  )
}
