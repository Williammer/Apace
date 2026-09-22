import { useEffect, useRef, useState } from 'react'

// Pause-aware wall clock (extracted from the Reader's timing window and the Stage
// story harness — both hand-rolled the same acc + t0 + running-ref accounting).
// ms() is a live read for event-time consumers (settlement, guide pacing) where
// render state would be stale; running/started/elapsedMs drive the UI.
export interface Stopwatch {
  /** accumulated running ms, live read (ref-backed, safe in closures) */
  ms(): number
  /** live running flag for closures that outlive renders */
  isRunning(): boolean
  /** reactive: clock is ticking now */
  running: boolean
  /** reactive: a timing window has begun (running or paused) */
  started: boolean
  /** display value, refreshed while running */
  elapsedMs: number
  /** reset and run */
  start(): void
  /** freeze the accumulation (no-op when not running) */
  pause(): void
  /** continue from the frozen value (no-op when running or never started) */
  resume(): void
  /** freeze and drop back to the never-started state (settlement) */
  stop(): void
}

export function useStopwatch(refreshMs = 250): Stopwatch {
  const accRef = useRef(0)
  const t0Ref = useRef(0)
  const runRef = useRef(false)
  const startedRef = useRef(false)
  const [running, setRunning] = useState(false)
  const [started, setStarted] = useState(false)
  const [elapsedMs, setElapsedMs] = useState(0)

  const ms = () =>
    accRef.current + (runRef.current ? performance.now() - t0Ref.current : 0)
  const isRunning = () => runRef.current

  function start(): void {
    accRef.current = 0
    t0Ref.current = performance.now()
    runRef.current = true
    startedRef.current = true
    setStarted(true)
    setRunning(true)
    setElapsedMs(0)
  }
  function pause(): void {
    if (!runRef.current) return
    accRef.current += performance.now() - t0Ref.current
    runRef.current = false
    setRunning(false)
    setElapsedMs(accRef.current)
  }
  function resume(): void {
    if (runRef.current || !startedRef.current) return
    t0Ref.current = performance.now()
    runRef.current = true
    setRunning(true)
  }
  function stop(): void {
    pause()
    startedRef.current = false
    setStarted(false)
  }

  // Display refresh only — ms() stays the source of truth
  useEffect(() => {
    if (!running) return
    const t = setInterval(() => setElapsedMs(ms()), refreshMs)
    return () => clearInterval(t)
  }, [running, refreshMs])

  return {
    ms,
    isRunning,
    running,
    started,
    elapsedMs,
    start,
    pause,
    resume,
    stop,
  }
}
