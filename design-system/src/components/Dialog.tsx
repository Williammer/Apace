import { Dialog as BaseDialog } from '@base-ui/react/dialog'

// Dialog on Base UI, Apace-skinned: scrim = ink 32% (same as the app's sheets), paper-2 panel.
// Backdrop + Popup must sit inside a Portal (Base UI 1.8 requirement)
export function Dialog({
  trigger,
  title,
  description,
  children,
}: {
  trigger: React.ReactNode
  title: string
  description?: string
  children?: React.ReactNode
}) {
  return (
    <BaseDialog.Root>
      <BaseDialog.Trigger className="vc-go-sm">{trigger}</BaseDialog.Trigger>
      <BaseDialog.Portal>
        <BaseDialog.Backdrop className="ds-backdrop" />
        <BaseDialog.Popup className="ds-dialog">
          <div className="ds-panel ds-panel-pad">
            <BaseDialog.Title className="ds-dialog-title">
              {title}
            </BaseDialog.Title>
            {description && (
              <BaseDialog.Description className="ds-dialog-desc">
                {description}
              </BaseDialog.Description>
            )}
            {children}
            <BaseDialog.Close className="vc-go">关闭</BaseDialog.Close>
          </div>
        </BaseDialog.Popup>
      </BaseDialog.Portal>
    </BaseDialog.Root>
  )
}
