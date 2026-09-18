import { Button as BaseButton } from '@base-ui/react/button'

// Undo toast (app copy, DS-decoupled): delete feedback with a 6-second undo window.
// Routes own the undo stack and its timing; this is the surface only —
// `note` carries the full message (label + count suffix), `onUndo` restores everything.
export function UndoToast({
  note,
  onUndo,
}: {
  note: string
  onUndo: () => void
}) {
  return (
    <div className="vc-undo" role="status">
      <span>{note}</span>
      <BaseButton onClick={onUndo}>撤销</BaseButton>
    </div>
  )
}
