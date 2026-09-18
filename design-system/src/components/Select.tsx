// Select on a NATIVE <select>, Apace-skinned to the stepper-family trigger.
// Deliberately not Base UI Select: the app applies a desktop-wide CSS zoom
// (html zoom: var(--z)) that floating-ui's anchor math doesn't account for, so
// portaled popups land far off their anchors; the OS-rendered dropdown is
// zoom-proof and keeps keyboard + a11y for free.
// Options are plain strings, or { value, label } pairs when the stored value
// and the human text differ (e.g. chapter indexes with titled labels).
// Values must be non-empty ('' reads as "no selection" semantics).
export function Select({
  value,
  onValue,
  options,
  ariaLabel,
}: {
  value: string
  onValue: (v: string) => void
  options: (string | { value: string; label: string })[]
  ariaLabel?: string
}) {
  const norm = options.map((o) =>
    typeof o === 'string' ? { value: o, label: o } : o,
  )
  return (
    <select
      className="ds-select-trigger"
      aria-label={ariaLabel}
      value={value}
      onChange={(e) => onValue(e.target.value)}
    >
      {norm.map((opt) => (
        <option key={opt.value} value={opt.value}>
          {opt.label}
        </option>
      ))}
    </select>
  )
}
