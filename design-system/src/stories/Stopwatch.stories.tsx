import type { Meta, StoryObj } from '@storybook/react-vite'
import { useStopwatch } from '../components/useStopwatch'

const meta: Meta = {
  title: 'Hooks/useStopwatch',
}
export default meta

// The Reader's timing window drives this hook: ms() is the live read used at
// settlement, running/started drive the three-state button (idle / running / paused).
function StopwatchDemo() {
  const sw = useStopwatch(100)
  const fmt = (ms: number) => `${(ms / 1000).toFixed(1)} 秒`
  const btn: React.CSSProperties = {
    padding: '4px 12px',
    marginRight: 8,
    border: '1px solid var(--hair-2)',
    borderRadius: 4,
    background: 'var(--paper-2, transparent)',
    cursor: 'pointer',
  }
  return (
    <div style={{ display: 'grid', gap: 12 }}>
      <p>
        <b className="mono" style={{ fontSize: 22 }}>
          {fmt(sw.elapsedMs)}
        </b>
        <span
          style={{
            marginLeft: 10,
            fontSize: 12,
            opacity: sw.running ? 1 : 0.55,
          }}
        >
          running={String(sw.running)} · started={String(sw.started)}
        </span>
      </p>
      <div>
        <button style={btn} onClick={() => sw.start()}>
          开始（重置并计时）
        </button>
        <button style={btn} onClick={() => sw.pause()} disabled={!sw.running}>
          暂停
        </button>
        <button
          style={btn}
          onClick={() => sw.resume()}
          disabled={sw.running || !sw.started}
        >
          继续
        </button>
        <button style={btn} onClick={() => sw.stop()} disabled={!sw.started}>
          停止（结算归位）
        </button>
      </div>
      <p style={{ fontSize: 12, opacity: 0.7 }}>
        暂停期间时间不累计；「停止」冻结并把状态归位为未开始——伴读结算用的正是这两个语义。
      </p>
    </div>
  )
}

export const Stopwatch: StoryObj = {
  render: () => <StopwatchDemo />,
}
