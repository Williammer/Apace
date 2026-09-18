import type { ReactNode } from 'react'
import { Dialog as BaseDialog } from '@base-ui/react/dialog'

// Non-modal side drawer on Base UI Dialog: focus management and Esc-to-close come
// free, while modal={false} keeps the page scrollable under it (companion reading,
// not an interrupt). Right-docked at desktop widths, bottom sheet below 880px.
// The host owns the content; the shell provides title + close affordance.
export function Drawer({
  open,
  onClose,
  title,
  closeLabel = '关闭',
  children,
}: {
  open: boolean
  onClose: () => void
  title: string
  closeLabel?: string
  children: ReactNode
}) {
  return (
    <BaseDialog.Root
      open={open}
      onOpenChange={(o) => {
        if (!o) onClose()
      }}
      modal={false}
    >
      <BaseDialog.Portal>
        <BaseDialog.Popup className="ds-drawer">
          <div className="ds-drawer-head">
            <BaseDialog.Title>{title}</BaseDialog.Title>
            <BaseDialog.Close className="ds-drawer-close">
              {closeLabel}
            </BaseDialog.Close>
          </div>
          {children}
        </BaseDialog.Popup>
      </BaseDialog.Portal>
    </BaseDialog.Root>
  )
}
