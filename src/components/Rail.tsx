import { useNavigate } from '@tanstack/react-router'

// Left-edge vertical position rail (v2-01 deep-reader donation): the 讀 mark (click = home) + a position-dot axis + an SRL footnote; appears at >=880px
// lit: number of lit dots (0–6), derived from the page's scroll / reading position; the axis and footnote are decorative, aria-hidden
export function Rail({ lit = 0 }: { lit?: number }) {
  const navigate = useNavigate()
  return (
    <aside className="rail">
      <button
        type="button"
        className="mark"
        aria-label="回到训练台"
        onClick={() => void navigate({ to: '/' })}
      >
        讀
      </button>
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
