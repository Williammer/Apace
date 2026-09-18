import { Button as BaseButton } from '@base-ui/react/button'

// Chapter/anchor navigation (app copy, DS-decoupled): a fixed column of one-line
// anchors (>=1200px, placement classes ship with the DS css); the active chapter
// carries aria-current="location" — the TOC convention for "you are here".
export function Toc({
  items,
  current,
  onJump,
}: {
  items: { key: string; label: string }[]
  current?: string
  onJump: (key: string) => void
}) {
  return (
    <nav className="rd-toc" aria-label="目录">
      {items.map((it) => (
        <BaseButton
          key={it.key}
          className={it.key === current ? 'on' : ''}
          aria-current={it.key === current ? 'location' : undefined}
          onClick={() => onJump(it.key)}
        >
          {it.label}
        </BaseButton>
      ))}
    </nav>
  )
}
