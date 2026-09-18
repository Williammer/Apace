import { useRef } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { useScrollLit } from '../components/useScrollLit'

const meta: Meta = {
  title: 'Hooks/useScrollLit',
}
export default meta

function ScrollLitDemo() {
  const ref = useRef<HTMLDivElement>(null)
  const lit = useScrollLit(ref)
  return (
    <div>
      <p style={{ marginBottom: 12 }}>
        滚动下面的长文，Rail 的点亮数随阅读进度增长：
        <b style={{ marginLeft: 8 }}>{lit} / 6</b>
      </p>
      <div
        ref={ref}
        style={{
          maxHeight: 240,
          overflowY: 'auto',
          border: '1px solid var(--hair-2)',
          borderRadius: 4,
          padding: '12px 16px',
          lineHeight: 2.1,
        }}
      >
        {Array.from({ length: 24 }, (_, i) => (
          <p key={i}>
            第{i + 1}
            段：速读训练需要专注的眼睛与稳定的节奏，每一句话都在练习注视点的控制。
          </p>
        ))}
      </div>
    </div>
  )
}

export const TrackElement: StoryObj = {
  render: () => <ScrollLitDemo />,
}
