import { useId } from 'react'
import { Checkbox } from '@base-ui/react/checkbox'
import { Hint } from './Hint'

// Check row on Base UI Checkbox, Apace-skinned: 18px box, hue fill + paper check when data-checked.
// The label text gets its own id and the checkbox names itself via aria-labelledby pointing at
// ONLY that span — Base UI's default (labelling by the whole wrapper <label>) would fold the
// Hint ⓘ sentence into the checkbox's accessible name, so screen readers hear it twice.
export function CheckRow({
  label,
  checked,
  onCheck,
  hint,
}: {
  label: string
  checked: boolean
  onCheck: (v: boolean) => void
  hint?: string
}) {
  const labelId = useId()
  return (
    <label className="vc-check">
      <Checkbox.Root
        className="ds-check"
        aria-labelledby={labelId}
        checked={checked}
        onCheckedChange={(v) => onCheck(v === true)}
      >
        <Checkbox.Indicator className="ds-check-mark" />
      </Checkbox.Root>
      <span id={labelId}>{label}</span>
      {hint && <Hint text={hint} />}
    </label>
  )
}
