import { Button as BaseButton } from '@base-ui/react/button'

const VARIANT_CLS = {
  primary: 'vc-go',
  'primary-sm': 'vc-go-sm',
  quiet: 'ds-btn-quiet',
  link: 'ds-btn-link',
  tab: 'ds-btn-tab',
} as const

// Button family on Base UI Button. Five variants, one visual language:
//   primary    — the app's .vc-go: the one solid block per screen
//   primary-sm — the app's .vc-go-sm: the same solid block, inline-sized (quiz/panel actions)
//   quiet      — the TopBar acts family: hairline outline, muted ink (明暗速切/主题 钮)
//   link       — inline text link: borderless, muted, hue-deep on hover (records link)
//   tab        — navigation tabs: quiet + stronger presence (band fill when active)
// Rest props pass through to the DOM button: hosts using Button inside Base UI
// render props (Dialog.Trigger & co.) merge a11y state (aria-expanded, aria-haspopup…)
// into the element — without the spread those attributes never reach the DOM.
export function Button({
  variant = 'quiet',
  active,
  inline,
  children,
  onClick,
  type,
  title,
  ...rest
}: {
  variant?: 'primary' | 'primary-sm' | 'quiet' | 'link' | 'tab'
  active?: boolean
  /** primary only: row-level geometry (auto width, no card-rhythm margin) instead of the full-width block */
  inline?: boolean
  children: React.ReactNode
  onClick?: () => void
  type?: 'submit' | 'button' | 'reset'
  title?: string
} & Omit<
  React.ComponentPropsWithoutRef<'button'>,
  'children' | 'onClick' | 'type' | 'title' | 'className'
>) {
  let cls: string = VARIANT_CLS[variant]
  if (variant === 'tab' && active) cls = 'ds-btn-tab on'
  else if (variant === 'primary' && inline) cls = 'vc-go inline'
  return (
    <BaseButton
      className={cls}
      onClick={onClick}
      type={type ?? 'button'}
      title={title}
      {...rest}
      aria-current={variant === 'tab' && active ? 'page' : undefined}
      aria-pressed={
        variant !== 'tab' && active !== undefined ? active : undefined
      }
    >
      {children}
    </BaseButton>
  )
}
