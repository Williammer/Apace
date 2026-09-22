import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { useUndoStack } from '../components/useUndoStack'
import { UndoToast } from '../components/UndoToast'

const meta: Meta = {
  title: 'Hooks/useUndoStack',
}
export default meta

// Library/Manage's delete pattern: execute immediately, keep the only copy in the
// restore closure, surface UndoToast for a 6-second window (watch it expire)
function UndoStackDemo() {
  const [items, setItems] = useState([
    '《第一本书》',
    '《第二本书》',
    '《第三本书》',
  ])
  const { setUndos, note, undoAll } = useUndoStack()

  const remove = (i: number) => {
    const [gone] = items.slice(i, i + 1)
    setItems((xs) => xs.filter((_, j) => j !== i))
    setUndos((u) => [
      ...u,
      {
        label: `已删除 ${gone}`,
        restore: () =>
          setItems((xs) => [...xs.slice(0, i), gone, ...xs.slice(i)]),
      },
    ])
  }

  return (
    <div style={{ display: 'grid', gap: 12, maxWidth: 420 }}>
      {items.map((t, i) => (
        <div
          key={t}
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '8px 12px',
            border: '1px solid var(--hair-2)',
            borderRadius: 4,
          }}
        >
          <span>{t}</span>
          <button
            onClick={() => remove(i)}
            style={{
              border: 'none',
              background: 'none',
              cursor: 'pointer',
              fontSize: 16,
              opacity: 0.6,
            }}
            aria-label={`删除 ${t}`}
          >
            ×
          </button>
        </div>
      ))}
      {items.length === 0 && (
        <p style={{ fontSize: 13, opacity: 0.7 }}>
          删光了——撤销还在 6 秒窗口内。
        </p>
      )}
      {note != null && <UndoToast note={note} onUndo={undoAll} />}
      <p style={{ fontSize: 12, opacity: 0.7 }}>
        连删几条再点撤销：栈会一次恢复全部；放着不管，6 秒后窗口自动关闭。
      </p>
    </div>
  )
}

export const UndoStack: StoryObj = {
  render: () => <UndoStackDemo />,
}
