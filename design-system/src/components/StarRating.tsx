// Star rating copy (app .stars): 44px targets, hover scale, lit = hue
export function StarRating({
  value,
  onValue,
  max = 5,
}: {
  value: number
  onValue: (v: number) => void
  max?: number
}) {
  return (
    <div className="ds-stars" role="radiogroup" aria-label="评分">
      {Array.from({ length: max }, (_, i) => i + 1).map((n) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={value === n}
          aria-label={`${n} 星`}
          className={n <= value ? 'on' : ''}
          onClick={() => onValue(n)}
        >
          ★
        </button>
      ))}
    </div>
  )
}
