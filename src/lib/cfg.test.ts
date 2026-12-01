import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DEFAULT_CFG, loadCfg, sanitizeCfg, saveCfg } from './cfg'

function memoryStorage(): Storage {
  const map = new Map<string, string>()
  return {
    get length() {
      return map.size
    },
    clear: () => map.clear(),
    getItem: (k: string) => map.get(k) ?? null,
    key: (i: number) => [...map.keys()][i] ?? null,
    removeItem: (k: string) => {
      map.delete(k)
    },
    setItem: (k: string, v: string) => {
      map.set(k, v)
    },
  }
}

describe('sanitizeCfg / loadCfg / saveCfg', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', memoryStorage())
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('clamps out-of-range numeric fields and rejects non-training modes', () => {
    const sanitized = sanitizeCfg({
      mode: 'read' as never,
      wpm: 0,
      chunk: 99,
      perLine: -5,
      lines: 0,
      secPerLine: 0,
      secPerLineBlk: 999,
      font: 2,
      fontBlk: 500,
      lift: -9999,
      blkGuide: 'yes' as never,
    })

    expect(sanitized).toEqual({
      ...DEFAULT_CFG,
      mode: 'rsvp',
      wpm: 50,
      chunk: 16,
      perLine: 4,
      lines: 1,
      secPerLine: 0.1,
      secPerLineBlk: 10,
      font: 12,
      fontBlk: 58,
      lift: -600,
      blkGuide: DEFAULT_CFG.blkGuide,
    })
  })

  it('round-trips clamped values through saveCfg and loadCfg and recovers from corrupt JSON', () => {
    saveCfg({ ...DEFAULT_CFG, mode: 'flash', wpm: 12000, lines: 0 })
    expect(loadCfg()).toMatchObject({ mode: 'flash', wpm: 9000, lines: 1 })

    localStorage.setItem('sr:cfg', '{broken-json')
    expect(loadCfg()).toEqual(DEFAULT_CFG)
  })
})
