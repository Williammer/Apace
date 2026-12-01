import { useEffect, useState } from 'react'
import { NumberField } from '@base-ui/react/number-field'
import { Hint } from './Hint'

// Stepper row on Base UI NumberField, Apace-skinned: same .vc-steprow/.ctr/.val classes as the app
// (Decrement/Increment render <button>s inside the Group, Input takes .val — the app CSS applies as-is).
// onSet receives the new number directly, no app-config typing.
export function StepRow({
  label,
  min,
  max,
  step,
  value,
  onSet,
  hint,
}: {
  label: string
  min: number
  max: number
  step: number
  value: number
  onSet: (v: number) => void
  hint?: string
}) {
  const [draft, setDraft] = useState<number | null>(value)
  useEffect(() => {
    setDraft(value)
  }, [value])

  return (
    <NumberField.Root
      className="vc-steprow"
      value={draft}
      onValueChange={(v, details) => {
        setDraft(v)
        if (v == null || !Number.isFinite(v)) return
        const inBounds = v >= min && v <= max
        if (inBounds || details.reason !== 'input-change') {
          onSet(Math.min(max, Math.max(min, v)))
        }
      }}
      min={min}
      max={max}
      step={step}
    >
      <span>
        {label}
        {hint && <Hint text={hint} />}
      </span>
      <NumberField.Group className="ctr">
        <NumberField.Decrement aria-label={`减少${label}`}>
          −
        </NumberField.Decrement>
        <NumberField.Input
          className="val"
          aria-label={label}
          onBlur={() => {
            if (draft == null) setDraft(value)
          }}
        />
        <NumberField.Increment aria-label={`增加${label}`}>
          +
        </NumberField.Increment>
      </NumberField.Group>
    </NumberField.Root>
  )
}
