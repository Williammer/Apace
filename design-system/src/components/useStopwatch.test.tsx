import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useStopwatch } from './useStopwatch'

afterEach(() => vi.useRealTimers())

describe('useStopwatch (pause-aware wall clock)', () => {
  it('start runs from zero; ms() accumulates live and survives render lag', () => {
    vi.useFakeTimers()
    const { result } = renderHook(() => useStopwatch())
    expect(result.current.started).toBe(false)
    act(() => result.current.start())
    expect(result.current.running).toBe(true)
    expect(result.current.ms()).toBeLessThan(5)
    act(() => vi.advanceTimersByTime(500))
    expect(result.current.ms()).toBeGreaterThanOrEqual(495)
    // isReading-style closure read: ref-backed, not render state
    expect(result.current.isRunning()).toBe(true)
  })

  it('pause freezes the accumulation; time while paused never counts', () => {
    vi.useFakeTimers()
    const { result } = renderHook(() => useStopwatch())
    act(() => result.current.start())
    act(() => vi.advanceTimersByTime(300))
    act(() => result.current.pause())
    expect(result.current.running).toBe(false)
    const frozen = result.current.ms()
    act(() => vi.advanceTimersByTime(5000))
    expect(result.current.ms()).toBeCloseTo(frozen, 0)
    // the display value lands on the frozen total
    expect(result.current.elapsedMs).toBeCloseTo(frozen, 0)
  })

  it('resume continues from the frozen value, not from zero', () => {
    vi.useFakeTimers()
    const { result } = renderHook(() => useStopwatch())
    act(() => result.current.start())
    act(() => vi.advanceTimersByTime(400))
    act(() => result.current.pause())
    act(() => vi.advanceTimersByTime(1000)) // paused: ignored
    act(() => result.current.resume())
    act(() => vi.advanceTimersByTime(300))
    expect(result.current.ms()).toBeGreaterThanOrEqual(695)
    expect(result.current.ms()).toBeLessThan(750)
  })

  it('start resets a finished window; stop drops back to never-started', () => {
    vi.useFakeTimers()
    const { result } = renderHook(() => useStopwatch())
    act(() => result.current.start())
    act(() => vi.advanceTimersByTime(700))
    act(() => result.current.pause())
    act(() => result.current.start())
    expect(result.current.ms()).toBeLessThan(5)
    act(() => vi.advanceTimersByTime(100))
    act(() => result.current.stop())
    expect(result.current.running).toBe(false)
    expect(result.current.started).toBe(false)
    // a fresh window can begin again
    act(() => result.current.resume())
    expect(result.current.running).toBe(false) // never-started: resume is a no-op
    act(() => result.current.start())
    expect(result.current.running).toBe(true)
  })

  it('elapsedMs refreshes while running and freezes on pause', () => {
    vi.useFakeTimers()
    const { result } = renderHook(() => useStopwatch(250))
    act(() => result.current.start())
    act(() => vi.advanceTimersByTime(1000))
    expect(result.current.elapsedMs).toBeGreaterThanOrEqual(990)
    act(() => result.current.pause())
    act(() => vi.advanceTimersByTime(2000))
    expect(result.current.elapsedMs).toBeLessThan(1100)
  })
})
