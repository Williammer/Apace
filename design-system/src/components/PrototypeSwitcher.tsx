import { useEffect } from 'react'

// Throwaway UI comparison control; routing stays with the host.
export function PrototypeSwitcher({
  current,
  variants,
  onChange,
  onExit,
}: {
  current: string
  variants: { key: string; name: string }[]
  onChange: (key: string) => void
  onExit: () => void
}) {
  const index = variants.findIndex((v) => v.key === current)
  const cycle = (direction: number) =>
    onChange(
      variants[(index + direction + variants.length) % variants.length].key,
    )

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (
        event.defaultPrevented ||
        [event.altKey, event.ctrlKey, event.metaKey, event.shiftKey].some(
          Boolean,
        ) ||
        !(event.target instanceof Element) ||
        event.target.closest(
          'input, textarea, select, [contenteditable]:not([contenteditable="false"]), [role="slider"], [role="dialog"], [role="listbox"], [role="menu"]',
        )
      )
        return
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault()
        const direction = event.key === 'ArrowLeft' ? -1 : 1
        onChange(
          variants[(index + direction + variants.length) % variants.length].key,
        )
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [index, onChange, variants])

  if (!import.meta.env.DEV) return null
  return (
    <nav className="prototype-switcher" aria-label="设计原型切换">
      <span className="prototype-switcher-tag">设计原型</span>
      <button aria-label="上一种风格" onClick={() => cycle(-1)}>
        ←
      </button>
      <div className="prototype-switcher-options">
        {variants.map((v) => (
          <button
            key={v.key}
            aria-pressed={v.key === current}
            onClick={() => onChange(v.key)}
          >
            <span>{v.key}</span> {v.name}
          </button>
        ))}
      </div>
      <button aria-label="下一种风格" onClick={() => cycle(1)}>
        →
      </button>
      <button className="prototype-exit" onClick={onExit}>
        退出
      </button>
    </nav>
  )
}
