import { ToggleGroup } from '@base-ui/react/toggle-group'
import { Toggle } from '@base-ui/react/toggle'

// Single-choice segmented control on Base UI ToggleGroup: one row of bordered
// segments, band fill on the pressed one. The theme picker's 明暗 control is
// this at its base padding (pass a className for context sizing).
export function Segmented({
  value,
  onValue,
  options,
  ariaLabel,
  className,
}: {
  value: string
  onValue: (v: string) => void
  options: { value: string; label: string; disabled?: boolean }[]
  ariaLabel?: string
  className?: string
}) {
  return (
    <ToggleGroup
      className={className ? `ds-seg ${className}` : 'ds-seg'}
      aria-label={ariaLabel}
      value={[value]}
      onValueChange={(v) => {
        if (v.length) onValue(v[v.length - 1])
      }}
    >
      {options.map((o) => (
        <Toggle key={o.value} value={o.value} disabled={o.disabled}>
          {o.label}
        </Toggle>
      ))}
    </ToggleGroup>
  )
}
