import { ToggleGroup } from '@base-ui/react/toggle-group'
import { Toggle } from '@base-ui/react/toggle'

// Mode selection on Base UI ToggleGroup + Toggle (single-choice of card buttons).
// Group: <ModeCardGroup value onValue>…<ModeCard title desc value/>…</ModeCardGroup>
export function ModeCardGroup({
  value,
  onValue,
  children,
}: {
  value: string
  onValue: (v: string) => void
  children: React.ReactNode
}) {
  return (
    <ToggleGroup
      className="ds-modecards"
      value={[value]}
      onValueChange={(vals: string[]) => {
        if (vals.length) onValue(vals[vals.length - 1])
      }}
    >
      {children}
    </ToggleGroup>
  )
}

// A single selectable card (Base UI Toggle item, data-pressed = selected)
export function ModeCard({
  title,
  desc,
  value,
}: {
  title: string
  desc: string
  value: string
}) {
  return (
    <Toggle value={value} className="ds-modecard">
      <b>{title}</b>
      <span>{desc}</span>
    </Toggle>
  )
}
