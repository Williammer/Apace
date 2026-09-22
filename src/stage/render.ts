import { h } from '../lib/h'
import type { Cfg } from '../lib/cfg'
import { MODES, unitWord } from '../lib/modes'
import type { Session } from '../lib/session'
import { renderStageView, updateGuide } from '@apace/ds'

// Training-stage rendering — called by Train via ref, writes DOM directly every tick, bypassing React state (plan red line 1).
// The view engines (rsvp/flash/blackout + word guide) live in @apace/ds (components/Stage.ts,
// Storybook-covered); what stays here is the app shell: idle/no-book chrome and app copy.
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
  renderStageView(el, s, cfg)
}

export { updateGuide }
