import { Menu as BaseMenu } from '@base-ui/react/menu'

// Menu on Base UI, Apace-skinned: 13px items, hue-band hover/highlight, 3px radius
export function Menu({
  trigger,
  items,
  onPick,
}: {
  trigger: React.ReactNode
  items: string[]
  onPick?: (item: string) => void
}) {
  return (
    <BaseMenu.Root>
      <BaseMenu.Trigger className="vc-go-sm">{trigger}</BaseMenu.Trigger>
      <BaseMenu.Portal>
        <BaseMenu.Positioner sideOffset={6}>
          <BaseMenu.Popup className="ds-panel ds-panel-pad ds-menu">
            {items.map((it) => (
              <BaseMenu.Item
                key={it}
                className="ds-menu-item"
                onClick={() => onPick?.(it)}
              >
                {it}
              </BaseMenu.Item>
            ))}
          </BaseMenu.Popup>
        </BaseMenu.Positioner>
      </BaseMenu.Portal>
    </BaseMenu.Root>
  )
}
