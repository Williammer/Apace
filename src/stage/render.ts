import { h } from '../lib/h'
import { graphemes } from '../lib/graphemes'
import { toUnits, worstPageLines } from '../lib/units'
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
  if (s.mode === 'rsvp') el.append(rsvpView(st.s, cfg))
  else if (s.mode === 'flash') el.append(flashView(s, cfg, el.clientWidth))
  else {
    // One font size for the whole book (fit solved against the worst page), so pages don't shift size as they advance
    const fit = blkWorstFit(el.clientHeight - 24, s, cfg)
    const page = blackoutView(s, cfg, fit)
    el.append(page)
    fitBlkPage(el, page, fit.lh) // safety net when the line estimate was optimistic (rare; may shrink this page only)
    // Fallback: scroll only when an extreme overlong page still doesn't fit (normally adapted, no scrollbar)
    el.querySelector('.blkg.cur')?.scrollIntoView({ block: 'center' })
  }
}

// The font size ALWAYS follows cfg.fontBlk (the config is the contract); the worst 10-step window only
// decides the uniform line-height squeeze (1.8→1.3). Below 1.3 an oversized page scrolls instead —
// never shrink the font, or 正文字号 stops working and pages drift apart again
function blkWorstFit(
  avail: number,
  s: Session,
  cfg: Cfg,
): { fs: number; lh: number } {
  if (avail <= 0 || !s.steps.length) return { fs: cfg.fontBlk, lh: 1.8 }
  const worst = worstPageLines(
    s.steps.map((st) => st.u),
    s.cpl,
    BLK_PAGE,
  )
  const gaps = Math.min(BLK_PAGE, s.steps.length) * 0.8 // .stg-blkpage inter-group gap
  for (let lh = 1.8; lh >= 1.335; lh -= 0.1) {
    if (cfg.fontBlk * (worst * lh + gaps) <= avail - 4)
      return { fs: cfg.fontBlk, lh: +lh.toFixed(2) }
  }
  return { fs: cfg.fontBlk, lh: 1.3 } // overflow beyond this: page scrolls (scrollIntoView centers the current group)
}

// RSVP: the ORP key character is pinned on the stage axis — before/after text each take half the flex, the gaze never wanders
// lift mirrors flash's vertical offset (one cfg value, both stages move together)
function rsvpView(text: string, cfg: Cfg): HTMLElement {
  const chars = graphemes(text)
  const len = chars.length
  const pi = len >= 5 ? Math.floor(len * 0.35) : len >= 3 ? 1 : 0
  return h(
    'div',
    {
      class: 'w',
      style: `transform:translateY(${-cfg.lift}px)`,
    },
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

// Blackout page fitting (safety net for optimistic line estimates): line-height squeeze only —
// the font size never shrinks here (uniform per config); an oversized page scrolls instead
function fitBlkPage(
  stage: HTMLElement,
  page: HTMLElement,
  startLh = 1.7,
): void {
  const avail = stage.clientHeight - 24
  if (avail <= 0 || page.scrollHeight <= avail) return
  for (let lh = startLh; lh >= 1.3 && page.scrollHeight > avail; lh -= 0.1) {
    page.style.setProperty('--blk-lh', lh.toFixed(2))
  }
}

// Blackout: BLK_PAGE steps resident per page, one .blkg group per step; a merged step = the group holds two <p> (split back on \n\n, original text stays intact)
// Done = band background on the group (merged steps become one block; blkDim=false keeps past steps as plain text); current = one vertical bar spanning the whole group; upcoming = normal text
function blackoutView(
  s: Session,
  cfg: Cfg,
  fit: { fs: number; lh: number },
): HTMLElement {
  const start = Math.floor(s.idx / BLK_PAGE) * BLK_PAGE
  const cur = s.idx - start
  // Word-by-word guide: the step's units light up evenly across the exposure window —
  // pace derives from 切换间隔 (step units / step duration), no separate speed knob
  const curStep = s.steps[s.idx]
  const hl =
    cfg.blkGuide && curStep
      ? Math.min(
          curStep.u,
          Math.floor(
            (s.stepElapsed() / Math.max(1, cfg.exposure * 1000)) * curStep.u,
          ),
        )
      : -1
  return h(
    'div',
    {
      class: 'stg-blkpage',
      style: `font-size:${fit.fs}px;--blk-lh:${fit.lh}`,
    },
    s.steps.slice(start, start + BLK_PAGE).map((b, i) => {
      const state =
        i < cur ? (cfg.blkDim ? 'done' : 'todo') : i === cur ? 'cur' : 'todo'
      return h(
        'div',
        { class: `blkg ${state}` },
        i === cur && hl >= 0
          ? guideParas(b.s, hl)
          : b.s.split('\n\n').map((p) => h('p', { class: 'blk' }, p)),
      )
    }),
  )
}

// Guide paragraph: each unit gets a span (0-unit punctuation rides along inside it, so kinsoku/line-breaking stay intact);
// guided units carry .gu (done-band color). Spans keep their unit index for incremental updates
function guideParas(stepText: string, hl: number): HTMLElement[] {
  let seen = 0
  return stepText.split('\n\n').flatMap((p) => {
    const spans: unknown[] = []
    let cur: HTMLElement | null = null
    for (const t of toUnits(p)) {
      if (t.u === 1) {
        const i = seen++
        cur = h(
          'span',
          { class: `u${i < hl ? ' gu' : ''}`, 'data-i': String(i) },
          t.s,
        )
        spans.push(cur)
      } else if (cur) cur.append(t.s)
      else spans.push(t.s)
    }
    return h('p', { class: 'blk' }, spans)
  })
}

// Lightweight guide tick: flip .gu on the already-built unit spans — no DOM rebuild, so clicks and layout stay live
export function updateGuide(el: HTMLElement, s: Session, cfg: Cfg): void {
  const curStep = s.steps[s.idx]
  if (!cfg.blkGuide || !curStep) return
  const hl = Math.min(
    curStep.u,
    Math.floor(
      (s.stepElapsed() / Math.max(1, cfg.exposure * 1000)) * curStep.u,
    ),
  )
  el.querySelectorAll<HTMLElement>('.blkg.cur .u').forEach((sp) => {
    sp.classList.toggle('gu', Number(sp.dataset.i) < hl)
  })
}
