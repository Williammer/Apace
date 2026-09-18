import { Button as BaseButton } from '@base-ui/react/button'

// Left-edge vertical position rail (app copy, DS-decoupled):
// the 讀 mark (click = home via onHome) + a position-dot axis + an SRL footnote; appears at >=880px.
// lit: number of lit dots (0–6); the axis and footnote are decorative, aria-hidden.
export function Rail({
  lit = 0,
  onHome,
}: {
  lit?: number
  onHome?: () => void
}) {
  return (
    <aside className="rail">
      <BaseButton className="mark" aria-label="回到训练台" onClick={onHome}>
        讀
      </BaseButton>
      <div className="axis" aria-hidden="true">
        {Array.from({ length: 6 }, (_, i) => (
          <i
            key={i}
            className={i < lit ? 'on' : ''}
            style={{ top: `${6 + i * 17}%` }}
          />
        ))}
      </div>
      <div className="foot" aria-hidden="true">
        SRL
      </div>
    </aside>
  )
}
