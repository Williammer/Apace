import { useEffect } from 'react'
import { PROTOTYPE_VARIANTS, type PrototypeVariant } from './prototype-variants'

function isEditing(target: EventTarget | null) {
  return (
    target instanceof HTMLElement &&
    target.closest(
      'input, textarea, select, [contenteditable]:not([contenteditable="false"]), [role="slider"], [role="dialog"], [role="menu"]',
    )
  )
}

function useVariantKeyboard(
  index: number,
  onVariant: (variant: PrototypeVariant) => void,
) {
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.defaultPrevented || isEditing(event.target)) return
      if (event.altKey || event.ctrlKey || event.metaKey) return
      const direction = event.key === 'ArrowRight' ? 1 : -1
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
      event.preventDefault()
      onVariant(PROTOTYPE_VARIANTS[(index + direction + 3) % 3].key)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [index, onVariant])
}

export function PrototypeSwitcher({
  current,
  onVariant,
  state,
}: {
  current: PrototypeVariant
  onVariant: (next: PrototypeVariant) => void
  state: Record<string, unknown>
}) {
  const index = PROTOTYPE_VARIANTS.findIndex((v) => v.key === current)
  const cycle = (direction: number) =>
    onVariant(PROTOTYPE_VARIANTS[(index + direction + 3) % 3].key)

  useVariantKeyboard(index, onVariant)

  if (!import.meta.env.DEV) return null

  return (
    <aside className="prototype-switcher" aria-label="设计原型切换">
      <button type="button" aria-label="上一个风格" onClick={() => cycle(-1)}>
        ←
      </button>
      <div>
        <span className="prototype-switcher-caption">
          设计原型 · 未写入数据
        </span>
        <nav aria-label="三个设计方向">
          {PROTOTYPE_VARIANTS.map((v) => (
            <button
              key={v.key}
              type="button"
              aria-pressed={v.key === current}
              onClick={() => onVariant(v.key)}
            >
              {v.key} {v.name}
            </button>
          ))}
        </nav>
      </div>
      <button type="button" aria-label="下一个风格" onClick={() => cycle(1)}>
        →
      </button>
      <details className="prototype-state">
        <summary>状态</summary>
        <pre>{JSON.stringify({ variant: current, ...state }, null, 2)}</pre>
      </details>
      <span className="sr-only" role="status">
        当前风格 {current}，{PROTOTYPE_VARIANTS[index].name}
      </span>
    </aside>
  )
}
