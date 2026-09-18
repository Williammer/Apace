import { Slider as BaseSlider } from '@base-ui/react/slider'

// Slider on Base UI, Apace-skinned: 3px hairline track, hue fill, paper thumb with hue ring
export function Slider({
  value,
  onValue,
  min = 0,
  max = 100,
  step = 1,
  ariaLabel,
}: {
  value: number
  onValue: (v: number) => void
  min?: number
  max?: number
  step?: number
  ariaLabel?: string
}) {
  return (
    <BaseSlider.Root
      value={value}
      onValueChange={(v) => onValue(Number(v))}
      min={min}
      max={max}
      step={step}
      className="ds-slider"
    >
      <BaseSlider.Control className="ds-slider-track">
        <BaseSlider.Indicator className="ds-slider-indicator" />
        {/* the accessible name goes on Thumb — Base UI forwards it to the range input */}
        <BaseSlider.Thumb className="ds-slider-thumb" aria-label={ariaLabel} />
      </BaseSlider.Control>
    </BaseSlider.Root>
  )
}
