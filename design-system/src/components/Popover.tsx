import { Popover as BasePopover } from '@base-ui/react/popover'

// Popover on Base UI, Apace-skinned: paper-2 panel, hairline border, popover shadow (floating layer)
export function Popover({
  trigger,
  children,
}: {
  trigger: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <BasePopover.Root>
      <BasePopover.Trigger className="vc-go-sm">{trigger}</BasePopover.Trigger>
      <BasePopover.Portal>
        <BasePopover.Positioner sideOffset={8}>
          <BasePopover.Popup className="ds-panel ds-panel-pad">
            {children}
          </BasePopover.Popup>
        </BasePopover.Positioner>
      </BasePopover.Portal>
    </BasePopover.Root>
  )
}
