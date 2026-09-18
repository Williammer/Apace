// Blackout paragraph stage (DS presentation of the app's stage contract).
// The app's training stage is written imperatively every tick (src/stage/render.ts —
// a deliberate no-React hot path); this component is the canonical DOM/class contract
// that implementation renders: .stg-blkpage > .blkg(todo|cur|done) > p.blk,
// word-guide spans .u.gu inside the current group, and the floating side bar on .cur.
// Visual states: done = read paragraphs tinted away (band fill, text transparent),
// cur = current paragraph full ink + left floating bar, todo = upcoming ink.
export interface ParagraphStep {
  /** paragraph text; '\n\n' splits lines of a merged step (original text intact) */
  text: string
  state: 'todo' | 'cur' | 'done'
  /** pre-split units for the current step; when present the guide renders span-per-unit */
  units?: string[]
}

export function ParagraphStage({
  steps,
  guide = -1,
  fontSize,
  lineHeight,
  className,
}: {
  steps: ParagraphStep[]
  /** number of already-guided units in the current step (-1 = no guide) */
  guide?: number
  fontSize?: number
  lineHeight?: number
  className?: string
}) {
  const style = {
    fontSize: fontSize !== undefined ? `${fontSize}px` : undefined,
    ['--blk-lh' as string]: lineHeight,
  }
  return (
    <div
      className={`stg-blkpage${className ? ' ' + className : ''}`}
      style={style}
    >
      {steps.map((st, i) => (
        <div key={i} className={`blkg ${st.state}`}>
          {st.state === 'cur' && st.units
            ? st.units.map((u, j) => (
                <span key={j} className={j < guide ? 'u gu' : 'u'}>
                  {u}
                </span>
              ))
            : st.text.split('\n\n').map((p, j) => (
                <p key={j} className="blk">
                  {p}
                </p>
              ))}
        </div>
      ))}
    </div>
  )
}
