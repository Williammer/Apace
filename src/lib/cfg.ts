// 'read' only appears as a session-record / companion-reading mode, never in training config (modes.ts marks it daily)
export type Mode = 'rsvp' | 'flash' | 'blackout' | 'read'

export interface Cfg {
  mode: Mode
  wpm: number // RSVP units per minute (chars or words)
  chunk: number // RSVP units per flash
  perLine: number // flash: units per line
  lines: number // flash: lines visible at once
  secPerLine: number // flash: seconds per line
  secPerLineBlk: number // blackout: seconds per display line — step stay = lines × this
  font: number // stage font size px (RSVP / flash)
  fontBlk: number // blackout: paragraph font size px (reading layout, independent of stage font)
  lift: number // rsvp + flash: vertical offset px (positive = up, multiples of 6, 0 = centered) — one value, both stages move together
  blkGuide: boolean // blackout: word-by-word highlight guide inside the current step, paced to span the step's stay window (lines × secPerLineBlk)
  blkDim: boolean // blackout: past steps render as the done band (default behavior)
}

// Default 350: Chinese silent reading sits around 300–500 chars/min, keeps a newcomer's first session readable (critique 2026-08-18)
export const DEFAULT_CFG: Cfg = {
  mode: 'rsvp',
  wpm: 350,
  chunk: 1,
  perLine: 16,
  lines: 3,
  secPerLine: 1,
  secPerLineBlk: 1,
  font: 56,
  fontBlk: 18,
  lift: 0,
  blkGuide: false,
  blkDim: true,
}

// Training config is a device-local preference, excluded from the sync surface (wayfinder data-model decision)
const KEY = 'sr:cfg'

export function loadCfg(): Cfg {
  try {
    return {
      ...DEFAULT_CFG,
      ...(JSON.parse(localStorage.getItem(KEY) || '{}') as Partial<Cfg>),
    }
  } catch {
    return { ...DEFAULT_CFG }
  }
}

export function saveCfg(cfg: Cfg): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(cfg))
  } catch {
    /* if storage fails, let it — config is non-critical */
  }
}
