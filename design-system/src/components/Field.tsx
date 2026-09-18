import { useState } from 'react'
import { Field as BaseField } from '@base-ui/react/field'
import { Input } from '@base-ui/react/input'

// Blur-triggered validation with live clearing: error appears on blur of an invalid
// value, disappears the moment the input becomes valid again, re-appears on next blur.
function useFieldValidation(
  validate?: (v: string) => string | undefined,
  defaultValue = '',
) {
  const [value, setValue] = useState(defaultValue)
  const [error, setError] = useState<string | undefined>()
  if (!validate) return { value: undefined, error: undefined, inputProps: {} }
  const onChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = e.target.value
    setValue(v)
    if (error && !validate(v)) setError(undefined)
  }
  const onBlur = () => setError(validate(value))
  return { value, error, inputProps: { value, onChange, onBlur } }
}

// aria wiring for the validation state (kept out of Field's render body)
function ariaFor(shown: string | undefined, errId: string) {
  return shown ? { 'aria-invalid': true, 'aria-describedby': errId } : {}
}

// Form field on Base UI Field + Input, Apace-skinned: 13px label, stepper-family input,
// muted description, err-colored validation message.
// `width` constrains the field root; `validate` runs on blur and clears live while typing.
// Pass `children` to use a custom control (Slider/Select/…) inside the same field semantics.
export function Field({
  label,
  description,
  error,
  name,
  defaultValue,
  width,
  validate,
  children,
}: {
  label: string
  description?: string
  error?: string
  name?: string
  defaultValue?: string
  width?: number | string
  validate?: (value: string) => string | undefined
  children?: React.ReactNode
}) {
  const { error: internalError, inputProps } = useFieldValidation(
    validate,
    defaultValue,
  )
  const shown = error ?? internalError
  const errId = 'ds-field-err'
  const rootStyle =
    width !== undefined
      ? { width: typeof width === 'number' ? `${width}px` : width }
      : undefined

  return (
    <BaseField.Root className="ds-field" invalid={!!shown} style={rootStyle}>
      <BaseField.Label className="ds-field-label">{label}</BaseField.Label>
      {description && (
        <BaseField.Description className="ds-field-desc">
          {description}
        </BaseField.Description>
      )}
      {children ?? (
        <BaseField.Control
          render={
            <Input
              className="ds-field-input"
              name={name}
              defaultValue={validate ? undefined : defaultValue}
              {...ariaFor(shown, errId)}
              {...inputProps}
            />
          }
        />
      )}
      {shown && (
        <p id={errId} className="ds-field-error" role="alert">
          {shown}
        </p>
      )}
    </BaseField.Root>
  )
}
